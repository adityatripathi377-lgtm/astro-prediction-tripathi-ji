import React, { useState } from 'react';
import {
  Bell,
  Check,
  Compass,
  Globe,
  Mic,
  Moon,
  Orbit,
  Palette,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  User,
  Volume2,
} from 'lucide-react';
import { DEFAULT_APP_SETTINGS, clearChatHistory } from '../lib/settingsStore';
import { useSiteConfig } from '../context/SiteConfigContext';
import { PWAInstallButton } from './PWAInstallButton';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';
import type { AppSettings, AyanamsaCode } from '../types/kundli';

interface SettingsSectionProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onReplayIntro: () => void;
  savedProfilesCount: number;
  onClearAllProfiles: () => void;
  onOpenAdminPanel?: () => void;
  userRole?: 'SUPER_ADMIN' | 'NORMAL_USER';
  currentUser?: { email: string; role: 'SUPER_ADMIN' | 'NORMAL_USER' } | null;
  onOpenAuth?: () => void;
}

type ControlGroupTab = 'all' | 'appearance' | 'voice_ai' | 'jyotish_privacy';

const AYANAMSA_OPTIONS: { code: AyanamsaCode; labelHi: string; labelEn: string }[] = [
  { code: 'LAHIRI', labelHi: 'लाहिड़ी (चित्रा पक्ष) — मानक', labelEn: 'Lahiri (Chitrapaksha) — Standard' },
  { code: 'KP', labelHi: 'कृष्णमूर्ति पद्धति (KP)', labelEn: 'KP (Krishnamurti)' },
  { code: 'RAMAN', labelHi: 'बी.वी. रमण', labelEn: 'B.V. Raman' },
  { code: 'FAGAN_BRADLEY', labelHi: 'फैगन-ब्रैडली', labelEn: 'Fagan-Bradley' },
  { code: 'YUKTESHWAR', labelHi: 'श्री युक्तेश्वर', labelEn: 'Sri Yukteshwar' },
  { code: 'TRUE_CITRA', labelHi: 'ट्रू चित्रा', labelEn: 'True Citra' },
];

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  settings,
  onUpdateSettings,
  onReplayIntro,
  savedProfilesCount,
  onClearAllProfiles,
  onOpenAdminPanel,
  userRole = 'NORMAL_USER',
  currentUser = null,
  onOpenAuth,
}) => {
  const { siteConfig } = useSiteConfig();
  const isEn = settings.language.startsWith('en');
  const [activeTab, setActiveTab] = useState<ControlGroupTab>('all');
  const [micStatus, setMicStatus] = useState<string | null>(null);
  const [voiceTestStatus, setVoiceTestStatus] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmClearData, setConfirmClearData] = useState(false);

  const patch = (partial: Partial<AppSettings>) => {
    onUpdateSettings({ ...settings, ...partial });
    setStatusMessage(isEn ? 'Settings saved automatically.' : 'सेटिंग्स स्वतः सुरक्षित हो गईं।');
  };

  const handleTestVoice = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoiceTestStatus(
        isEn
          ? 'Speech synthesis is not supported on this browser.'
          : 'इस ब्राउज़र में टेक्स्ट-टू-स्पीच उपलब्ध नहीं है।'
      );
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const text = isEn
        ? 'Namaste! I am Astro Vaani AI, your Vedic astrology guide in Apni Kundli.'
        : 'नमस्ते! मैं एस्ट्रो वाणी एआई हूँ, अपनी कुंडली में आपका वैदिक ज्योतिष मार्गदर्शक।';
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = settings.language;
      utterance.rate = settings.speed;
      utterance.volume = settings.volume;
      const voices = window.speechSynthesis.getVoices();
      const langPrefix = settings.language.slice(0, 2);
      const matchingVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
      if (matchingVoices.length > 0) {
        const maleMatch = matchingVoices.find((v) =>
          /male|prabhat|madhur|rishi|daniel|david/i.test(v.name)
        );
        const femaleMatch = matchingVoices.find((v) =>
          /female|swara|heera|kalpana|lekha|samantha|zira/i.test(v.name)
        );
        utterance.voice =
          (settings.voice === 'male' ? maleMatch : femaleMatch) || matchingVoices[0];
      }
      window.speechSynthesis.speak(utterance);
      setVoiceTestStatus(isEn ? 'Playing voice sample...' : 'आवाज़ का परीक्षण चल रहा है...');
    } catch {
      setVoiceTestStatus(isEn ? 'Could not play voice test.' : 'आवाज़ चलाने में समस्या आई।');
    }
  };

  const handleCheckMic = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicStatus(
        isEn
          ? 'Microphone API unavailable in this browser.'
          : 'इस ब्राउज़र में माइक्रोफ़ोन API समर्थित नहीं है।'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicStatus(
        isEn ? 'Microphone permission granted and ready.' : 'माइक्रोफ़ोन अनुमति सक्रिय और तैयार है।'
      );
    } catch {
      setMicStatus(
        isEn
          ? 'Microphone access was denied. Please enable it in browser settings.'
          : 'माइक्रोफ़ोन अनुमति अस्वीकृत है। कृपया ब्राउज़र सेटिंग्स से अनुमति दें।'
      );
    }
  };

  const handleClearChats = () => {
    clearChatHistory();
    setStatusMessage(
      isEn ? 'Astro Vaani chat history cleared.' : 'Astro Vaani चैट इतिहास साफ कर दिया गया।'
    );
  };

  const handleResetSettings = () => {
    onUpdateSettings(DEFAULT_APP_SETTINGS);
    setStatusMessage(
      isEn ? 'All settings restored to Royal defaults.' : 'सभी सेटिंग्स डिफ़ॉल्ट रूप में रीसेट हो गईं।'
    );
  };

  const glassCard =
    'rounded-2xl border border-[#D4AF37]/30 bg-[#0D1333]/75 backdrop-blur-xl shadow-[0_16px_44px_rgba(3,5,20,0.6),inset_0_1px_0_rgba(243,211,122,0.12)] transition-transform duration-200';
  const subGlass =
    'rounded-xl border border-[#D4AF37]/20 bg-[#141A42]/65 backdrop-blur-md';
  const btnActive =
    'bg-gradient-to-r from-[#D4AF37] to-[#B78928] text-[#090B1C] font-bold border border-[#F3D37A]/70 shadow-[0_6px_20px_rgba(212,175,55,0.28)] transition-transform duration-150 active:scale-[0.98]';
  const btnIdle =
    'bg-[#13193E]/80 text-[#E5E9FA] border border-[#D4AF37]/25 hover:border-[#D4AF37]/65 hover:text-[#F3D37A] transition-colors duration-150';

  const showAppearance = activeTab === 'all' || activeTab === 'appearance';
  const showVoiceAi = activeTab === 'all' || activeTab === 'voice_ai';
  const showJyotishPrivacy = activeTab === 'all' || activeTab === 'jyotish_privacy';

  return (
    <div className="relative min-h-[calc(100dvh-4rem)] overflow-hidden bg-gradient-to-br from-[#070B1E] via-[#170C34] to-[#081533] text-[#F7F1E5]">
      {/* Cosmic Midnight & Purple Radial Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 48% at 15% 12%, rgba(124, 58, 237, 0.22), transparent 65%), radial-gradient(ellipse 58% 46% at 86% 18%, rgba(212, 175, 55, 0.14), transparent 62%), radial-gradient(circle at 50% 92%, rgba(30, 64, 175, 0.22), transparent 65%)',
        }}
      />

      {/* Subtle Rotating Celestial Astrolabe Ring Ornament */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-[-80px] w-[420px] h-[420px] opacity-20"
      >
        <svg viewBox="0 0 300 300" className="w-full h-full animate-slow-orbit">
          <circle cx="150" cy="150" r="142" fill="none" stroke="#D4AF37" strokeWidth="0.9" strokeDasharray="4 6" />
          <circle cx="150" cy="150" r="110" fill="none" stroke="#A78BFA" strokeWidth="0.8" />
          <circle cx="150" cy="150" r="76" fill="none" stroke="#F3D37A" strokeWidth="0.8" strokeDasharray="2 5" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={150 + 76 * Math.cos(rad)}
                y1={150 + 76 * Math.sin(rad)}
                x2={150 + 142 * Math.cos(rad)}
                y2={150 + 142 * Math.sin(rad)}
                stroke="#D4AF37"
                strokeWidth="0.7"
              />
            );
          })}
        </svg>
      </div>

      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 pb-24 lg:pb-14 space-y-6">
        {/* Astro Control Center Header Banner */}
        <header className={`${glassCard} p-5 sm:p-7`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#23144D] to-[#0D1A42] flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(212,175,55,0.2)]">
                <Orbit className="w-6 h-6 sm:w-7 sm:h-7 text-[#F3D37A] animate-reverse-orbit" />
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold tracking-wide text-[#F3D37A]">
                  {isEn ? 'Apni Kundli · Astro Control Center' : 'अपनी कुंडली · एस्ट्रो कंट्रोल सेंटर'}
                </div>
                <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F8F5EC] text-balance">
                  {isEn ? 'Cosmic Command & Preferences' : 'सेटिंग्स एवं ज्योतिष नियंत्रण कक्ष'}
                </h1>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#C3C9E4] tabular-nums">
                  <span>{settings.language === 'hi-IN' ? 'हिंदी' : 'English'}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {settings.ayanamsa}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {settings.chartStyle === 'north'
                      ? isEn ? 'North Indian' : 'उत्तर भारतीय'
                      : settings.chartStyle === 'south'
                      ? isEn ? 'South Indian' : 'दक्षिण भारतीय'
                      : isEn ? 'East Indian' : 'पूर्वी भारतीय'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isEn ? `Voice ${settings.speed.toFixed(2)}x` : `वॉइस ${settings.speed.toFixed(2)}x`}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {onOpenAdminPanel && userRole === 'SUPER_ADMIN' ? (
                <button
                  type="button"
                  onClick={onOpenAdminPanel}
                  className="min-h-[42px] px-4 py-2 rounded-xl text-xs flex items-center gap-2 cursor-pointer whitespace-nowrap bg-gradient-to-r from-[#D4AF37] to-[#B78928] text-[#090B1C] font-bold border border-[#F3D37A]/70 shadow-lg"
                >
                  <Globe className="w-4 h-4" />
                  <span>
                    {isEn
                      ? `Live Admin Panel (v${siteConfig.configVersion})`
                      : `एडमिन लाइव अपडेट (v${siteConfig.configVersion})`}
                  </span>
                </button>
              ) : (
                onOpenAuth && (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap ${btnIdle}`}
                  >
                    <User className="w-4 h-4 text-[#F3D37A]" />
                    <span>
                      {currentUser
                        ? isEn
                          ? `Account (${currentUser.email.split('@')[0]})`
                          : `खाता (${currentUser.email.split('@')[0]})`
                        : isEn
                        ? 'Login / Account'
                        : 'लॉगिन / खाता'}
                    </span>
                  </button>
                )
              )}

              <PWAInstallButton variant="card" language={settings.language} />

              <button
                type="button"
                onClick={onReplayIntro}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap ${btnIdle}`}
              >
                <Sparkles className="w-4 h-4 text-[#F3D37A]" />
                <span>{isEn ? 'Replay Intro' : 'सिनेमैटिक इंट्रो देखें'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetSettings}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${btnIdle}`}
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#F3D37A]" />
                <span>{isEn ? 'Reset Defaults' : 'डिफ़ॉल्ट रीसेट'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Subsystem Tabs */}
          <div className="mt-5 pt-4 border-t border-[#D4AF37]/20 flex items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                { id: 'all', hi: 'सभी नियंत्रण (All)', en: 'All Controls', Icon: Sliders },
                { id: 'appearance', hi: 'थीम व भाषा', en: 'Appearance & Theme', Icon: Palette },
                { id: 'voice_ai', hi: 'Astro Vaani वॉइस व AI', en: 'Voice & AI', Icon: Volume2 },
                { id: 'jyotish_privacy', hi: 'कुंडली गणना व डेटा', en: 'Jyotish & Privacy', Icon: Compass },
              ] as const
            ).map(({ id, hi, en, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                    active ? btnActive : btnIdle
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{isEn ? en : hi}</span>
                </button>
              );
            })}
          </div>
        </header>

        {statusMessage && (
          <div
            role="status"
            className="rounded-xl border border-emerald-400/35 bg-emerald-950/45 backdrop-blur-md px-4 py-3 text-xs sm:text-sm text-emerald-200 flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {userRole === 'SUPER_ADMIN' && (
          <div className={`${glassCard} p-5 sm:p-6 space-y-4`}>
            <div className="flex items-center justify-between pb-3 border-b border-[#D4AF37]/25">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/40 bg-[#23144D] flex items-center justify-center text-[#F3D37A]">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-display font-bold text-[#F3D37A]">
                    {isEn ? 'Owner Super Admin Management Modules' : 'ओनर सुपर एडमिन प्रबंधन मॉड्यूल'}
                  </h2>
                  <p className="text-xs text-[#B9C1E0]">
                    {isEn
                      ? `Exclusive owner security controls active${currentUser?.email ? ` (${currentUser.email})` : ''}`
                      : 'अधिकृत ओनर अनुमतियाँ सक्रिय'}
                  </p>
                </div>
              </div>
              {onOpenAdminPanel && (
                <button
                  type="button"
                  onClick={onOpenAdminPanel}
                  className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37] text-[#090B1C] font-bold text-xs hover:bg-[#E5C168] cursor-pointer"
                >
                  {isEn ? 'Open Control Panel →' : 'कंट्रोल पैनल खोलें →'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 text-xs">
              {[
                { hi: 'एडमिन डैशबोर्ड', en: 'Admin Dashboard' },
                { hi: 'यूजर प्रबंधन', en: 'User Management' },
                { hi: 'AI कंट्रोल सेंटर', en: 'AI Control Center' },
                { hi: 'पंचांग प्रबंधन', en: 'Panchang Management' },
                { hi: 'मुहूर्त प्रबंधन', en: 'Muhurat Management' },
                { hi: 'PDF लाइब्रेरी प्रबंधन', en: 'PDF Library Management' },
                { hi: 'नोटिफिकेशन प्रबंधन', en: 'Notification Management' },
                { hi: 'एनालिटिक्स व रिपोर्ट्स', en: 'Analytics and Reports' },
                { hi: 'ऐप सेटिंग्स नियंत्रण', en: 'App Settings Control' },
                { hi: 'सुरक्षा व ऑडिट लॉग्स', en: 'Security and Audit Logs' },
                { hi: 'बैकअप व रीस्टोर', en: 'Backup and Restore' },
                { hi: 'फीचर एक्सेस कंट्रोल', en: 'Feature Access Control' },
              ].map((mod, idx) => (
                <div key={idx} className={`p-3 rounded-xl ${subGlass} flex items-center gap-2`}>
                  <Check className="w-3.5 h-3.5 text-[#F3D37A] shrink-0" />
                  <span className="font-medium text-[#F7F1E5] truncate">{isEn ? mod.en : mod.hi}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PANEL 1: Language & Visual Appearance */}
        {showAppearance && (
          <div className={`${glassCard} p-5 sm:p-6 space-y-5`}>
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#D4AF37]/20">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/35 bg-[#1B1345] flex items-center justify-center shrink-0">
                  <Sun className="w-4 h-4 text-[#F3D37A]" />
                </div>
                <div>
                  <h2 className="text-lg font-display font-bold text-[#F3D37A]">
                    {isEn ? 'Language & Cosmic Appearance' : 'भाषा एवं विज़ुअल थीम (Appearance)'}
                  </h2>
                  <p className="text-xs text-[#B9C1E0]">
                    {isEn ? 'Controls interface language, global theme and motion.' : 'पूरे ऐप की भाषा, थीम और एनीमेशन गति को नियंत्रित करें।'}
                  </p>
                </div>
              </div>
              <Moon className="w-4 h-4 text-[#A78BFA] hidden sm:block" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <div className="text-xs font-semibold text-[#C3C9E4] mb-2">
                  {isEn ? 'App & Voice Language' : 'ऐप व वॉइस भाषा'}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => patch({ language: 'hi-IN' })}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                      settings.language === 'hi-IN' ? btnActive : btnIdle
                    }`}
                  >
                    हिंदी (Hindi)
                  </button>
                  <button
                    type="button"
                    onClick={() => patch({ language: 'en-IN' })}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                      settings.language === 'en-IN' ? btnActive : btnIdle
                    }`}
                  >
                    English (India)
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#C3C9E4] mb-2">
                  {isEn ? 'Global App Theme' : 'ऐप डिज़ाइन थीम'}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'royal', label: isEn ? 'Obsidian' : 'रॉयल ब्लैक' },
                      { id: 'dark', label: isEn ? 'Cosmic Blue' : 'कॉस्मिक ब्लू' },
                      { id: 'light', label: isEn ? 'Parchment' : 'क्लासिक लाइट' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => patch({ theme: t.id })}
                      className={`min-h-[44px] px-2.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        settings.theme === t.id ? btnActive : btnIdle
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[#D4AF37]/15">
              <label className={`flex items-center justify-between gap-3 p-3.5 cursor-pointer ${subGlass}`}>
                <span className="text-xs sm:text-sm font-medium text-[#F7F1E5]">
                  {isEn ? 'Cosmic Animations' : 'कॉस्मिक एनीमेशन'}
                </span>
                <input
                  type="checkbox"
                  checked={settings.animations}
                  onChange={(e) => patch({ animations: e.target.checked })}
                  className="w-4 h-4 accent-[#D4AF37]"
                />
              </label>

              <div className={`p-3.5 flex items-center justify-between gap-2 ${subGlass}`}>
                <span className="text-xs sm:text-sm font-medium text-[#F7F1E5]">
                  {isEn ? 'Text Size' : 'फ़ॉन्ट आकार'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => patch({ fontSize: 'normal' })}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      settings.fontSize === 'normal' ? btnActive : btnIdle
                    }`}
                  >
                    {isEn ? 'Normal' : 'सामान्य'}
                  </button>
                  <button
                    type="button"
                    onClick={() => patch({ fontSize: 'large' })}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      settings.fontSize === 'large' ? btnActive : btnIdle
                    }`}
                  >
                    {isEn ? 'Large' : 'बड़ा'}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={onReplayIntro}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${btnIdle}`}
              >
                <Sparkles className="w-4 h-4 text-[#F3D37A]" />
                <span>{isEn ? 'Replay Opening Intro' : 'सिनेमैटिक इंट्रो पुनः देखें'}</span>
              </button>
            </div>
          </div>
        )}

        {/* PANEL 2: Astro Vaani Voice & AI Controls */}
        {showVoiceAi && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Voice Calibration */}
            <div className={`lg:col-span-7 ${glassCard} p-5 sm:p-6 space-y-5`}>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#D4AF37]/20">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/35 bg-[#1B1345] flex items-center justify-center shrink-0">
                    <Volume2 className="w-4 h-4 text-[#F3D37A]" />
                  </div>
                  <div>
                    <h2 className="text-lg font-display font-bold text-[#F3D37A]">
                      {isEn ? 'Astro Vaani Voice Calibration' : 'Astro Vaani वॉइस नियंत्रण'}
                    </h2>
                    <p className="text-xs text-[#B9C1E0]">
                      {isEn ? 'Tune speech persona, cadence & audio hardware.' : 'आवाज़, बोलने की गति, वॉल्यूम व माइक की जाँच करें।'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCheckMic}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${btnIdle}`}
                  >
                    <Mic className="w-3.5 h-3.5 text-[#F3D37A]" />
                    <span>{isEn ? 'Test Mic' : 'माइक जाँचें'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTestVoice}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${btnActive}`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Test Voice' : 'आवाज़ सुनें'}</span>
                  </button>
                </div>
              </div>

              {(micStatus || voiceTestStatus) && (
                <div className={`text-xs text-[#F3D37A] px-3.5 py-2.5 ${subGlass}`}>
                  {micStatus || voiceTestStatus}
                </div>
              )}

              <div>
                <div className="text-xs font-semibold text-[#C3C9E4] mb-2">
                  {isEn ? 'Voice Type' : 'आवाज़ का प्रकार'}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => patch({ voice: 'female' })}
                    className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      settings.voice === 'female' ? btnActive : btnIdle
                    }`}
                  >
                    {isEn ? 'Female Voice' : 'महिला आवाज़'}
                  </button>
                  <button
                    type="button"
                    onClick={() => patch({ voice: 'male' })}
                    className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      settings.voice === 'male' ? btnActive : btnIdle
                    }`}
                  >
                    {isEn ? 'Male Voice' : 'पुरुष आवाज़'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`p-3.5 ${subGlass}`}>
                  <label
                    htmlFor="voice-speed"
                    className="flex items-center justify-between text-xs font-semibold text-[#C3C9E4] mb-2"
                  >
                    <span>{isEn ? 'Speaking Speed' : 'बोलने की गति'}</span>
                    <span className="font-mono-tabular text-[#F3D37A]">
                      {settings.speed.toFixed(2)}x
                    </span>
                  </label>
                  <input
                    id="voice-speed"
                    type="range"
                    min="0.75"
                    max="1.5"
                    step="0.05"
                    value={settings.speed}
                    onChange={(e) => patch({ speed: Number(e.target.value) })}
                    className="w-full accent-[#D4AF37]"
                  />
                </div>

                <div className={`p-3.5 ${subGlass}`}>
                  <label
                    htmlFor="voice-volume"
                    className="flex items-center justify-between text-xs font-semibold text-[#C3C9E4] mb-2"
                  >
                    <span>{isEn ? 'Speaker Volume' : 'वॉल्यूम स्तर'}</span>
                    <span className="font-mono-tabular text-[#F3D37A]">
                      {Math.round(settings.volume * 100)}%
                    </span>
                  </label>
                  <input
                    id="voice-volume"
                    type="range"
                    min="0.2"
                    max="1"
                    step="0.05"
                    value={settings.volume}
                    onChange={(e) => patch({ volume: Number(e.target.value) })}
                    className="w-full accent-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className={`flex items-center justify-between gap-3 p-3.5 cursor-pointer ${subGlass}`}>
                  <span className="text-xs font-medium text-[#F7F1E5]">
                    {isEn ? 'Auto-Speak AI Replies' : 'AI उत्तर स्वतः सुनाएँ (Auto-Speak)'}
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.autoSpeak}
                    onChange={(e) => patch({ autoSpeak: e.target.checked })}
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                </label>
                <label className={`flex items-center justify-between gap-3 p-3.5 cursor-pointer ${subGlass}`}>
                  <span className="text-xs font-medium text-[#F7F1E5]">
                    {isEn ? 'Hands-Free Auto-Listen' : 'जवाब के बाद स्वतः सुनें'}
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.autoListen}
                    onChange={(e) => patch({ autoListen: e.target.checked })}
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                </label>
              </div>
            </div>

            {/* AI Preferences */}
            <div className={`lg:col-span-5 ${glassCard} p-5 sm:p-6 flex flex-col justify-between gap-4`}>
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-[#D4AF37]/20">
                  <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/35 bg-[#1B1345] flex items-center justify-center shrink-0">
                    <Sliders className="w-4 h-4 text-[#F3D37A]" />
                  </div>
                  <div>
                    <h2 className="text-lg font-display font-bold text-[#F3D37A]">
                      {isEn ? 'AI Astrologer Preferences' : 'AI ज्योतिषी प्राथमिकताएँ'}
                    </h2>
                    <p className="text-xs text-[#B9C1E0]">
                      {isEn ? 'Customize depth & Kundli grounding.' : 'उत्तर की गहराई व चैट इतिहास नियंत्रण।'}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#C3C9E4] mb-2">
                    {isEn ? 'Response Depth' : 'उत्तर की शैली'}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'short', label: isEn ? 'Short' : 'संक्षिप्त' },
                        { id: 'detailed', label: isEn ? 'Detailed' : 'विस्तृत' },
                        { id: 'technical', label: isEn ? 'Technical' : 'शास्त्रीय' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => patch({ answerStyle: s.id })}
                        className={`min-h-[40px] px-2 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          settings.answerStyle === s.id ? btnActive : btnIdle
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className={`flex items-center justify-between gap-3 p-3.5 cursor-pointer ${subGlass}`}>
                  <span className="text-xs sm:text-sm font-medium text-[#F7F1E5]">
                    {isEn ? 'Use Active Kundli for Personalization' : 'सक्रिय कुंडली से व्यक्तिगत उत्तर दें'}
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.personalized}
                    onChange={(e) => patch({ personalized: e.target.checked })}
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                </label>

                <label className={`flex items-center justify-between gap-3 p-3.5 cursor-pointer ${subGlass}`}>
                  <span className="text-xs sm:text-sm font-medium text-[#F7F1E5]">
                    {isEn ? 'Save Voice & Chat History' : 'चैट इतिहास सुरक्षित रखें'}
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.saveChatHistory}
                    onChange={(e) => patch({ saveChatHistory: e.target.checked })}
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={handleClearChats}
                className={`w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${btnIdle}`}
              >
                <Trash2 className="w-3.5 h-3.5 text-amber-300" />
                <span>{isEn ? 'Clear Astro Vaani Chat History' : 'Astro Vaani चैट इतिहास साफ करें'}</span>
              </button>
            </div>
          </div>
        )}

        {/* PANEL 3: Jyotish Calculation Engine, Alerts & Privacy */}
        {showJyotishPrivacy && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Kundli & Chart Preferences */}
            <div className={`${glassCard} p-5 sm:p-6 space-y-4`}>
              <div className="flex items-center gap-2.5 pb-3 border-b border-[#D4AF37]/20">
                <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/35 bg-[#1B1345] flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4 text-[#F3D37A]" />
                </div>
                <h2 className="text-lg font-display font-bold text-[#F3D37A]">
                  {isEn ? 'Jyotish & Chart Standards' : 'कुंडली एवं चार्ट मानक'}
                </h2>
              </div>

              <div>
                <label
                  htmlFor="default-ayanamsa"
                  className="block text-xs font-semibold text-[#C3C9E4] mb-1.5"
                >
                  {isEn ? 'Default Ayanamsa' : 'डिफ़ॉल्ट अयनांश पद्धति'}
                </label>
                <select
                  id="default-ayanamsa"
                  value={settings.ayanamsa}
                  onChange={(e) => patch({ ayanamsa: e.target.value as AyanamsaCode })}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#0D1333] border border-[#D4AF37]/35 text-xs sm:text-sm text-[#F8F5EC] focus:outline-none focus:border-[#F3D37A]"
                >
                  {AYANAMSA_OPTIONS.map((a) => (
                    <option key={a.code} value={a.code} className="bg-[#0D1333] text-[#F8F5EC]">
                      {isEn ? a.labelEn : a.labelHi}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#C3C9E4] mb-2">
                  {isEn ? 'Default Chart Style' : 'कुंडली चार्ट शैली'}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'north', label: isEn ? 'North' : 'उत्तर भारतीय' },
                      { id: 'south', label: isEn ? 'South' : 'दक्षिण भारतीय' },
                      { id: 'east', label: isEn ? 'East' : 'पूर्वी भारतीय' },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => patch({ chartStyle: c.id })}
                      className={`min-h-[40px] px-2 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        settings.chartStyle === c.id ? btnActive : btnIdle
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#C3C9E4] mb-2">
                  {isEn ? 'Chart Paper Texture' : 'चार्ट पृष्ठभूमि शैली'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => patch({ chartPaperTheme: 'parchment' })}
                    className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      settings.chartPaperTheme === 'parchment' ? btnActive : btnIdle
                    }`}
                  >
                    {isEn ? 'Parchment' : 'पारंपरिक पत्र'}
                  </button>
                  <button
                    type="button"
                    onClick={() => patch({ chartPaperTheme: 'cosmic' })}
                    className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      settings.chartPaperTheme === 'cosmic' ? btnActive : btnIdle
                    }`}
                  >
                    {isEn ? 'Cosmic Gold' : 'कॉस्मिक गोल्ड'}
                  </button>
                </div>
              </div>
            </div>

            {/* Alerts & Muhurat Reminders */}
            <div className={`${glassCard} p-5 sm:p-6 space-y-3`}>
              <div className="flex items-center gap-2.5 pb-3 border-b border-[#D4AF37]/20">
                <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/35 bg-[#1B1345] flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4 text-[#F3D37A]" />
                </div>
                <h2 className="text-lg font-display font-bold text-[#F3D37A]">
                  {isEn ? 'Astrology Alert Center' : 'राशिफल व पंचांग अलर्ट'}
                </h2>
              </div>

              {[
                { key: 'dailyHoroscopeNotif' as const, hi: 'दैनिक राशिफल व पंचांग संकेत', en: 'Daily Horoscope & Panchang' },
                { key: 'gocharNotif' as const, hi: 'प्रमुख ग्रह गोचर (शनि, गुरु, राहु)', en: 'Major Planetary Transits' },
                { key: 'dashaNotif' as const, hi: 'दशा व अंतर्दशा परिवर्तन सूचना', en: 'Dasha Transition Reminders' },
                { key: 'panchangNotif' as const, hi: 'एकादशी, पूर्णिमा व व्रत सूचना', en: 'Ekadashi, Purnima & Vrat Alerts' },
              ].map((item) => (
                <label
                  key={item.key}
                  className={`flex items-center justify-between gap-3 p-3.5 cursor-pointer ${subGlass}`}
                >
                  <span className="text-xs sm:text-sm text-[#F7F1E5]">
                    {isEn ? item.en : item.hi}
                  </span>
                  <input
                    type="checkbox"
                    checked={settings[item.key]}
                    onChange={(e) => patch({ [item.key]: e.target.checked })}
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                </label>
              ))}
            </div>

            {/* Privacy, Ephemeris & Data Control */}
            <div className={`${glassCard} p-5 sm:p-6 flex flex-col justify-between gap-4`}>
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 pb-3 border-b border-[#D4AF37]/20">
                  <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/35 bg-[#1B1345] flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4 text-[#F3D37A]" />
                  </div>
                  <h2 className="text-lg font-display font-bold text-[#F3D37A]">
                    {isEn ? 'Privacy, Ephemeris & Data' : 'गोपनीयता व डेटा नियंत्रण'}
                  </h2>
                </div>

                <p className="text-xs sm:text-sm text-[#C3C9E4] leading-relaxed">
                  {isEn
                    ? `Saved Kundli profiles (${savedProfilesCount}) are stored in your browser and synced securely with the app database. Swiss Ephemeris 2.10.3 powers all astronomical calculations.`
                    : `आपकी सुरक्षित कुंडलियाँ (${savedProfilesCount}) आपके ब्राउज़र व स्थानीय डेटाबेस में सुरक्षित रहती हैं। सभी खगोलीय गणनाएँ Swiss Ephemeris 2.10.3 पर आधारित हैं।`}
                </p>

                <div className={`p-3.5 text-xs text-[#C3C9E4] flex items-center gap-3 ${subGlass}`}>
                  <User className="w-4 h-4 text-[#F3D37A] shrink-0" />
                  <div>
                    <div className="font-semibold text-[#F8F5EC]">
                      Apni Kundli — Astro Control Center
                    </div>
                    <div>Developer: Aditya Tripathi</div>
                  </div>
                </div>
              </div>

              {!confirmClearData ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearData(true)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-red-400/40 bg-red-950/30 text-red-300 hover:bg-red-900/45 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Delete All Saved Kundlis' : 'सभी सुरक्षित कुंडलियाँ हटाएँ'}</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllProfiles();
                      setConfirmClearData(false);
                      setStatusMessage(
                        isEn ? 'All saved profiles deleted.' : 'सभी सुरक्षित कुंडलियाँ हटा दी गईं।'
                      );
                    }}
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {isEn ? 'Confirm Delete All' : 'पुष्टि करें (डिलीट)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearData(false)}
                    className={`min-h-[40px] px-4 py-2 rounded-xl text-xs cursor-pointer ${btnIdle}`}
                  >
                    {isEn ? 'Cancel' : 'रद्द'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        <AstrologerConsultStrip variant="obsidian" language={settings.language} />
      </section>
    </div>
  );
};
