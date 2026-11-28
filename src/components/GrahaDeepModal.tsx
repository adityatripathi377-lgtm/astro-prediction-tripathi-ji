import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Compass,
  Eye,
  Home,
  Layers,
  Orbit,
  Sparkles,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import { buildGrahaDeepProfile } from '../lib/grahaDeepAnalysis';
import type { DivisionId, GrahaId, KundliResult } from '../types/kundli';

interface GrahaDeepModalProps {
  isOpen: boolean;
  kundli: KundliResult;
  planetId: GrahaId;
  vargaId?: DivisionId;
  language?: 'hi-IN' | 'en-IN';
  onClose: () => void;
  onSelectPlanet: (id: GrahaId) => void;
  onAskAi?: (question: string) => void;
}

type ModalTabId =
  | 'overview'
  | 'position'
  | 'strength'
  | 'aspects'
  | 'conjunctions'
  | 'houseEffects'
  | 'dashaEffects'
  | 'detailedInterpretation';

const MODAL_TABS: {
  id: ModalTabId;
  hi: string;
  en: string;
  icon: typeof Sparkles;
}[] = [
  { id: 'overview', hi: '1. सारांश', en: '1. Overview', icon: Sparkles },
  { id: 'position', hi: '2. स्थिति व नक्षत्र', en: '2. Position', icon: Compass },
  { id: 'strength', hi: '3. षड्बल व अवस्था', en: '3. Strength', icon: Zap },
  { id: 'aspects', hi: '4. दृष्टि संबंध', en: '4. Aspects', icon: Eye },
  { id: 'conjunctions', hi: '5. युति एवं अंश', en: '5. Conjunctions', icon: Orbit },
  { id: 'houseEffects', hi: '6. भाव एवं स्वामित्व', en: '6. House Effects', icon: Home },
  { id: 'dashaEffects', hi: '7. दशा प्रभाव', en: '7. Dasha Effects', icon: Timer },
  { id: 'detailedInterpretation', hi: '8. जीवन क्षेत्र फल', en: '8. Interpretation', icon: Layers },
];

