export interface DistrictCoords {
  name: string;
  nameHi: string;
  lat: number;
  lng: number;
}

export const BIHAR_DISTRICTS: Record<string, DistrictCoords> = {
  Nalanda: { name: 'Nalanda', nameHi: 'नालंदा', lat: 25.1995, lng: 85.5245 },
  Patna: { name: 'Patna', nameHi: 'पटना', lat: 25.5941, lng: 85.1376 },
  Vaishali: { name: 'Vaishali', nameHi: 'वैशाली (हाजीपुर)', lat: 25.6858, lng: 85.2089 },
  Muzaffarpur: { name: 'Muzaffarpur', nameHi: 'मुजफ्फरपुर', lat: 26.1209, lng: 85.3647 },
  Samastipur: { name: 'Samastipur', nameHi: 'समस्तीपुर', lat: 25.8629, lng: 85.7810 },
  Gaya: { name: 'Gaya', nameHi: 'गया', lat: 24.7914, lng: 85.0002 },
  Bhagalpur: { name: 'Bhagalpur', nameHi: 'भागलपुर', lat: 25.2425, lng: 86.9842 },
  Purnia: { name: 'Purnia', nameHi: 'पूर्णिया', lat: 25.7771, lng: 87.4753 },
  Darbhanga: { name: 'Darbhanga', nameHi: 'दरभंगा', lat: 26.1542, lng: 85.8918 },
  Begusarai: { name: 'Begusarai', nameHi: 'बेगूसराय', lat: 25.4182, lng: 86.1272 },
};

export interface WeatherAlertItem {
  id: string;
  type: string;
  severity: 'low' | 'moderate' | 'high';
  titleEn: string;
  titleHi: string;
  adviceEn: string;
  adviceHi: string;
}

function weatherCodeLabel(code: number): { en: string; hi: string } {
  if (code === 0) return { en: 'Clear Sky', hi: 'साफ आसमान' };
  if (code <= 3) return { en: 'Partly Cloudy', hi: 'आंशिक बादल' };
  if (code === 45 || code === 48) return { en: 'Fog / Mist', hi: 'कोहरा / धुंध' };
  if (code >= 51 && code <= 67) return { en: 'Rain / Drizzle', hi: 'हल्की से मध्यम बारिश' };
  if (code >= 71 && code <= 77) return { en: 'Cold / Hail Risk', hi: 'शीत / ओलावृष्टि संकेत' };
  if (code >= 80 && code <= 82) return { en: 'Rain Showers', hi: 'तेज बौछारें' };
  if (code >= 95) return { en: 'Thunderstorm', hi: 'आंधी और बिजली' };
  return { en: 'Cloudy', hi: 'बादल छाए हैं' };
}

const geocodeCache = new Map<string, { lat: number; lng: number; expiresAt: number }>();
const GEOCODE_TTL_MS = 24 * 60 * 60 * 1000;

function cleanLocationName(input: string): string {
  return input.replace(/\s*\([^)]*\)\s*/g, '').trim();
}

async function resolveIndianCoords(districtName: string, stateName: string): Promise<DistrictCoords> {
  const cleanDistrict = cleanLocationName(districtName || '');
  const cleanState = (stateName || 'Bihar').trim();

  // Fast path for core Bihar districts
  for (const [key, val] of Object.entries(BIHAR_DISTRICTS)) {
    if (key.toLowerCase() === cleanDistrict.toLowerCase()) {
      return val;
    }
  }

  const cacheKey = `${cleanDistrict.toLowerCase()}|${cleanState.toLowerCase()}`;
  const cached = geocodeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      name: cleanDistrict || cleanState,
      nameHi: cleanDistrict || cleanState,
      lat: cached.lat,
      lng: cached.lng,
    };
  }

  const queryAttempts = [
    cleanDistrict,
    districtName.includes('(') ? districtName.match(/\(([^)]+)\)/)?.[1]?.trim() || '' : '',
    cleanState,
  ].filter(Boolean);

  for (const query of queryAttempts) {
    try {
      const geoUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
      geoUrl.searchParams.set('name', query);
      geoUrl.searchParams.set('count', '8');
      geoUrl.searchParams.set('language', 'en');
      geoUrl.searchParams.set('format', 'json');

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const resp = await fetch(geoUrl.toString(), { signal: controller.signal });
      clearTimeout(timer);
      if (!resp.ok) continue;

      const data = (await resp.json()) as {
        results?: Array<{
          latitude: number;
          longitude: number;
          country_code?: string;
          admin1?: string;
          name?: string;
        }>;
      };
      const results = (data.results || []).filter(
        (r) => (r.country_code || '').toUpperCase() === 'IN'
      );
      if (results.length === 0) continue;

      const stateLower = cleanState.toLowerCase();
      const matched =
        results.find((r) => (r.admin1 || '').toLowerCase().includes(stateLower)) ||
        results.find((r) => stateLower.includes((r.admin1 || '').toLowerCase()) && Boolean(r.admin1)) ||
        results[0];

      geocodeCache.set(cacheKey, {
        lat: matched.latitude,
        lng: matched.longitude,
        expiresAt: Date.now() + GEOCODE_TTL_MS,
      });

      return {
        name: cleanDistrict || matched.name || cleanState,
        nameHi: cleanDistrict || matched.name || cleanState,
        lat: matched.latitude,
        lng: matched.longitude,
      };
    } catch {
      continue;
    }
  }

  return BIHAR_DISTRICTS.Nalanda;
}

