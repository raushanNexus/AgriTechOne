import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Search, Info, TrendingUp, MapPin, ExternalLink } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { LOCATIONS_BY_COUNTRY } from '../data/locations';
import { PATNA_MANDIS } from '../data/patnaMandis';
import { BiharMap } from './BiharMap';
import type { CropPriceSummary, Lang, MarketPricesResponse } from '../types';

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

export function MandiPricesBoard({
  lang,
  defaultState = 'Bihar',
  defaultDistrict = 'All',
  controlledState,
  controlledDistrict,
  controlledCrop,
  compact = false,
  hideMap = false,
  hideFilters = false,
  onStateChange,
  onDistrictChange,
  onCropChange,
  onLoaded,
}: {
  lang: Lang;
  defaultState?: string;
  defaultDistrict?: string;
  controlledState?: string;
  controlledDistrict?: string;
  controlledCrop?: string;
  compact?: boolean;
  hideMap?: boolean;
  hideFilters?: boolean;
  onStateChange?: (state: string) => void;
  onDistrictChange?: (district: string) => void;
  onCropChange?: (crop: string) => void;
  onLoaded?: (data: MarketPricesResponse) => void;
}) {
  const safeDefaultState = INDIA_STATES.includes(defaultState) ? defaultState : 'Bihar';
  const [internalState, setInternalState] = useState(safeDefaultState);
  const [internalDistrict, setInternalDistrict] = useState(defaultDistrict || 'All');
  const [internalCrop, setInternalCrop] = useState('All');
  const [searchText, setSearchText] = useState('');
  const [data, setData] = useState<MarketPricesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [showAll, setShowAll] = useState(!compact);
  const [patnaCropFilter, setPatnaCropFilter] = useState('All');
  const [cropSummaries, setCropSummaries] = useState<Record<string, CropPriceSummary>>({});
  const [summariesLoading, setSummariesLoading] = useState(false);

  const selectedState = controlledState ?? internalState;
  const selectedDistrict = controlledDistrict ?? internalDistrict;
  const selectedCrop = controlledCrop ?? internalCrop;

  useEffect(() => {
    setShowAll(!compact);
  }, [compact]);

  const availableDistricts = useMemo(() => {
    const base = INDIA_STATES_DATA[selectedState] || [];
    const live = data?.state === selectedState ? data.availableDistricts || [] : [];
    const merged = new Set<string>([...base, ...live]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [selectedState, data?.state, data?.availableDistricts]);

  const onLoadedRef = useRef(onLoaded);
  useEffect(() => {
    onLoadedRef.current = onLoaded;
  }, [onLoaded]);

  const reqSeqRef = useRef(0);

  const loadPrices = useCallback(
    async (opts?: { refresh?: boolean }) => {
      const reqId = ++reqSeqRef.current;
      if (opts?.refresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        params.set('state', selectedState);
        if (selectedDistrict && selectedDistrict !== 'All') {
          params.set('district', selectedDistrict);
        }
        if (selectedCrop && selectedCrop !== 'All') {
          params.set('crop', selectedCrop);
        }
        if (opts?.refresh) {
          params.set('refresh', 'true');
        }
        const res = await apiFetch<MarketPricesResponse>(
          `/api/v1/market/prices?${params.toString()}`
        );
        if (reqId !== reqSeqRef.current) return;
        setData(res);
        onLoadedRef.current?.(res);
      } catch (err: any) {
        if (reqId !== reqSeqRef.current) return;
        setError(err.message || 'Failed to load mandi prices.');
      } finally {
        if (reqId === reqSeqRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [selectedState, selectedDistrict, selectedCrop]
  );

  useEffect(() => {
    loadPrices();
  }, [loadPrices]);

  const handleStateChange = (nextState: string) => {
    setInternalState(nextState);
    setInternalDistrict('All');
    onStateChange?.(nextState);
    onDistrictChange?.('All');
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setInternalDistrict(nextDistrict);
    onDistrictChange?.(nextDistrict);
  };

  const handleCropChange = (nextCrop: string) => {
    setInternalCrop(nextCrop);
    onCropChange?.(nextCrop);
  };

  const cropOptions = useMemo(() => {
    const merged = new Set<string>([...(data?.availableCrops || []), ...BASE_CROPS]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [data?.availableCrops]);

  const filteredPrices = useMemo(() => {
    const rows = data?.prices || [];
    const q = searchText.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (p) =>
        p.crop_name.toLowerCase().includes(q) ||
        p.crop_name_hi.toLowerCase().includes(q) ||
        p.mandi_name.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        (p.variety || '').toLowerCase().includes(q)
    );
  }, [data?.prices, searchText]);

  const visibleRows = showAll ? filteredPrices : filteredPrices.slice(0, 10);

  const stats = useMemo(() => {
    if (filteredPrices.length === 0) return null;
    const uniqueMandis = new Set(filteredPrices.map((p) => `${p.mandi_name}|${p.district}`)).size;
    const minPrice = Math.min(...filteredPrices.map((p) => p.min_price));
    const maxPrice = Math.max(...filteredPrices.map((p) => p.max_price));
    const avgModal = Math.round(
      filteredPrices.reduce((acc, p) => acc + p.modal_price, 0) / filteredPrices.length
    );
    return { uniqueMandis, minPrice, maxPrice, avgModal };
  }, [filteredPrices]);

  const isLive = data?.sourceType === 'live_agmarknet';
  const isBihar = selectedState === 'Bihar';
  const showPatnaMandis =
    isBihar && (selectedDistrict === 'Patna' || selectedDistrict === 'All');

  const patnaCropOptions = useMemo(() => {
    const map = new Map<string, { en: string; hi: string }>();
    for (const m of PATNA_MANDIS) {
      for (const c of m.crops) {
        if (!map.has(c.en)) map.set(c.en, c);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.en.localeCompare(b.en));
  }, []);

  const patnaCropListParam = useMemo(
    () => patnaCropOptions.map((c) => c.en).join(','),
    [patnaCropOptions]
  );

  useEffect(() => {
    if (!showPatnaMandis || !patnaCropListParam) return;
    let active = true;
    setSummariesLoading(true);
    apiFetch<{ summaries: Record<string, CropPriceSummary> }>(
      `/api/v1/market/crop-summary?crops=${encodeURIComponent(patnaCropListParam)}`
    )
      .then((res) => {
        if (active) setCropSummaries(res.summaries || {});
      })
      .catch(() => {})
      .finally(() => {
        if (active) setSummariesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showPatnaMandis, patnaCropListParam]);

  const filteredPatnaMandis = useMemo(() => {
    if (patnaCropFilter === 'All') return PATNA_MANDIS;
    return PATNA_MANDIS.filter((m) =>
      m.crops.some((c) => c.en.toLowerCase() === patnaCropFilter.toLowerCase())
    );
  }, [patnaCropFilter]);

  const mapPoints = useMemo(() => {
    if (isBihar && selectedDistrict === 'Patna' && filteredPrices.length === 0) {
      return filteredPatnaMandis.map((m) => ({
        id: m.id,
        label: lang === 'hi' ? m.nameHi : m.nameEn,
        district: 'Patna',
        lat: m.lat,
        lng: m.lng,
        primaryMetric: lang === 'hi' ? m.areaHi : m.areaEn,
        secondaryMetric: lang === 'hi' ? m.typeHi : m.typeEn,
        mapUrl: m.mapUrl,
      }));
    }
    // Deduplicate by unique mandi so every mandi in Bihar gets a clean clickable pin & Google Maps link
    const grouped = new Map<
      string,
      {
        id: string | number;
        mandiName: string;
        district: string;
        lat: number;
        lng: number;
        cropsCount: number;
        topModal: number;
        unit: string;
        arrivalDate?: string;
      }
    >();
    for (const p of filteredPrices) {
      const key = `${p.mandi_name.toLowerCase()}|${p.district.toLowerCase()}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.cropsCount += 1;
        if (p.modal_price > existing.topModal) existing.topModal = p.modal_price;
      } else {
        grouped.set(key, {
          id: key,
          mandiName: p.mandi_name,
          district: p.district,
          lat: p.lat,
          lng: p.lng,
          cropsCount: 1,
          topModal: p.modal_price,
          unit: p.unit,
          arrivalDate: p.arrival_date,
        });
      }
    }
    return Array.from(grouped.values()).map((g) => ({
      id: g.id,
      label: g.mandiName,
      district: g.district,
      lat: g.lat,
      lng: g.lng,
      primaryMetric:
        lang === 'hi'
          ? `${g.cropsCount} फसलें · ₹${g.topModal.toLocaleString('en-IN')}/${g.unit}`
          : `${g.cropsCount} crop${g.cropsCount > 1 ? 's' : ''} · up to ₹${g.topModal.toLocaleString('en-IN')}/${g.unit}`,
      secondaryMetric: g.arrivalDate,
      mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${g.mandiName}, ${g.district}, Bihar, India`
      )}`,
    }));
  }, [isBihar, selectedDistrict, filteredPrices, filteredPatnaMandis, lang]);

  return (
    <div className="space-y-4">
      {/* Header & Filters */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#18221B] flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-[#14532D] shrink-0" />
            <span>
              {lang === 'hi'
                ? selectedState === 'All'
                  ? 'अखिल भारतीय मंडी भाव (सभी राज्य)'
                  : `${selectedState} मंडी भाव (सभी फसलें)`
                : selectedState === 'All'
                  ? 'All-India Mandi Prices (All States)'
                  : `${selectedState} Mandi Prices (All Crops)`}
            </span>
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                isLive ? 'text-[#15803D]' : 'text-[#92400E]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isLive ? 'bg-[#16A34A]' : 'bg-[#D97706]'
                }`}
              />
              {data?.sourceLabel ||
                (lang === 'hi' ? 'मंडी भाव लोड हो रहा है...' : 'Loading mandi prices...')}
            </span>
            {data?.fetchedAt && (
              <span className="text-[#5B685F] font-mono-num">
                {new Date(data.fetchedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadPrices({ refresh: true })}
          disabled={loading || refreshing}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DCE3D8] bg-white text-xs font-semibold text-[#18221B] hover:border-[#14532D] disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {lang === 'hi' ? 'ताज़ा करें' : 'Refresh'}
        </button>
      </div>

      {/* State / District / Crop / Search Filter Bar */}
      {!hideFilters && (
      <div className="bg-white border border-[#DCE3D8] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-[#4B594F] mb-1">
            {lang === 'hi' ? 'राज्य (State)' : 'State / UT'}
          </label>
          <select
            value={selectedState}
            onChange={(e) => handleStateChange(e.target.value)}
            className="w-full min-h-[40px] px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-semibold bg-white text-[#18221B] outline-none focus:border-[#14532D]"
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
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#4B594F] mb-1">
            {lang === 'hi' ? 'जिला (District)' : 'District'}
          </label>
          <select
            value={selectedDistrict}
            onChange={(e) => handleDistrictChange(e.target.value)}
            className="w-full min-h-[40px] px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-semibold bg-white text-[#18221B] outline-none focus:border-[#14532D]"
          >
            <option value="All">
              {lang === 'hi'
                ? `सभी जिले (${availableDistricts.length})`
                : `All Districts (${availableDistricts.length})`}
            </option>
            {availableDistricts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#4B594F] mb-1">
            {lang === 'hi' ? 'फसल (Crop)' : 'Crop / Commodity'}
          </label>
          <select
            value={selectedCrop}
            onChange={(e) => handleCropChange(e.target.value)}
            className="w-full min-h-[40px] px-3 py-2 border border-[#DCE3D8] rounded-xl text-xs font-semibold bg-white text-[#18221B] outline-none focus:border-[#14532D]"
          >
            <option value="All">{lang === 'hi' ? 'सभी फसलें (All Crops)' : 'All Crops'}</option>
            {cropOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#4B594F] mb-1">
            {lang === 'hi' ? 'मंडी या फसल खोजें' : 'Search Mandi / Crop'}
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5B685F] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={lang === 'hi' ? 'जैसे: टमाटर, पटना...' : 'e.g. Tomato, Patna...'}
              className="w-full min-h-[40px] pl-8 pr-3 py-2 border border-[#DCE3D8] rounded-xl text-xs bg-white text-[#18221B] outline-none focus:border-[#14532D]"
            />
          </div>
        </div>
      </div>
      )}

      {/* Honest Data Source Notice */}
      {data?.message && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
            isLive
              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
              : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
          }`}
        >
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{data.message}</span>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadPrices({ refresh: false })}
            className="shrink-0 px-2.5 py-1 rounded-lg bg-white border border-red-200 font-semibold text-red-800 hover:bg-red-100"
          >
            {lang === 'hi' ? 'पुनः प्रयास करें' : 'Retry'}
          </button>
        </div>
      )}

      {/* Main Grid: Table + Map/Summary */}
      <div className={`grid grid-cols-1 gap-6 ${hideMap ? '' : 'lg:grid-cols-12'}`}>
        <div className={hideMap ? '' : 'lg:col-span-7'}>
          <div className="bg-white border border-[#DCE3D8] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6ECE2] bg-[#FAFBF8] text-xs text-[#4B594F]">
                    <th className="py-3 px-4 font-semibold">
                      {lang === 'hi' ? 'फसल' : 'Crop'}
                    </th>
                    <th className="py-3 px-4 font-semibold">
                      {lang === 'hi' ? 'मंडी / जिला' : 'Mandi / District'}
                    </th>
                    <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">
                      {lang === 'hi' ? 'न्यूनतम–अधिकतम' : 'Min–Max'}
                    </th>
                    <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">
                      {lang === 'hi' ? 'मॉडल भाव' : 'Modal Price'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EB] text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-xs text-[#4B594F]">
                        {lang === 'hi' ? 'मंडी भाव लोड हो रहे हैं...' : 'Loading mandi prices...'}
                      </td>
                    </tr>
                  ) : visibleRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 px-6 text-center space-y-1.5">
                        <div className="text-sm font-semibold text-[#18221B]">
                          {lang === 'hi'
                            ? `${selectedState}${selectedDistrict !== 'All' ? ` (${selectedDistrict})` : ''} के लिए अभी कोई रिकॉर्ड उपलब्ध नहीं है।`
                            : `No mandi records found for ${selectedState}${selectedDistrict !== 'All' ? ` (${selectedDistrict})` : ''}.`}
                        </div>
                        <p className="text-xs text-[#4B594F]">
                          {!data?.liveConfigured
                            ? lang === 'hi'
                              ? 'भारत के सभी राज्यों और जिलों के लाइव मंडी भाव के लिए सर्वर Secrets में DATA_GOV_IN_API_KEY (Agmarknet / data.gov.in) जोड़ें।'
                              : 'Add DATA_GOV_IN_API_KEY (free Agmarknet API key from data.gov.in) in server secrets to fetch live prices for every mandi across India.'
                            : lang === 'hi'
                              ? '"सभी जिले" या "सभी फसलें" चुनकर दोबारा देखें।'
                              : 'Try selecting All Districts or All Crops.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    visibleRows.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAFBF8]">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#18221B]">
                            {lang === 'hi' ? p.crop_name_hi : p.crop_name}
                          </div>
                          {(p.variety || p.grade) && (
                            <div className="text-[11px] text-[#5B685F]">
                              {[p.variety, p.grade].filter(Boolean).join(' · ')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4B594F]">
                          <div className="font-medium text-[#18221B]">{p.mandi_name}</div>
                          <div>
                            {p.district}, {p.state}
                            {p.arrival_date ? ` · ${p.arrival_date}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-xs text-[#4B594F] whitespace-nowrap">
                          ₹{p.min_price.toLocaleString('en-IN')}–₹{p.max_price.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-bold text-[#14532D] whitespace-nowrap">
                          ₹{p.modal_price.toLocaleString('en-IN')}
                          <span className="text-[11px] font-normal text-[#4B594F]">/{p.unit}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {filteredPrices.length > 10 && compact && (
              <div className="px-4 py-3 border-t border-[#E6ECE2] bg-[#FAFBF8] flex items-center justify-between text-xs">
                <span className="text-[#4B594F]">
                  {lang === 'hi'
                    ? `${visibleRows.length} / ${filteredPrices.length} रिकॉर्ड दिख रहे हैं`
                    : `Showing ${visibleRows.length} of ${filteredPrices.length} mandi entries`}
                </span>
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="font-semibold text-[#14532D] hover:underline"
                >
                  {showAll
                    ? lang === 'hi'
                      ? 'कम दिखाएँ'
                      : 'Show Less'
                    : lang === 'hi'
                      ? 'सभी भाव देखें'
                      : 'View All Entries'}
                </button>
              </div>
            )}
          </div>
        </div>

        {!hideMap && (
          <div className="lg:col-span-5 space-y-4">
            {stats && (
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white border border-[#DCE3D8] rounded-xl p-3.5">
                  <div className="text-[11px] text-[#4B594F]">
                    {lang === 'hi' ? 'कुल मंडियां' : 'Mandis Listed'}
                  </div>
                  <div className="text-xl font-bold font-mono-num text-[#18221B] mt-0.5">
                    {stats.uniqueMandis}
                  </div>
                </div>
                <div className="bg-white border border-[#DCE3D8] rounded-xl p-3.5">
                  <div className="text-[11px] text-[#4B594F]">
                    {lang === 'hi' ? 'औसत मॉडल भाव' : 'Avg Modal Price'}
                  </div>
                  <div className="text-xl font-bold font-mono-num text-[#14532D] mt-0.5">
                    ₹{stats.avgModal.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="bg-white border border-[#DCE3D8] rounded-xl p-3.5">
                  <div className="text-[11px] text-[#4B594F]">
                    {lang === 'hi' ? 'सबसे कम (Min)' : 'Lowest Min'}
                  </div>
                  <div className="text-base font-bold font-mono-num text-[#18221B] mt-0.5">
                    ₹{stats.minPrice.toLocaleString('en-IN')}/q
                  </div>
                </div>
                <div className="bg-white border border-[#DCE3D8] rounded-xl p-3.5">
                  <div className="text-[11px] text-[#4B594F]">
                    {lang === 'hi' ? 'सबसे ज़्यादा (Max)' : 'Highest Max'}
                  </div>
                  <div className="text-base font-bold font-mono-num text-[#18221B] mt-0.5">
                    ₹{stats.maxPrice.toLocaleString('en-IN')}/q
                  </div>
                </div>
              </div>
            )}

            {isBihar ? (
              <BiharMap
                lang={lang}
                title={
                  selectedDistrict === 'Patna' && filteredPrices.length === 0
                    ? lang === 'hi'
                      ? 'पटना जिले की प्रमुख मंडियां (मानचित्र)'
                      : 'Major Mandis in Patna District'
                    : lang === 'hi'
                      ? 'नजदीकी बिहार मंडियां'
                      : 'Nearby Bihar Mandis'
                }
                points={mapPoints}
              />
            ) : (
              <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#18221B]">
                  <MapPin className="w-4 h-4 text-[#14532D]" />
                  <span>
                    {selectedState === 'All'
                      ? lang === 'hi'
                        ? 'लाइव राज्य-वार मंडी विवरण'
                        : 'Live State-wise Mandi Arrivals'
                      : `${selectedState}${selectedDistrict !== 'All' ? ` · ${selectedDistrict}` : ''}`}
                  </span>
                </div>

                {selectedState === 'All' && data?.stateCounts && data.stateCounts.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                    {data.stateCounts.map((sc) => (
                      <button
                        key={sc.state}
                        type="button"
                        onClick={() => handleStateChange(sc.state)}
                        className="text-left p-2.5 rounded-xl border border-[#DCE3D8] bg-[#FAFBF8] hover:border-[#14532D] hover:bg-[#F0FDF4] transition-colors"
                      >
                        <div className="text-xs font-semibold text-[#18221B] truncate">
                          {sc.displayState}
                        </div>
                        <div className="text-[11px] font-mono-num text-[#4B594F] mt-0.5">
                          {sc.count} · {sc.districts} {lang === 'hi' ? 'जिले' : 'dist'}
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#4B594F] leading-relaxed">
                    {lang === 'hi'
                      ? `${selectedState} में कुल ${availableDistricts.length} जिले चयन के लिए उपलब्ध हैं। किसी भी जिले और फसल का मिन–मैक्स व मॉडल भाव देखने के लिए ऊपर दिए फ़िल्टर बदलें।`
                      : `${availableDistricts.length} districts in ${selectedState} are available for selection. Use the State, District, and Crop filters above to inspect Min–Max and Modal prices.`}
                  </p>
                )}

                <div className="flex flex-wrap gap-3 pt-1">
                  {selectedState !== 'Bihar' && (
                    <button
                      type="button"
                      onClick={() => handleStateChange('Bihar')}
                      className="text-xs font-semibold text-[#14532D] hover:underline"
                    >
                      {lang === 'hi' ? '← बिहार मंडी भाव पर लौटें' : '← Back to Bihar'}
                    </button>
                  )}
                  {selectedState !== 'All' && (
                    <button
                      type="button"
                      onClick={() => handleStateChange('All')}
                      className="text-xs font-semibold text-[#14532D] hover:underline"
                    >
                      {lang === 'hi' ? 'सभी राज्यों के भाव देखें →' : 'View All States →'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Patna District Mandis Directory (shown for Bihar / Patna) */}
      {showPatnaMandis && (
        <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[#18221B] flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#14532D] shrink-0" />
                <span>
                  {lang === 'hi'
                    ? `पटना जिले की प्रमुख मंडियां (${filteredPatnaMandis.length}/${PATNA_MANDIS.length})`
                    : `Major Mandis in Patna District (${filteredPatnaMandis.length}/${PATNA_MANDIS.length})`}
                </span>
              </h3>
              <p className="text-xs text-[#4B594F] mt-0.5">
                {lang === 'hi'
                  ? 'फसल के अनुसार पटना की सभी प्रमुख मंडियां देखें और किसी भी मंडी के "मैप खोलें" बटन से Google Maps में लोकेशन खोलें।'
                  : 'Browse all major Patna district mandis crop-wise and click "Open Map" on any mandi for its exact Google Maps location.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {selectedDistrict !== 'Patna' && (
                <button
                  type="button"
                  onClick={() => handleDistrictChange('Patna')}
                  className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-[#DCE3D8] bg-[#FAFBF8] hover:border-[#14532D] text-[#14532D] shrink-0"
                >
                  {lang === 'hi' ? 'सिर्फ पटना चुनें' : 'Focus Patna'}
                </button>
              )}
            </div>
          </div>

          {/* Crop-wise Filter Bar for Patna Mandis */}
          <div className="flex items-center gap-2 flex-wrap bg-[#FAFBF8] border border-[#E6ECE2] rounded-xl p-3">
            <span className="text-[11px] font-bold text-[#18221B] mr-1">
              {lang === 'hi' ? 'फसल चुनें:' : 'Filter by Crop:'}
            </span>
            <button
              type="button"
              onClick={() => setPatnaCropFilter('All')}
              className={`text-xs px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                patnaCropFilter === 'All'
                  ? 'bg-[#14532D] text-white border-[#14532D]'
                  : 'bg-white text-[#18221B] border-[#DCE3D8] hover:border-[#14532D]'
              }`}
            >
              {lang === 'hi' ? 'सभी फसलें' : 'All Crops'}
            </button>
            {patnaCropOptions.map((c) => {
              const active = patnaCropFilter.toLowerCase() === c.en.toLowerCase();
              return (
                <button
                  key={c.en}
                  type="button"
                  onClick={() => setPatnaCropFilter(c.en)}
                  className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
                    active
                      ? 'bg-[#14532D] text-white border-[#14532D]'
                      : 'bg-white text-[#18221B] border-[#DCE3D8] hover:border-[#14532D]'
                  }`}
                >
                  {lang === 'hi' ? c.hi : c.en}
                </button>
              );
            })}
          </div>

          {/* Legend for live/reference crop price tags */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#4B594F]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
              {lang === 'hi' ? 'लाइव बिहार (Agmarknet)' : 'Live Bihar (Agmarknet)'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
              {lang === 'hi' ? 'लाइव भारत औसत (Agmarknet)' : 'Live India Avg (Agmarknet)'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#D97706]" />
              {lang === 'hi' ? 'संदर्भ भाव (Reference)' : 'Reference Snapshot'}
            </span>
            {summariesLoading && (
              <span className="text-[#5B685F] italic">
                {lang === 'hi' ? 'भाव लोड हो रहे हैं...' : 'Loading crop rates...'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredPatnaMandis.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-xl border border-[#E6ECE2] bg-[#FAFBF8] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#18221B]">
                      {lang === 'hi' ? m.nameHi : m.nameEn}
                    </div>
                    <div className="text-[11px] font-semibold text-[#14532D] mt-0.5">
                      {lang === 'hi' ? m.typeHi : m.typeEn}
                    </div>
                  </div>
                  <div className="text-xs text-[#4B594F] flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#14532D] shrink-0 mt-0.5" />
                    <span>{lang === 'hi' ? m.addressHi : m.addressEn}</span>
                  </div>
                </div>

                {/* Crop-wise Min-Max & Modal Price Table */}
                <div className="bg-white border border-[#E6ECE2] rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-[#F2F5F0] border-b border-[#E6ECE2] text-[#4B594F]">
                        <th className="py-1.5 px-2.5 font-semibold">
                          {lang === 'hi' ? 'फसल' : 'Crop'}
                        </th>
                        <th className="py-1.5 px-2 font-semibold text-right whitespace-nowrap">
                          {lang === 'hi' ? 'न्यूनतम–अधिकतम' : 'Min–Max'}
                        </th>
                        <th className="py-1.5 px-2.5 font-semibold text-right whitespace-nowrap">
                          {lang === 'hi' ? 'मॉडल' : 'Modal'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2EB]">
                      {m.crops.map((c) => {
                        const isMatch = patnaCropFilter.toLowerCase() === c.en.toLowerCase();
                        const price = cropSummaries[c.en];
                        const dotClass =
                          price?.sourceType === 'live_bihar'
                            ? 'bg-[#16A34A]'
                            : price?.sourceType === 'live_india'
                              ? 'bg-[#2563EB]'
                              : 'bg-[#D97706]';
                        return (
                          <tr
                            key={c.en}
                            onClick={() => setPatnaCropFilter(isMatch ? 'All' : c.en)}
                            className={`cursor-pointer transition-colors ${
                              isMatch ? 'bg-[#F0FDF4]' : 'hover:bg-[#FAFBF8]'
                            }`}
                          >
                            <td className="py-1.5 px-2.5 font-medium text-[#18221B]">
                              <span className="inline-flex items-center gap-1.5">
                                {price && (
                                  <span
                                    title={
                                      price.sourceType === 'live_bihar'
                                        ? 'Live Bihar (Agmarknet)'
                                        : price.sourceType === 'live_india'
                                          ? 'Live India Avg (Agmarknet)'
                                          : 'Reference Snapshot'
                                    }
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`}
                                  />
                                )}
                                <span className={isMatch ? 'font-bold text-[#14532D]' : ''}>
                                  {lang === 'hi' ? c.hi : c.en}
                                </span>
                              </span>
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono-num text-[#4B594F] whitespace-nowrap">
                              {price
                                ? `₹${price.min_price.toLocaleString('en-IN')}–₹${price.max_price.toLocaleString('en-IN')}`
                                : '—'}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono-num font-bold text-[#14532D] whitespace-nowrap">
                              {price
                                ? `₹${price.modal_price.toLocaleString('en-IN')}/q`
                                : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <a
                  href={m.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#0F3F22] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {lang === 'hi' ? 'Google Maps में लोकेशन खोलें' : 'Open Location in Google Maps'}
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
