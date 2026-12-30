import { useEffect, useMemo, useState } from 'react';
import {
  X,
  ShieldCheck,
  Smartphone,
  KeyRound,
  ArrowRight,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { apiFetch, setAuthToken } from '../lib/api';
import { COUNTRIES, LOCATIONS_BY_COUNTRY } from '../data/locations';
import type { Lang, User, UserRole } from '../types';

const OTHER_DISTRICT_VALUE = '__other__';

export function AuthModal({
  open,
  onClose,
  onSuccess,
  lang,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  lang: Lang;
}) {
  const [tab, setTab] = useState<'login' | 'register' | 'otp' | 'admin'>('login');

  // Sign In (Phone + Password) state
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register state
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [regRole, setRegRole] = useState<'farmer' | 'buyer' | 'provider'>('farmer');
  const [regProviderType, setRegProviderType] = useState<'transport' | 'storage' | 'equipment'>('transport');
  const [country, setCountry] = useState('India');
  const defaultBiharStates = Object.keys(LOCATIONS_BY_COUNTRY.India.states);
  const [stateName, setStateName] = useState(
    defaultBiharStates.includes('Bihar') ? 'Bihar' : defaultBiharStates[0] || ''
  );
  const [district, setDistrict] = useState('Nalanda');
  const [customDistrict, setCustomDistrict] = useState('');

  // OTP state
  const [otpPhone, setOtpPhone] = useState('9876543210');
  const [otpSent, setOtpSent] = useState(false);
  const [previewOtp, setPreviewOtp] = useState('');
  const [otp, setOtp] = useState('');
  const [otpName, setOtpName] = useState('');
  const [otpRole, setOtpRole] = useState<'farmer' | 'buyer' | 'provider'>('farmer');
  const [otpProviderType, setOtpProviderType] = useState<'transport' | 'storage' | 'equipment'>('transport');
  const [otpDistrict, setOtpDistrict] = useState('Nalanda');
  const [isExisting, setIsExisting] = useState(true);

  // Admin state
  const [adminStatus, setAdminStatus] = useState<{ envConfigured: boolean; claimed: boolean } | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [showAdminConfirm, setShowAdminConfirm] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const currentCountryData = LOCATIONS_BY_COUNTRY[country] || LOCATIONS_BY_COUNTRY.India;
  const availableStates = useMemo(
    () => Object.keys(currentCountryData.states),
    [currentCountryData]
  );
  const availableDistricts = useMemo(
    () => currentCountryData.states[stateName] || [],
    [currentCountryData, stateName]
  );
  const biharDistricts = LOCATIONS_BY_COUNTRY.India.states.Bihar || ['Nalanda', 'Patna'];

  useEffect(() => {
    if (open && tab === 'admin') {
      apiFetch('/api/v1/auth/admin-status')
        .then((res) => setAdminStatus(res))
        .catch(() => {});
    }
  }, [open, tab]);

  if (!open) return null;

  const handleCountryChange = (nextCountry: string) => {
    setCountry(nextCountry);
    const nextStates = Object.keys(LOCATIONS_BY_COUNTRY[nextCountry]?.states || {});
    const nextState =
      nextCountry === 'India' && nextStates.includes('Bihar') ? 'Bihar' : nextStates[0] || '';
    setStateName(nextState);
    const nextDistricts = LOCATIONS_BY_COUNTRY[nextCountry]?.states[nextState] || [];
    setDistrict(nextDistricts[0] || OTHER_DISTRICT_VALUE);
    setCustomDistrict('');
  };

  const handleStateChange = (nextState: string) => {
    setStateName(nextState);
    const nextDistricts = currentCountryData.states[nextState] || [];
    setDistrict(nextDistricts[0] || OTHER_DISTRICT_VALUE);
    setCustomDistrict('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (loginPhone.length < 7) {
      setError(lang === 'hi' ? 'कृपया सही फ़ोन नंबर दर्ज करें।' : 'Please enter a valid phone number.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          phone: loginPhone,
          password: loginPassword,
        }),
      });
      setAuthToken(res.token);
      setLoginPassword('');
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const resolvedDistrict = district === OTHER_DISTRICT_VALUE ? customDistrict.trim() : district;

    if (regName.trim().length < 2) {
      setError(lang === 'hi' ? 'कृपया अपना पूरा नाम दर्ज करें।' : 'Please enter your full name.');
      return;
    }
    if (country === 'India' && !/^[6-9]\d{9}$/.test(regPhone)) {
      setError(
        lang === 'hi'
          ? 'कृपया 10 अंकों का सही भारतीय मोबाइल नंबर दर्ज करें।'
          : 'Enter a valid 10-digit Indian mobile number.'
      );
      return;
    }
    if (country !== 'India' && (regPhone.length < 7 || regPhone.length > 15)) {
      setError(
        lang === 'hi'
          ? 'कृपया सही फ़ोन नंबर (7–15 अंक) दर्ज करें।'
          : 'Enter a valid phone number (7–15 digits).'
      );
      return;
    }
    if (regPassword.length < 6) {
      setError(
        lang === 'hi'
          ? 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।'
          : 'Password must be at least 6 characters.'
      );
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError(
        lang === 'hi'
          ? 'दोनों पासवर्ड मेल नहीं खा रहे हैं।'
          : 'Passwords do not match.'
      );
      return;
    }
    if (!stateName) {
      setError(lang === 'hi' ? 'कृपया राज्य चुनें।' : 'Please choose a state.');
      return;
    }
    if (!resolvedDistrict || resolvedDistrict.length < 2) {
      setError(lang === 'hi' ? 'कृपया अपना जिला चुनें या दर्ज करें।' : 'Please choose or enter your district.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: regName.trim(),
          username: regUsername.trim(),
          phone: regPhone,
          password: regPassword,
          role: regRole,
          provider_type: regRole === 'provider' ? regProviderType : undefined,
          country,
          state: stateName,
          district: resolvedDistrict,
          language: lang,
        }),
      });
      setAuthToken(res.token);
      setRegPassword('');
      setRegConfirmPassword('');
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: otpPhone }),
      });
      setOtpSent(true);
      setIsExisting(res.isExistingUser);
      if (res.previewOtp) setPreviewOtp(res.previewOtp);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/v1/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          phone: otpPhone,
          otp,
          name: isExisting ? undefined : otpName,
          role: isExisting ? undefined : otpRole,
          district: isExisting ? undefined : otpDistrict,
          language: lang,
          provider_type: !isExisting && otpRole === 'provider' ? otpProviderType : undefined,
        }),
      });
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoRole: Exclude<UserRole, 'admin'>) => {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/v1/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role: demoRole }),
      });
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const needsClaim = Boolean(adminStatus && !adminStatus.envConfigured && !adminStatus.claimed);
    const trimmedEmail = adminEmail.trim().toLowerCase();

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError(lang === 'hi' ? 'कृपया सही एडमिन ईमेल दर्ज करें।' : 'Please enter a valid admin email address.');
      return;
    }
    if (needsClaim) {
      if (adminName.trim().length < 2) {
        setError(lang === 'hi' ? 'कृपया एडमिन नाम दर्ज करें।' : 'Please enter the admin name.');
        return;
      }
      if (adminPassword.length < 8) {
        setError(
          lang === 'hi'
            ? 'एडमिन पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।'
            : 'Admin password must be at least 8 characters.'
        );
        return;
      }
      if (adminPassword !== adminConfirmPassword) {
        setError(lang === 'hi' ? 'दोनों पासवर्ड मेल नहीं खा रहे हैं।' : 'Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = needsClaim ? '/api/v1/auth/admin-claim' : '/api/v1/auth/admin-login';
      const payload = needsClaim
        ? {
            name: adminName.trim(),
            email: trimmedEmail,
            phone: adminPhone,
            password: adminPassword,
          }
        : {
            email: trimmedEmail,
            password: adminPassword,
          };
      const res = await apiFetch<{ token: string; user: User }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(res.token);
      setAdminPassword('');
      setAdminConfirmPassword('');
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2.5 border border-[#DCE3D8] rounded-xl text-sm text-[#18221B] bg-white outline-none focus:border-[#14532D] transition-colors';
  const labelClass = 'block text-xs font-semibold text-[#18221B] mb-1';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
      <div className="bg-white border border-[#DCE3D8] rounded-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E6ECE2] shrink-0">
          <div>
            <h2 className="font-display text-lg font-bold text-[#18221B]">
              {tab === 'register'
                ? lang === 'hi'
                  ? 'AgriTechOne पर नया खाता बनाएँ'
                  : 'Create AgriTechOne Account'
                : lang === 'hi'
                  ? 'AgriTechOne में साइन इन करें'
                  : 'Sign in to AgriTechOne'}
            </h2>
            <p className="text-xs text-[#4B594F]">
              {lang === 'hi'
                ? 'किसान, खरीदार, सेवा प्रदाता या एडमिन'
                : 'Farmer, Buyer, Service Provider or Admin'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[#F2F5F0] text-[#4B594F]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1.5 bg-[#F2F5F0] mx-5 mt-4 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => { setTab('login'); setError(''); }}
            className={`min-h-[36px] py-1.5 px-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === 'login' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F] hover:text-[#18221B]'
            }`}
          >
            {lang === 'hi' ? 'साइन इन' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setError(''); }}
            className={`min-h-[36px] py-1.5 px-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === 'register' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F] hover:text-[#18221B]'
            }`}
          >
            {lang === 'hi' ? 'रजिस्टर' : 'Register'}
          </button>
          <button
            type="button"
            onClick={() => { setTab('otp'); setError(''); }}
            className={`min-h-[36px] py-1.5 px-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === 'otp' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F] hover:text-[#18221B]'
            }`}
          >
            {lang === 'hi' ? 'OTP' : 'OTP'}
          </button>
          <button
            type="button"
            onClick={() => { setTab('admin'); setError(''); }}
            className={`min-h-[36px] py-1.5 px-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === 'admin' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F] hover:text-[#18221B]'
            }`}
          >
            {lang === 'hi' ? 'एडमिन' : 'Admin'}
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          {/* Sign In (Phone + Password) */}
          {tab === 'login' && (
            <div className="space-y-4">
              <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                <div>
                  <label className={labelClass}>
                    {lang === 'hi' ? 'फ़ोन नंबर' : 'Phone Number'}
                  </label>
                  <input
                    type="tel"
                    autoComplete="tel"
                    required
                    maxLength={15}
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder={lang === 'hi' ? 'अपना पंजीकृत फ़ोन नंबर दर्ज करें' : 'Enter registered phone number'}
                    className={`${inputClass} font-mono-num`}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    {lang === 'hi' ? 'पासवर्ड' : 'Password'}
                  </label>
                  <div className="relative">
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#4B594F] hover:text-[#18221B]"
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0F3F22] disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  {loading
                    ? lang === 'hi'
                      ? 'साइन इन हो रहा है...'
                      : 'Signing in...'
                    : lang === 'hi'
                      ? 'साइन इन करें'
                      : 'Sign In'}
                </button>

                <p className="text-center text-xs text-[#4B594F]">
                  {lang === 'hi' ? 'नया खाता बनाना चाहते हैं? ' : 'New to AgriTechOne? '}
                  <button
                    type="button"
                    onClick={() => { setTab('register'); setError(''); }}
                    className="font-semibold text-[#14532D] hover:underline"
                  >
                    {lang === 'hi' ? 'रजिस्टर करें' : 'Create account'}
                  </button>
                </p>
              </form>

              <div className="pt-3 border-t border-[#E6ECE2] space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5B685F]">
                  {lang === 'hi' ? 'त्वरित डेमो एक्सेस' : 'Quick Demo Access'}
                </p>
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin('farmer')}
                    className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#DCE3D8] hover:border-[#14532D] hover:bg-[#F2F5F0]/70 transition-colors text-left"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#18221B]">
                        {lang === 'hi' ? 'रमेश कुमार यादव (किसान)' : 'Ramesh Kumar Yadav (Farmer)'}
                      </div>
                      <div className="text-[11px] text-[#4B594F]">Nalanda, Bihar · Tomato & Cauliflower</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#14532D] shrink-0" />
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin('buyer')}
                    className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#DCE3D8] hover:border-[#14532D] hover:bg-[#F2F5F0]/70 transition-colors text-left"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#18221B]">
                        {lang === 'hi' ? 'पटना फ्रेश एग्रो ट्रेडर्स (खरीदार)' : 'Patna Fresh Agro Traders (Buyer)'}
                      </div>
                      <div className="text-[11px] text-[#4B594F]">Patna, Bihar · Wholesale Buyer</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#14532D] shrink-0" />
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin('provider')}
                    className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#DCE3D8] hover:border-[#14532D] hover:bg-[#F2F5F0]/70 transition-colors text-left"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#18221B]">
                        {lang === 'hi' ? 'कोसी कृषि एवं परिवहन सेवा (सेवा प्रदाता)' : 'Kosi Krishi & Transport Seva (Provider)'}
                      </div>
                      <div className="text-[11px] text-[#4B594F]">Vaishali, Bihar · Transport & Storage</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#14532D] shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Register */}
          {tab === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>
                    {lang === 'hi' ? 'पूरा नाम *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    autoComplete="name"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder={lang === 'hi' ? 'जैसे: मोहन सिंह' : 'e.g. Mohan Singh'}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    {lang === 'hi' ? 'यूज़रनेम (वैकल्पिक)' : 'Username (Optional)'}
                  </label>
                  <input
                    type="text"
                    autoComplete="username"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder={lang === 'hi' ? 'जैसे: mohan_farm' : 'e.g. mohan_farm'}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  {lang === 'hi' ? 'फ़ोन नंबर *' : 'Phone Number *'}
                </label>
                <div className="flex items-center border border-[#DCE3D8] rounded-xl overflow-hidden focus-within:border-[#14532D] bg-white">
                  <span className="px-3 py-2.5 bg-[#F2F5F0] text-xs font-mono-num text-[#4B594F] border-r border-[#DCE3D8] shrink-0">
                    {currentCountryData.dialCode}
                  </span>
                  <input
                    type="tel"
                    autoComplete="tel"
                    required
                    maxLength={country === 'India' ? 10 : 15}
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder={country === 'India' ? '9876543210' : 'Phone number'}
                    className="w-full px-3 py-2.5 text-sm text-[#18221B] font-mono-num outline-none bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>
                    {lang === 'hi' ? 'पासवर्ड बनाएँ *' : 'Create Password *'}
                  </label>
                  <div className="relative">
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder={lang === 'hi' ? 'कम से कम 6 अक्षर' : 'Min 6 characters'}
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword((prev) => !prev)}
                      aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[34px] min-w-[34px] flex items-center justify-center text-[#4B594F] hover:text-[#18221B]"
                    >
                      {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>
                    {lang === 'hi' ? 'पासवर्ड पुष्टि *' : 'Confirm Password *'}
                  </label>
                  <div className="relative">
                    <input
                      type={showRegConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder={lang === 'hi' ? 'फिर से दर्ज करें' : 'Re-enter password'}
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegConfirm((prev) => !prev)}
                      aria-label={showRegConfirm ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[34px] min-w-[34px] flex items-center justify-center text-[#4B594F] hover:text-[#18221B]"
                    >
                      {showRegConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className={`grid gap-3 ${regRole === 'provider' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                <div>
                  <label className={labelClass}>
                    {lang === 'hi' ? 'खाता भूमिका *' : 'Account Role *'}
                  </label>
                  <select
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as 'farmer' | 'buyer' | 'provider')}
                    className={inputClass}
                  >
                    <option value="farmer">{lang === 'hi' ? 'किसान (Farmer)' : 'Farmer'}</option>
                    <option value="buyer">{lang === 'hi' ? 'खरीदार (Buyer)' : 'Buyer'}</option>
                    <option value="provider">{lang === 'hi' ? 'सेवा प्रदाता (Provider)' : 'Service Provider'}</option>
                  </select>
                </div>

                {regRole === 'provider' && (
                  <div>
                    <label className={labelClass}>
                      {lang === 'hi' ? 'सेवा का प्रकार *' : 'Service Type *'}
                    </label>
                    <select
                      value={regProviderType}
                      onChange={(e) =>
                        setRegProviderType(e.target.value as 'transport' | 'storage' | 'equipment')
                      }
                      className={inputClass}
                    >
                      <option value="transport">{lang === 'hi' ? 'परिवहन (Transport)' : 'Transporter'}</option>
                      <option value="storage">{lang === 'hi' ? 'कोल्ड स्टोरेज' : 'Cold Storage / Warehouse'}</option>
                      <option value="equipment">{lang === 'hi' ? 'मशीनरी किराया' : 'Equipment Rental'}</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className={labelClass}>
                  {lang === 'hi' ? 'देश (Country) *' : 'Country *'}
                </label>
                <select
                  value={country}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className={inputClass}
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c} ({LOCATIONS_BY_COUNTRY[c].dialCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>
                    {lang === 'hi' ? 'राज्य (State) *' : 'State / Province *'}
                  </label>
                  <select
                    value={stateName}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className={inputClass}
                  >
                    {availableStates.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    {lang === 'hi' ? 'जिला (District) *' : 'District *'}
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className={inputClass}
                  >
                    {availableDistricts.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                    <option value={OTHER_DISTRICT_VALUE}>
                      {lang === 'hi' ? 'अन्य (स्वयं दर्ज करें)' : 'Other (enter manually)'}
                    </option>
                  </select>
                </div>
              </div>

              {district === OTHER_DISTRICT_VALUE && (
                <div>
                  <label className={labelClass}>
                    {lang === 'hi' ? 'अपना जिला दर्ज करें *' : 'Enter Your District *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={customDistrict}
                    onChange={(e) => setCustomDistrict(e.target.value)}
                    placeholder={lang === 'hi' ? 'जिले का नाम' : 'District name'}
                    className={inputClass}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[42px] py-2.5 px-4 mt-1 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0F3F22] disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                {loading
                  ? lang === 'hi'
                    ? 'खाता बन रहा है...'
                    : 'Creating account...'
                  : lang === 'hi'
                    ? 'खाता बनाएँ'
                    : 'Register Account'}
              </button>

              <p className="text-center text-xs text-[#4B594F]">
                {lang === 'hi' ? 'पहले से खाता है? ' : 'Already have an account? '}
                <button
                  type="button"
                  onClick={() => { setTab('login'); setError(''); }}
                  className="font-semibold text-[#14532D] hover:underline"
                >
                  {lang === 'hi' ? 'साइन इन करें' : 'Sign In'}
                </button>
              </p>
            </form>
          )}

          {/* Mobile OTP */}
          {tab === 'otp' && !otpSent && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className={labelClass}>
                  {lang === 'hi' ? '10 अंकों का मोबाइल नंबर' : '10-Digit Mobile Number'}
                </label>
                <div className="flex items-center border border-[#DCE3D8] rounded-xl overflow-hidden focus-within:border-[#14532D]">
                  <span className="px-3 py-2.5 bg-[#F2F5F0] text-xs font-mono-num text-[#4B594F] border-r border-[#DCE3D8]">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={otpPhone}
                    onChange={(e) => setOtpPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    className="w-full px-3 py-2.5 text-sm font-mono-num outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading || otpPhone.length !== 10}
                className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0F3F22] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Smartphone className="w-4 h-4" />
                {loading
                  ? lang === 'hi'
                    ? 'भेजा जा रहा है...'
                    : 'Sending...'
                  : lang === 'hi'
                    ? 'OTP भेजें'
                    : 'Send OTP'}
              </button>
            </form>
          )}

          {tab === 'otp' && otpSent && (
            <form onSubmit={handleVerifyOtp} className="space-y-3.5">
              {previewOtp && (
                <div className="p-3 rounded-xl bg-[#FEF9C3] border border-[#FDE047] text-xs text-[#713F12]">
                  {lang === 'hi' ? 'प्रीव्यू टेस्ट OTP:' : 'Preview Test OTP:'}{' '}
                  <strong className="font-mono-num text-sm">{previewOtp}</strong>
                </div>
              )}

              <div>
                <label className={labelClass}>
                  {lang === 'hi' ? '6 अंकों का OTP दर्ज करें' : 'Enter 6-Digit OTP'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className={`${inputClass} font-mono-num`}
                />
              </div>

              {!isExisting && (
                <>
                  <div>
                    <label className={labelClass}>
                      {lang === 'hi' ? 'आपका नाम' : 'Full Name'}
                    </label>
                    <input
                      type="text"
                      required
                      value={otpName}
                      onChange={(e) => setOtpName(e.target.value)}
                      placeholder={lang === 'hi' ? 'जैसे: मोहन सिंह' : 'e.g. Mohan Singh'}
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>
                        {lang === 'hi' ? 'भूमिका' : 'Account Role'}
                      </label>
                      <select
                        value={otpRole}
                        onChange={(e) => setOtpRole(e.target.value as any)}
                        className={inputClass}
                      >
                        <option value="farmer">{lang === 'hi' ? 'किसान' : 'Farmer'}</option>
                        <option value="buyer">{lang === 'hi' ? 'खरीदार' : 'Buyer'}</option>
                        <option value="provider">{lang === 'hi' ? 'सेवा प्रदाता' : 'Service Provider'}</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>
                        {lang === 'hi' ? 'जिला (बिहार)' : 'District (Bihar)'}
                      </label>
                      <select
                        value={otpDistrict}
                        onChange={(e) => setOtpDistrict(e.target.value)}
                        className={inputClass}
                      >
                        {biharDistricts.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {otpRole === 'provider' && (
                    <div>
                      <label className={labelClass}>
                        {lang === 'hi' ? 'सेवा का प्रकार' : 'Service Type'}
                      </label>
                      <select
                        value={otpProviderType}
                        onChange={(e) => setOtpProviderType(e.target.value as any)}
                        className={inputClass}
                      >
                        <option value="transport">Transporter</option>
                        <option value="storage">Cold Storage / Warehouse</option>
                        <option value="equipment">Equipment Rental</option>
                      </select>
                    </div>
                  )}
                </>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setOtpSent(false); setOtp(''); }}
                  className="min-h-[42px] px-4 py-2.5 rounded-xl border border-[#DCE3D8] text-xs font-semibold text-[#4B594F]"
                >
                  {lang === 'hi' ? 'बदलें' : 'Back'}
                </button>
                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="flex-1 min-h-[42px] py-2.5 px-4 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0F3F22] disabled:opacity-50"
                >
                  {loading
                    ? lang === 'hi'
                      ? 'सत्यापन...'
                      : 'Verifying...'
                    : lang === 'hi'
                      ? 'सत्यापित करें और लॉगिन करें'
                      : 'Verify & Sign In'}
                </button>
              </div>
            </form>
          )}

          {/* Admin */}
          {tab === 'admin' && (
            <form onSubmit={handleAdminSubmit} className="space-y-3.5">
              {adminStatus && !adminStatus.envConfigured && !adminStatus.claimed ? (
                <>
                  <div className="p-3 rounded-xl bg-[#F2F5F0] border border-[#DCE3D8] text-xs text-[#18221B]">
                    <div className="font-semibold mb-1 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#14532D]" />
                      {lang === 'hi' ? 'प्रथम एडमिन सेटअप' : 'First-Run Admin Setup'}
                    </div>
                    {lang === 'hi'
                      ? 'प्रथम एडमिन खाता बनाने के लिए अपना नाम, ईमेल और कम से कम 8 अक्षरों का पासवर्ड सेट करें।'
                      : 'Create the administrator account using your email and a secure password (min 8 characters).'}
                  </div>
                  <div>
                    <label className={labelClass}>
                      {lang === 'hi' ? 'एडमिन नाम *' : 'Admin Name *'}
                    </label>
                    <input
                      type="text"
                      autoComplete="name"
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder={lang === 'hi' ? 'जैसे: प्लेटफ़ॉर्म एडमिन' : 'e.g. Platform Admin'}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>
                      {lang === 'hi' ? 'मोबाइल नंबर (वैकल्पिक)' : 'Mobile Number (Optional)'}
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder={lang === 'hi' ? '10 अंकों का मोबाइल' : '10-digit Indian mobile'}
                      className={`${inputClass} font-mono-num`}
                    />
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#4B594F]">
                  {lang === 'hi'
                    ? 'एडमिन कंसोल खोलने के लिए अपना एडमिन ईमेल और पासवर्ड दर्ज करें।'
                    : 'Enter your administrator email and password to access the Admin Console.'}
                </p>
              )}

              <div>
                <label className={labelClass}>
                  {lang === 'hi' ? 'एडमिन ईमेल *' : 'Admin Email *'}
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {lang === 'hi' ? 'पासवर्ड *' : 'Password *'}
                </label>
                <div className="relative">
                  <input
                    type={showAdminPassword ? 'text' : 'password'}
                    autoComplete={
                      adminStatus && !adminStatus.envConfigured && !adminStatus.claimed
                        ? 'new-password'
                        : 'current-password'
                    }
                    required
                    minLength={adminStatus && !adminStatus.envConfigured && !adminStatus.claimed ? 8 : 1}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder={
                      adminStatus && !adminStatus.envConfigured && !adminStatus.claimed
                        ? lang === 'hi'
                          ? 'कम से कम 8 अक्षर'
                          : 'Min 8 characters'
                        : '••••••••'
                    }
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword((prev) => !prev)}
                    aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#4B594F] hover:text-[#18221B]"
                  >
                    {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {adminStatus && !adminStatus.envConfigured && !adminStatus.claimed && (
                <div>
                  <label className={labelClass}>
                    {lang === 'hi' ? 'पासवर्ड पुष्टि *' : 'Confirm Password *'}
                  </label>
                  <div className="relative">
                    <input
                      type={showAdminConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={adminConfirmPassword}
                      onChange={(e) => setAdminConfirmPassword(e.target.value)}
                      placeholder={lang === 'hi' ? 'पासवर्ड फिर से दर्ज करें' : 'Re-enter password'}
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminConfirm((prev) => !prev)}
                      aria-label={showAdminConfirm ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#4B594F] hover:text-[#18221B]"
                    >
                      {showAdminConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0F3F22] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <KeyRound className="w-4 h-4" />
                {adminStatus && !adminStatus.envConfigured && !adminStatus.claimed
                  ? lang === 'hi'
                    ? 'एडमिन खाता बनाएँ'
                    : 'Claim Admin Access'
                  : lang === 'hi'
                    ? 'एडमिन लॉगिन करें'
                    : 'Sign In as Admin'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
