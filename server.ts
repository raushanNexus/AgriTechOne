import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { db, initDatabase } from './server/db.ts';
import {
  hashSecret,
  verifySecret,
  signToken,
  optionalAuth,
  requireAuth,
  requireRole,
  rateLimit,
  logAudit,
  type AuthedRequest,
} from './server/auth.ts';
import { fetchDistrictWeather, BIHAR_DISTRICTS } from './server/weather.ts';
import { fetchLiveOrReferenceMandiPrices, getCropPriceSummaries, getMandiLiveStatus } from './server/mandi.ts';
import { runAiCropDoctor, runAiKisanAssistant, runAiMarketAdvisor } from './server/ai.ts';

initDatabase();

const app = express();
const PORT = 3000;

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '8mb' }));

// Helper to parse validated base64 image data URLs safely
function parseSafeImageDataUrl(dataUrl?: string): { base64: string; mimeType: string; dataUrl: string } | null {
  if (!dataUrl) return null;
  const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const base64 = match[2];
  const byteLength = Buffer.byteLength(base64, 'base64');
  if (byteLength > 5 * 1024 * 1024) return null; // max 5MB
  return { base64, mimeType, dataUrl: `data:${mimeType};base64,${base64}` };
}

function createNotification(userId: number, type: string, titleEn: string, titleHi: string, bodyEn: string, bodyHi: string) {
  db.prepare(`
    INSERT INTO notifications (user_id, type, title_en, title_hi, body_en, body_hi)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(userId, type, titleEn, titleHi, bodyEn, bodyHi);
}

// ==========================================
// 1. HEALTH & METADATA
// ==========================================
app.get('/api/v1/health', (_req, res) => {
  res.json({ ok: true, service: 'AgriTechOne API v1', timestamp: new Date().toISOString() });
});

// ==========================================
// 2. AUTHENTICATION & PROFILE
// ==========================================
function sanitizeUser(userRow: any) {
  if (!userRow) return userRow;
  const { password_hash: _ph, ...safe } = userRow;
  return safe;
}

function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '');
}

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name or username (at least 2 characters)').max(80),
  username: z.string().trim().max(40).optional().default(''),
  phone: z.string().trim().min(7, 'Enter a valid phone number').max(20),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  role: z.enum(['farmer', 'buyer', 'provider']),
  provider_type: z.enum(['transport', 'storage', 'equipment']).optional(),
  country: z.string().trim().min(2).max(60).optional().default('India'),
  state: z.string().trim().min(2, 'Please choose a state').max(80),
  district: z.string().trim().min(2, 'Please choose a district').max(80),
  language: z.enum(['hi', 'en']).optional().default('hi'),
});

app.post('/api/v1/auth/register', rateLimit('auth-register', 15, 60_000), (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration details' });
  }
  const d = parsed.data;
  const cleanPhone = normalizePhone(d.phone);
  if (d.country === 'India') {
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number' });
    }
  } else if (cleanPhone.length < 7 || cleanPhone.length > 15) {
    return res.status(400).json({ error: 'Enter a valid phone number (7–15 digits)' });
  }

  const existingPhone = db.prepare('SELECT id FROM users WHERE phone = ?').get(cleanPhone);
  if (existingPhone) {
    return res.status(409).json({ error: 'This phone number is already registered. Please sign in.' });
  }

  const cleanUsername = d.username.trim();
  if (cleanUsername) {
    const existingUsername = db.prepare("SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND username != ''").get(cleanUsername);
    if (existingUsername) {
      return res.status(409).json({ error: 'This username is already taken. Please choose another.' });
    }
  }

  const passwordHash = hashSecret(d.password);
  const ins = db.prepare(`
    INSERT INTO users (phone, name, username, role, password_hash, verified_status, country, state, district, language, provider_type)
    VALUES (?, ?, ?, ?, ?, 'not_verified', ?, ?, ?, ?, ?)
  `).run(
    cleanPhone,
    d.name,
    cleanUsername,
    d.role,
    passwordHash,
    d.country,
    d.state,
    d.district,
    d.language,
    d.role === 'provider' ? d.provider_type || 'transport' : null
  );
  const newId = Number(ins.lastInsertRowid);
  db.prepare('INSERT INTO notification_preferences (user_id) VALUES (?)').run(newId);
  createNotification(
    newId,
    'welcome',
    'Welcome to AgriTechOne',
    'AgriTechOne में आपका स्वागत है',
    'Complete your profile to connect with mandis, buyers, and agricultural services.',
    'मंडियों, खरीदारों और कृषि सेवाओं से जुड़ने के लिए अपनी प्रोफ़ाइल पूरी करें।'
  );
  logAudit(newId, d.role, 'user_registered', 'user', newId, `${d.country}, ${d.state}, ${d.district}`);

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(newId) as any;
  const token = signToken({
    id: userRow.id,
    phone: userRow.phone,
    name: userRow.name,
    role: userRow.role,
    verified_status: userRow.verified_status,
    district: userRow.district,
    state: userRow.state,
    language: userRow.language,
    provider_type: userRow.provider_type,
  });
  res.status(201).json({ token, user: sanitizeUser(userRow) });
});

const loginSchema = z.object({
  phone: z.string().trim().min(7, 'Enter your registered phone number').max(20),
  password: z.string().min(1, 'Enter your password').max(128),
});

app.post('/api/v1/auth/login', rateLimit('auth-login', 20, 60_000), (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login details' });
  }
  const cleanPhone = normalizePhone(parsed.data.phone);
  const userRow = db.prepare('SELECT * FROM users WHERE phone = ?').get(cleanPhone) as any;
  if (!userRow || !userRow.password_hash || !verifySecret(parsed.data.password, userRow.password_hash)) {
    return res.status(401).json({ error: 'Invalid phone number or password.' });
  }
  if (userRow.is_suspended === 1) {
    return res.status(403).json({ error: 'This account has been suspended by an administrator.' });
  }

  const token = signToken({
    id: userRow.id,
    phone: userRow.phone,
    name: userRow.name,
    role: userRow.role,
    verified_status: userRow.verified_status,
    district: userRow.district,
    state: userRow.state,
    language: userRow.language,
    provider_type: userRow.provider_type,
  });
  res.json({ token, user: sanitizeUser(userRow) });
});

const requestOtpSchema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
});

app.post('/api/v1/auth/request-otp', rateLimit('otp-req', 10, 60_000), (req, res) => {
  const parsed = requestOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid phone number' });
  }
  const { phone } = parsed.data;
  const otp = String(crypto.randomInt(100000, 999999));
  const codeHash = hashSecret(otp);
  const expiresAt = Date.now() + 5 * 60 * 1000;

  db.prepare('DELETE FROM otp_codes WHERE phone = ?').run(phone);
  db.prepare('INSERT INTO otp_codes (phone, code_hash, expires_at) VALUES (?, ?, ?)').run(phone, codeHash, expiresAt);

  const existing = db.prepare('SELECT id, name, role FROM users WHERE phone = ?').get(phone) as { id: number; name: string; role: string } | undefined;

  res.json({
    sent: true,
    isExistingUser: Boolean(existing),
    // In preview without an SMS gateway key, surface demo preview OTP cleanly for testing
    previewOtp: process.env.SMS_GATEWAY_API_KEY ? undefined : otp,
    expiresInSeconds: 300,
  });
});

const verifyOtpSchema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/),
  otp: z.string().regex(/^\d{6}$/, 'Enter 6-digit OTP'),
  name: z.string().min(2).max(80).optional(),
  role: z.enum(['farmer', 'buyer', 'provider']).optional(),
  district: z.string().min(2).max(50).optional(),
  language: z.enum(['hi', 'en']).optional(),
  provider_type: z.enum(['transport', 'storage', 'equipment']).optional(),
});

app.post('/api/v1/auth/verify-otp', rateLimit('otp-verify', 15, 60_000), (req, res) => {
  const parsed = verifyOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid OTP input' });
  }
  const { phone, otp, name, role, district, language, provider_type } = parsed.data;
  const record = db.prepare('SELECT * FROM otp_codes WHERE phone = ? ORDER BY id DESC LIMIT 1').get(phone) as
    | { id: number; code_hash: string; expires_at: number; attempts: number }
    | undefined;

  if (!record) {
    return res.status(400).json({ error: 'No OTP requested for this mobile number.' });
  }
  if (record.expires_at < Date.now()) {
    db.prepare('DELETE FROM otp_codes WHERE id = ?').run(record.id);
    return res.status(400).json({ error: 'OTP expired. Please request a new OTP.' });
  }
  if (record.attempts >= 5) {
    return res.status(429).json({ error: 'Too many incorrect attempts. Request a new OTP.' });
  }

  if (!verifySecret(otp, record.code_hash)) {
    db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(record.id);
    return res.status(400).json({ error: 'Incorrect OTP. Please try again.' });
  }

  db.prepare('DELETE FROM otp_codes WHERE phone = ?').run(phone);

  let userRow = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone) as any;
  if (!userRow) {
    const safeRole = role || 'farmer';
    const ins = db.prepare(`
      INSERT INTO users (phone, name, role, verified_status, district, state, language, provider_type)
      VALUES (?, ?, ?, 'not_verified', ?, 'Bihar', ?, ?)
    `).run(
      phone,
      name || 'Kisan Member',
      safeRole,
      district || 'Nalanda',
      language || 'hi',
      safeRole === 'provider' ? provider_type || 'transport' : null
    );
    const newId = Number(ins.lastInsertRowid);
    db.prepare('INSERT INTO notification_preferences (user_id) VALUES (?)').run(newId);
    createNotification(
      newId,
      'welcome',
      'Welcome to AgriTechOne',
      'AgriTechOne में आपका स्वागत है',
      'Complete your profile to connect with Bihar mandis, buyers, and agricultural services.',
      'बिहार मंडियों, खरीदारों और कृषि सेवाओं से जुड़ने के लिए अपनी प्रोफ़ाइल पूरी करें।'
    );
    userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(newId);
  }

  if (userRow.is_suspended === 1) {
    return res.status(403).json({ error: 'This account has been suspended by an administrator.' });
  }

  const authUser = {
    id: userRow.id,
    phone: userRow.phone,
    name: userRow.name,
    role: userRow.role,
    verified_status: userRow.verified_status,
    district: userRow.district,
    state: userRow.state,
    language: userRow.language,
    provider_type: userRow.provider_type,
  };
  const token = signToken(authUser);
  res.json({ token, user: sanitizeUser(userRow) });
});

// Quick demo account switch for non-admin roles only
app.post('/api/v1/auth/demo-login', rateLimit('demo-login', 30, 60_000), (req, res) => {
  const schema = z.object({ role: z.enum(['farmer', 'buyer', 'provider']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid demo role' });
  }
  const phoneMap: Record<'farmer' | 'buyer' | 'provider', string> = {
    farmer: '9876543210',
    buyer: '9123456780',
    provider: '9431098765',
  };
  const userRow = db.prepare('SELECT * FROM users WHERE phone = ?').get(phoneMap[parsed.data.role]) as any;
  if (!userRow) return res.status(404).json({ error: 'Demo account unavailable' });
  const token = signToken({
    id: userRow.id,
    phone: userRow.phone,
    name: userRow.name,
    role: userRow.role,
    verified_status: userRow.verified_status,
    district: userRow.district,
    state: userRow.state,
    language: userRow.language,
    provider_type: userRow.provider_type,
  });
  res.json({ token, user: sanitizeUser(userRow) });
});

app.get('/api/v1/auth/admin-status', (_req, res) => {
  const envConfigured = Boolean(
    process.env.ADMIN_EMAIL?.trim() && (process.env.ADMIN_PASSWORD?.trim() || process.env.ADMIN_PASSCODE?.trim())
  );
  const adminUser = db.prepare("SELECT id FROM users WHERE role = 'admin' AND email != '' AND password_hash IS NOT NULL LIMIT 1").get();
  res.json({
    envConfigured,
    claimed: Boolean(adminUser),
  });
});

app.post('/api/v1/auth/admin-claim', rateLimit('admin-claim', 5, 60_000), (req, res) => {
  if (process.env.ADMIN_EMAIL?.trim() && (process.env.ADMIN_PASSWORD?.trim() || process.env.ADMIN_PASSCODE?.trim())) {
    return res.status(403).json({ error: 'Admin credentials are managed via server environment settings.' });
  }
  const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' AND email != '' AND password_hash IS NOT NULL LIMIT 1").get();
  if (existingAdmin) {
    return res.status(403).json({ error: 'Admin access has already been claimed. Please sign in with your email and password.' });
  }
  const schema = z.object({
    name: z.string().trim().min(2, 'Enter admin name').max(60),
    email: z.string().trim().email('Enter a valid email address').max(120),
    phone: z.string().trim().optional().default(''),
    password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid admin setup details.' });
  }
  const normalizedEmail = parsed.data.email.toLowerCase();
  const cleanPhone = normalizePhone(parsed.data.phone);
  if (cleanPhone && !/^[6-9]\d{9}$/.test(cleanPhone)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number or leave it blank.' });
  }
  const emailExists = db.prepare("SELECT id FROM users WHERE LOWER(email) = ? AND email != ''").get(normalizedEmail);
  if (emailExists) {
    return res.status(409).json({ error: 'This email address is already registered.' });
  }
  const resolvedPhone = cleanPhone || `admin-${Date.now()}`;
  if (cleanPhone) {
    const phoneExists = db.prepare('SELECT id FROM users WHERE phone = ?').get(cleanPhone);
    if (phoneExists) {
      return res.status(409).json({ error: 'This phone number is already registered.' });
    }
  }

  const passHash = hashSecret(parsed.data.password);
  const ins = db.prepare(`
    INSERT INTO users (phone, name, email, role, password_hash, verified_status, district, state, country, language)
    VALUES (?, ?, ?, 'admin', ?, 'verified', 'Patna', 'Bihar', 'India', 'en')
  `).run(resolvedPhone, parsed.data.name, normalizedEmail, passHash);
  const adminId = Number(ins.lastInsertRowid);
  db.prepare('INSERT INTO notification_preferences (user_id) VALUES (?)').run(adminId);
  const adminUser = db.prepare('SELECT * FROM users WHERE id = ?').get(adminId) as any;
  logAudit(adminId, 'admin', 'admin_claimed', 'user', adminId, `Initial platform admin setup completed (${normalizedEmail})`);
  const token = signToken(adminUser);
  res.status(201).json({ token, user: sanitizeUser(adminUser) });
});

app.post('/api/v1/auth/admin-login', rateLimit('admin-login', 10, 60_000), (req, res) => {
  const schema = z.object({
    email: z.string().trim().email('Enter a valid admin email address.').max(120),
    password: z.string().min(1, 'Password is required.').max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Email and password are required.' });
  }
  const normalizedEmail = parsed.data.email.toLowerCase();
  const { password } = parsed.data;
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPass = process.env.ADMIN_PASSWORD?.trim() || process.env.ADMIN_PASSCODE?.trim();

  if (envEmail && envPass) {
    const emailDigestA = crypto.createHash('sha256').update(normalizedEmail).digest();
    const emailDigestB = crypto.createHash('sha256').update(envEmail).digest();
    const passDigestA = crypto.createHash('sha256').update(password).digest();
    const passDigestB = crypto.createHash('sha256').update(envPass).digest();
    const emailOk = crypto.timingSafeEqual(emailDigestA, emailDigestB);
    const passOk = crypto.timingSafeEqual(passDigestA, passDigestB);
    if (!emailOk || !passOk) {
      return res.status(401).json({ error: 'Invalid admin email or password.' });
    }
    let adminUser = db.prepare("SELECT * FROM users WHERE role = 'admin' AND LOWER(email) = ? LIMIT 1").get(envEmail) as any;
    if (!adminUser) {
      adminUser = db.prepare("SELECT * FROM users WHERE role = 'admin' LIMIT 1").get() as any;
      if (adminUser) {
        db.prepare('UPDATE users SET email = ? WHERE id = ?').run(envEmail, adminUser.id);
        adminUser = db.prepare('SELECT * FROM users WHERE id = ?').get(adminUser.id) as any;
      } else {
        const ins = db.prepare(`
          INSERT INTO users (phone, name, email, role, verified_status, district, state, country, language)
          VALUES (?, 'Platform Administrator', ?, 'admin', 'verified', 'Patna', 'Bihar', 'India', 'en')
        `).run(`admin-${Date.now()}`, envEmail);
        adminUser = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(ins.lastInsertRowid));
      }
    }
    const token = signToken(adminUser);
    return res.json({ token, user: sanitizeUser(adminUser) });
  }

  const claimedAdmin = db.prepare("SELECT * FROM users WHERE role = 'admin' AND LOWER(email) = ? AND password_hash IS NOT NULL LIMIT 1").get(normalizedEmail) as any;
  if (!claimedAdmin || !verifySecret(password, claimedAdmin.password_hash)) {
    return res.status(401).json({ error: 'Invalid admin email or password.' });
  }
  if (claimedAdmin.is_suspended === 1) {
    return res.status(403).json({ error: 'This administrator account has been suspended.' });
  }
  const token = signToken(claimedAdmin);
  res.json({ token, user: sanitizeUser(claimedAdmin) });
});

app.get('/api/v1/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const userRow = db.prepare('SELECT id, phone, name, username, email, role, verified_status, village, block, district, state, country, pincode, language, avatar_url, farm_size, experience_years, crop_interests, provider_type, business_name, created_at FROM users WHERE id = ?').get(req.user!.id);
  res.json({ user: userRow });
});

app.put('/api/v1/profile', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().min(2).max(80),
    village: z.string().max(80).optional().default(''),
    block: z.string().max(80).optional().default(''),
    district: z.string().min(2).max(50),
    state: z.string().max(50).optional().default('Bihar'),
    pincode: z.string().max(10).optional().default(''),
    language: z.enum(['hi', 'en']),
    farm_size: z.string().max(40).optional().default(''),
    experience_years: z.number().int().min(0).max(80).optional().default(0),
    crop_interests: z.string().max(200).optional().default(''),
    business_name: z.string().max(120).optional().default(''),
    requestVerification: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data' });
  }
  const d = parsed.data;
  const current = db.prepare('SELECT verified_status FROM users WHERE id = ?').get(req.user!.id) as { verified_status: string };
  const nextVerified = d.requestVerification && current.verified_status === 'not_verified' ? 'pending' : current.verified_status;

  db.prepare(`
    UPDATE users
    SET name = ?, village = ?, block = ?, district = ?, state = ?, pincode = ?, language = ?,
        farm_size = ?, experience_years = ?, crop_interests = ?, business_name = ?,
        verified_status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    d.name, d.village, d.block, d.district, d.state, d.pincode, d.language,
    d.farm_size, d.experience_years, d.crop_interests, d.business_name,
    nextVerified, req.user!.id
  );
  const updated = db.prepare('SELECT id, phone, name, username, role, verified_status, village, block, district, state, country, pincode, language, avatar_url, farm_size, experience_years, crop_interests, provider_type, business_name FROM users WHERE id = ?').get(req.user!.id);
  res.json({ user: updated });
});

