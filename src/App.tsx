/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Globe,
  HeartHandshake,
  Home,
  LogOut,
  Mic,
  PlusCircle,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { Header, type DashboardSection, type TopView } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { CinematicIntro } from './components/CinematicIntro';
import { HomeHub } from './components/HomeHub';
import { BirthDetailsForm } from './components/BirthDetailsForm';
import { KundliDashboard } from './components/KundliDashboard';
import { KundliMatchingSection } from './components/KundliMatchingSection';
import { AstroVaaniSection } from './components/AstroVaaniSection';
import { AstroGyaanSection } from './components/AstroGyaanSection';
import { AdminControlPanel } from './components/AdminControlPanel';
import { PanchangSection } from './components/PanchangSection';
import { PanchangCalendarSection } from './components/PanchangCalendarSection';
import type { PanchangPortalTab } from './components/PanchangPortalSection';
import { PdfLibrarySection } from './components/PdfLibrarySection';
import { PramanaAiSection } from './components/PramanaAiSection';
import type { RemedyCategoryTab } from './components/RemediesSection';
import { LearnAstrologySection } from './components/LearnAstrologySection';
import { SettingsSection } from './components/SettingsSection';
import { AuthModal } from './components/AuthModal';
import { AuthScreen, type AuthenticatedUserSummary } from './components/AuthScreen';
import { AstrologerConsultStrip } from './components/AstrologerConsultStrip';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useSiteConfig } from './context/SiteConfigContext';
import { fetchWithTimeout, formatApiErrorMessage } from './lib/httpClient';
import {
  clearUserScopedLocalCache,
  deleteProfileEverywhere,
  fetchRecentReports,
  logRecentReport,
  saveProfileEverywhere,
  syncProfilesWithServer,
} from './lib/storage';
import {
  hasSeenCinematicIntro,
  loadAppSettings,
  markCinematicIntroSeen,
  saveAppSettings,
} from './lib/settingsStore';
import type {
  AppSettings,
  BirthDetails,
  KundliResult,
  SavedKundliProfile,
  SavedReportRecord,
} from './types/kundli';

