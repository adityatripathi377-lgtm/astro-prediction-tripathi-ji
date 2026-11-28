import React from 'react';
import { BookmarkCheck, Home, User } from 'lucide-react';
import type { TopView } from './Header';

interface MobileBottomNavProps {
  activeView: TopView;
  isProfileOpen?: boolean;
  language: 'hi-IN' | 'en-IN';
  onNavigate: (view: TopView) => void;
  onOpenProfile: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  isProfileOpen = false,
  language,
  onNavigate,
  onOpenProfile,
}) => {
  const isEn = language.startsWith('en');

  const isSavedActive = activeView === 'saved_kundlis' || activeView === 'create';
  const isProfileActive =
    isProfileOpen || activeView === 'settings' || activeView === 'admin';
  const isHomeActive = !isSavedActive && !isProfileActive;

  const items = [
    {
      id: 'home',
      label: isEn ? 'Home' : 'Home',
      Icon: Home,
      active: isHomeActive,
      onClick: () => onNavigate('home'),
    },
    {
      id: 'saved_kundlis',
      label: isEn ? 'Saved Kundlis' : 'Saved Kundlis',
      Icon: BookmarkCheck,
      active: isSavedActive,
      onClick: () => onNavigate('saved_kundlis'),
    },
    {
      id: 'profile',
      label: isEn ? 'Profile' : 'Profile',
      Icon: User,
      active: isProfileActive,
      onClick: onOpenProfile,
    },
  ];

  return (
    <nav
      aria-label={isEn ? 'Mobile Navigation' : 'मोबाइल नेविगेशन'}
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#220D3D]/95 backdrop-blur-lg border-t border-[#D4AF37]/35 shadow-[0_-8px_24px_rgba(18,6,34,0.45)] pb-[env(safe-area-inset-bottom)] no-print"
    >
      <div className="grid grid-cols-3 h-[56px]">
        {items.map(({ id, label, Icon, active, onClick }) => (
          <button
            key={id}
            type="button"
            onClick={onClick}
            aria-current={active ? 'page' : undefined}
            className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 px-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#E8D19A] ${
              active
                ? 'text-[#F7E3B5]'
                : 'text-[#D6C7EA]/80 hover:text-[#FAF3E3]'
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[2.5px] rounded-full bg-[#D4AF37]"
              />
            )}
            <Icon
              className={`w-[19px] h-[19px] transition-transform duration-150 ${
                active ? 'scale-105 text-[#E8D19A]' : ''
              }`}
            />
            <span className="text-[11px] font-semibold leading-none whitespace-nowrap truncate max-w-full">
              {label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
};