// ==========================================
// 3. WEATHER & FARMING ALERTS (LIVE OPEN-METEO)
// ==========================================
app.get('/api/v1/weather', async (req, res) => {
  const state = typeof req.query.state === 'string' && req.query.state.trim() ? req.query.state.trim().slice(0, 60) : 'Bihar';
  const district = typeof req.query.district === 'string' && req.query.district.trim() ? req.query.district.trim().slice(0, 80) : 'Nalanda';
  const crop = typeof req.query.crop === 'string' ? req.query.crop.trim().slice(0, 40) : 'All';
  const stage = typeof req.query.stage === 'string' ? req.query.stage.trim().slice(0, 40) : 'Fruiting';
  const weather = await fetchDistrictWeather(district, crop, stage, state);
  res.json({ ...weather, districts: Object.values(BIHAR_DISTRICTS) });
});

// ==========================================
// 4. MARKET INTELLIGENCE
// ==========================================
app.get('/api/v1/market/status', (_req, res) => {
  res.json(getMandiLiveStatus());
});

app.get('/api/v1/market/prices', rateLimit('market-prices', 120, 60_000), async (req, res) => {
  const state = typeof req.query.state === 'string' ? req.query.state.trim() : 'Bihar';
  const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
  const crop = typeof req.query.crop === 'string' ? req.query.crop.trim() : '';
  const refresh = req.query.refresh === 'true';

  const result = await fetchLiveOrReferenceMandiPrices({ state, district, crop, refresh });
  res.json(result);
});

