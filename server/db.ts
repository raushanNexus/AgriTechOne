import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'kisanone.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      username TEXT DEFAULT '',
      email TEXT DEFAULT '',
      role TEXT NOT NULL CHECK(role IN ('farmer', 'buyer', 'provider', 'admin')),
      password_hash TEXT,
      verified_status TEXT NOT NULL DEFAULT 'not_verified' CHECK(verified_status IN ('not_verified', 'pending', 'verified', 'rejected')),
      is_suspended INTEGER NOT NULL DEFAULT 0,
      village TEXT DEFAULT '',
      block TEXT DEFAULT '',
      district TEXT DEFAULT 'Patna',
      state TEXT DEFAULT 'Bihar',
      country TEXT DEFAULT 'India',
      pincode TEXT DEFAULT '',
      language TEXT NOT NULL DEFAULT 'hi' CHECK(language IN ('hi', 'en')),
      avatar_url TEXT DEFAULT '',
      farm_size TEXT DEFAULT '',
      experience_years INTEGER DEFAULT 0,
      crop_interests TEXT DEFAULT '',
      provider_type TEXT DEFAULT NULL,
      business_name TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS farms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      district TEXT NOT NULL,
      area_acres REAL NOT NULL,
      soil_type TEXT NOT NULL,
      irrigation_source TEXT NOT NULL,
      current_crop TEXT DEFAULT '',
      growth_stage TEXT DEFAULT '',
      crop_history TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS crop_listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      crop_name_hi TEXT NOT NULL,
      category TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'Quintal',
      expected_price REAL NOT NULL,
      harvest_date TEXT NOT NULL,
      quality_grade TEXT NOT NULL DEFAULT 'Grade A',
      district TEXT NOT NULL,
      pickup_location TEXT NOT NULL,
      description TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'approved' CHECK(status IN ('pending', 'approved', 'paused', 'sold', 'rejected')),
      expiry_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS saved_listings (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      listing_id INTEGER NOT NULL REFERENCES crop_listings(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, listing_id)
    );

    CREATE TABLE IF NOT EXISTS buyer_requirements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      quantity_needed REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'Quintal',
      max_price REAL NOT NULL,
      district TEXT NOT NULL,
      delivery_date TEXT NOT NULL,
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'fulfilled', 'closed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL REFERENCES crop_listings(id) ON DELETE CASCADE,
      buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'replied', 'closed')),
      reply TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL REFERENCES crop_listings(id) ON DELETE CASCADE,
      buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      offered_price REAL NOT NULL,
      quantity REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'Quintal',
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'rejected', 'countered')),
      counter_price REAL DEFAULT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL REFERENCES crop_listings(id) ON DELETE CASCADE,
      offer_id INTEGER DEFAULT NULL REFERENCES offers(id) ON DELETE SET NULL,
      buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'Quintal',
      agreed_price REAL NOT NULL,
      total_amount REAL NOT NULL,
      payment_note TEXT NOT NULL DEFAULT 'Direct settlement between farmer and buyer',
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'packed', 'dispatched', 'delivered', 'cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS crop_diagnoses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      growth_stage TEXT NOT NULL,
      symptoms TEXT NOT NULL,
      user_notes TEXT DEFAULT '',
      image_data_url TEXT DEFAULT '',
      ai_report_json TEXT NOT NULL,
      severity TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'hi',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
      content TEXT NOT NULL,
      crop_context TEXT DEFAULT '',
      location_context TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS market_prices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      crop_name TEXT NOT NULL,
      crop_name_hi TEXT NOT NULL,
      category TEXT NOT NULL,
      mandi_name TEXT NOT NULL,
      district TEXT NOT NULL,
      state TEXT NOT NULL DEFAULT 'Bihar',
      min_price REAL NOT NULL,
      max_price REAL NOT NULL,
      modal_price REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'Quintal',
      trend TEXT NOT NULL CHECK(trend IN ('up', 'down', 'stable')),
      distance_km REAL NOT NULL DEFAULT 15,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      data_source TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transport_vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      vehicle_type TEXT NOT NULL,
      vehicle_name TEXT NOT NULL,
      capacity_quintals REAL NOT NULL,
      service_districts TEXT NOT NULL,
      rate_per_km REAL NOT NULL,
      base_charge REAL NOT NULL,
      available INTEGER NOT NULL DEFAULT 1,
      verified INTEGER NOT NULL DEFAULT 1,
      rating REAL NOT NULL DEFAULT 4.6,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transport_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      vehicle_id INTEGER NOT NULL REFERENCES transport_vehicles(id) ON DELETE CASCADE,
      pickup_location TEXT NOT NULL,
      destination TEXT NOT NULL,
      crop_type TEXT NOT NULL,
      quantity_quintals REAL NOT NULL,
      required_date TEXT NOT NULL,
      estimated_distance_km REAL NOT NULL DEFAULT 35,
      estimated_cost REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'requested' CHECK(status IN ('requested', 'accepted', 'driver_assigned', 'pickup_completed', 'in_transit', 'delivered', 'cancelled')),
      driver_contact TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS storage_facilities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider_name TEXT NOT NULL,
      facility_name TEXT NOT NULL,
      storage_type TEXT NOT NULL,
      district TEXT NOT NULL,
      address TEXT NOT NULL,
      total_capacity_mt REAL NOT NULL,
      available_capacity_mt REAL NOT NULL,
      price_per_quintal_month REAL NOT NULL,
      min_booking_quintals REAL NOT NULL DEFAULT 10,
      compatible_crops TEXT NOT NULL,
      facilities_list TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 1,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS storage_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      facility_id INTEGER NOT NULL REFERENCES storage_facilities(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      quantity_quintals REAL NOT NULL,
      duration_months INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      estimated_cost REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'requested' CHECK(status IN ('requested', 'confirmed', 'stored', 'released', 'cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS equipment_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider_name TEXT NOT NULL,
      name TEXT NOT NULL,
      name_hi TEXT NOT NULL,
      category TEXT NOT NULL,
      district TEXT NOT NULL,
      hourly_rate REAL NOT NULL,
      daily_rate REAL NOT NULL,
      operator_included INTEGER NOT NULL DEFAULT 1,
      specs TEXT NOT NULL,
      image_url TEXT DEFAULT '',
      available INTEGER NOT NULL DEFAULT 1,
      verified INTEGER NOT NULL DEFAULT 1,
      rating REAL NOT NULL DEFAULT 4.7,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS equipment_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      equipment_id INTEGER NOT NULL REFERENCES equipment_items(id) ON DELETE CASCADE,
      rental_date TEXT NOT NULL,
      duration_type TEXT NOT NULL CHECK(duration_type IN ('hourly', 'daily')),
      duration_count INTEGER NOT NULL,
      estimated_cost REAL NOT NULL,
      location TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'requested' CHECK(status IN ('requested', 'confirmed', 'completed', 'cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS agricultural_schemes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title_en TEXT NOT NULL,
      title_hi TEXT NOT NULL,
      scope TEXT NOT NULL CHECK(scope IN ('Central', 'Bihar State')),
      category TEXT NOT NULL,
      description_en TEXT NOT NULL,
      description_hi TEXT NOT NULL,
      eligibility_en TEXT NOT NULL,
      eligibility_hi TEXT NOT NULL,
      benefits_en TEXT NOT NULL,
      benefits_hi TEXT NOT NULL,
      documents_json TEXT NOT NULL,
      process_en TEXT NOT NULL,
      process_hi TEXT NOT NULL,
      deadline TEXT NOT NULL,
      official_source TEXT NOT NULL,
      official_url TEXT NOT NULL,
      last_verified_date TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS assistance_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scheme_or_loan_type TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('loan', 'insurance', 'scheme')),
      district TEXT NOT NULL,
      land_acres REAL DEFAULT 0,
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted', 'reviewing', 'guided')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS farm_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      farm_id INTEGER DEFAULT NULL REFERENCES farms(id) ON DELETE SET NULL,
      crop_name TEXT NOT NULL,
      activity_type TEXT NOT NULL,
      title TEXT NOT NULL,
      due_date TEXT NOT NULL,
      growth_stage TEXT DEFAULT '',
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS farm_expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      expense_date TEXT NOT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS farm_incomes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit TEXT NOT NULL DEFAULT 'Quintal',
      sale_price REAL NOT NULL,
      total_amount REAL NOT NULL,
      buyer_name TEXT NOT NULL,
      sale_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      title_en TEXT NOT NULL,
      title_hi TEXT NOT NULL,
      body_en TEXT NOT NULL,
      body_hi TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      channel TEXT NOT NULL DEFAULT 'in_app',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notification_preferences (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      in_app INTEGER NOT NULL DEFAULT 1,
      sms INTEGER NOT NULL DEFAULT 1,
      whatsapp INTEGER NOT NULL DEFAULT 1,
      email INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      phone TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'in_progress', 'resolved')),
      admin_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER DEFAULT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT DEFAULT '',
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Backward-compatible migrations for existing databases
  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  const colNames = new Set(userCols.map((c) => c.name));
  if (!colNames.has('username')) {
    db.exec("ALTER TABLE users ADD COLUMN username TEXT DEFAULT '';");
  }
  if (!colNames.has('country')) {
    db.exec("ALTER TABLE users ADD COLUMN country TEXT DEFAULT 'India';");
  }
  if (!colNames.has('email')) {
    db.exec("ALTER TABLE users ADD COLUMN email TEXT DEFAULT '';");
  }
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique ON users(LOWER(email)) WHERE email IS NOT NULL AND email != '';");

  // Idempotent migration: move legacy /src/assets/images/* URLs to /images/* served from public/images
  const legacyImageUpdates: Array<[string, string]> = [
    ['/src/assets/images/farmer_avatar_bihar_1796317077519.jpg', '/images/farmer_avatar_bihar.jpg'],
    ['/src/assets/images/crop_tomato_fresh_1796317075917.jpg', '/images/crop_tomato_fresh.jpg'],
    ['/src/assets/images/crop_cauliflower_harvest_1796317077292.jpg', '/images/crop_cauliflower_harvest.jpg'],
    ['/src/assets/images/crop_potato_sacks_1796317077017.jpg', '/images/crop_potato_sacks.jpg'],
    ['/src/assets/images/service_tractor_field_1796317078461.jpg', '/images/service_tractor_field.jpg'],
    ['/src/assets/images/hero_bihar_farm_1796317075932.jpg', '/images/hero_bihar_farm.jpg'],
  ];
  const updUserAvatar = db.prepare('UPDATE users SET avatar_url = ? WHERE avatar_url = ?');
  const updCropImg = db.prepare('UPDATE crop_listings SET image_url = ? WHERE image_url = ?');
  const updEqImg = db.prepare('UPDATE equipment_items SET image_url = ? WHERE image_url = ?');
  for (const [oldUrl, newUrl] of legacyImageUpdates) {
    updUserAvatar.run(newUrl, oldUrl);
    updCropImg.run(newUrl, oldUrl);
    updEqImg.run(newUrl, oldUrl);
  }
  // Assign dedicated green peas photo to pea listings previously reusing the hero image
  db.prepare(`
    UPDATE crop_listings
    SET image_url = '/images/crop_green_peas.jpg'
    WHERE (LOWER(crop_name) LIKE '%pea%' OR crop_name_hi LIKE '%मटर%')
      AND (image_url = '/images/hero_bihar_farm.jpg' OR image_url = '/src/assets/images/hero_bihar_farm_1796317075932.jpg' OR image_url = '')
  `).run();

  seedInitialData();
}

function seedInitialData() {
  const userCount = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  if (userCount > 0) return;

  // Seed initial users (Farmer, Buyer, Service Provider) - Admin is claimed separately or via ADMIN_EMAIL / ADMIN_PASSWORD env vars
  const insertUser = db.prepare(`
    INSERT INTO users (phone, name, role, verified_status, village, block, district, state, pincode, language, avatar_url, farm_size, experience_years, crop_interests, provider_type, business_name)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const farmerRes = insertUser.run(
    '9876543210',
    'Ramesh Kumar Yadav',
    'farmer',
    'verified',
    'Chandi',
    'Harnaut',
    'Nalanda',
    'Bihar',
    '803110',
    'hi',
    '/images/farmer_avatar_bihar.jpg',
    '4.5 Acres',
    16,
    'Tomato, Cauliflower, Potato, Wheat',
    null,
    ''
  );
  const farmerId = Number(farmerRes.lastInsertRowid);

  const farmer2Res = insertUser.run(
    '9835112233',
    'Sunita Devi',
    'farmer',
    'verified',
    'Lalganj',
    'Hajipur',
    'Vaishali',
    'Bihar',
    '844121',
    'hi',
    '',
    '2.8 Acres',
    11,
    'Cauliflower, Peas, Mustard',
    null,
    ''
  );
  const farmer2Id = Number(farmer2Res.lastInsertRowid);

  const buyerRes = insertUser.run(
    '9123456780',
    'Patna Fresh Agro Traders',
    'buyer',
    'verified',
    'Mithapur',
    'Patna Sadar',
    'Patna',
    'Bihar',
    '800001',
    'en',
    '',
    '',
    9,
    'Tomato, Cauliflower, Potato, Peas',
    null,
    'Patna Fresh Agro Traders Pvt. Ltd.'
  );
  const buyerId = Number(buyerRes.lastInsertRowid);

  const providerRes = insertUser.run(
    '9431098765',
    'Kosi Krishi & Transport Seva',
    'provider',
    'verified',
    'Industrial Area',
    'Hajipur',
    'Vaishali',
    'Bihar',
    '844101',
    'hi',
    '',
    '',
    8,
    '',
    'transport',
    'Kosi Krishi & Cold Chain Seva'
  );
  const providerId = Number(providerRes.lastInsertRowid);

  // Notification preferences
  for (const uid of [farmerId, farmer2Id, buyerId, providerId]) {
    db.prepare('INSERT INTO notification_preferences (user_id, in_app, sms, whatsapp, email) VALUES (?, 1, 1, 1, 0)').run(uid);
  }

  // Farms
  const insertFarm = db.prepare(`
    INSERT INTO farms (farmer_id, name, location, district, area_acres, soil_type, irrigation_source, current_crop, growth_stage, crop_history)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const farm1 = insertFarm.run(farmerId, 'Purab Khet Plot', 'Chandi, Harnaut', 'Nalanda', 2.5, 'Alluvial Loam (दोमट मिट्टी)', 'Solar Borewell + Canal', 'Tomato (टमाटर)', 'Fruiting / फल लगना', 'Rabi Wheat -> Kharif Paddy -> Tomato');
  insertFarm.run(farmerId, 'Nadi Kinare Bigha', 'Chandi East', 'Nalanda', 2.0, 'Sandy Loam (बलुई दोमट)', 'Tube Well', 'Cauliflower (फूलगोभी)', 'Curd Formation / फूल बनना', 'Potato -> Maize -> Cauliflower');

  // Crop Listings
  const insertListing = db.prepare(`
    INSERT INTO crop_listings (farmer_id, crop_name, crop_name_hi, category, quantity, unit, expected_price, harvest_date, quality_grade, district, pickup_location, description, image_url, status, expiry_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', ?)
  `);
  const l1 = insertListing.run(
    farmerId, 'Tomato (Desi Hybrid)', 'टमाटर (देसी हाइब्रिड)', 'Vegetables', 45, 'Quintal', 2250,
    '2026-12-08', 'Grade A', 'Nalanda', 'Chandi Mor, Harnaut, Nalanda',
    'Freshly picked firm red tomatoes suitable for Patna and regional wholesale mandis. Graded in 25kg crates.',
    '/images/crop_tomato_fresh.jpg', '2026-12-25'
  );
  const l2 = insertListing.run(
    farmerId, 'Cauliflower (Snowball)', 'फूलगोभी (स्नोबॉल)', 'Vegetables', 30, 'Quintal', 1950,
    '2026-12-06', 'Grade A', 'Nalanda', 'Chandi Village, Nalanda',
    'Tight white curds harvested early morning, zero black spot, ready for immediate pickup.',
    '/images/crop_cauliflower_harvest.jpg', '2026-12-20'
  );
  const l3 = insertListing.run(
    farmer2Id, 'Potato (Kufri Jyoti)', 'आलू (कुफरी ज्योति)', 'Vegetables', 80, 'Quintal', 1650,
    '2026-12-04', 'Grade A', 'Vaishali', 'Lalganj Road, Vaishali',
    'Clean sorted medium-to-large potatoes packed in 50kg jute bags.',
    '/images/crop_potato_sacks.jpg', '2026-12-30'
  );
  insertListing.run(
    farmer2Id, 'Green Peas (Azad P-3)', 'हरी मटर (आज़ाद पी-3)', 'Vegetables', 22, 'Quintal', 3400,
    '2026-12-07', 'Grade A+', 'Vaishali', 'Hajipur Block, Vaishali',
    'Sweet tender green pods harvested daily in morning batch.',
    '/images/crop_green_peas.jpg', '2026-12-18'
  );

  // Buyer Requirement
  db.prepare(`
    INSERT INTO buyer_requirements (buyer_id, crop_name, quantity_needed, unit, max_price, district, delivery_date, notes)
    VALUES (?, 'Tomato', 100, 'Quintal', 2350, 'Patna', '2026-12-12', 'Need firm red grade-A tomatoes in plastic crates for Mithapur mandi.')
  `).run(buyerId);

  // Enquiry & Offer & Order
  const listing1Id = Number(l1.lastInsertRowid);
  db.prepare(`
    INSERT INTO enquiries (listing_id, buyer_id, farmer_id, message, status)
    VALUES (?, ?, ?, 'Kya 40 quintal tamatar Patna Mithapur tak bhejne ke liye crate available hai?', 'open')
  `).run(listing1Id, buyerId, farmerId);

  const offer1 = db.prepare(`
    INSERT INTO offers (listing_id, buyer_id, farmer_id, offered_price, quantity, unit, status, notes)
    VALUES (?, ?, ?, 2200, 25, 'Quintal', 'pending', 'Immediate pickup from Harnaut road with cash/UPI settlement at weighbridge.')
  `).run(listing1Id, buyerId, farmerId);

  db.prepare(`
    INSERT INTO orders (listing_id, offer_id, buyer_id, farmer_id, crop_name, quantity, unit, agreed_price, total_amount, status)
    VALUES (?, ?, ?, ?, 'Cauliflower (Snowball)', 15, 'Quintal', 1900, 28500, 'packed')
  `).run(Number(l2.lastInsertRowid), Number(offer1.lastInsertRowid), buyerId, farmerId);

  // Market Prices (Labeled clearly as Reference / Demo Mandi Snapshot with source & timestamp)
  const insertPrice = db.prepare(`
    INSERT INTO market_prices (crop_name, crop_name_hi, category, mandi_name, district, state, min_price, max_price, modal_price, unit, trend, distance_km, lat, lng, data_source, is_demo, updated_at)
    VALUES (?, ?, ?, ?, ?, 'Bihar', ?, ?, ?, 'Quintal', ?, ?, ?, ?, 'Bihar Agri Mandi Reference Board (Demo Snapshot)', 1, datetime('now'))
  `);

  const marketSeed: Array<[string, string, string, string, string, number, number, number, 'up' | 'down' | 'stable', number, number, number]> = [
    ['Tomato', 'टमाटर', 'Vegetables', 'Bihar Sharif Mandi', 'Nalanda', 1950, 2450, 2220, 'up', 14, 25.1995, 85.5245],
    ['Tomato', 'टमाटर', 'Vegetables', 'Mithapur Bazar Samiti', 'Patna', 2100, 2600, 2380, 'up', 52, 25.5941, 85.1376],
    ['Tomato', 'टमाटर', 'Vegetables', 'Hajipur Sabzi Mandi', 'Vaishali', 2000, 2400, 2240, 'stable', 64, 25.6858, 85.2089],
    ['Tomato', 'टमाटर', 'Vegetables', 'Muzaffarpur Bazar Samiti', 'Muzaffarpur', 1900, 2350, 2150, 'down', 112, 26.1209, 85.3647],
    ['Cauliflower', 'फूलगोभी', 'Vegetables', 'Bihar Sharif Mandi', 'Nalanda', 1650, 2100, 1900, 'up', 14, 25.1995, 85.5245],
    ['Cauliflower', 'फूलगोभी', 'Vegetables', 'Mithapur Bazar Samiti', 'Patna', 1800, 2300, 2050, 'up', 52, 25.5941, 85.1376],
    ['Cauliflower', 'फूलगोभी', 'Vegetables', 'Gaya Krishi Mandi', 'Gaya', 1700, 2150, 1920, 'stable', 85, 24.7914, 85.0002],
    ['Potato', 'आलू', 'Vegetables', 'Bihar Sharif Mandi', 'Nalanda', 1450, 1780, 1620, 'stable', 14, 25.1995, 85.5245],
    ['Potato', 'आलू', 'Vegetables', 'Hajipur Sabzi Mandi', 'Vaishali', 1500, 1850, 1680, 'up', 64, 25.6858, 85.2089],
    ['Potato', 'आलू', 'Vegetables', 'Samastipur Mandi', 'Samastipur', 1400, 1720, 1580, 'down', 96, 25.8629, 85.7810],
    ['Peas', 'हरी मटर', 'Vegetables', 'Mithapur Bazar Samiti', 'Patna', 3100, 3800, 3450, 'up', 52, 25.5941, 85.1376],
    ['Peas', 'हरी मटर', 'Vegetables', 'Muzaffarpur Bazar Samiti', 'Muzaffarpur', 2950, 3550, 3250, 'stable', 112, 26.1209, 85.3647],
    ['Wheat', 'गेहूं', 'Grains', 'Patna FCI / Samiti', 'Patna', 2300, 2550, 2425, 'stable', 52, 25.5941, 85.1376],
    ['Rice', 'धान / चावल', 'Grains', 'Bhagalpur Mandi', 'Bhagalpur', 2280, 2650, 2440, 'up', 185, 25.2425, 86.9842],
    ['Onion', 'प्याज', 'Vegetables', 'Bihar Sharif Mandi', 'Nalanda', 2400, 2900, 2650, 'up', 14, 25.1995, 85.5245],
    ['Maize', 'मक्का', 'Grains', 'Purnia Gulabbagh Mandi', 'Purnia', 2050, 2380, 2210, 'up', 260, 25.7771, 87.4753],
  ];
  for (const row of marketSeed) {
    insertPrice.run(...row);
  }

  // Transport Vehicles
  const insertVehicle = db.prepare(`
    INSERT INTO transport_vehicles (provider_id, provider_name, phone, vehicle_type, vehicle_name, capacity_quintals, service_districts, rate_per_km, base_charge, available, verified, rating)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)
  `);
  const v1 = insertVehicle.run(providerId, 'Kosi Krishi & Transport Seva', '9431098765', 'Pickup truck', 'Mahindra Bolero Pik-Up FB', 17, 'Nalanda, Patna, Vaishali', 22, 450, 4.8);
  insertVehicle.run(providerId, 'Kosi Krishi & Transport Seva', '9431098765', 'Mini truck', 'Tata Ace Gold Diesel', 10, 'Nalanda, Patna, Gaya', 18, 350, 4.6);
  insertVehicle.run(providerId, 'Magadh Agro Logistics', '9934556677', 'Tractor trolley', 'Swaraj 744 FE + Hydraulic Trolley', 40, 'Nalanda, Nawada, Jehanabad', 28, 500, 4.7);
  insertVehicle.run(providerId, 'Ganga Cold Chain Carriers', '9431223344', 'Refrigerated vehicle', 'Eicher Pro 2059 Reefer', 50, 'Patna, Muzaffarpur, Bhagalpur, Delhi Corridor', 42, 1200, 4.9);

  db.prepare(`
    INSERT INTO transport_bookings (farmer_id, vehicle_id, pickup_location, destination, crop_type, quantity_quintals, required_date, estimated_distance_km, estimated_cost, status, driver_contact)
    VALUES (?, ?, 'Chandi, Harnaut, Nalanda', 'Mithapur Bazar Samiti, Patna', 'Tomato', 15, '2026-12-09', 54, 1638, 'accepted', '9431098765')
  `).run(farmerId, Number(v1.lastInsertRowid));

  // Storage Facilities
  const insertStorage = db.prepare(`
    INSERT INTO storage_facilities (provider_id, provider_name, facility_name, storage_type, district, address, total_capacity_mt, available_capacity_mt, price_per_quintal_month, min_booking_quintals, compatible_crops, facilities_list, verified, lat, lng)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  insertStorage.run(providerId, 'Kosi Krishi & Cold Chain Seva', 'Nalanda Kisan Cold Storage', 'Cold storage', 'Nalanda', 'NH-20, Bihar Sharif Bypass, Nalanda', 2500, 640, 140, 10, 'Potato, Tomato, Cauliflower, Peas, Fruits', '24x7 DG Backup, Digital Temp Telemetry, Grading Shed', 25.2102, 85.5180);
  insertStorage.run(providerId, 'Vaishali Agri Warehousing', 'Hajipur Gramin Warehouse', 'Grain storage', 'Vaishali', 'Industrial Area Phase II, Hajipur', 1800, 520, 65, 20, 'Wheat, Rice, Maize, Pulses, Mustard', 'Moisture Testing, Pest-Proof Pallets, Weighbridge', 25.6890, 85.2150);
  insertStorage.run(providerId, 'Patna Fresh Multi-Chamber', 'Phulwari Multi-Temp Cold Hub', 'Vegetable storage', 'Patna', 'Phulwari Sharif Road, Patna', 1200, 290, 165, 5, 'Tomato, Cauliflower, Green Peas, Leafy Vegetables', 'Pre-Cooling Chamber, Crate Rental, Loading Dock', 25.5760, 85.0750);

  // Equipment Rentals
  const insertEq = db.prepare(`
    INSERT INTO equipment_items (provider_id, provider_name, name, name_hi, category, district, hourly_rate, daily_rate, operator_included, specs, image_url, available, verified, rating)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)
  `);
  insertEq.run(providerId, 'Kosi Krishi & Transport Seva', 'Mahindra Yuvo 575 + 6ft Rotavator', 'महिंद्रा युवो 575 + रोटावेटर', 'Rotavator', 'Nalanda', 850, 5200, 1, '45 HP Tractor with 42-blade heavy duty rotavator; fuel + operator included', '/images/service_tractor_field.jpg', 4.9);
  insertEq.run(providerId, 'Kosi Krishi & Transport Seva', 'Agri Drone Precision Sprayer (10L)', 'कृषि ड्रोन स्प्रेयर (10 लीटर)', 'Drone spraying services', 'Nalanda', 600, 3800, 1, 'Covers 1 acre in 8 minutes; trained DGCA-certified pilot included', '/images/hero_bihar_farm.jpg', 4.8);
  insertEq.run(providerId, 'Magadh Agro Machinery', 'Zero-Till Seed Cum Fertilizer Drill', 'जीरो-टिल सीड ड्रिल मशीन', 'Seeder', 'Patna', 650, 4000, 1, '9-tyne precision wheat & maize planter for moisture conservation', '', 4.7);
  insertEq.run(providerId, 'Vaishali Farm Tools', 'Solar / Diesel 5HP Irrigation Pump', '5 एचपी सिंचाई पंप', 'Water pump', 'Vaishali', 220, 1200, 0, 'High-discharge centrifugal pump with 200ft delivery pipe', '', 4.5);

  // Verified Government Schemes (Central + Bihar State)
  const insertScheme = db.prepare(`
    INSERT INTO agricultural_schemes (title_en, title_hi, scope, category, description_en, description_hi, eligibility_en, eligibility_hi, benefits_en, benefits_hi, documents_json, process_en, process_hi, deadline, official_source, official_url, last_verified_date, is_verified)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  insertScheme.run(
    'PM-KISAN Samman Nidhi Yojana', 'पीएम-किसान सम्मान निधि योजना', 'Central', 'Farmer Welfare',
    'Direct income support of ₹6,000 per year in three equal installments to eligible landholding farmer families.',
    'पात्र भूमिधारक किसान परिवारों को तीन समान किस्तों में प्रति वर्ष ₹6,000 की सीधी आय सहायता।',
    'Small and marginal landholding farmer families as per state land records, excluding institutional landholders and income-tax payers.',
    'राज्य भूमि रिकॉर्ड के अनुसार भूमिधारक किसान परिवार (आयकर दाता और संस्थागत भूमिधारक अपात्र हैं)।',
    '₹2,000 every 4 months directly via DBT into bank account.',
    'हर 4 महीने में ₹2,000 सीधे बैंक खाते (DBT) में।',
    JSON.stringify(['Land ownership record (खतौनी / LPC)', 'Bank passbook linked with DBT', 'Mobile number & identity verification (e-KYC)']),
    'Register via PM-KISAN portal or nearest CSC / Agriculture Coordinator with DBT registration.',
    'पीएम-किसान पोर्टल या नजदीकी CSC / कृषि समन्वयक के माध्यम से पंजीकरण और e-KYC कराएं।',
    'Open year-round (e-KYC required before each installment)',
    'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    'https://pmkisan.gov.in/',
    '2026-11-15'
  );
  insertScheme.run(
    'Bihar Krishi Yantrikaran Yojana (Farm Mechanization Subsidy)', 'बिहार कृषि यांत्रिकरण योजना (कृषि यंत्र अनुदान)', 'Bihar State', 'Equipment Subsidy',
    'Subsidy from Bihar Agriculture Department on tractors, rotavators, threshers, seed drills, and power tillers.',
    'बिहार कृषि विभाग द्वारा रोटावेटर, थ्रेशर, सीड ड्रिल, पंप सेट और कृषि यंत्रों की खरीद पर अनुदान।',
    'Farmers registered on Bihar DBT Agriculture portal with valid land details or lease declaration (category-wise subsidy rates apply).',
    'बिहार DBT कृषि पोर्टल पर पंजीकृत किसान (श्रेणी और यंत्र के अनुसार अनुदान प्रतिशत अलग-अलग है)।',
    '40% to 80% subsidy depending on equipment type and farmer category as per official Bihar notification.',
    'आधिकारिक बिहार अधिसूचना के अनुसार यंत्र और श्रेणी के आधार पर 40% से 80% तक अनुदान।',
    JSON.stringify(['Bihar DBT Farmer Registration ID', 'Land possession certificate / rent receipt', 'Bank account passbook', 'Category certificate if applicable']),
    'Apply online on OFMAS Bihar portal when district target window opens and await permit approval before purchase.',
    'जिला लक्ष्य खुलने पर बिहार OFMAS पोर्टल पर ऑनलाइन आवेदन करें और स्वीकृति पत्र मिलने के बाद ही यंत्र खरीदें।',
    'Seasonal district-wise windows announced on OFMAS Bihar',
    'Department of Agriculture, Government of Bihar',
    'https://farmech.bih.nic.in/',
    '2026-11-20'
  );
  insertScheme.run(
    'Bihar Rajya Fasal Sahayata Yojana', 'बिहार राज्य फसल सहायता योजना', 'Bihar State', 'Crop Insurance / Relief',
    'Bihar state crop loss compensation scheme providing financial assistance to raiyat and non-raiyat farmers without premium payment.',
    'बिहार राज्य की फसल क्षति सहायता योजना जिसमें रैयत और गैर-रैयत किसानों को बिना प्रीमियम दिए फसल नुकसान पर सहायता मिलती है।',
    'Farmers cultivating notified crops (Wheat, Paddy, Maize, Potato, Tomato, etc.) in Bihar during Kharif/Rabi seasons.',
    'बिहार में अधिसूचित फसलों (धान, गेहूं, मक्का, आलू, टमाटर आदि) की खेती करने वाले रैयत और गैर-रैयत किसान।',
    'Up to ₹7,500/hectare (for >20% loss) or ₹10,000/hectare (for >20% yield shortfall up to 2 hectares) as per Bihar Cooperative Dept rules.',
    'बिहार सहकारिता विभाग के नियमों के अनुसार 20% से अधिक क्षति पर ₹7,500 से ₹10,000 प्रति हेक्टेयर सहायता (अधिकतम 2 हेक्टेयर)।',
    JSON.stringify(['DBT Registration Number', 'Land record (LPC/Receipt) for Raiyat or Self-declaration for Non-Raiyat', 'Bank account details']),
    'Apply online on Bihar Cooperative Department portal during notified Rabi/Kharif window.',
    'अधिसूचित रबी/खरीफ अवधि में बिहार सहकारिता विभाग के पोर्टल पर ऑनलाइन आवेदन करें।',
    'Rabi window typically closes March 31; Kharif closes October 31',
    'Cooperative Department, Government of Bihar',
    'https://pacsonline.bih.nic.in/',
    '2026-11-18'
  );
  insertScheme.run(
    'Kisan Credit Card (KCC) & Modified Interest Subvention', 'किसान क्रेडिट कार्ड (KCC) एवं ब्याज अनुदान योजना', 'Central', 'Loan Program',
    'Timely short-term crop credit from banks at subsidized interest rates for seeds, fertilizers, and farm operations.',
    'बीज, खाद और खेती के खर्चों के लिए बैंकों से कम ब्याज दर पर समय पर अल्पकालिक कृषि ऋण।',
    'All farmers, tenant farmers, sharecroppers, and SHGs/JLGs engaged in agriculture or allied activities.',
    'कृषि और संबद्ध कार्यों से जुड़े सभी किसान, बटाईदार और स्वयं सहायता समूह।',
    'Credit limit based on Scale of Finance; 4% effective interest rate on prompt repayment up to ₹3 lakh as per RBI/NABARD norms.',
    'फसल के अनुसार ऋण सीमा; समय पर चुकाने पर ₹3 लाख तक प्रभावी ब्याज दर 4% (नियमानुसार)।',
    JSON.stringify(['KCC Application Form', 'Land documents / tenancy proof', '2 passport photographs', 'Identity & address KYC at bank branch']),
    'Submit KCC application at nearest nationalized/cooperative/RRB bank branch or via CSC.',
    'नजदीकी बैंक शाखा (ग्रामीण/सहकारी/राष्ट्रीयकृत बैंक) या CSC के माध्यम से आवेदन जमा करें।',
    'Open year-round at participating banks',
    'Department of Agriculture & NABARD / RBI',
    'https://www.myscheme.gov.in/',
    '2026-11-10'
  );
  insertScheme.run(
    'Bihar Diesel Anudan & Solar Irrigation (PM-KUSUM)', 'बिहार डीजल अनुदान एवं सौर सिंचाई (पीएम-कुसुम)', 'Bihar State', 'Irrigation Scheme',
    'Support for irrigation diesel expenses during deficit rain and subsidized standalone solar pumps for fields.',
    'कम बारिश की स्थिति में सिंचाई के लिए डीजल अनुदान और खेतों में सोलर पंप लगाने हेतु सब्सिडी।',
    'Farmers registered on Bihar DBT Agriculture portal using diesel pumps or applying for solar pump installation.',
    'बिहार DBT पोर्टल पर पंजीकृत किसान जो सिंचाई हेतु डीजल पंप या सोलर पंप के लिए आवेदन करते हैं।',
    'Per-irrigation diesel subsidy as notified by Bihar Govt / PM-KUSUM solar pump capital subsidy.',
    'बिहार सरकार द्वारा अधिसूचित डीजल अनुदान और पीएम-कुसुम के तहत सोलर पंप सब्सिडी।',
    JSON.stringify(['DBT Farmer Registration', 'Computerized diesel receipt (for diesel subsidy)', 'Land ownership record']),
    'Apply through dbtagriculture.bihar.gov.in with valid irrigation receipts or solar pump application.',
    'dbtagriculture.bihar.gov.in पर डीजल रसीद या सोलर पंप आवेदन के साथ ऑनलाइन फॉर्म भरें।',
    'Active during Kharif/Rabi irrigation notifications',
    'Bihar Agriculture Department & MNRE',
    'https://dbtagriculture.bihar.gov.in/',
    '2026-11-12'
  );

  // Farm Activities (Calendar)
  const insertAct = db.prepare(`
    INSERT INTO farm_activities (farmer_id, farm_id, crop_name, activity_type, title, due_date, growth_stage, completed)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const f1Id = Number(farm1.lastInsertRowid);
  insertAct.run(farmerId, f1Id, 'Tomato', 'Irrigation', 'Light drip irrigation in morning / सुबह हल्की सिंचाई', '2026-12-04', 'Fruiting', 0);
  insertAct.run(farmerId, f1Id, 'Tomato', 'Fertilizer', 'Check potash top-dressing requirement / पोटाश खुराक जांचें', '2026-12-06', 'Fruiting', 0);
  insertAct.run(farmerId, f1Id, 'Cauliflower', 'Harvest', 'First batch cauliflower harvesting / फूलगोभी की पहली कटाई', '2026-12-07', 'Maturity', 0);
  insertAct.run(farmerId, f1Id, 'Tomato', 'Inspection', 'Inspect lower leaves for early blight spots / पत्तियों की जांच', '2026-12-03', 'Fruiting', 1);

  // Farm Expenses
  const insertExp = db.prepare(`
    INSERT INTO farm_expenses (farmer_id, crop_name, category, amount, expense_date, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertExp.run(farmerId, 'Tomato', 'Seeds', 4200, '2026-09-20', 'Hybrid tomato nursery seedlings (4000 plants)');
  insertExp.run(farmerId, 'Tomato', 'Fertilizer', 5600, '2026-10-12', 'DAP, MOP, and vermicompost basal dose');
  insertExp.run(farmerId, 'Tomato', 'Labour', 6800, '2026-10-25', 'Staking, weeding, and bamboo support');
  insertExp.run(farmerId, 'Cauliflower', 'Seeds', 2400, '2026-10-01', 'Snowball cauliflower seedlings');
  insertExp.run(farmerId, 'Cauliflower', 'Irrigation', 1800, '2026-11-08', 'Borewell pipe shifting and pump service');

  // Farm Income
  const insertInc = db.prepare(`
    INSERT INTO farm_incomes (farmer_id, crop_name, quantity, unit, sale_price, total_amount, buyer_name, sale_date)
    VALUES (?, ?, ?, 'Quintal', ?, ?, ?, ?)
  `);
  insertInc.run(farmerId, 'Cauliflower', 15, 1900, 28500, 'Patna Fresh Agro Traders', '2026-11-28');
  insertInc.run(farmerId, 'Tomato', 12, 2150, 25800, 'Bihar Sharif Wholesale Agent', '2026-12-01');

  // Notifications
  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, type, title_en, title_hi, body_en, body_hi, is_read, channel)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'in_app')
  `);
  insertNotif.run(farmerId, 'offer', 'New Offer Received: ₹2,200/Qtl', 'नया खरीद प्रस्ताव: ₹2,200/क्विंटल', 'Patna Fresh Agro Traders offered ₹2,200/Quintal for 25 Quintal Tomato.', 'पटना फ्रेश एग्रो ट्रेडर्स ने 25 क्विंटल टमाटर के लिए ₹2,200/क्विंटल का प्रस्ताव भेजा है।', 0);
  insertNotif.run(farmerId, 'transport', 'Transport Booking Accepted', 'परिवहन बुकिंग स्वीकृत', 'Kosi Krishi Seva accepted your pickup for Dec 9 (Chandi to Mithapur).', 'कोसी कृषि सेवा ने 9 दिसंबर (चंडी से मीठापुर) की बुकिंग स्वीकार कर ली है।', 0);
  insertNotif.run(farmerId, 'scheme', 'Krishi Yantrikaran Portal Reminder', 'कृषि यांत्रिकरण योजना अनुस्मारक', 'Keep Bihar DBT registration & LPC ready before district subsidy window.', 'जिला अनुदान विंडो से पहले अपना बिहार DBT पंजीकरण और भूमि रसीद तैयार रखें।', 1);

  // Sample Diagnosis History
  db.prepare(`
    INSERT INTO crop_diagnoses (farmer_id, crop_name, growth_stage, symptoms, user_notes, image_data_url, ai_report_json, severity, language)
    VALUES (?, 'Tomato', 'Vegetative', 'Yellowing lower leaves with concentric brown spots', 'Noticed after morning fog in Nalanda', '', ?, 'Moderate', 'hi')
  `).run(
    farmerId,
    JSON.stringify({
      cropName: 'टमाटर (Tomato)',
      detectedProblem: 'संभावित अर्ली ब्लाइट / पर्ण चित्ती रोग (Possible Early Blight / Leaf Spot)',
      possibleCause: 'सुबह की नमी और कोहरे के कारण फफूंद (Alternaria solani) का संभावित संक्रमण।',
      severity: 'Moderate',
      confidencePercent: 78,
      symptomsDetected: ['निचली पत्तियों का पीला पड़ना', 'भूरे गोल धब्बे'],
      recommendedTreatment: [
        'सबसे पहले अधिक संक्रमित निचली पत्तियों को तोड़कर खेत से बाहर नष्ट करें।',
        'शुरुआती रोकथाम के लिए नीम आधारित जैविक छिड़काव या ट्राइकोडर्मा का उपयोग कृषि सलाहकार की सलाह से करें।',
        'यदि रासायनिक फफूंदनाशी आवश्यक हो, तो नजदीकी KVK या कृषि विज्ञान केंद्र से अनुमोदित उत्पाद की सही मात्रा (लेबल निर्देश अनुसार) पूछकर ही छिड़काव करें।'
      ],
      preventionSteps: ['खेत में पानी न जमा होने दें', 'पौधों के बीच हवा का आवागमन बनाए रखें', 'सुबह के समय जड़ के पास सिंचाई करें'],
      irrigationAdvice: 'पत्तियों पर पानी न डालें; केवल जड़ों के पास हल्की सिंचाई करें।',
      soilCare: 'संतुलित पोटाश और जैविक खाद से पौधों की रोग प्रतिरोधक क्षमता बढ़ाएं।',
      followUpCare: '3 से 4 दिन बाद नई पत्तियों की जांच करें कि धब्बे फैल तो नहीं रहे।',
      whenToConsultExpert: 'यदि 30% से अधिक पौधों के तने या फलों पर काले धब्बे दिखें, तो तुरंत नालंदा KVK कृषि विशेषज्ञ से संपर्क करें।',
      disclaimer: 'यह AI आधारित प्रारंभिक अनुमान है, पक्की कृषि-चिकित्सकीय जांच नहीं। किसी भी दवा के उपयोग से पहले लेबल निर्देश और कृषि विशेषज्ञ की सलाह अवश्य लें।'
    })
  );
}
