import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { CloudSun, AlertTriangle, Send, Sprout, TrendingUp, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { LOCATIONS_BY_COUNTRY } from '../data/locations';
import { MandiPricesBoard } from '../components/MandiPricesBoard';
import {
  CANDIDATE_CROP_PROFILES,
  computeBestCropRecommendations,
} from '../utils/cropRecommendations';
import type {
  CropPriceSummary,
  Lang,
  MarketPrice,
  MarketPricesResponse,
  User,
  WeatherData,
} from '../types';

const INDIA_STATES_DATA = LOCATIONS_BY_COUNTRY.India.states;
const INDIA_STATES = Object.keys(INDIA_STATES_DATA);

const BASE_CROPS = [
  'Tomato',
  'Potato',
  'Onion',
  'Cauliflower',
  'Cabbage',
  'Peas',
  'Wheat',
  'Rice',
  'Paddy',
  'Maize',
  'Mustard',
  'Brinjal',
  'Bhindi',
  'Green Chilli',
  'Garlic',
  'Ginger',
  'Soyabean',
  'Cotton',
  'Sugarcane',
];

function matchState(userState?: string): string {
  if (!userState) return 'Bihar';
  const found = INDIA_STATES.find((s) => s.toLowerCase() === userState.trim().toLowerCase());
  return found || 'Bihar';
}

function matchDistrict(stateName: string, userDistrict?: string): string {
  const list = INDIA_STATES_DATA[stateName] || [];
  if (!userDistrict) return list[0] || 'Nalanda';
  const clean = userDistrict.trim().toLowerCase();
  const exact = list.find((d) => d.toLowerCase() === clean);
  if (exact) return exact;
  const partial = list.find(
    (d) => d.toLowerCase().includes(clean) || clean.includes(d.replace(/\s*\([^)]*\)\s*/g, '').toLowerCase())
  );
  return partial || list[0] || userDistrict;
}