export async function fetchDistrictWeather(
  districtName: string,
  cropName = 'All',
  growthStage = 'Fruiting',
  stateName = 'Bihar'
) {
  const effectiveCrop =
    !cropName || cropName.toLowerCase() === 'all' ? 'your crops' : cropName;
  const effectiveCropHi =
    !cropName || cropName.toLowerCase() === 'all' ? 'आपकी फसलों' : cropName;
  const coords = await resolveIndianCoords(districtName, stateName);
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(coords.lat));
  url.searchParams.set('longitude', String(coords.lng));
  url.searchParams.set('current', 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m');
  url.searchParams.set('hourly', 'temperature_2m,precipitation_probability,precipitation,wind_speed_10m,weather_code');
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,uv_index_max,wind_speed_10m_max');
  url.searchParams.set('timezone', 'Asia/Kolkata');
  url.searchParams.set('forecast_days', '7');

  
try {
  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    15000
  );

  let resp: Response;

  try {
    resp = await fetch(url.toString(), {
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }

  if (!resp.ok) {
    const errorBody = await resp.text();

    console.error("Open-Meteo API Error:", {
      status: resp.status,
      statusText: resp.statusText,
      body: errorBody,
      url: url.toString()
    });

    return {
      available: false,
      state: stateName,
      district: coords.name,
      districtHi: coords.nameHi,
      source: "Open-Meteo API",
      message:
        "Live weather data temporarily unavailable from upstream provider."
    };
  }

  

  // Keep the remaining existing weather processing
  // code below this line unchanged.


    const raw = await resp.json() as any;
    const current = raw.current || {};
    const hourly = raw.hourly || {};
    const daily = raw.daily || {};

    const next24h = (hourly.time || []).slice(0, 12).map((t: string, idx: number) => ({
      time: t.slice(11, 16),
      temp: hourly.temperature_2m?.[idx] ?? null,
      rainProb: hourly.precipitation_probability?.[idx] ?? 0,
      rainMm: hourly.precipitation?.[idx] ?? 0,
      wind: hourly.wind_speed_10m?.[idx] ?? 0,
    }));

    const forecast7d = (daily.time || []).map((date: string, idx: number) => {
      const lbl = weatherCodeLabel(daily.weather_code?.[idx] ?? 1);
      return {
        date,
        conditionEn: lbl.en,
        conditionHi: lbl.hi,
        tempMax: daily.temperature_2m_max?.[idx] ?? null,
        tempMin: daily.temperature_2m_min?.[idx] ?? null,
        rainMm: daily.precipitation_sum?.[idx] ?? 0,
        rainProb: daily.precipitation_probability_max?.[idx] ?? 0,
        uvMax: daily.uv_index_max?.[idx] ?? null,
        windMax: daily.wind_speed_10m_max?.[idx] ?? 0,
      };
    });

    const todayRainProb = forecast7d[0]?.rainProb ?? 0;
    const maxWind = Math.max(current.wind_speed_10m ?? 0, forecast7d[0]?.windMax ?? 0);
    const maxTemp = forecast7d[0]?.tempMax ?? current.temperature_2m ?? 25;
    const minTemp = forecast7d[0]?.tempMin ?? current.temperature_2m ?? 15;
    const next3DayRain = forecast7d.slice(0, 3).reduce((acc: number, d: any) => acc + (d.rainMm || 0), 0);

    const alerts: WeatherAlertItem[] = [];

    if (todayRainProb >= 55 || next3DayRain >= 15) {
      alerts.push({
        id: 'rain-spray-warning',
        type: 'Heavy Rain & Spray Warning',
        severity: next3DayRain >= 30 ? 'high' : 'moderate',
        titleEn: `Rain probability ${todayRainProb}% — Postpone spraying & irrigation`,
        titleHi: `बारिश की ${todayRainProb}% संभावना — छिड़काव और सिंचाई टालें`,
        adviceEn: `Avoid pesticide or foliar fertilizer spraying for ${effectiveCrop} today. Ensure field drainage channels are clear before rain.`,
        adviceHi: `आज ${effectiveCropHi} में कीटनाशक या पत्तियों पर छिड़काव न करें। बारिश से पहले खेत की जल निकासी नालियां साफ रखें।`,
      });
    } else if (maxWind >= 16) {
      alerts.push({
        id: 'wind-spray-warning',
        type: 'Strong Wind Spray Warning',
        severity: 'moderate',
        titleEn: `Wind speed up to ${Math.round(maxWind)} km/h — Spray drift risk`,
        titleHi: `तेज हवा (${Math.round(maxWind)} किमी/घंटा) — छिड़काव सावधानी`,
        adviceEn: 'Avoid midday spraying or drone spraying when wind exceeds 15 km/h to prevent chemical drift.',
        adviceHi: '15 किमी/घंटा से अधिक हवा में छिड़काव न करें, दवा उड़कर बर्बाद हो सकती है।',
      });
    }

    if (maxTemp >= 39) {
      alerts.push({
        id: 'heatwave-alert',
        type: 'Heatwave Advisory',
        severity: 'high',
        titleEn: `High heat (${Math.round(maxTemp)}°C) — Irrigate in evening`,
        titleHi: `तेज गर्मी (${Math.round(maxTemp)}°C) — शाम को हल्की सिंचाई करें`,
        adviceEn: `High temperature can stress ${effectiveCrop} (${growthStage}). Apply light irrigation in early morning or evening and use mulching if possible.`,
        adviceHi: `अधिक तापमान से ${effectiveCropHi} (${growthStage}) में नमी कम हो सकती है। सुबह या शाम को हल्की सिंचाई करें।`,
      });
    }

    if (minTemp <= 7) {
      alerts.push({
        id: 'cold-frost-alert',
        type: 'Cold Wave / Frost Risk',
        severity: 'high',
        titleEn: `Low night temperature (${Math.round(minTemp)}°C) — Frost protection`,
        titleHi: `रात में ठंड (${Math.round(minTemp)}°C) — पाला से बचाव करें`,
        adviceEn: `Protect young ${effectiveCrop} seedlings and vegetable crops from night frost using light evening irrigation or poly-cover.`,
        adviceHi: `ठंड व पाले से ${effectiveCropHi} और सब्जी की नर्सरी को बचाने के लिए शाम को हल्की सिंचाई करें।`,
      });
    }

    if (alerts.length === 0) {
      alerts.push({
        id: 'favorable-window',
        type: 'Favorable Farming Window',
        severity: 'low',
        titleEn: 'Favorable weather for field operations today',
        titleHi: 'आज खेती के कार्यों के लिए मौसम अनुकूल है',
        adviceEn: `Conditions are suitable for ${effectiveCrop} (${growthStage}) inspection, morning irrigation if soil is dry, and scheduled harvesting.`,
        adviceHi: `${effectiveCropHi} (${growthStage}) की निराई-गुड़ाई, कटाई और मिट्टी की नमी जांच कर हल्की सिंचाई के लिए आज मौसम ठीक है।`,
      });
    }

    const cond = weatherCodeLabel(current.weather_code ?? 1);
    return {
      available: true,
      state: stateName,
      district: coords.name,
      districtHi: coords.nameHi,
      source: 'Open-Meteo Live Weather API',
      updatedAt: new Date().toISOString(),
      current: {
        temperature: current.temperature_2m,
        feelsLike: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        windSpeed: current.wind_speed_10m,
        precipitation: current.precipitation,
        rainProbability: todayRainProb,
        uvIndex: forecast7d[0]?.uvMax ?? null,
        conditionEn: cond.en,
        conditionHi: cond.hi,
      },
      hourly: next24h,
      forecast7d,
      alerts,
    };
  } catch {
    return {
      available: false,
      state: stateName,
      district: coords.name,
      districtHi: coords.nameHi,
      source: 'Open-Meteo API',
      message: 'Live weather data unavailable right now. Please check connectivity and retry.',
    };
  }
}
