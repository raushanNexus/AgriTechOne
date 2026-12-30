import { db } from './db.ts';

const AGMARKNET_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';
const AGMARKNET_BASE_URL = `https://api.data.gov.in/resource/${AGMARKNET_RESOURCE_ID}`;
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const FETCH_TIMEOUT_MS = 15_000; // 15s for slower multi-thousand-row states
const PAGE_LIMIT = 1000;
const MAX_STATE_PAGES = 3; // Up to 3,000 rows per state overview

export interface NormalizedMandiPrice {
  id: number | string;
  crop_name: string;
  crop_name_hi: string;
  category: string;
  mandi_name: string;
  district: string;
  state: string;
  variety?: string;
  grade?: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  distance_km: number;
  lat: number;
  lng: number;
  arrival_date?: string;
  data_source: string;
  is_demo: number;
  updated_at: string;
}

export interface StateLiveSummary {
  state: string;
  displayState: string;
  count: number;
  districts: number;
}

export interface MandiPricesResult {
  prices: NormalizedMandiPrice[];
  availableCrops: string[];
  availableDistricts: string[];
  stateCounts?: StateLiveSummary[];
  state: string;
  district: string;
  crop: string;
  totalAvailable?: number;
  sourceType: 'live_agmarknet' | 'reference_snapshot';
  liveConfigured: boolean;
  sourceLabel: string;
  fetchedAt: string;
  message?: string;
}

interface CacheEntry {
  expiresAt: number;
  prices: NormalizedMandiPrice[];
  totalAvailable: number;
  fetchedAt: string;
}

const liveCache = new Map<string, CacheEntry>();
const inflightRequests = new Map<string, Promise<CacheEntry>>();

// Exact Agmarknet state spelling aliases (data.gov.in uses legacy/regional spellings for some states)
const STATE_QUERY_ALIASES: Record<string, string[]> = {
  Kerala: ['Keralam', 'Kerala'],
  Chhattisgarh: ['Chattisgarh', 'Chhattisgarh'],
  Delhi: ['NCT of Delhi', 'Delhi'],
  'Jammu and Kashmir': ['Jammu and Kashmir', 'Jammu & Kashmir'],
  'Andaman and Nicobar Islands': ['Andaman and Nicobar', 'Andaman and Nicobar Islands'],
  'Dadra and Nagar Haveli and Daman and Diu': [
    'Dadra and Nagar Haveli',
    'Daman and Diu',
    'Dadra and Nagar Haveli and Daman and Diu',
  ],
  Odisha: ['Odisha', 'Orissa'],
  Uttarakhand: ['Uttarakhand', 'Uttrakhand'],
  Puducherry: ['Pondicherry', 'Puducherry'],
  Telangana: ['Telangana', 'Telengana'],
};

// Reverse map from Agmarknet spelling -> app canonical state name for clickable state chips
const AGMARKNET_TO_CANONICAL_STATE: Record<string, string> = {
  keralam: 'Kerala',
  chattisgarh: 'Chhattisgarh',
  'nct of delhi': 'Delhi',
  'jammu & kashmir': 'Jammu and Kashmir',
  'andaman and nicobar': 'Andaman and Nicobar Islands',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
  orissa: 'Odisha',
  uttrakhand: 'Uttarakhand',
  pondicherry: 'Puducherry',
  telengana: 'Telangana',
};

