import React, { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import {
  GLOSSARY_TOOLTIPS,
  LEARN_ASTROLOGY_ENTRIES,
  LEARN_CATEGORY_LABELS,
  type LearnEntry,
} from '../data/learnAstrologyData';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';

interface LearnAstrologySectionProps {
  language?: 'hi-IN' | 'en-IN';
}

export const LearnAstrologySection: React.FC<LearnAstrologySectionProps> = ({
  language = 'hi-IN',
}) => {
  const isEn = language.startsWith('en');
  const [category, setCategory] = useState<LearnEntry['category'] | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LEARN_ASTROLOGY_ENTRIES.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.titleHi.toLowerCase().includes(q) ||
        entry.titleEn.toLowerCase().includes(q) ||
        entry.bodyHi.toLowerCase().includes(q) ||
        entry.bodyEn.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12 space-y-6">
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
            <BookOpen className="w-4 h-4" />
            <span>{isEn ? 'Vedic Jyotish Knowledge Library' : 'वैदिक ज्योतिष ज्ञान कोष'}</span>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[var(--ak-text)]">
            {isEn
              ? 'Learn Vedic Astrology (Beginner to Pro)'
              : 'वैदिक ज्योतिष सीखें (सरल से उच्चस्तरीय मार्गदर्शन)'}
          </h1>
          <p className="text-sm text-[var(--ak-muted)] mt-1">
            {isEn
              ? 'Clear bilingual guides for 12 Rashis, 12 Houses, 9 Planets, 27 Nakshatras, 16 Vargas, Dashas, Ashtakvarga & Shadbala.'
              : '12 राशियाँ, 12 भाव, 9 ग्रह, 27 नक्षत्र, 16 शोडषवर्ग, दशा तंत्र, अष्टकवर्ग एवं षड्बल की प्रमाणिक व्याख्या।'}
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[var(--ak-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isEn ? 'Search topics, nakshatras, yogas...' : 'विषय, नक्षत्र, योग या ग्रह खोजें...'}
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-[var(--ak-card)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] placeholder:text-[var(--ak-muted)] focus:outline-none focus:border-[var(--ak-gold)]"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {LEARN_CATEGORY_LABELS.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'obsidian-btn-gold'
                  : 'obsidian-btn-outline'
              }`}
            >
              {isEn ? cat.en : cat.hi}
            </button>
          );
        })}
      </div>

      {/* Quick Glossary Reference Bar */}
      <div className="obsidian-card rounded-2xl p-5">
        <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] mb-3">
          {isEn ? 'Essential Jyotish Glossary' : 'मुख्य ज्योतिषीय शब्दावली'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {Object.entries(GLOSSARY_TOOLTIPS).map(([term, desc]) => (
            <div key={term} className="obsidian-surface-sub rounded-xl p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--ak-gold)]">
                {term}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ak-muted)]">
                {isEn ? desc.en : desc.hi}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Entries Grid */}
      {filtered.length === 0 ? (
        <div className="obsidian-card rounded-2xl p-8 text-center text-sm text-[var(--ak-muted)]">
          {isEn
            ? 'No matching astrology topics found. Clear search to view all guides.'
            : 'खोज के अनुसार कोई विषय नहीं मिला। सभी अध्याय देखने के लिए खोज साफ करें।'}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="obsidian-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <h2 className="text-lg sm:text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? entry.titleEn : entry.titleHi}
                </h2>
                <div className="mt-1 text-xs font-medium text-[var(--ak-gold)]">
                  {isEn ? entry.subtitleEn : entry.subtitleHi}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ak-text)]">
                  {isEn ? entry.bodyEn : entry.bodyHi}
                </p>
              </div>

              <div className="pt-3.5 border-t border-[var(--ak-border)]">
                <div className="text-xs font-semibold text-[var(--ak-gold)] mb-2">
                  {isEn ? 'Key Principles' : 'प्रमुख शास्त्रीय बिंदु'}
                </div>
                <ul className="space-y-1.5 text-xs text-[var(--ak-muted)]">
                  {(isEn ? entry.keyPointsEn : entry.keyPointsHi).map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[var(--ak-gold)] font-bold">✦</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      )}

      <AstrologerConsultStrip
        variant="obsidian"
        language={language}
        contextTopic={isEn ? 'Learn Vedic Astrology' : 'ज्योतिष शिक्षा एवं परामर्श'}
      />
    </section>
  );
};
