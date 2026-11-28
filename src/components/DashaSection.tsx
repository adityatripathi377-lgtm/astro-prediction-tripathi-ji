import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { computePranaPeriods, computeSookshmaPeriods } from '../lib/advancedJyotish';
import { formatRemainingDuration, getKundliSpecificDashaReading } from '../lib/grahaDeepAnalysis';
import { NAKSHATRAS, resolveDashaDaysPerYear } from '../lib/vedicEngine';
import type {
  AntardashaPeriod,
  KundliResult,
  TraditionalDashaEntry,
} from '../types/kundli';

interface DashaSectionProps {
  kundli: KundliResult;
  language?: 'hi-IN' | 'en-IN';
}

const HINDI_MONTHS = [
  'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
  'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर',
];

const EN_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatLocalizedDate(isoDate: string, isEn: boolean): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const monthLabel = isEn ? EN_MONTHS[m - 1] : HINDI_MONTHS[m - 1];
  return `${String(d).padStart(2, '0')} ${monthLabel} ${y}`;
}

function formatSubDayDateTime(ms: number | undefined, fallbackIso: string | undefined, isEn: boolean): string {
  if (typeof ms === 'number' && Number.isFinite(ms)) {
    const dt = new Date(ms);
    const d = String(dt.getUTCDate()).padStart(2, '0');
    const months = isEn ? EN_MONTHS : HINDI_MONTHS;
    const m = months[dt.getUTCMonth()] || String(dt.getUTCMonth() + 1);
    const hh = String(dt.getUTCHours()).padStart(2, '0');
    const mm = String(dt.getUTCMinutes()).padStart(2, '0');
    return `${d} ${m} ${hh}:${mm}`;
  }
  return fallbackIso || '';
}

