import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Plus, CheckCircle2, AlertTriangle } from 'lucide-react';
import { buildRemediesReport } from '../lib/remediesEngine';
import type { KundliResult } from '../types/kundli';

export type RemedyCategoryTab = 'all' | 'dosha' | 'gemstone' | 'mantra';

interface RemediesSectionProps {
  kundli: KundliResult;
  language?: 'hi-IN' | 'en-IN';
  initialFilter?: RemedyCategoryTab;
}

export const RemediesSection: React.FC<RemediesSectionProps> = ({
  kundli,
  language = 'hi-IN',
  initialFilter = 'all',
}) => {
  const isEn = language.startsWith('en');
  const [activeFilter, setActiveFilter] = useState<RemedyCategoryTab>(initialFilter);
  const [selectedMantraId, setSelectedMantraId] = useState<string>('');
  const [japaCount, setJapaCount] = useState<number>(0);

  useEffect(() => {
    setActiveFilter(initialFilter);
  }, [initialFilter]);

  const report = useMemo(() => buildRemediesReport(kundli), [kundli]);

  const activeMantra =
    report.mantras.find((m) => m.id === selectedMantraId) || report.mantras[0];

  const handleSelectMantra = (id: string) => {
    setSelectedMantraId(id);
    setJapaCount(0);
  };

  const completedMalas = Math.floor(japaCount / 108);
  const currentBead = japaCount % 108;

  return (
    <section className="space-y-8">
      {/* Header + Segmented Category Filter */}
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
            {isEn
              ? 'Personalized Vedic Remedies, Gemstones & Mantra Sadhana'
              : 'व्यक्तिगत वैदिक उपाय, रत्न सुझाव एवं मंत्र साधना'}
          </h2>
          <p className="text-sm text-[var(--ak-muted)] mt-1">
            आपके {kundli.ascendant.rashiNameHi} लग्न, ग्रह बल, उपस्थित दोषों (मांगलिक/कालसर्प) और वर्तमान दशा के आधार पर शास्त्रीय उपाय।
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub overflow-x-auto max-w-full self-start">
          {(
            [
              { id: 'all', hi: 'सभी उपाय', en: 'All Remedies' },
              { id: 'dosha', hi: 'दोष निवारण', en: 'Dosha Upay' },
              { id: 'gemstone', hi: 'रत्न सुझाव', en: 'Gemstones' },
              { id: 'mantra', hi: 'मंत्र साधना', en: 'Mantras & 108 Japa' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeFilter === tab.id
                  ? 'obsidian-btn-gold'
                  : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
              }`}
            >
              {isEn ? tab.en : tab.hi}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Personalized Anchor Summary Strip */}
      <div className="obsidian-card rounded-2xl p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <div className="text-xs font-semibold text-[var(--ak-gold)]">
            आराध्य एवं इष्ट देव संकेत
          </div>
          <div className="mt-1 text-base font-bold text-[var(--ak-gold-champagne)]">
            {report.ishtaDevataHi}
          </div>
          <p className="mt-1.5 text-xs sm:text-sm text-[var(--ak-muted)] leading-relaxed">
            लग्न स्वामी ({kundli.ascendant.rashiLordHi}) और पंचम भाव की स्थिति के अनुसार इनकी नियमित उपासना सर्वोत्तम फल देती है।
          </p>
        </div>

        <div className="md:border-l md:border-[var(--ak-border)] md:pl-5">
          <div className="text-xs font-semibold text-[var(--ak-gold)]">
            लग्न रत्न सार (Ratna Guidance)
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[var(--ak-text)]/90 leading-relaxed">
            {report.lagnaGemstoneSummaryHi}
          </p>
        </div>
      </div>

      {/* SECTION A: DOSHA & PLANETARY REMEDIES */}
      {(activeFilter === 'all' || activeFilter === 'dosha') && (
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
              1. कुंडली दोष एवं ग्रह शांति के वैदिक उपाय
            </h3>
            <p className="text-xs sm:text-sm text-[var(--ak-muted)]">
              मांगलिक, कालसर्प, ग्रहण/युति योग तथा कमजोर ग्रहों के आधार पर व्यक्तिगत दान, व्रत व आचरण उपाय।
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.doshaRemedies.map((item) => {
              const isMajor = item.severityHi === 'प्रमुख उपाय';
              const isBalanced = item.severityHi === 'संतुलित स्थिति';
              return (
                <article
                  key={item.id}
                  className="obsidian-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-lg font-bold text-[var(--ak-text)]">
                          {item.titleHi}
                        </h4>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                          {isMajor ? (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          ) : isBalanced ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : null}
                          <span
                            className={
                              isMajor
                                ? 'text-amber-400'
                                : isBalanced
                                ? 'text-emerald-400'
                                : 'text-[var(--ak-gold)]'
                            }
                          >
                            {item.severityHi}
                          </span>
                          <span aria-hidden="true" className="text-[var(--ak-muted)]">·</span>
                          <span className="text-[var(--ak-muted)]">{item.conditionLabelHi}</span>
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 text-xs sm:text-sm text-[var(--ak-muted)] leading-relaxed">
                      {item.reasonHi}
                    </p>

                    <ul className="mt-4 space-y-2 text-sm text-[var(--ak-text)]/95">
                      {item.vedicRemediesHi.map((step, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="text-xs font-mono-tabular font-bold text-[var(--ak-gold)] mt-0.5 shrink-0">
                            0{i + 1}.
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3.5 border-t border-[var(--ak-border)] space-y-2 text-xs leading-relaxed">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--ak-muted)]">
                      <span>
                        <strong className="text-[var(--ak-gold-champagne)]">शुभ वार: </strong>
                        {item.recommendedDayHi}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <strong className="text-[var(--ak-gold-champagne)]">दान सामग्री: </strong>
                        {item.donationItemHi}
                      </span>
                    </div>
                    <p className="text-[var(--ak-muted)]">
                      <strong className="text-[var(--ak-gold-champagne)]">व्यावहारिक सुझाव: </strong>
                      {item.practicalGuidanceHi}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION B: GEMSTONE RECOMMENDATIONS (RATNA VIGYAN) */}
      {(activeFilter === 'all' || activeFilter === 'gemstone') && (
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
              2. व्यक्तिगत रत्न सुझाव (Ratna Vigyan)
            </h3>
            <p className="text-xs sm:text-sm text-[var(--ak-muted)]">
              वैदिक नियम के अनुसार केवल शुभ त्रिकोण भावों (लग्न, पंचम व नवम) के स्वामियों के रत्न ही जीवन में धारण किए जाते हैं।
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {report.gemstones.map((gem) => (
              <article
                key={gem.planetId}
                className="obsidian-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-xs font-semibold text-[var(--ak-gold)]">
                    {gem.roleTitleHi}
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-2">
                    <h4 className="text-xl font-bold text-[var(--ak-gold-champagne)]">
                      {gem.gemstoneNameHi}
                    </h4>
                    <span className="text-xs text-[var(--ak-muted)]">{gem.gemstoneNameEn}</span>
                  </div>
                  <div className="mt-1 text-xs font-medium text-amber-300">
                    {gem.priorityHi} · ग्रह: {gem.planetNameHi}
                  </div>
                  <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                    कुंडली स्थिति: {gem.planetStatusHi}
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[var(--ak-text)]/90">
                    {gem.whyRecommendedHi}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-[var(--ak-border)] space-y-1.5 text-xs text-[var(--ak-muted)] leading-relaxed">
                  <div>
                    <strong className="text-[var(--ak-text)]">उपरत्न विकल्प: </strong>
                    {gem.substituteHi}
                  </div>
                  <div>
                    <strong className="text-[var(--ak-text)]">धातु व उंगली: </strong>
                    {gem.metalHi} · {gem.fingerHi}
                  </div>
                  <div>
                    <strong className="text-[var(--ak-text)]">वजन: </strong>
                    {gem.weightRattiHi}
                  </div>
                  <div>
                    <strong className="text-[var(--ak-text)]">धारण समय: </strong>
                    {gem.dayAndTimeHi}
                  </div>
                  <div className="pt-1 text-[var(--ak-gold-champagne)] font-medium">
                    अभिमंत्रण मंत्र: {gem.purificationMantraHi}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Avoid Gemstones Caution Table */}
          <div className="obsidian-surface-sub rounded-2xl p-5 sm:p-6 border-amber-500/35">
            <h4 className="text-base font-bold text-amber-300">
              सावधानी: किन रत्नों से बचें (Avoid Gemstones)
            </h4>
            <p className="text-xs sm:text-sm text-[var(--ak-muted)] mt-1">
              {kundli.ascendant.rashiNameHi} लग्न में त्रिक भाव (6, 8, 12) के स्वामियों व छाया ग्रहों के रत्न बिना प्रत्यक्ष परामर्श के धारण नहीं करने चाहिए:
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {report.avoidGemstones.map((av) => (
                <div
                  key={av.planetNameHi}
                  className="obsidian-card rounded-xl p-3.5 text-xs leading-relaxed"
                >
                  <div className="font-bold text-[var(--ak-text)]">
                    {av.gemstoneNameHi} ({av.planetNameHi}) —{' '}
                    <span className="font-medium text-amber-300">{av.houseRoleHi}</span>
                  </div>
                  <p className="mt-1 text-[var(--ak-muted)]">{av.reasonHi}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION C: MANTRA SADHANA & INTERACTIVE 108 JAPA COUNTER */}
      {(activeFilter === 'all' || activeFilter === 'mantra') && (
        <div className="space-y-5">
          <div>
            <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
              3. मंत्र साधना एवं 108 जप माला काउंटर (Mantra Sadhana)
            </h3>
            <p className="text-xs sm:text-sm text-[var(--ak-muted)]">
              लग्नेश, इष्ट देव, वर्तमान महादशा/अंतर्दशा और दोष निवारण के प्रमाणिक वैदिक व बीज मंत्र। किसी भी मंत्र को चुनकर नीचे जप गिनती करें।
            </p>
          </div>

          {/* Interactive 108 Mala Japa Counter */}
          {activeMantra && (
            <div className="obsidian-card rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  सक्रिय जप साधना · {activeMantra.titleHi}
                </div>
                <div className="text-xl sm:text-2xl font-display font-bold text-[var(--ak-gold-champagne)] leading-snug">
                  {activeMantra.sanskritMantraHi}
                </div>
                <div className="text-xs sm:text-sm text-[var(--ak-muted)]">
                  <strong className="text-[var(--ak-text)]">बीज मंत्र: </strong>
                  {activeMantra.beejMantraHi} ·{' '}
                  <span>{activeMantra.bestDayAndTimeHi}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="px-4 py-2.5 obsidian-surface-sub rounded-xl text-center min-w-[116px]">
                  <div className="text-[11px] text-[var(--ak-muted)]">जप संख्या</div>
                  <div className="text-2xl font-bold font-mono-tabular text-[var(--ak-gold-champagne)]">
                    {currentBead} <span className="text-sm font-normal text-[var(--ak-muted)]">/ 108</span>
                  </div>
                  {completedMalas > 0 && (
                    <div className="text-[11px] font-semibold text-emerald-400 tabular-nums">
                      {completedMalas} माला पूर्ण
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setJapaCount((prev) => prev + 1)}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl obsidian-btn-gold active:scale-[0.98] text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>+1 मंत्र जप</span>
                </button>

                <button
                  type="button"
                  onClick={() => setJapaCount(0)}
                  aria-label="जप संख्या रीसेट करें"
                  className="min-h-[48px] px-3.5 py-2.5 rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>रीसेट</span>
                </button>
              </div>
            </div>
          )}

          {/* Mantra Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.mantras.map((m) => {
              const isSelected = activeMantra?.id === m.id;
              return (
                <article
                  key={m.id}
                  className={`rounded-2xl p-5 sm:p-6 transition-colors flex flex-col justify-between gap-4 ${
                    isSelected
                      ? 'obsidian-card border-[var(--ak-gold)]'
                      : 'obsidian-card'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-[var(--ak-gold)]">
                          {m.contextLabelHi}
                        </div>
                        <h4 className="mt-0.5 text-lg font-bold text-[var(--ak-text)]">
                          {m.titleHi}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectMantra(m.id)}
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? 'obsidian-btn-gold'
                            : 'obsidian-btn-outline'
                        }`}
                      >
                        {isSelected ? 'काउंटर में चयनित' : 'जप हेतु चुनें'}
                      </button>
                    </div>

                    <div className="mt-3 p-3.5 rounded-xl obsidian-surface-sub">
                      <div className="text-base font-bold text-[var(--ak-gold-champagne)] leading-relaxed">
                        {m.sanskritMantraHi}
                      </div>
                      <div className="mt-1.5 text-xs text-[var(--ak-muted)]">
                        <strong className="text-[var(--ak-text)]">बीज मंत्र: </strong>
                        {m.beejMantraHi}
                      </div>
                    </div>

                    <p className="mt-3 text-sm text-[var(--ak-muted)] leading-relaxed">
                      {m.benefitHi}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[var(--ak-border)] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ak-muted)]">
                    <span>
                      <strong className="text-[var(--ak-text)]">आराध्य: </strong>
                      {m.deityHi}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="text-[var(--ak-text)]">संख्या: </strong>
                      {m.japaCountHi}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="text-[var(--ak-text)]">समय: </strong>
                      {m.bestDayAndTimeHi}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Classical Disclaimer */}
      <div className="text-xs text-[var(--ak-muted)] obsidian-surface-sub rounded-xl px-4 py-3 leading-relaxed">
        नोट: वैदिक मंत्र साधना, दान और सात्विक जीवनशैली पूर्णतः सुरक्षित एवं सभी के लिए लाभकारी हैं। कोई भी मूल्यवान रत्न (विशेषकर नीलम, मूंगा या गोमेद) स्थायी रूप से धारण करने से पूर्व रत्न की शुद्धता और 3-दिवसीय परीक्षण (Trial) अवश्य करें।
      </div>
    </section>
  );
};