export default function App() {
  const { siteConfig, updateAvailableNotice, dismissUpdateNotice, refreshSiteConfig } =
    useSiteConfig();
  const [settings, setSettings] = useState<AppSettings>(() => loadAppSettings());
  const [showIntro, setShowIntro] = useState<boolean>(() => !hasSeenCinematicIntro());
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [savedProfiles, setSavedProfiles] = useState<SavedKundliProfile[]>([]);
  const [recentReports, setRecentReports] = useState<SavedReportRecord[]>([]);

  const [authChecked, setAuthChecked] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthenticatedUserSummary | null>(null);
  const [userRole, setUserRole] = useState<'SUPER_ADMIN' | 'NORMAL_USER'>('NORMAL_USER');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [activeView, setActiveView] = useState<TopView>('home');
  const [panchangTab, setPanchangTab] = useState<PanchangPortalTab>('today');
  const [remedyInitialTab, setRemedyInitialTab] = useState<RemedyCategoryTab>('all');

  const [activeKundli, setActiveKundli] = useState<KundliResult | null>(null);
  const [editingDetails, setEditingDetails] = useState<BirthDetails | null>(null);
  const [activeSection, setActiveSection] = useState<DashboardSection>('overview');
  const [initialBookChapter, setInitialBookChapter] = useState<number>(1);
  const [pendingTarget, setPendingTarget] = useState<{
    section: DashboardSection;
    chapter?: number;
  } | null>(null);
  const [pendingVaaniQuestion, setPendingVaaniQuestion] = useState<string | null>(null);

  const [isCalculating, setIsCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  // Verify active HttpOnly session cookie on startup with transient retry resilience
  useEffect(() => {
    let cancelled = false;
    const verifySession = async (attempt = 0): Promise<void> => {
      try {
        const res = await fetch('/api/user/role', {
          credentials: 'include',
          cache: 'no-store',
        });
        if (!res.ok) {
          if (res.status >= 500 && attempt < 2 && !cancelled) {
            await new Promise((r) => setTimeout(r, 700));
            return verifySession(attempt + 1);
          }
          if (!cancelled) {
            setUserRole('NORMAL_USER');
            setCurrentUser(null);
            setAuthChecked(true);
          }
          return;
        }
        const data = await res.json();
        if (!cancelled) {
          const role = data?.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'NORMAL_USER';
          setUserRole(role);
          setCurrentUser(data?.user || null);
          setAuthChecked(true);
        }
      } catch {
        if (attempt < 2 && !cancelled) {
          await new Promise((r) => setTimeout(r, 700));
          return verifySession(attempt + 1);
        }
        if (!cancelled) {
          setUserRole('NORMAL_USER');
          setCurrentUser(null);
          setAuthChecked(true);
        }
      }
    };
    void verifySession();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoginSuccess = useCallback((user: AuthenticatedUserSummary) => {
    clearUserScopedLocalCache();
    setActiveKundli(null);
    setEditingDetails(null);
    setCurrentUser(user);
    setUserRole(user.role);
    setActiveView('home');
  }, []);

  const handleLogout = useCallback(() => {
    clearUserScopedLocalCache();
    setCurrentUser(null);
    setUserRole('NORMAL_USER');
    setSavedProfiles([]);
    setRecentReports([]);
    setActiveKundli(null);
    setEditingDetails(null);
    setActiveView('home');
    fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (activeView === 'admin' && userRole !== 'SUPER_ADMIN') {
      setActiveView('home');
    }
  }, [activeView, userRole]);

  // Sync theme, animation & font-size attributes to <html>
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.animations = settings.animations ? 'on' : 'off';
    document.documentElement.dataset.fontSize = settings.fontSize;
  }, [settings.theme, settings.animations, settings.fontSize]);

  // Load strictly user-scoped saved profiles & reports whenever authenticated user changes
  useEffect(() => {
    if (!currentUser?.email) {
      setSavedProfiles([]);
      setRecentReports([]);
      return;
    }
    let cancelled = false;
    syncProfilesWithServer()
      .then((profiles) => {
        if (!cancelled) setSavedProfiles(profiles);
      })
      .catch(() => {});
    fetchRecentReports()
      .then((reps) => {
        if (!cancelled) setRecentReports(reps);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentUser?.email]);

  const handleUpdateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveAppSettings(next);
  }, []);

  const handleCompleteIntro = useCallback(() => {
    markCinematicIntroSeen();
    setShowIntro(false);
  }, []);

  const matchingSavedProfile = useMemo(() => {
    if (!activeKundli) return null;
    const bd = activeKundli.birthDetails;
    return (
      savedProfiles.find(
        (p) =>
          p.birthDetails.name.trim().toLowerCase() === bd.name.trim().toLowerCase() &&
          p.birthDetails.date === bd.date &&
          p.birthDetails.time === bd.time &&
          p.birthDetails.city.nameEn === bd.city.nameEn
      ) || null
    );
  }, [activeKundli, savedProfiles]);

  const handleGenerateKundli = useCallback(
    async (
      details: BirthDetails,
      shouldSave: boolean,
      targetOverride?: { section: DashboardSection; chapter?: number }
    ) => {
      setIsCalculating(true);
      setCalcError(null);
      try {
        const enrichedDetails: BirthDetails = {
          ...details,
          settings: details.settings || {
            ayanamsa: settings.ayanamsa,
            nodeType: 'MEAN',
            houseSystem: 'W',
          },
        };

        const response = await fetchWithTimeout('/api/kundli', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(enrichedDetails),
          timeoutMs: 22_000,
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(
            typeof payload?.error === 'string'
              ? payload.error
              : 'कुंडली गणना में त्रुटि हुई।'
          );
        }

        const result = payload as KundliResult;
        setActiveKundli(result);
        setEditingDetails(result.birthDetails);

        const resolvedTarget = targetOverride || pendingTarget;
        setActiveSection(resolvedTarget?.section || 'overview');
        setInitialBookChapter(resolvedTarget?.chapter || 1);
        setPendingTarget(null);
        if (!targetOverride || targetOverride.section !== 'overview' || activeView !== 'astro_vaani') {
          setActiveView('kundli');
        }

        if (shouldSave) {
          const updatedProfiles = await saveProfileEverywhere(result.birthDetails);
          setSavedProfiles(updatedProfiles);
        }

        const updatedReports = await logRecentReport({
          reportType: 'Kundli Chart',
          title: `${result.birthDetails.name} — ${result.ascendant.rashiNameHi} लग्न`,
          summary: `राशि: ${result.moonSignInfo.rashiNameHi}, नक्षत्र: ${result.moonSignInfo.nakshatraNameHi}, दशा: ${result.currentMahadasha?.lordNameHi || '—'}`,
          birthDetails: result.birthDetails,
        });
        setRecentReports(updatedReports);

        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        setCalcError(
          formatApiErrorMessage(
            err,
            settings.language.startsWith('en'),
            'कुंडली की गणना करने में त्रुटि हुई। कृपया जन्म तिथि और समय पुनः जाँचें।'
          )
        );
      } finally {
        setIsCalculating(false);
      }
    },
    [activeView, pendingTarget, settings.ayanamsa, settings.language]
  );

  const handleLoadProfile = useCallback(
    (profile: SavedKundliProfile, targetOverride?: { section: DashboardSection; chapter?: number }) => {
      void handleGenerateKundli(profile.birthDetails, false, targetOverride);
    },
    [handleGenerateKundli]
  );

  const handleLoadProfileForVaani = useCallback(
    async (profile: SavedKundliProfile) => {
      setIsCalculating(true);
      setCalcError(null);
      try {
        const response = await fetchWithTimeout('/api/kundli', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profile.birthDetails),
          timeoutMs: 22_000,
        });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(
            typeof payload?.error === 'string' ? payload.error : 'कुंडली गणना में त्रुटि हुई।'
          );
        }
        setActiveKundli(payload as KundliResult);
        setEditingDetails((payload as KundliResult).birthDetails);
      } catch (err) {
        setCalcError(
          formatApiErrorMessage(
            err,
            settings.language.startsWith('en'),
            'कुंडली लोड करने में समस्या आई।'
          )
        );
      } finally {
        setIsCalculating(false);
      }
    },
    [settings.language]
  );

  const handleDeleteProfile = useCallback(async (id: string) => {
    const updated = await deleteProfileEverywhere(id);
    setSavedProfiles(updated);
  }, []);

  const handleClearAllProfiles = useCallback(async () => {
    const ids = savedProfiles.map((p) => p.id);
    clearUserScopedLocalCache();
    setSavedProfiles([]);
    await Promise.allSettled(
      ids.map((id) =>
        fetchWithTimeout(`/api/profiles/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          timeoutMs: 10_000,
        })
      )
    );
  }, [savedProfiles]);

  const handleSaveCurrent = useCallback(async () => {
    if (!activeKundli) return;
    const updated = await saveProfileEverywhere(activeKundli.birthDetails);
    setSavedProfiles(updated);
  }, [activeKundli]);

  const handleDeleteCurrent = useCallback(async () => {
    if (!matchingSavedProfile) return;
    const updated = await deleteProfileEverywhere(matchingSavedProfile.id);
    setSavedProfiles(updated);
  }, [matchingSavedProfile]);

  const handleEditDetails = useCallback(() => {
    if (activeKundli) {
      setEditingDetails(activeKundli.birthDetails);
    }
    setCalcError(null);
    setActiveView('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeKundli]);

  const handleNavigateView = useCallback(
    (view: TopView) => {
      setCalcError(null);
      if (view === 'admin' && userRole !== 'SUPER_ADMIN') {
        return;
      }
      if (view === 'kundli' && !activeKundli) {
        if (savedProfiles.length > 0) {
          handleLoadProfile(savedProfiles[0], { section: 'overview' });
          return;
        }
        setActiveView('create');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (view === 'panchang_calendar') {
        setPanchangTab('today');
      }
      setActiveView(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeKundli, handleLoadProfile, savedProfiles, userRole]
  );

  const handleOpenKundliSection = useCallback(
    (section: DashboardSection, chapterNum?: number) => {
      setCalcError(null);
      if (activeKundli) {
        setActiveSection(section);
        setInitialBookChapter(chapterNum || 1);
        setActiveView('kundli');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (savedProfiles.length > 0) {
        handleLoadProfile(savedProfiles[0], { section, chapter: chapterNum });
        return;
      }
      setPendingTarget({ section, chapter: chapterNum });
      setActiveView('create');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeKundli, handleLoadProfile, savedProfiles]
  );

  const handleSelectDashboardSection = useCallback((section: DashboardSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handlePdfExported = useCallback(() => {
    if (!activeKundli) return;
    void logRecentReport({
      reportType: 'PDF Report',
      title: `${activeKundli.birthDetails.name} — संपूर्ण PDF जन्मपत्रिका`,
      summary: `${activeKundli.ascendant.rashiNameHi} लग्न · ${activeKundli.moonSignInfo.rashiNameHi} राशि · Swiss Ephemeris`,
      birthDetails: activeKundli.birthDetails,
    }).then((reps) => setRecentReports(reps));
  }, [activeKundli]);

  const isEn = settings.language.startsWith('en');
  const liveAnnouncement = isEn
    ? siteConfig.announcementEn || siteConfig.announcementHi
    : siteConfig.announcementHi || siteConfig.announcementEn;

  if (!authChecked) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#070B1E] text-[#F3D37A]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#C6A15B] border-t-transparent animate-spin" />
          <span className="text-xs tracking-wide uppercase">Verifying Secure Session...</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen onLoginSuccess={handleLoginSuccess} language={settings.language} />;
  }

  if (siteConfig.maintenanceMode && userRole !== 'SUPER_ADMIN') {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-6 bg-gradient-to-br from-[#070B1E] via-[#170C34] to-[#081533] text-[var(--ak-text)]">
        <div className="max-w-md w-full rounded-2xl obsidian-card border border-[var(--ak-gold)]/40 p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center mx-auto text-amber-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
            {isEn ? 'Scheduled Maintenance' : 'पोर्टल रखरखाव (Maintenance Mode)'}
          </h1>
          <p className="text-xs text-[var(--ak-muted)] leading-relaxed">
            {isEn
              ? 'The portal is temporarily undergoing maintenance. Please check back shortly.'
              : 'पोर्टल में आवश्यक तकनीकी सुधार कार्य चल रहा है। कृपया कुछ समय बाद पुनः प्रयास करें।'}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[40px] rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{isEn ? 'Logout' : 'लॉगआउट करें'}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[var(--ak-bg)] text-[var(--ak-text)]">
      {showIntro && (
        <CinematicIntro onComplete={handleCompleteIntro} language={settings.language} />
      )}

      <Header
        activeView={activeView}
        hasKundli={Boolean(activeKundli)}
        activeKundli={activeKundli}
        savedProfiles={savedProfiles}
        language={settings.language}
        liveAnnouncement={liveAnnouncement}
        updateAvailableNotice={updateAvailableNotice}
        userRole={userRole}
        currentUser={currentUser}
        onNavigate={handleNavigateView}
        onSelectProfile={(p) => handleLoadProfile(p, { section: 'overview' })}
        onRefreshUpdate={() => void refreshSiteConfig()}
        onDismissUpdate={dismissUpdateNotice}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      {liveAnnouncement && (
        <div
          className="border-b border-[#C6A15B]/35 px-4 py-2 text-center text-xs font-medium text-[#F3EFE6] no-print"
          style={{ backgroundColor: 'rgba(198,161,91,0.16)' }}
        >
          <span>✦ {liveAnnouncement}</span>
        </div>
      )}

      {updateAvailableNotice && (
        <div className="bg-[#151A28] border-b border-emerald-500/40 px-4 py-2 flex items-center justify-center gap-3 text-xs text-emerald-200 no-print">
          <span>
            {isEn
              ? `Live Portal Updated to v${siteConfig.configVersion}`
              : `नया लाइव अपडेट (v${siteConfig.configVersion}) स्वतः लागू हो गया है`}
          </span>
          <button
            type="button"
            onClick={() => {
              void refreshSiteConfig();
              dismissUpdateNotice();
            }}
            className="inline-flex items-center gap-1 underline font-semibold text-emerald-300 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            {isEn ? 'OK' : 'ठीक है'}
          </button>
        </div>
      )}

      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex no-print" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setIsDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-[#10141F] border-r border-[#C6A15B]/35 p-5 flex flex-col justify-between shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={siteConfig.logoUrl || '/logo.jpg'}
                    alt={siteConfig.siteTitle}
                    className="w-8 h-8 rounded-full object-cover border border-[#C6A15B]"
                  />
                  <span className="text-sm font-bold text-[#E2C285] truncate">
                    {siteConfig.siteTitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label="Close Menu"
                  className="p-1.5 text-gray-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-1.5 text-sm">
                {[
                  { id: 'home' as TopView, label: 'होम (Home Hub)', Icon: Home, visible: true },
                  { id: 'create' as TopView, label: 'नवीन कुंडली / खोलें', Icon: PlusCircle, visible: true },
                  { id: 'panchang_calendar' as TopView, label: 'हिंदू पंचांग, व्रत व मुहूर्त', Icon: Globe, visible: true },
                  { id: 'matching' as TopView, label: 'कुंडली मिलान (36 गुण)', Icon: HeartHandshake, visible: true },
                  { id: 'astro_gyaan' as TopView, label: 'एस्ट्रो-ज्ञान (BPHS FAQ)', Icon: BookOpen, visible: true },
                  { id: 'astro_vaani' as TopView, label: 'AI ज्योतिष गुरु (Jyotish Guru)', Icon: Sparkles, visible: true },
                  { id: 'pramana_ai' as TopView, label: 'प्रमाण AI · सत्यता एवं साक्ष्य', Icon: ShieldCheck, visible: true },
                  { id: 'settings' as TopView, label: 'सेटिंग्स (Settings)', Icon: Settings, visible: true },
                  { id: 'admin' as TopView, label: 'Admin Security Center', Icon: Globe, visible: userRole === 'SUPER_ADMIN' },
                ]
                  .filter((item) => item.visible)
                  .map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setIsDrawerOpen(false);
                        handleNavigateView(id);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition cursor-pointer ${
                        activeView === id
                          ? 'bg-[#C6A15B]/20 text-[#E2C285] font-semibold'
                          : 'text-[#D0D7E2] hover:bg-white/5'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-[#C6A15B]" />
                      <span>{label}</span>
                    </button>
                  ))}
              </nav>

              <div className="pt-2">
                <AstrologerConsultStrip
                  variant="compact"
                  language={settings.language}
                  activeKundli={activeKundli}
                />
              </div>
            </div>

            <div className="text-[11px] text-[#9CA6B8] border-t border-white/10 pt-3">
              Live Portal v{siteConfig.configVersion}
            </div>
          </aside>
        </div>
      )}

      <main className="flex-1">
        {calcError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-red-950/60 border border-red-500/40 text-sm text-red-200"
            >
              {calcError}
            </div>
          </div>
        )}

        {isCalculating && (
          <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center"
          >
            <div className="w-20 h-20 rounded-full border-2 border-[var(--ak-gold)] border-t-transparent animate-spin" />
            <div className="mt-4 text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
              {isEn
                ? 'Computing Swiss Ephemeris Kundli...'
                : 'Swiss Ephemeris से सटीक कुंडली गणना हो रही है...'}
            </div>
            <div className="mt-1 text-xs text-[var(--ak-muted)]">
              {isEn
                ? 'Calculating D1–D81 Vargas, Shadbala, Ashtakvarga & 5-Level Dasha'
                : 'D1–D81 वर्ग चार्ट, षड्बल, अष्टकवर्ग व विम्शोत्तरी दशा तैयार हो रही है'}
            </div>
          </div>
        )}

        {activeView === 'home' && (
          <HomeHub
            activeKundli={activeKundli}
            language={settings.language}
            onNavigateView={handleNavigateView}
            onOpenKundliSection={(sec, ch) => {
              if (sec === 'remedies') setRemedyInitialTab('all');
              handleOpenKundliSection(sec, ch);
            }}
            onOpenPanchang={() => {
              setPanchangTab('today');
              setActiveView('panchang_calendar');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenMuhurat={() => {
              setPanchangTab('muhurat');
              setActiveView('panchang_calendar');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenGemstones={() => {
              setRemedyInitialTab('gemstone');
              handleOpenKundliSection('remedies');
            }}
            onOpenRemedies={() => {
              setRemedyInitialTab('all');
              handleOpenKundliSection('remedies');
            }}
            onOpenProfile={() => setIsAuthModalOpen(true)}
            onOpenPramanaAi={() => handleNavigateView('pramana_ai')}
          />
        )}

        {activeView === 'create' && (
          <BirthDetailsForm
            key="create-new"
            initialTab="new"
            initialDetails={editingDetails}
            defaultAyanamsa={settings.ayanamsa}
            savedProfiles={savedProfiles}
            isSubmitting={isCalculating}
            language={settings.language}
            onSubmit={(details, shouldSave) => void handleGenerateKundli(details, shouldSave)}
            onLoadProfile={(p) => handleLoadProfile(p)}
            onDeleteProfile={(id) => void handleDeleteProfile(id)}
            onNavigateHome={() => handleNavigateView('home')}
            onOpenMenu={() => setIsDrawerOpen(true)}
          />
        )}

        {activeView === 'saved_kundlis' && (
          <BirthDetailsForm
            key="saved-open"
            initialTab="open"
            initialDetails={editingDetails}
            defaultAyanamsa={settings.ayanamsa}
            savedProfiles={savedProfiles}
            isSubmitting={isCalculating}
            language={settings.language}
            onSubmit={(details, shouldSave) => void handleGenerateKundli(details, shouldSave)}
            onLoadProfile={(p) => handleLoadProfile(p)}
            onDeleteProfile={(id) => void handleDeleteProfile(id)}
            onNavigateHome={() => handleNavigateView('home')}
            onOpenMenu={() => setIsDrawerOpen(true)}
          />
        )}

        {activeView === 'kundli' && activeKundli && (
          <KundliDashboard
            kundli={activeKundli}
            activeSection={activeSection}
            initialBookChapter={initialBookChapter}
            initialRemedyTab={remedyInitialTab}
            settings={settings}
            isSaved={Boolean(matchingSavedProfile)}
            onSelectSection={(sec) => {
              if (sec === 'remedies') setRemedyInitialTab('all');
              handleSelectDashboardSection(sec);
            }}
            onSaveProfile={() => void handleSaveCurrent()}
            onDeleteCurrentProfile={() => void handleDeleteCurrent()}
            onEditDetails={handleEditDetails}
            onOpenAstroVaani={() => handleNavigateView('astro_vaani')}
            onAskInAstroVaani={(q) => {
              setPendingVaaniQuestion(q);
              handleNavigateView('astro_vaani');
            }}
            onPdfExported={handlePdfExported}
          />
        )}

        {activeView === 'matching' && (
          <KundliMatchingSection
            savedProfiles={savedProfiles}
            activeBirthDetails={activeKundli?.birthDetails || null}
            language={settings.language}
          />
        )}

        {activeView === 'astro_vaani' && (
          <AstroVaaniSection
            kundli={activeKundli}
            settings={settings}
            savedProfiles={savedProfiles}
            onSelectProfile={(p) => void handleLoadProfileForVaani(p)}
            initialQuestion={pendingVaaniQuestion}
            onClearInitialQuestion={() => setPendingVaaniQuestion(null)}
            onOpenSettings={() => handleNavigateView('settings')}
            onCreateKundli={() => handleNavigateView('create')}
          />
        )}

        {activeView === 'astro_gyaan' && (
          <AstroGyaanSection
            lang={isEn ? 'en' : 'hi'}
            onAskAstroVaani={(q) => {
              setPendingVaaniQuestion(q);
              handleNavigateView('astro_vaani');
            }}
          />
        )}

        {activeView === 'panchang' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12">
            <PanchangSection kundli={activeKundli} language={settings.language} />
          </div>
        )}

        {activeView === 'panchang_calendar' && (
          <PanchangCalendarSection
            kundli={activeKundli}
            savedProfiles={savedProfiles}
            language={settings.language}
            defaultAyanamsa={settings.ayanamsa}
            initialTab={panchangTab}
          />
        )}

        {activeView === 'pdf_library' && (
          <PdfLibrarySection
            activeKundli={activeKundli}
            savedProfiles={savedProfiles}
            recentReports={recentReports}
            language={settings.language}
            onOpenFullReport={() => handleOpenKundliSection('full_report')}
            onOpenPanchangPdf={() => {
              setPanchangTab('monthly');
              setActiveView('panchang_calendar');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onCreateKundli={() => handleNavigateView('create')}
            onLoadProfileForPdf={(p) => handleLoadProfile(p, { section: 'pdf' })}
            onPdfExported={handlePdfExported}
          />
        )}

        {activeView === 'pramana_ai' && (
          <PramanaAiSection
            kundli={activeKundli}
            savedProfiles={savedProfiles}
            language={settings.language}
            onSelectProfile={(p) => void handleLoadProfileForVaani(p)}
            onCreateKundli={() => handleNavigateView('create')}
          />
        )}

        {activeView === 'learn' && <LearnAstrologySection language={settings.language} />}

        {activeView === 'settings' && (
          <SettingsSection
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onReplayIntro={() => setShowIntro(true)}
            savedProfilesCount={savedProfiles.length}
            onClearAllProfiles={() => void handleClearAllProfiles()}
            onOpenAdminPanel={() => handleNavigateView('admin')}
            userRole={userRole}
            currentUser={currentUser}
            onOpenAuth={() => setIsAuthModalOpen(true)}
          />
        )}

        {activeView === 'admin' && userRole === 'SUPER_ADMIN' && (
          <AdminControlPanel currentUser={currentUser} onLogout={handleLogout} />
        )}
      </main>

      <OfflineIndicator language={settings.language} />

      <MobileBottomNav
        activeView={activeView}
        isProfileOpen={isAuthModalOpen}
        language={settings.language}
        onNavigate={handleNavigateView}
        onOpenProfile={() => setIsAuthModalOpen(true)}
      />

      <footer className="border-t border-[var(--ak-border)] bg-[var(--ak-bg-secondary)] py-6 px-4 sm:px-6 lg:px-8 mb-14 lg:mb-0 no-print">
        <div className="max-w-7xl mx-auto space-y-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--ak-muted)]">
            <span>
              ॐ {siteConfig.siteTitle} — Swiss Ephemeris एवं वैदिक ज्योतिष · Live v{siteConfig.configVersion}
            </span>
            <span>सभी जन्म विवरण व व्यक्तिगत डेटा सुरक्षित रहते हैं।</span>
          </div>
          <AstrologerConsultStrip
            variant="footer"
            language={settings.language}
            activeKundli={activeKundli}
          />
        </div>
      </footer>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        onLoginSuccess={handleLoginSuccess}
        onProfileUpdated={(patch) =>
          setCurrentUser((prev) =>
            prev ? { ...prev, name: patch.name, mobile: patch.mobile } : prev
          )
        }
        onLogout={handleLogout}
        onOpenAdminPanel={() => {
          setIsAuthModalOpen(false);
          handleNavigateView('admin');
        }}
        language={settings.language}
      />
    </div>
  );
}