export const DashaSection: React.FC<DashaSectionProps> = ({
  kundli,
  language = 'hi-IN',
}) => {
  const isEn = language.startsWith('en');
  const daysPerYear = resolveDashaDaysPerYear(kundli.calculationSettings.dashaYearConvention);
  const [dashaSystem, setDashaSystem] = useState<
    'vimshottari' | 'yogini' | 'ashtottari' | 'chara' | 'kalachakra' | 'narayana'
  >('vimshottari');

  const initialExpanded =
    kundli.currentMahadasha?.lordId || kundli.mahadashas[0]?.lordId || null;
  const [expandedLord, setExpandedLord] = useState<string | null>(initialExpanded);
  const [expandedAdKey, setExpandedAdKey] = useState<string | null>(
    kundli.currentMahadasha && kundli.currentAntardasha
      ? `${kundli.currentMahadasha.lordId}-${kundli.currentAntardasha.lordId}`
      : null
  );
  const [expandedPdKey, setExpandedPdKey] = useState<string | null>(null);
  const [expandedSkKey, setExpandedSkKey] = useState<string | null>(null);

  const nowMs = Date.now();
  const activeReading = kundli.currentMahadasha
    ? getKundliSpecificDashaReading(kundli, kundli.currentMahadasha, kundli.currentAntardasha)
    : null;

  const renderTraditionalList = (
    periods: TraditionalDashaEntry[],
    ruleNote: string,
    headerExtra?: string
  ) => (
    <div className="space-y-4">
      <div className="obsidian-card rounded-2xl p-4 sm:p-5 text-xs sm:text-sm text-[var(--ak-muted)]">
        {headerExtra && (
          <div className="font-bold text-[var(--ak-gold-champagne)] mb-1">{headerExtra}</div>
        )}
        <div>{ruleNote}</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {periods.map((p, idx) => (
          <div
            key={`${p.lordNameEn}-${idx}`}
            className={`obsidian-card rounded-2xl p-4 space-y-2 ${
              p.isCurrent ? 'border-[var(--ak-gold)] shadow-[0_0_0_1px_rgba(198,161,91,0.3)]' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-base text-[var(--ak-gold-champagne)]">
                {isEn ? p.lordNameEn : p.lordNameHi}
              </div>
              <span className="text-xs font-mono-tabular text-[var(--ak-gold)]">
                {p.yearsOrMonths}
              </span>
            </div>
            <div className="text-xs text-[var(--ak-muted)] tabular-nums">
              {formatLocalizedDate(p.startDate, isEn)} → {formatLocalizedDate(p.endDate, isEn)}
            </div>
            {p.isCurrent && (
              <div className="text-xs font-semibold text-emerald-400">
                {isEn ? 'Currently Active' : 'वर्तमान सक्रिय अवधि'}
              </div>
            )}
            <div className="text-xs text-[var(--ak-text)] leading-relaxed pt-1 border-t border-[var(--ak-border)]">
              {isEn ? p.themeEn : p.themeHi}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <section className="space-y-6">
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
            {isEn
              ? 'Vimshottari (5-Level) & Classical Dasha Systems'
              : 'संपूर्ण दशा तंत्र (विम्शोत्तरी · योगिनी · अष्टोत्तरी · चर · कालचक्र)'}
          </h2>
          <p className="text-sm text-[var(--ak-muted)] mt-1">
            {isEn ? (
              <>
                5-level cycle computed from Moon&apos;s Nakshatra (
                {NAKSHATRAS.find((n) => n.nameHi === kundli.moonSignInfo.nakshatraNameHi)?.nameEn ??
                  kundli.moonSignInfo.nakshatraNameHi}
                , Pada {kundli.moonSignInfo.pada}) · Year Basis:{' '}
                <strong className="text-[var(--ak-gold)]">{daysPerYear} days/yr</strong>.
              </>
            ) : (
              <>
                चंद्रमा के जन्म नक्षत्र ({kundli.moonSignInfo.nakshatraNameHi}, चरण {kundli.moonSignInfo.pada}) पर आधारित 5-स्तरीय समय-चक्र · वर्ष मान:{' '}
                <strong className="text-[var(--ak-gold)]">{daysPerYear} दिन/वर्ष</strong>।
              </>
            )}
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub overflow-x-auto max-w-full">
          {(
            [
              { id: 'vimshottari', hi: 'विम्शोत्तरी', en: 'Vimshottari' },
              { id: 'yogini', hi: 'योगिनी (36व)', en: 'Yogini (36y)' },
              { id: 'ashtottari', hi: 'अष्टोत्तरी (108व)', en: 'Ashtottari (108y)' },
              { id: 'chara', hi: 'जैमिनी चर', en: 'Jaimini Chara' },
              { id: 'kalachakra', hi: 'कालचक्र', en: 'Kalachakra' },
              { id: 'narayana', hi: 'नारायण', en: 'Narayana' },
            ] as const
          ).map((sys) => (
            <button
              key={sys.id}
              type="button"
              onClick={() => setDashaSystem(sys.id)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                dashaSystem === sys.id ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
              }`}
            >
              {isEn ? sys.en : sys.hi}
            </button>
          ))}
        </div>
      </div>

      {/* VIMSHOTTARI 5-LEVEL INTERACTIVE TIMELINE */}
      {dashaSystem === 'vimshottari' && (
        <div className="space-y-5">
          {kundli.currentMahadasha && (
            <div className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="text-xs font-semibold text-[var(--ak-gold)]">
                {isEn ? 'Currently Active Vimshottari Dasha & Remaining Duration' : 'वर्तमान सक्रिय विम्शोत्तरी दशा एवं शेष अवधि'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="obsidian-surface-sub rounded-xl p-4">
                  <div className="text-xs text-[var(--ak-muted)]">{isEn ? 'Mahadasha' : 'महादशा'}</div>
                  <div className="mt-0.5 text-xl font-bold text-[var(--ak-gold-champagne)]">
                    {isEn
                      ? `${kundli.currentMahadasha.lordId} Mahadasha`
                      : `${kundli.currentMahadasha.lordNameHi} महादशा`}
                  </div>
                  <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                    {formatLocalizedDate(kundli.currentMahadasha.startDate, isEn)} →{' '}
                    {formatLocalizedDate(kundli.currentMahadasha.endDate, isEn)}
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-emerald-400 tabular-nums">
                    {isEn ? 'Remaining:' : 'शेष अवधि:'}{' '}
                    {formatRemainingDuration(
                      kundli.currentMahadasha.endMs ??
                        Date.parse(`${kundli.currentMahadasha.endDate}T23:59:59Z`),
                      nowMs,
                      isEn
                    )}
                  </div>
                </div>

                {kundli.currentAntardasha && (
                  <div className="obsidian-surface-sub rounded-xl p-4">
                    <div className="text-xs text-[var(--ak-muted)]">{isEn ? 'Antardasha' : 'अंतर्दशा'}</div>
                    <div className="mt-0.5 text-xl font-bold text-[var(--ak-text)]">
                      {isEn
                        ? `${kundli.currentMahadasha.lordId} – ${kundli.currentAntardasha.lordId}`
                        : `${kundli.currentMahadasha.lordNameHi} – ${kundli.currentAntardasha.lordNameHi}`}
                    </div>
                    <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                      {formatLocalizedDate(kundli.currentAntardasha.startDate, isEn)} →{' '}
                      {formatLocalizedDate(kundli.currentAntardasha.endDate, isEn)}
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-emerald-400 tabular-nums">
                      {isEn ? 'Remaining:' : 'शेष अवधि:'}{' '}
                      {formatRemainingDuration(
                        kundli.currentAntardasha.endMs ??
                          Date.parse(`${kundli.currentAntardasha.endDate}T23:59:59Z`),
                        nowMs,
                        isEn
                      )}
                    </div>
                  </div>
                )}
              </div>

              {activeReading && (
                <div className="obsidian-surface-sub rounded-xl p-4 space-y-2 border border-[var(--ak-gold)]/35">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                      {isEn ? activeReading.titleEn : activeReading.titleHi}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-[var(--ak-gold)]">
                      {isEn ? activeReading.basisEn : activeReading.basisHi}
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--ak-text)] leading-relaxed">
                    {isEn ? activeReading.readingEn : activeReading.readingHi}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(isEn ? activeReading.focusAreasEn : activeReading.focusAreasHi).map((fa) => (
                      <span
                        key={fa}
                        className="px-2 py-0.5 rounded bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-[11px] text-[var(--ak-muted)]"
                      >
                        {fa}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="obsidian-card rounded-2xl divide-y divide-[var(--ak-border)] overflow-hidden">
            {kundli.mahadashas.map((md) => {
              const isExpanded = expandedLord === md.lordId;
              const mdSpecific = isExpanded ? getKundliSpecificDashaReading(kundli, md, null) : null;
              return (
                <div key={md.lordId}>
                  <button
                    type="button"
                    onClick={() => setExpandedLord(isExpanded ? null : md.lordId)}
                    className={`w-full min-h-[58px] px-5 py-3.5 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                      md.isCurrent
                        ? 'bg-[var(--ak-gold)]/10 hover:bg-[var(--ak-gold)]/15'
                        : 'hover:bg-[var(--ak-bg-secondary)]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-base font-bold text-[var(--ak-gold-champagne)]">
                          {isEn ? `${md.lordId} Mahadasha` : `${md.lordNameHi} महादशा`}
                        </span>
                        <span className="text-xs text-[var(--ak-muted)] tabular-nums">
                          ({md.yearsTotal} {isEn ? 'yrs' : 'वर्ष'})
                        </span>
                        {md.isCurrent && (
                          <span className="text-xs font-semibold text-emerald-400">
                            · {isEn ? 'Currently Active' : 'वर्तमान में सक्रिय'}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                        {formatLocalizedDate(md.startDate, isEn)} — {formatLocalizedDate(md.endDate, isEn)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[var(--ak-gold)] shrink-0">
                      <span className="hidden sm:inline">
                        {isExpanded
                          ? isEn ? 'Hide' : 'छिपाएँ'
                          : isEn ? 'View Antardasha & Sub-Periods' : 'अंतर्दशा व प्रत्यंतर देखें'}
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="bg-[var(--ak-bg-secondary)] px-4 sm:px-6 py-4 border-t border-[var(--ak-border)] space-y-3">
                      {mdSpecific && (
                        <div className="rounded-xl border border-[var(--ak-border)] bg-[var(--ak-card)]/70 p-3.5 space-y-1">
                          <div className="text-xs font-bold text-[var(--ak-gold-champagne)]">
                            {isEn ? mdSpecific.basisEn : mdSpecific.basisHi}
                          </div>
                          <p className="text-xs text-[var(--ak-text)]/90 leading-relaxed">
                            {isEn ? mdSpecific.readingEn : mdSpecific.readingHi}
                          </p>
                        </div>
                      )}

                      <div className="text-xs font-semibold text-[var(--ak-gold)]">
                        {isEn
                          ? `${md.lordId} Mahadasha → Antardasha (Click any Antardasha for Pratyantardasha & Sookshma)`
                          : `${md.lordNameHi} महादशा → अंतर्दशा (किसी अंतर्दशा पर क्लिक कर प्रत्यंतर व सूक्ष्म दशा खोलें)`}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {md.antardashas.map((ad: AntardashaPeriod) => {
                          const adKey = `${md.lordId}-${ad.lordId}`;
                          const isAdOpen = expandedAdKey === adKey;
                          return (
                            <div
                              key={ad.lordId}
                              className={`rounded-xl border p-3 text-xs transition-colors ${
                                ad.isCurrent
                                  ? 'border-[var(--ak-gold)] bg-[var(--ak-card)]'
                                  : 'border-[var(--ak-border)] bg-[var(--ak-card)]/70'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setExpandedAdKey(isAdOpen ? null : adKey)}
                                className="w-full text-left cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`font-bold text-sm ${
                                      ad.isCurrent
                                        ? 'text-[var(--ak-gold-champagne)]'
                                        : 'text-[var(--ak-text)]'
                                    }`}
                                  >
                                    {isEn ? `${md.lordId} – ${ad.lordId}` : `${md.lordNameHi} – ${ad.lordNameHi}`}
                                  </span>
                                  <span className="text-[var(--ak-muted)] tabular-nums">
                                    {ad.durationMonths} {isEn ? 'mo' : 'माह'}
                                  </span>
                                </div>
                                <div className="mt-1 text-[var(--ak-muted)] tabular-nums">
                                  {formatLocalizedDate(ad.startDate, isEn)} → {formatLocalizedDate(ad.endDate, isEn)}
                                </div>
                              </button>

                              {/* Level 3: Pratyantardasha */}
                              {isAdOpen && ad.pratyantardashas && (
                                <div className="mt-3 pt-2.5 border-t border-[var(--ak-border)] space-y-1.5">
                                  <div className="text-[11px] font-semibold text-[var(--ak-gold)]">
                                    {isEn
                                      ? 'Pratyantardasha (PD — click for Sookshma)'
                                      : 'प्रत्यंतर दशा (PD — क्लिक कर सूक्ष्म देखें)'}
                                  </div>
                                  {ad.pratyantardashas.map((pd) => {
                                    const pdKey = `${adKey}-${pd.lordId}`;
                                    const isPdOpen = expandedPdKey === pdKey;
                                    return (
                                      <div
                                        key={pdKey}
                                        className={`rounded-lg px-2 py-1.5 ${
                                          pd.isCurrent
                                            ? 'bg-[var(--ak-gold)]/15 border border-[var(--ak-gold)]/50'
                                            : 'bg-[var(--ak-bg-secondary)]'
                                        }`}
                                      >
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedPdKey(isPdOpen ? null : pdKey)
                                          }
                                          className="w-full text-left flex items-center justify-between gap-1 text-[11px] cursor-pointer"
                                        >
                                          <span className="font-semibold text-[var(--ak-text)]">
                                            {isEn ? pd.lordId : pd.lordNameHi}
                                          </span>
                                          <span className="text-[var(--ak-muted)] tabular-nums">
                                            {formatLocalizedDate(pd.startDate, isEn)} → {formatLocalizedDate(pd.endDate, isEn)}
                                          </span>
                                        </button>

                                        {/* Level 4: Sookshma & Level 5: Prana Dasha */}
                                        {isPdOpen && (
                                          <div className="mt-2 pt-1.5 border-t border-[var(--ak-border)] space-y-1 text-[10px]">
                                            <div className="text-[var(--ak-gold)] font-semibold">
                                              {isEn
                                                ? 'Sookshma Dasha (Click for Prana):'
                                                : 'सूक्ष्म दशा (Sookshma — क्लिक कर प्राण देखें):'}
                                            </div>
                                            {computeSookshmaPeriods(pd, new Date()).map((sk, sIdx) => {
                                              const skKey = `${pdKey}-${sk.lordId}-${sIdx}`;
                                              const isSkOpen = expandedSkKey === skKey;
                                              return (
                                                <div key={skKey} className="rounded bg-[var(--ak-card)]/60 px-1.5 py-1">
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setExpandedSkKey(isSkOpen ? null : skKey)
                                                    }
                                                    className={`w-full text-left flex items-center justify-between cursor-pointer ${
                                                      sk.isCurrent
                                                        ? 'text-emerald-400 font-bold'
                                                        : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                                                    }`}
                                                  >
                                                    <span>{isEn ? sk.lordId : sk.lordNameHi}</span>
                                                    <span className="tabular-nums">
                                                      {formatLocalizedDate(sk.startDate, isEn)} → {formatLocalizedDate(sk.endDate, isEn)}
                                                    </span>
                                                  </button>

                                                  {isSkOpen && (
                                                    <div className="mt-1.5 pt-1 border-t border-[var(--ak-border)] space-y-0.5 pl-1.5">
                                                      <div className="text-[9px] font-semibold text-[var(--ak-gold)]">
                                                        {isEn
                                                          ? 'Prana Dasha (Hour/Day Level):'
                                                          : 'प्राण दशा (Prana — घंटा/दिन स्तर):'}
                                                      </div>
                                                      {computePranaPeriods(sk, new Date()).map((pr, pIdx) => (
                                                        <div
                                                          key={pIdx}
                                                          className={`flex items-center justify-between text-[9px] ${
                                                            pr.isCurrent
                                                              ? 'text-emerald-300 font-bold'
                                                              : 'text-[var(--ak-muted)]'
                                                          }`}
                                                        >
                                                          <span>{isEn ? pr.lordId : pr.lordNameHi}</span>
                                                          <span className="tabular-nums">
                                                            {formatSubDayDateTime(pr.startMs, pr.startDate, isEn)} →{' '}
                                                            {formatSubDayDateTime(pr.endMs, pr.endDate, isEn)}
                                                          </span>
                                                        </div>
                                                      ))}
                                                    </div>
                                                  )}
                                                </div>
                                              );
                                            })}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {dashaSystem === 'yogini' && kundli.multiDasha && (
        renderTraditionalList(
          kundli.multiDasha.yogini.periods,
          kundli.multiDasha.yogini.ruleNoteHi,
          `प्रारंभिक योगिनी: ${kundli.multiDasha.yogini.startingYoginiHi}`
        )
      )}

      {dashaSystem === 'ashtottari' && kundli.multiDasha && (
        renderTraditionalList(
          kundli.multiDasha.ashtottari.periods,
          kundli.multiDasha.ashtottari.ruleNoteHi,
          kundli.multiDasha.ashtottari.applicable
            ? 'आपकी कुंडली में अष्टोत्तरी दशा शास्त्रीय रूप से लागू होती है'
            : 'संदर्भ हेतु अष्टोत्तरी दशा तालिका'
        )
      )}

      {dashaSystem === 'chara' && kundli.multiDasha && (
        renderTraditionalList(
          kundli.multiDasha.chara.periods,
          kundli.multiDasha.chara.ruleNoteHi,
          `जैमिनी चर दशा क्रम: ${kundli.multiDasha.chara.directionHi}`
        )
      )}

      {dashaSystem === 'kalachakra' && kundli.multiDasha && (
        renderTraditionalList(
          kundli.multiDasha.kalachakra.periods,
          kundli.multiDasha.kalachakra.ruleNoteHi,
          `देह राशि: ${kundli.multiDasha.kalachakra.dehaSignHi} · जीव राशि: ${kundli.multiDasha.kalachakra.jeevaSignHi}`
        )
      )}

      {dashaSystem === 'narayana' && kundli.multiDasha && (
        renderTraditionalList(
          kundli.multiDasha.narayana.periods,
          kundli.multiDasha.narayana.ruleNoteHi,
          `प्रारंभिक राशि: ${kundli.multiDasha.narayana.startingSignHi}`
        )
      )}
    </section>
  );
};
