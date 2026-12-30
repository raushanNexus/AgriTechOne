import { useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { FloatingAssistant } from './components/FloatingAssistant';
import {
  setAuthToken,
  getAuthToken,
  saveAdminToken,
  getSavedAdminToken,
  clearSavedAdminToken,
  apiFetch,
} from './lib/api';
import { PublicHome } from './pages/PublicHome';
import { DashboardShell, type DashboardSection } from './pages/DashboardShell';
import { FarmerOverview } from './views/FarmerOverview';
import { CropDoctorView } from './views/CropDoctorView';
import { WeatherMarketView } from './views/WeatherMarketView';
import { MarketplaceView } from './views/MarketplaceView';
import { ServicesView } from './views/ServicesView';
import { SchemesFinanceView } from './views/SchemesFinanceView';
import { FarmManagementView } from './views/FarmManagementView';
import { NotificationsView, ProfileView, SupportView } from './views/NotificationsSupportProfileView';
import { AdminConsoleView, BuyerHubView, ProviderHubView } from './views/RoleHubsView';
import type { Lang, User } from './types';

export default function App() {
  const [lang, setLang] = useState<Lang>('hi');
  const [user, setUser] = useState<User | null>(null);
  const [impersonatingAdmin, setImpersonatingAdmin] = useState<User | null>(null);
  const [mode, setMode] = useState<'public' | 'dashboard'>('public');
  const [section, setSection] = useState<DashboardSection>('overview');
  const [authOpen, setAuthOpen] = useState(false);
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    apiFetch<{ notifications: Array<{ is_read: number }> }>('/api/v1/notifications')
      .then((d) => setUnreadCount(d.notifications.filter((n) => n.is_read === 0).length))
      .catch(() => {});
  }, [user, section]);

  const handleAuthSuccess = (u: User) => {
    setUser(u);
    if (u.language === 'hi' || u.language === 'en') {
      setLang(u.language);
    }
    setAuthOpen(false);
    setMode('dashboard');
    if (u.role === 'buyer') setSection('buyer-hub');
    else if (u.role === 'provider') setSection('provider-hub');
    else if (u.role === 'admin') setSection('admin');
    else setSection('overview');
  };

  const handleLogout = () => {
    setAuthToken(null);
    clearSavedAdminToken();
    setImpersonatingAdmin(null);
    setUser(null);
    setMode('public');
    setSection('overview');
  };

  const handleImpersonateUser = (targetUser: User, impersonationToken: string) => {
    const currentAdminToken = getAuthToken();
    if (!user || user.role !== 'admin' || !currentAdminToken) return;
    saveAdminToken(currentAdminToken);
    setImpersonatingAdmin(user);
    setAuthToken(impersonationToken);
    setUser(targetUser);
    setMode('dashboard');
    if (targetUser.role === 'buyer') setSection('buyer-hub');
    else if (targetUser.role === 'provider') setSection('provider-hub');
    else setSection('overview');
  };

  const handleExitImpersonation = async () => {
    await apiFetch('/api/v1/admin/stop-impersonation', { method: 'POST' }).catch(() => {});
    const originalAdminToken = getSavedAdminToken();
    const originalAdmin = impersonatingAdmin;
    clearSavedAdminToken();
    setImpersonatingAdmin(null);
    if (originalAdminToken && originalAdmin) {
      setAuthToken(originalAdminToken);
      setUser(originalAdmin);
      setMode('dashboard');
      setSection('admin');
    } else {
      handleLogout();
    }
  };

  const renderSection = () => {
    if (!user) return null;
    switch (section) {
      case 'overview':
        return (
          <FarmerOverview
            user={user}
            lang={lang}
            onNavigate={setSection}
            onOpenAiChat={() => setAiChatOpen(true)}
          />
        );
      case 'crop-doctor':
        return <CropDoctorView lang={lang} />;
      case 'weather-market':
        return <WeatherMarketView user={user} lang={lang} />;
      case 'marketplace':
        return <MarketplaceView user={user} lang={lang} searchQuery={searchQuery} />;
      case 'services':
        return <ServicesView user={user} lang={lang} />;
      case 'schemes':
        return <SchemesFinanceView user={user} lang={lang} />;
      case 'my-farm':
        return <FarmManagementView user={user} lang={lang} initialMode="farms" />;
      case 'ledger':
        return <FarmManagementView user={user} lang={lang} initialMode="ledger" />;
      case 'notifications':
        return <NotificationsView lang={lang} onReadAll={() => setUnreadCount(0)} />;
      case 'support':
        return <SupportView user={user} lang={lang} />;
      case 'profile':
        return <ProfileView user={user} lang={lang} onUpdated={(u) => setUser(u)} />;
      case 'buyer-hub':
        return <BuyerHubView user={user} lang={lang} />;
      case 'provider-hub':
        return <ProviderHubView user={user} lang={lang} />;
      case 'admin':
        return <AdminConsoleView lang={lang} onImpersonate={handleImpersonateUser} />;
      default:
        return (
          <FarmerOverview
            user={user}
            lang={lang}
            onNavigate={setSection}
            onOpenAiChat={() => setAiChatOpen(true)}
          />
        );
    }
  };

  return (
    <>
      {mode === 'public' || !user ? (
        <PublicHome
          lang={lang}
          setLang={setLang}
          user={user}
          onOpenAuth={() => setAuthOpen(true)}
          onEnterDashboard={(initial) => {
            if (initial) setSection(initial as DashboardSection);
            setMode('dashboard');
          }}
        />
      ) : (
        <DashboardShell
          user={user}
          lang={lang}
          setLang={setLang}
          section={section}
          setSection={setSection}
          unreadCount={unreadCount}
          onLogout={handleLogout}
          onGoPublic={() => setMode('public')}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          impersonatingAdmin={impersonatingAdmin}
          onExitImpersonation={handleExitImpersonation}
        >
          {renderSection()}
        </DashboardShell>
      )}

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleAuthSuccess}
        lang={lang}
      />

      <FloatingAssistant
        user={user}
        lang={lang}
        openExternal={aiChatOpen}
        onOpenChange={setAiChatOpen}
      />
    </>
  );
}
