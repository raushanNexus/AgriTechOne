import { useEffect, useState } from 'react';
import {
  Stethoscope,
  MessageSquare,
  CloudSun,
  TrendingUp,
  Users,
  Truck,
  Warehouse,
  Wrench,
  Landmark,
  Shield,
  FileText,
  Plus,
  CheckCircle2,
  Droplets,
  Wind,
  AlertTriangle,
  MapPin,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { t } from '../lib/i18n';
import type { DashboardSection } from '../pages/DashboardShell';
import type { Lang, MarketPrice, User, WeatherData } from '../types';

export function FarmerOverview({
  user,
  lang,
  onNavigate,
  onOpenAiChat,
}: {
  user: User;
  lang: Lang;
  onNavigate: (s: DashboardSection) => void;
  onOpenAiChat: () => void;
}) {
  const [data, setData] = useState<{
    stats: {
      listingsCount: number;
      enquiriesCount: number;
      offersCount: number;
      ordersCount: number;
      totalExpenses: number;
      totalIncome: number;
      unreadNotifs: number;
    };
    activities: Array<{ id: number; crop_name: string; title: string; due_date: string; completed: number }>;
    latestDiagnosis: { crop_name: string; severity: string; ai_report: { detectedProblem: string } } | null;
    weather: WeatherData;
  } | null>(null);
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch('/api/v1/farmer/overview'),
      apiFetch<{ prices: MarketPrice[] }>('/api/v1/market/prices'),
    ])
      .then(([ov, mp]) => {
        setData(ov);
        setPrices(mp.prices.slice(0, 5));
      })
      .finally(() => setLoading(false));
  }, []);

  const profileFields = [user.name, user.phone, user.village, user.district, user.farm_size, user.crop_interests];
  const completionPct = Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100);

  const quickServices: Array<{ label: string; icon: any; action: () => void }> = [
    { label: t(lang, 'cropDoctor'), icon: Stethoscope, action: () => onNavigate('crop-doctor') },
    { label: t(lang, 'askAi'), icon: MessageSquare, action: onOpenAiChat },
    { label: t(lang, 'weather'), icon: CloudSun, action: () => onNavigate('weather-market') },
    { label: t(lang, 'mandiPrices'), icon: TrendingUp, action: () => onNavigate('weather-market') },
    { label: t(lang, 'findBuyers'), icon: Users, action: () => onNavigate('marketplace') },
    { label: t(lang, 'transport'), icon: Truck, action: () => onNavigate('services') },
    { label: t(lang, 'storage'), icon: Warehouse, action: () => onNavigate('services') },
    { label: t(lang, 'equipment'), icon: Wrench, action: () => onNavigate('services') },
    { label: lang === 'hi' ? 'कृषि लोन' : 'Loans', icon: Landmark, action: () => onNavigate('schemes') },
    { label: lang === 'hi' ? 'फसल बीमा' : 'Insurance', icon: Shield, action: () => onNavigate('schemes') },
    { label: t(lang, 'applyScheme'), icon: FileText, action: () => onNavigate('schemes') },
  ];

  const toggleActivity = async (id: number) => {
    await apiFetch(`/api/v1/farmer/activities/${id}/toggle`, { method: 'PATCH' });
    setData((prev) =>
      prev
        ? {
            ...prev,
            activities: prev.activities.map((a) => (a.id === id ? { ...a, completed: a.completed === 1 ? 0 : 1 } : a)),
          }
        : prev
    );
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl bg-[#EDF2EA] animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-[#EDF2EA] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const weather = data?.weather;

  return (
    <div className="space-y-6">
      {/* Greeting & Profile Completion Header */}
      <section className="bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#16A34A]">
            {t(lang, 'greeting')} · {user.district}, {user.state}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18221B] mt-0.5">
            {user.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#4B594F]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#14532D]" />
              {user.village || user.district}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {lang === 'hi' ? 'प्रोफ़ाइल पूर्णता:' : 'Profile Completion:'}{' '}
              <strong className="font-mono-num text-[#14532D]">{completionPct}%</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {user.verified_status === 'verified'
                ? lang === 'hi' ? 'सत्यापित किसान' : 'Verified Account'
                : lang === 'hi' ? 'सत्यापन लंबित/अपूर्ण' : `Verification: ${user.verified_status}`}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="px-4 py-2.5 rounded-xl bg-[#14532D] text-white text-xs sm:text-sm font-semibold hover:bg-[#0F3F22] inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            {t(lang, 'addCrop')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('crop-doctor')}
            className="px-4 py-2.5 rounded-xl bg-[#FEF9C3] border border-[#FDE047] text-[#713F12] text-xs sm:text-sm font-semibold hover:bg-[#FEF08A] inline-flex items-center gap-1.5"
          >
            <Stethoscope className="w-4 h-4" />
            {t(lang, 'scanDisease')}
          </button>
        </div>
      </section>

      {/* 6 Overview KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">{t(lang, 'activeCrops')}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#18221B]">{data?.stats.listingsCount ?? 0}</div>
        </div>
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">{t(lang, 'buyerEnquiries')}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#14532D]">{data?.stats.enquiriesCount ?? 0}</div>
        </div>
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">{t(lang, 'orders')}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#18221B]">{data?.stats.ordersCount ?? 0}</div>
        </div>
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">{t(lang, 'farmExpenses')}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#18221B]">
            ₹{(data?.stats.totalExpenses ?? 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">{t(lang, 'salesRecorded')}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono-num text-[#16A34A]">
            ₹{(data?.stats.totalIncome ?? 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
          <div className="text-xs text-[#4B594F]">{t(lang, 'cropHealth')}</div>
          <div className="mt-1.5 text-sm font-bold text-[#18221B] truncate">
            {data?.latestDiagnosis ? data.latestDiagnosis.severity : 'No scan yet'}
          </div>
          <div className="text-[11px] text-[#4B594F] truncate">
            {data?.latestDiagnosis?.crop_name || (lang === 'hi' ? 'स्कैन करें' : 'Run scan')}
          </div>
        </div>
      </section>

      {/* Quick Services Grid */}
      <section>
        <h2 className="font-display text-lg font-bold text-[#18221B] mb-3">{t(lang, 'quickServices')}</h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {quickServices.map((svc) => {
            const Icon = svc.icon;
            return (
              <button
                key={svc.label}
                type="button"
                onClick={svc.action}
                className="min-h-[82px] bg-white border border-[#DCE3D8] hover:border-[#14532D] hover:bg-[#F2F5F0]/60 rounded-xl p-3 flex flex-col items-center justify-center gap-2 text-center transition-colors"
              >
                <Icon className="w-5 h-5 text-[#14532D]" />
                <span className="text-xs font-semibold text-[#18221B] leading-tight">{svc.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Lower Dashboard: Live Weather + Alerts | Nearby Mandi Prices + Calendar */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Weather & Alerts */}
        <div className="lg:col-span-5 bg-white border border-[#DCE3D8] rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-display text-lg font-bold text-[#18221B]">
                {lang === 'hi' ? `आज का मौसम — ${weather?.districtHi || user.district}` : `Today's Weather — ${user.district}`}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('weather-market')}
                className="text-xs font-semibold text-[#14532D] hover:underline"
              >
                {lang === 'hi' ? '7-दिन देखें' : '7-Day Forecast'}
              </button>
            </div>

            {weather?.available && weather.current ? (
              <>
                <div className="flex items-baseline justify-between py-2 border-b border-[#E6ECE2]">
                  <div>
                    <div className="text-3xl font-bold font-mono-num text-[#18221B]">
                      {Math.round(weather.current.temperature)}°C
                    </div>
                    <div className="text-xs text-[#4B594F]">
                      {lang === 'hi' ? weather.current.conditionHi : weather.current.conditionEn} · Feels{' '}
                      {Math.round(weather.current.feelsLike)}°C
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-right text-xs">
                    <div>
                      <div className="text-[#4B594F] flex items-center justify-end gap-1">
                        <Droplets className="w-3.5 h-3.5" /> Rain
                      </div>
                      <div className="font-mono-num font-semibold">{weather.current.rainProbability}%</div>
                    </div>
                    <div>
                      <div className="text-[#4B594F]">Humidity</div>
                      <div className="font-mono-num font-semibold">{weather.current.humidity}%</div>
                    </div>
                    <div>
                      <div className="text-[#4B594F] flex items-center justify-end gap-1">
                        <Wind className="w-3.5 h-3.5" /> Wind
                      </div>
                      <div className="font-mono-num font-semibold">{Math.round(weather.current.windSpeed)} km/h</div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {(weather.alerts || []).slice(0, 2).map((al) => (
                    <div
                      key={al.id}
                      className={`p-3 rounded-xl border text-xs ${
                        al.severity === 'high'
                          ? 'bg-red-50 border-red-200 text-red-900'
                          : al.severity === 'moderate'
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-[#F2F5F0] border-[#DCE3D8] text-[#18221B]'
                      }`}
                    >
                      <div className="font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'hi' ? al.titleHi : al.titleEn}</span>
                      </div>
                      <p className="mt-1 opacity-90">{lang === 'hi' ? al.adviceHi : al.adviceEn}</p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="p-4 rounded-xl bg-[#F2F5F0] text-xs text-[#4B594F]">
                {weather?.message || 'Live weather data unavailable.'}
              </div>
            )}
          </div>
          <div className="mt-3 pt-2 border-t border-[#E6ECE2] text-[11px] text-[#4B594F]">
            {weather?.source || 'Open-Meteo'}
          </div>
        </div>

        {/* Nearby Mandi Prices & Farming Calendar */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#18221B]">
                  {lang === 'hi' ? 'आज के नजदीकी मंडी भाव' : "Today's Nearby Mandi Prices"}
                </h2>
                <p className="text-[11px] text-[#4B594F]">{t(lang, 'demoDataNote')}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('weather-market')}
                className="text-xs font-semibold text-[#14532D] hover:underline"
              >
                {lang === 'hi' ? 'तुलना करें →' : 'Compare All →'}
              </button>
            </div>
            <div className="divide-y divide-[#EEF2EB]">
              {prices.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <div className="font-semibold text-[#18221B]">{lang === 'hi' ? p.crop_name_hi : p.crop_name}</div>
                    <div className="text-xs text-[#4B594F]">
                      {p.mandi_name} · {p.distance_km} km
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-num font-bold text-[#14532D]">₹{p.modal_price}/{p.unit}</div>
                    <div className="text-[11px] font-mono-num text-[#4B594F]">
                      ₹{p.min_price}–₹{p.max_price}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#DCE3D8] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-[#18221B]">
                {lang === 'hi' ? 'खेती कैलेंडर व कार्य' : 'Farming Calendar Tasks'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('ledger')}
                className="text-xs font-semibold text-[#14532D] hover:underline"
              >
                {lang === 'hi' ? 'पूरा कैलेंडर →' : 'Manage All →'}
              </button>
            </div>
            <div className="space-y-2">
              {(data?.activities || []).map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => toggleActivity(act.id)}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border border-[#E6ECE2] hover:bg-[#FAFBF8] text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${act.completed ? 'text-[#16A34A]' : 'text-[#CBD5E1]'}`}
                    />
                    <span className={`text-xs sm:text-sm truncate ${act.completed ? 'line-through text-[#4B594F]' : 'text-[#18221B] font-medium'}`}>
                      {act.title}
                    </span>
                  </div>
                  <span className="text-xs font-mono-num text-[#4B594F] shrink-0">{act.due_date}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
