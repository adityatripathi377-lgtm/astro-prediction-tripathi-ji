import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HeartHandshake,
  History,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { CURATED_CITIES } from '../data/indianCities';
import { KundliChartSVG } from './KundliChartSVG';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';
import { loadMatchHistory, saveMatchHistoryRecord } from '../lib/settingsStore';
import { fetchWithTimeout, formatApiErrorMessage } from '../lib/httpClient';
import { exportKundliToPdf } from '../lib/pdfExport';
import type {
  BirthDetails,
  CityOption,
  KundliMatchResult,
  MatchHistoryRecord,
  SavedKundliProfile,
} from '../types/kundli';

interface KundliMatchingSectionProps {
  savedProfiles: SavedKundliProfile[];
  activeBirthDetails?: BirthDetails | null;
  language?: 'hi-IN' | 'en-IN';
}

interface PersonDraft {
  name: string;
  date: string;
  time: string;
  city: CityOption;
}

export const KundliMatchingSection: React.FC<KundliMatchingSectionProps> = ({
  savedProfiles,
  activeBirthDetails,
  language = 'hi-IN',
}) => {
  const isEn = language.startsWith('en');

  const [person1, setPerson1] = useState<PersonDraft>(() =>
    activeBirthDetails
      ? {
          name: activeBirthDetails.name,
          date: activeBirthDetails.date,
          time: activeBirthDetails.time.slice(0, 5),
          city: activeBirthDetails.city,
        }
      : {
          name: 'राहुल शर्मा',
          date: '1996-05-12',
          time: '08:45',
          city: CURATED_CITIES[0],
        }
  );

  const [person2, setPerson2] = useState<PersonDraft>({
    name: 'अनन्या वर्मा',
    date: '1998-09-21',
    time: '14:20',
    city: CURATED_CITIES[2],
  });

  const [matchResult, setMatchResult] = useState<KundliMatchResult | null>(null);
  const [history, setHistory] = useState<MatchHistoryRecord[]>(() => loadMatchHistory());
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const printReportRef = useRef<HTMLDivElement>(null);

  const runMatch = async (p1: PersonDraft, p2: PersonDraft) => {
    if (!p1.name.trim() || !p2.name.trim()) {
      setErrorMsg(isEn ? 'Please enter both names.' : 'कृपया वर और वधू दोनों का नाम दर्ज करें।');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchWithTimeout('/api/kundli/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          person1: { ...p1, time: `${p1.time.slice(0, 5)}:00` },
          person2: { ...p2, time: `${p2.time.slice(0, 5)}:00` },
        }),
        timeoutMs: 22_000,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'कुंडली मिलान गणना में त्रुटि हुई।');
      }
      const result = data as KundliMatchResult;
      setMatchResult(result);

      const updatedHistory = saveMatchHistoryRecord({
        id: `match-${Date.now()}`,
        person1Name: p1.name.trim(),
        person2Name: p2.name.trim(),
        totalObtained: result.totalObtained,
        effectiveScore: result.effectiveScoreWithExceptions,
        createdAt: new Date().toISOString(),
        person1: result.person1.birthDetails,
        person2: result.person2.birthDetails,
      });
      setHistory(updatedHistory);
    } catch (err) {
      setErrorMsg(
        formatApiErrorMessage(err, isEn, 'कुंडली मिलान गणना में समस्या आई।')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadMatchPdf = async () => {
    if (!printReportRef.current || !matchResult) return;
    setExportingPdf(true);
    try {
      await exportKundliToPdf(
        [printReportRef.current],
        `Milan_${matchResult.person1.birthDetails.name}_${matchResult.person2.birthDetails.name}`
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const applySaved = (which: 1 | 2, profileId: string) => {
    const found = savedProfiles.find((p) => p.id === profileId);
    if (!found) return;
    const draft: PersonDraft = {
      name: found.birthDetails.name,
      date: found.birthDetails.date,
      time: found.birthDetails.time.slice(0, 5),
      city: found.birthDetails.city,
    };
    if (which === 1) setPerson1(draft);
    else setPerson2(draft);
  };

  const scorePct = matchResult
    ? Math.min(100, Math.round((matchResult.effectiveScoreWithExceptions / 36) * 100))
    : 0;
  const ringRadius = 54;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (scorePct / 100) * ringCirc;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12 space-y-6">
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
            <HeartHandshake className="w-4 h-4" />
            <span>{isEn ? '36-Guna Ashtakoota + D9 + Mangal Audit' : 'अष्टकूट गुण मिलान (36 गुण) + नवांश + मांगलिक विश्लेषण'}</span>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[var(--ak-text)]">
            {isEn ? 'Complete Vedic Kundli Matching' : 'संपूर्ण वैदिक कुंडली मिलान (Vivah Milan)'}
          </h1>
        </div>

        {matchResult && (
          <button
            type="button"
            disabled={exportingPdf}
            onClick={handleDownloadMatchPdf}
            className="min-h-[42px] px-4 py-2 rounded-xl obsidian-btn-gold text-xs sm:text-sm flex items-center gap-2 cursor-pointer self-start sm:self-auto"
          >
            <Download className="w-4 h-4" />
            <span>
              {exportingPdf
                ? isEn
                  ? 'Exporting...'
                  : 'PDF बन रही है...'
                : isEn
                  ? 'Download Compatibility PDF'
                  : 'मिलान PDF डाउनलोड करें'}
            </span>
          </button>
        )}
      </div>

      {/* 2-Person Birth Details Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runMatch(person1, person2);
        }}
        className="space-y-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {(
            [
              { idx: 1 as const, label: isEn ? 'Person 1 (Groom / Partner A)' : 'प्रथम जातक (वर / पक्ष 1)', state: person1, setState: setPerson1 },
              { idx: 2 as const, label: isEn ? 'Person 2 (Bride / Partner B)' : 'द्वितीय जातक (वधू / पक्ष 2)', state: person2, setState: setPerson2 },
            ] as const
          ).map((card) => (
            <div key={card.idx} className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--ak-border)]">
                <h2 className="text-base sm:text-lg font-bold text-[var(--ak-gold-champagne)]">
                  {card.label}
                </h2>
                {savedProfiles.length > 0 && (
                  <select
                    aria-label="सुरक्षित कुंडली चुनें"
                    defaultValue=""
                    onChange={(e) => applySaved(card.idx, e.target.value)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)]"
                  >
                    <option value="" disabled>
                      {isEn ? 'Load Saved Profile...' : 'सुरक्षित प्रोफ़ाइल चुनें...'}
                    </option>
                    {savedProfiles.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.birthDetails.name} ({sp.birthDetails.date})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                    {isEn ? 'Full Name' : 'पूरा नाम'}
                  </label>
                  <input
                    type="text"
                    value={card.state.name}
                    onChange={(e) => card.setState({ ...card.state, name: e.target.value })}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                      {isEn ? 'Birth Date' : 'जन्म तिथि'}
                    </label>
                    <input
                      type="date"
                      value={card.state.date}
                      onChange={(e) => card.setState({ ...card.state, date: e.target.value })}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                      {isEn ? 'Birth Time (24h)' : 'जन्म समय'}
                    </label>
                    <input
                      type="time"
                      value={card.state.time}
                      onChange={(e) => card.setState({ ...card.state, time: e.target.value })}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                    {isEn ? 'Birth City' : 'जन्म स्थान'}
                  </label>
                  <select
                    value={card.state.city.id}
                    onChange={(e) => {
                      const found = CURATED_CITIES.find((c) => c.id === e.target.value);
                      if (found) card.setState({ ...card.state, city: found });
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)]"
                  >
                    {!CURATED_CITIES.some((c) => c.id === card.state.city.id) && (
                      <option value={card.state.city.id}>
                        {card.state.city.nameHi} ({card.state.city.stateOrCountry})
                      </option>
                    )}
                    {CURATED_CITIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameHi} ({c.nameEn}) — {c.stateOrCountry}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[48px] px-6 py-3 rounded-xl obsidian-btn-gold text-base flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>{isEn ? 'Calculating 36-Guna Match...' : 'Swiss Ephemeris से मिलान गणना हो रही है...'}</span>
            </>
          ) : (
            <span>{isEn ? 'Analyze Complete Kundli Match' : 'संपूर्ण कुंडली मिलान परिणाम देखें'}</span>
          )}
        </button>
      </form>

      {errorMsg && (
        <div role="alert" className="obsidian-card rounded-xl px-4 py-3 text-sm text-red-400">
          {errorMsg}
        </div>
      )}

      {/* Match Results */}
      {matchResult && (
        <div className="space-y-6">
          {/* Score Gauge & Summary Verdict */}
          <div className="obsidian-card rounded-2xl p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 flex flex-col items-center">
              <svg width="136" height="136" viewBox="0 0 136 136" aria-label="Ashtakoota Score">
                <circle
                  cx="68"
                  cy="68"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(198,161,91,0.2)"
                  strokeWidth="10"
                />
                <circle
                  cx="68"
                  cy="68"
                  r={ringRadius}
                  fill="none"
                  stroke="#C6A15B"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 68 68)"
                />
                <text
                  x="68"
                  y="64"
                  textAnchor="middle"
                  fill="#F8F5EC"
                  fontSize="24"
                  fontWeight="700"
                  className="font-mono-tabular"
                >
                  {matchResult.effectiveScoreWithExceptions}
                </text>
                <text x="68" y="84" textAnchor="middle" fill="#B7B0A3" fontSize="11">
                  / {matchResult.totalMax} गुण
                </text>
              </svg>
              {matchResult.effectiveScoreWithExceptions !== matchResult.totalObtained && (
                <div className="text-xs text-[var(--ak-gold)] tabular-nums mt-1">
                  मूल योग: {matchResult.totalObtained}/36 (परिहार लागू)
                </div>
              )}
            </div>

            <div className="md:col-span-8 space-y-3">
              <h3 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                {matchResult.person1.birthDetails.name} &amp; {matchResult.person2.birthDetails.name}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--ak-text)]">
                {isEn ? matchResult.overallVerdictEn : matchResult.overallVerdictHi}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="font-semibold text-[var(--ak-gold)]">मांगलिक स्थिति</div>
                  <div className="mt-1 text-[var(--ak-text)]">{matchResult.mangalMatchSummaryHi}</div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="font-semibold text-[var(--ak-gold)]">नाड़ी परीक्षण</div>
                  <div className="mt-1 text-[var(--ak-text)]">{matchResult.nadiAnalysisHi}</div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="font-semibold text-[var(--ak-gold)]">भकूट परीक्षण</div>
                  <div className="mt-1 text-[var(--ak-text)]">{matchResult.bhakootAnalysisHi}</div>
                </div>
              </div>
            </div>
          </div>

          {/* 8-Koota Ashtakoota Table */}
          <div className="obsidian-card rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--ak-border)] font-bold text-base text-[var(--ak-gold-champagne)]">
              अष्टकूट गुण मिलान विवरण (8 Koota Breakdown)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[680px]">
                <thead>
                  <tr className="bg-[var(--ak-bg-secondary)] border-b border-[var(--ak-border)] text-[var(--ak-muted)]">
                    <th className="py-3 px-4">कूट</th>
                    <th className="py-3 px-4">{matchResult.person1.birthDetails.name}</th>
                    <th className="py-3 px-4">{matchResult.person2.birthDetails.name}</th>
                    <th className="py-3 px-3 text-center">प्राप्त / कुल</th>
                    <th className="py-3 px-4">विवरण व परिहार</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ak-border)]">
                  {matchResult.ashtakoota.map((item) => (
                    <tr key={item.id} className="hover:bg-[var(--ak-bg-secondary)]/60">
                      <td className="py-3 px-4 font-bold text-[var(--ak-text)]">
                        {isEn ? item.nameEn : item.nameHi}
                      </td>
                      <td className="py-3 px-4 text-[var(--ak-muted)]">{item.person1Attr}</td>
                      <td className="py-3 px-4 text-[var(--ak-muted)]">{item.person2Attr}</td>
                      <td className="py-3 px-3 text-center font-mono-tabular font-bold text-[var(--ak-gold-champagne)]">
                        {item.obtainedPoints} / {item.maxPoints}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--ak-text)]">
                        <span className="inline-flex items-center gap-1 mr-1.5">
                          {item.hasDosha && !item.exceptionApplied ? (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          )}
                        </span>
                        {isEn ? item.explanationEn : item.explanationHi}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Deep D9, 7th House, Venus/Jupiter & 4 Compatibility Dimensions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="obsidian-card rounded-2xl p-5 space-y-2.5 text-xs sm:text-sm">
              <h4 className="font-bold text-[var(--ak-gold-champagne)]">
                गहन कुंडली तुलना (7वाँ भाव · D9 · शुक्र/गुरु · दारकारक)
              </h4>
              <p className="text-[var(--ak-text)]">
                <strong className="text-[var(--ak-gold)]">7वाँ भाव: </strong>
                {matchResult.seventhHouseComparisonHi}
              </p>
              <p className="text-[var(--ak-text)]">
                <strong className="text-[var(--ak-gold)]">नवांश (D9): </strong>
                {matchResult.d9NavamshaComparisonHi}
              </p>
              <p className="text-[var(--ak-text)]">
                <strong className="text-[var(--ak-gold)]">शुक्र व गुरु: </strong>
                {matchResult.venusJupiterAnalysisHi}
              </p>
              <p className="text-[var(--ak-muted)]">
                <strong className="text-[var(--ak-gold)]">जैमिनी दारकारक/उपपद: </strong>
                {matchResult.darakarakaUpapadaAnalysisHi}
              </p>
            </div>

            <div className="obsidian-card rounded-2xl p-5 space-y-2.5 text-xs sm:text-sm">
              <h4 className="font-bold text-[var(--ak-gold-champagne)]">
                वैवाहिक जीवन के 4 प्रमुख आयाम
              </h4>
              <div className="obsidian-surface-sub rounded-xl p-3">
                <strong className="text-[var(--ak-gold)]">भावनात्मक सामंजस्य: </strong>
                {matchResult.dimensions.emotionalHi}
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3">
                <strong className="text-[var(--ak-gold)]">आर्थिक व करियर संतुलन: </strong>
                {matchResult.dimensions.financialHi}
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3">
                <strong className="text-[var(--ak-gold)]">पारिवारिक व संतान सुख: </strong>
                {matchResult.dimensions.familyHi}
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3">
                <strong className="text-[var(--ak-gold)]">आयु व दीर्घकालिक स्थिरता: </strong>
                {matchResult.dimensions.longevityHi}
              </div>
            </div>
          </div>

          {/* Side-by-Side D1 & D9 Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="obsidian-card rounded-2xl p-5 space-y-3">
              <h4 className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                {matchResult.person1.birthDetails.name} — D1 लग्न व D9 नवांश
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="parchment-surface rounded-xl p-2">
                  <KundliChartSVG
                    styleType="north"
                    division="D1"
                    lagnaRashiIndex={matchResult.person1.ascendant.rashiIndex}
                    planets={matchResult.person1.planets}
                    compact
                    theme="print"
                  />
                </div>
                <div className="parchment-surface rounded-xl p-2">
                  <KundliChartSVG
                    styleType="north"
                    division="D9"
                    lagnaRashiIndex={matchResult.person1.ascendant.navamsaRashiIndex}
                    planets={matchResult.person1.planets}
                    compact
                    theme="print"
                  />
                </div>
              </div>
            </div>

            <div className="obsidian-card rounded-2xl p-5 space-y-3">
              <h4 className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                {matchResult.person2.birthDetails.name} — D1 लग्न व D9 नवांश
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="parchment-surface rounded-xl p-2">
                  <KundliChartSVG
                    styleType="north"
                    division="D1"
                    lagnaRashiIndex={matchResult.person2.ascendant.rashiIndex}
                    planets={matchResult.person2.planets}
                    compact
                    theme="print"
                  />
                </div>
                <div className="parchment-surface rounded-xl p-2">
                  <KundliChartSVG
                    styleType="north"
                    division="D9"
                    lagnaRashiIndex={matchResult.person2.ascendant.navamsaRashiIndex}
                    planets={matchResult.person2.planets}
                    compact
                    theme="print"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Printable Offscreen Compatibility Report for PDF */}
          <div
            aria-hidden="true"
            className="fixed -left-[12000px] top-0 pointer-events-none select-none z-[-1]"
          >
            <div ref={printReportRef} className="w-[794px] bg-white text-[#1A1714] p-9 space-y-5">
              <div className="bg-[#0B0B0B] text-[#F8F5EC] p-5 rounded-xl border border-[#C6A15B]">
                <div className="text-xs text-[#C6A15B]">Apni Kundli · वैदिक विवाह मिलान रिपोर्ट</div>
                <h2 className="text-2xl font-bold mt-1">
                  {matchResult.person1.birthDetails.name} एवं {matchResult.person2.birthDetails.name}
                </h2>
                <div className="mt-1 text-sm text-[#E8D19A]">
                  कुल अष्टकूट गुण: {matchResult.effectiveScoreWithExceptions} / 36
                </div>
              </div>
              <p className="text-xs leading-relaxed">{matchResult.overallVerdictHi}</p>
              <table className="w-full text-left border-collapse border border-[#E5DFD3] text-xs">
                <thead>
                  <tr className="bg-[#FAF7F0] border-b border-[#E5DFD3]">
                    <th className="py-2 px-3">कूट</th>
                    <th className="py-2 px-3">वर</th>
                    <th className="py-2 px-3">वधू</th>
                    <th className="py-2 px-3">अंक</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE0]">
                  {matchResult.ashtakoota.map((item) => (
                    <tr key={item.id}>
                      <td className="py-1.5 px-3 font-semibold">{item.nameHi}</td>
                      <td className="py-1.5 px-3">{item.person1Attr}</td>
                      <td className="py-1.5 px-3">{item.person2Attr}</td>
                      <td className="py-1.5 px-3 font-bold">
                        {item.obtainedPoints}/{item.maxPoints}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="text-xs space-y-1.5">
                <div><strong>मांगलिक विचार:</strong> {matchResult.mangalMatchSummaryHi}</div>
                <div><strong>नाड़ी एवं भकूट:</strong> {matchResult.nadiAnalysisHi} {matchResult.bhakootAnalysisHi}</div>
                <div><strong>नवांश तुलना:</strong> {matchResult.d9NavamshaComparisonHi}</div>
              </div>
              <div className="pt-2.5 border-t border-[#E5DFD3] text-[10.5px] font-semibold text-[#5C4419]">
                WhatsApp परामर्श: Astrologer Shiv Shankar Tiwari Ji (9891199085, 8800619065) · Astrologer Aditya Tripathi (9711269596)
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Matching History */}
      {history.length > 0 && (
        <div className="obsidian-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--ak-gold-champagne)] mb-3">
            <History className="w-4 h-4 text-[var(--ak-gold)]" />
            <span>{isEn ? 'Recent Kundli Matches' : 'हालिया कुंडली मिलान इतिहास'}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.slice(0, 6).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  const p1 = {
                    name: h.person1.name,
                    date: h.person1.date,
                    time: h.person1.time.slice(0, 5),
                    city: h.person1.city,
                  };
                  const p2 = {
                    name: h.person2.name,
                    date: h.person2.date,
                    time: h.person2.time.slice(0, 5),
                    city: h.person2.city,
                  };
                  setPerson1(p1);
                  setPerson2(p2);
                  void runMatch(p1, p2);
                }}
                className="text-left p-3.5 rounded-xl obsidian-surface-sub hover:border-[var(--ak-gold)] transition-colors cursor-pointer"
              >
                <div className="text-sm font-bold text-[var(--ak-text)] truncate">
                  {h.person1Name} × {h.person2Name}
                </div>
                <div className="mt-1 text-xs text-[var(--ak-gold)] tabular-nums">
                  {h.effectiveScore} / 36 गुण · {h.createdAt.slice(0, 10)}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <AstrologerConsultStrip
        variant="obsidian"
        language={language}
        contextTopic={isEn ? '36-Guna Kundli Milan & Marriage Compatibility' : '36-गुण कुंडली मिलान एवं विवाह परामर्श'}
      />
    </section>
  );
};