const CROP_HINDI_MAP: Record<string, string> = {
  tomato: 'टमाटर',
  potato: 'आलू',
  onion: 'प्याज',
  cauliflower: 'फूलगोभी',
  cabbage: 'पत्तागोभी',
  peas: 'हरी मटर',
  'green peas': 'हरी मटर',
  'peas(dry)': 'सूखी मटर',
  'peas cod': 'हरी मटर',
  wheat: 'गेहूं',
  rice: 'चावल',
  paddy: 'धान',
  'paddy(dhan)(common)': 'धान (सामान्य)',
  'paddy(dhan)(basmati)': 'धान (बासमती)',
  maize: 'मक्का',
  mustard: 'सरसों',
  soyabean: 'सोयाबीन',
  soybean: 'सोयाबीन',
  brinjal: 'बैंगन',
  bhindi: 'भिंडी',
  'bhindi(ladies finger)': 'भिंडी',
  'green chilli': 'हरी मिर्च',
  chilli: 'मिर्च',
  garlic: 'लहसुन',
  ginger: 'अदरक',
  'ginger(green)': 'हरा अदरक',
  carrot: 'गाजर',
  radish: 'मूली',
  spinach: 'पालक',
  pumpkin: 'कद्दू',
  'bottle gourd': 'लौकी',
  'bitter gourd': 'करेला',
  cucumber: 'खीरा',
  cucumbar: 'खीरा',
  coriander: 'धनिया',
  'coriander(leaves)': 'हरा धनिया',
  banana: 'केला',
  mango: 'आम',
  apple: 'सेब',
  grapes: 'अंगूर',
  orange: 'संतरा',
  papaya: 'पपीता',
  lemon: 'नींबू',
  cotton: 'कपास',
  sugarcane: 'गन्ना',
  groundnut: 'मूंगफली',
  'bengal gram(gram)(whole)': 'चना',
  chana: 'चना',
  'arhar (tur/red gram)(whole)': 'अरहर / तुअर दाल',
  'green gram (moong)(whole)': 'मूंग दाल',
  'black gram (urd beans)(whole)': 'उड़द दाल',
  masoor: 'मसूर दाल',
  'lentil (masur)(whole)': 'मसूर दाल',
  turmeric: 'हल्दी',
  jaggery: 'गुड़',
};

const BIHAR_COORDS: Record<string, { lat: number; lng: number }> = {
  araria: { lat: 26.1494, lng: 87.5159 },
  arwal: { lat: 25.2528, lng: 84.6815 },
  aurangabad: { lat: 24.7536, lng: 84.3742 },
  banka: { lat: 24.8856, lng: 86.9249 },
  begusarai: { lat: 25.4182, lng: 86.1272 },
  bhagalpur: { lat: 25.2425, lng: 86.9842 },
  bhojpur: { lat: 25.5561, lng: 84.6603 },
  aara: { lat: 25.5561, lng: 84.6603 },
  arrah: { lat: 25.5561, lng: 84.6603 },
  buxar: { lat: 25.5647, lng: 83.9777 },
  buxur: { lat: 25.5647, lng: 83.9777 },
  darbhanga: { lat: 26.1542, lng: 85.8918 },
  'east champaran': { lat: 26.6469, lng: 84.9167 },
  motihari: { lat: 26.6469, lng: 84.9167 },
  gaya: { lat: 24.7914, lng: 85.0002 },
  gopalganj: { lat: 26.4673, lng: 84.4368 },
  jamui: { lat: 24.9199, lng: 86.2249 },
  jehanabad: { lat: 25.2116, lng: 84.9871 },
  kaimur: { lat: 25.0411, lng: 83.6061 },
  bhabua: { lat: 25.0411, lng: 83.6061 },
  katihar: { lat: 25.5394, lng: 87.5719 },
  kaithar: { lat: 25.5394, lng: 87.5719 },
  khagaria: { lat: 25.5037, lng: 86.4731 },
  kishanganj: { lat: 26.1038, lng: 87.9436 },
  lakhisarai: { lat: 25.1726, lng: 86.0919 },
  madhepura: { lat: 25.9189, lng: 86.7911 },
  madhubani: { lat: 26.3536, lng: 86.0717 },
  munger: { lat: 25.3708, lng: 86.4734 },
  munghair: { lat: 25.3708, lng: 86.4734 },
  muzaffarpur: { lat: 26.1209, lng: 85.3647 },
  nalanda: { lat: 25.1995, lng: 85.5245 },
  nawada: { lat: 24.8879, lng: 85.5432 },
  patna: { lat: 25.5941, lng: 85.1376 },
  purnia: { lat: 25.7771, lng: 87.4753 },
  purnea: { lat: 25.7771, lng: 87.4753 },
  rohtas: { lat: 24.9531, lng: 84.0273 },
  sasaram: { lat: 24.9531, lng: 84.0273 },
  saharsa: { lat: 25.8774, lng: 86.5977 },
  samastipur: { lat: 25.8629, lng: 85.781 },
  saran: { lat: 25.7814, lng: 84.7499 },
  chapra: { lat: 25.7814, lng: 84.7499 },
  sheikhpura: { lat: 25.1407, lng: 85.8505 },
  sheohar: { lat: 26.5177, lng: 85.2916 },
  sitamarhi: { lat: 26.5887, lng: 85.4998 },
  siwan: { lat: 26.2196, lng: 84.3567 },
  supaul: { lat: 26.1225, lng: 86.6003 },
  vaishali: { lat: 25.6858, lng: 85.2089 },
  hajipur: { lat: 25.6858, lng: 85.2089 },
  'west champaran': { lat: 26.8037, lng: 84.5028 },
  'west chambaran': { lat: 26.8037, lng: 84.5028 },
  bettiah: { lat: 26.8037, lng: 84.5028 },
};

