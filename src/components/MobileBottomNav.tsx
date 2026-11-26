import React from 'react';
import { Home, Compass, HeartHandshake, Mic, Settings } from 'lucide-react';
import type { TopView } from './Header';

interface MobileBottomNavProps {
  activeView: TopView;
  hasKundli: boolean;
  language: 'hi-IN' | 'en-IN';
  onNavigate: (view: TopView) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  hasKundli,
  language,
  onNavigate,
}) => {
  const isEn = language.startsWith('en');

  const items: { id: TopView; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: isEn ? 'Home' : 'होम', Icon: Home },
    { id: hasKundli ? 'kundli' : 'create', label: isEn ? 'Kundli' : 'मेरी कुंडली', Icon: Compass },
    { id: 'matching', label: isEn ? 'Match' : 'मिलान', Icon: HeartHandshake },
    { id: 'astro_vaani', label: 'Astro Vaani', Icon: Mic },
    { id: 'settings', label: isEn ? 'Settings' : 'सेटिंग्स', Icon: Settings },
  ];

  return (
    <nav
      aria-label={isEn ? 'Mobile Navigation' : 'मोबाइल नेविगेशन'}
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--ak-bg)]/95 backdrop-blur-md border-t border-[var(--ak-border)] pb-[env(safe-area-inset-bottom)] no-print"
    >
      <div className="grid grid-cols-5 h-14">
        {items.map(({ id, label, Icon }) => {
          const active =
            activeView === id ||
            (id === 'kundli' && activeView === 'kundli') ||
            (id === 'create' && activeView === 'create');
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#C6A15B] ${
                active
                  ? 'text-[var(--ak-gold-champagne)]'
                  : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-medium leading-none whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
