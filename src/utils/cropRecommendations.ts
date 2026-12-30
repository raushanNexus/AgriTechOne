import type { CropPriceSummary, MarketPrice, WeatherData } from '../types';

export interface CropProfile {
  key: string;
  nameEn: string;
  nameHi: string;
  categoryEn: string;
  categoryHi: string;
  idealTempMin: number; // °C
  idealTempMax: number; // °C
  maxRain7dMm: number; // excess rain risk threshold over 7 days
  minRain7dMm: number; // preferred moisture
  seasons: number[]; // 1..12 months best suited in India
  humiditySensitive?: boolean; // susceptible to blight/fungus above 78% humidity
  heatSensitive?: boolean; // sensitive above 34°C
  frostSensitive?: boolean; // sensitive below 8°C
  yieldTipEn: string;
  yieldTipHi: string;
}

export const CANDIDATE_CROP_PROFILES: CropProfile[] = [
  {
    key: 'Potato',
    nameEn: 'Potato',
    nameHi: 'आलू',
    categoryEn: 'Vegetable',
    categoryHi: 'सब्जी',
    idealTempMin: 12,
    idealTempMax: 25,
    maxRain7dMm: 25,
    minRain7dMm: 0,
    seasons: [10, 11, 12, 1, 2],
    humiditySensitive: true,
    frostSensitive: true,
    yieldTipEn: 'Raised beds and well-drained loamy soil boost tuber size and prevent rotting.',
    yieldTipHi: 'ऊंची मेड़ और अच्छे जल निकासी वाली मिट्टी से कंद बड़ा होता है और सड़न घटती है।',
  },
  {
    key: 'Tomato',
    nameEn: 'Tomato',
    nameHi: 'टमाटर',
    categoryEn: 'Vegetable',
    categoryHi: 'सब्जी',
    idealTempMin: 16,
    idealTempMax: 29,
    maxRain7dMm: 30,
    minRain7dMm: 0,
    seasons: [9, 10, 11, 12, 1, 2, 3],
    humiditySensitive: true,
    heatSensitive: true,
    frostSensitive: true,
    yieldTipEn: 'Use staking and mulching to increase fruit quality and lower soil disease loss.',
    yieldTipHi: 'सहारा (स्टेकिंग) और मल्चिंग से उपज बढ़ती है और फलों को सड़न से बचाया जा सकता है।',
  },
  {
    key: 'Onion',
    nameEn: 'Onion',
    nameHi: 'प्याज',
    categoryEn: 'Vegetable',
    categoryHi: 'सब्जी',
    idealTempMin: 13,
    idealTempMax: 28,
    maxRain7dMm: 20,
    minRain7dMm: 0,
    seasons: [10, 11, 12, 1, 2, 3, 4],
    humiditySensitive: true,
    yieldTipEn: 'Dry, sunny weather improves bulb curing and longer storage life with less spoilage.',
    yieldTipHi: 'सूखा व धूप वाला मौसम प्याज की गांठ मजबूत बनाता है और भंडारण नुकसान घटाता है।',
  },
  {
    key: 'Cauliflower',
    nameEn: 'Cauliflower',
    nameHi: 'फूलगोभी',
    categoryEn: 'Vegetable',
    categoryHi: 'सब्जी',
    idealTempMin: 12,
    idealTempMax: 24,
    maxRain7dMm: 25,
    minRain7dMm: 0,
    seasons: [9, 10, 11, 12, 1, 2],
    heatSensitive: true,
    yieldTipEn: 'Cool temperatures produce compact, white curds that fetch stronger mandi rates.',
    yieldTipHi: 'ठंडे मौसम में फूल सफेद व ठोस बनता है, जिससे मंडी में बेहतर भाव मिलता है।',
  },
  {
    key: 'Cabbage',
    nameEn: 'Cabbage',
    nameHi: 'पत्तागोभी',
    categoryEn: 'Vegetable',
    categoryHi: 'सब्जी',
    idealTempMin: 12,
    idealTempMax: 25,
    maxRain7dMm: 30,
    minRain7dMm: 0,
    seasons: [10, 11, 12, 1, 2],
    yieldTipEn: 'Consistent light irrigation keeps heads tight and prevents splitting.',
    yieldTipHi: 'नियमित हल्की सिंचाई से पत्तागोभी ठोस रहती है और फटने से बचती है।',
  },
  {
    key: 'Peas',
    nameEn: 'Green Peas',
    nameHi: 'हरी मटर',
    categoryEn: 'Vegetable / Pulse',
    categoryHi: 'सब्जी / दलहन',
    idealTempMin: 10,
    idealTempMax: 23,
    maxRain7dMm: 20,
    minRain7dMm: 0,
    seasons: [10, 11, 12, 1, 2],
    heatSensitive: true,
    yieldTipEn: 'Ideal cool-season crop with quick returns and low water requirement.',
    yieldTipHi: 'कम पानी में जल्दी मुनाफा देने वाली ठंडे मौसम की बेहतरीन फसल है।',
  },
  {
    key: 'Wheat',
    nameEn: 'Wheat',
    nameHi: 'गेहूं',
    categoryEn: 'Grain',
    categoryHi: 'अनाज',
    idealTempMin: 10,
    idealTempMax: 26,
    maxRain7dMm: 35,
    minRain7dMm: 0,
    seasons: [11, 12, 1, 2, 3],
    yieldTipEn: 'Stable Rabi demand, low spoilage risk, and reliable grain yield in cool weather.',
    yieldTipHi: 'स्थिर मंडी मांग, कम नुकसान जोखिम और ठंडे मौसम में भरोसेमंद पैदावार।',
  },
  {
    key: 'Mustard',
    nameEn: 'Mustard',
    nameHi: 'सरसों',
    categoryEn: 'Oilseed',
    categoryHi: 'तिलहन',
    idealTempMin: 10,
    idealTempMax: 27,
    maxRain7dMm: 18,
    minRain7dMm: 0,
    seasons: [10, 11, 12, 1, 2],
    yieldTipEn: 'Low input cost oilseed crop with strong modal prices and drought tolerance.',
    yieldTipHi: 'कम लागत व कम सिंचाई वाली तिलहन फसल, मंडी में मजबूत भाव मिलता है।',
  },
  {
    key: 'Gram (Chana)',
    nameEn: 'Gram (Chana)',
    nameHi: 'चना',
    categoryEn: 'Pulse',
    categoryHi: 'दलहन',
    idealTempMin: 12,
    idealTempMax: 28,
    maxRain7dMm: 18,
    minRain7dMm: 0,
    seasons: [10, 11, 12, 1, 2, 3],
    yieldTipEn: 'Thrives in cool dry weather, improves soil nitrogen, and stores safely.',
    yieldTipHi: 'ठंडे व सूखे मौसम में अच्छी उपज, मिट्टी की उर्वरता बढ़ती है और नुकसान कम।',
  },
  {
    key: 'Masoor',
    nameEn: 'Lentil (Masoor)',
    nameHi: 'मसूर दाल',
    categoryEn: 'Pulse',
    categoryHi: 'दलहन',
    idealTempMin: 12,
    idealTempMax: 26,
    maxRain7dMm: 20,
    minRain7dMm: 0,
    seasons: [10, 11, 12, 1, 2, 3],
    yieldTipEn: 'High mandi modal rates with very low storage loss after harvest.',
    yieldTipHi: 'कटाई के बाद नुकसान बहुत कम और मंडी में अच्छा मॉडल भाव।',
  },
  {
    key: 'Green Chilli',
    nameEn: 'Green Chilli',
    nameHi: 'हरी मिर्च',
    categoryEn: 'Vegetable / Spice',
    categoryHi: 'सब्जी / मसाला',
    idealTempMin: 18,
    idealTempMax: 32,
    maxRain7dMm: 30,
    minRain7dMm: 0,
    seasons: [2, 3, 4, 6, 7, 8, 9, 10],
    frostSensitive: true,
    yieldTipEn: 'High-value cash crop with frequent harvests when protected from waterlogging.',
    yieldTipHi: 'जलभराव से बचाकर रखने पर बार-बार तुड़ाई से अच्छी आमदनी मिलती है।',
  },
  {
    key: 'Brinjal',
    nameEn: 'Brinjal',
    nameHi: 'बैंगन',
    categoryEn: 'Vegetable',
    categoryHi: 'सब्जी',
    idealTempMin: 17,
    idealTempMax: 32,
    maxRain7dMm: 35,
    minRain7dMm: 0,
    seasons: [1, 2, 3, 6, 7, 8, 9, 10, 11],
    frostSensitive: true,
    yieldTipEn: 'Consistent local mandi demand and long harvesting window in warm weather.',
    yieldTipHi: 'हल्की गर्मी में लंबी तुड़ाई और स्थानीय मंडी में लगातार मांग रहती है।',
  },
  {
    key: 'Bhindi',
    nameEn: 'Bhindi (Okra)',
    nameHi: 'भिंडी',
    categoryEn: 'Vegetable',
    categoryHi: 'सब्जी',
    idealTempMin: 22,
    idealTempMax: 36,
    maxRain7dMm: 45,
    minRain7dMm: 5,
    seasons: [2, 3, 4, 5, 6, 7, 8],
    frostSensitive: true,
    yieldTipEn: 'Heat-tolerant summer/monsoon crop delivering strong market prices.',
    yieldTipHi: 'गर्मी सहने वाली फसल, सही समय पर तुड़ाई से बढ़िया मंडी भाव मिलता है।',
  },
  {
    key: 'Bottle Gourd',
    nameEn: 'Bottle Gourd',
    nameHi: 'लौकी',
    categoryEn: 'Vegetable',
    categoryHi: 'सब्जी',
    idealTempMin: 20,
    idealTempMax: 35,
    maxRain7dMm: 50,
    minRain7dMm: 0,
    seasons: [2, 3, 4, 5, 6, 7, 8, 9],
    frostSensitive: true,
    yieldTipEn: 'Fast-growing vine crop with high yield per acre when trained on trellises.',
    yieldTipHi: 'मचान विधि से खेती करने पर पैदावार बढ़ती है और फल खराब नहीं होते।',
  },
  {
    key: 'Bitter Gourd',
    nameEn: 'Bitter Gourd',
    nameHi: 'करेला',
    categoryEn: 'Vegetable',
    categoryHi: 'सब्जी',
    idealTempMin: 22,
    idealTempMax: 35,
    maxRain7dMm: 45,
    minRain7dMm: 0,
    seasons: [2, 3, 4, 5, 6, 7, 8],
    frostSensitive: true,
    yieldTipEn: 'High-value vegetable commanding premium modal rates in city mandis.',
    yieldTipHi: 'शहरी मंडियों में करेला का मॉडल भाव अक्सर ऊंचा रहता है।',
  },
  {
    key: 'Cucumber',
    nameEn: 'Cucumber',
    nameHi: 'खीरा',
    categoryEn: 'Vegetable',
    categoryHi: 'सब्जी',
    idealTempMin: 20,
    idealTempMax: 34,
    maxRain7dMm: 35,
    minRain7dMm: 0,
    seasons: [2, 3, 4, 5, 6, 7, 8],
    frostSensitive: true,
    yieldTipEn: 'Short-duration crop giving quick cash flow in warm weather.',
    yieldTipHi: 'कम दिनों में तैयार होकर गर्म मौसम में जल्दी मुनाफा देने वाली फसल।',
  },
  {
    key: 'Maize',
    nameEn: 'Maize',
    nameHi: 'मक्का',
    categoryEn: 'Grain',
    categoryHi: 'अनाज',
    idealTempMin: 18,
    idealTempMax: 33,
    maxRain7dMm: 60,
    minRain7dMm: 5,
    seasons: [6, 7, 8, 9, 10, 11, 2, 3],
    yieldTipEn: 'Resilient grain crop with strong poultry & feed industry demand.',
    yieldTipHi: 'मौसम के प्रति सहनशील फसल और मंडी व पोल्ट्री उद्योग में मजबूत मांग।',
  },
  {
    key: 'Paddy',
    nameEn: 'Paddy (Rice)',
    nameHi: 'धान',
    categoryEn: 'Grain',
    categoryHi: 'अनाज',
    idealTempMin: 22,
    idealTempMax: 35,
    maxRain7dMm: 140,
    minRain7dMm: 20,
    seasons: [6, 7, 8, 9, 10],
    yieldTipEn: 'Performs best in warm, wet conditions with assured moisture supply.',
    yieldTipHi: 'गर्म और अधिक नमी / बारिश वाले मौसम में सबसे अच्छा उत्पादन देती है।',
  },
  {
    key: 'Garlic',
    nameEn: 'Garlic',
    nameHi: 'लहसुन',
    categoryEn: 'Spice',
    categoryHi: 'मसाला',
    idealTempMin: 12,
    idealTempMax: 26,
    maxRain7dMm: 18,
    minRain7dMm: 0,
    seasons: [10, 11, 12, 1, 2],
    yieldTipEn: 'Very strong mandi modal price and long shelf life with minimal wastage.',
    yieldTipHi: 'मंडी में बहुत ऊंचा भाव और लंबे समय तक भंडारण में भी कम नुकसान।',
  },
  {
    key: 'Coriander',
    nameEn: 'Coriander',
    nameHi: 'धनिया',
    categoryEn: 'Herb / Spice',
    categoryHi: 'मसाला / हरी उपज',
    idealTempMin: 12,
    idealTempMax: 26,
    maxRain7dMm: 20,
    minRain7dMm: 0,
    seasons: [10, 11, 12, 1, 2, 3],
    yieldTipEn: 'Fast 35–45 day harvest ideal for quick income and intercropping.',
    yieldTipHi: '35–45 दिनों में तैयार होने वाली सह-फसल, जल्दी नकद आमदनी के लिए उत्तम।',
  },
  {
    key: 'Spinach',
    nameEn: 'Spinach (Palak)',
    nameHi: 'पालक',
    categoryEn: 'Leafy Veg',
    categoryHi: 'हरी साग',
    idealTempMin: 10,
    idealTempMax: 24,
    maxRain7dMm: 25,
    minRain7dMm: 0,
    seasons: [10, 11, 12, 1, 2, 3],
    heatSensitive: true,
    yieldTipEn: 'Very short cycle crop allowing multiple cuttings in cool weather.',
    yieldTipHi: 'ठंडे मौसम में कई बार कटाई संभव, कम लागत में नियमित आमदनी।',
  },
];

