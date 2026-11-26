import React, { useState } from 'react';
import {
  Briefcase,
  HeartHandshake,
  Heart,
  Coins,
  GraduationCap,
  Users,
  Activity,
} from 'lucide-react';
import type { KundliResult, LifeAreaAnalysis } from '../types/kundli';

interface LifeAreasSectionProps {
  kundli: KundliResult;
  language?: 'hi-IN' | 'en-IN';
}

const ICON_MAP: Record<LifeAreaAnalysis['id'], React.FC<{ className?: string }>> = {
  career: Briefcase,
  marriage: HeartHandshake,
  love: Heart,
  wealth: Coins,
  education: GraduationCap,
  family: Users,
  health: Activity,
};

export const LifeAreasSection: React.FC<LifeAreasSectionProps> = ({
  kundli,
  language = 'hi-IN',
}) => {
  const isEn = language.startsWith('en');
  const [selectedId, setSelectedId] = useState<LifeAreaAnalysis['id']>('career');
  const activeArea =
    kundli.lifeAreas.find((a) => a.id === selectedId) || kundli.lifeAreas[0];

  return (
    <section className="space-y-6">
      <div className="pb-4 border-b border-[var(--ak-border)]">
        <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
          {isEn
            ? '7 Classical Life Areas Analysis'
            : 'जीवन के प्रमुख क्षेत्रों का विस्तृत विश्लेषण'}
        </h2>
        <p className="text-sm text-[var(--ak-muted)] mt-1">
          करियर, विवाह, प्रेम, धन, शिक्षा, परिवार और स्वास्थ्य के लिए आपकी कुंडली पर आधारित सरल मार्गदर्शन।
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="जीवन क्षेत्र चुनें"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {kundli.lifeAreas.map((area) => {
          const Icon = ICON_MAP[area.id];
          const isSelected = area.id === selectedId;
          return (
            <button
              key={area.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedId(area.id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected ? 'obsidian-btn-gold' : 'obsidian-btn-outline'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{area.titleHi.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Featured Active Area Detailed Analysis */}
      {activeArea && (
        <article className="obsidian-card rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[var(--ak-border)]">
            <div>
              <h3 className="text-xl sm:text-2xl font-display font-bold text-[var(--ak-gold-champagne)]">
                {activeArea.titleHi}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[var(--ak-muted)] tabular-nums">
                {activeArea.keyHouseLabelHi}
              </p>
            </div>
            <div className="text-sm font-semibold text-amber-300 shrink-0">
              स्थिति: {activeArea.outlookLabelHi}
            </div>
          </div>

          <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-[var(--ak-text)]/95">
            {activeArea.detailedAnalysisHi}
          </p>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[var(--ak-border)]">
            <div>
              <h4 className="text-sm font-bold text-[var(--ak-gold)] mb-2.5">
                मुख्य ज्योतिषीय आधार
              </h4>
              <ul className="space-y-2 text-sm text-[var(--ak-muted)]">
                {activeArea.keyStrengthsHi.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[var(--ak-gold)] font-bold">•</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="obsidian-surface-sub rounded-xl p-4 sm:p-5">
              <h4 className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                व्यावहारिक सुझाव
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ak-text)]/90">
                {activeArea.practicalAdviceHi}
              </p>
            </div>
          </div>
        </article>
      )}

      {/* Overview Cards of All 7 Areas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {kundli.lifeAreas.map((area) => {
          const Icon = ICON_MAP[area.id];
          const isCurrent = area.id === selectedId;
          return (
            <button
              key={area.id}
              type="button"
              onClick={() => setSelectedId(area.id)}
              className={`text-left p-5 rounded-2xl transition-colors cursor-pointer flex flex-col justify-between ${
                isCurrent
                  ? 'obsidian-card border-[var(--ak-gold)]'
                  : 'obsidian-card obsidian-card-hover'
              }`}
            >
              <div>
                <div className="flex items-center gap-2 text-[var(--ak-text)] font-bold text-base">
                  <Icon className="w-4 h-4 text-[var(--ak-gold)] shrink-0" />
                  <span>{area.titleHi}</span>
                </div>
                <div className="mt-1 text-xs text-[var(--ak-gold)] font-medium">
                  {area.outlookLabelHi}
                </div>
                <p className="mt-2.5 text-xs sm:text-sm text-[var(--ak-muted)] line-clamp-3 leading-relaxed">
                  {area.detailedAnalysisHi}
                </p>
              </div>
              <div className="mt-3 text-xs font-semibold text-[var(--ak-gold-champagne)]">
                पूरा विवरण पढ़ें →
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
