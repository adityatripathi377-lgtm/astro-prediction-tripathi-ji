import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  language?: 'hi-IN' | 'en-IN';
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ language = 'hi-IN' }) => {
  const isOnline = useOnlineStatus();
  const isEn = language.startsWith('en');

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(70px+env(safe-area-inset-bottom))] lg:bottom-4 left-3 right-3 sm:left-4 sm:right-auto sm:max-w-sm z-50 flex items-center gap-2.5 rounded-xl bg-amber-950/95 border border-amber-400/50 px-3.5 py-2.5 text-xs font-medium text-amber-100 shadow-lg backdrop-blur-md no-print"
    >
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
      <span>
        {isEn
          ? 'Offline Mode — Saved Kundlis & cached screens remain available.'
          : 'ऑफ़लाइन मोड — सेव की गई कुंडलियाँ व स्थानीय डेटा उपलब्ध हैं।'}
      </span>
    </div>
  );
};