export const GrahaDeepModal: React.FC<GrahaDeepModalProps> = ({
  isOpen,
  kundli,
  planetId,
  vargaId,
  language = 'hi-IN',
  onClose,
  onSelectPlanet,
  onAskAi,
}) => {
  const isEn = language.startsWith('en');
  const [activeTab, setActiveTab] = useState<ModalTabId>('overview');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const profile = useMemo(
    () => buildGrahaDeepProfile(kundli, planetId, vargaId),
    [kundli, planetId, vargaId]
  );

  if (!isOpen) return null;

  const { planet, vargaContext, shadbala, dispositor } = profile;

  const handleAskAboutPlanet = () => {
    if (!onAskAi) return;
    const q = vargaContext
      ? isEn
        ? `Please interpret my ${planet.nameEn} placed in ${vargaContext.placement.rashiNameEn ?? vargaContext.placement.rashiNameHi} (House ${vargaContext.placement.houseNumber}) in ${vargaContext.chart.id} (${vargaContext.chart.nameEn}) along with D1 House ${planet.house} (${profile.position.rashiEn}, ${profile.strength.dignityEn}).`
        : `${vargaContext.chart.id} (${vargaContext.chart.nameHi}) में ${planet.nameHi} (${vargaContext.placement.rashiNameHi}, भाव ${vargaContext.placement.houseNumber}) और लग्न कुंडली भाव ${planet.house} (${profile.position.rashiHi}, ${profile.strength.dignityHi}) का क्या फल होगा?`
      : isEn
        ? `Please give a deep reading for my ${planet.nameEn} placed in House ${planet.house} (${profile.position.rashiEn} ${profile.position.degreeFormatted}, ${profile.position.nakshatraEn} Pada ${profile.position.pada}, ${profile.strength.dignityEn}).`
        : `मेरी कुंडली में ${planet.nameHi} (${profile.position.rashiHi} ${profile.position.degreeFormatted}, ${profile.position.nakshatraHi} चरण ${profile.position.pada}, भाव ${planet.house}, ${profile.strength.dignityHi}) की संपूर्ण व्याख्या करें।`;
    onAskAi(q);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? `${planet.nameEn} Deep Analysis` : `${planet.nameHi} गहन विश्लेषण`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
    >
      <div className="obsidian-card rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-[var(--ak-gold)]/50 shadow-2xl">
        {/* Top Modal Header + 9-Graha Quick Switcher */}
        <div className="p-4 sm:p-5 border-b border-[var(--ak-border)] bg-[var(--ak-bg-secondary)]/80 space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ak-gold)] font-semibold">
                <span>
                  {isEn ? 'GRAHA DEEP EXPLORER (8-SECTION REPORT)' : 'संपूर्ण ग्रह विश्लेषण (8-चरणीय रिपोर्ट)'}
                </span>
                {planet.isRetrograde && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px]">
                    {isEn ? 'Retrograde' : 'वक्री'}
                  </span>
                )}
                {planet.isCombust && (
                  <span className="px-2 py-0.5 rounded bg-red-500/15 border border-red-500/40 text-red-300 text-[10px]">
                    {isEn ? 'Combust' : 'अस्त'}
                  </span>
                )}
                {profile.strength.isMoolTrikona && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px]">
                    {isEn ? 'Mool Trikona' : 'मूलत्रिकोण'}
                  </span>
                )}
              </div>
              <h2 className="mt-1 text-xl sm:text-2xl font-display font-bold text-[var(--ak-gold-champagne)] truncate">
                {isEn ? `${planet.nameEn} (${planet.nameHi})` : `${planet.nameHi} (${planet.nameEn})`} —{' '}
                <span className="text-[var(--ak-text)]">
                  {isEn ? profile.position.rashiEn : profile.position.rashiHi} ·{' '}
                  {profile.position.degreeFormatted}
                </span>
              </h2>
              <p className="text-xs text-[var(--ak-muted)] mt-0.5 tabular-nums">
                {isEn
                  ? `House ${planet.house} (Chalit H${planet.bhavaChalitHouse}) · ${profile.position.nakshatraEn} Pada ${planet.pada} · ${profile.strength.dignityEn}`
                  : `लग्न भाव ${planet.house} (चलित ${planet.bhavaChalitHouse}) · ${profile.position.nakshatraHi} चरण ${planet.pada} · ${profile.strength.dignityHi}`}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close modal' : 'बंद करें'}
              className="min-h-[40px] min-w-[40px] rounded-xl obsidian-btn-outline flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 9-Graha Quick Switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {kundli.planets.map((g) => {
              const active = g.id === planet.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSelectPlanet(g.id)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    active
                      ? 'obsidian-btn-gold'
                      : 'obsidian-surface-sub text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                  }`}
                >
                  {isEn ? g.nameEn : g.nameHi}
                </button>
              );
            })}
          </div>

          {/* Optional Varga Context Spotlight */}
          {vargaContext && (
            <div className="rounded-xl bg-[#C6A15B]/15 border border-[#C6A15B]/45 px-3.5 py-2 text-xs text-[var(--ak-gold-champagne)] flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>{isEn ? 'Varga Spotlight:' : 'वर्ग संदर्भ:'}</strong>{' '}
                {isEn ? vargaContext.vargaRoleEn : vargaContext.vargaRoleHi}
              </span>
              <span className="text-[11px] font-mono-tabular text-[var(--ak-gold)]">
                {vargaContext.chart.id} · {isEn ? vargaContext.chart.domainEn : vargaContext.chart.domainHi}
              </span>
            </div>
          )}

          {/* 8-Tab Navigation Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
            {MODAL_TABS.map((tab) => {
              const Icon = tab.icon;
              const isTabActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
                    isTabActive
                      ? 'bg-[var(--ak-gold)] text-[#070B18]'
                      : 'obsidian-surface-sub text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{isEn ? tab.en : tab.hi}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-sm">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2">
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? 'Planetary Synthesis' : 'इस कुंडली में ग्रह सारांश'}
                </div>
                <p className="text-[var(--ak-text)] leading-relaxed">
                  {isEn ? profile.overview.summaryEn : profile.overview.summaryHi}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(isEn ? profile.overview.keyHighlightsEn : profile.overview.keyHighlightsHi).map(
                  (hl, idx) => (
                    <div
                      key={idx}
                      className="obsidian-surface-sub rounded-xl px-4 py-3 text-xs sm:text-sm font-medium text-[var(--ak-gold-champagne)]"
                    >
                      ✦ {hl}
                    </div>
                  )
                )}
              </div>

              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2.5">
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? 'Core Natural Significations (Karakatvas)' : 'मुख्य नैसर्गिक कारकत्व'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(isEn ? profile.overview.karakatvasEn : profile.overview.karakatvasHi).map((k) => (
                    <span
                      key={k}
                      className="px-3 py-1 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)]"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>

              {onAskAi && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleAskAboutPlanet}
                    className="min-h-[42px] px-4 py-2 rounded-xl obsidian-btn-gold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {isEn
                        ? `Ask Astro Vaani AI about ${planet.nameEn}`
                        : `${planet.nameHi} के बारे में Astro Vaani AI से पूछें`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: POSITION */}
          {activeTab === 'position' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="obsidian-surface-sub rounded-xl p-3.5">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'D1 Rashi & Exact Degree' : 'राशि एवं सटीक अंश'}</div>
                  <div className="mt-1 text-sm font-bold text-[var(--ak-gold-champagne)] font-mono-tabular">
                    {isEn ? profile.position.rashiEn : profile.position.rashiHi} · {profile.position.degreeFormatted}
                  </div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3.5">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Nakshatra · Pada · Deity' : 'नक्षत्र · चरण · देवता'}</div>
                  <div className="mt-1 text-sm font-bold text-[var(--ak-text)]">
                    {isEn ? profile.position.nakshatraEn : profile.position.nakshatraHi} ({isEn ? 'Pada' : 'चरण'} {profile.position.pada})
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ak-muted)]">
                    {isEn
                      ? `Lord: ${profile.position.nakshatraLordEn} · Deity: ${profile.position.nakshatraDeityEn}`
                      : `स्वामी: ${profile.position.nakshatraLordHi} · देवता: ${profile.position.nakshatraDeityHi}`}
                  </div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3.5">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'D1 House vs Bhava Chalit' : 'लग्न भाव बनाम चलित भाव'}</div>
                  <div className="mt-1 text-sm font-bold font-mono-tabular text-[var(--ak-gold-champagne)]">
                    D1: {profile.position.d1House} · Chalit: {profile.position.chalitHouse}
                  </div>
                  {profile.position.chalitShifted && (
                    <div className="mt-0.5 text-[11px] text-amber-300">
                      {isEn ? 'Shifts house in Bhava Chalit!' : 'भाव चलित में संधि परिवर्तन!'}
                    </div>
                  )}
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3.5">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Navamsha (D9) Placement' : 'नवांश (D9) स्थिति'}</div>
                  <div className="mt-1 text-sm font-bold text-[var(--ak-text)]">
                    {isEn ? profile.position.d9RashiEn : profile.position.d9RashiHi} ({isEn ? `H${profile.position.d9House}` : `भाव ${profile.position.d9House}`})
                  </div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3.5 sm:col-span-2">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Motion & Astronomy State' : 'गति एवं खगोलीय स्थिति'}</div>
                  <div className="mt-1 text-sm font-semibold text-[var(--ak-text)]">
                    {isEn ? profile.position.motionNoteEn : profile.position.motionNoteHi}
                  </div>
                </div>
              </div>

              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ak-gold)]">
                    {isEn ? 'Sign Dispositor Analysis' : 'राशि स्वामी (Dispositor) स्थिति'}
                  </span>
                  {dispositor && dispositor.id !== planet.id && (
                    <button
                      type="button"
                      onClick={() => onSelectPlanet(dispositor.id)}
                      className="text-xs text-[var(--ak-gold-champagne)] hover:underline cursor-pointer"
                    >
                      {isEn ? `Inspect ${dispositor.nameEn} →` : `${dispositor.nameHi} खोलें →`}
                    </button>
                  )}
                </div>
                <p className="text-sm text-[var(--ak-text)] leading-relaxed">
                  {isEn ? profile.position.dispositorNoteEn : profile.position.dispositorNoteHi}
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: STRENGTH */}
          {activeTab === 'strength' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="obsidian-surface-sub rounded-xl p-3.5">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Dignity' : 'राशि बल / अवस्था'}</div>
                  <div className="mt-1 text-sm font-bold text-[var(--ak-gold-champagne)]">
                    {isEn ? profile.strength.dignityEn : profile.strength.dignityHi}
                  </div>
                </div>
                {profile.strength.avasthas && (
                  <>
                    <div className="obsidian-surface-sub rounded-xl p-3.5">
                      <div className="text-[var(--ak-muted)]">{isEn ? 'Baladi Avastha (Age)' : 'बालादि अवस्था'}</div>
                      <div className="mt-1 text-sm font-bold text-[var(--ak-text)]">
                        {isEn ? profile.strength.avasthas.baladiEn : profile.strength.avasthas.baladiHi}
                      </div>
                    </div>
                    <div className="obsidian-surface-sub rounded-xl p-3.5">
                      <div className="text-[var(--ak-muted)]">{isEn ? 'Jagradadi (Alertness)' : 'जाग्रदादि अवस्था'}</div>
                      <div className="mt-1 text-sm font-bold text-[var(--ak-text)]">
                        {isEn ? profile.strength.avasthas.jagradadiEn : profile.strength.avasthas.jagradadiHi}
                      </div>
                    </div>
                    <div className="obsidian-surface-sub rounded-xl p-3.5">
                      <div className="text-[var(--ak-muted)]">{isEn ? 'Deeptadi (Mood)' : 'दीप्तादि अवस्था'}</div>
                      <div className="mt-1 text-sm font-bold text-[var(--ak-text)]">
                        {isEn ? profile.strength.avasthas.deeptadiEn : profile.strength.avasthas.deeptadiHi}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
                  <Activity className="w-4 h-4" />
                  <span>{isEn ? 'What These Numbers Mean' : 'बल संख्याओं का वास्तविक अर्थ'}</span>
                </div>
                <p className="text-sm text-[var(--ak-text)] leading-relaxed">
                  {isEn ? profile.strength.strengthMeaningEn : profile.strength.strengthMeaningHi}
                </p>
                <p className="text-xs text-[var(--ak-muted)] leading-relaxed">
                  {isEn ? profile.strength.ishtaKashtaNoteEn : profile.strength.ishtaKashtaNoteHi}
                </p>
              </div>

              {shadbala && (
                <div className="obsidian-surface-sub rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--ak-gold-champagne)]">
                      {isEn ? 'Six-Fold Shadbala Breakdown (Virupas)' : 'षड्बल के छह घटक (विरूप में)'}
                    </span>
                    <span className="font-mono-tabular text-[var(--ak-gold)]">
                      {shadbala.totalRupas} / {shadbala.requiredRupas} Rupas ({shadbala.strengthRatio}x)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {[
                      { labelHi: 'स्थान बल (Sthana)', labelEn: 'Sthana Bala (Positional)', val: shadbala.sthanaBala },
                      { labelHi: 'दिग् बल (Dig)', labelEn: 'Dig Bala (Directional)', val: shadbala.digBala },
                      { labelHi: 'काल बल (Kala)', labelEn: 'Kala Bala (Temporal)', val: shadbala.kalaBala },
                      { labelHi: 'चेष्टा बल (Chesta)', labelEn: 'Chesta Bala (Motional)', val: shadbala.chestaBala },
                      { labelHi: 'नैसर्गिक बल', labelEn: 'Naisargika (Natural)', val: shadbala.naisargikaBala },
                      { labelHi: 'दृक् बल (Drik)', labelEn: 'Drik Bala (Aspectual)', val: shadbala.drikBala },
                    ].map((comp) => (
                      <div key={comp.labelEn} className="rounded-lg bg-[var(--ak-bg-secondary)] p-2.5 border border-[var(--ak-border)]">
                        <div className="text-[11px] text-[var(--ak-muted)]">
                          {isEn ? comp.labelEn : comp.labelHi}
                        </div>
                        <div className="mt-1 font-mono-tabular font-bold text-sm text-[var(--ak-text)]">
                          {comp.val}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ASPECTS */}
          {activeTab === 'aspects' && (
            <div className="space-y-4">
              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2">
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? profile.aspects.rahuKetuRuleNoteEn : profile.aspects.rahuKetuRuleNoteHi}
                </div>
                <p className="text-sm text-[var(--ak-text)] leading-relaxed">
                  {isEn ? profile.aspects.summaryEn : profile.aspects.summaryHi}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="obsidian-surface-sub rounded-xl p-4 space-y-3">
                  <div className="text-xs font-bold text-[var(--ak-gold-champagne)]">
                    {isEn ? 'Houses & Planets Aspected (Outgoing Drishti)' : 'यह ग्रह किन भावों व ग्रहों को देख रहा है'}
                  </div>
                  <div className="space-y-2">
                    {profile.aspects.aspectsToDetails.map((item) => (
                      <div
                        key={item.houseNumber}
                        className="rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] p-3 text-xs"
                      >
                        <div className="font-bold text-[var(--ak-text)]">
                          {isEn ? item.bhavaNameEn : item.bhavaNameHi}
                        </div>
                        {item.occupants.length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {item.occupants.map((occ) => (
                              <button
                                key={occ.id}
                                type="button"
                                onClick={() => onSelectPlanet(occ.id)}
                                className="px-2 py-0.5 rounded bg-[var(--ak-gold)]/15 border border-[var(--ak-gold)]/40 text-[var(--ak-gold-champagne)] hover:bg-[var(--ak-gold)]/25 cursor-pointer"
                              >
                                {isEn ? occ.nameEn : occ.nameHi} →
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-1 text-[11px] text-[var(--ak-muted)]">
                            {isEn ? 'No occupant planet in this house' : 'इस भाव में कोई ग्रह स्थित नहीं'}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="obsidian-surface-sub rounded-xl p-4 space-y-3">
                  <div className="text-xs font-bold text-[var(--ak-gold-champagne)]">
                    {isEn ? 'Aspects Received (Incoming Drishti)' : 'इस पर किन ग्रहों की दृष्टि पड़ रही है'}
                  </div>
                  {profile.aspects.aspectsFromPlanets.length === 0 ? (
                    <p className="text-xs text-[var(--ak-muted)]">
                      {isEn ? 'No incoming full planetary aspects.' : 'इस ग्रह पर किसी अन्य ग्रह की पूर्ण दृष्टि नहीं है।'}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {profile.aspects.aspectsFromPlanets.map(({ planet: ap, isBenefic, isMutual }) => (
                        <div
                          key={ap.id}
                          className="rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] p-3 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <button
                              type="button"
                              onClick={() => onSelectPlanet(ap.id)}
                              className="font-bold text-[var(--ak-gold-champagne)] hover:underline cursor-pointer"
                            >
                              {isEn ? ap.nameEn : ap.nameHi} (H{ap.house}) →
                            </button>
                            <div className="text-[11px] text-[var(--ak-muted)] mt-0.5">
                              {isEn ? ap.rashiNameEn : ap.rashiNameHi} · {ap.degreeFormatted}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span className={isBenefic ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                              {isBenefic ? (isEn ? 'Benefic' : 'शुभ दृष्टि') : (isEn ? 'Natural Malefic' : 'तीव्र/पाप दृष्टि')}
                            </span>
                            {isMutual && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--ak-gold)]/20 text-[var(--ak-gold)]">
                                {isEn ? 'Mutual Aspect (1/7 or Dual)' : 'परस्पर दृष्टि (संबद्ध)'}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: CONJUNCTIONS */}
          {activeTab === 'conjunctions' && (
            <div className="space-y-4">
              <div className="obsidian-surface-sub rounded-xl p-4">
                <p className="text-sm text-[var(--ak-text)] leading-relaxed">
                  {isEn ? profile.conjunctions.summaryEn : profile.conjunctions.summaryHi}
                </p>
              </div>

              {profile.conjunctions.items.length > 0 && (
                <div className="space-y-3">
                  {profile.conjunctions.items.map((item) => (
                    <div
                      key={item.other.id}
                      className="obsidian-surface-sub rounded-xl p-4 space-y-2 border border-[var(--ak-border)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectPlanet(item.other.id)}
                          className="text-base font-bold text-[var(--ak-gold-champagne)] hover:underline cursor-pointer"
                        >
                          {isEn ? `${planet.nameEn} + ${item.other.nameEn}` : `${planet.nameHi} + ${item.other.nameHi}`} →
                        </button>
                        <div className="flex items-center gap-2 text-xs font-mono-tabular">
                          <span className="text-[var(--ak-muted)]">
                            {isEn ? 'Orb:' : 'अंश अंतर:'} {item.orbFormatted}
                          </span>
                          {item.isTight && (
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold">
                              {isEn ? 'Tight Orb (≤5°)' : 'सघन युति (≤5°)'}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--ak-text)]/90 leading-relaxed">
                        {isEn ? item.effectEn : item.effectHi}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: HOUSE EFFECTS */}
          {activeTab === 'houseEffects' && (
            <div className="space-y-4">
              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2">
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? 'Placed House Impact' : 'स्थिति भाव प्रभाव'}
                </div>
                <p className="text-sm text-[var(--ak-text)] leading-relaxed">
                  {isEn ? profile.houseEffects.placementAnalysisEn : profile.houseEffects.placementAnalysisHi}
                </p>
                <p className="text-xs text-[var(--ak-muted)] leading-relaxed">
                  {isEn ? profile.houseEffects.signFlavorEn : profile.houseEffects.signFlavorHi}
                </p>
              </div>

              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2">
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? 'Lordship Synthesis' : 'भाव स्वामित्व एवं जुड़ाव'}
                </div>
                <p className="text-sm text-[var(--ak-text)] leading-relaxed">
                  {isEn ? profile.houseEffects.lordshipAnalysisEn : profile.houseEffects.lordshipAnalysisHi}
                </p>
              </div>

              {profile.houseEffects.lordshipHouses.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {profile.houseEffects.lordshipHouses.map((lh) => (
                    <div key={lh.houseNumber} className="obsidian-surface-sub rounded-xl p-4 space-y-1.5">
                      <div className="text-xs font-bold text-[var(--ak-gold-champagne)]">
                        {isEn ? lh.bhavaNameEn : lh.bhavaNameHi} · {isEn ? lh.signNameEn : lh.signNameHi}
                      </div>
                      <p className="text-xs text-[var(--ak-muted)] leading-relaxed">
                        {isEn ? lh.summaryEn : lh.summaryHi}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: DASHA EFFECTS */}
          {activeTab === 'dashaEffects' && (
            <div className="space-y-4">
              {profile.dashaEffects.ownMahadasha && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="obsidian-surface-sub rounded-xl p-3.5">
                    <div className="text-[var(--ak-muted)]">{isEn ? 'Mahadasha Window' : 'महादशा अवधि'}</div>
                    <div className="mt-1 font-bold text-[var(--ak-gold-champagne)] tabular-nums">
                      {profile.dashaEffects.ownMahadasha.startDate} → {profile.dashaEffects.ownMahadasha.endDate}
                    </div>
                  </div>
                  <div className="obsidian-surface-sub rounded-xl p-3.5">
                    <div className="text-[var(--ak-muted)]">{isEn ? 'Cycle Status' : 'स्थिति'}</div>
                    <div className="mt-1 font-bold text-[var(--ak-text)]">
                      {isEn ? profile.dashaEffects.statusEn : profile.dashaEffects.statusHi}
                    </div>
                  </div>
                  <div className="obsidian-surface-sub rounded-xl p-3.5">
                    <div className="text-[var(--ak-muted)]">{isEn ? 'Remaining / Countdown' : 'शेष अवधि'}</div>
                    <div className="mt-1 font-bold text-emerald-400 tabular-nums">
                      {isEn ? profile.dashaEffects.remainingEn : profile.dashaEffects.remainingHi}
                    </div>
                  </div>
                </div>
              )}

              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2">
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? 'Chart-Specific Dasha Results' : 'आपकी कुंडली के अनुसार दशा फल'}
                </div>
                <p className="text-sm text-[var(--ak-text)] leading-relaxed">
                  {isEn ? profile.dashaEffects.dashaReadingEn : profile.dashaEffects.dashaReadingHi}
                </p>
              </div>
            </div>
          )}

          {/* TAB 8: DETAILED INTERPRETATION */}
          {activeTab === 'detailedInterpretation' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {profile.detailedInterpretation.domains.map((dom) => (
                <div key={dom.id} className="obsidian-surface-sub rounded-xl p-4 space-y-1.5">
                  <div className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                    {isEn ? dom.titleEn : dom.titleHi}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[var(--ak-gold)]">
                    {isEn ? dom.factBasisEn : dom.factBasisHi}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--ak-text)]/90 leading-relaxed">
                    {isEn ? dom.interpretationEn : dom.interpretationHi}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
