import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { GRAHA_META } from '../lib/vedicEngine';
import type {
  AntardashaPeriod,
  GrahaId,
  KundliResult,
  PratyantardashaPeriod,
  TraditionalDashaEntry,
} from '../types/kundli';

interface DashaSectionProps {
  kundli: KundliResult;
  language?: 'hi-IN' | 'en-IN';
}

const VIMSHOTTARI_DASHA_ORDER: { lord: GrahaId; years: number }[] = [
  { lord: 'Ketu', years: 7 },
  { lord: 'Shukra', years: 20 },
  { lord: 'Surya', years: 6 },
  { lord: 'Chandra', years: 10 },
  { lord: 'Mangal', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Guru', years: 16 },
  { lord: 'Shani', years: 19 },
  { lord: 'Budha', years: 17 },
];

function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const HINDI_MONTHS = [
  'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
  'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर',
];

function formatHindiDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${String(d).padStart(2, '0')} ${HINDI_MONTHS[m - 1]} ${y}`;
}

function buildSookshmaPeriods(pd: PratyantardashaPeriod): {
  lordNameHi: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}[] {
  const startMs = new Date(`${pd.startDate}T00:00:00Z`).getTime();
  const endMs = new Date(`${pd.endDate}T00:00:00Z`).getTime();
  const totalMs = Math.max(1000 * 60 * 60 * 24, endMs - startMs);
  const startIdx = Math.max(
    0,
    VIMSHOTTARI_DASHA_ORDER.findIndex((d) => d.lord === (pd.lordId as GrahaId))
  );
  const nowMs = Date.now();
  let cursor = startMs;
  const rows: { lordNameHi: string; startDate: string; endDate: string; isCurrent: boolean }[] = [];

  for (let i = 0; i < 9; i++) {
    const item = VIMSHOTTARI_DASHA_ORDER[(startIdx + i) % 9];
    const span = totalMs * (item.years / 120);
    const segEnd = i === 8 ? endMs : cursor + span;
    rows.push({
      lordNameHi: GRAHA_META[item.lord].nameHi,
      startDate: formatIsoDate(new Date(cursor)),
      endDate: formatIsoDate(new Date(segEnd)),
      isCurrent: nowMs >= cursor && nowMs <= segEnd,
    });
    cursor = segEnd;
  }
  return rows;
}

export const DashaSection: React.FC<DashaSectionProps> = ({
  kundli,
  language = 'hi-IN',
}) => {
  const isEn = language.startsWith('en');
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
              {formatHindiDate(p.startDate)} → {formatHindiDate(p.endDate)}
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
            चंद्रमा के जन्म नक्षत्र ({kundli.moonSignInfo.nakshatraNameHi}, चरण {kundli.moonSignInfo.pada}) पर आधारित सूक्ष्म समय-चक्र।
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub overflow-x-auto max-w-full">
          {(
            [
              { id: 'vimshottari', label: 'विम्शोत्तरी' },
              { id: 'yogini', label: 'योगिनी (36व)' },
              { id: 'ashtottari', label: 'अष्टोत्तरी (108व)' },
              { id: 'chara', label: 'जैमिनी चर' },
              { id: 'kalachakra', label: 'कालचक्र' },
              { id: 'narayana', label: 'नारायण' },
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
              {sys.label}
            </button>
          ))}
        </div>
      </div>

      {/* VIMSHOTTARI 5-LEVEL INTERACTIVE TIMELINE */}
      {dashaSystem === 'vimshottari' && (
        <div className="space-y-5">
          {kundli.currentMahadasha && (
            <div className="obsidian-card rounded-2xl p-5 sm:p-6">
              <div className="text-xs font-semibold text-[var(--ak-gold)]">
                वर्तमान सक्रिय विम्शोत्तरी दशा
              </div>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-[var(--ak-muted)]">महादशा</div>
                  <div className="mt-0.5 text-xl font-bold text-[var(--ak-gold-champagne)]">
                    {kundli.currentMahadasha.lordNameHi} महादशा
                  </div>
                  <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                    {formatHindiDate(kundli.currentMahadasha.startDate)} से{' '}
                    {formatHindiDate(kundli.currentMahadasha.endDate)} तक
                  </div>
                </div>

                {kundli.currentAntardasha && (
                  <div>
                    <div className="text-xs text-[var(--ak-muted)]">अंतर्दशा</div>
                    <div className="mt-0.5 text-xl font-bold text-[var(--ak-text)]">
                      {kundli.currentMahadasha.lordNameHi} – {kundli.currentAntardasha.lordNameHi}
                    </div>
                    <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                      {formatHindiDate(kundli.currentAntardasha.startDate)} से{' '}
                      {formatHindiDate(kundli.currentAntardasha.endDate)} तक
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="obsidian-card rounded-2xl divide-y divide-[var(--ak-border)] overflow-hidden">
            {kundli.mahadashas.map((md) => {
              const isExpanded = expandedLord === md.lordId;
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
                          {md.lordNameHi} महादशा
                        </span>
                        <span className="text-xs text-[var(--ak-muted)] tabular-nums">
                          ({md.yearsTotal} वर्ष)
                        </span>
                        {md.isCurrent && (
                          <span className="text-xs font-semibold text-emerald-400">
                            · वर्तमान में सक्रिय
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                        {formatHindiDate(md.startDate)} — {formatHindiDate(md.endDate)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[var(--ak-gold)] shrink-0">
                      <span className="hidden sm:inline">
                        {isExpanded ? 'छिपाएँ' : 'अंतर्दशा व प्रत्यंतर देखें'}
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="bg-[var(--ak-bg-secondary)] px-4 sm:px-6 py-4 border-t border-[var(--ak-border)] space-y-3">
                      <div className="text-xs font-semibold text-[var(--ak-gold)]">
                        {md.lordNameHi} महादशा → अंतर्दशा (किसी अंतर्दशा पर क्लिक कर प्रत्यंतर व सूक्ष्म दशा खोलें)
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
                                    {md.lordNameHi} – {ad.lordNameHi}
                                  </span>
                                  <span className="text-[var(--ak-muted)] tabular-nums">
                                    {ad.durationMonths} माह
                                  </span>
                                </div>
                                <div className="mt-1 text-[var(--ak-muted)] tabular-nums">
                                  {formatHindiDate(ad.startDate)} → {formatHindiDate(ad.endDate)}
                                </div>
                              </button>

                              {/* Level 3: Pratyantardasha */}
                              {isAdOpen && ad.pratyantardashas && (
                                <div className="mt-3 pt-2.5 border-t border-[var(--ak-border)] space-y-1.5">
                                  <div className="text-[11px] font-semibold text-[var(--ak-gold)]">
                                    प्रत्यंतर दशा (PD — क्लिक कर सूक्ष्म देखें)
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
                                            {pd.lordNameHi}
                                          </span>
                                          <span className="text-[var(--ak-muted)] tabular-nums">
                                            {pd.startDate} → {pd.endDate}
                                          </span>
                                        </button>

                                        {/* Level 4: Sookshma Dasha */}
                                        {isPdOpen && (
                                          <div className="mt-2 pt-1.5 border-t border-[var(--ak-border)] space-y-1 text-[10px]">
                                            <div className="text-[var(--ak-gold)] font-semibold">
                                              सूक्ष्म दशा (Sookshma):
                                            </div>
                                            {buildSookshmaPeriods(pd).map((sk, sIdx) => (
                                              <div
                                                key={sIdx}
                                                className={`flex items-center justify-between ${
                                                  sk.isCurrent
                                                    ? 'text-emerald-400 font-bold'
                                                    : 'text-[var(--ak-muted)]'
                                                }`}
                                              >
                                                <span>{sk.lordNameHi}</span>
                                                <span className="tabular-nums">
                                                  {sk.startDate} → {sk.endDate}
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