export interface RecommendedCrop {
  profile: CropProfile;
  matchScore: number; // 0..100
  weatherFit: 'excellent' | 'good' | 'caution';
  priceData?: {
    min_price: number;
    max_price: number;
    modal_price: number;
    sourceType: 'live_state' | 'live_bihar' | 'live_india' | 'reference_snapshot';
    sampleCount: number;
  };
  reasonEn: string;
  reasonHi: string;
  riskTipEn: string;
  riskTipHi: string;
}

export function computeBestCropRecommendations(options: {
  weather: WeatherData;
  stateName: string;
  statePrices: MarketPrice[];
  cropSummaries: Record<string, CropPriceSummary>;
}): {
  recommended: RecommendedCrop[];
  cautionCrops: Array<{ nameEn: string; nameHi: string; reasonEn: string; reasonHi: string }>;
  weatherSummary: {
    avgMax: number;
    avgMin: number;
    avgTemp: number;
    totalRain7d: number;
    humidity: number;
    month: number;
    seasonEn: string;
    seasonHi: string;
  };
} {
  const { weather, stateName, statePrices, cropSummaries } = options;
  const days = weather.forecast7d || [];
  const avgMax =
    days.length > 0
      ? days.reduce((a, d) => a + (d.tempMax ?? 25), 0) / days.length
      : weather.current?.temperature ?? 25;
  const avgMin =
    days.length > 0
      ? days.reduce((a, d) => a + (d.tempMin ?? 15), 0) / days.length
      : (weather.current?.temperature ?? 22) - 8;
  const avgTemp = (avgMax + avgMin) / 2;
  const totalRain7d = days.reduce((a, d) => a + (d.rainMm || 0), 0);
  const humidity = weather.current?.humidity ?? 55;
  const minNight = days.length > 0 ? Math.min(...days.map((d) => d.tempMin ?? 15)) : avgMin;
  const maxDay = days.length > 0 ? Math.max(...days.map((d) => d.tempMax ?? 25)) : avgMax;
  const month = new Date().getMonth() + 1;

  const seasonEn =
    month >= 10 || month <= 2 ? 'Rabi Season' : month <= 5 ? 'Zaid / Summer Season' : 'Kharif / Monsoon';
  const seasonHi =
    month >= 10 || month <= 2 ? 'रबी मौसम' : month <= 5 ? 'जायद / गर्मी मौसम' : 'खरीफ / बरसात मौसम';

  const lookupStatePrice = (cropKey: string) => {
    const cleanKey = cropKey.toLowerCase().replace(/\s*\([^)]*\)/g, '').trim();
    const matched = statePrices.filter((p) => {
      const c = p.crop_name.toLowerCase();
      if (cleanKey === 'rice') return c === 'rice' || (c.includes('rice') && !c.includes('bran') && !c.includes('paddy'));
      if (cleanKey === 'gram') return c.includes('gram') || c.includes('chana');
      if (cleanKey === 'masoor') return c.includes('masur') || c.includes('masoor');
      if (cleanKey === 'cucumber') return c.includes('cucumber') || c.includes('cucumbar');
      return c === cleanKey || c.includes(cleanKey);
    });
    if (matched.length === 0) return null;
    const minPrice = Math.min(...matched.map((m) => (m.min_price > 0 ? m.min_price : m.modal_price)));
    const maxPrice = Math.max(...matched.map((m) => (m.max_price > 0 ? m.max_price : m.modal_price)));
    const avgModal = Math.round(matched.reduce((a, m) => a + m.modal_price, 0) / matched.length);
    return {
      min_price: minPrice,
      max_price: maxPrice,
      modal_price: avgModal,
      sourceType:
        stateName === 'Bihar'
          ? ('live_bihar' as const)
          : stateName === 'All'
            ? ('live_india' as const)
            : ('live_state' as const),
      sampleCount: matched.length,
    };
  };

  // First gather prices for relative market-score normalization
  const rawPriceEntries = CANDIDATE_CROP_PROFILES.map((profile) => {
    const fromState = lookupStatePrice(profile.key);
    if (fromState) return { key: profile.key, data: fromState };
    const fromSummary = cropSummaries[profile.key];
    if (fromSummary) {
      return {
        key: profile.key,
        data: {
          min_price: fromSummary.min_price,
          max_price: fromSummary.max_price,
          modal_price: fromSummary.modal_price,
          sourceType: fromSummary.sourceType,
          sampleCount: fromSummary.sampleCount,
        },
      };
    }
    return { key: profile.key, data: undefined };
  });

  const priceMap = new Map(rawPriceEntries.map((e) => [e.key, e.data]));
  const modalValues = rawPriceEntries.map((e) => e.data?.modal_price || 0).filter((v) => v > 0);
  const maxModal = modalValues.length > 0 ? Math.max(...modalValues) : 6000;
  const minModal = modalValues.length > 0 ? Math.min(...modalValues) : 1000;

  const scored: RecommendedCrop[] = CANDIDATE_CROP_PROFILES.map((profile) => {
    // 1. Temperature Fit (0..40 pts)
    let tempScore = 40;
    if (avgTemp < profile.idealTempMin) {
      const diff = profile.idealTempMin - avgTemp;
      tempScore = Math.max(0, 40 - diff * 5);
    } else if (avgTemp > profile.idealTempMax) {
      const diff = avgTemp - profile.idealTempMax;
      tempScore = Math.max(0, 40 - diff * 5);
    }

    // 2. Rainfall & Humidity Fit (0..18 pts)
    let rainScore = 18;
    if (totalRain7d > profile.maxRain7dMm) {
      rainScore -= Math.min(14, (totalRain7d - profile.maxRain7dMm) * 0.6);
    }
    if (totalRain7d < profile.minRain7dMm) {
      rainScore -= Math.min(10, (profile.minRain7dMm - totalRain7d) * 0.4);
    }
    if (profile.humiditySensitive && humidity >= 80 && totalRain7d >= 10) {
      rainScore -= 5;
    }
    rainScore = Math.max(0, rainScore);

    // 3. Frost / Heat Extremes Penalty
    if (profile.frostSensitive && minNight <= 7) tempScore = Math.max(0, tempScore - 10);
    if (profile.heatSensitive && maxDay >= 37) tempScore = Math.max(0, tempScore - 10);

    // 4. Season Fit (0..18 pts)
    const seasonScore = profile.seasons.includes(month) ? 18 : 6;

    // 5. Real Mandi Price Profit Signal (0..24 pts)
    const priceData = priceMap.get(profile.key);
    let marketScore = 12;
    if (priceData && maxModal > minModal) {
      // Log-scaled boost so high-value spices/pulses & steady staples both rank fairly
      const ratio = (Math.log(priceData.modal_price + 1) - Math.log(minModal + 1)) /
        (Math.log(maxModal + 1) - Math.log(minModal + 1));
      marketScore = Math.round(8 + ratio * 16);
      if (priceData.sourceType === 'live_state' || priceData.sourceType === 'live_bihar') {
        marketScore = Math.min(24, marketScore + 2); // slight bonus for active local mandi demand
      }
    }

    const total = Math.round(Math.max(15, Math.min(98, tempScore + rainScore + seasonScore + marketScore)));
    const weatherFit: 'excellent' | 'good' | 'caution' =
      tempScore + rainScore >= 46 ? 'excellent' : tempScore + rainScore >= 32 ? 'good' : 'caution';

    // Practical Weather + Market Reason
    const tempStr = `${Math.round(avgMin)}–${Math.round(avgMax)}°C`;
    const priceStr = priceData ? `₹${priceData.modal_price.toLocaleString('en-IN')}/q` : '';
    const reasonEn = priceData
      ? `${tempStr} and ${Math.round(totalRain7d)}mm 7-day rain match ${profile.nameEn}'s ideal range, with strong mandi rate (${priceStr}). ${profile.yieldTipEn}`
      : `${tempStr} and ${Math.round(totalRain7d)}mm 7-day rain fit ${profile.nameEn}. ${profile.yieldTipEn}`;
    const reasonHi = priceData
      ? `${tempStr} तापमान और ${Math.round(totalRain7d)}mm बारिश ${profile.nameHi} के लिए उपयुक्त है, और मंडी भाव (${priceStr}) भी मजबूत है। ${profile.yieldTipHi}`
      : `${tempStr} तापमान और ${Math.round(totalRain7d)}mm बारिश ${profile.nameHi} के लिए उपयुक्त है। ${profile.yieldTipHi}`;

    // Dynamic Loss-Prevention Tip
    let riskTipEn = 'Use balanced morning irrigation and inspect leaves twice a week.';
    let riskTipHi = 'सुबह हल्की व संतुलित सिंचाई करें और सप्ताह में दो बार पत्तियों की जांच करें।';
    if (totalRain7d >= 20) {
      riskTipEn = 'Rain expected: keep field drainage channels clear to prevent root rot.';
      riskTipHi = 'बारिश की संभावना: जलभराव और जड़ सड़न रोकने के लिए नालियां साफ रखें।';
    } else if (profile.frostSensitive && minNight <= 9) {
      riskTipEn = 'Cool nights ahead: give light evening irrigation to guard against frost/cold stress.';
      riskTipHi = 'रात की ठंड से बचाव के लिए शाम को हल्की सिंचाई करें।';
    } else if (profile.heatSensitive && maxDay >= 34) {
      riskTipEn = 'Warm afternoons ahead: apply organic mulching and irrigate only in evening.';
      riskTipHi = 'दोपहर की गर्मी से बचाव के लिए मल्चिंग करें और शाम को सिंचाई करें।';
    } else if (profile.humiditySensitive && humidity >= 75) {
      riskTipEn = 'High humidity: maintain good plant spacing to prevent fungal spots/blight.';
      riskTipHi = 'अधिक नमी: फफूंद रोग से बचाव के लिए पौधों के बीच हवा की जगह रखें।';
    }

    return {
      profile,
      matchScore: total,
      weatherFit,
      priceData,
      reasonEn,
      reasonHi,
      riskTipEn,
      riskTipHi,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);

  const cautionCrops = scored
    .filter((s) => s.weatherFit === 'caution')
    .slice(-3)
    .map((s) => ({
      nameEn: s.profile.nameEn,
      nameHi: s.profile.nameHi,
      reasonEn:
        avgTemp < s.profile.idealTempMin
          ? `Too cool right now (${Math.round(avgTemp)}°C avg; prefers ${s.profile.idealTempMin}–${s.profile.idealTempMax}°C)`
          : avgTemp > s.profile.idealTempMax
            ? `Too warm right now (${Math.round(avgTemp)}°C avg; prefers ${s.profile.idealTempMin}–${s.profile.idealTempMax}°C)`
            : `Higher rain/humidity loss risk under current forecast`,
      reasonHi:
        avgTemp < s.profile.idealTempMin
          ? `अभी मौसम ज्यादा ठंडा है (${Math.round(avgTemp)}°C; आदर्श ${s.profile.idealTempMin}–${s.profile.idealTempMax}°C)`
          : avgTemp > s.profile.idealTempMax
            ? `अभी तापमान अधिक है (${Math.round(avgTemp)}°C; आदर्श ${s.profile.idealTempMin}–${s.profile.idealTempMax}°C)`
            : `वर्तमान बारिश/नमी से नुकसान का जोखिम अधिक`,
    }));

  return {
    recommended: scored.slice(0, 6),
    cautionCrops,
    weatherSummary: {
      avgMax: Math.round(avgMax),
      avgMin: Math.round(avgMin),
      avgTemp: Math.round(avgTemp),
      totalRain7d: Math.round(totalRain7d),
      humidity: Math.round(humidity),
      month,
      seasonEn,
      seasonHi,
    },
  };
}