app.get('/api/v1/market/crop-summary', rateLimit('market-prices', 120, 60_000), async (req, res) => {
  const rawCrops = typeof req.query.crops === 'string' ? req.query.crops : '';
  const crops = rawCrops
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
  const refresh = req.query.refresh === 'true';
  const result = await getCropPriceSummaries(crops, refresh);
  res.json(result);
});

app.get('/api/v1/market/history', (req, res) => {
  const crop = typeof req.query.crop === 'string' ? req.query.crop.trim() : 'Tomato';
  const row = db.prepare('SELECT modal_price, crop_name FROM market_prices WHERE LOWER(crop_name) LIKE LOWER(?) LIMIT 1').get(`%${crop}%`) as { modal_price: number; crop_name: string } | undefined;
  const base = row?.modal_price || 2200;
  // Historical reference curve labeled clearly as demo/reference trend anchored to latest modal price
  const series = [
    { day: '6d ago', price: Math.round(base * 0.91) },
    { day: '5d ago', price: Math.round(base * 0.94) },
    { day: '4d ago', price: Math.round(base * 0.93) },
    { day: '3d ago', price: Math.round(base * 0.97) },
    { day: '2d ago', price: Math.round(base * 0.99) },
    { day: 'Yesterday', price: Math.round(base * 0.98) },
    { day: 'Today', price: base },
  ];
  res.json({ crop: row?.crop_name || crop, isReferenceDemo: true, series });
});