export function WeatherMarketView({ user, lang }: { user: User; lang: Lang }) {
  const initialState = matchState(user.state);
  const initialDistrict = matchDistrict(initialState, user.district);

  const [selectedState, setSelectedState] = useState(initialState);
  const [district, setDistrict] = useState(initialDistrict);
  const [cropFocus, setCropFocus] = useState('All');
  const [liveCrops, setLiveCrops] = useState<string[]>([]);
  const [liveDistricts, setLiveDistricts] = useState<string[]>([]);
  const [stateLivePrices, setStateLivePrices] = useState<MarketPrice[]>([]);
  const [cropSummaries, setCropSummaries] = useState<Record<string, CropPriceSummary>>({});
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [history, setHistory] = useState<Array<{ day: string; price: number }>>([]);
  const [advisorQ, setAdvisorQ] = useState('');
  const [advisorAns, setAdvisorAns] = useState('');
  const [asking, setAsking] = useState(false);

  // Sync defaults when switching users (e.g., Admin accessing another user account)
  useEffect(() => {
    const nextState = matchState(user.state);
    const nextDistrict = matchDistrict(nextState, user.district);
    setSelectedState(nextState);
    setDistrict(nextDistrict);
    setCropFocus('All');
  }, [user.id, user.state, user.district]);

  const availableDistricts = useMemo(() => {
    const base = INDIA_STATES_DATA[selectedState] || [];
    const merged = new Set<string>([...base, ...liveDistricts]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [selectedState, liveDistricts]);

  const cropOptions = useMemo(() => {
    const userCrops = (user.crop_interests || '')
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const merged = new Set<string>([...BASE_CROPS, ...liveCrops, ...userCrops]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [liveCrops, user.crop_interests]);

  const weatherState = selectedState === 'All' ? matchState(user.state) : selectedState;
  const weatherDistrict =
    selectedState === 'All'
      ? matchDistrict(weatherState, user.district)
      : district === 'All'
        ? INDIA_STATES_DATA[selectedState]?.[0] || selectedState
        : district;

  useEffect(() => {
    let active = true;
    setWeatherLoading(true);
    const params = new URLSearchParams({
      state: weatherState,
      district: weatherDistrict,
      crop: cropFocus,
    });
    apiFetch<WeatherData>(`/api/v1/weather?${params.toString()}`)
      .then((res) => {
        if (active) setWeather(res);
      })
      .catch(() => {
        if (active) setWeather(null);
      })
      .finally(() => {
        if (active) setWeatherLoading(false);
      });
    return () => {
      active = false;
    };
  }, [weatherState, weatherDistrict, cropFocus]);

  const chartCrop = cropFocus === 'All' ? 'Tomato' : cropFocus;

  useEffect(() => {
    let active = true;
    apiFetch<{ series: Array<{ day: string; price: number }> }>(
      `/api/v1/market/history?crop=${encodeURIComponent(chartCrop)}`
    )
      .then((res) => {
        if (active) setHistory(res.series);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [chartCrop]);

  // Load live Agmarknet crop summaries once to power Weather + Market crop recommendations
  useEffect(() => {
    let active = true;
    const cropKeys = CANDIDATE_CROP_PROFILES.map((c) => c.key).join(',');
    apiFetch<{ summaries: Record<string, CropPriceSummary> }>(
      `/api/v1/market/crop-summary?crops=${encodeURIComponent(cropKeys)}`
    )
      .then((res) => {
        if (active) setCropSummaries(res.summaries || {});
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const recommendations = useMemo(() => {
    if (!weather?.available) return null;
    return computeBestCropRecommendations({
      weather,
      stateName: selectedState,
      statePrices: stateLivePrices,
      cropSummaries,
    });
  }, [weather, selectedState, stateLivePrices, cropSummaries]);

  const handleStateChange = useCallback((nextState: string) => {
    setSelectedState(nextState);
    setLiveDistricts([]);
    setLiveCrops([]);
    setStateLivePrices([]);
    if (nextState === 'All') {
      setDistrict('All');
      return;
    }
    const nextList = INDIA_STATES_DATA[nextState] || [];
    setDistrict(nextList[0] || nextState);
  }, []);

  const handleDistrictChange = useCallback((d: string) => {
    setDistrict(d);
  }, []);

  const handleMandiLoaded = useCallback(
    (res: MarketPricesResponse) => {
      if (res.state !== selectedState) return;
      if (res.sourceType === 'live_agmarknet') {
        setStateLivePrices(res.prices || []);
      }
      const nextCrops = res.availableCrops || [];
      const nextDistricts = res.availableDistricts || [];
      setLiveCrops((prev) =>
        prev.length === nextCrops.length && prev.every((v, i) => v === nextCrops[i])
          ? prev
          : nextCrops
      );
      setLiveDistricts((prev) =>
        prev.length === nextDistricts.length && prev.every((v, i) => v === nextDistricts[i])
          ? prev
          : nextDistricts
      );
    },
    [selectedState]
  );

  const askAdvisor = async (question: string) => {
    const q = question.trim();
    if (!q || asking) return;
    setAsking(true);
    setAdvisorAns('');
    try {
      const res = await apiFetch<{ advice: string }>('/api/v1/ai/market-advisor', {
        method: 'POST',
        body: JSON.stringify({ question: q, language: lang }),
      });
      setAdvisorAns(res.advice);
    } catch (err: any) {
      setAdvisorAns(err.message);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18221B]">
            {lang === 'hi' ? 'मौसम AI और मंडी बाज़ार बुद्धिमत्ता' : 'Weather AI & Market Intelligence'}
          </h1>
          <p className="text-xs text-[#4B594F] mt-0.5">
            {lang === 'hi'
              ? 'आपके राज्य और जिले के अनुसार लाइव Open-Meteo मौसम और सभी फसलों के मंडी भाव'
              : 'Live Open-Meteo weather forecast and mandi prices tailored to your state and district.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label={lang === 'hi' ? 'राज्य चुनें' : 'Select State'}
            value={selectedState}
            onChange={(e) => handleStateChange(e.target.value)}
            className="min-h-[40px] px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-semibold bg-white text-[#18221B] outline-none focus:border-[#14532D]"
          >
            <option value="All">
              {lang === 'hi' ? 'सभी राज्य (All India)' : 'All States (India)'}
            </option>
            {INDIA_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label={lang === 'hi' ? 'जिला चुनें' : 'Select District'}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="min-h-[40px] px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-semibold bg-white text-[#18221B] outline-none focus:border-[#14532D]"
          >
            <option value="All">
              {lang === 'hi'
                ? `सभी जिले (${availableDistricts.length})`
                : `All Districts (${availableDistricts.length})`}
            </option>
            {availableDistricts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label={lang === 'hi' ? 'फसल चुनें' : 'Select Crop'}
            value={cropFocus}
            onChange={(e) => setCropFocus(e.target.value)}
            className="min-h-[40px] px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-semibold bg-white text-[#18221B] outline-none focus:border-[#14532D]"
          >
            <option value="All">{lang === 'hi' ? 'सभी फसलें (All Crops)' : 'All Crops'}</option>
            {cropOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Weather Section */}
      <section className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <CloudSun className="w-5 h-5 text-[#D97706]" />
            {lang === 'hi'
              ? `${weatherDistrict}, ${weatherState} का 7-दिवसीय कृषि मौसम`
              : `${weatherDistrict}, ${weatherState} 7-Day Agri Weather`}
          </h2>
          <span className="text-xs text-[#4B594F]">{weather?.source || 'Open-Meteo'}</span>
        </div>

        {weatherLoading ? (
          <div className="p-6 rounded-xl bg-[#FAFBF8] border border-[#E6ECE2] text-sm text-[#4B594F]">
            {lang === 'hi'
              ? `${weatherDistrict}, ${weatherState} का लाइव मौसम लोड हो रहा है...`
              : `Loading live weather for ${weatherDistrict}, ${weatherState}...`}
          </div>
        ) : weather?.available && weather.current ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 rounded-xl bg-[#FAFBF8] border border-[#E6ECE2]">
                <div className="text-xs text-[#4B594F]">Temperature</div>
                <div className="text-xl font-bold font-mono-num">{Math.round(weather.current.temperature)}°C</div>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFBF8] border border-[#E6ECE2]">
                <div className="text-xs text-[#4B594F]">Rain Probability</div>
                <div className="text-xl font-bold font-mono-num">{weather.current.rainProbability}%</div>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFBF8] border border-[#E6ECE2]">
                <div className="text-xs text-[#4B594F]">Humidity</div>
                <div className="text-xl font-bold font-mono-num">{weather.current.humidity}%</div>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFBF8] border border-[#E6ECE2]">
                <div className="text-xs text-[#4B594F]">Wind Speed</div>
                <div className="text-xl font-bold font-mono-num">{Math.round(weather.current.windSpeed)} km/h</div>
              </div>
              <div className="p-3 rounded-xl bg-[#FAFBF8] border border-[#E6ECE2]">
                <div className="text-xs text-[#4B594F]">UV Index Max</div>
                <div className="text-xl font-bold font-mono-num">{weather.current.uvIndex ?? '—'}</div>
              </div>
            </div>

            {/* Farming Alerts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(weather.alerts || []).map((al) => (
                <div key={al.id} className="p-3.5 rounded-xl border border-[#DCE3D8] bg-[#FAFBF8] text-xs">
                  <div className="font-semibold text-[#18221B] flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
                    <span>{lang === 'hi' ? al.titleHi : al.titleEn}</span>
                  </div>
                  <p className="mt-1 text-[#4B594F]">{lang === 'hi' ? al.adviceHi : al.adviceEn}</p>
                </div>
              ))}
            </div>

            {/* Best Crops to Grow Now (Weather + Live Mandi Price Recommendation) */}
            {recommendations && (
              <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4]/60 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#14532D] flex items-center gap-2">
                      <Sprout className="w-5 h-5 text-[#16A34A] shrink-0" />
                      {lang === 'hi'
                        ? `मौसम व मंडी भाव के अनुसार सर्वोत्तम फसल सुझाव (${weatherDistrict})`
                        : `Best Crops to Grow Now — Weather + Mandi Price (${weatherDistrict})`}
                    </h3>
                    <p className="text-xs text-[#4B594F] mt-0.5">
                      {lang === 'hi'
                        ? `${recommendations.weatherSummary.seasonHi} · औसत तापमान ${recommendations.weatherSummary.avgMin}–${recommendations.weatherSummary.avgMax}°C · 7-दिन वर्षा ${recommendations.weatherSummary.totalRain7d}mm — अधिक उत्पादन और कम नुकसान जोखिम वाली शीर्ष फसलें`
                        : `${recommendations.weatherSummary.seasonEn} · Forecast ${recommendations.weatherSummary.avgMin}–${recommendations.weatherSummary.avgMax}°C · 7-day rain ${recommendations.weatherSummary.totalRain7d}mm — ranked for higher yield, lower weather loss & stronger mandi rates.`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[#4B594F]">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                      {lang === 'hi' ? 'लाइव राज्य/बिहार' : 'Live Local/Bihar'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                      {lang === 'hi' ? 'लाइव भारत औसत' : 'Live India Avg'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {recommendations.recommended.map((rec, idx) => {
                    const price = rec.priceData;
                    const dotColor =
                      price?.sourceType === 'live_state' || price?.sourceType === 'live_bihar'
                        ? 'bg-[#16A34A]'
                        : price?.sourceType === 'live_india'
                          ? 'bg-[#2563EB]'
                          : 'bg-[#D97706]';
                    const isFocused = cropFocus.toLowerCase() === rec.profile.key.toLowerCase();
                    return (
                      <div
                        key={rec.profile.key}
                        onClick={() => setCropFocus(rec.profile.key)}
                        className={`p-3.5 rounded-xl bg-white border transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                          isFocused
                            ? 'border-[#14532D] ring-1 ring-[#14532D]/30'
                            : 'border-[#DCE3D8] hover:border-[#14532D]'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-[#18221B] flex items-center gap-1.5">
                                <span className="text-[11px] font-mono-num text-[#14532D] font-bold">
                                  #{idx + 1}
                                </span>
                                <span className="truncate">
                                  {lang === 'hi' ? rec.profile.nameHi : rec.profile.nameEn}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#5B685F]">
                                {lang === 'hi' ? rec.profile.categoryHi : rec.profile.categoryEn}
                              </div>
                            </div>
                            <span className="text-xs font-mono-num font-bold text-[#14532D] shrink-0">
                              {rec.matchScore}%
                            </span>
                          </div>

                          {/* Match bar */}
                          <div className="h-1.5 w-full rounded-full bg-[#E6ECE2] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#16A34A]"
                              style={{ width: `${rec.matchScore}%` }}
                            />
                          </div>

                          {/* Real Live Mandi Price */}
                          {price && (
                            <div className="flex items-center justify-between gap-2 bg-[#FAFBF8] border border-[#E6ECE2] rounded-lg px-2.5 py-1.5 text-[11px]">
                              <span className="inline-flex items-center gap-1 text-[#4B594F] font-medium">
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
                                <TrendingUp className="w-3 h-3 text-[#14532D]" />
                                <span className="font-mono-num">
                                  ₹{price.min_price.toLocaleString('en-IN')}–₹{price.max_price.toLocaleString('en-IN')}
                                </span>
                              </span>
                              <span className="font-mono-num font-bold text-[#14532D] whitespace-nowrap">
                                ₹{price.modal_price.toLocaleString('en-IN')}/q
                              </span>
                            </div>
                          )}

                          <p className="text-[11px] text-[#4B594F] leading-relaxed">
                            {lang === 'hi' ? rec.reasonHi : rec.reasonEn}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[#EEF2EB] flex items-start gap-1.5 text-[11px] text-[#166534]">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{lang === 'hi' ? rec.riskTipHi : rec.riskTipEn}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {recommendations.cautionCrops.length > 0 && (
                  <div className="pt-2 border-t border-[#BBF7D0] flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#92400E]">
                    <span className="font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
                      {lang === 'hi' ? 'अभी सावधानी रखें:' : 'Higher Loss Risk Right Now:'}
                    </span>
                    {recommendations.cautionCrops.map((cc) => (
                      <span key={cc.nameEn}>
                        <strong className="font-semibold">
                          {lang === 'hi' ? cc.nameHi : cc.nameEn}
                        </strong>{' '}
                        ({lang === 'hi' ? cc.reasonHi : cc.reasonEn})
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-[10px] text-[#5B685F]">
                  {lang === 'hi'
                    ? 'यह सुझाव लाइव Open-Meteo मौसम और Agmarknet मंडी भाव के आधार पर मार्गदर्शन के लिए है। बुवाई से पहले स्थानीय मिट्टी जांच व KVK विशेषज्ञ की सलाह अवश्य लें।'
                    : 'Advisory estimate based on live Open-Meteo 7-day weather & Agmarknet mandi rates — confirm with soil testing and your local KVK expert before sowing.'}
                </p>
              </div>
            )}

            {/* 7-Day Forecast Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {(weather.forecast7d || []).map((d) => (
                <div key={d.date} className="p-3 rounded-xl border border-[#E6ECE2] text-center bg-white">
                  <div className="text-xs font-mono-num font-semibold text-[#18221B]">{d.date.slice(5)}</div>
                  <div className="text-[11px] text-[#4B594F] mt-0.5 truncate">
                    {lang === 'hi' ? d.conditionHi : d.conditionEn}
                  </div>
                  <div className="mt-1.5 text-sm font-bold font-mono-num text-[#14532D]">
                    {Math.round(d.tempMax)}° / {Math.round(d.tempMin)}°
                  </div>
                  <div className="text-[11px] font-mono-num text-[#4B594F] mt-0.5">
                    {d.rainProb}% · {d.rainMm}mm
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="p-4 rounded-xl bg-[#F2F5F0] text-sm text-[#4B594F]">
            {weather?.message || 'Live weather data unavailable.'}
          </div>
        )}
      </section>

      {/* Pan-India Mandi Prices Board (synced with user State/District/Crop) */}
      <section className="bg-[#FAFBF8] border border-[#DCE3D8] rounded-2xl p-4 sm:p-5">
        <MandiPricesBoard
          lang={lang}
          controlledState={selectedState}
          controlledDistrict={district}
          controlledCrop={cropFocus}
          onStateChange={handleStateChange}
          onDistrictChange={handleDistrictChange}
          onCropChange={setCropFocus}
          onLoaded={handleMandiLoaded}
        />
      </section>

      {/* Trend Chart & AI Advisor */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5">
            <h3 className="font-display text-base font-bold text-[#18221B] mb-1">
              {lang === 'hi' ? `${chartCrop} 7-दिवसीय संदर्भ भाव रुझान` : `${chartCrop} 7-Day Reference Trend`}
            </h3>
            <p className="text-[11px] text-[#4B594F] mb-4">
              {lang === 'hi' ? 'संदर्भ स्नैपशॉट (भविष्य के भाव की गारंटी नहीं)' : 'Reference snapshot only — future prices are never guaranteed.'}
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6ECE2" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#4B594F' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#4B594F' }} domain={['auto', 'auto']} />
                  <Tooltip />
                  <Area type="monotone" dataKey="price" stroke="#14532D" fill="#16A34A" fillOpacity={0.15} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#18221B]">
              {lang === 'hi' ? 'AI मंडी सलाहकार' : 'AI Market Advisor'}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {[
                lang === 'hi' ? `${chartCrop} का सबसे अच्छा भाव कहां है?` : `Where can I get a better price for ${chartCrop}?`,
                lang === 'hi' ? 'आज बेचूं या इंतजार करूं?' : 'Should I sell today or wait?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => { setAdvisorQ(q); askAdvisor(q); }}
                  className="text-xs px-2.5 py-1.5 rounded-lg bg-[#F2F5F0] border border-[#DCE3D8] hover:border-[#14532D] text-left"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => { e.preventDefault(); askAdvisor(advisorQ); }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={advisorQ}
                onChange={(e) => setAdvisorQ(e.target.value)}
                placeholder={lang === 'hi' ? 'मंडी भाव से जुड़ा सवाल पूछें...' : 'Ask about verified mandi prices...'}
                className="flex-1 px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs outline-none focus:border-[#14532D]"
              />
              <button
                type="submit"
                disabled={asking || !advisorQ.trim()}
                className="px-3 py-2 rounded-xl bg-[#14532D] text-white disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            {asking && <div className="text-xs text-[#4B594F]">Analyzing verified mandi rates...</div>}
            {advisorAns && (
              <div className="p-3 rounded-xl bg-[#FAFBF8] border border-[#DCE3D8] text-xs leading-relaxed whitespace-pre-wrap">
                {advisorAns}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
