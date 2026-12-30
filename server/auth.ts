import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';

export type UserRole = 'farmer' | 'buyer' | 'provider' | 'admin';

export interface AuthUser {
  id: number;
  phone: string;
  name: string;
  role: UserRole;
  verified_status: string;
  district: string;
  state: string;
  language: 'hi' | 'en';
  provider_type: string | null;
  impersonated_by?: number;
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
}

const EPHEMERAL_JWT_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_JWT_SECRET;
}

export function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecret(secret: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(secret, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function signToken(user: AuthUser, options?: { impersonatedBy?: number; expiresInSeconds?: number }): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const ttl = options?.expiresInSeconds ?? (options?.impersonatedBy ? 60 * 60 * 2 : 60 * 60 * 24 * 7);
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const body: Record<string, unknown> = { sub: user.id, role: user.role, exp };
  if (options?.impersonatedBy) {
    body.imp = options.impersonatedBy;
  }
  const payload = Buffer.from(JSON.stringify(body)).toString('base64url');
  const data = `${header}.${payload}`;
  const sig = crypto.createHmac('sha256', getJwtSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token: string): { sub: number; role: UserRole; impersonated_by?: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;
    const data = `${header}.${payload}`;
    const expectedSig = crypto.createHmac('sha256', getJwtSecret()).update(data).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.sub || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return {
      sub: Number(parsed.sub),
      role: parsed.role,
      impersonated_by: parsed.imp ? Number(parsed.imp) : undefined,
    };
  } catch {
    return null;
  }
}

export function loadUserById(id: number): AuthUser | null {
  const row = db.prepare(`
    SELECT id, phone, name, role, verified_status, is_suspended, district, state, language, provider_type
    FROM users WHERE id = ?
  `).get(id) as (AuthUser & { is_suspended: number }) | undefined;
  if (!row || row.is_suspended === 1) return null;
  return {
    id: row.id,
    phone: row.phone,
    name: row.name,
    role: row.role,
    verified_status: row.verified_status,
    district: row.district,
    state: row.state,
    language: row.language,
    provider_type: row.provider_type,
  };
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const claims = verifyToken(token);
    if (claims) {
      const user = loadUserById(claims.sub);
      if (user) {
        if (claims.impersonated_by) user.impersonated_by = claims.impersonated_by;
        req.user = user;
      }
    }
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const token = authHeader.slice(7).trim();
  const claims = verifyToken(token);
  if (!claims) {
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
  const user = loadUserById(claims.sub);
  if (!user) {
    return res.status(401).json({ error: 'Account unavailable or suspended.' });
  }
  if (claims.impersonated_by) {
    user.impersonated_by = claims.impersonated_by;
  }
  req.user = user;
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to perform this action.' });
    }
    next();
  };
}

// Simple in-memory sliding-window rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(keyPrefix: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please wait a moment before trying again.' });
    }
    bucket.count += 1;
    next();
  };
}

export function logAudit(actorId: number | null, actorRole: string, action: string, targetType: string, targetId: string | number, details = '') {
  db.prepare(`
    INSERT INTO audit_logs (actor_id, actor_role, action, target_type, target_id, details)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(actorId, actorRole, action, targetType, String(targetId), details);
}