// ==========================================
// 5. MARKETPLACE (CROP LISTINGS, ENQUIRIES, OFFERS, ORDERS, REQUIREMENTS)
// ==========================================
app.get('/api/v1/marketplace/listings', optionalAuth, (req: AuthedRequest, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
  const mine = req.query.mine === 'true' && req.user;

  let sql = `
    SELECT l.*, u.name as farmer_name, u.phone as farmer_phone, u.verified_status as farmer_verified, u.village as farmer_village
    FROM crop_listings l
    JOIN users u ON u.id = l.farmer_id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];
  if (mine) {
    sql += ' AND l.farmer_id = ?';
    params.push(req.user!.id);
  } else {
    sql += " AND l.status = 'approved'";
  }
  if (q) {
    sql += ' AND (LOWER(l.crop_name) LIKE LOWER(?) OR LOWER(l.crop_name_hi) LIKE LOWER(?) OR LOWER(l.district) LIKE LOWER(?))';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (category && category !== 'All') {
    sql += ' AND l.category = ?';
    params.push(category);
  }
  if (district && district !== 'All') {
    sql += ' AND l.district = ?';
    params.push(district);
  }
  sql += ' ORDER BY l.created_at DESC';
  const listings = db.prepare(sql).all(...params) as any[];

  let savedIds = new Set<number>();
  if (req.user) {
    const saved = db.prepare('SELECT listing_id FROM saved_listings WHERE user_id = ?').all(req.user.id) as Array<{ listing_id: number }>;
    savedIds = new Set(saved.map((s) => s.listing_id));
  }

  res.json({
    listings: listings.map((l) => ({ ...l, is_saved: savedIds.has(l.id) })),
  });
});

app.post('/api/v1/marketplace/listings', requireAuth, requireRole('farmer', 'admin'), (req: AuthedRequest, res) => {
  const schema = z.object({
    crop_name: z.string().min(2).max(80),
    crop_name_hi: z.string().max(80).optional(),
    category: z.string().min(2).max(40),
    quantity: z.number().positive().max(100000),
    unit: z.enum(['Quintal', 'Kg', 'Ton', 'Crate']),
    expected_price: z.number().positive().max(1000000),
    harvest_date: z.string().min(4).max(30),
    quality_grade: z.string().min(1).max(30),
    district: z.string().min(2).max(50),
    pickup_location: z.string().min(2).max(160),
    description: z.string().max(800).optional().default(''),
    expiry_date: z.string().min(4).max(30),
    image_data_url: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid crop listing' });
  }
  const d = parsed.data;
  let imageUrl = '/images/hero_bihar_farm.jpg';
  if (d.image_data_url) {
    const safeImg = parseSafeImageDataUrl(d.image_data_url);
    if (!safeImg) return res.status(400).json({ error: 'Image must be JPEG/PNG/WebP under 5MB.' });
    imageUrl = safeImg.dataUrl;
  } else {
    const lc = d.crop_name.toLowerCase();
    if (lc.includes('tomato') || lc.includes('टमाटर')) imageUrl = '/images/crop_tomato_fresh.jpg';
    else if (lc.includes('cauliflower') || lc.includes('गोभी')) imageUrl = '/images/crop_cauliflower_harvest.jpg';
    else if (lc.includes('potato') || lc.includes('आलू')) imageUrl = '/images/crop_potato_sacks.jpg';
    else if (lc.includes('pea') || lc.includes('मटर')) imageUrl = '/images/crop_green_peas.jpg';
  }

  const ins = db.prepare(`
    INSERT INTO crop_listings (farmer_id, crop_name, crop_name_hi, category, quantity, unit, expected_price, harvest_date, quality_grade, district, pickup_location, description, image_url, status, expiry_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', ?)
  `).run(
    req.user!.id,
    d.crop_name,
    d.crop_name_hi || d.crop_name,
    d.category,
    d.quantity,
    d.unit,
    d.expected_price,
    d.harvest_date,
    d.quality_grade,
    d.district,
    d.pickup_location,
    d.description,
    imageUrl,
    d.expiry_date
  );
  const listing = db.prepare('SELECT * FROM crop_listings WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json({ listing });
});

app.patch('/api/v1/marketplace/listings/:id/status', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const listing = db.prepare('SELECT * FROM crop_listings WHERE id = ?').get(id) as any;
  if (!listing) return res.status(404).json({ error: 'Listing not found' });
  if (listing.farmer_id !== req.user!.id && req.user!.role !== 'admin') {
    return res.status(403).json({ error: 'Not authorized to modify this listing' });
  }
  const schema = z.object({ status: z.enum(['approved', 'paused', 'sold', 'rejected']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status' });
  db.prepare('UPDATE crop_listings SET status = ? WHERE id = ?').run(parsed.data.status, id);
  res.json({ ok: true, status: parsed.data.status });
});

app.post('/api/v1/marketplace/listings/:id/save', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT 1 FROM saved_listings WHERE user_id = ? AND listing_id = ?').get(req.user!.id, id);
  if (existing) {
    db.prepare('DELETE FROM saved_listings WHERE user_id = ? AND listing_id = ?').run(req.user!.id, id);
    return res.json({ saved: false });
  }
  db.prepare('INSERT INTO saved_listings (user_id, listing_id) VALUES (?, ?)').run(req.user!.id, id);
  res.json({ saved: true });
});

// Buyer Requirements
app.get('/api/v1/marketplace/requirements', (_req, res) => {
  const rows = db.prepare(`
    SELECT r.*, u.name as buyer_name, u.business_name, u.verified_status as buyer_verified, u.phone as buyer_phone
    FROM buyer_requirements r
    JOIN users u ON u.id = r.buyer_id
    ORDER BY r.created_at DESC
  `).all();
  res.json({ requirements: rows });
});

app.post('/api/v1/marketplace/requirements', requireAuth, requireRole('buyer', 'admin'), (req: AuthedRequest, res) => {
  const schema = z.object({
    crop_name: z.string().min(2).max(80),
    quantity_needed: z.number().positive(),
    unit: z.enum(['Quintal', 'Kg', 'Ton']),
    max_price: z.number().positive(),
    district: z.string().min(2).max(50),
    delivery_date: z.string().min(4).max(30),
    notes: z.string().max(400).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid requirement' });
  const d = parsed.data;
  const ins = db.prepare(`
    INSERT INTO buyer_requirements (buyer_id, crop_name, quantity_needed, unit, max_price, district, delivery_date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(req.user!.id, d.crop_name, d.quantity_needed, d.unit, d.max_price, d.district, d.delivery_date, d.notes);
  res.status(201).json({ requirement: db.prepare('SELECT * FROM buyer_requirements WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

// Enquiries
app.get('/api/v1/marketplace/enquiries', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare(`
    SELECT e.*, l.crop_name, l.crop_name_hi, l.expected_price, b.name as buyer_name, b.phone as buyer_phone, f.name as farmer_name, f.phone as farmer_phone
    FROM enquiries e
    JOIN crop_listings l ON l.id = e.listing_id
    JOIN users b ON b.id = e.buyer_id
    JOIN users f ON f.id = e.farmer_id
    WHERE e.farmer_id = ? OR e.buyer_id = ?
    ORDER BY e.created_at DESC
  `).all(req.user!.id, req.user!.id);
  res.json({ enquiries: rows });
});

app.post('/api/v1/marketplace/enquiries', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    listing_id: z.number().int().positive(),
    message: z.string().min(3).max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please enter a valid enquiry message.' });
  const listing = db.prepare('SELECT * FROM crop_listings WHERE id = ?').get(parsed.data.listing_id) as any;
  if (!listing) return res.status(404).json({ error: 'Listing not found' });
  const ins = db.prepare(`
    INSERT INTO enquiries (listing_id, buyer_id, farmer_id, message)
    VALUES (?, ?, ?, ?)
  `).run(listing.id, req.user!.id, listing.farmer_id, parsed.data.message);
  createNotification(
    listing.farmer_id,
    'enquiry',
    `New Enquiry for ${listing.crop_name}`,
    `${listing.crop_name_hi} के लिए नया संदेश`,
    `${req.user!.name}: ${parsed.data.message}`,
    `${req.user!.name}: ${parsed.data.message}`
  );
  res.status(201).json({ enquiry: db.prepare('SELECT * FROM enquiries WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

app.patch('/api/v1/marketplace/enquiries/:id/reply', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const enq = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id) as any;
  if (!enq) return res.status(404).json({ error: 'Enquiry not found' });
  if (enq.farmer_id !== req.user!.id) return res.status(403).json({ error: 'Forbidden' });
  const schema = z.object({ reply: z.string().min(2).max(500) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Reply required' });
  db.prepare("UPDATE enquiries SET reply = ?, status = 'replied' WHERE id = ?").run(parsed.data.reply, id);
  res.json({ ok: true });
});

// Offers & Orders
app.get('/api/v1/marketplace/offers', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare(`
    SELECT o.*, l.crop_name, l.crop_name_hi, l.expected_price, b.name as buyer_name, b.phone as buyer_phone, f.name as farmer_name, f.phone as farmer_phone
    FROM offers o
    JOIN crop_listings l ON l.id = o.listing_id
    JOIN users b ON b.id = o.buyer_id
    JOIN users f ON f.id = o.farmer_id
    WHERE o.farmer_id = ? OR o.buyer_id = ?
    ORDER BY o.created_at DESC
  `).all(req.user!.id, req.user!.id);
  res.json({ offers: rows });
});

app.post('/api/v1/marketplace/offers', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    listing_id: z.number().int().positive(),
    offered_price: z.number().positive().max(1000000),
    quantity: z.number().positive().max(100000),
    notes: z.string().max(400).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid offer' });
  const listing = db.prepare('SELECT * FROM crop_listings WHERE id = ?').get(parsed.data.listing_id) as any;
  if (!listing) return res.status(404).json({ error: 'Listing not found' });
  if (parsed.data.quantity > listing.quantity) {
    return res.status(400).json({ error: `Requested quantity exceeds available stock (${listing.quantity} ${listing.unit}).` });
  }
  const ins = db.prepare(`
    INSERT INTO offers (listing_id, buyer_id, farmer_id, offered_price, quantity, unit, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(listing.id, req.user!.id, listing.farmer_id, parsed.data.offered_price, parsed.data.quantity, listing.unit, parsed.data.notes);
  createNotification(
    listing.farmer_id,
    'offer',
    `New Offer: ₹${parsed.data.offered_price}/${listing.unit}`,
    `नया प्रस्ताव: ₹${parsed.data.offered_price}/${listing.unit}`,
    `${req.user!.name} offered ₹${parsed.data.offered_price}/${listing.unit} for ${parsed.data.quantity} ${listing.unit} of ${listing.crop_name}.`,
    `${req.user!.name} ने ${parsed.data.quantity} ${listing.unit} ${listing.crop_name_hi} के लिए ₹${parsed.data.offered_price} प्रति ${listing.unit} का प्रस्ताव दिया।`
  );
  res.status(201).json({ offer: db.prepare('SELECT * FROM offers WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

app.patch('/api/v1/marketplace/offers/:id', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const offer = db.prepare('SELECT * FROM offers WHERE id = ?').get(id) as any;
  if (!offer) return res.status(404).json({ error: 'Offer not found' });
  if (offer.farmer_id !== req.user!.id && offer.buyer_id !== req.user!.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const schema = z.object({
    action: z.enum(['accept', 'reject', 'counter']),
    counter_price: z.number().positive().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid offer action' });

  const listing = db.prepare('SELECT * FROM crop_listings WHERE id = ?').get(offer.listing_id) as any;
  if (parsed.data.action === 'accept') {
    if (offer.farmer_id !== req.user!.id && offer.status !== 'countered') {
      return res.status(403).json({ error: 'Only the farmer can accept an incoming offer.' });
    }
    const finalPrice = offer.status === 'countered' && offer.counter_price ? offer.counter_price : offer.offered_price;
    const totalAmount = Math.round(finalPrice * offer.quantity);
    db.prepare("UPDATE offers SET status = 'accepted' WHERE id = ?").run(id);
    const ord = db.prepare(`
      INSERT INTO orders (listing_id, offer_id, buyer_id, farmer_id, crop_name, quantity, unit, agreed_price, total_amount, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')
    `).run(offer.listing_id, id, offer.buyer_id, offer.farmer_id, listing.crop_name, offer.quantity, offer.unit, finalPrice, totalAmount);
    createNotification(
      offer.buyer_id,
      'order',
      `Order Confirmed: ${listing.crop_name}`,
      `ऑर्डर पक्का हुआ: ${listing.crop_name_hi}`,
      `Offer accepted at ₹${finalPrice}/${offer.unit}. Total ₹${totalAmount.toLocaleString('en-IN')} (Direct settlement).`,
      `प्रस्ताव ₹${finalPrice}/${offer.unit} पर स्वीकृत। कुल राशि ₹${totalAmount.toLocaleString('en-IN')} (सीधा भुगतान)।`
    );
    return res.json({ status: 'accepted', order: db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(ord.lastInsertRowid)) });
  }

  if (parsed.data.action === 'reject') {
    db.prepare("UPDATE offers SET status = 'rejected' WHERE id = ?").run(id);
    return res.json({ status: 'rejected' });
  }

  if (!parsed.data.counter_price) return res.status(400).json({ error: 'Counter price is required.' });
  db.prepare("UPDATE offers SET status = 'countered', counter_price = ? WHERE id = ?").run(parsed.data.counter_price, id);
  res.json({ status: 'countered', counter_price: parsed.data.counter_price });
});

app.get('/api/v1/marketplace/orders', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare(`
    SELECT o.*, b.name as buyer_name, b.phone as buyer_phone, f.name as farmer_name, f.phone as farmer_phone
    FROM orders o
    JOIN users b ON b.id = o.buyer_id
    JOIN users f ON f.id = o.farmer_id
    WHERE o.farmer_id = ? OR o.buyer_id = ? OR ? = 'admin'
    ORDER BY o.created_at DESC
  `).all(req.user!.id, req.user!.id, req.user!.role);
  res.json({ orders: rows });
});

app.patch('/api/v1/marketplace/orders/:id/status', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as any;
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.farmer_id !== req.user!.id && order.buyer_id !== req.user!.id && req.user!.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const schema = z.object({ status: z.enum(['confirmed', 'packed', 'dispatched', 'delivered', 'cancelled']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status' });
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(parsed.data.status, id);
  res.json({ ok: true, status: parsed.data.status });
});

// ==========================================
// 6. AI CROP DOCTOR, AI KISAN ASSISTANT, AI MARKET ADVISOR
// ==========================================
app.get('/api/v1/ai/diagnoses', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare('SELECT * FROM crop_diagnoses WHERE farmer_id = ? ORDER BY created_at DESC LIMIT 20').all(req.user!.id) as any[];
  res.json({
    diagnoses: rows.map((r) => ({ ...r, ai_report: JSON.parse(r.ai_report_json) })),
  });
});

app.post('/api/v1/ai/crop-doctor', requireAuth, rateLimit('ai-doctor', 15, 60_000), async (req: AuthedRequest, res) => {
  const schema = z.object({
    crop_name: z.string().min(2).max(60),
    growth_stage: z.string().min(2).max(60),
    symptoms: z.string().min(3).max(500),
    user_notes: z.string().max(500).optional().default(''),
    language: z.enum(['hi', 'en']).optional(),
    image_data_url: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please select crop and symptoms.' });
  }
  const d = parsed.data;
  const safeImg = d.image_data_url ? parseSafeImageDataUrl(d.image_data_url) : null;
  if (d.image_data_url && !safeImg) {
    return res.status(400).json({ error: 'Invalid image format or file exceeds 5MB.' });
  }

  try {
    const lang = d.language || req.user!.language || 'hi';
    const report = await runAiCropDoctor({
      cropName: d.crop_name,
      growthStage: d.growth_stage,
      symptoms: d.symptoms,
      userNotes: d.user_notes,
      language: lang,
      district: req.user!.district,
      imageBase64: safeImg?.base64,
      imageMimeType: safeImg?.mimeType,
    });

    const ins = db.prepare(`
      INSERT INTO crop_diagnoses (farmer_id, crop_name, growth_stage, symptoms, user_notes, image_data_url, ai_report_json, severity, language)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user!.id,
      d.crop_name,
      d.growth_stage,
      d.symptoms,
      d.user_notes,
      safeImg?.dataUrl || '',
      JSON.stringify(report),
      report.severity || 'Uncertain',
      lang
    );

    res.json({
      id: Number(ins.lastInsertRowid),
      report,
    });
  } catch (err: any) {
    const rawMsg = String(err?.message || err || '');
    const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
    const safeMsg = apiKey ? rawMsg.split(apiKey).join('[REDACTED]') : rawMsg;
    console.error('[AI Crop Doctor error]', safeMsg);

    if (safeMsg.includes('GEMINI_API_KEY_MISSING')) {
      return res.status(503).json({
        error: 'Gemini AI key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    if (/PERMISSION_DENIED|API_KEY_INVALID|403/i.test(safeMsg)) {
      return res.status(403).json({
        error: 'Gemini API key appears invalid or unauthorized. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    if (/RESOURCE_EXHAUSTED|quota|429/i.test(safeMsg)) {
      return res.status(429).json({
        error: 'AI analysis quota limit reached temporarily. Please wait a minute and try again.',
      });
    }
    res.status(502).json({
      error: 'AI Crop Doctor could not complete analysis right now. Please try again with a clear crop photo or symptoms.',
    });
  }
});

app.get('/api/v1/ai/chat/history', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare('SELECT id, role, content, crop_context, created_at FROM chat_messages WHERE user_id = ? ORDER BY id ASC LIMIT 40').all(req.user!.id);
  res.json({ messages: rows });
});

app.delete('/api/v1/ai/chat/history', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('DELETE FROM chat_messages WHERE user_id = ?').run(req.user!.id);
  res.json({ cleared: true });
});

app.post('/api/v1/ai/chat', requireAuth, rateLimit('ai-chat', 25, 60_000), async (req: AuthedRequest, res) => {
  const schema = z.object({
    message: z.string().min(1).max(1000),
    language: z.enum(['hi', 'en']).optional(),
    crop_context: z.string().max(100).optional(),
    image_data_url: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Message cannot be empty.' });

  const d = parsed.data;
  const safeImg = d.image_data_url ? parseSafeImageDataUrl(d.image_data_url) : null;
  if (d.image_data_url && !safeImg) {
    return res.status(400).json({ error: 'Image must be JPEG/PNG/WebP under 5MB.' });
  }

  try {
    const prices = db.prepare('SELECT crop_name, mandi_name, district, modal_price, min_price, max_price, unit FROM market_prices LIMIT 20').all() as any[];
    const schemes = db.prepare('SELECT title_en, title_hi, scope, benefits_en, official_url FROM agricultural_schemes WHERE is_verified = 1').all() as any[];
    const history = db.prepare('SELECT role, content FROM chat_messages WHERE user_id = ? ORDER BY id DESC LIMIT 6').all(req.user!.id) as Array<{ role: 'user' | 'assistant'; content: string }>;
    history.reverse();

    const verifiedMarketContext = prices
      .map((p) => `${p.crop_name} @ ${p.mandi_name} (${p.district}): Modal ₹${p.modal_price}/${p.unit} (Range ₹${p.min_price}-₹${p.max_price})`)
      .join('\n');
    const verifiedSchemesContext = schemes
      .map((s) => `${s.title_en} (${s.title_hi}) [${s.scope}]: ${s.benefits_en} (${s.official_url})`)
      .join('\n');

    const result = await runAiKisanAssistant({
      message: d.message,
      language: d.language || req.user!.language || 'hi',
      district: req.user!.district,
      cropContext: d.crop_context,
      history,
      verifiedMarketContext,
      verifiedSchemesContext,
      imageBase64: safeImg?.base64,
      imageMimeType: safeImg?.mimeType,
    });

    db.prepare('INSERT INTO chat_messages (user_id, session_id, role, content, crop_context, location_context) VALUES (?, ?, ?, ?, ?, ?)').run(
      req.user!.id,
      `user-${req.user!.id}`,
      'user',
      d.message,
      d.crop_context || '',
      req.user!.district
    );
    db.prepare('INSERT INTO chat_messages (user_id, session_id, role, content, crop_context, location_context) VALUES (?, ?, ?, ?, ?, ?)').run(
      req.user!.id,
      `user-${req.user!.id}`,
      'assistant',
      result.reply,
      d.crop_context || '',
      req.user!.district
    );

    res.json({ reply: result.reply });
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes('GEMINI_API_KEY_MISSING')) {
      return res.status(503).json({ error: 'Gemini AI key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.' });
    }
    res.status(502).json({ error: 'AI Kisan Assistant could not respond right now.' });
  }
});

app.post('/api/v1/ai/market-advisor', requireAuth, rateLimit('ai-market', 15, 60_000), async (req: AuthedRequest, res) => {
  const schema = z.object({
    question: z.string().min(3).max(400),
    language: z.enum(['hi', 'en']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please ask a market question.' });

  try {
    const prices = db.prepare('SELECT crop_name, mandi_name, district, modal_price, min_price, max_price, distance_km, trend, unit, updated_at FROM market_prices').all() as any[];
    const ctx = prices
      .map((p) => `${p.crop_name} @ ${p.mandi_name} (${p.district}, ${p.distance_km}km): Modal ₹${p.modal_price}/${p.unit}, Min ₹${p.min_price}, Max ₹${p.max_price}, Trend: ${p.trend}`)
      .join('\n');
    const result = await runAiMarketAdvisor(parsed.data.question, parsed.data.language || req.user!.language || 'hi', ctx);
    res.json(result);
  } catch (err: any) {
    if (String(err?.message || '').includes('GEMINI_API_KEY_MISSING')) {
      return res.status(503).json({ error: 'Gemini AI key is not configured on the server.' });
    }
    res.status(502).json({ error: 'AI Market Advisor is temporarily unavailable.' });
  }
});

// ==========================================
// 7. TRANSPORT, STORAGE, EQUIPMENT SERVICES
// ==========================================
app.get('/api/v1/transport/vehicles', (req, res) => {
  const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';
  let sql = 'SELECT * FROM transport_vehicles WHERE available = 1';
  const params: string[] = [];
  if (type && type !== 'All') {
    sql += ' AND vehicle_type = ?';
    params.push(type);
  }
  sql += ' ORDER BY verified DESC, rating DESC';
  res.json({ vehicles: db.prepare(sql).all(...params) });
});

app.post('/api/v1/transport/vehicles', requireAuth, requireRole('provider', 'admin'), (req: AuthedRequest, res) => {
  const schema = z.object({
    vehicle_type: z.string().min(2).max(50),
    vehicle_name: z.string().min(2).max(80),
    capacity_quintals: z.number().positive(),
    service_districts: z.string().min(2).max(160),
    rate_per_km: z.number().positive(),
    base_charge: z.number().nonnegative(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid vehicle details' });
  const d = parsed.data;
  const ins = db.prepare(`
    INSERT INTO transport_vehicles (provider_id, provider_name, phone, vehicle_type, vehicle_name, capacity_quintals, service_districts, rate_per_km, base_charge, available, verified)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `).run(req.user!.id, req.user!.name, req.user!.phone, d.vehicle_type, d.vehicle_name, d.capacity_quintals, d.service_districts, d.rate_per_km, d.base_charge, req.user!.verified_status === 'verified' ? 1 : 0);
  res.status(201).json({ vehicle: db.prepare('SELECT * FROM transport_vehicles WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

app.get('/api/v1/transport/bookings', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare(`
    SELECT tb.*, tv.vehicle_name, tv.vehicle_type, tv.provider_name, tv.provider_id, tv.phone as provider_phone, u.name as farmer_name, u.phone as farmer_phone
    FROM transport_bookings tb
    JOIN transport_vehicles tv ON tv.id = tb.vehicle_id
    JOIN users u ON u.id = tb.farmer_id
    WHERE tb.farmer_id = ? OR tv.provider_id = ? OR ? = 'admin'
    ORDER BY tb.created_at DESC
  `).all(req.user!.id, req.user!.id, req.user!.role);
  res.json({ bookings: rows });
});

app.post('/api/v1/transport/bookings', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    vehicle_id: z.number().int().positive(),
    pickup_location: z.string().min(2).max(160),
    destination: z.string().min(2).max(160),
    crop_type: z.string().min(2).max(60),
    quantity_quintals: z.number().positive(),
    required_date: z.string().min(4).max(30),
    estimated_distance_km: z.number().positive().max(2000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid booking' });
  const d = parsed.data;
  const vehicle = db.prepare('SELECT * FROM transport_vehicles WHERE id = ?').get(d.vehicle_id) as any;
  if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
  const estimatedCost = Math.round(vehicle.base_charge + d.estimated_distance_km * vehicle.rate_per_km);
  const ins = db.prepare(`
    INSERT INTO transport_bookings (farmer_id, vehicle_id, pickup_location, destination, crop_type, quantity_quintals, required_date, estimated_distance_km, estimated_cost, driver_contact)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(req.user!.id, d.vehicle_id, d.pickup_location, d.destination, d.crop_type, d.quantity_quintals, d.required_date, d.estimated_distance_km, estimatedCost, vehicle.phone);
  createNotification(
    vehicle.provider_id,
    'transport',
    'New Transport Booking Request',
    'नई परिवहन बुकिंग प्राप्त हुई',
    `${req.user!.name} requested ${vehicle.vehicle_name} from ${d.pickup_location} to ${d.destination}.`,
    `${req.user!.name} ने ${d.pickup_location} से ${d.destination} के लिए ${vehicle.vehicle_name} बुक किया।`
  );
  res.status(201).json({ booking: db.prepare('SELECT * FROM transport_bookings WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

app.patch('/api/v1/transport/bookings/:id/status', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const booking = db.prepare(`
    SELECT tb.*, tv.provider_id FROM transport_bookings tb JOIN transport_vehicles tv ON tv.id = tb.vehicle_id WHERE tb.id = ?
  `).get(id) as any;
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (booking.farmer_id !== req.user!.id && booking.provider_id !== req.user!.id && req.user!.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const schema = z.object({ status: z.enum(['requested', 'accepted', 'driver_assigned', 'pickup_completed', 'in_transit', 'delivered', 'cancelled']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status' });
  db.prepare('UPDATE transport_bookings SET status = ? WHERE id = ?').run(parsed.data.status, id);
  res.json({ ok: true, status: parsed.data.status });
});

// Storage
app.get('/api/v1/storage/facilities', (req, res) => {
  const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
  const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';
  let sql = 'SELECT * FROM storage_facilities WHERE 1=1';
  const params: string[] = [];
  if (district && district !== 'All') {
    sql += ' AND district = ?';
    params.push(district);
  }
  if (type && type !== 'All') {
    sql += ' AND storage_type = ?';
    params.push(type);
  }
  sql += ' ORDER BY verified DESC, available_capacity_mt DESC';
  res.json({ facilities: db.prepare(sql).all(...params) });
});

app.post('/api/v1/storage/facilities', requireAuth, requireRole('provider', 'admin'), (req: AuthedRequest, res) => {
  const schema = z.object({
    facility_name: z.string().min(2).max(120),
    storage_type: z.string().min(2).max(50),
    district: z.string().min(2).max(50),
    address: z.string().min(4).max(200),
    total_capacity_mt: z.number().positive(),
    available_capacity_mt: z.number().nonnegative(),
    price_per_quintal_month: z.number().positive(),
    compatible_crops: z.string().min(2).max(200),
    facilities_list: z.string().max(240).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid storage facility' });
  const d = parsed.data;
  const coords = BIHAR_DISTRICTS[d.district] || BIHAR_DISTRICTS.Nalanda;
  const ins = db.prepare(`
    INSERT INTO storage_facilities (provider_id, provider_name, facility_name, storage_type, district, address, total_capacity_mt, available_capacity_mt, price_per_quintal_month, compatible_crops, facilities_list, verified, lat, lng)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(req.user!.id, req.user!.name, d.facility_name, d.storage_type, d.district, d.address, d.total_capacity_mt, d.available_capacity_mt, d.price_per_quintal_month, d.compatible_crops, d.facilities_list, req.user!.verified_status === 'verified' ? 1 : 0, coords.lat, coords.lng);
  res.status(201).json({ facility: db.prepare('SELECT * FROM storage_facilities WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

app.get('/api/v1/storage/bookings', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare(`
    SELECT sb.*, sf.facility_name, sf.district, sf.storage_type, sf.provider_id, u.name as farmer_name, u.phone as farmer_phone
    FROM storage_bookings sb
    JOIN storage_facilities sf ON sf.id = sb.facility_id
    JOIN users u ON u.id = sb.farmer_id
    WHERE sb.farmer_id = ? OR sf.provider_id = ? OR ? = 'admin'
    ORDER BY sb.created_at DESC
  `).all(req.user!.id, req.user!.id, req.user!.role);
  res.json({ bookings: rows });
});

app.post('/api/v1/storage/bookings', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    facility_id: z.number().int().positive(),
    crop_name: z.string().min(2).max(60),
    quantity_quintals: z.number().positive(),
    duration_months: z.number().int().min(1).max(12),
    start_date: z.string().min(4).max(30),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid storage booking' });
  const d = parsed.data;
  const fac = db.prepare('SELECT * FROM storage_facilities WHERE id = ?').get(d.facility_id) as any;
  if (!fac) return res.status(404).json({ error: 'Storage facility not found' });
  const estimatedCost = Math.round(d.quantity_quintals * d.duration_months * fac.price_per_quintal_month);
  const ins = db.prepare(`
    INSERT INTO storage_bookings (farmer_id, facility_id, crop_name, quantity_quintals, duration_months, start_date, estimated_cost)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(req.user!.id, d.facility_id, d.crop_name, d.quantity_quintals, d.duration_months, d.start_date, estimatedCost);
  createNotification(
    fac.provider_id,
    'storage',
    'New Storage Booking Request',
    'नई कोल्ड स्टोरेज बुकिंग',
    `${req.user!.name} requested ${d.quantity_quintals} Qtl storage for ${d.crop_name}.`,
    `${req.user!.name} ने ${d.crop_name} (${d.quantity_quintals} क्विंटल) के लिए बुकिंग भेजी।`
  );
  res.status(201).json({ booking: db.prepare('SELECT * FROM storage_bookings WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

app.patch('/api/v1/storage/bookings/:id/status', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT sb.*, sf.provider_id FROM storage_bookings sb JOIN storage_facilities sf ON sf.id = sb.facility_id WHERE sb.id = ?').get(id) as any;
  if (!row) return res.status(404).json({ error: 'Booking not found' });
  if (row.farmer_id !== req.user!.id && row.provider_id !== req.user!.id && req.user!.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  const parsed = z.object({ status: z.enum(['requested', 'confirmed', 'stored', 'released', 'cancelled']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status' });
  db.prepare('UPDATE storage_bookings SET status = ? WHERE id = ?').run(parsed.data.status, id);
  res.json({ ok: true });
});

// Equipment
app.get('/api/v1/equipment', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  let sql = 'SELECT * FROM equipment_items WHERE available = 1';
  const params: string[] = [];
  if (category && category !== 'All') {
    sql += ' AND category = ?';
    params.push(category);
  }
  sql += ' ORDER BY verified DESC, rating DESC';
  res.json({ equipment: db.prepare(sql).all(...params) });
});

app.post('/api/v1/equipment', requireAuth, requireRole('provider', 'admin'), (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().min(2).max(100),
    name_hi: z.string().max(100).optional(),
    category: z.string().min(2).max(50),
    district: z.string().min(2).max(50),
    hourly_rate: z.number().positive(),
    daily_rate: z.number().positive(),
    operator_included: z.boolean(),
    specs: z.string().min(2).max(240),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid equipment' });
  const d = parsed.data;
  const ins = db.prepare(`
    INSERT INTO equipment_items (provider_id, provider_name, name, name_hi, category, district, hourly_rate, daily_rate, operator_included, specs, image_url, available, verified)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '/images/service_tractor_field.jpg', 1, ?)
  `).run(req.user!.id, req.user!.name, d.name, d.name_hi || d.name, d.category, d.district, d.hourly_rate, d.daily_rate, d.operator_included ? 1 : 0, d.specs, req.user!.verified_status === 'verified' ? 1 : 0);
  res.status(201).json({ item: db.prepare('SELECT * FROM equipment_items WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

app.get('/api/v1/equipment/bookings', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare(`
    SELECT eb.*, eq.name as equipment_name, eq.category, eq.provider_id, eq.provider_name, u.name as farmer_name, u.phone as farmer_phone
    FROM equipment_bookings eb
    JOIN equipment_items eq ON eq.id = eb.equipment_id
    JOIN users u ON u.id = eb.farmer_id
    WHERE eb.farmer_id = ? OR eq.provider_id = ? OR ? = 'admin'
    ORDER BY eb.created_at DESC
  `).all(req.user!.id, req.user!.id, req.user!.role);
  res.json({ bookings: rows });
});

app.post('/api/v1/equipment/bookings', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    equipment_id: z.number().int().positive(),
    rental_date: z.string().min(4).max(30),
    duration_type: z.enum(['hourly', 'daily']),
    duration_count: z.number().int().min(1).max(30),
    location: z.string().min(2).max(160),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid booking' });
  const d = parsed.data;
  const eq = db.prepare('SELECT * FROM equipment_items WHERE id = ?').get(d.equipment_id) as any;
  if (!eq) return res.status(404).json({ error: 'Equipment not found' });
  const rate = d.duration_type === 'hourly' ? eq.hourly_rate : eq.daily_rate;
  const estimatedCost = Math.round(rate * d.duration_count);
  const ins = db.prepare(`
    INSERT INTO equipment_bookings (farmer_id, equipment_id, rental_date, duration_type, duration_count, estimated_cost, location)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(req.user!.id, d.equipment_id, d.rental_date, d.duration_type, d.duration_count, estimatedCost, d.location);
  createNotification(
    eq.provider_id,
    'equipment',
    'New Equipment Rental Request',
    'कृषि यंत्र बुकिंग अनुरोध',
    `${req.user!.name} booked ${eq.name} for ${d.duration_count} ${d.duration_type}.`,
    `${req.user!.name} ने ${eq.name_hi} की बुकिंग भेजी।`
  );
  res.status(201).json({ booking: db.prepare('SELECT * FROM equipment_bookings WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

app.patch('/api/v1/equipment/bookings/:id/status', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT eb.*, eq.provider_id FROM equipment_bookings eb JOIN equipment_items eq ON eq.id = eb.equipment_id WHERE eb.id = ?').get(id) as any;
  if (!row) return res.status(404).json({ error: 'Booking not found' });
  if (row.farmer_id !== req.user!.id && row.provider_id !== req.user!.id && req.user!.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  const parsed = z.object({ status: z.enum(['requested', 'confirmed', 'completed', 'cancelled']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status' });
  db.prepare('UPDATE equipment_bookings SET status = ? WHERE id = ?').run(parsed.data.status, id);
  res.json({ ok: true });
});

// ==========================================
// 8. SCHEMES, LOANS & INSURANCE ASSISTANCE
// ==========================================
app.get('/api/v1/schemes', (req, res) => {
  const scope = typeof req.query.scope === 'string' ? req.query.scope : '';
  let sql = 'SELECT * FROM agricultural_schemes WHERE is_verified = 1';
  const params: string[] = [];
  if (scope && scope !== 'All') {
    sql += ' AND scope = ?';
    params.push(scope);
  }
  const rows = db.prepare(sql).all(...params) as any[];
  res.json({
    schemes: rows.map((s) => ({ ...s, documents: JSON.parse(s.documents_json) })),
  });
});

app.get('/api/v1/assistance-requests', requireAuth, (req: AuthedRequest, res) => {
  const rows = db.prepare('SELECT * FROM assistance_requests WHERE user_id = ? ORDER BY created_at DESC').all(req.user!.id);
  res.json({ requests: rows });
});

app.post('/api/v1/assistance-requests', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    scheme_or_loan_type: z.string().min(2).max(120),
    category: z.enum(['loan', 'insurance', 'scheme']),
    district: z.string().min(2).max(50),
    land_acres: z.number().nonnegative().max(1000).optional().default(0),
    notes: z.string().max(400).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid request' });
  const d = parsed.data;
  const ins = db.prepare(`
    INSERT INTO assistance_requests (user_id, scheme_or_loan_type, category, district, land_acres, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.user!.id, d.scheme_or_loan_type, d.category, d.district, d.land_acres, d.notes);
  res.status(201).json({ request: db.prepare('SELECT * FROM assistance_requests WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

// ==========================================
// 9. FARM MANAGEMENT (FARMS, CALENDAR, EXPENSES, INCOME)
// ==========================================
app.get('/api/v1/farmer/overview', requireAuth, async (req: AuthedRequest, res) => {
  const uid = req.user!.id;
  const farms = db.prepare('SELECT * FROM farms WHERE farmer_id = ? ORDER BY id DESC').all(uid);
  const listingsCount = (db.prepare("SELECT COUNT(*) as c FROM crop_listings WHERE farmer_id = ? AND status = 'approved'").get(uid) as { c: number }).c;
  const enquiriesCount = (db.prepare("SELECT COUNT(*) as c FROM enquiries WHERE farmer_id = ? AND status = 'open'").get(uid) as { c: number }).c;
  const offersCount = (db.prepare("SELECT COUNT(*) as c FROM offers WHERE farmer_id = ? AND status = 'pending'").get(uid) as { c: number }).c;
  const ordersCount = (db.prepare("SELECT COUNT(*) as c FROM orders WHERE farmer_id = ? AND status != 'cancelled'").get(uid) as { c: number }).c;
  const totalExpenses = (db.prepare('SELECT COALESCE(SUM(amount), 0) as s FROM farm_expenses WHERE farmer_id = ?').get(uid) as { s: number }).s;
  const totalIncome = (db.prepare('SELECT COALESCE(SUM(total_amount), 0) as s FROM farm_incomes WHERE farmer_id = ?').get(uid) as { s: number }).s;
  const latestDiagnosis = db.prepare('SELECT id, crop_name, severity, created_at, ai_report_json FROM crop_diagnoses WHERE farmer_id = ? ORDER BY id DESC LIMIT 1').get(uid) as any;
  const activities = db.prepare('SELECT * FROM farm_activities WHERE farmer_id = ? ORDER BY due_date ASC LIMIT 6').all(uid);
  const unreadNotifs = (db.prepare('SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND is_read = 0').get(uid) as { c: number }).c;

  const weather = await fetchDistrictWeather(req.user!.district);
  res.json({
    farms,
    stats: {
      listingsCount,
      enquiriesCount,
      offersCount,
      ordersCount,
      totalExpenses,
      totalIncome,
      unreadNotifs,
    },
    latestDiagnosis: latestDiagnosis ? { ...latestDiagnosis, ai_report: JSON.parse(latestDiagnosis.ai_report_json) } : null,
    activities,
    weather,
  });
});

app.get('/api/v1/farmer/farms', requireAuth, (req: AuthedRequest, res) => {
  res.json({ farms: db.prepare('SELECT * FROM farms WHERE farmer_id = ? ORDER BY id DESC').all(req.user!.id) });
});

app.post('/api/v1/farmer/farms', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().min(2).max(80),
    location: z.string().min(2).max(120),
    district: z.string().min(2).max(50),
    area_acres: z.number().positive().max(1000),
    soil_type: z.string().min(2).max(60),
    irrigation_source: z.string().min(2).max(60),
    current_crop: z.string().max(80).optional().default(''),
    growth_stage: z.string().max(80).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid farm input' });
  const d = parsed.data;
  const ins = db.prepare(`
    INSERT INTO farms (farmer_id, name, location, district, area_acres, soil_type, irrigation_source, current_crop, growth_stage)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(req.user!.id, d.name, d.location, d.district, d.area_acres, d.soil_type, d.irrigation_source, d.current_crop, d.growth_stage);
  res.status(201).json({ farm: db.prepare('SELECT * FROM farms WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

app.get('/api/v1/farmer/activities', requireAuth, (req: AuthedRequest, res) => {
  res.json({ activities: db.prepare('SELECT * FROM farm_activities WHERE farmer_id = ? ORDER BY due_date ASC').all(req.user!.id) });
});

app.post('/api/v1/farmer/activities', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    crop_name: z.string().min(2).max(60),
    activity_type: z.string().min(2).max(40),
    title: z.string().min(2).max(140),
    due_date: z.string().min(4).max(30),
    growth_stage: z.string().max(50).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid activity' });
  const d = parsed.data;
  const ins = db.prepare(`
    INSERT INTO farm_activities (farmer_id, crop_name, activity_type, title, due_date, growth_stage)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.user!.id, d.crop_name, d.activity_type, d.title, d.due_date, d.growth_stage);
  res.status(201).json({ activity: db.prepare('SELECT * FROM farm_activities WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

app.patch('/api/v1/farmer/activities/:id/toggle', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const act = db.prepare('SELECT * FROM farm_activities WHERE id = ?').get(id) as any;
  if (!act || act.farmer_id !== req.user!.id) return res.status(404).json({ error: 'Activity not found' });
  const nextVal = act.completed === 1 ? 0 : 1;
  db.prepare('UPDATE farm_activities SET completed = ? WHERE id = ?').run(nextVal, id);
  res.json({ completed: nextVal === 1 });
});

app.get('/api/v1/farmer/ledger', requireAuth, (req: AuthedRequest, res) => {
  const expenses = db.prepare('SELECT * FROM farm_expenses WHERE farmer_id = ? ORDER BY expense_date DESC').all(req.user!.id);
  const incomes = db.prepare('SELECT * FROM farm_incomes WHERE farmer_id = ? ORDER BY sale_date DESC').all(req.user!.id);
  res.json({ expenses, incomes });
});

app.post('/api/v1/farmer/expenses', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    crop_name: z.string().min(2).max(60),
    category: z.string().min(2).max(40),
    amount: z.number().positive().max(10000000),
    expense_date: z.string().min(4).max(30),
    notes: z.string().max(300).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid expense' });
  const d = parsed.data;
  const ins = db.prepare(`
    INSERT INTO farm_expenses (farmer_id, crop_name, category, amount, expense_date, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.user!.id, d.crop_name, d.category, d.amount, d.expense_date, d.notes);
  res.status(201).json({ expense: db.prepare('SELECT * FROM farm_expenses WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

app.post('/api/v1/farmer/incomes', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    crop_name: z.string().min(2).max(60),
    quantity: z.number().positive(),
    unit: z.string().min(1).max(20),
    sale_price: z.number().positive(),
    buyer_name: z.string().min(2).max(100),
    sale_date: z.string().min(4).max(30),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid income record' });
  const d = parsed.data;
  const totalAmount = Math.round(d.quantity * d.sale_price);
  const ins = db.prepare(`
    INSERT INTO farm_incomes (farmer_id, crop_name, quantity, unit, sale_price, total_amount, buyer_name, sale_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(req.user!.id, d.crop_name, d.quantity, d.unit, d.sale_price, totalAmount, d.buyer_name, d.sale_date);
  res.status(201).json({ income: db.prepare('SELECT * FROM farm_incomes WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

// ==========================================
// 10. NOTIFICATIONS & SUPPORT
// ==========================================
app.get('/api/v1/notifications', requireAuth, (req: AuthedRequest, res) => {
  const notifications = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 40').all(req.user!.id);
  const prefs = db.prepare('SELECT * FROM notification_preferences WHERE user_id = ?').get(req.user!.id);
  res.json({ notifications, preferences: prefs });
});

app.post('/api/v1/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.id);
  res.json({ ok: true });
});

app.put('/api/v1/notifications/preferences', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    in_app: z.boolean(),
    sms: z.boolean(),
    whatsapp: z.boolean(),
    email: z.boolean(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid preferences' });
  const d = parsed.data;
  db.prepare(`
    INSERT INTO notification_preferences (user_id, in_app, sms, whatsapp, email)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET in_app = excluded.in_app, sms = excluded.sms, whatsapp = excluded.whatsapp, email = excluded.email
  `).run(req.user!.id, d.in_app ? 1 : 0, d.sms ? 1 : 0, d.whatsapp ? 1 : 0, d.email ? 1 : 0);
  res.json({ ok: true });
});

app.get('/api/v1/support/tickets', requireAuth, (req: AuthedRequest, res) => {
  const rows = req.user!.role === 'admin'
    ? db.prepare('SELECT st.*, u.name as user_name FROM support_tickets st JOIN users u ON u.id = st.user_id ORDER BY st.created_at DESC').all()
    : db.prepare('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC').all(req.user!.id);
  res.json({ tickets: rows });
});

app.post('/api/v1/support/tickets', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    category: z.string().min(2).max(50),
    subject: z.string().min(3).max(120),
    description: z.string().min(5).max(1000),
    phone: z.string().min(10).max(15),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid ticket' });
  const d = parsed.data;
  const ins = db.prepare(`
    INSERT INTO support_tickets (user_id, category, subject, description, phone)
    VALUES (?, ?, ?, ?, ?)
  `).run(req.user!.id, d.category, d.subject, d.description, d.phone);
  res.status(201).json({ ticket: db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(Number(ins.lastInsertRowid)) });
});

// ==========================================
// 11. ADMIN PANEL APIS
// ==========================================
app.get('/api/v1/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
  const users = db.prepare('SELECT id, phone, name, username, email, role, verified_status, is_suspended, district, state, country, provider_type, business_name, created_at FROM users ORDER BY id DESC').all();
  const listings = db.prepare(`
    SELECT l.*, u.name as farmer_name FROM crop_listings l JOIN users u ON u.id = l.farmer_id ORDER BY l.created_at DESC
  `).all();
  const schemes = db.prepare('SELECT * FROM agricultural_schemes ORDER BY id DESC').all();
  const marketPrices = db.prepare('SELECT * FROM market_prices ORDER BY id DESC').all();
  const tickets = db.prepare('SELECT st.*, u.name as user_name FROM support_tickets st JOIN users u ON u.id = st.user_id ORDER BY st.created_at DESC').all();
  const auditLogs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 30').all();
  const aiDiagnosesCount = (db.prepare('SELECT COUNT(*) as c FROM crop_diagnoses').get() as { c: number }).c;
  const aiMessagesCount = (db.prepare('SELECT COUNT(*) as c FROM chat_messages').get() as { c: number }).c;
  const ordersCount = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;

  res.json({
    users,
    listings,
    schemes,
    marketPrices,
    tickets,
    auditLogs,
    metrics: {
      aiDiagnosesCount,
      aiMessagesCount,
      ordersCount,
    },
  });
});

app.patch('/api/v1/admin/users/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    verified_status: z.enum(['not_verified', 'pending', 'verified', 'rejected']).optional(),
    is_suspended: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payload' });
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
  if (!target) return res.status(404).json({ error: 'User not found' });

  if (parsed.data.verified_status) {
    db.prepare('UPDATE users SET verified_status = ? WHERE id = ?').run(parsed.data.verified_status, id);
    if (target.role === 'provider') {
      const vFlag = parsed.data.verified_status === 'verified' ? 1 : 0;
      db.prepare('UPDATE transport_vehicles SET verified = ? WHERE provider_id = ?').run(vFlag, id);
      db.prepare('UPDATE storage_facilities SET verified = ? WHERE provider_id = ?').run(vFlag, id);
      db.prepare('UPDATE equipment_items SET verified = ? WHERE provider_id = ?').run(vFlag, id);
    }
    logAudit(req.user!.id, 'admin', 'update_verification', 'user', id, `Status -> ${parsed.data.verified_status}`);
  }
  if (typeof parsed.data.is_suspended === 'boolean' && target.role !== 'admin') {
    db.prepare('UPDATE users SET is_suspended = ? WHERE id = ?').run(parsed.data.is_suspended ? 1 : 0, id);
    logAudit(req.user!.id, 'admin', parsed.data.is_suspended ? 'suspend_user' : 'unsuspend_user', 'user', id, '');
  }
  res.json({ ok: true });
});

app.patch('/api/v1/admin/market-prices/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    min_price: z.number().positive(),
    max_price: z.number().positive(),
    modal_price: z.number().positive(),
    trend: z.enum(['up', 'down', 'stable']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid price update' });
  const d = parsed.data;
  db.prepare(`
    UPDATE market_prices SET min_price = ?, max_price = ?, modal_price = ?, trend = ?, is_demo = 0, data_source = 'Admin Verified Mandi Entry', updated_at = datetime('now')
    WHERE id = ?
  `).run(d.min_price, d.max_price, d.modal_price, d.trend, id);
  logAudit(req.user!.id, 'admin', 'update_market_price', 'market_price', id, `Modal ₹${d.modal_price}`);
  res.json({ ok: true });
});

app.patch('/api/v1/admin/tickets/:id', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    status: z.enum(['open', 'in_progress', 'resolved']),
    admin_notes: z.string().max(500).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid ticket update' });
  db.prepare('UPDATE support_tickets SET status = ?, admin_notes = ? WHERE id = ?').run(parsed.data.status, parsed.data.admin_notes, id);
  logAudit(req.user!.id, 'admin', 'update_ticket', 'support_ticket', id, parsed.data.status);
  res.json({ ok: true });
});

app.post('/api/v1/admin/impersonate/:userId', requireAuth, requireRole('admin'), rateLimit('admin-impersonate', 30, 60_000), (req: AuthedRequest, res) => {
  if (req.user!.impersonated_by) {
    return res.status(403).json({ error: 'Cannot switch accounts from an impersonated session.' });
  }
  const targetId = Number(req.params.userId);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return res.status(400).json({ error: 'Invalid user ID.' });
  }
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId) as any;
  if (!target) {
    return res.status(404).json({ error: 'User account not found.' });
  }
  if (target.role === 'admin') {
    return res.status(403).json({ error: 'Administrators can only access farmer, buyer, and service provider accounts.' });
  }
  if (target.is_suspended === 1) {
    return res.status(400).json({ error: 'This account is suspended. Restore it before accessing it.' });
  }

  const token = signToken(
    {
      id: target.id,
      phone: target.phone,
      name: target.name,
      role: target.role,
      verified_status: target.verified_status,
      district: target.district,
      state: target.state,
      language: target.language,
      provider_type: target.provider_type,
    },
    { impersonatedBy: req.user!.id, expiresInSeconds: 60 * 60 * 2 }
  );

  logAudit(
    req.user!.id,
    'admin',
    'admin_impersonate_started',
    'user',
    target.id,
    `Accessed ${target.role} account: ${target.name} (${target.phone})`
  );

  res.json({
    token,
    user: sanitizeUser(target),
    impersonated_by: req.user!.id,
  });
});

app.post('/api/v1/admin/stop-impersonation', requireAuth, (req: AuthedRequest, res) => {
  if (req.user?.impersonated_by) {
    logAudit(
      req.user.impersonated_by,
      'admin',
      'admin_impersonate_ended',
      'user',
      req.user.id,
      `Exited ${req.user.role} account: ${req.user.name}`
    );
  }
  res.json({ ok: true });
});

// ==========================================
// VITE DEV MIDDLEWARE / PRODUCTION STATIC
// ==========================================
async function startServer() {
  const publicImagesPath = path.resolve(process.cwd(), 'public/images');
  if (fs.existsSync(publicImagesPath)) {
    app.use('/images', express.static(publicImagesPath));
  }
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriTechOne server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
