import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, ShieldCheck } from 'lucide-react';
import type { KundliResult } from '../types/kundli';

interface YogasDoshasSectionProps {
  kundli: KundliResult;
  language?: 'hi-IN' | 'en-IN';
  onOpenRemedies?: () => void;
}

type YogaFilter = 'all' | 'दोष' | 'राजयोग' | 'शुभ योग';

export const YogasDoshasSection: React.FC<YogasDoshasSectionProps> = ({
  kundli,
  language = 'hi-IN',
  onOpenRemedies,
}) => {
  const isEn = language.startsWith('en');
  const [filter, setFilter] = useState<YogaFilter>('all');

  const counts = useMemo(() => {
    const activeDoshas = kundli.yogasAndDoshas.filter(
      (y) => y.category === 'दोष' && y.present && !y.cancelled
    ).length;
    const activeYogas = kundli.yogasAndDoshas.filter(
      (y) => y.category !== 'दोष' && y.present
    ).length;
    return { activeDoshas, activeYogas, total: kundli.yogasAndDoshas.length };
  }, [kundli.yogasAndDoshas]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return kundli.yogasAndDoshas;
    if (filter === 'शुभ योग') {
      return kundli.yogasAndDoshas.filter(
        (item) => item.category === 'शुभ योग' || item.category === 'अन्य योग'
      );
    }
    return kundli.yogasAndDoshas.filter((item) => item.category === filter);
  }, [kundli.yogasAndDoshas, filter]);

  const doshas = filteredItems.filter((item) => item.category === 'दोष');
  const yogas = filteredItems.filter((item) => item.category !== 'दोष');

  return (
    <section className="space-y-8">
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
            {isEn
              ? 'Yogas, Rajyogas & Dosha Cancellation Audit'
              : 'दोष, राजयोग एवं विशेष ग्रह योग विश्लेषण'}
          </h2>
          <p className="text-sm text-[var(--ak-muted)] mt-1">
            {isEn
              ? 'Classical Parashari verification of Mangal Dosha, Kaal Sarp, Panch Mahapurusha, Gajakesari, Vipareet Rajyoga & exceptions.'
              : 'मांगलिक दोष (भंग नियमों सहित), कालसर्प योग, पंच महापुरुष, गजकेसरी, विपरीत राजयोग व अन्य शास्त्रीय योगों का परीक्षण।'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenRemedies && (
            <button
              type="button"
              onClick={onOpenRemedies}
              className="min-h-[42px] px-4 py-2 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-semibold text-[var(--ak-gold-champagne)] cursor-pointer whitespace-nowrap"
            >
              {isEn ? 'Open Vedic Remedies →' : 'वैदिक उपाय, रत्न व मंत्र देखें →'}
            </button>
          )}
        </div>
      </div>

      {/* Summary & Category Filter Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 obsidian-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm tabular-nums">
          <span>
            <span className="text-[var(--ak-muted)]">{isEn ? 'Active Yogas:' : 'सक्रिय शुभ/राजयोग:'} </span>
            <strong className="text-emerald-400">{counts.activeYogas}</strong>
          </span>
          <span aria-hidden="true" className="text-[var(--ak-muted)]">·</span>
          <span>
            <span className="text-[var(--ak-muted)]">{isEn ? 'Active Doshas:' : 'प्रभावी दोष:'} </span>
            <strong className={counts.activeDoshas > 0 ? 'text-amber-400' : 'text-emerald-400'}>
              {counts.activeDoshas}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[var(--ak-muted)]">·</span>
          <span className="text-[var(--ak-muted)]">
            {isEn ? `Total Tested: ${counts.total}` : `कुल परीक्षित योग: ${counts.total}`}
          </span>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub overflow-x-auto max-w-full self-start">
          {(
            [
              { id: 'all', hi: 'सभी', en: 'All' },
              { id: 'दोष', hi: 'दोष परीक्षण', en: 'Doshas' },
              { id: 'राजयोग', hi: 'राजयोग', en: 'Rajyogas' },
              { id: 'शुभ योग', hi: 'शुभ व अन्य योग', en: 'Shubha Yogas' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'obsidian-btn-gold'
                  : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
              }`}
            >
              {isEn ? tab.en : tab.hi}
            </button>
          ))}
        </div>
      </div>

      {/* Doshas Block */}
      {doshas.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
            {isEn
              ? 'Dosha Verification & Cancellation Exceptions'
              : 'प्रमुख दोष परीक्षण एवं परिहार (Cancellations)'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {doshas.map((item) => {
              const isCancelled = Boolean(item.cancelled);
              const hasActiveDosha = item.present && !isCancelled;
              return (
                <article
                  key={item.id}
                  className="obsidian-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-lg font-bold text-[var(--ak-text)]">
                          {isEn && item.titleEn ? item.titleEn : item.titleHi}
                        </h4>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                          {hasActiveDosha ? (
                            <>
                              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                              <span className="text-amber-400">{item.statusLabelHi}</span>
                            </>
                          ) : isCancelled ? (
                            <>
                              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                              <span className="text-emerald-400">
                                {item.statusLabelHi} ({isEn ? 'Cancelled' : 'दोष भंग'})
                              </span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                              <span className="text-emerald-400">{item.statusLabelHi}</span>
                            </>
                          )}
                          <span aria-hidden="true" className="text-[var(--ak-muted)]">·</span>
                          <span className="text-[var(--ak-muted)]">{item.severityOrStrengthHi}</span>
                        </div>
                      </div>
                    </div>

                    {item.involvedPlanets && item.involvedPlanets.length > 0 && (
                      <div className="mt-2.5 text-xs text-[var(--ak-gold)]">
                        {isEn ? 'Planets:' : 'संबंधित ग्रह:'} {item.involvedPlanets.join(' · ')}
                      </div>
                    )}

                    <p className="mt-3 text-sm leading-relaxed text-[var(--ak-text)]/90">
                      {item.explanationHi}
                    </p>

                    {item.exceptionsOrCancellationsHi && (
                      <div className="mt-3 p-3 rounded-xl obsidian-surface-sub text-xs text-[var(--ak-gold-champagne)] leading-relaxed">
                        <strong>{isEn ? 'Exception / Bhanga Check:' : 'दोष भंग / परिहार नियम:'} </strong>
                        {item.exceptionsOrCancellationsHi}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-[var(--ak-border)]">
                    <div className="text-xs font-semibold text-[var(--ak-gold)]">
                      {isEn ? 'Guidance & Remedies' : 'सुझाव एवं मार्गदर्शन'}
                    </div>
                    <p className="mt-1 text-sm text-[var(--ak-muted)] leading-relaxed">
                      {item.remedyOrGuidanceHi}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Rajyogas & Other Yogas Block */}
      {yogas.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
            {isEn ? 'Rajyogas & Classical Planetary Yogas' : 'राजयोग एवं अन्य ग्रह योग'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {yogas.map((item) => {
              const isCaution = item.category === 'अन्य योग';
              return (
                <article
                  key={item.id}
                  className={`rounded-2xl p-5 sm:p-6 flex flex-col justify-between ${
                    item.present
                      ? 'obsidian-card border-[var(--ak-gold)]/70'
                      : 'obsidian-surface-sub opacity-85'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-[var(--ak-gold)]">
                          {item.category}
                          {item.involvedPlanets && item.involvedPlanets.length > 0
                            ? ` · ${item.involvedPlanets.join(' / ')}`
                            : ''}
                        </div>
                        <h4 className="mt-0.5 text-lg font-bold text-[var(--ak-text)]">
                          {isEn && item.titleEn ? item.titleEn : item.titleHi}
                        </h4>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold shrink-0">
                        {item.present ? (
                          isCaution ? (
                            <>
                              <Info className="w-4 h-4 text-amber-400" />
                              <span className="text-amber-400">{item.severityOrStrengthHi}</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              <span className="text-emerald-400">{item.severityOrStrengthHi}</span>
                            </>
                          )
                        ) : (
                          <span className="text-[var(--ak-muted)]">
                            {isEn ? 'Not Present' : 'अनुपस्थित'}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-[var(--ak-text)]/90">
                      {item.explanationHi}
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-[var(--ak-border)]">
                    <p className="text-xs sm:text-sm text-[var(--ak-muted)] leading-relaxed">
                      <span className="font-semibold text-[var(--ak-gold-champagne)]">
                        {isEn ? 'Effects & Direction: ' : 'फल और दिशा: '}
                      </span>
                      {item.remedyOrGuidanceHi}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