function resolveBiharCoords(district: string): { lat: number; lng: number } {
  const clean = district.toLowerCase().trim();
  if (BIHAR_COORDS[clean]) return BIHAR_COORDS[clean];
  for (const [k, coords] of Object.entries(BIHAR_COORDS)) {
    if (clean.includes(k) || k.includes(clean)) return coords;
  }
  return { lat: 25.5941, lng: 85.1376 };
}

function cleanDistrictName(input: string): string {
  return input.replace(/\s*\([^)]*\)\s*/g, '').trim();
}

function getStateAliases(state: string): string[] {
  const exact = STATE_QUERY_ALIASES[state];
  if (exact) return exact;
  return [state];
}

function canonicalStateName(rawState: string): string {
  const key = rawState.trim().toLowerCase();
  return AGMARKNET_TO_CANONICAL_STATE[key] || rawState.trim();
}

function matchesStateAliases(recState: string, aliases: string[]): boolean {
  const cleanRec = recState.trim().toLowerCase();
  return aliases.some((a) => a.trim().toLowerCase() === cleanRec);
}

function districtMatches(recDistrict: string, targetDistrict: string): boolean {
  const recClean = cleanDistrictName(recDistrict).toLowerCase();
  const targetClean = cleanDistrictName(targetDistrict).toLowerCase();
  if (!targetClean || targetClean === 'all') return true;
  return (
    recClean === targetClean ||
    recClean.includes(targetClean) ||
    targetClean.includes(recClean)
  );
}

function cropMatches(recCrop: string, recCropHi: string, targetCrop: string): boolean {
  const t = targetCrop.trim().toLowerCase();
  if (!t || t === 'all') return true;
  return (
    recCrop.toLowerCase().includes(t) ||
    recCropHi.toLowerCase().includes(t) ||
    t.includes(recCrop.toLowerCase())
  );
}

function getHindiCropName(commodity: string): string {
  const key = commodity.trim().toLowerCase();
  if (CROP_HINDI_MAP[key]) return CROP_HINDI_MAP[key];
  for (const [k, hi] of Object.entries(CROP_HINDI_MAP)) {
    if (key.includes(k)) return hi;
  }
  return commodity;
}

function toSafeNumber(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function getSanitizedApiKey(): string {
  let raw = (process.env.DATA_GOV_IN_API_KEY || '').trim();
  if (!raw) return '';
  raw = raw.replace(/^(DATA_GOV_IN_API_KEY|api-key)\s*=\s*/i, '').trim();
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    raw = raw.slice(1, -1).trim();
  }
  return raw;
}

export function getMandiLiveStatus() {
  const liveConfigured = Boolean(getSanitizedApiKey());
  return {
    liveConfigured,
    provider: 'Agmarknet (data.gov.in)',
  };
}

function queryReferencePrices(state: string, district: string, crop: string): NormalizedMandiPrice[] {
  let sql = 'SELECT * FROM market_prices WHERE 1=1';
  const params: string[] = [];

  if (state && state.toLowerCase() !== 'all') {
    sql += ' AND LOWER(state) = LOWER(?)';
    params.push(state);
  }
  if (district && district.toLowerCase() !== 'all') {
    const cleanDist = cleanDistrictName(district);
    sql += ' AND (LOWER(district) = LOWER(?) OR LOWER(district) LIKE LOWER(?))';
    params.push(cleanDist, `%${cleanDist}%`);
  }
  if (crop && crop.toLowerCase() !== 'all') {
    sql += ' AND (LOWER(crop_name) LIKE LOWER(?) OR LOWER(crop_name_hi) LIKE LOWER(?))';
    params.push(`%${crop}%`, `%${crop}%`);
  }
  sql += ' ORDER BY state ASC, district ASC, distance_km ASC, modal_price DESC';
  return db.prepare(sql).all(...params) as unknown as NormalizedMandiPrice[];
}

