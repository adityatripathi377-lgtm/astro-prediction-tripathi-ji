import React from 'react';
import { PanchangPortalSection, type PanchangPortalTab } from './PanchangPortalSection';
import type { AyanamsaCode, KundliResult, SavedKundliProfile } from '../types/kundli';

interface PanchangCalendarSectionProps {
  kundli?: KundliResult | null;
  savedProfiles?: SavedKundliProfile[];
  language?: 'hi-IN' | 'en-IN';
  defaultAyanamsa?: AyanamsaCode;
  initialTab?: PanchangPortalTab;
}

export const PanchangCalendarSection: React.FC<PanchangCalendarSectionProps> = ({
  kundli,
  savedProfiles = [],
  language = 'hi-IN',
  defaultAyanamsa = 'LAHIRI',
  initialTab = 'monthly',
}) => {
  return (
    <PanchangPortalSection
      kundli={kundli}
      savedProfiles={savedProfiles}
      language={language}
      defaultAyanamsa={defaultAyanamsa}
      initialTab={initialTab}
    />
  );
};
