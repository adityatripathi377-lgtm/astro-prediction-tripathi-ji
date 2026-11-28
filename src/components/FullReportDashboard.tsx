import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Layers,
  Loader2,
  Orbit,
  Printer,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { KundliChartSVG, type ChartStyle } from './KundliChartSVG';
import { SudarshanChakraSVG } from './SudarshanChakraSVG';
import { ReportA4Page } from './ReportA4Page';
import { useSiteConfig } from '../context/SiteConfigContext';
import { buildFullKundliReport } from '../lib/fullReportBuilder';
import { exportFullReportToPdf } from '../lib/pdfExport';
import { fetchWithTimeout } from '../lib/httpClient';
import { RASHIS } from '../lib/vedicEngine';
import type {
  AppSettings,
  FullReportBundle,
  FullReportLanguage,
  KundliResult,
} from '../types/kundli';

export type FullReportSubView = 'generate' | 'charts' | 'planets' | 'timeline' | 'download';

interface FullReportDashboardProps {
  kundli: KundliResult;
  settings: AppSettings;
  initialSubView?: FullReportSubView;
  onOpenClassicPdf?: () => void;
  onReportExported?: () => void;
}

const SHODASHVARGA_IDS = new Set([
  'D1',
  'D2',
  'D3',
  'D4',
  'D7',
  'D9',
  'D10',
  'D12',
  'D16',
  'D20',
  'D24',
  'D27',
  'D30',
  'D40',
  'D45',
  'D60',
]);

