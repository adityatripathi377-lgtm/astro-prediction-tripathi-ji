import React, { useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import type { BookChapter, KundliResult } from '../types/kundli';

interface LifePredictionBookSectionProps {
  kundli: KundliResult;
  language?: 'hi-IN' | 'en-IN';
  initialChapterNumber?: number;
}

const SHORTCUT_CHAPTERS = [
  { num: 4, hi: 'करियर (Career)', en: 'Career' },
  { num: 6, hi: 'धन व संपत्ति (Wealth)', en: 'Wealth' },
  { num: 7, hi: 'विवाह (Marriage)', en: 'Marriage' },
  { num: 2, hi: 'स्वास्थ्य (Health)', en: 'Health' },
  { num: 17, hi: 'वर्तमान दशा', en: 'Current Dasha' },
  { num: 19, hi: 'उपाय व सारांश', en: 'Remedies & Summary' },
];

export const LifePredictionBookSection: React.FC<LifePredictionBookSectionProps> = ({
  kundli,
  language = 'hi-IN',
  initialChapterNumber = 1,
}) => {
  const isEn = language.startsWith('en');
  const chapters = kundli.lifeBook || [];
  const [activeNum, setActiveNum] = useState<number>(initialChapterNumber);

  const activeChapter: BookChapter | undefined =
    chapters.find((c) => c.chapterNumber === activeNum) || chapters[0];

  if (!activeChapter) {
    return (
      <div className="obsidian-card rounded-2xl p-6 text-sm text-[var(--ak-muted)]">
        {isEn ? 'Life prediction book data unavailable.' : 'संपूर्ण फलादेश पुस्तक डेटा उपलब्ध नहीं है।'}
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
            <BookOpen className="w-4 h-4" />
            <span>
              {isEn ? `${chapters.length}-Chapter Personalized Horoscope` : `${chapters.length} अध्यायों की संपूर्ण जन्मपत्रिका`}
            </span>
          </div>
          <h2 className="mt-1 text-2xl font-display font-bold text-[var(--ak-text)]">
            {isEn
              ? `Complete Life Horoscope — ${kundli.birthDetails.name}`
              : `संपूर्ण जीवन फलादेश ग्रंथ — ${kundli.birthDetails.name}`}
          </h2>
        </div>

        {/* Direct Shortcuts for Marriage, Career, Wealth, Health */}
        <div className="flex flex-wrap items-center gap-1.5">
          {SHORTCUT_CHAPTERS.map((sc) => (
            <button
              key={sc.num}
              type="button"
              onClick={() => setActiveNum(sc.num)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                activeChapter.chapterNumber === sc.num
                  ? 'obsidian-btn-gold'
                  : 'obsidian-btn-outline'
              }`}
            >
              {isEn ? sc.en : sc.hi}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Chapter Index */}
        <div className="lg:col-span-4 obsidian-card rounded-2xl p-3 max-h-[540px] overflow-y-auto space-y-1">
          {chapters.map((ch) => {
            const selected = ch.chapterNumber === activeChapter.chapterNumber;
            return (
              <button
                key={ch.chapterNumber}
                type="button"
                onClick={() => setActiveNum(ch.chapterNumber)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                  selected
                    ? 'obsidian-btn-gold'
                    : 'text-[var(--ak-text)] hover:bg-[var(--ak-bg-secondary)]'
                }`}
              >
                <span className="truncate font-semibold">
                  {String(ch.chapterNumber).padStart(2, '0')}. {isEn ? ch.titleEn : ch.titleHi}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Active Chapter Deep Reading */}
        <article className="lg:col-span-8 obsidian-card rounded-2xl p-5 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[var(--ak-border)]">
            <div>
              <div className="text-xs font-semibold text-[var(--ak-gold)] tabular-nums">
                {isEn
                  ? `Chapter ${activeChapter.chapterNumber} of ${chapters.length}`
                  : `अध्याय ${activeChapter.chapterNumber} / ${chapters.length}`}
              </div>
              <h3 className="mt-1 text-xl sm:text-2xl font-display font-bold text-[var(--ak-gold-champagne)]">
                {isEn ? activeChapter.titleEn : activeChapter.titleHi}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--ak-muted)] mt-0.5">
                {activeChapter.subtitleHi}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={activeChapter.chapterNumber <= 1}
                onClick={() => setActiveNum((n) => Math.max(1, n - 1))}
                aria-label="Previous Chapter"
                className="min-h-[38px] min-w-[38px] rounded-lg obsidian-btn-outline disabled:opacity-40 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={activeChapter.chapterNumber >= chapters.length}
                onClick={() => setActiveNum((n) => Math.min(chapters.length, n + 1))}
                aria-label="Next Chapter"
                className="min-h-[38px] min-w-[38px] rounded-lg obsidian-btn-outline disabled:opacity-40 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Jyotish Anchors (Unboxed Clean Metadata) */}
          <div className="text-xs text-[var(--ak-muted)] space-y-1">
            <div>
              <strong className="text-[var(--ak-gold)]">
                {isEn ? 'Key Planets:' : 'प्रमुख ग्रह:'}{' '}
              </strong>
              {activeChapter.responsiblePlanetsHi.join(' · ')}
            </div>
            <div>
              <strong className="text-[var(--ak-gold)]">
                {isEn ? 'Houses & Vargas:' : 'भाव व वर्ग चार्ट:'}{' '}
              </strong>
              {activeChapter.involvedHousesHi.join(', ')} ({activeChapter.relevantVargas.join(', ')})
            </div>
          </div>

          <p className="text-sm sm:text-base leading-relaxed text-[var(--ak-text)]">
            {isEn ? activeChapter.chapterTextEn : activeChapter.chapterTextHi}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="obsidian-surface-sub rounded-xl p-4">
              <div className="text-xs font-bold text-emerald-400 mb-2">
                {isEn ? 'Positive Indications' : 'शुभ एवं सकारात्मक योग'}
              </div>
              <ul className="space-y-1.5 text-xs text-[var(--ak-muted)]">
                {activeChapter.positiveIndicationsHi.map((pt, i) => (
                  <li key={i}>• {pt}</li>
                ))}
              </ul>
            </div>

            <div className="obsidian-surface-sub rounded-xl p-4">
              <div className="text-xs font-bold text-amber-400 mb-2">
                {isEn ? 'Areas Requiring Care' : 'सावधानी एवं चुनौती संकेत'}
              </div>
              <ul className="space-y-1.5 text-xs text-[var(--ak-muted)]">
                {activeChapter.challengingIndicationsHi.map((pt, i) => (
                  <li key={i}>• {pt}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="obsidian-surface-sub rounded-xl p-4 space-y-2 text-xs sm:text-sm">
            <div>
              <strong className="text-[var(--ak-gold-champagne)]">
                {isEn ? 'Dasha Activation:' : 'दशा व समय फल:'}{' '}
              </strong>
              <span className="text-[var(--ak-text)]">{activeChapter.dashaTimingHi}</span>
            </div>
            <div>
              <strong className="text-[var(--ak-gold-champagne)]">
                {isEn ? 'Vedic Remedy:' : 'शास्त्रीय उपाय:'}{' '}
              </strong>
              <span className="text-[var(--ak-muted)]">{activeChapter.remediesSummaryHi}</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
};
