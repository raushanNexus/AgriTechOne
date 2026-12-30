import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CloudSun,
  ShieldCheck,
  Sprout,
  Truck,
  Warehouse,
  Wrench,
  TrendingUp,
  ExternalLink,
  ChevronDown,
  MapPin,
  ArrowLeft,
} from 'lucide-react';
import { KisanLogo } from '../components/Logo';
import { MandiPricesBoard } from '../components/MandiPricesBoard';
import { SafeImage } from '../components/SafeImage';
import { apiFetch } from '../lib/api';
import { t } from '../lib/i18n';
import type { AgriculturalScheme, CropListing, Lang, MarketPrice, User, WeatherData } from '../types';

type PublicPage = 'home' | 'marketplace' | 'mandi' | 'services' | 'schemes' | 'how-it-works';

const VALID_PUBLIC_PAGES: PublicPage[] = [
  'home',
  'marketplace',
  'mandi',
  'services',
  'schemes',
  'how-it-works',
];

function getInitialPublicPage(): PublicPage {
  if (typeof window === 'undefined') return 'home';
  const hash = window.location.hash.replace(/^#/, '') as PublicPage;
  return VALID_PUBLIC_PAGES.includes(hash) ? hash : 'home';
}

export function PublicHome({
  lang,
  setLang,
  user,
  onOpenAuth,
  onEnterDashboard,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
  user: User | null;
  onOpenAuth: () => void;
  onEnterDashboard: (initialSection?: string) => void;
}) {
  const [activePage, setActivePage] = useState<PublicPage>(getInitialPublicPage);
  const [listings, setListings] = useState<CropListing[]>([]);
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [schemes, setSchemes] = useState<AgriculturalScheme[]>([]);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);
  const fullHeroTitle = t(lang, 'heroTitle');
  const heroSubTypeText = 'AI-Powered Smart AgriTech Platform and Multi-Vendor Digital Marketplace.';
  const [typedSubText, setTypedSubText] = useState(heroSubTypeText);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setTypedSubText(heroSubTypeText);
      return;
    }

    let index = 0;
    let deleting = false;
    let timerId: number | undefined;

    const tick = () => {
      if (!deleting) {
        index += 1;
        setTypedSubText(heroSubTypeText.slice(0, index));
        if (index >= heroSubTypeText.length) {
          deleting = true;
          timerId = window.setTimeout(tick, 2600);
          return;
        }
        timerId = window.setTimeout(tick, 45);
      } else {
        index -= 1;
        setTypedSubText(heroSubTypeText.slice(0, index));
        if (index <= 0) {
          deleting = false;
          timerId = window.setTimeout(tick, 400);
          return;
        }
        timerId = window.setTimeout(tick, 22);
      }
    };

    setTypedSubText('');
    timerId = window.setTimeout(tick, 250);
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [heroSubTypeText]);

  useEffect(() => {
    apiFetch<{ listings: CropListing[] }>('/api/v1/marketplace/listings')
      .then((d) => setListings(d.listings))
      .catch(() => {});
    apiFetch<{ prices: MarketPrice[] }>('/api/v1/market/prices')
      .then((d) => setPrices(d.prices))
      .catch(() => {});
    apiFetch<{ schemes: AgriculturalScheme[] }>('/api/v1/schemes')
      .then((d) => setSchemes(d.schemes))
      .catch(() => {});
    apiFetch<WeatherData>('/api/v1/weather?district=Nalanda')
      .then((d) => setWeather(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(getInitialPublicPage());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigatePage = (page: PublicPage) => {
    setActivePage(page);
    if (typeof window !== 'undefined') {
      const nextHash = page === 'home' ? '#top' : `#${page}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };


  const faqs = lang === 'hi'
    ? [
        {
          q: 'AgriTechOne पर किसान कैसे जुड़ सकते हैं?',
          a: 'ऊपर दिए गए "लॉगिन / जुड़ें" बटन पर क्लिक करें, अपना 10 अंकों का मोबाइल नंबर दर्ज करें और OTP सत्यापित करें। आप तुरंत डेमो किसान खाते से भी मंच देख सकते हैं।',
        },
        {
          q: 'क्या AI फसल डॉक्टर की रिपोर्ट पक्की जांच होती है?',
          a: 'नहीं, AI फसल डॉक्टर केवल प्रारंभिक अनुमान और सुरक्षित रोकथाम सुझाव देता है। गंभीर बीमारी में हमेशा नजदीकी कृषि विज्ञान केंद्र (KVK) विशेषज्ञ की सलाह लें।',
        },
        {
          q: 'फसल बिक्री में भुगतान कैसे होता है?',
          a: 'किसान और खरीदार सीधे आपसी सहमति से नकद, UPI या बैंक ट्रांसफर से भुगतान तय करते हैं। AgriTechOne कीमत और पूछताछ को पारदर्शी बनाता है।',
        },
        {
          q: 'क्या AgriTechOne लोन या बीमा पास करता है?',
          a: 'नहीं। AgriTechOne केवल पात्रता मार्गदर्शन, दस्तावेज़ सूची और आधिकारिक आवेदन लिंक प्रदान करता है। अंतिम स्वीकृति बैंक या सरकारी विभाग करता है।',
        },
      ]
    : [
        {
          q: 'How can farmers register on AgriTechOne?',
          a: 'Click Sign In, enter your 10-digit mobile number, and verify via OTP. You can also explore immediately using Quick Access.',
        },
        {
          q: 'Is AI Crop Doctor a guaranteed clinical diagnosis?',
          a: 'No. AI Crop Doctor provides an advisory estimate and non-chemical prevention guidance first. Always consult your nearest Krishi Vigyan Kendra (KVK) for severe crop issues.',
        },
        {
          q: 'How are crop marketplace payments handled?',
          a: 'Farmers and buyers settle payments directly at delivery or weighbridge. AgriTechOne makes listings, enquiries, and offers transparent without falsely claiming verified escrow.',
        },
        {
          q: 'Does AgriTechOne approve KCC loans or insurance claims?',
          a: 'No. AgriTechOne provides eligibility checklists and official application links. Final decisions rest strictly with banks, insurers, or government departments.',
        },
      ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF8] text-[#18221B]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#DCE3D8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              navigatePage('home');
            }}
            className="shrink-0"
          >
            <KisanLogo />
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4B594F]">
            {([
              { id: 'marketplace', label: t(lang, 'marketplace') },
              { id: 'mandi', label: t(lang, 'mandiPrices') },
              { id: 'services', label: t(lang, 'services') },
              { id: 'schemes', label: t(lang, 'schemes') },
              { id: 'how-it-works', label: t(lang, 'howItWorks') },
            ] as Array<{ id: PublicPage; label: string }>).map((item) => {
              const isActive = activePage === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigatePage(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`whitespace-nowrap shrink-0 underline-offset-4 transition-colors ${
                    isActive
                      ? 'text-[#14532D] font-semibold underline decoration-2'
                      : 'hover:text-[#14532D] hover:underline'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => onEnterDashboard('overview')}
                className="px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0F3F22] whitespace-nowrap shrink-0"
              >
                {t(lang, 'getStarted')}
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0F3F22] whitespace-nowrap shrink-0"
              >
                {t(lang, 'signIn')}
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero / Page Toolbar */}
        <div
          className={`max-w-7xl mx-auto px-4 sm:px-6 pt-5 flex flex-wrap items-center gap-3 ${
            activePage === 'home' ? 'justify-end' : 'justify-between'
          }`}
        >
          {activePage !== 'home' && (
            <button
              type="button"
              onClick={() => navigatePage('home')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE3D8] bg-white text-xs font-semibold text-[#18221B] hover:border-[#14532D] hover:text-[#14532D] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'होम पर वापस जाएं' : 'Back to Home'}
            </button>
          )}

          <div className="inline-flex items-center p-1 bg-[#EDF2EA] rounded-lg border border-[#DCE3D8]">
            <button
              type="button"
              onClick={() => setLang('hi')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                lang === 'hi' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F]'
              }`}
            >
              हिन्दी
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                lang === 'en' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F]'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Hero 2-Column Split (Home Page only) */}
        {activePage === 'home' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#16A34A] mb-2">
                {t(lang, 'tagline')}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] [text-wrap:balance]">
                <span className="rgb-typewriter-text">{fullHeroTitle}</span>
              </h1>
              <p
                aria-label={heroSubTypeText}
                className="mt-3 font-display text-base sm:text-xl font-semibold tracking-tight leading-snug max-w-2xl grid"
              >
                <span aria-hidden="true" className="col-start-1 row-start-1 invisible select-none">
                  {heroSubTypeText}
                </span>
                <span aria-hidden="true" className="col-start-1 row-start-1">
                  <span className="rgb-typewriter-text">{typedSubText}</span>
                  <span className="typewriter-cursor" />
                </span>
              </p>
              <p className="mt-4 text-base sm:text-lg text-[#4B594F] max-w-2xl leading-relaxed">
                {t(lang, 'heroSub')}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => (user ? onEnterDashboard('overview') : onOpenAuth())}
                  className="px-6 py-3 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0F3F22] inline-flex items-center gap-2 whitespace-nowrap"
                >
                  {user ? t(lang, 'getStarted') : lang === 'hi' ? 'किसान डैशबोर्ड शुरू करें' : 'Launch Farmer Hub'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#marketplace"
                  onClick={(e) => {
                    e.preventDefault();
                    navigatePage('marketplace');
                  }}
                  className="px-5 py-3 rounded-xl bg-white border border-[#DCE3D8] text-[#18221B] text-sm font-semibold hover:border-[#14532D] whitespace-nowrap"
                >
                  {lang === 'hi' ? 'फसल बाज़ार देखें' : 'Browse Crop Market'}
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#DCE3D8] bg-[#EDF2EA]">
                <SafeImage
                  src="/images/hero_bihar_farm.jpg"
                  fallbackSrc="/images/hero_bihar_farm.jpg"
                  alt="Bihar vegetable farm with tomato and cauliflower rows"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end p-5 text-white">
                  <div className="text-xs font-medium text-amber-300">
                    {lang === 'hi' ? 'इंडिया कृषि कॉरिडोर' : 'India Agri Corridor'}
                  </div>
                  <div className="text-sm font-semibold mt-0.5">
                    {lang === 'hi'
                      ? 'ताज़ा टमाटर, फूलगोभी, आलू और मटर की सीधी खेत से बिक्री'
                      : 'Direct farm-to-buyer trade for Tomato, Cauliflower, Potato & Peas'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Live Regional Strip Below Hero Split */}
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
              <div className="text-xs text-[#4B594F] flex items-center gap-1.5">
                <CloudSun className="w-4 h-4 text-[#D97706]" />
                <span>{lang === 'hi' ? 'नालंदा लाइव मौसम' : 'Nalanda Live Weather'}</span>
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono-num text-[#18221B]">
                {weather?.available && weather.current ? `${Math.round(weather.current.temperature)}°C` : '—'}
              </div>
              <div className="text-xs text-[#4B594F] mt-0.5">
                {weather?.available && weather.current
                  ? `${lang === 'hi' ? weather.current.conditionHi : weather.current.conditionEn} · ${weather.current.rainProbability}% rain`
                  : lang === 'hi' ? 'डेटा लोड हो रहा है' : 'Open-Meteo Live Feed'}
              </div>
            </div>

            <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
              <div className="text-xs text-[#4B594F] flex items-center gap-1.5">
                <Sprout className="w-4 h-4 text-[#16A34A]" />
                <span>{lang === 'hi' ? 'सक्रिय फसल लिस्टिंग' : 'Active Crop Listings'}</span>
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono-num text-[#18221B]">{listings.length}</div>
              <div className="text-xs text-[#4B594F] mt-0.5">
                {lang === 'hi' ? 'सत्यापित बिहार किसान' : 'Verified Bihar farmers'}
              </div>
            </div>

            <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
              <div className="text-xs text-[#4B594F] flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-[#14532D]" />
                <span>{lang === 'hi' ? 'मंडी भाव कवरेज' : 'Mandi Price Coverage'}</span>
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono-num text-[#18221B]">{prices.length}</div>
              <div className="text-xs text-[#4B594F] mt-0.5">
                {lang === 'hi' ? 'पटना, नालंदा, वैशाली व अन्य' : 'Patna, Nalanda, Vaishali & more'}
              </div>
            </div>

            <div className="bg-white border border-[#DCE3D8] rounded-xl p-4">
              <div className="text-xs text-[#4B594F] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#14532D]" />
                <span>{lang === 'hi' ? 'सरकारी योजनाएं' : 'Verified Schemes'}</span>
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono-num text-[#18221B]">{schemes.length}</div>
              <div className="text-xs text-[#4B594F] mt-0.5">
                {lang === 'hi' ? 'केंद्र और बिहार राज्य योजनाएं' : 'Central & Bihar State'}
              </div>
            </div>
          </div>
        </section>
        )}

        {/* Marketplace Section / Dedicated Page */}
        {(activePage === 'home' || activePage === 'marketplace') && (
        <section
          id="marketplace"
          className={`${activePage === 'marketplace' ? 'py-8' : 'border-t border-[#E6ECE2] bg-white py-12'}`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#18221B]">
                  {lang === 'hi' ? 'ताज़ा फसल बाज़ार' : 'Direct Farmer Marketplace'}
                </h2>
                <p className="text-sm text-[#4B594F] mt-1">
                  {lang === 'hi'
                    ? 'किसानों से सीधे फसल खरीदें या प्रस्ताव भेजें · सीधा किसान-खरीदार भुगतान'
                    : 'Connect directly with verified Bihar growers · Transparent pricing'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => (user ? onEnterDashboard('marketplace') : onOpenAuth())}
                className="text-sm font-semibold text-[#14532D] hover:underline inline-flex items-center gap-1"
              >
                {lang === 'hi' ? 'सभी फसलें व प्रस्ताव देखें' : 'Open Full Marketplace'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {(activePage === 'marketplace' ? listings : listings.slice(0, 4)).map((item) => (
                <div key={item.id} className="bg-[#FAFBF8] border border-[#DCE3D8] rounded-xl overflow-hidden flex flex-col">
                  <div className="aspect-[4/3] bg-[#EDF2EA] overflow-hidden">
                    <SafeImage
                      src={item.image_url}
                      fallbackSrc="/images/hero_bihar_farm.jpg"
                      alt={item.crop_name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-xs text-[#4B594F] mb-1">
                        {item.district} · {item.quality_grade} · {item.farmer_verified === 'verified' ? 'Verified Farmer' : 'Farmer'}
                      </div>
                      <h3 className="font-display text-base font-bold text-[#18221B]">
                        {lang === 'hi' ? item.crop_name_hi : item.crop_name}
                      </h3>
                      <div className="mt-2 flex items-baseline justify-between">
                        <span className="text-lg font-bold font-mono-num text-[#14532D]">
                          ₹{item.expected_price.toLocaleString('en-IN')}/{item.unit}
                        </span>
                        <span className="text-xs font-mono-num text-[#4B594F]">
                          {item.quantity} {item.unit}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-[#4B594F]">
                        {item.farmer_name} · Harvest {item.harvest_date}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => (user ? onEnterDashboard('marketplace') : onOpenAuth())}
                      className="mt-4 w-full py-2 px-3 rounded-lg bg-white border border-[#DCE3D8] hover:border-[#14532D] text-xs font-semibold text-[#14532D]"
                    >
                      {lang === 'hi' ? 'प्रस्ताव भेजें / संपर्क करें' : 'Send Enquiry / Offer'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        )}

        {/* Pan-India Mandi Prices & Map (Default Bihar) */}
        {(activePage === 'home' || activePage === 'mandi') && (
        <section
          id="mandi"
          className={`${activePage === 'mandi' ? 'py-8' : 'py-12 border-t border-[#E6ECE2]'}`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <MandiPricesBoard
              lang={lang}
              defaultState="Bihar"
              compact={activePage === 'home'}
            />
          </div>
        </section>
        )}

        {/* Core Services & How It Works */}
        {(activePage === 'home' || activePage === 'services') && (
        <section
          id="services"
          className={`${activePage === 'services' ? 'py-8' : 'py-12 border-t border-[#E6ECE2] bg-white'}`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#18221B] mb-2">
              {lang === 'hi' ? 'खेती से व्यापार तक की संपूर्ण सेवाएं' : 'End-to-End Agricultural Services'}
            </h2>
            <p className="text-sm text-[#4B594F] mb-8">
              {lang === 'hi'
                ? 'परिवहन, कोल्ड स्टोरेज और ट्रैक्टर-ड्रोन किराया — पारदर्शी दरों पर बुकिंग'
                : 'Book verified rural transport, cold storage capacity, and farm machinery on demand.'}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="border border-[#DCE3D8] rounded-xl p-5 bg-[#FAFBF8] flex flex-col justify-between">
                <div>
                  <Truck className="w-6 h-6 text-[#14532D] mb-3" />
                  <h3 className="font-display text-lg font-bold">
                    {lang === 'hi' ? '01. कृषि परिवहन बुकिंग' : '01. Crop Transport'}
                  </h3>
                  <p className="text-sm text-[#4B594F] mt-2 leading-relaxed">
                    {lang === 'hi'
                      ? 'ट्रैक्टर ट्रॉली, पिकअप, मिनी ट्रक और रेफ्रिजरेटेड वाहन। खेत से मंडी तक किराया अनुमान और लाइव स्टेटस।'
                      : 'Tractor trolleys, pickup trucks, and reefer vans across Nalanda, Patna, Vaishali, and Bihar corridors.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => (user ? onEnterDashboard('services') : onOpenAuth())}
                  className="mt-5 text-left text-xs font-semibold text-[#14532D] hover:underline"
                >
                  {lang === 'hi' ? 'वाहन खोजें →' : 'Search Vehicles →'}
                </button>
              </div>

              <div className="border border-[#DCE3D8] rounded-xl p-5 bg-[#FAFBF8] flex flex-col justify-between">
                <div>
                  <Warehouse className="w-6 h-6 text-[#14532D] mb-3" />
                  <h3 className="font-display text-lg font-bold">
                    {lang === 'hi' ? '02. कोल्ड स्टोरेज व गोदाम' : '02. Storage & Cold Hubs'}
                  </h3>
                  <p className="text-sm text-[#4B594F] mt-2 leading-relaxed">
                    {lang === 'hi'
                      ? 'आलू, टमाटर, मटर और अनाज के लिए नजदीकी कोल्ड स्टोरेज में उपलब्ध जगह और मासिक शुल्क देखें।'
                      : 'Check available MT capacity, compatible crops, and monthly quintal rates before booking space.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => (user ? onEnterDashboard('services') : onOpenAuth())}
                  className="mt-5 text-left text-xs font-semibold text-[#14532D] hover:underline"
                >
                  {lang === 'hi' ? 'स्टोरेज देखें →' : 'Find Cold Storage →'}
                </button>
              </div>

              <div className="border border-[#DCE3D8] rounded-xl p-5 bg-[#FAFBF8] flex flex-col justify-between">
                <div>
                  <Wrench className="w-6 h-6 text-[#14532D] mb-3" />
                  <h3 className="font-display text-lg font-bold">
                    {lang === 'hi' ? '03. ट्रैक्टर व ड्रोन किराया' : '03. Equipment Rental'}
                  </h3>
                  <p className="text-sm text-[#4B594F] mt-2 leading-relaxed">
                    {lang === 'hi'
                      ? 'रोटावेटर, जीरो-टिल सीड ड्रिल, पंप और कृषि ड्रोन स्प्रेयर प्रति घंटा या प्रति दिन किराए पर बुक करें।'
                      : 'Rent rotavators, seed drills, irrigation pumps, and certified agri spraying drones hourly or daily.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => (user ? onEnterDashboard('services') : onOpenAuth())}
                  className="mt-5 text-left text-xs font-semibold text-[#14532D] hover:underline"
                >
                  {lang === 'hi' ? 'यंत्र बुक करें →' : 'Rent Machinery →'}
                </button>
              </div>
            </div>
          </div>
        </section>
        )}

        {/* Government Schemes Preview / Dedicated Page */}
        {(activePage === 'home' || activePage === 'schemes') && (
        <section
          id="schemes"
          className={`${activePage === 'schemes' ? 'py-8' : 'py-12 border-t border-[#E6ECE2]'}`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#18221B]">
                  {lang === 'hi' ? 'केंद्र और बिहार सरकार की सत्यापित योजनाएं' : 'Verified Central & Bihar Schemes'}
                </h2>
                <p className="text-sm text-[#4B594F] mt-1">
                  {lang === 'hi' ? 'आधिकारिक स्रोत, पात्रता और आवेदन लिंक के साथ' : 'With official sources, eligibility checklists, and verified dates.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => (user ? onEnterDashboard('schemes') : onOpenAuth())}
                className="text-sm font-semibold text-[#14532D] hover:underline"
              >
                {lang === 'hi' ? 'लोन व बीमा जांचें →' : 'Open Schemes & Loan Checker →'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {(activePage === 'schemes' ? schemes : schemes.slice(0, 3)).map((s) => (
                <div key={s.id} className="bg-white border border-[#DCE3D8] rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-[#4B594F] mb-1.5">
                      {s.scope} · {s.category} · Verified {s.last_verified_date}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#18221B]">
                      {lang === 'hi' ? s.title_hi : s.title_en}
                    </h3>
                    <p className="mt-2 text-xs text-[#4B594F] leading-relaxed">
                      {lang === 'hi' ? s.benefits_hi : s.benefits_en}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#E6ECE2] flex items-center justify-between text-xs">
                    <span className="text-[#4B594F] truncate max-w-[65%]">{s.official_source}</span>
                    <a
                      href={s.official_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#14532D] hover:underline"
                    >
                      {lang === 'hi' ? 'आधिकारिक पोर्टल' : 'Official Link'}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        )}

        {/* How It Works & FAQ */}
        {(activePage === 'home' || activePage === 'how-it-works') && (
        <section
          id="how-it-works"
          className={`${activePage === 'how-it-works' ? 'py-8' : 'py-12 border-t border-[#E6ECE2] bg-white'}`}
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <h2 className="font-display text-2xl font-bold text-[#18221B] mb-6">
              {lang === 'hi' ? 'अक्सर पूछे जाने वाले प्रश्न (FAQ)' : 'Frequently Asked Questions'}
            </h2>
            <div className="divide-y divide-[#DCE3D8] border border-[#DCE3D8] rounded-xl bg-[#FAFBF8]">
              {faqs.map((f, idx) => (
                <div key={idx} className="p-4">
                  <button
                    type="button"
                    onClick={() => setFaqOpen(faqOpen === idx ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left font-semibold text-sm text-[#18221B]"
                  >
                    <span>{f.q}</span>
                    <ChevronDown className={`w-4 h-4 text-[#4B594F] shrink-0 transition-transform ${faqOpen === idx ? 'rotate-180' : ''}`} />
                  </button>
                  {faqOpen === idx && (
                    <p className="mt-2.5 text-sm text-[#4B594F] leading-relaxed">{f.a}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
        )}
      </main>

      <footer className="border-t border-[#DCE3D8] bg-[#FAFBF8] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#4B594F]">
          <div className="flex items-center gap-3">
            <KisanLogo size={24} />
            <span>· {t(lang, 'tagline')}</span>
          </div>
          <div>
            AgriTechOne · Farmer-First Digital Agriculture Platform
          </div>
        </div>
      </footer>
    </div>
  );
}
