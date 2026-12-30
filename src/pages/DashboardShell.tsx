import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Sprout,
  Stethoscope,
  CloudSun,
  TrendingUp,
  Store,
  Truck,
  Landmark,
  Wallet,
  Bell,
  HelpCircle,
  User as UserIcon,
  ShieldCheck,
  Briefcase,
  ShoppingBag,
  LogOut,
  Search,
  Home,
  ArrowLeft,
} from 'lucide-react';
import { KisanLogo } from '../components/Logo';
import { t } from '../lib/i18n';
import type { Lang, User } from '../types';

export type DashboardSection =
  | 'overview'
  | 'my-farm'
  | 'crop-doctor'
  | 'weather-market'
  | 'marketplace'
  | 'services'
  | 'schemes'
  | 'ledger'
  | 'notifications'
  | 'support'
  | 'profile'
  | 'buyer-hub'
  | 'provider-hub'
  | 'admin';

export function DashboardShell({
  user,
  lang,
  setLang,
  section,
  setSection,
  unreadCount,
  onLogout,
  onGoPublic,
  searchQuery,
  setSearchQuery,
  impersonatingAdmin,
  onExitImpersonation,
  children,
}: {
  user: User;
  lang: Lang;
  setLang: (l: Lang) => void;
  section: DashboardSection;
  setSection: (s: DashboardSection) => void;
  unreadCount: number;
  onLogout: () => void;
  onGoPublic: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  impersonatingAdmin?: User | null;
  onExitImpersonation?: () => void;
  children: React.ReactNode;
}) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user.avatar_url]);

  const navItems: Array<{ id: DashboardSection; label: string; icon: any; roles?: Array<User['role']> }> = [
    { id: 'overview', label: t(lang, 'overview'), icon: LayoutDashboard },
    { id: 'crop-doctor', label: t(lang, 'cropDoctor'), icon: Stethoscope },
    { id: 'weather-market', label: t(lang, 'weather') + ' / ' + (lang === 'hi' ? 'मंडी' : 'Mandi'), icon: CloudSun },
    { id: 'marketplace', label: t(lang, 'marketplace'), icon: Store },
    { id: 'services', label: t(lang, 'services'), icon: Truck },
    { id: 'schemes', label: t(lang, 'schemes') + ' & ' + (lang === 'hi' ? 'लोन' : 'Loans'), icon: Landmark },
    { id: 'my-farm', label: t(lang, 'myFarm'), icon: Sprout, roles: ['farmer', 'admin'] },
    { id: 'ledger', label: t(lang, 'farmLedger'), icon: Wallet, roles: ['farmer', 'admin'] },
    { id: 'buyer-hub', label: t(lang, 'buyerHub'), icon: ShoppingBag, roles: ['buyer', 'admin'] },
    { id: 'provider-hub', label: t(lang, 'providerHub'), icon: Briefcase, roles: ['provider', 'admin'] },
    { id: 'admin', label: t(lang, 'adminPanel'), icon: ShieldCheck, roles: ['admin'] },
    { id: 'notifications', label: t(lang, 'notifications'), icon: Bell },
    { id: 'support', label: t(lang, 'support'), icon: HelpCircle },
    { id: 'profile', label: t(lang, 'profile'), icon: UserIcon },
  ];

  const visibleNav = navItems.filter((item) => !item.roles || item.roles.includes(user.role));

  return (
    <div className="min-h-screen flex bg-[#FAFBF8] text-[#18221B]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-white border-r border-[#DCE3D8] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E6ECE2]">
          <button type="button" onClick={onGoPublic} className="text-left">
            <KisanLogo size={30} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'text-[#4B594F] hover:bg-[#F2F5F0] hover:text-[#18221B]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'notifications' && unreadCount > 0 && (
                  <span className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded-md ${active ? 'bg-white/20 text-white' : 'bg-[#FEF3C7] text-[#92400E]'}`}>
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E6ECE2]">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#4B594F] hover:bg-red-50 hover:text-red-700 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{t(lang, 'signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {impersonatingAdmin && onExitImpersonation && (
          <div className="bg-[#FEF3C7] border-b border-[#F59E0B] px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#78350F] z-40">
            <div className="flex items-center gap-2 font-medium min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#B45309] shrink-0" />
              <span className="truncate">
                {lang === 'hi'
                  ? `एडमिन एक्सेस मोड: आप ${user.name} (${user.role === 'provider' ? 'सेवा प्रदाता' : user.role === 'buyer' ? 'खरीदार' : 'किसान'}) के खाते में हैं`
                  : `Admin Access Mode: Viewing as ${user.name} (${user.role === 'provider' ? 'Service Provider' : user.role === 'buyer' ? 'Buyer' : 'Farmer'})`}
              </span>
            </div>
            <button
              type="button"
              onClick={onExitImpersonation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#78350F] text-white font-semibold hover:bg-[#5F290B] transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'एडमिन पैनल पर लौटें' : 'Return to Admin'}
            </button>
          </div>
        )}
        {/* Top Utility Navbar */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur-sm border-b border-[#DCE3D8] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={onGoPublic} className="lg:hidden shrink-0">
              <KisanLogo size={26} showWordmark={false} />
            </button>
            <div className="hidden sm:flex items-center gap-2 bg-[#F2F5F0] border border-[#DCE3D8] rounded-xl px-3 py-1.5 w-64 md:w-80">
              <Search className="w-4 h-4 text-[#4B594F] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'hi' ? 'फसल, मंडी, सेवा या योजना खोजें...' : 'Search crops, mandis, services...'}
                className="bg-transparent text-xs outline-none w-full text-[#18221B]"
              />
            </div>
            <div className="sm:hidden font-display text-sm font-bold text-[#14532D] truncate">
              {visibleNav.find((n) => n.id === section)?.label}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="inline-flex items-center p-0.5 bg-[#EDF2EA] rounded-lg border border-[#DCE3D8]">
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md ${lang === 'hi' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F]'}`}
              >
                हिन्दी
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md ${lang === 'en' ? 'bg-white text-[#14532D] shadow-sm' : 'text-[#4B594F]'}`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSection('notifications')}
              aria-label="Notifications"
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#DCE3D8] hover:bg-[#F2F5F0]"
            >
              <Bell className="w-4 h-4 text-[#18221B]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#D97706] text-white text-[10px] font-mono-num flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-[#DCE3D8] hover:bg-[#F2F5F0]"
              >
                <div className="w-7 h-7 rounded-lg bg-[#14532D] text-white text-xs font-bold flex items-center justify-center overflow-hidden">
                  {user.avatar_url && !avatarFailed ? (
                    <img
                      src={user.avatar_url}
                      alt={user.name}
                      onError={() => setAvatarFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    user.name.slice(0, 1).toUpperCase()
                  )}
                </div>
                <span className="hidden md:inline text-xs font-semibold text-[#18221B] max-w-[120px] truncate">
                  {user.name}
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-[#DCE3D8] rounded-xl shadow-lg p-1.5 z-50">
                  <div className="px-3 py-2 border-b border-[#E6ECE2] text-xs">
                    <div className="font-semibold text-[#18221B] truncate">{user.name}</div>
                    <div className="text-[#4B594F] capitalize">{user.role} · {user.district}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setSection('profile'); setProfileMenuOpen(false); }}
                    className="w-full text-left px-3 py-2 text-xs font-medium rounded-lg hover:bg-[#F2F5F0]"
                  >
                    {t(lang, 'profile')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { onGoPublic(); setProfileMenuOpen(false); }}
                    className="w-full text-left px-3 py-2 text-xs font-medium rounded-lg hover:bg-[#F2F5F0]"
                  >
                    {lang === 'hi' ? 'मुख्य वेबसाइट' : 'Public Home'}
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-red-700 rounded-lg hover:bg-red-50"
                  >
                    {t(lang, 'signOut')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Thumb-Zone Navigation (4 primary destinations, compact height < 10% viewport) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#DCE3D8] grid grid-cols-4 h-16">
        {[
          { id: 'overview' as DashboardSection, label: lang === 'hi' ? 'होम' : 'Home', icon: Home },
          { id: 'crop-doctor' as DashboardSection, label: lang === 'hi' ? 'डॉक्टर' : 'Doctor', icon: Stethoscope },
          { id: 'marketplace' as DashboardSection, label: lang === 'hi' ? 'बाज़ार' : 'Market', icon: Store },
          { id: 'weather-market' as DashboardSection, label: lang === 'hi' ? 'भाव/मौसम' : 'Prices', icon: TrendingUp },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 ${
                active ? 'text-[#14532D] font-semibold' : 'text-[#4B594F]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-tight">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