function getReferenceCrops(state: string): string[] {
  let sql = 'SELECT DISTINCT crop_name FROM market_prices';
  const params: string[] = [];
  if (state && state.toLowerCase() !== 'all') {
    sql += ' WHERE LOWER(state) = LOWER(?)';
    params.push(state);
  }
  sql += ' ORDER BY crop_name ASC';
  const rows = db.prepare(sql).all(...params) as Array<{ crop_name: string }>;
  return rows.map((r) => r.crop_name);
}

function normalizeRecords(
  records: Array<Record<string, unknown>>,
  fallbackState: string,
  nowIso: string,
  offsetIdx = 0
): NormalizedMandiPrice[] {
  return records
    .map((r, idx) => {
      const commodity = String(r.commodity ?? r.Commodity ?? '').trim();
      const mandiName = String(r.market ?? r.Market ?? '').trim();
      const recDistrict = String(r.district ?? r.District ?? '').trim();
      const recStateRaw = String(r.state ?? r.State ?? fallbackState).trim();
      const recState = canonicalStateName(recStateRaw);
      const minPrice = toSafeNumber(r.min_price ?? r.Min_Price);
      const maxPrice = toSafeNumber(r.max_price ?? r.Max_Price);
      const modalPrice = toSafeNumber(r.modal_price ?? r.Modal_Price);
      const arrivalDate = String(r.arrival_date ?? r.Arrival_Date ?? '').trim();
      const variety = String(r.variety ?? r.Variety ?? '').trim();
      const grade = String(r.grade ?? r.Grade ?? '').trim();
      const coords = resolveBiharCoords(recDistrict);

      return {
        id: `live-${recState}-${recDistrict}-${mandiName}-${commodity}-${variety}-${offsetIdx + idx}`,
        crop_name: commodity,
        crop_name_hi: getHindiCropName(commodity),
        category: 'Agmarknet Commodity',
        mandi_name: mandiName || recDistrict,
        district: recDistrict || recState,
        state: recState,
        variety,
        grade,
        min_price: minPrice,
        max_price: maxPrice,
        modal_price: modalPrice,
        unit: 'Quintal',
        trend: 'stable' as const,
        distance_km: 0,
        lat: coords.lat,
        lng: coords.lng,
        arrival_date: arrivalDate,
        data_source: 'Agmarknet Live (data.gov.in)',
        is_demo: 0,
        updated_at: arrivalDate || nowIso,
      };
    })
    .filter((p) => p.crop_name && p.modal_price > 0);
}

function buildStateSummaries(prices: NormalizedMandiPrice[]): StateLiveSummary[] {
  const map = new Map<string, { count: number; districts: Set<string> }>();
  for (const p of prices) {
    const canon = canonicalStateName(p.state);
    let entry = map.get(canon);
    if (!entry) {
      entry = { count: 0, districts: new Set<string>() };
      map.set(canon, entry);
    }
    entry.count += 1;
    entry.districts.add(p.district);
  }
  return Array.from(map.entries())
    .map(([stateName, info]) => ({
      state: stateName,
      displayState: stateName,
      count: info.count,
      districts: info.districts.size,
    }))
    .sort((a, b) => b.count - a.count || a.state.localeCompare(b.state));
}

