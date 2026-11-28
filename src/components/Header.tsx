import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Compass,
  Crown,
  LogOut,
  MessageCircle,
  PlusCircle,
  RefreshCw,
  Settings,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { ShareAppButton } from './ShareAppButton';
import { PWAInstallButton } from './PWAInstallButton';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';
import { useSiteConfig } from '../context/SiteConfigContext';
import type { KundliResult, SavedKundliProfile } from '../types/kundli';

export type TopView =
  | 'home'
  | 'create'
  | 'saved_kundlis'
  | 'kundli'
  | 'matching'
  | 'astro_vaani'
  | 'astro_gyaan'
  | 'panchang'
  | 'panchang_calendar'
  | 'pdf_library'
  | 'pramana_ai'
  | 'learn'
  | 'settings'
  | 'admin';

export type DashboardSection =
  | 'overview'
  | 'charts'
  | 'divisional'
  | 'sudarshan'
  | 'planets'
  | 'ashtakvarga'
  | 'dasha'
  | 'yogas'
  | 'transits'
  | 'panchang'
  | 'panchang_calendar'
  | 'lifebook'
  | 'remedies'
  | 'ai'
  | 'pramana_ai'
  | 'transparency'
  | 'full_report'
  | 'pdf';

interface HeaderProps {
  activeView: TopView;
  hasKundli: boolean;
  activeKundli?: KundliResult | null;
  savedProfiles?: SavedKundliProfile[];
  language: 'hi-IN' | 'en-IN';
  liveAnnouncement?: string;
  updateAvailableNotice?: boolean;
  onNavigate: (view: TopView) => void;
  onSelectProfile?: (profile: SavedKundliProfile) => void;
  onRefreshUpdate?: () => void;
  onDismissUpdate?: () => void;
  userRole?: 'SUPER_ADMIN' | 'NORMAL_USER';
  currentUser?: { email: string; role: 'SUPER_ADMIN' | 'NORMAL_USER' } | null;
  onOpenAuth?: () => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  hasKundli,
  activeKundli,
  savedProfiles = [],
  language,
  liveAnnouncement = '',
  updateAvailableNotice = false,
  onNavigate,
  onSelectProfile,
  onRefreshUpdate,
  onDismissUpdate,
  userRole = 'NORMAL_USER',
  currentUser = null,
  onOpenAuth,
  onLogout,
}) => {
  const { siteConfig } = useSiteConfig();
  const isEn = language.startsWith('en');
  const toggles = siteConfig.featureToggles;

  const [openMenu, setOpenMenu] = useState<'notifications' | 'profile' | 'consult' | null>(null);
  const [notifSeenVersion, setNotifSeenVersion] = useState<number>(0);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: PointerEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openMenu]);

  const hasUnreadNotif =
    (Boolean(liveAnnouncement) || updateAvailableNotice) &&
    notifSeenVersion < siteConfig.configVersion;

  const navItems: { id: TopView; label: string; visible: boolean }[] = [
    { id: 'home', label: isEn ? 'Home' : 'होम', visible: true },
    { id: hasKundli ? 'kundli' : 'create', label: isEn ? 'My Kundli' : 'मेरी कुंडली', visible: true },
    { id: 'pramana_ai', label: isEn ? 'Pramana AI' : 'प्रमाण AI', visible: true },
    { id: 'panchang_calendar', label: isEn ? 'Panchang' : 'पंचांग', visible: toggles.panchangCalendar },
    { id: 'pdf_library', label: isEn ? 'PDF Library' : 'PDF लाइब्रेरी', visible: true },
    { id: 'matching', label: isEn ? 'Matching' : 'कुंडली मिलान', visible: toggles.kundliMatching },
    { id: 'astro_gyaan', label: isEn ? 'Astro-Gyaan' : 'एस्ट्रो-ज्ञान', visible: toggles.astroGyaan },
    { id: 'astro_vaani', label: isEn ? 'AI Jyotish Guru' : 'ज्योतिष गुरु AI', visible: toggles.aiVaani },
    { id: 'admin', label: isEn ? 'Admin Control' : 'एडमिन नियंत्रण', visible: userRole === 'SUPER_ADMIN' },
  ];

  const toggleMenu = (target: 'notifications' | 'profile' | 'consult') => {
    if (target === 'notifications') {
      setNotifSeenVersion(siteConfig.configVersion);
    }
    setOpenMenu((prev) => (prev === target ? null : target));
  };

  return (
    <header
      ref={menuWrapRef}
      className="sticky top-0 z-40 bg-[var(--ak-bg)]/94 backdrop-blur-md border-b border-[var(--ak-border)] pt-[env(safe-area-inset-top)] no-print"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-[52px] sm:h-16 flex items-center justify-between gap-2 lg:gap-6">
        {/* Zone 1: Apni Kundli Logo + Application Name */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setOpenMenu(null);
            onNavigate('home');
          }}
          className="flex items-center gap-2.5 min-w-0 font-display text-base sm:text-xl font-bold tracking-tight text-[var(--ak-text)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A15B]"
        >
          <img
            src={siteConfig.logoUrl || '/logo.jpg'}
            alt={siteConfig.siteTitle}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border shrink-0 shadow-[0_0_12px_rgba(198,161,91,0.28)]"
            style={{ borderColor: siteConfig.accentColor || '#C6A15B' }}
          />
          <span className="max-w-[175px] sm:max-w-[260px] lg:max-w-none truncate">
            <span className="mr-1" style={{ color: siteConfig.accentColor || '#C6A15B' }}>ॐ</span>
            {siteConfig.siteTitle}
          </span>
        </a>

        {/* Zone 2: Desktop Single-Line Navigation Links (Hidden on Mobile/Tablet < lg) */}
        <nav
          aria-label={isEn ? 'Primary Navigation' : 'मुख्य नेविगेशन'}
          className="hidden lg:flex items-center gap-3.5 xl:gap-5"
        >
          {navItems
            .filter((n) => n.visible)
            .map((item) => {
              const isActive =
                activeView === item.id ||
                (item.id === 'kundli' && activeView === 'kundli') ||
                (item.id === 'create' && activeView === 'create' && !hasKundli);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigate(item.id);
                  }}
                  className={`py-2 text-xs xl:text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A15B] ${
                    isActive
                      ? 'text-[var(--ak-gold-champagne)] border-[var(--ak-gold)]'
                      : 'text-[var(--ak-muted)] border-transparent hover:text-[var(--ak-text)] hover:border-[var(--ak-border)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
        </nav>

        {/* Zone 3: Compact Mobile Icons (WhatsApp Consult, Notification, Settings, Profile) + Desktop Utility Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Direct Talk to Astrologer WhatsApp Button */}
          <button
            type="button"
            onClick={() => toggleMenu('consult')}
            aria-label={isEn ? 'Talk to Astrologer on WhatsApp' : 'ज्योतिषी से WhatsApp बात करें'}
            aria-expanded={openMenu === 'consult'}
            title={isEn ? 'Talk to Astrologer (WhatsApp)' : 'आचार्य जी से WhatsApp बात करें'}
            className={`min-h-[44px] min-w-[44px] lg:min-h-[40px] lg:px-3 rounded-xl border transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0 ${
              openMenu === 'consult'
                ? 'border-emerald-400 bg-emerald-600 text-white'
                : 'border-emerald-500/45 bg-emerald-600/15 text-emerald-300 hover:bg-emerald-600/25'
            }`}
          >
            <MessageCircle className="w-[18px] h-[18px] shrink-0" />
            <span className="hidden xl:inline text-xs font-bold whitespace-nowrap">
              {isEn ? 'Talk' : 'बात करें'}
            </span>
          </button>

          {/* Notification Bell */}
          <button
            type="button"
            onClick={() => toggleMenu('notifications')}
            aria-label={isEn ? 'Notifications' : 'सूचनाएँ'}
            aria-expanded={openMenu === 'notifications'}
            title={isEn ? 'Notifications' : 'सूचनाएँ'}
            className={`relative min-h-[44px] min-w-[44px] lg:min-h-[40px] lg:min-w-[40px] rounded-xl border transition-colors flex items-center justify-center cursor-pointer shrink-0 ${
              openMenu === 'notifications'
                ? 'border-[var(--ak-gold)] text-[var(--ak-gold-champagne)] bg-[var(--ak-card-elevated)]'
                : 'obsidian-btn-outline'
            }`}
          >
            <Bell className="w-[18px] h-[18px] text-[var(--ak-gold)]" />
            {hasUnreadNotif && (
              <span
                aria-hidden="true"
                className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[var(--ak-gold-champagne)]"
              />
            )}
          </button>

          {/* Settings Button */}
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onNavigate('settings');
            }}
            aria-label={isEn ? 'Settings' : 'सेटिंग्स'}
            title={isEn ? 'Settings' : 'सेटिंग्स'}
            className={`min-h-[44px] min-w-[44px] lg:min-h-[40px] lg:min-w-[40px] rounded-xl border transition-colors flex items-center justify-center cursor-pointer shrink-0 ${
              activeView === 'settings' || activeView === 'admin'
                ? 'border-[var(--ak-gold)] text-[var(--ak-gold-champagne)] bg-[var(--ak-card-elevated)]'
                : 'obsidian-btn-outline'
            }`}
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>

          {/* Profile Switcher Icon */}
          <button
            type="button"
            onClick={() => toggleMenu('profile')}
            aria-label={isEn ? 'Kundli Profile' : 'प्रोफ़ाइल व कुंडली'}
            aria-expanded={openMenu === 'profile'}
            title={isEn ? 'Kundli Profiles' : 'मेरी प्रोफ़ाइल व कुंडलियाँ'}
            className={`min-h-[44px] min-w-[44px] lg:min-h-[40px] lg:min-w-[40px] rounded-xl border transition-colors flex items-center justify-center cursor-pointer shrink-0 ${
              openMenu === 'profile' || activeView === 'kundli'
                ? 'border-[var(--ak-gold)] text-[var(--ak-gold-champagne)] bg-[var(--ak-card-elevated)]'
                : 'obsidian-btn-outline'
            }`}
          >
            <User className="w-[18px] h-[18px] text-[var(--ak-gold-champagne)]" />
          </button>

          {/* Desktop-only Share, Install & Primary CTA (hidden on mobile to keep header clean & native) */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="header" language={language} />
            <ShareAppButton variant="header" language={language} />
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('create');
              }}
              className="min-h-[40px] px-4 py-2 text-sm rounded-xl obsidian-btn-gold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8D19A]"
            >
              {isEn ? 'New Kundli' : 'नई कुंडली'}
            </button>
          </div>
        </div>
      </div>

      {/* Direct WhatsApp Astrologer Consultation Dropdown / Mobile Sheet */}
      {openMenu === 'consult' && (
        <div
          role="dialog"
          aria-label={isEn ? 'Talk to Astrologer on WhatsApp' : 'आचार्य जी से WhatsApp परामर्श'}
          className="fixed lg:absolute left-3 right-3 lg:left-auto lg:right-6 top-[calc(56px+env(safe-area-inset-top))] lg:top-full lg:mt-2 lg:w-[400px] z-50 rounded-2xl obsidian-card p-4 shadow-2xl space-y-3"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[var(--ak-border)]">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
              <MessageCircle className="w-4 h-4 text-emerald-400" />
              <span>
                {isEn ? 'Talk to Astrologer · WhatsApp' : 'ज्योतिषी से सीधी WhatsApp बात'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpenMenu(null)}
              aria-label={isEn ? 'Close' : 'बंद करें'}
              className="min-h-[36px] min-w-[36px] rounded-lg obsidian-btn-outline flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <AstrologerConsultStrip
            variant="compact"
            language={language}
            activeKundli={activeKundli}
          />
        </div>
      )}

      {/* Interactive Notifications Dropdown / Mobile Sheet */}
      {openMenu === 'notifications' && (
        <div
          role="dialog"
          aria-label={isEn ? 'Notifications' : 'सूचना केंद्र'}
          className="fixed lg:absolute left-3 right-3 lg:left-auto lg:right-6 top-[calc(56px+env(safe-area-inset-top))] lg:top-full lg:mt-2 lg:w-96 z-50 rounded-2xl obsidian-card p-4 shadow-2xl space-y-3"
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-[var(--ak-border)]">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--ak-gold-champagne)]">
              <Bell className="w-4 h-4 text-[var(--ak-gold)]" />
              <span>{isEn ? 'Notifications & Alerts' : 'सूचनाएँ एवं दैनिक अलर्ट'}</span>
            </div>
            <button
              type="button"
              onClick={() => setOpenMenu(null)}
              aria-label={isEn ? 'Close' : 'बंद करें'}
              className="min-h-[36px] min-w-[36px] rounded-lg obsidian-btn-outline flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            {liveAnnouncement ? (
              <div className="obsidian-surface-sub rounded-xl p-3 space-y-1">
                <div className="font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? 'Portal Announcement' : 'विशेष ज्योतिष सूचना'}
                </div>
                <p className="text-[var(--ak-text)] leading-relaxed">{liveAnnouncement}</p>
              </div>
            ) : null}

            {updateAvailableNotice ? (
              <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-emerald-400">
                    {isEn ? `Update Available (v${siteConfig.configVersion})` : `नया अपडेट उपलब्ध (v${siteConfig.configVersion})`}
                  </div>
                  <div className="text-[var(--ak-muted)]">
                    {isEn ? 'Tap to sync latest configuration' : 'नवीनतम सेटिंग्स लागू करें'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRefreshUpdate?.();
                    onDismissUpdate?.();
                    setOpenMenu(null);
                  }}
                  className="min-h-[36px] px-3 rounded-lg obsidian-btn-gold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Sync' : 'अपडेट'}</span>
                </button>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('panchang_calendar');
              }}
              className="w-full text-left obsidian-surface-sub rounded-xl p-3 hover:border-[var(--ak-gold)] transition-colors flex items-start gap-2.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[var(--ak-gold)] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[var(--ak-text)]">
                  {isEn ? "Today's Panchang, Rahu Kaal & Vrats" : 'आज का पंचांग, राहुकाल व व्रत देखें'}
                </div>
                <div className="text-[var(--ak-muted)] mt-0.5">
                  {isEn
                    ? 'Live Swiss Ephemeris Tithi, Nakshatra & Muhurat timings.'
                    : 'Swiss Ephemeris से आज की तिथि, नक्षत्र व शुभ मुहूर्त देखें।'}
                </div>
              </div>
            </button>

            <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--ak-muted)]">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  {isEn ? `Swiss Ephemeris · Live v${siteConfig.configVersion}` : `Swiss Ephemeris · लाइव v${siteConfig.configVersion}`}
                </span>
              </span>
              {toggles.astroGyaan && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigate('astro_gyaan');
                  }}
                  className="text-[var(--ak-gold-champagne)] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>{isEn ? 'Astro-Gyaan' : 'एस्ट्रो-ज्ञान'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Profile Switcher Dropdown / Mobile Sheet */}
      {openMenu === 'profile' && (
        <div
          role="dialog"
          aria-label={isEn ? 'Profile Switcher' : 'कुंडली प्रोफ़ाइल'}
          className="fixed lg:absolute left-3 right-3 lg:left-auto lg:right-6 top-[calc(56px+env(safe-area-inset-top))] lg:top-full lg:mt-2 lg:w-96 z-50 rounded-2xl obsidian-card p-4 shadow-2xl space-y-3"
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-[var(--ak-border)]">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--ak-gold-champagne)]">
              <User className="w-4 h-4 text-[var(--ak-gold)]" />
              <span>{isEn ? 'My Kundli Profile' : 'मेरी कुंडली प्रोफ़ाइल'}</span>
            </div>
            <button
              type="button"
              onClick={() => setOpenMenu(null)}
              aria-label={isEn ? 'Close' : 'बंद करें'}
              className="min-h-[36px] min-w-[36px] rounded-lg obsidian-btn-outline flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Account Status Card */}
          <div className="obsidian-surface-sub rounded-xl p-2.5 border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-[var(--ak-text)] font-semibold truncate">
                {currentUser?.role === 'SUPER_ADMIN' ? (
                  <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                ) : (
                  <Shield className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                )}
                <span className="truncate">
                  {currentUser ? currentUser.email : isEn ? 'Guest Mode' : 'अतिथि मोड'}
                </span>
              </div>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  currentUser?.role === 'SUPER_ADMIN'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                }`}
              >
                {currentUser?.role || 'NORMAL_USER'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {currentUser?.role === 'SUPER_ADMIN' && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigate('admin');
                  }}
                  className="flex-1 py-1.5 px-2 rounded-lg obsidian-btn-gold text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Crown className="w-3 h-3" />
                  <span>{isEn ? 'Admin Panel' : 'एडमिन पैनल'}</span>
                </button>
              )}
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onLogout?.();
                  }}
                  className="py-1.5 px-2.5 rounded-lg border border-rose-500/30 bg-rose-950/20 text-rose-300 hover:bg-rose-900/40 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>{isEn ? 'Logout' : 'लॉगआउट'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenAuth?.();
                  }}
                  className="w-full py-1.5 px-2 rounded-lg obsidian-btn-gold text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <User className="w-3 h-3" />
                  <span>{isEn ? 'Login / Switch Account' : 'लॉगिन / खाता बदलें'}</span>
                </button>
              )}
            </div>
          </div>

          {activeKundli ? (
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('kundli');
              }}
              className="w-full text-left obsidian-surface-sub rounded-xl p-3 border-[var(--ak-gold)]/60 space-y-1 cursor-pointer hover:border-[var(--ak-gold)]"
            >
              <div className="text-[11px] font-semibold text-[var(--ak-gold)]">
                {isEn ? 'Active Kundli' : 'सक्रिय कुंडली'}
              </div>
              <div className="text-sm font-bold text-[var(--ak-gold-champagne)] truncate">
                {activeKundli.birthDetails.name}
              </div>
              <div className="text-xs text-[var(--ak-muted)] tabular-nums truncate">
                {activeKundli.ascendant.rashiNameHi} लग्न · {activeKundli.moonSignInfo.nakshatraNameHi} · {activeKundli.birthDetails.date}
              </div>
            </button>
          ) : (
            <div className="obsidian-surface-sub rounded-xl p-3 text-xs text-[var(--ak-muted)]">
              {isEn
                ? 'No active Kundli loaded. Select a saved profile or create a new chart.'
                : 'अभी कोई कुंडली सक्रिय नहीं है। नीचे से सुरक्षित कुंडली चुनें या नई बनाएँ।'}
            </div>
          )}

          {savedProfiles.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--ak-muted)]">
                {isEn ? `Saved Profiles (${savedProfiles.length})` : `सुरक्षित प्रोफ़ाइल (${savedProfiles.length})`}
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-0.5">
                {savedProfiles.slice(0, 6).map((prof) => (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onSelectProfile?.(prof);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl obsidian-btn-outline flex items-center justify-between gap-2 text-xs cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--ak-text)] truncate">
                        {prof.birthDetails.name}
                      </div>
                      <div className="text-[11px] text-[var(--ak-muted)] tabular-nums truncate">
                        {prof.birthDetails.date} · {prof.birthDetails.city.nameHi}
                      </div>
                    </div>
                    <Compass className="w-4 h-4 text-[var(--ak-gold)] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('create');
              }}
              className="min-h-[42px] px-3 rounded-xl obsidian-btn-gold text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isEn ? 'New Kundli' : 'नई कुंडली'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('pdf_library');
              }}
              className="min-h-[42px] px-3 rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>{isEn ? 'PDF Library' : 'PDF लाइब्रेरी'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
