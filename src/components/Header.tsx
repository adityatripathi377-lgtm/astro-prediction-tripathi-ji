import React from 'react';
import { Calendar, Settings } from 'lucide-react';
import { ShareAppButton } from './ShareAppButton';
import { PWAInstallButton } from './PWAInstallButton';

export type TopView =
  | 'home'
  | 'create'
  | 'kundli'
  | 'matching'
  | 'astro_vaani'
  | 'panchang'
  | 'panchang_calendar'
  | 'learn'
  | 'settings';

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
  | 'pdf';

interface HeaderProps {
  activeView: TopView;
  hasKundli: boolean;
  language: 'hi-IN' | 'en-IN';
  onNavigate: (view: TopView) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  hasKundli,
  language,
  onNavigate,
}) => {
  const isEn = language.startsWith('en');

  const navItems: { id: TopView; label: string }[] = [
    { id: 'home', label: isEn ? 'Home' : 'होम' },
    { id: hasKundli ? 'kundli' : 'create', label: isEn ? 'My Kundli' : 'मेरी कुंडली' },
    { id: 'matching', label: isEn ? 'Matching' : 'कुंडली मिलान' },
    { id: 'panchang_calendar', label: isEn ? 'Panchang Calendar' : 'पंचांग कैलेंडर' },
    { id: 'astro_vaani', label: 'Astro Vaani AI' },
    { id: 'learn', label: isEn ? 'Learn' : 'ज्योतिष सीखें' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[var(--ak-bg)]/92 backdrop-blur-md border-b border-[var(--ak-border)] pt-[env(safe-area-inset-top)] no-print">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark + Original Logo */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('home');
          }}
          className="flex items-center gap-2 font-display text-base sm:text-2xl font-bold tracking-tight text-[var(--ak-text)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A15B]"
        >
          <img
            src="/logo.jpg"
            alt="Apni Kundli Logo"
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-full object-cover border border-[#C6A15B] shrink-0"
          />
          <span>
            <span className="text-[var(--ak-gold)] mr-1">ॐ</span>
            Apni Kundli
          </span>
        </a>

        {/* Zone 2: Single-Line Navigation Links */}
        <nav aria-label={isEn ? 'Primary Navigation' : 'मुख्य नेविगेशन'} className="hidden lg:flex items-center gap-4 xl:gap-6">
          {navItems.map((item) => {
            const isActive =
              activeView === item.id ||
              (item.id === 'kundli' && activeView === 'kundli') ||
              (item.id === 'create' && activeView === 'create' && !hasKundli);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A15B] ${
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

        {/* Zone 3: Calendar (mobile), Settings, Share & Primary CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('panchang_calendar')}
            aria-label={isEn ? 'Panchang Calendar' : 'पंचांग कैलेंडर'}
            title={isEn ? 'Panchang Calendar' : 'पंचांग कैलेंडर'}
            className={`lg:hidden min-h-[38px] min-w-[38px] px-2 py-2 rounded-lg border transition-colors flex items-center justify-center cursor-pointer shrink-0 ${
              activeView === 'panchang_calendar'
                ? 'border-[var(--ak-gold)] text-[var(--ak-gold-champagne)] bg-[var(--ak-card-elevated)]'
                : 'obsidian-btn-outline'
            }`}
          >
            <Calendar className="w-4 h-4 text-[var(--ak-gold)]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label={isEn ? 'Settings' : 'सेटिंग्स'}
            title={isEn ? 'Settings' : 'सेटिंग्स'}
            className={`min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] px-2 sm:px-2.5 py-2 rounded-lg border transition-colors flex items-center justify-center cursor-pointer shrink-0 ${
              activeView === 'settings'
                ? 'border-[var(--ak-gold)] text-[var(--ak-gold-champagne)] bg-[var(--ak-card-elevated)]'
                : 'obsidian-btn-outline'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          <PWAInstallButton variant="header" language={language} />

          <ShareAppButton variant="header" language={language} />

          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-4 py-2 text-xs sm:text-sm rounded-lg obsidian-btn-gold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8D19A]"
          >
            {isEn ? 'New Kundli' : 'नई कुंडली'}
          </button>
        </div>
      </div>
    </header>
  );
};