async function fetchAgmarknetPage(
  apiKey: string,
  filters: Record<string, string>,
  offset = 0,
  limit = PAGE_LIMIT,
  attempt = 0
): Promise<{ total: number; records: Array<Record<string, unknown>> }> {
  const url = new URL(AGMARKNET_BASE_URL);
  url.searchParams.set('api-key', apiKey);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('offset', String(offset));
  for (const [k, v] of Object.entries(filters)) {
    if (v) url.searchParams.set(k, v);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const resp = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; AgriTechOne/1.0)',
      },
    });
    if (!resp.ok) {
      if (resp.status >= 500 && attempt < 1) {
        return fetchAgmarknetPage(apiKey, filters, offset, limit, attempt + 1);
      }
      const rawErr = await resp.text().catch(() => '');
      let detail = `status ${resp.status}`;
      try {
        const parsedErr = JSON.parse(rawErr) as { error?: string; message?: string };
        const msg = parsedErr.error || parsedErr.message;
        if (msg) detail = `status ${resp.status}: ${msg}`;
      } catch {
        if (rawErr.trim()) detail = `status ${resp.status}: ${rawErr.trim().slice(0, 120)}`;
      }
      const safeDetail = detail.split(apiKey).join('[REDACTED]');
      throw new Error(`Agmarknet API responded with ${safeDetail}`);
    }
    const payload = (await resp.json()) as {
      total?: number;
      records?: Array<Record<string, unknown>>;
    };
    const records = Array.isArray(payload.records) ? payload.records : [];
    const total = typeof payload.total === 'number' ? payload.total : records.length;
    return { total, records };
  } catch (err) {
    if (attempt < 1 && err instanceof Error && (err.name === 'AbortError' || err.message.includes('fetch failed'))) {
      return fetchAgmarknetPage(apiKey, filters, offset, limit, attempt + 1);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLiveStateRows(
  apiKey: string,
  state: string,
  district = '',
  crop = ''
): Promise<CacheEntry> {
  const nowIso = new Date().toISOString();
  const isAll = !state || state.toLowerCase() === 'all';
  const aliases = isAll ? [] : getStateAliases(state);

  const fetchWithFilters = async (
    baseFilters: Record<string, string>,
    strictAliases: string[],
    maxPages: number
  ): Promise<{ prices: NormalizedMandiPrice[]; totalAvailable: number }> => {
    const first = await fetchAgmarknetPage(apiKey, baseFilters, 0, PAGE_LIMIT);
    let allRaw = [...first.records];
    const totalFromApi = first.total;

    // Fetch additional pages up to maxPages when state has > 1000 records
    const pagesToFetch = Math.min(maxPages - 1, Math.floor((Math.max(totalFromApi, allRaw.length) - 1) / PAGE_LIMIT));
    if (pagesToFetch > 0) {
      const pagePromises = [];
      for (let p = 1; p <= pagesToFetch; p++) {
        pagePromises.push(fetchAgmarknetPage(apiKey, baseFilters, p * PAGE_LIMIT, PAGE_LIMIT).catch(() => null));
      }
      const more = await Promise.all(pagePromises);
      for (const res of more) {
        if (res && res.records.length > 0) allRaw = allRaw.concat(res.records);
      }
    }

    const filteredRaw =
      strictAliases.length > 0
        ? allRaw.filter((r) => matchesStateAliases(String(r.state ?? r.State ?? ''), strictAliases))
        : allRaw;

    const normalized = normalizeRecords(filteredRaw, isAll ? 'India' : state, nowIso).sort(
      (a, b) =>
        a.state.localeCompare(b.state) ||
        a.district.localeCompare(b.district) ||
        a.crop_name.localeCompare(b.crop_name)
    );

    // If strict state filter dropped mixed-state records (e.g. non-keyword fallback), report accurate filtered count
    const accurateTotal =
      strictAliases.length > 0 && filteredRaw.length !== allRaw.length ? normalized.length : totalFromApi;

    return { prices: normalized, totalAvailable: accurateTotal };
  };

  if (isAll) {
    const extraFilters: Record<string, string> = {};
    if (district) extraFilters['filters[district.keyword]'] = district;
    if (crop) extraFilters['filters[commodity.keyword]'] = crop;
    const result = await fetchWithFilters(extraFilters, [], 2);
    return {
      prices: result.prices,
      totalAvailable: result.totalAvailable,
      fetchedAt: nowIso,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };
  }

  // Try exact keyword filter for each alias (prevents "Pradesh" cross-state bleed!)
  let bestPrices: NormalizedMandiPrice[] = [];
  let bestTotal = 0;

  for (const alias of aliases) {
    const filters: Record<string, string> = { 'filters[state.keyword]': alias };
    if (district) filters['filters[district.keyword]'] = district;
    if (crop) filters['filters[commodity.keyword]'] = crop;
    try {
      const res = await fetchWithFilters(filters, aliases, MAX_STATE_PAGES);
      if (res.prices.length > 0) {
        bestPrices = res.prices;
        bestTotal = res.totalAvailable;
        break;
      }
    } catch {
      // Try next alias / fallback below
    }
  }

  // Fallback to non-keyword filters[state] (strictly filtered client-side by alias) if keyword returned 0
  if (bestPrices.length === 0) {
    for (const alias of aliases) {
      const filters: Record<string, string> = { 'filters[state]': alias };
      if (district) filters['filters[district]'] = district;
      if (crop) filters['filters[commodity]'] = crop;
      const res = await fetchWithFilters(filters, aliases, MAX_STATE_PAGES);
      if (res.prices.length > 0) {
        bestPrices = res.prices;
        bestTotal = res.totalAvailable;
        break;
      }
    }
  }

  return {
    prices: bestPrices,
    totalAvailable: bestTotal,
    fetchedAt: nowIso,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };
}

function getOrFetchCached(
  cacheKey: string,
  fetcher: () => Promise<CacheEntry>,
  refresh: boolean
): Promise<CacheEntry> {
  const cached = liveCache.get(cacheKey);
  if (!refresh && cached && cached.expiresAt > Date.now()) {
    return Promise.resolve(cached);
  }
  const existing = inflightRequests.get(cacheKey);
  if (existing) return existing;

  const promise = fetcher()
    .then((entry) => {
      liveCache.set(cacheKey, entry);
      return entry;
    })
    .finally(() => {
      inflightRequests.delete(cacheKey);
    });

  inflightRequests.set(cacheKey, promise);
  return promise;
}

export async function fetchLiveOrReferenceMandiPrices(options: {
  state?: string;
  district?: string;
  crop?: string;
  refresh?: boolean;
}): Promise<MandiPricesResult> {
  const rawState = (options.state || 'Bihar').trim() || 'Bihar';
  const state = rawState.toLowerCase() === 'all' ? 'All' : rawState;
  const district = (options.district || '').trim();
  const crop = (options.crop || '').trim();
  const cleanDistrict = district && district.toLowerCase() !== 'all' ? cleanDistrictName(district) : '';
  const cleanCrop = crop && crop.toLowerCase() !== 'all' ? crop : '';
  const apiKey = getSanitizedApiKey();
  const nowIso = new Date().toISOString();

  if (apiKey) {
    const stateCacheKey = `${state.toLowerCase()}||`;
    const specificCacheKey = `${state.toLowerCase()}|${cleanDistrict.toLowerCase()}|${cleanCrop.toLowerCase()}`;

    try {
      // 1) Load or reuse full-state cache first (instant 0ms switching between districts & crops!)
      const stateEntry = await getOrFetchCached(
        stateCacheKey,
        () => fetchLiveStateRows(apiKey, state),
        Boolean(options.refresh) && !cleanDistrict && !cleanCrop
      );

      let resultRows = stateEntry.prices;
      let totalAvailable = stateEntry.totalAvailable;
      let fetchedAt = stateEntry.fetchedAt;

      // 2) Filter in-memory when user picks a District or Crop
      if (cleanDistrict || cleanCrop) {
        resultRows = stateEntry.prices.filter(
          (p) =>
            districtMatches(p.district, cleanDistrict) &&
            cropMatches(p.crop_name, p.crop_name_hi, cleanCrop)
        );

        // If full state wasn't completely loaded (>3000 rows like Tamil Nadu) OR no match in overview cache,
        // run a targeted exact Agmarknet query for that district/crop!
        const stateWasTruncated = stateEntry.totalAvailable > stateEntry.prices.length;
        if (resultRows.length === 0 || stateWasTruncated) {
          const targeted = await getOrFetchCached(
            specificCacheKey,
            () => fetchLiveStateRows(apiKey, state, cleanDistrict, cleanCrop),
            Boolean(options.refresh)
          ).catch(() => null);
          if (targeted && targeted.prices.length > 0) {
            resultRows = targeted.prices;
            totalAvailable = targeted.totalAvailable;
            fetchedAt = targeted.fetchedAt;
          }
        } else {
          totalAvailable = resultRows.length;
        }
      }

      const availableCrops = Array.from(new Set(stateEntry.prices.map((p) => p.crop_name))).sort();
      const availableDistricts = Array.from(new Set(stateEntry.prices.map((p) => p.district))).sort();
      const stateCounts = state === 'All' ? buildStateSummaries(stateEntry.prices) : undefined;

      return {
        prices: resultRows,
        availableCrops: availableCrops.length > 0 ? availableCrops : Array.from(new Set(resultRows.map((p) => p.crop_name))).sort(),
        availableDistricts: availableDistricts.length > 0 ? availableDistricts : Array.from(new Set(resultRows.map((p) => p.district))).sort(),
        stateCounts,
        state,
        district: district || 'All',
        crop: crop || 'All',
        totalAvailable,
        sourceType: 'live_agmarknet',
        liveConfigured: true,
        sourceLabel:
          state === 'All'
            ? 'Agmarknet Live — All India (data.gov.in)'
            : 'Agmarknet Live (data.gov.in)',
        fetchedAt,
        message:
          resultRows.length === 0
            ? `No live Agmarknet mandi arrivals reported right now for ${cleanDistrict ? `${cleanDistrict}, ` : ''}${state === 'All' ? 'India' : state}${cleanCrop ? ` (${cleanCrop})` : ''}. Try All Districts or All Crops.`
            : undefined,
      };
    } catch (err) {
      // Stale-live fallback: never drop to empty reference snapshot if we already fetched valid live rows
      const stale = liveCache.get(specificCacheKey) || liveCache.get(stateCacheKey);
      if (stale && stale.prices.length > 0) {
        const filtered = stale.prices.filter(
          (p) =>
            districtMatches(p.district, cleanDistrict) &&
            cropMatches(p.crop_name, p.crop_name_hi, cleanCrop)
        );
        return {
          prices: filtered,
          availableCrops: Array.from(new Set(stale.prices.map((p) => p.crop_name))).sort(),
          availableDistricts: Array.from(new Set(stale.prices.map((p) => p.district))).sort(),
          stateCounts: state === 'All' ? buildStateSummaries(stale.prices) : undefined,
          state,
          district: district || 'All',
          crop: crop || 'All',
          totalAvailable: filtered.length,
          sourceType: 'live_agmarknet',
          liveConfigured: true,
          sourceLabel: 'Agmarknet Live (Recent Cache)',
          fetchedAt: stale.fetchedAt,
          message: 'Showing the most recently fetched live Agmarknet prices while reconnecting.',
        };
      }

      const refPrices = queryReferencePrices(state, district, crop);
      const refDistricts = Array.from(new Set(refPrices.map((p) => p.district))).sort();
      return {
        prices: refPrices,
        availableCrops: getReferenceCrops(state),
        availableDistricts: refDistricts,
        state,
        district: district || 'All',
        crop: crop || 'All',
        sourceType: 'reference_snapshot',
        liveConfigured: true,
        sourceLabel: 'Reference Snapshot (Live Agmarknet temporarily unreachable)',
        fetchedAt: nowIso,
        message:
          err instanceof Error
            ? `Live Agmarknet feed temporarily unavailable (${err.message}). Showing saved reference records.`
            : 'Live Agmarknet feed temporarily unavailable. Showing saved reference records.',
      };
    }
  }

  // Fallback when DATA_GOV_IN_API_KEY is not configured — strictly transparent, never claims live
  const refPrices = queryReferencePrices(state, district, crop);
  const availableCrops = getReferenceCrops(state);
  const availableDistricts = Array.from(new Set(refPrices.map((p) => p.district))).sort();
  const isBihar = state.toLowerCase() === 'bihar';

  return {
    prices: refPrices,
    availableCrops: availableCrops.length > 0 ? availableCrops : getReferenceCrops('All'),
    availableDistricts,
    state,
    district: district || 'All',
    crop: crop || 'All',
    sourceType: 'reference_snapshot',
    liveConfigured: false,
    sourceLabel: isBihar
      ? 'Bihar Reference Snapshot (Add DATA_GOV_IN_API_KEY for Live Agmarknet)'
      : 'Reference Snapshot (Live API Key Not Configured)',
    fetchedAt: nowIso,
    message:
      !isBihar && refPrices.length === 0
        ? `Live mandi prices for ${state}${district && district !== 'All' ? ` (${district})` : ''} require DATA_GOV_IN_API_KEY (free Agmarknet API key from data.gov.in) in server secrets.`
        : 'Showing reference / admin-verified Bihar snapshot. Configure DATA_GOV_IN_API_KEY in server secrets to stream live daily prices from every mandi across India via Agmarknet (data.gov.in).',
  };
}

export interface CropPriceSummary {
  crop: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  unit: string;
  sampleCount: number;
  sourceType: 'live_bihar' | 'live_india' | 'reference_snapshot';
  arrival_date?: string;
}

const CROP_MATCH_ALIASES: Record<string, string[]> = {
  'gram (chana)': ['bengal gram', 'gram', 'chana'],
  masoor: ['lentil (masur)', 'masur', 'masoor'],
  'arhar (tur)': ['arhar', 'tur/red gram', 'red gram'],
  moong: ['green gram', 'moong'],
  cucumber: ['cucumber', 'cucumbar'],
  bhindi: ['bhindi', 'ladies finger'],
  coriander: ['coriander'],
  'bottle gourd': ['bottle gourd'],
  'bitter gourd': ['bitter gourd'],
  'green chilli': ['green chilli'],
  paddy: ['paddy'],
  rice: ['rice'],
  wheat: ['wheat'],
  maize: ['maize'],
  peas: ['peas'],
  tomato: ['tomato'],
  potato: ['potato'],
  onion: ['onion'],
  cauliflower: ['cauliflower'],
  cabbage: ['cabbage'],
  brinjal: ['brinjal'],
  spinach: ['spinach'],
  banana: ['banana'],
  apple: ['apple'],
  orange: ['orange'],
  papaya: ['papaya'],
  mustard: ['mustard'],
  turmeric: ['turmeric'],
  garlic: ['garlic'],
  ginger: ['ginger'],
};

function matchesCropSummary(commodityName: string, targetCrop: string): boolean {
  const rec = commodityName.trim().toLowerCase();
  const target = targetCrop.trim().toLowerCase();
  const aliases = CROP_MATCH_ALIASES[target] || [target];
  // Guard "rice" so it doesn't accidentally match "rice bran" or "paddy"
  if (target === 'rice') {
    return rec === 'rice' || (rec.includes('rice') && !rec.includes('bran') && !rec.includes('paddy'));
  }
  return aliases.some((a) => rec === a || rec.includes(a));
}

function summarizeRows(
  rows: NormalizedMandiPrice[],
  crop: string,
  sourceType: 'live_bihar' | 'live_india' | 'reference_snapshot'
): CropPriceSummary | null {
  const matched = rows.filter((r) => matchesCropSummary(r.crop_name, crop) && r.modal_price > 0);
  if (matched.length === 0) return null;
  const mins = matched.map((m) => (m.min_price > 0 ? m.min_price : m.modal_price));
  const maxs = matched.map((m) => (m.max_price > 0 ? m.max_price : m.modal_price));
  const minPrice = Math.min(...mins);
  const maxPrice = Math.max(...maxs);
  const avgModal = Math.round(
    matched.reduce((acc, m) => acc + m.modal_price, 0) / matched.length
  );
  return {
    crop,
    min_price: minPrice,
    max_price: maxPrice,
    modal_price: avgModal,
    unit: 'Quintal',
    sampleCount: matched.length,
    sourceType,
    arrival_date: matched[0]?.arrival_date,
  };
}

export async function getCropPriceSummaries(requestedCrops: string[], refresh = false): Promise<{
  summaries: Record<string, CropPriceSummary>;
  fetchedAt: string;
}> {
  const cleanCrops = Array.from(
    new Set(requestedCrops.map((c) => c.trim()).filter(Boolean))
  ).slice(0, 60);
  const apiKey = getSanitizedApiKey();
  const nowIso = new Date().toISOString();

  let biharLiveRows: NormalizedMandiPrice[] = [];
  let indiaLiveRows: NormalizedMandiPrice[] = [];
  let fetchedAt = nowIso;

  if (apiKey) {
    try {
      const biharEntry = await getOrFetchCached(
        'bihar||',
        () => fetchLiveStateRows(apiKey, 'Bihar'),
        refresh
      );
      biharLiveRows = biharEntry.prices;
      fetchedAt = biharEntry.fetchedAt;
    } catch {
      biharLiveRows = liveCache.get('bihar||')?.prices || [];
    }

    try {
      const allEntry = await getOrFetchCached(
        'all||',
        () => fetchLiveStateRows(apiKey, 'All'),
        false
      );
      indiaLiveRows = allEntry.prices;
    } catch {
      indiaLiveRows = liveCache.get('all||')?.prices || [];
    }
  }

  const refRows = queryReferencePrices('Bihar', 'All', 'All');
  const summaries: Record<string, CropPriceSummary> = {};

  for (const crop of cleanCrops) {
    const s =
      summarizeRows(biharLiveRows, crop, 'live_bihar') ||
      summarizeRows(indiaLiveRows, crop, 'live_india') ||
      summarizeRows(refRows, crop, 'reference_snapshot');
    if (s) {
      summaries[crop] = s;
    }
  }

  return { summaries, fetchedAt };
}

