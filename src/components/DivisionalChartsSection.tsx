import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Download, Maximize2, Sparkles, X, RefreshCw } from 'lucide-react';
import { KundliChartSVG, type ChartStyle } from './KundliChartSVG';
import { fetchWithTimeout, formatApiErrorMessage } from '../lib/httpClient';
import type { DivisionalChartInfo, DivisionId, GrahaId, KundliResult } from '../types/kundli';

interface DivisionalChartsSectionProps {
  kundli: KundliResult;
  defaultChartStyle?: ChartStyle;
  defaultPaperTheme?: 'parchment' | 'cosmic';
  language?: 'hi-IN' | 'en-IN';
  onSelectPlanet?: (planetId: GrahaId, vargaId: DivisionId) => void;
}

interface VargaAiResponse {
  title: string;
  deepExplanation: string;
  keyHouseAnalysis: string;
  dashaActivation: string;
  remedyAdvice: string;
}

export const DivisionalChartsSection: React.FC<DivisionalChartsSectionProps> = ({
  kundli,
  defaultChartStyle = 'north',
  defaultPaperTheme = 'parchment',
  language = 'hi-IN',
  onSelectPlanet,
}) => {
  const isEn = language.startsWith('en');
  const charts = kundli.divisionalCharts || [];
  const [groupFilter, setGroupFilter] = useState<'all' | 'shodashvarga' | 'additional'>('all');
  const [selectedId, setSelectedId] = useState<string>(charts[0]?.id || 'D1');
  const [chartStyle, setChartStyle] = useState<ChartStyle>(defaultChartStyle);
  const [paperTheme, setPaperTheme] = useState<'parchment' | 'cosmic'>(defaultPaperTheme);
  const [isZoomed, setIsZoomed] = useState(false);

  const [aiVarga, setAiVarga] = useState<Record<string, VargaAiResponse>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const chartCaptureRef = useRef<HTMLDivElement>(null);

  const visibleCharts = charts.filter((c) =>
    groupFilter === 'all' ? true : c.group === groupFilter
  );
  const activeVarga: DivisionalChartInfo | undefined =
    charts.find((c) => c.id === selectedId) || visibleCharts[0] || charts[0];

  const svgTheme = paperTheme === 'parchment' ? 'print' : 'cosmic';

  const handleDownloadPng = async () => {
    if (!chartCaptureRef.current || !activeVarga) return;
    setDownloadMsg(null);
    try {
      const dataUrl = await toPng(chartCaptureRef.current, {
        quality: 0.98,
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `ApniKundli_${activeVarga.id}_${kundli.birthDetails.name.replace(/\s+/g, '_')}.png`;
      link.href = dataUrl;
      link.click();
      setDownloadMsg(
        isEn ? `${activeVarga.id} chart saved as PNG.` : `${activeVarga.id} चार्ट PNG डाउनलोड हो गया।`
      );
    } catch {
      setDownloadMsg(isEn ? 'Could not export image.' : 'चित्र डाउनलोड करने में समस्या आई।');
    }
  };

  const handleFetchAiVarga = async () => {
    if (!activeVarga) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetchWithTimeout('/api/ai-varga', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          birthDetails: kundli.birthDetails,
          vargaId: activeVarga.id,
          language: isEn ? 'en' : 'hi',
        }),
        timeoutMs: 30_000,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'AI विश्लेषण में त्रुटि हुई।');
      }
      setAiVarga((prev) => ({ ...prev, [activeVarga.id]: data as VargaAiResponse }));
    } catch (err) {
      setAiError(
        formatApiErrorMessage(err, isEn, 'वर्ग AI विश्लेषण लोड करने में समस्या आई।')
      );
    } finally {
      setAiLoading(false);
    }
  };

  if (!activeVarga) {
    return (
      <div className="obsidian-card rounded-2xl p-6 text-sm text-[var(--ak-muted)]">
        {isEn ? 'Divisional chart data unavailable.' : 'वर्ग चार्ट डेटा उपलब्ध नहीं है।'}
      </div>
    );
  }

  const currentAi = aiVarga[activeVarga.id];

  return (
    <section className="space-y-6">
      {/* Header & Controls */}
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
            {isEn
              ? 'All 16 Shodashvarga & Additional Divisional Charts'
              : 'संपूर्ण 16 शोडषवर्ग एवं अतिरिक्त वर्ग कुंडलियाँ (D1–D81)'}
          </h2>
          <p className="text-sm text-[var(--ak-muted)] mt-1">
            {isEn
              ? 'Classical Brihat Parashara Hora Shastra vargas with interactive North/South/East styles, parchment mode, zoom & PNG download.'
              : 'पाराशरी शोडषवर्ग (D1 से D60) एवं अतिरिक्त वर्ग चार्ट — उत्तर/दक्षिण/पूर्वी शैली, ज़ूम व PNG डाउनलोड सुविधा सहित।'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub">
            {(
              [
                { id: 'all', hi: `सभी (${charts.length})`, en: `All (${charts.length})` },
                { id: 'shodashvarga', hi: '16 शोडषवर्ग', en: '16 Shodashvarga' },
                { id: 'additional', hi: 'अतिरिक्त (D5–D81)', en: 'Additional' },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroupFilter(g.id)}
                className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  groupFilter === g.id
                    ? 'obsidian-btn-gold'
                    : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                }`}
              >
                {isEn ? g.en : g.hi}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub">
            {(['north', 'south', 'east'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setChartStyle(st)}
                className={`min-h-[36px] px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  chartStyle === st
                    ? 'obsidian-btn-gold'
                    : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                }`}
              >
                {st === 'north'
                  ? isEn
                    ? 'North'
                    : 'उत्तर'
                  : st === 'south'
                    ? isEn
                      ? 'South'
                      : 'दक्षिण'
                    : isEn
                      ? 'East'
                      : 'पूर्वी'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setPaperTheme((prev) => (prev === 'parchment' ? 'cosmic' : 'parchment'))
            }
            className="min-h-[40px] px-3 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {paperTheme === 'parchment'
              ? isEn
                ? 'Parchment Paper'
                : 'भोजपत्र शैली'
              : isEn
                ? 'Cosmic Gold'
                : 'कॉस्मिक शैली'}
          </button>
        </div>
      </div>

      {/* Varga Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 gap-2.5">
        {visibleCharts.map((v) => {
          const isSelected = v.id === activeVarga.id;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedId(v.id)}
              className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                isSelected
                  ? 'border-[var(--ak-gold)] bg-[var(--ak-card-elevated)] shadow-[0_0_0_1px_rgba(198,161,91,0.4)]'
                  : 'obsidian-card hover:border-[var(--ak-gold)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono-tabular text-xs font-bold text-[var(--ak-gold-champagne)]">
                  {v.id}
                </span>
                <span className="font-mono-tabular text-[11px] text-[var(--ak-muted)]">
                  {v.strengthScore}%
                </span>
              </div>
              <div className="mt-1 text-xs font-semibold text-[var(--ak-text)] truncate">
                {isEn ? v.nameEn : v.nameHi}
              </div>
              <div className="text-[11px] text-[var(--ak-muted)] truncate">
                {isEn ? v.domainEn : v.domainHi}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Divisional Chart Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Chart Render + Zoom / Download */}
        <div className="lg:col-span-5 obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[var(--ak-gold)]">
                {activeVarga.sanskritName} · {activeVarga.id}
              </div>
              <h3 className="text-xl font-display font-bold text-[var(--ak-text)]">
                {isEn ? activeVarga.nameEn : activeVarga.nameHi}
              </h3>
              <div className="text-xs text-[var(--ak-muted)] mt-0.5">
                {isEn ? 'Varga Lagna:' : 'वर्ग लग्न:'}{' '}
                <strong className="text-[var(--ak-gold-champagne)]">
                  {isEn ? (activeVarga.lagnaRashiNameEn ?? activeVarga.lagnaRashiNameHi) : activeVarga.lagnaRashiNameHi}
                </strong>{' '}
                · {isEn ? 'Lord:' : 'स्वामी:'}{' '}
                {isEn ? (activeVarga.lagnaLordEn ?? activeVarga.lagnaLordHi) : activeVarga.lagnaLordHi}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsZoomed(true)}
                aria-label={isEn ? 'Zoom Chart' : 'चार्ट बड़ा करें'}
                className="min-h-[38px] min-w-[38px] p-2 rounded-lg obsidian-btn-outline flex items-center justify-center cursor-pointer"
              >
                <Maximize2 className="w-4 h-4 text-[var(--ak-gold)]" />
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                aria-label={isEn ? 'Download PNG' : 'PNG डाउनलोड करें'}
                className="min-h-[38px] min-w-[38px] p-2 rounded-lg obsidian-btn-outline flex items-center justify-center cursor-pointer"
              >
                <Download className="w-4 h-4 text-[var(--ak-gold)]" />
              </button>
            </div>
          </div>

          <div
            ref={chartCaptureRef}
            className={`rounded-xl p-3 ${
              paperTheme === 'parchment' ? 'parchment-surface' : 'obsidian-surface-sub'
            }`}
          >
            <KundliChartSVG
              styleType={chartStyle}
              division={activeVarga.id}
              lagnaRashiIndex={activeVarga.lagnaRashiIndex}
              customPlacements={activeVarga.placements}
              titleOverride={`${activeVarga.id} · ${isEn ? activeVarga.nameEn : activeVarga.nameHi}`}
              language={language}
              onSelectPlanet={onSelectPlanet ? (pid) => onSelectPlanet(pid, activeVarga.id) : undefined}
              theme={svgTheme}
            />
          </div>

          {downloadMsg && (
            <div className="text-xs text-emerald-400 font-medium">{downloadMsg}</div>
          )}
        </div>

        {/* Right: Planetary Table + Interpretation + AI Deep Reading */}
        <div className="lg:col-span-7 space-y-5">
          <div className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--ak-border)]">
              <div>
                <div className="text-xs text-[var(--ak-gold)] font-semibold">
                  {isEn ? activeVarga.domainEn : activeVarga.domainHi}
                </div>
                <div className="text-xs text-[var(--ak-muted)] mt-0.5">
                  {isEn ? activeVarga.calculationRuleEn : activeVarga.calculationRuleHi}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-[var(--ak-muted)]">
                  {isEn ? 'Varga Strength' : 'वर्ग बल स्कोर'}
                </div>
                <div className="text-lg font-mono-tabular font-bold text-[var(--ak-gold-champagne)]">
                  {activeVarga.strengthScore} / 100
                </div>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[var(--ak-text)]">
              {isEn ? activeVarga.interpretationEn : activeVarga.interpretationHi}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-xs font-bold text-emerald-400 mb-1.5">
                  {isEn ? 'Key Strengths' : 'सकारात्मक संकेत'}
                </div>
                <ul className="space-y-1 text-xs text-[var(--ak-muted)]">
                  {(isEn && activeVarga.strengthsEn?.length ? activeVarga.strengthsEn : activeVarga.strengthsHi).map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-xs font-bold text-amber-400 mb-1.5">
                  {isEn ? 'Focus & Caution' : 'सावधानी व सुधार क्षेत्र'}
                </div>
                <ul className="space-y-1 text-xs text-[var(--ak-muted)]">
                  {(isEn && activeVarga.challengesEn?.length ? activeVarga.challengesEn : activeVarga.challengesHi).map((c, i) => (
                    <li key={i}>• {c}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* AI Varga Reading Button */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleFetchAiVarga}
                className="min-h-[42px] px-4 py-2 rounded-xl obsidian-btn-gold text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
              >
                {aiLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{isEn ? 'Analyzing Varga...' : 'AI वर्ग विश्लेषण जारी...'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {isEn
                        ? `Get AI Deep Reading for ${activeVarga.id}`
                        : `${activeVarga.id} का AI सूक्ष्म फल जानें`}
                    </span>
                  </>
                )}
              </button>
            </div>

            {aiError && (
              <div className="text-xs text-red-400 obsidian-surface-sub rounded-xl px-3.5 py-2.5">
                {aiError}
              </div>
            )}

            {currentAi && (
              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2.5 text-xs sm:text-sm">
                <div className="font-bold text-[var(--ak-gold-champagne)]">{currentAi.title}</div>
                <p className="text-[var(--ak-text)] leading-relaxed">{currentAi.deepExplanation}</p>
                <p className="text-[var(--ak-muted)]">
                  <strong className="text-[var(--ak-gold)]">
                    {isEn ? 'Key House:' : 'प्रमुख भाव विश्लेषण:'}{' '}
                  </strong>
                  {currentAi.keyHouseAnalysis}
                </p>
                <p className="text-[var(--ak-muted)]">
                  <strong className="text-[var(--ak-gold)]">
                    {isEn ? 'Dasha Activation:' : 'दशा सक्रियण:'}{' '}
                  </strong>
                  {currentAi.dashaActivation}
                </p>
                <p className="text-[var(--ak-muted)]">
                  <strong className="text-[var(--ak-gold)]">
                    {isEn ? 'Guidance:' : 'व्यावहारिक मार्गदर्शन:'}{' '}
                  </strong>
                  {currentAi.remedyAdvice}
                </p>
              </div>
            )}
          </div>

          {/* Varga Planetary Placements Table */}
          <div className="obsidian-card rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--ak-border)] flex items-center justify-between gap-2 text-sm font-bold text-[var(--ak-text)]">
              <span>
                {activeVarga.id} {isEn ? 'Planetary Placements' : 'में ग्रह स्थिति'}
              </span>
              {onSelectPlanet && (
                <span className="text-[11px] font-medium text-[var(--ak-gold)]">
                  {isEn ? 'Click any planet for deep view' : 'विस्तृत फल हेतु ग्रह पर क्लिक करें'}
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[var(--ak-bg-secondary)] border-b border-[var(--ak-border)] text-[var(--ak-muted)]">
                    <th className="py-2.5 px-4">{isEn ? 'Planet' : 'ग्रह'}</th>
                    <th className="py-2.5 px-4">{isEn ? 'Sign' : 'राशि'}</th>
                    <th className="py-2.5 px-4 text-center">{isEn ? 'House' : 'भाव'}</th>
                    <th className="py-2.5 px-4">{isEn ? 'Dignity' : 'अवस्था'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ak-border)]">
                  {activeVarga.placements.map((p) => (
                    <tr
                      key={p.planetId}
                      onClick={() => onSelectPlanet?.(p.planetId, activeVarga.id)}
                      className={`hover:bg-[var(--ak-bg-secondary)]/60 ${
                        onSelectPlanet ? 'cursor-pointer' : ''
                      }`}
                    >
                      <td className="py-2.5 px-4 font-semibold text-[var(--ak-gold-champagne)]">
                        {isEn ? p.nameEn : p.nameHi}
                        {p.isRetrograde && p.planetId !== 'Rahu' && p.planetId !== 'Ketu' ? ' *' : ''}
                      </td>
                      <td className="py-2.5 px-4 text-[var(--ak-text)]">
                        {isEn ? (p.rashiNameEn ?? p.rashiNameHi) : p.rashiNameHi}
                      </td>
                      <td className="py-2.5 px-4 text-center font-mono-tabular text-[var(--ak-gold-champagne)]">
                        {p.houseNumber}
                      </td>
                      <td className="py-2.5 px-4 text-[var(--ak-muted)]">
                        {isEn ? (p.dignityInVargaEn ?? p.dignityInVarga) : p.dignityInVarga}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Zoom Modal */}
      {isZoomed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? activeVarga.nameEn : activeVarga.nameHi}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="obsidian-card rounded-2xl max-w-xl w-full p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-[var(--ak-gold)] font-semibold">
                  {activeVarga.id} ·{' '}
                  {isEn
                    ? `${activeVarga.lagnaRashiNameEn ?? activeVarga.lagnaRashiNameHi} Asc`
                    : `${activeVarga.lagnaRashiNameHi} लग्न`}
                </div>
                <h3 className="text-lg font-bold text-[var(--ak-text)]">
                  {isEn ? activeVarga.nameEn : activeVarga.nameHi}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsZoomed(false)}
                aria-label="Close Zoom"
                className="min-h-[40px] min-w-[40px] rounded-xl obsidian-btn-outline flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              className={`rounded-xl p-4 ${
                paperTheme === 'parchment' ? 'parchment-surface' : 'obsidian-surface-sub'
              }`}
            >
              <KundliChartSVG
                styleType={chartStyle}
                division={activeVarga.id}
                lagnaRashiIndex={activeVarga.lagnaRashiIndex}
                customPlacements={activeVarga.placements}
                titleOverride={`${activeVarga.id} · ${isEn ? activeVarga.nameEn : activeVarga.nameHi}`}
                language={language}
                onSelectPlanet={onSelectPlanet ? (pid) => onSelectPlanet(pid, activeVarga.id) : undefined}
                theme={svgTheme}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