export const FullReportDashboard: React.FC<FullReportDashboardProps> = ({
  kundli,
  settings,
  initialSubView = 'generate',
  onOpenClassicPdf,
  onReportExported,
}) => {
  const { siteConfig } = useSiteConfig();
  const uiEn = settings.language.startsWith('en');

  const [subView, setSubView] = useState<FullReportSubView>(initialSubView);
  const [reportLang, setReportLang] = useState<FullReportLanguage>(uiEn ? 'en' : 'hi');
  const [chartStyle, setChartStyle] = useState<ChartStyle>(settings.chartStyle || 'north');
  const [paperTheme, setPaperTheme] = useState<'parchment' | 'cosmic'>(
    settings.chartPaperTheme || 'parchment'
  );
  const [targetYear, setTargetYear] = useState<number>(new Date().getFullYear());

  const [bundle, setBundle] = useState<FullReportBundle>(() => ({
    kundli,
    birthPanchang: null,
    todayPanchang: null,
    transits: null,
    varshaphal: null,
    generatedAtIso: new Date().toISOString(),
  }));
  const [isLoadingBundle, setIsLoadingBundle] = useState<boolean>(false);
  const [bundleError, setBundleError] = useState<string | null>(null);

  // Reader state
  const [currentPageNum, setCurrentPageNum] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const readerViewportRef = useRef<HTMLDivElement | null>(null);
  const [a4Scale, setA4Scale] = useState<number>(1);

  // Sub-tab state for View 3 (Planets) and View 4 (Timeline)
  const [planetSubTab, setPlanetSubTab] = useState<
    'graha' | 'houses' | 'shadbala' | 'ashtak' | 'yogas' | 'jaimini'
  >('graha');
  const [timelineSubTab, setTimelineSubTab] = useState<
    'vimshottari' | 'yogini' | 'age' | 'gochar' | 'varshaphal'
  >('vimshottari');
  const [selectedMdIdx, setSelectedMdIdx] = useState<number>(() => {
    const idx = kundli.mahadashas.findIndex((m) => m.isCurrent);
    return idx >= 0 ? idx : 0;
  });

  // Progressive 100–150 page PDF capture state
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [pdfProgress, setPdfProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const [pdfStatusMsg, setPdfStatusMsg] = useState<string | null>(null);
  const [pdfSlotIndex, setPdfSlotIndex] = useState<number | null>(null);
  const pdfSlotRef = useRef<HTMLDivElement | null>(null);
  const abortPdfRef = useRef<boolean>(false);

  const loadFullBundle = useCallback(async () => {
    setIsLoadingBundle(true);
    setBundleError(null);
    try {
      const resp = await fetchWithTimeout('/api/full-report-bundle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          birthDetails: kundli.birthDetails,
          targetYear,
        }),
        timeoutMs: 28_000,
      });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as FullReportBundle;
      if (data && data.kundli) {
        setBundle(data);
      }
    } catch {
      setBundle({
        kundli,
        birthPanchang: null,
        todayPanchang: null,
        transits: null,
        varshaphal: null,
        generatedAtIso: new Date().toISOString(),
      });
      setBundleError(
        uiEn
          ? 'Live Panchang/Transit/Varshaphal server data could not be loaded. Base Swiss Ephemeris Kundli & Shodashvarga report remains available with explicit unavailable flags where needed.'
          : 'लाइव पंचांग/गोचर/वर्षफल सर्वर डेटा प्राप्त नहीं हो सका। मूल कुंडली व शोडषवर्ग रिपोर्ट तैयार है तथा अनुपलब्ध अनुभाग स्पष्ट रूप से चिह्नित हैं।'
      );
    } finally {
      setIsLoadingBundle(false);
    }
  }, [kundli, targetYear, uiEn]);

  useEffect(() => {
    loadFullBundle();
  }, [loadFullBundle]);

  const report = useMemo(
    () => buildFullKundliReport(bundle, reportLang),
    [bundle, reportLang]
  );

  // Clamp currentPageNum when language or bundle changes totalPages
  useEffect(() => {
    setCurrentPageNum((prev) => {
      const clamped = Math.max(1, Math.min(prev, report.totalPages));
      setPageInput(String(clamped));
      return clamped;
    });
  }, [report.totalPages]);

  // Keep responsive A4 scale on mobile/tablet viewports
  useEffect(() => {
    const el = readerViewportRef.current;
    if (!el) return;
    const updateScale = () => {
      const avail = el.clientWidth;
      if (avail > 0) {
        const nextScale = Math.min(1, (avail - 8) / 794);
        setA4Scale(Math.max(0.36, nextScale));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [subView]);

  const jumpToPage = useCallback(
    (num: number) => {
      const clamped = Math.max(1, Math.min(num, report.totalPages));
      setCurrentPageNum(clamped);
      setPageInput(String(clamped));
    },
    [report.totalPages]
  );

  const activePage = report.pages[currentPageNum - 1] || report.pages[0];

  const handleExportCompletePdf = async () => {
    if (isExportingPdf) return;
    abortPdfRef.current = false;
    setIsExportingPdf(true);
    setPdfStatusMsg(null);
    setPdfProgress({ done: 0, total: report.totalPages });

    try {
      const result = await exportFullReportToPdf({
        totalPages: report.totalPages,
        personName: bundle.kundli.birthDetails.name,
        languageLabel: reportLang,
        shouldAbort: () => abortPdfRef.current,
        onProgress: (done, total) => setPdfProgress({ done, total }),
        renderPageAt: async (index: number) => {
          setPdfSlotIndex(index);
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
          );
          return pdfSlotRef.current;
        },
      });

      if (result.aborted) {
        setPdfStatusMsg(
          uiEn
            ? `PDF export cancelled at page ${result.exportedPages}.`
            : `PDF निर्यात पृष्ठ ${result.exportedPages} पर रद्द किया गया।`
        );
      } else {
        setPdfStatusMsg(
          uiEn
            ? `Complete ${result.exportedPages}-page Vedic Birth Chart PDF downloaded successfully.`
            : `${result.exportedPages} पृष्ठों की संपूर्ण वैदिक जन्म कुंडली PDF सफलतापूर्वक डाउनलोड हो गई।`
        );
        onReportExported?.();
      }
    } catch {
      setPdfStatusMsg(
        uiEn
          ? 'Could not complete full PDF export in browser memory. Try closing extra tabs or use Print.'
          : 'PDF जनरेट करते समय त्रुटि आई। कृपया पुनः प्रयास करें या प्रिंट विकल्प का उपयोग करें।'
      );
    } finally {
      setPdfSlotIndex(null);
      setIsExportingPdf(false);
    }
  };

  const activeBundleKundli = bundle.kundli;
  const shodashvargaCharts = (activeBundleKundli.divisionalCharts || []).filter((v) =>
    SHODASHVARGA_IDS.has(v.id)
  );
  const additionalVargaCharts = (activeBundleKundli.divisionalCharts || []).filter(
    (v) => !SHODASHVARGA_IDS.has(v.id)
  );
  const svgTheme = paperTheme === 'parchment' ? 'print' : 'cosmic';
  const chartCardClass =
    paperTheme === 'parchment'
      ? 'parchment-surface rounded-2xl p-4 sm:p-5'
      : 'obsidian-card rounded-2xl p-4 sm:p-5';

  const subViews: {
    id: FullReportSubView;
    hi: string;
    en: string;
    Icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'generate',
      hi: '1. संपूर्ण रिपोर्ट जनरेटर',
      en: '1. Generate Full Report',
      Icon: BookOpen,
    },
    {
      id: 'charts',
      hi: '2. सभी 16+ चार्ट देखें',
      en: '2. View All Charts',
      Icon: Layers,
    },
    {
      id: 'planets',
      hi: '3. विस्तृत ग्रह विश्लेषण',
      en: '3. Planetary Analysis',
      Icon: Orbit,
    },
    {
      id: 'timeline',
      hi: '4. दशा व गोचर समयरेखा',
      en: '4. Dasha & Transit Timeline',
      Icon: Calendar,
    },
    {
      id: 'download',
      hi: '5. संपूर्ण PDF डाउनलोड',
      en: '5. Download Complete PDF',
      Icon: Download,
    },
  ];

  const sunPlanet = activeBundleKundli.planets.find((p) => p.id === 'Surya');

  return (
    <section className="space-y-6">
      {/* Top Banner + 5 Dedicated Dashboard View Switcher */}
      <div className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[var(--ak-border)]">
          <div>
            <div className="text-xs font-semibold text-[var(--ak-gold)]">
              {uiEn
                ? 'SWISS EPHEMERIS · 26-MODULE VEDIC MONOGRAPH'
                : 'SWISS EPHEMERIS · 26-खंड संपूर्ण वैदिक जन्मपत्रिका'}
            </div>
            <h2 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[var(--ak-gold-champagne)]">
              {report.title}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[var(--ak-muted)] tabular-nums">
              {report.totalPages} {uiEn ? 'Verified A4 Pages' : 'सत्यापित A4 पृष्ठ'} ·{' '}
              {activeBundleKundli.ayanamsaName} ({activeBundleKundli.ayanamsaFormatted}) ·{' '}
              {activeBundleKundli.birthDetails.date} {activeBundleKundli.birthDetails.time}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Report Language Toggle */}
            <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub">
              {(['hi', 'en'] as const).map((langOpt) => (
                <button
                  key={langOpt}
                  type="button"
                  onClick={() => setReportLang(langOpt)}
                  className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                    reportLang === langOpt
                      ? 'obsidian-btn-gold'
                      : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                  }`}
                >
                  {langOpt === 'hi' ? 'हिन्दी (HI)' : 'English (EN)'}
                </button>
              ))}
            </div>

            {/* Chart Style Switcher */}
            <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub">
              {(
                [
                  { id: 'north', hi: 'उत्तर', en: 'North' },
                  { id: 'south', hi: 'दक्षिण', en: 'South' },
                  { id: 'east', hi: 'पूर्वी', en: 'East' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setChartStyle(s.id)}
                  className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                    chartStyle === s.id
                      ? 'obsidian-btn-gold'
                      : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                  }`}
                >
                  {uiEn ? s.en : s.hi}
                </button>
              ))}
            </div>

            {/* Varshaphal Year Selector */}
            <label className="flex items-center gap-1.5 text-xs text-[var(--ak-muted)] obsidian-surface-sub px-2.5 py-1.5 rounded-xl">
              <span>{uiEn ? 'Varshaphal:' : 'वर्षफल:'}</span>
              <select
                value={targetYear}
                onChange={(e) => setTargetYear(Number(e.target.value))}
                className="bg-transparent text-[var(--ak-gold-champagne)] font-bold outline-none cursor-pointer tabular-nums"
              >
                {Array.from({ length: 7 }, (_, i) => new Date().getFullYear() - 1 + i).map(
                  (yr) => (
                    <option key={yr} value={yr} className="bg-[#171717] text-white">
                      {yr}
                    </option>
                  )
                )}
              </select>
            </label>

            <button
              type="button"
              onClick={loadFullBundle}
              disabled={isLoadingBundle}
              className="min-h-[38px] px-3 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingBundle ? 'animate-spin' : ''}`} />
              <span>{uiEn ? 'Sync Live Data' : 'डेटा रीफ़्रेश'}</span>
            </button>
          </div>
        </div>

        {bundleError && (
          <div className="px-4 py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-200">
            {bundleError}
          </div>
        )}

        {/* 5 Dedicated Sub-View Tabs */}
        <nav
          aria-label={uiEn ? 'Full Report Dashboard Views' : 'रिपोर्ट डैशबोर्ड अनुभाग'}
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {subViews.map(({ id, hi, en, Icon }) => {
            const active = subView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSubView(id)}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active ? 'obsidian-btn-gold' : 'obsidian-btn-outline'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{uiEn ? en : hi}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* =================================================================== */}
      {/* SUB-VIEW 1: GENERATE FULL KUNDLI REPORT (Interactive 26-Module Reader) */}
      {/* =================================================================== */}
      {subView === 'generate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive 26-Module Table of Contents Sidebar */}
          <aside className="lg:col-span-4 obsidian-card rounded-2xl p-4 space-y-3 lg:sticky lg:top-20 max-h-[78vh] overflow-y-auto no-print">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--ak-border)]">
              <h3 className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                {uiEn ? '26-Module Table of Contents' : '26-खंड अनुक्रमणिका (TOC)'}
              </h3>
              <button
                type="button"
                onClick={() => setSubView('download')}
                className="text-xs font-semibold text-[var(--ak-gold)] hover:underline cursor-pointer"
              >
                {uiEn ? 'Export PDF →' : 'PDF डाउनलोड →'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => jumpToPage(1)}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer ${
                currentPageNum <= 2
                  ? 'obsidian-btn-gold'
                  : 'obsidian-surface-sub text-[var(--ak-text)] hover:border-[var(--ak-gold)]'
              }`}
            >
              <span>{uiEn ? 'Cover & Master Index' : 'आवरण व मुख्य अनुक्रमणिका'}</span>
              <span className="tabular-nums opacity-80">P. 1–3</span>
            </button>

            <div className="space-y-1">
              {report.toc.map((item) => {
                const endPage = item.startPage + item.pageCount - 1;
                const isActiveMod =
                  currentPageNum >= item.startPage && currentPageNum <= endPage;
                return (
                  <button
                    key={item.moduleNumber}
                    type="button"
                    onClick={() => jumpToPage(item.startPage)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isActiveMod
                        ? 'bg-[var(--ak-gold)]/18 border border-[var(--ak-gold)] text-[var(--ak-gold-champagne)] font-bold'
                        : 'border border-transparent text-[var(--ak-muted)] hover:text-[var(--ak-text)] hover:bg-[var(--ak-card-elevated)]'
                    }`}
                  >
                    <span className="truncate">
                      <span className="tabular-nums mr-1.5 text-[var(--ak-gold)]">
                        {item.moduleNumber}.
                      </span>
                      {item.title}
                    </span>
                    <span className="text-[11px] tabular-nums shrink-0 opacity-85">
                      {item.startPage}
                      {item.pageCount > 1 ? `–${endPage}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* A4 Page Viewport & Navigation Controls */}
          <div className="lg:col-span-8 space-y-4">
            <div className="obsidian-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => jumpToPage(currentPageNum - 1)}
                  disabled={currentPageNum <= 1}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center gap-1 disabled:opacity-45 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{uiEn ? 'Prev' : 'पिछला'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToPage(currentPageNum + 1)}
                  disabled={currentPageNum >= report.totalPages}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center gap-1 disabled:opacity-45 cursor-pointer"
                >
                  <span>{uiEn ? 'Next' : 'अगला'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = parseInt(pageInput, 10);
                  if (!Number.isNaN(parsed)) jumpToPage(parsed);
                }}
                className="flex items-center gap-2 text-xs"
              >
                <span className="text-[var(--ak-muted)]">
                  {uiEn ? 'Page' : 'पृष्ठ'}:
                </span>
                <input
                  type="number"
                  min={1}
                  max={report.totalPages}
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  className="w-16 px-2 py-1 rounded-lg obsidian-surface-sub text-center text-[var(--ak-gold-champagne)] font-bold tabular-nums outline-none"
                />
                <span className="text-[var(--ak-muted)] tabular-nums">
                  / {report.totalPages}
                </span>
                <button
                  type="submit"
                  className="min-h-[32px] px-2.5 py-1 rounded-lg obsidian-btn-gold text-xs cursor-pointer"
                >
                  {uiEn ? 'Go' : 'खोलें'}
                </button>
              </form>
            </div>

            <div
              ref={readerViewportRef}
              className="w-full flex justify-center overflow-hidden rounded-2xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] py-4"
            >
              <div
                style={{
                  width: Math.round(794 * a4Scale),
                  height: Math.round(1123 * a4Scale),
                }}
                className="relative overflow-hidden"
              >
                <div
                  style={{
                    transform: `scale(${a4Scale})`,
                    transformOrigin: 'top left',
                  }}
                >
                  {activePage && (
                    <ReportA4Page
                      page={activePage}
                      totalPages={report.totalPages}
                      kundli={activeBundleKundli}
                      chartStyle={chartStyle}
                      language={reportLang}
                      siteTitle={siteConfig.siteTitle}
                      onJumpToPage={jumpToPage}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-VIEW 2: VIEW ALL CHARTS (Primary + Sudarshan + 16 Shodashvarga) */}
      {/* =================================================================== */}
      {subView === 'charts' && (
        <div className="space-y-6">
          <div className="obsidian-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
                {uiEn
                  ? 'Complete Chart Suite — D1, Bhava Chalit, Chandra, Surya, Sudarshan & All 16 Shodashvargas'
                  : 'संपूर्ण कुंडली चार्ट संग्रह — लग्न, भाव चलित, चंद्र, सूर्य, सुदर्शन व सभी 16 शोडषवर्ग'}
              </h3>
              <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                {uiEn
                  ? 'Computed strictly via Swiss Ephemeris sidereal longitudes and classical Parashari division formulas.'
                  : 'आधिकारिक Swiss Ephemeris निरयण अंश एवं बृहत् पाराशर होरा शास्त्र के वर्ग नियमों से गणित।'}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setPaperTheme((p) => (p === 'parchment' ? 'cosmic' : 'parchment'))
              }
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {paperTheme === 'parchment'
                ? uiEn
                  ? 'Theme: Parchment'
                  : 'थीम: पारंपरिक पत्र'
                : uiEn
                ? 'Theme: Cosmic Gold'
                : 'थीम: कॉस्मिक गोल्ड'}
            </button>
          </div>

          {/* Primary Reference Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className={chartCardClass}>
              <h4
                className={`text-sm font-bold mb-2 ${
                  paperTheme === 'parchment' ? 'text-[#1F1810]' : 'text-[var(--ak-gold-champagne)]'
                }`}
              >
                {uiEn ? 'D1 Lagna Rashi Chart' : 'लग्न कुंडली (D1)'} —{' '}
                {activeBundleKundli.ascendant.rashiNameHi}
              </h4>
              <KundliChartSVG
                styleType={chartStyle}
                division="D1"
                lagnaRashiIndex={activeBundleKundli.ascendant.rashiIndex}
                planets={activeBundleKundli.planets}
                compact
                theme={svgTheme}
              />
            </div>

            <div className={chartCardClass}>
              <h4
                className={`text-sm font-bold mb-2 ${
                  paperTheme === 'parchment' ? 'text-[#1F1810]' : 'text-[var(--ak-gold-champagne)]'
                }`}
              >
                {uiEn ? 'Sripati Bhava Chalit' : 'श्रीपति भाव चलित'}
              </h4>
              <KundliChartSVG
                styleType={chartStyle}
                division="CHALIT"
                lagnaRashiIndex={activeBundleKundli.ascendant.rashiIndex}
                planets={activeBundleKundli.planets}
                compact
                theme={svgTheme}
              />
            </div>

            <div className={chartCardClass}>
              <h4
                className={`text-sm font-bold mb-2 ${
                  paperTheme === 'parchment' ? 'text-[#1F1810]' : 'text-[var(--ak-gold-champagne)]'
                }`}
              >
                {uiEn ? 'Chandra Lagna (Moon)' : 'चंद्र कुंडली'} —{' '}
                {activeBundleKundli.moonSignInfo.rashiNameHi}
              </h4>
              <KundliChartSVG
                styleType={chartStyle}
                division="D1"
                titleOverride={`चंद्र (${activeBundleKundli.moonSignInfo.rashiNameHi})`}
                lagnaRashiIndex={activeBundleKundli.moonSignInfo.rashiIndex}
                planets={activeBundleKundli.planets}
                compact
                theme={svgTheme}
              />
            </div>

            {sunPlanet && (
              <div className={chartCardClass}>
                <h4
                  className={`text-sm font-bold mb-2 ${
                    paperTheme === 'parchment'
                      ? 'text-[#1F1810]'
                      : 'text-[var(--ak-gold-champagne)]'
                  }`}
                >
                  {uiEn ? 'Surya Lagna (Sun)' : 'सूर्य कुंडली'} — {sunPlanet.rashiNameHi}
                </h4>
                <KundliChartSVG
                  styleType={chartStyle}
                  division="D1"
                  titleOverride={`सूर्य (${sunPlanet.rashiNameHi})`}
                  lagnaRashiIndex={sunPlanet.rashiIndex}
                  planets={activeBundleKundli.planets}
                  compact
                  theme={svgTheme}
                />
              </div>
            )}

            {sunPlanet && (
              <div className={`${chartCardClass} md:col-span-2`}>
                <h4
                  className={`text-sm font-bold mb-2 ${
                    paperTheme === 'parchment'
                      ? 'text-[#1F1810]'
                      : 'text-[var(--ak-gold-champagne)]'
                  }`}
                >
                  {uiEn
                    ? 'Sudarshan Chakra (Lagna · Moon · Sun)'
                    : 'सुदर्शन चक्र (लग्न · चंद्र · सूर्य त्रिवलय)'}
                </h4>
                <SudarshanChakraSVG
                  lagnaRashiIndex={activeBundleKundli.ascendant.rashiIndex}
                  moonRashiIndex={activeBundleKundli.moonSignInfo.rashiIndex}
                  sunRashiIndex={sunPlanet.rashiIndex}
                  planets={activeBundleKundli.planets}
                  theme={svgTheme}
                />
              </div>
            )}
          </div>

          {/* All 16 Shodashvarga Charts */}
          <div className="space-y-3">
            <h3 className="text-xl font-display font-bold text-[var(--ak-text)]">
              {uiEn
                ? `All 16 Shodashvarga Charts (${shodashvargaCharts.length})`
                : `सभी 16 शोडषवर्ग कुंडलियाँ (${shodashvargaCharts.length})`}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {shodashvargaCharts.map((varga) => (
                <div key={varga.id} className={chartCardClass}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4
                        className={`text-sm font-bold ${
                          paperTheme === 'parchment'
                            ? 'text-[#1F1810]'
                            : 'text-[var(--ak-gold-champagne)]'
                        }`}
                      >
                        {varga.id} · {uiEn ? varga.nameEn : varga.nameHi}
                      </h4>
                      <div
                        className={`text-xs ${
                          paperTheme === 'parchment' ? 'text-[#6E5423]' : 'text-[var(--ak-muted)]'
                        }`}
                      >
                        {uiEn ? varga.domainEn : varga.domainHi}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-bold tabular-nums shrink-0 ${
                        paperTheme === 'parchment' ? 'text-[#7C5313]' : 'text-[var(--ak-gold)]'
                      }`}
                    >
                      {varga.strengthScore}/100
                    </span>
                  </div>
                  <KundliChartSVG
                    styleType={chartStyle}
                    division={varga.id}
                    lagnaRashiIndex={varga.lagnaRashiIndex}
                    customPlacements={varga.placements}
                    compact
                    theme={svgTheme}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Additional Vargas (D5, D6, D8, D11, D81) */}
          {additionalVargaCharts.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-display font-bold text-[var(--ak-text)]">
                {uiEn
                  ? 'Additional Extended Divisional Charts (D5, D6, D8, D11, D81)'
                  : 'अतिरिक्त विशिष्ट वर्ग चार्ट (D5, D6, D8, D11, D81)'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {additionalVargaCharts.map((varga) => (
                  <div key={varga.id} className={chartCardClass}>
                    <h4
                      className={`text-sm font-bold mb-1 ${
                        paperTheme === 'parchment'
                          ? 'text-[#1F1810]'
                          : 'text-[var(--ak-gold-champagne)]'
                      }`}
                    >
                      {varga.id} · {uiEn ? varga.nameEn : varga.nameHi}
                    </h4>
                    <KundliChartSVG
                      styleType={chartStyle}
                      division={varga.id}
                      lagnaRashiIndex={varga.lagnaRashiIndex}
                      customPlacements={varga.placements}
                      compact
                      theme={svgTheme}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-VIEW 3: DETAILED PLANETARY ANALYSIS                             */}
      {/* =================================================================== */}
      {subView === 'planets' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'graha', hi: 'नवग्रह व नक्षत्र', en: '9 Planets & Nakshatra' },
                { id: 'houses', hi: '12 भाव विश्लेषण', en: '12 Houses' },
                { id: 'shadbala', hi: 'षड्बल व भावबल', en: 'Shadbala & Bhava Bala' },
                { id: 'ashtak', hi: 'अष्टकवर्ग (337)', en: 'Ashtakvarga (337)' },
                { id: 'yogas', hi: 'राजयोग व दोष', en: 'Yogas & Doshas' },
                { id: 'jaimini', hi: 'जैमिनी कारक व विशेष लग्न', en: 'Jaimini Karakas' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPlanetSubTab(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  planetSubTab === tab.id ? 'obsidian-btn-gold' : 'obsidian-btn-outline'
                }`}
              >
                {uiEn ? tab.en : tab.hi}
              </button>
            ))}
          </div>

          {planetSubTab === 'graha' && (
            <div className="obsidian-card rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--ak-border)] text-[var(--ak-gold-champagne)]">
                    <th className="p-3">{uiEn ? 'Planet' : 'ग्रह'}</th>
                    <th className="p-3">{uiEn ? 'Sign & Degree' : 'राशि व अंश'}</th>
                    <th className="p-3">{uiEn ? 'Nakshatra / Pada' : 'नक्षत्र / चरण'}</th>
                    <th className="p-3">{uiEn ? 'D1 / Chalit / D9' : 'D1 / चलित / D9'}</th>
                    <th className="p-3">{uiEn ? 'Dignity' : 'अवस्था'}</th>
                    <th className="p-3">{uiEn ? 'Lordship / Aspects' : 'स्वामित्व / दृष्टि'}</th>
                  </tr>
                </thead>
                <tbody>
                  {activeBundleKundli.planets.map((p) => (
                    <tr
                      key={p.id}
                      className="border-b border-[var(--ak-border)]/50 hover:bg-[var(--ak-card-elevated)]/60"
                    >
                      <td className="p-3 font-bold text-[var(--ak-text)]">
                        {uiEn ? p.nameEn : p.nameHi}
                        {p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? ' (R)' : ''}
                        {p.isCombust ? (uiEn ? ' [C]' : ' [अस्त]') : ''}
                      </td>
                      <td className="p-3 tabular-nums text-[var(--ak-text)]">
                        {RASHIS[p.rashiIndex][uiEn ? 'nameEn' : 'nameHi']} · {p.degreeFormatted}
                      </td>
                      <td className="p-3 tabular-nums text-[var(--ak-muted)]">
                        {p.nakshatraNameHi} ({p.pada}) · {p.nakshatraLordHi}
                      </td>
                      <td className="p-3 tabular-nums text-[var(--ak-text)]">
                        H{p.house} / Ch{p.bhavaChalitHouse} / D9-H{p.navamsaHouse}
                      </td>
                      <td className="p-3 text-[var(--ak-gold-champagne)]">
                        {p.dignity} · {p.functionalNature}
                      </td>
                      <td className="p-3 tabular-nums text-[var(--ak-muted)]">
                        L:{p.lordshipHouses.join(',') || '—'} · A:{p.aspectsToHouses.join(',')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {planetSubTab === 'houses' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeBundleKundli.houses.map((h) => (
                <div key={h.houseNumber} className="obsidian-card rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                      {h.houseNumber}. {h.bhavaNameHi}
                    </h4>
                    <span className="text-xs font-semibold text-[var(--ak-gold)]">
                      {h.signNameHi} · {h.lordNameHi} (H{h.lordPlacedHouse})
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ak-muted)] leading-relaxed">{h.summaryHi}</p>
                  <div className="text-[11px] text-[var(--ak-text)]/85 tabular-nums">
                    {uiEn ? 'Occupants:' : 'स्थित ग्रह:'}{' '}
                    {h.occupants.map((o) => o.nameHi).join(', ') || (uiEn ? 'Empty' : 'रिक्त')} ·{' '}
                    {uiEn ? 'Strength:' : 'बल:'} {h.strengthLabel}
                  </div>
                </div>
              ))}
            </div>
          )}

          {planetSubTab === 'shadbala' && activeBundleKundli.specialCharts && (
            <div className="space-y-5">
              <div className="obsidian-card rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--ak-border)] text-[var(--ak-gold-champagne)]">
                      <th className="p-3">{uiEn ? 'Planet' : 'ग्रह'}</th>
                      <th className="p-3">Sthana</th>
                      <th className="p-3">Dig</th>
                      <th className="p-3">Kala</th>
                      <th className="p-3">Chesta</th>
                      <th className="p-3">Naisargika</th>
                      <th className="p-3">Drik</th>
                      <th className="p-3">{uiEn ? 'Rupas' : 'कुल रूप'}</th>
                      <th className="p-3">{uiEn ? 'Ratio' : 'अनुपात'}</th>
                      <th className="p-3">{uiEn ? 'Status' : 'स्थिति'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeBundleKundli.specialCharts.shadbala.map((s) => (
                      <tr key={s.planetId} className="border-b border-[var(--ak-border)]/50">
                        <td className="p-3 font-bold text-[var(--ak-text)]">
                          {uiEn ? s.planetNameEn : s.planetNameHi}
                        </td>
                        <td className="p-3">{s.sthanaBala.toFixed(1)}</td>
                        <td className="p-3">{s.digBala.toFixed(1)}</td>
                        <td className="p-3">{s.kalaBala.toFixed(1)}</td>
                        <td className="p-3">{s.chestaBala.toFixed(1)}</td>
                        <td className="p-3">{s.naisargikaBala.toFixed(1)}</td>
                        <td className="p-3">{s.drikBala.toFixed(1)}</td>
                        <td className="p-3 font-bold text-[var(--ak-gold-champagne)]">
                          {s.totalRupas.toFixed(2)} / {s.requiredRupas.toFixed(2)}
                        </td>
                        <td className="p-3">{s.strengthRatio}x</td>
                        <td className="p-3">{s.statusHi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="obsidian-card rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--ak-border)] text-[var(--ak-gold-champagne)]">
                      <th className="p-3">{uiEn ? 'House' : 'भाव'}</th>
                      <th className="p-3">{uiEn ? 'Sign' : 'राशि'}</th>
                      <th className="p-3">Bhavadhipati</th>
                      <th className="p-3">Dig Bala</th>
                      <th className="p-3">Drishti Bala</th>
                      <th className="p-3">{uiEn ? 'Total Rupas' : 'कुल रूप'}</th>
                      <th className="p-3">{uiEn ? 'Rank' : 'क्रम'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeBundleKundli.specialCharts.bhavaBala.map((b) => (
                      <tr key={b.houseNumber} className="border-b border-[var(--ak-border)]/50">
                        <td className="p-3 font-semibold text-[var(--ak-text)]">
                          H{b.houseNumber} · {b.bhavaNameHi}
                        </td>
                        <td className="p-3">{b.signNameHi}</td>
                        <td className="p-3">{b.bhavadhipatiBala.toFixed(1)}</td>
                        <td className="p-3">{b.bhavaDigBala.toFixed(1)}</td>
                        <td className="p-3">{b.bhavaDrishtiBala.toFixed(1)}</td>
                        <td className="p-3 font-bold text-[var(--ak-gold-champagne)]">
                          {b.totalRupas.toFixed(2)}
                        </td>
                        <td className="p-3">#{b.rank}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {planetSubTab === 'ashtak' && (
            <div className="space-y-5">
              <div className="obsidian-card rounded-2xl p-4">
                <h4 className="text-sm font-bold text-[var(--ak-gold-champagne)] mb-3">
                  {uiEn
                    ? `Sarvashtakvarga Houses (Grand Total: ${activeBundleKundli.ashtakvarga.grandTotal})`
                    : `सर्वाष्टकवर्ग भाव सारणी (कुल योग: ${activeBundleKundli.ashtakvarga.grandTotal} बिंदु)`}
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 tabular-nums">
                  {activeBundleKundli.ashtakvarga.sarvashtakvargaHouses.map((sav) => (
                    <div
                      key={sav.houseNumber}
                      className="obsidian-surface-sub rounded-xl p-3 text-center"
                    >
                      <div className="text-xs text-[var(--ak-muted)]">
                        H{sav.houseNumber} · {sav.rashiNameHi}
                      </div>
                      <div className="mt-1 text-xl font-bold text-[var(--ak-gold-champagne)]">
                        {sav.totalBindus}
                      </div>
                      <div className="text-[11px] text-[var(--ak-gold)]">{sav.strengthLabel}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="obsidian-card rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--ak-border)] text-[var(--ak-gold-champagne)]">
                      <th className="p-2.5">{uiEn ? 'Planet' : 'ग्रह'}</th>
                      {RASHIS.map((r) => (
                        <th key={r.index} className="p-2.5 text-center">
                          {r.index + 1}
                        </th>
                      ))}
                      <th className="p-2.5 text-right">{uiEn ? 'Total' : 'योग'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeBundleKundli.ashtakvarga.bhinnashtakvarga.map((row) => (
                      <tr key={row.planetId} className="border-b border-[var(--ak-border)]/50">
                        <td className="p-2.5 font-bold text-[var(--ak-text)]">
                          {row.planetNameHi}
                        </td>
                        {row.bindusByRashi.map((b, i) => (
                          <td key={i} className="p-2.5 text-center">
                            {b}
                          </td>
                        ))}
                        <td className="p-2.5 text-right font-bold text-[var(--ak-gold-champagne)]">
                          {row.totalBindus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {planetSubTab === 'yogas' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeBundleKundli.yogasAndDoshas.map((y) => (
                <div key={y.id} className="obsidian-card rounded-2xl p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                        {y.titleHi}
                      </h4>
                      <div className="text-[11px] text-[var(--ak-muted)]">{y.category}</div>
                    </div>
                    <span className="text-xs font-semibold text-[var(--ak-gold)]">
                      {y.statusLabelHi}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ak-text)]/90 leading-relaxed">
                    {y.explanationHi}
                  </p>
                  <p className="text-[11px] text-[var(--ak-muted)] leading-relaxed">
                    {y.remedyOrGuidanceHi}
                  </p>
                </div>
              ))}
            </div>
          )}

          {planetSubTab === 'jaimini' && activeBundleKundli.specialCharts && (
            <div className="space-y-4">
              <div className="obsidian-card rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">Arudha Lagna (AL)</div>
                  <div className="mt-1 font-bold text-[var(--ak-gold-champagne)]">
                    {RASHIS[activeBundleKundli.specialCharts.arudhaLagnaRashiIndex].nameHi}
                  </div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">Upapada Lagna (UL)</div>
                  <div className="mt-1 font-bold text-[var(--ak-gold-champagne)]">
                    {RASHIS[activeBundleKundli.specialCharts.upapadaLagnaRashiIndex].nameHi}
                  </div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">Karakamsha</div>
                  <div className="mt-1 font-bold text-[var(--ak-gold-champagne)]">
                    {RASHIS[activeBundleKundli.specialCharts.karakamshaRashiIndex].nameHi}
                  </div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">Swamsha</div>
                  <div className="mt-1 font-bold text-[var(--ak-gold-champagne)]">
                    {RASHIS[activeBundleKundli.specialCharts.swamshaRashiIndex].nameHi}
                  </div>
                </div>
              </div>

              <div className="obsidian-card rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--ak-border)] text-[var(--ak-gold-champagne)]">
                      <th className="p-3">{uiEn ? 'Karaka' : 'कारक'}</th>
                      <th className="p-3">{uiEn ? 'Planet' : 'ग्रह'}</th>
                      <th className="p-3">{uiEn ? 'Degree' : 'अंश'}</th>
                      <th className="p-3">{uiEn ? 'D1 Sign' : 'D1 राशि'}</th>
                      <th className="p-3">{uiEn ? 'D9 Sign' : 'नवांश राशि'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeBundleKundli.specialCharts.jaiminiKarakas.map((jk) => (
                      <tr key={jk.karakaCode} className="border-b border-[var(--ak-border)]/50">
                        <td className="p-3 font-bold text-[var(--ak-gold-champagne)]">
                          {jk.karakaCode} · {uiEn ? jk.karakaNameEn : jk.karakaNameHi}
                        </td>
                        <td className="p-3 text-[var(--ak-text)]">{jk.planetNameHi}</td>
                        <td className="p-3">{jk.degreeFormatted}</td>
                        <td className="p-3">{jk.signNameHi}</td>
                        <td className="p-3">{jk.navamsaSignNameHi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-VIEW 4: DASHA & TRANSIT TIMELINE                                */}
      {/* =================================================================== */}
      {subView === 'timeline' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'vimshottari', hi: 'विम्शोत्तरी MD/AD/PD', en: 'Vimshottari MD/AD/PD' },
                { id: 'yogini', hi: 'योगिनी व वैकल्पिक दशा', en: 'Yogini & Alternative' },
                { id: 'age', hi: 'आयु-अनुसार समयरेखा', en: 'Age-Wise Timeline' },
                { id: 'gochar', hi: 'गोचर, साढ़ेसाती व ढैय्या', en: 'Live Gochar & Sade Sati' },
                { id: 'varshaphal', hi: 'ताजिक वर्षफल', en: 'Annual Varshaphal' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTimelineSubTab(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  timelineSubTab === tab.id ? 'obsidian-btn-gold' : 'obsidian-btn-outline'
                }`}
              >
                {uiEn ? tab.en : tab.hi}
              </button>
            ))}
          </div>

          {timelineSubTab === 'vimshottari' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 obsidian-card rounded-2xl p-4 space-y-2">
                <h4 className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                  {uiEn ? '9 Mahadasha Cycle (120 Years)' : 'विम्शोत्तरी महादशा क्रम (120 वर्ष)'}
                </h4>
                <div className="space-y-1.5">
                  {activeBundleKundli.mahadashas.map((md, idx) => (
                    <button
                      key={`${md.lordId}-${md.startDate}`}
                      type="button"
                      onClick={() => setSelectedMdIdx(idx)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between gap-2 cursor-pointer ${
                        selectedMdIdx === idx
                          ? 'obsidian-btn-gold'
                          : 'obsidian-surface-sub text-[var(--ak-text)] hover:border-[var(--ak-gold)]'
                      }`}
                    >
                      <span className="font-bold">
                        {md.lordNameHi} ({md.yearsTotal} {uiEn ? 'Yrs' : 'वर्ष'})
                        {md.isCurrent ? (uiEn ? ' · Active' : ' · वर्तमान') : ''}
                      </span>
                      <span className="tabular-nums opacity-85">
                        {md.startDate} → {md.endDate}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 obsidian-card rounded-2xl p-4 space-y-3">
                {activeBundleKundli.mahadashas[selectedMdIdx] && (
                  <>
                    <h4 className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                      {activeBundleKundli.mahadashas[selectedMdIdx].lordNameHi}{' '}
                      {uiEn ? 'Antardasha & Pratyantardasha' : 'अंतर्दशा एवं प्रत्यंतर'}
                    </h4>
                    <div className="space-y-2.5">
                      {activeBundleKundli.mahadashas[selectedMdIdx].antardashas.map((ad) => (
                        <div
                          key={`${ad.lordId}-${ad.startDate}`}
                          className={`rounded-xl p-3 border ${
                            ad.isCurrent
                              ? 'border-[var(--ak-gold)] bg-[var(--ak-gold)]/10'
                              : 'obsidian-surface-sub'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-[var(--ak-gold-champagne)]">
                              {activeBundleKundli.mahadashas[selectedMdIdx].lordNameHi} –{' '}
                              {ad.lordNameHi}
                              {ad.isCurrent ? (uiEn ? ' (Active)' : ' (सक्रिय)') : ''}
                            </span>
                            <span className="tabular-nums text-[var(--ak-muted)]">
                              {ad.startDate} → {ad.endDate}
                            </span>
                          </div>
                          {ad.pratyantardashas && ad.pratyantardashas.length > 0 && (
                            <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px] tabular-nums">
                              {ad.pratyantardashas.map((pd) => (
                                <div
                                  key={`${pd.lordId}-${pd.startDate}`}
                                  className="px-2 py-1 rounded bg-[var(--ak-bg)]/60 border border-[var(--ak-border)]/40"
                                >
                                  <span className="font-semibold text-[var(--ak-text)]">
                                    {pd.lordNameHi}
                                  </span>{' '}
                                  <span className="text-[var(--ak-muted)]">{pd.startDate}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {timelineSubTab === 'yogini' && activeBundleKundli.multiDasha && (
            <div className="obsidian-card rounded-2xl p-4 space-y-3">
              <div className="text-xs text-[var(--ak-muted)]">
                {activeBundleKundli.multiDasha.yogini.ruleNoteHi}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {activeBundleKundli.multiDasha.yogini.periods.slice(0, 16).map((yp, i) => (
                  <div
                    key={i}
                    className={`rounded-xl p-3 border ${
                      yp.isCurrent
                        ? 'border-[var(--ak-gold)] bg-[var(--ak-gold)]/12'
                        : 'obsidian-surface-sub'
                    }`}
                  >
                    <div className="font-bold text-[var(--ak-gold-champagne)]">
                      {yp.lordNameHi} ({yp.yearsOrMonths})
                    </div>
                    <div className="mt-1 tabular-nums text-[var(--ak-muted)]">
                      {yp.startDate} → {yp.endDate}
                    </div>
                    <div className="mt-1 text-[var(--ak-text)]/85">
                      {uiEn ? yp.themeEn : yp.themeHi}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {timelineSubTab === 'age' && (
            <div className="obsidian-card rounded-2xl p-4 space-y-3">
              <h4 className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                {uiEn
                  ? 'Age-Wise Planetary Timeline (Birth Year to Age 85)'
                  : 'आयु-अनुसार जीवन दशा एवं ग्रह परिपक्वता समयरेखा'}
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--ak-border)] text-[var(--ak-gold-champagne)]">
                      <th className="p-2.5">{uiEn ? 'Age' : 'आयु'}</th>
                      <th className="p-2.5">{uiEn ? 'Mahadasha' : 'महादशा'}</th>
                      <th className="p-2.5">{uiEn ? 'Period' : 'अवधि'}</th>
                      <th className="p-2.5">{uiEn ? 'Duration' : 'वर्ष'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeBundleKundli.mahadashas.map((md) => {
                      const birthYr = Number(activeBundleKundli.birthDetails.date.slice(0, 4));
                      const sYr = Number(md.startDate.slice(0, 4));
                      const eYr = Number(md.endDate.slice(0, 4));
                      return (
                        <tr key={`${md.lordId}-${md.startDate}`} className="border-b border-[var(--ak-border)]/50">
                          <td className="p-2.5 font-semibold text-[var(--ak-gold)]">
                            {Math.max(0, sYr - birthYr)}–{Math.max(0, eYr - birthYr)}
                          </td>
                          <td className="p-2.5 font-bold text-[var(--ak-text)]">
                            {md.lordNameHi}
                            {md.isCurrent ? (uiEn ? ' (Current)' : ' (सक्रिय)') : ''}
                          </td>
                          <td className="p-2.5 text-[var(--ak-muted)]">
                            {md.startDate} → {md.endDate}
                          </td>
                          <td className="p-2.5">{md.yearsTotal}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {timelineSubTab === 'gochar' && (
            <div className="obsidian-card rounded-2xl p-5 space-y-4">
              {bundle.transits ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="obsidian-surface-sub rounded-xl p-3.5 space-y-1">
                      <div className="font-bold text-[var(--ak-gold-champagne)]">
                        {bundle.transits.sadeSatiStatus.phaseHi}
                      </div>
                      <p className="text-[var(--ak-muted)] leading-relaxed">
                        {bundle.transits.sadeSatiStatus.explanationHi}
                      </p>
                    </div>
                    <div className="obsidian-surface-sub rounded-xl p-3.5 space-y-1">
                      <div className="font-bold text-[var(--ak-gold-champagne)]">
                        {bundle.transits.dhaiyaStatus.active
                          ? uiEn
                            ? `Dhaiya Active (Moon H${bundle.transits.dhaiyaStatus.houseFromMoon})`
                            : `ढैय्या सक्रिय (चंद्र से ${bundle.transits.dhaiyaStatus.houseFromMoon}वाँ)`
                          : uiEn
                          ? 'No Kantaka / Ashtama Dhaiya'
                          : 'ढैय्या सक्रिय नहीं'}
                      </div>
                      <p className="text-[var(--ak-muted)] leading-relaxed">
                        {bundle.transits.dhaiyaStatus.explanationHi}
                      </p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse tabular-nums">
                      <thead>
                        <tr className="border-b border-[var(--ak-border)] text-[var(--ak-gold-champagne)]">
                          <th className="p-2.5">{uiEn ? 'Planet' : 'ग्रह'}</th>
                          <th className="p-2.5">{uiEn ? 'Transit Sign' : 'गोचर राशि'}</th>
                          <th className="p-2.5">{uiEn ? 'Lagna / Moon H' : 'लग्न / चंद्र भाव'}</th>
                          <th className="p-2.5">{uiEn ? 'SAV / Effect' : 'बिंदु / फल'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bundle.transits.transits.map((tr) => (
                          <tr key={tr.id} className="border-b border-[var(--ak-border)]/50">
                            <td className="p-2.5 font-bold text-[var(--ak-text)]">
                              {uiEn ? tr.nameEn : tr.nameHi}
                            </td>
                            <td className="p-2.5">
                              {tr.transitRashiNameHi} ({tr.degreeFormatted})
                            </td>
                            <td className="p-2.5">
                              L{tr.houseFromLagna} / M{tr.houseFromMoon}
                            </td>
                            <td className="p-2.5">
                              {tr.ashtakvargaBindusInTransitSign} · {tr.effectLabelHi}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="text-xs text-amber-200">
                  {uiEn
                    ? 'Unavailable: Live Swiss Ephemeris transit data requires an active backend connection. Click "Sync Live Data" above when connected.'
                    : 'अनुपलब्ध: लाइव Swiss Ephemeris गोचर डेटा के लिए बैकएंड संपर्क आवश्यक है। ऊपर "डेटा रीफ़्रेश" बटन दबाएँ।'}
                </div>
              )}
            </div>
          )}

          {timelineSubTab === 'varshaphal' && (
            <div className="obsidian-card rounded-2xl p-5 space-y-4">
              {bundle.varshaphal ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="obsidian-surface-sub rounded-xl p-3">
                      <div className="text-[var(--ak-muted)]">Solar Return</div>
                      <div className="mt-1 font-bold text-[var(--ak-gold-champagne)] tabular-nums">
                        {bundle.varshaphal.solarReturnLocalFormatted}
                      </div>
                    </div>
                    <div className="obsidian-surface-sub rounded-xl p-3">
                      <div className="text-[var(--ak-muted)]">Varsha Lagna</div>
                      <div className="mt-1 font-bold text-[var(--ak-text)]">
                        {bundle.varshaphal.varshaLagnaRashiNameHi}
                      </div>
                    </div>
                    <div className="obsidian-surface-sub rounded-xl p-3">
                      <div className="text-[var(--ak-muted)]">Muntha</div>
                      <div className="mt-1 font-bold text-[var(--ak-text)]">
                        {RASHIS[bundle.varshaphal.munthaRashiIndex].nameHi} (H
                        {bundle.varshaphal.munthaHouseInVarsha})
                      </div>
                    </div>
                    <div className="obsidian-surface-sub rounded-xl p-3">
                      <div className="text-[var(--ak-muted)]">Varshesh</div>
                      <div className="mt-1 font-bold text-[var(--ak-gold-champagne)]">
                        {bundle.varshaphal.varsheshLordNameHi}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--ak-text)]/90 leading-relaxed">
                    {uiEn ? bundle.varshaphal.yearSummaryEn : bundle.varshaphal.yearSummaryHi}
                  </p>
                </>
              ) : (
                <div className="text-xs text-amber-200">
                  {uiEn
                    ? 'Unavailable: Annual Tajika Varshaphal requires live Swiss Ephemeris solar-return calculation via /api/full-report-bundle.'
                    : 'अनुपलब्ध: वार्षिक ताजिक वर्षफल गणना के लिए सर्वर संपर्क आवश्यक है।'}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-VIEW 5: DOWNLOAD COMPLETE PDF (100–150 PAGE EXPORT CENTER)      */}
      {/* =================================================================== */}
      {subView === 'download' && (
        <div className="space-y-6 no-print">
          <div className="obsidian-card rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
                <FileText className="w-4 h-4" />
                <span>
                  {uiEn
                    ? `${report.totalPages}-PAGE VERIFIED A4 PDF BOOK`
                    : `${report.totalPages}-पृष्ठीय सत्यापित संपूर्ण वैदिक जन्मपत्रिका PDF`}
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-display font-bold text-[var(--ak-gold-champagne)]">
                {activeBundleKundli.birthDetails.name} —{' '}
                {reportLang === 'en' ? 'English Edition' : 'हिन्दी संस्करण'}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--ak-muted)] leading-relaxed">
                {uiEn
                  ? `Exports all ${report.totalPages} A4 pages with Cover, 26-Module Table of Contents, Swiss Ephemeris Audit, Birth Panchang, D1 & all 16 Shodashvarga Charts (${chartStyle.toUpperCase()} Indian style), Shadbala, 337-pt Ashtakvarga, Vimshottari MD/AD/PD, Yogini Dasha, Gochar, Varshaphal, Jaimini, Muhurta & Remedies.`
                  : `इस PDF में आवरण पृष्ठ, 26-खंड अनुक्रमणिका, Swiss Ephemeris गणना ऑडिट, जन्म पंचांग, लग्न व सभी 16 शोडषवर्ग चार्ट (${chartStyle === 'north' ? 'उत्तर भारतीय' : chartStyle === 'south' ? 'दक्षिण भारतीय' : 'पूर्वी भारतीय'}), षड्बल, 337 अष्टकवर्ग, विम्शोत्तरी, योगिनी, गोचर, वर्षफल, जैमिनी, मुहूर्त एवं उपाय सहित कुल ${report.totalPages} पृष्ठ शामिल हैं।`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleExportCompletePdf}
                disabled={isExportingPdf || isLoadingBundle}
                className="min-h-[48px] px-6 py-3 rounded-xl obsidian-btn-gold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {isExportingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>
                  {isExportingPdf
                    ? uiEn
                      ? `Building Page ${pdfProgress.done}/${pdfProgress.total}...`
                      : `पृष्ठ ${pdfProgress.done}/${pdfProgress.total} बन रहा है...`
                    : uiEn
                    ? `Download ${report.totalPages}-Page PDF`
                    : `${report.totalPages} पृष्ठों की PDF डाउनलोड करें`}
                </span>
              </button>

              {isExportingPdf && (
                <button
                  type="button"
                  onClick={() => {
                    abortPdfRef.current = true;
                  }}
                  className="min-h-[48px] px-4 py-3 rounded-xl border border-red-500/50 text-red-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>{uiEn ? 'Cancel' : 'रद्द करें'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSubView('generate')}
                className="min-h-[48px] px-4 py-3 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                <span>{uiEn ? 'Browse Reader' : 'रीडर में देखें'}</span>
              </button>

              {onOpenClassicPdf && (
                <button
                  type="button"
                  onClick={onOpenClassicPdf}
                  className="min-h-[48px] px-4 py-3 rounded-xl obsidian-btn-outline text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {uiEn ? 'Quick 4-Page PDF' : 'त्वरित 4-पृष्ठ PDF'}
                </button>
              )}
            </div>
          </div>

          {isExportingPdf && pdfProgress.total > 0 && (
            <div className="obsidian-card rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--ak-gold-champagne)] tabular-nums">
                <span>
                  {uiEn
                    ? 'Progressive A4 Capture (Single-Slot Memory Safe Mode)'
                    : 'क्रमिक A4 पृष्ठ निर्माण (मेमोरी सुरक्षित मोड)'}
                </span>
                <span>
                  {Math.round((pdfProgress.done / pdfProgress.total) * 100)}% ({pdfProgress.done}/
                  {pdfProgress.total})
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[var(--ak-bg-secondary)] overflow-hidden">
                <div
                  className="h-full bg-[var(--ak-gold)] transition-all duration-150"
                  style={{
                    width: `${Math.round((pdfProgress.done / pdfProgress.total) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          {pdfStatusMsg && (
            <div className="obsidian-surface-sub rounded-xl px-4 py-3 text-xs sm:text-sm text-[var(--ak-gold-champagne)]">
              {pdfStatusMsg}
            </div>
          )}

          {/* 26-Module Verification Checklist */}
          <div className="obsidian-card rounded-2xl p-5 space-y-3">
            <h4 className="text-sm font-bold text-[var(--ak-gold-champagne)]">
              {uiEn
                ? 'Included 26 Mandatory Vedic Report Modules'
                : 'रिपोर्ट में सम्मिलित सभी 26 वैदिक खंड'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {report.toc.map((m) => (
                <button
                  key={m.moduleNumber}
                  type="button"
                  onClick={() => {
                    jumpToPage(m.startPage);
                    setSubView('generate');
                  }}
                  className="text-left obsidian-surface-sub rounded-xl px-3 py-2.5 hover:border-[var(--ak-gold)] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="font-semibold text-[var(--ak-text)] truncate">
                    <span className="text-[var(--ak-gold)] tabular-nums mr-1.5">
                      {m.moduleNumber}.
                    </span>
                    {m.title}
                  </span>
                  <span className="text-[11px] text-[var(--ak-muted)] tabular-nums shrink-0">
                    {m.pageCount}p ({m.startPage}–{m.startPage + m.pageCount - 1})
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Offscreen Single-Slot Capture Container for 100–150 Page PDF Export */}
      {pdfSlotIndex !== null && report.pages[pdfSlotIndex] && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-12000px',
            top: 0,
            width: '794px',
            pointerEvents: 'none',
            opacity: 1,
          }}
        >
          <ReportA4Page
            pageRef={pdfSlotRef}
            page={report.pages[pdfSlotIndex]}
            totalPages={report.totalPages}
            kundli={activeBundleKundli}
            chartStyle={chartStyle}
            language={reportLang}
            siteTitle={siteConfig.siteTitle}
          />
        </div>
      )}
    </section>
  );
};
