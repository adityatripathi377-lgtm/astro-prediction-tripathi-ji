import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  FileText,
  Mic,
  Printer,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { KundliChartSVG, type ChartStyle } from './KundliChartSVG';
import { PlanetsAndHousesSection } from './PlanetsAndHousesSection';
import { AshtakvargaSection } from './AshtakvargaSection';
import { DashaSection } from './DashaSection';
import { YogasDoshasSection } from './YogasDoshasSection';
import { LifeAreasSection } from './LifeAreasSection';
import { AiPredictionSection } from './AiPredictionSection';
import { RemediesSection, type RemedyCategoryTab } from './RemediesSection';
import { DivisionalChartsSection } from './DivisionalChartsSection';
import { SpecialChartsSection } from './SpecialChartsSection';
import { TransitsAndVarshaphalSection } from './TransitsAndVarshaphalSection';
import { PanchangSection } from './PanchangSection';
import { PanchangCalendarSection } from './PanchangCalendarSection';
import { LifePredictionBookSection } from './LifePredictionBookSection';
import { CalculationTransparencySection } from './CalculationTransparencySection';
import { FullReportDashboard } from './FullReportDashboard';
import { PramanaAiSection } from './PramanaAiSection';
import { PdfExportReport } from './PdfExportReport';
import { ShareAppButton } from './ShareAppButton';
import { GrahaDeepModal } from './GrahaDeepModal';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';
import { exportKundliToPdf } from '../lib/pdfExport';
import type { DashboardSection } from './Header';
import type { AppSettings, DivisionId, GrahaId, KundliResult } from '../types/kundli';

interface KundliDashboardProps {
  kundli: KundliResult;
  activeSection: DashboardSection;
  initialBookChapter?: number;
  initialRemedyTab?: RemedyCategoryTab;
  settings: AppSettings;
  isSaved: boolean;
  onSelectSection: (sec: DashboardSection) => void;
  onSaveProfile: () => void;
  onDeleteCurrentProfile: () => void;
  onEditDetails: () => void;
  onOpenAstroVaani: () => void;
  onAskInAstroVaani?: (question: string) => void;
  onPdfExported?: () => void;
}

const SECTION_TABS: { id: DashboardSection; hi: string; en: string }[] = [
  { id: 'overview', hi: 'मुख्य सारांश', en: 'Overview' },
  { id: 'charts', hi: 'लग्न / नवांश / चलित', en: 'Lagna · D9 · Chalit' },
  { id: 'divisional', hi: '16 शोडषवर्ग चार्ट', en: 'Divisional (D1–D81)' },
  { id: 'sudarshan', hi: 'सुदर्शन व षड्बल', en: 'Sudarshan & Shadbala' },
  { id: 'planets', hi: 'ग्रह व 12 भाव', en: 'Planets & Houses' },
  { id: 'ashtakvarga', hi: 'अष्टकवर्ग (337)', en: 'Ashtakvarga' },
  { id: 'dasha', hi: 'दशा प्रणाली', en: 'Dasha System' },
  { id: 'yogas', hi: 'राजयोग व दोष', en: 'Yogas & Doshas' },
  { id: 'transits', hi: 'गोचर व वर्षफल', en: 'Transits & Yearly' },
  { id: 'panchang', hi: 'पंचांग व राहुकाल', en: 'Panchang' },
  { id: 'panchang_calendar', hi: 'पंचांग कैलेंडर', en: 'Panchang Calendar' },
  { id: 'lifebook', hi: '19-अध्याय फलादेश', en: 'Life Book (19 Ch)' },
  { id: 'remedies', hi: 'उपाय, रत्न व मंत्र', en: 'Remedies & Upay' },
  { id: 'ai', hi: 'AI भविष्यफल', en: 'AI Predictions' },
  { id: 'pramana_ai', hi: 'प्रमाण AI (सत्यता जाँच)', en: 'Pramana AI Audit' },
  { id: 'transparency', hi: 'गणना ऑडिट व समय जाँच', en: 'Audit & Time Shift' },
  { id: 'full_report', hi: '100–150 पृष्ठ रिपोर्ट', en: '100–150 Pg Report' },
  { id: 'pdf', hi: 'त्वरित 4-पृष्ठ PDF', en: 'Quick 4-Pg PDF' },
];

export const KundliDashboard: React.FC<KundliDashboardProps> = ({
  kundli,
  activeSection,
  initialBookChapter = 1,
  initialRemedyTab = 'all',
  settings,
  isSaved,
  onSelectSection,
  onSaveProfile,
  onDeleteCurrentProfile,
  onEditDetails,
  onOpenAstroVaani,
  onAskInAstroVaani,
  onPdfExported,
}) => {
  const isEn = settings.language.startsWith('en');
  const [chartStyle, setChartStyle] = useState<ChartStyle>(settings.chartStyle || 'north');
  const [paperTheme, setPaperTheme] = useState<'parchment' | 'cosmic'>(
    settings.chartPaperTheme || 'parchment'
  );
  const [selectedHouse, setSelectedHouse] = useState<number>(1);
  const [aiLifeTab, setAiLifeTab] = useState<'ai' | 'life'>('ai');
  const [mobilePredTab, setMobilePredTab] = useState<'lifebook' | 'ai' | 'full_report'>('lifebook');
  const [expandedMobileCards, setExpandedMobileCards] = useState<Record<string, boolean>>({
    birth: true,
    d1: true,
    d9: true,
  });
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfMessage, setPdfMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deepPlanetModal, setDeepPlanetModal] = useState<{
    planetId: GrahaId;
    vargaId?: DivisionId;
  } | null>(null);

  const toggleMobileCard = (key: string) => {
    setExpandedMobileCards((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const pdfPageRefs = useRef<(HTMLDivElement | null)[]>([]);

  const { birthDetails: bd, ascendant, moonSignInfo } = kundli;
  const selectedHouseData =
    kundli.houses.find((h) => h.houseNumber === selectedHouse) || kundli.houses[0];

  const sunPlanet = kundli.planets.find((p) => p.id === 'Surya');
  const svgTheme = paperTheme === 'parchment' ? 'print' : 'cosmic';
  const chartBoxClass =
    paperTheme === 'parchment'
      ? 'parchment-surface rounded-2xl p-5 sm:p-6'
      : 'obsidian-card rounded-2xl p-5 sm:p-6';

  const handleDownloadPdf = async () => {
    setIsExportingPdf(true);
    setPdfMessage(null);
    try {
      const elements = pdfPageRefs.current.filter(
        (el): el is HTMLDivElement => el !== null
      );
      await exportKundliToPdf(elements, bd.name);
      setPdfMessage(
        isEn
          ? 'Complete Kundli PDF downloaded successfully.'
          : 'संपूर्ण कुंडली PDF सफलतापूर्वक डाउनलोड हो गई।'
      );
      onPdfExported?.();
    } catch {
      setPdfMessage(
        isEn
          ? 'Could not generate PDF. Please use Print option.'
          : 'PDF तैयार करने में समस्या आई। कृपया प्रिंट विकल्प का उपयोग करें।'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const renderChartControls = () => (
    <div className="flex flex-wrap items-center gap-2 no-print">
      <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub">
        {(
          [
            { id: 'north', hi: 'उत्तर भारतीय', en: 'North' },
            { id: 'south', hi: 'दक्षिण भारतीय', en: 'South' },
            { id: 'east', hi: 'पूर्वी भारतीय', en: 'East' },
          ] as const
        ).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setChartStyle(s.id)}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              chartStyle === s.id
                ? 'obsidian-btn-gold'
                : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
            }`}
          >
            {isEn ? s.en : s.hi}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() =>
          setPaperTheme((prev) => (prev === 'parchment' ? 'cosmic' : 'parchment'))
        }
        className="min-h-[40px] px-3.5 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold cursor-pointer whitespace-nowrap"
      >
        {paperTheme === 'parchment'
          ? isEn
            ? 'Switch: Cosmic Gold'
            : 'थीम: कॉस्मिक गोल्ड'
          : isEn
          ? 'Switch: Parchment Paper'
          : 'थीम: पारंपरिक पत्र'}
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 pb-28 lg:pb-12 space-y-5 sm:space-y-6">
      {/* Top Jatak Summary Banner + Actions */}
      <section className="obsidian-card rounded-2xl p-4 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5 pb-4 sm:pb-5 border-b border-[var(--ak-border)]">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs font-medium text-[var(--ak-gold)] truncate">
              {kundli.engineName} · {kundli.ayanamsaName} ({kundli.ayanamsaFormatted})
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[var(--ak-gold-champagne)]">
              {bd.name}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[var(--ak-muted)] tabular-nums">
              <span>जन्म: {bd.date}</span>
              <span aria-hidden="true">·</span>
              <span>
                समय: {bd.time} ({bd.city.timezone})
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {bd.city.nameHi} ({bd.city.latitude.toFixed(4)}°,{' '}
                {bd.city.longitude.toFixed(4)}°)
              </span>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf}
              className="min-h-[42px] px-4 py-2 rounded-xl obsidian-btn-gold disabled:opacity-60 text-xs sm:text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>
                {isExportingPdf
                  ? isEn
                    ? 'Building PDF...'
                    : 'PDF बन रही है...'
                  : isEn
                  ? 'Download PDF'
                  : 'PDF डाउनलोड करें'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenAstroVaani}
              className="min-h-[42px] px-3.5 py-2 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mic className="w-4 h-4 text-[var(--ak-gold)]" />
              <span>Astro Vaani</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSection('pramana_ai')}
              className="min-h-[42px] px-3.5 py-2 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[var(--ak-gold)]" />
              <span>{isEn ? 'Verify Evidence' : 'प्रमाण AI'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] px-3.5 py-2 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4 text-[var(--ak-muted)]" />
              <span>{isEn ? 'Print' : 'प्रिंट'}</span>
            </button>

            <ShareAppButton variant="toolbar" language={settings.language} />

            <button
              type="button"
              onClick={onSaveProfile}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                isSaved
                  ? 'obsidian-surface-sub text-[var(--ak-gold-champagne)] border-[var(--ak-gold)]'
                  : 'obsidian-btn-outline'
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="w-4 h-4 text-[var(--ak-gold)]" />
                  <span>{isEn ? 'Saved' : 'सुरक्षित है'}</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4" />
                  <span>{isEn ? 'Save' : 'सुरक्षित करें'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onEditDetails}
              className="min-h-[42px] px-3.5 py-2 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-4 h-4 text-[var(--ak-muted)]" />
              <span>{isEn ? 'Edit' : 'बदलें'}</span>
            </button>

            {isSaved && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-[var(--ak-muted)] hover:text-red-400 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isEn ? 'Delete' : 'डिलीट'}</span>
              </button>
            )}

            {isSaved && confirmDelete && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCurrentProfile();
                    setConfirmDelete(false);
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer whitespace-nowrap"
                >
                  {isEn ? 'Confirm Delete' : 'हटाने की पुष्टि करें'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-xl obsidian-btn-outline text-xs cursor-pointer whitespace-nowrap"
                >
                  {isEn ? 'Cancel' : 'रद्द'}
                </button>
              </div>
            )}
          </div>
        </div>

        {pdfMessage && (
          <div className="mt-4 px-4 py-2.5 rounded-xl obsidian-surface-sub text-xs sm:text-sm text-[var(--ak-gold-champagne)]">
            {pdfMessage}
          </div>
        )}

        {/* 4 Core Jyotish Anchors */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div>
            <div className="text-xs text-[var(--ak-muted)]">
              {isEn ? 'Ascendant (Lagna)' : 'लग्न व लग्नेश'}
            </div>
            <div className="mt-1 text-lg sm:text-xl font-bold text-[var(--ak-gold-champagne)]">
              {ascendant.rashiNameHi}
            </div>
            <div className="text-xs text-[var(--ak-muted)] tabular-nums">
              {ascendant.degreeFormatted} · स्वामी {ascendant.rashiLordHi}
            </div>
          </div>

          <div>
            <div className="text-xs text-[var(--ak-muted)]">
              {isEn ? 'Moon Sign (Rashi)' : 'चंद्र राशि'}
            </div>
            <div className="mt-1 text-lg sm:text-xl font-bold text-[var(--ak-text)]">
              {moonSignInfo.rashiNameHi}
            </div>
            <div className="text-xs text-[var(--ak-muted)]">
              राशि स्वामी: {moonSignInfo.rashiLordHi}
            </div>
          </div>

          <div>
            <div className="text-xs text-[var(--ak-muted)]">
              {isEn ? 'Birth Nakshatra & Pada' : 'जन्म नक्षत्र एवं चरण'}
            </div>
            <div className="mt-1 text-lg sm:text-xl font-bold text-[var(--ak-text)]">
              {moonSignInfo.nakshatraNameHi}
            </div>
            <div className="text-xs text-[var(--ak-muted)] tabular-nums">
              चरण {moonSignInfo.pada} · नामाक्षर "{kundli.avakahada.nameLetter}"
            </div>
          </div>

          <div>
            <div className="text-xs text-[var(--ak-muted)]">
              {isEn ? 'Active Mahadasha / Antardasha' : 'वर्तमान महादशा / अंतर्दशा'}
            </div>
            <div className="mt-1 text-lg sm:text-xl font-bold text-[var(--ak-gold-champagne)]">
              {kundli.currentMahadasha?.lordNameHi || '—'} –{' '}
              {kundli.currentAntardasha?.lordNameHi || '—'}
            </div>
            <div className="text-xs text-[var(--ak-muted)] tabular-nums">
              {kundli.currentAntardasha
                ? `${kundli.currentAntardasha.endDate} तक`
                : 'सक्रिय अवधि'}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Quick-Back Bar when inside a deep sub-section */}
      {activeSection !== 'overview' && (
        <div className="lg:hidden no-print">
          <button
            type="button"
            onClick={() => onSelectSection('overview')}
            className="min-h-[44px] px-4 py-2 rounded-xl obsidian-btn-outline text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[var(--ak-gold)]" />
            <span>{isEn ? 'All 12 Kundli Cards (Overview)' : 'सभी 12 कुंडली कार्ड देखें'}</span>
          </button>
        </div>
      )}

      {/* Horizontal Scrollable Dashboard Section Navigation */}
      <nav
        aria-label={isEn ? 'Kundli Modules' : 'कुंडली अनुभाग'}
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 no-print"
      >
        {SECTION_TABS.map((tab) => {
          const isCurrent = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectSection(tab.id)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isCurrent ? 'obsidian-btn-gold' : 'obsidian-btn-outline'
              }`}
            >
              {isEn ? tab.en : tab.hi}
            </button>
          );
        })}
      </nav>

      {/* SECTION: OVERVIEW */}
      {activeSection === 'overview' && (
        <section className="space-y-6">
          {/* =============================================================== */}
          {/* MOBILE-FIRST 12-CARD EXPANDABLE KUNDLI DASHBOARD (< lg)         */}
          {/* =============================================================== */}
          <div className="lg:hidden space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--ak-border)]">
              <div>
                <h2 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? 'Complete Kundli Dashboard' : 'संपूर्ण कुंडली अनुभाग'}
                </h2>
                <p className="text-xs text-[var(--ak-muted)]">
                  {isEn ? 'Tap any card below to expand or collapse' : 'विस्तार से देखने के लिए किसी भी कार्ड पर टैप करें'}
                </p>
              </div>
              {renderChartControls()}
            </div>

            {(
              [
                {
                  key: 'birth',
                  titleHi: '1. जन्म विवरण एवं अवकहड़ा चक्र',
                  titleEn: '1. Birth Details & Avakahada',
                  subtitleHi: `${bd.date} · ${bd.time} · ${bd.city.nameHi}`,
                  subtitleEn: `${bd.date} · ${bd.time} · ${bd.city.nameEn}`,
                },
                {
                  key: 'd1',
                  titleHi: '2. लग्न कुंडली (D1)',
                  titleEn: '2. Lagna Chart (D1)',
                  subtitleHi: `उदय लग्न: ${ascendant.rashiNameHi} (${ascendant.degreeFormatted})`,
                  subtitleEn: `Ascendant: ${ascendant.rashiNameHi} (${ascendant.degreeFormatted})`,
                },
                {
                  key: 'd9',
                  titleHi: '3. नवांश कुंडली (D9)',
                  titleEn: '3. Navamsa Chart (D9)',
                  subtitleHi: `नवांश लग्न: ${ascendant.navamsaRashiNameHi}`,
                  subtitleEn: `Navamsa Lagna: ${ascendant.navamsaRashiNameHi}`,
                },
                {
                  key: 'vargas',
                  titleHi: '4. षोडशवर्ग एवं सभी D1–D60 चार्ट',
                  titleEn: '4. Shodashvarga & All D1–D60 Charts',
                  subtitleHi: '16 मुख्य वर्ग + D5 से D81 तक विभागीय चार्ट',
                  subtitleEn: 'All 16 Shodashvarga & D5–D81 divisional charts',
                },
                {
                  key: 'planets',
                  titleHi: '5. ग्रह स्थिति (नवग्रह स्पष्ट)',
                  titleEn: '5. Planetary Positions',
                  subtitleHi: 'अंश, नक्षत्र, चरण, वक्री-अस्त व नवांश स्थिति',
                  subtitleEn: 'Degrees, Nakshatra, Pada, Dignity & Aspects',
                },
                {
                  key: 'houses',
                  titleHi: '6. भाव विश्लेषण (12 भाव)',
                  titleEn: '6. House Analysis (12 Bhavas)',
                  subtitleHi: '12 भावों के स्वामी, राशि एवं स्थिति फल',
                  subtitleEn: 'All 12 Bhavas, lords & house meanings',
                },
                {
                  key: 'yogas',
                  titleHi: '7. योग एवं दोष',
                  titleEn: '7. Yogas & Doshas',
                  subtitleHi: 'मांगलिक, कालसर्प, पंच महापुरुष व राजयोग',
                  subtitleEn: 'Manglik, Kaal Sarp, Rajyogas & cancellations',
                },
                {
                  key: 'ashtakvarga',
                  titleHi: '8. अष्टकवर्ग (337 बिंदु)',
                  titleEn: '8. Ashtakvarga (337 Bindus)',
                  subtitleHi: `सर्वाष्टकवर्ग कुल ${kundli.ashtakvarga.grandTotal} बिंदु व भिन्नाष्टकवर्ग`,
                  subtitleEn: `Sarvashtakvarga ${kundli.ashtakvarga.grandTotal} bindus & BAV`,
                },
                {
                  key: 'dasha',
                  titleHi: '9. महादशा एवं अंतर्दशा',
                  titleEn: '9. Mahadasha & Antardasha',
                  subtitleHi: `${kundli.currentMahadasha?.lordNameHi || '—'} – ${kundli.currentAntardasha?.lordNameHi || '—'} · योगिनी व चर दशा`,
                  subtitleEn: `${kundli.currentMahadasha?.lordNameHi || '—'} – ${kundli.currentAntardasha?.lordNameHi || '—'} · Vimshottari & Yogini`,
                },
                {
                  key: 'transits',
                  titleHi: '10. गोचर एवं वर्षफल',
                  titleEn: '10. Gochar (Transits) & Varshaphal',
                  subtitleHi: 'शनि साढ़ेसाती, ढैय्या व ताजिक वार्षिक फल',
                  subtitleEn: 'Live Gochar, Sade Sati & Solar Return',
                },
                {
                  key: 'remedies',
                  titleHi: '11. वैदिक उपाय, रत्न व मंत्र',
                  titleEn: '11. Vedic Remedies & Upay',
                  subtitleHi: 'लग्न रत्न, मंत्र, दान व 108 जप माला',
                  subtitleEn: 'Gemstones, mantras & 108-bead Japa counter',
                },
                {
                  key: 'predictions',
                  titleHi: '12. विस्तृत भविष्यफल एवं महाग्रंथ रिपोर्ट',
                  titleEn: '12. Detailed Predictions & 100–150 Pg Report',
                  subtitleHi: '19-अध्याय जीवन पुस्तक, AI भविष्यवाणी व PDF',
                  subtitleEn: '19-Ch Life Book, AI Forecast & Full Report',
                },
              ] as const
            ).map((card) => {
              const isOpen = Boolean(expandedMobileCards[card.key]);
              return (
                <div key={card.key} className="obsidian-card rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleMobileCard(card.key)}
                    className="w-full min-h-[58px] px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--ak-card-elevated)]/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--ak-gold-champagne)] truncate">
                        {isEn ? card.titleEn : card.titleHi}
                      </div>
                      <div className="text-[11px] text-[var(--ak-muted)] truncate mt-0.5 tabular-nums">
                        {isEn ? card.subtitleEn : card.subtitleHi}
                      </div>
                    </div>
                    <span className="w-9 h-9 rounded-xl obsidian-surface-sub flex items-center justify-center shrink-0">
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[var(--ak-gold)]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[var(--ak-muted)]" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-3.5 pb-4 pt-2 border-t border-[var(--ak-border)]/70 space-y-4">
                      {card.key === 'birth' && (
                        <div className="space-y-3 text-xs tabular-nums">
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="obsidian-surface-sub rounded-xl p-3">
                              <div className="text-[var(--ak-muted)]">{isEn ? 'Date & Time' : 'जन्म तिथि व समय'}</div>
                              <div className="mt-1 font-bold text-[var(--ak-text)]">
                                {bd.date} · {bd.time}
                              </div>
                            </div>
                            <div className="obsidian-surface-sub rounded-xl p-3">
                              <div className="text-[var(--ak-muted)]">{isEn ? 'Birth Place' : 'जन्म स्थान'}</div>
                              <div className="mt-1 font-bold text-[var(--ak-text)] truncate">
                                {bd.city.nameHi}
                              </div>
                              <div className="text-[11px] text-[var(--ak-muted)]">
                                {bd.city.latitude.toFixed(3)}°, {bd.city.longitude.toFixed(3)}°
                              </div>
                            </div>
                            <div className="obsidian-surface-sub rounded-xl p-3">
                              <div className="text-[var(--ak-muted)]">{isEn ? 'Timezone & Ayanamsa' : 'टाइमज़ोन व अयनांश'}</div>
                              <div className="mt-1 font-bold text-[var(--ak-gold-champagne)] truncate">
                                {bd.city.timezone}
                              </div>
                              <div className="text-[11px] text-[var(--ak-muted)] truncate">
                                {kundli.ayanamsaName} ({kundli.ayanamsaFormatted})
                              </div>
                            </div>
                            <div className="obsidian-surface-sub rounded-xl p-3">
                              <div className="text-[var(--ak-muted)]">{isEn ? 'Avakahada' : 'अवकहड़ा व गण'}</div>
                              <div className="mt-1 font-bold text-[var(--ak-text)]">
                                {kundli.avakahada.gan} · {kundli.avakahada.nadi}
                              </div>
                              <div className="text-[11px] text-[var(--ak-muted)]">
                                वर्ण: {kundli.avakahada.varna} · अक्षर: "{kundli.avakahada.nameLetter}"
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {card.key === 'd1' && (
                        <div className="space-y-3">
                          <div className={paperTheme === 'parchment' ? 'parchment-surface rounded-xl p-3' : 'obsidian-surface-sub rounded-xl p-3'}>
                            <KundliChartSVG
                              styleType={chartStyle}
                              division="D1"
                              lagnaRashiIndex={ascendant.rashiIndex}
                              planets={kundli.planets}
                              selectedHouse={selectedHouse}
                              onSelectHouse={setSelectedHouse}
                              onSelectPlanet={(pid) => setDeepPlanetModal({ planetId: pid })}
                              language={settings.language}
                              theme={svgTheme}
                            />
                          </div>
                          {selectedHouseData && (
                            <div className="obsidian-surface-sub rounded-xl p-3 text-xs space-y-1">
                              <div className="font-bold text-[var(--ak-gold-champagne)]">
                                {isEn ? selectedHouseData.bhavaNameEn : selectedHouseData.bhavaNameHi} ·{' '}
                                {selectedHouseData.signNameHi} ({isEn ? 'Lord' : 'स्वामी'} {selectedHouseData.lordNameHi})
                              </div>
                              <p className="text-[var(--ak-muted)] leading-relaxed">
                                {isEn && selectedHouseData.summaryEn ? selectedHouseData.summaryEn : selectedHouseData.summaryHi}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {card.key === 'd9' && (
                        <div className="space-y-3">
                          <div className={paperTheme === 'parchment' ? 'parchment-surface rounded-xl p-3' : 'obsidian-surface-sub rounded-xl p-3'}>
                            <KundliChartSVG
                              styleType={chartStyle}
                              division="D9"
                              lagnaRashiIndex={ascendant.navamsaRashiIndex}
                              planets={kundli.planets}
                              selectedHouse={selectedHouse}
                              onSelectHouse={setSelectedHouse}
                              onSelectPlanet={(pid) => setDeepPlanetModal({ planetId: pid, vargaId: 'D9' })}
                              language={settings.language}
                              theme={svgTheme}
                            />
                          </div>
                          <div className="text-xs text-[var(--ak-muted)]">
                            {isEn
                              ? `Navamsa Lagna: ${ascendant.navamsaRashiNameHi}. Tap any planet symbol inside D9 for deep Varga analysis.`
                              : `नवांश लग्न: ${ascendant.navamsaRashiNameHi}। किसी भी ग्रह नाम पर क्लिक कर उसका विस्तृत नवांश विश्लेषण देखें।`}
                          </div>
                        </div>
                      )}

                      {card.key === 'vargas' && (
                        <DivisionalChartsSection
                          kundli={kundli}
                          defaultChartStyle={chartStyle}
                          defaultPaperTheme={paperTheme}
                          language={settings.language}
                          onSelectPlanet={(pid, vid) => setDeepPlanetModal({ planetId: pid, vargaId: vid })}
                        />
                      )}

                      {card.key === 'planets' && (
                        <PlanetsAndHousesSection
                          kundli={kundli}
                          highlightedHouse={selectedHouse}
                          language={settings.language}
                          initialViewTab="planets"
                          onSelectPlanetModal={(pid) => setDeepPlanetModal({ planetId: pid })}
                        />
                      )}

                      {card.key === 'houses' && (
                        <PlanetsAndHousesSection
                          kundli={kundli}
                          highlightedHouse={selectedHouse}
                          language={settings.language}
                          initialViewTab="houses"
                          onSelectPlanetModal={(pid) => setDeepPlanetModal({ planetId: pid })}
                        />
                      )}

                      {card.key === 'yogas' && (
                        <YogasDoshasSection
                          kundli={kundli}
                          language={settings.language}
                          onOpenRemedies={() => onSelectSection('remedies')}
                          onSelectPlanet={(pid) => setDeepPlanetModal({ planetId: pid })}
                        />
                      )}

                      {card.key === 'ashtakvarga' && (
                        <AshtakvargaSection kundli={kundli} language={settings.language} />
                      )}

                      {card.key === 'dasha' && (
                        <DashaSection kundli={kundli} language={settings.language} />
                      )}

                      {card.key === 'transits' && (
                        <TransitsAndVarshaphalSection kundli={kundli} language={settings.language} />
                      )}

                      {card.key === 'remedies' && (
                        <RemediesSection kundli={kundli} language={settings.language} />
                      )}

                      {card.key === 'predictions' && (
                        <div className="space-y-4">
                          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl obsidian-surface-sub text-[11px]">
                            <button
                              type="button"
                              onClick={() => setMobilePredTab('lifebook')}
                              className={`min-h-[38px] px-2 rounded-lg font-semibold cursor-pointer ${
                                mobilePredTab === 'lifebook' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
                              }`}
                            >
                              {isEn ? '19-Ch Book' : '19-अध्याय फल'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setMobilePredTab('ai')}
                              className={`min-h-[38px] px-2 rounded-lg font-semibold cursor-pointer ${
                                mobilePredTab === 'ai' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
                              }`}
                            >
                              {isEn ? 'AI Forecast' : 'AI भविष्यफल'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setMobilePredTab('full_report')}
                              className={`min-h-[38px] px-2 rounded-lg font-semibold cursor-pointer ${
                                mobilePredTab === 'full_report' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
                              }`}
                            >
                              {isEn ? '100-Pg Report' : '100-पृष्ठ PDF'}
                            </button>
                          </div>

                          {mobilePredTab === 'lifebook' && (
                            <LifePredictionBookSection
                              key={`mob-book-${bd.name}-${bd.date}-${initialBookChapter}`}
                              kundli={kundli}
                              language={settings.language}
                              initialChapterNumber={initialBookChapter}
                            />
                          )}
                          {mobilePredTab === 'ai' && (
                            <AiPredictionSection
                              kundli={kundli}
                              language={settings.language}
                              onOpenAstroVaani={onOpenAstroVaani}
                              onAskInAstroVaani={onAskInAstroVaani}
                            />
                          )}
                          {mobilePredTab === 'full_report' && (
                            <FullReportDashboard
                              kundli={kundli}
                              settings={settings}
                              onOpenClassicPdf={() => onSelectSection('pdf')}
                              onReportExported={onPdfExported}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* =============================================================== */}
          {/* DESKTOP OVERVIEW (lg+)                                          */}
          {/* =============================================================== */}
          <div className="hidden lg:block space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[var(--ak-border)]">
            <div>
              <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
                {isEn
                  ? 'Kundli Overview — Lagna (D1) & Navamsa (D9)'
                  : 'संपूर्ण कुंडली सारांश — लग्न (D1) एवं नवांश (D9)'}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--ak-muted)] mt-1">
                {isEn
                  ? 'Click any house for Bhava details, or click any planet symbol inside the chart for its deep 8-tab Graha analysis.'
                  : 'चार्ट के किसी भी भाव पर क्लिक कर भाव फल जानें, या किसी भी ग्रह नाम पर क्लिक कर 8-टैब गहन विश्लेषण खोलें।'}
              </p>
            </div>
            {renderChartControls()}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className={chartBoxClass}>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3
                    className={`text-lg font-bold ${
                      paperTheme === 'parchment'
                        ? 'text-[#1F1810]'
                        : 'text-[var(--ak-gold-champagne)]'
                    }`}
                  >
                    {isEn ? 'Lagna Chart (D1)' : 'लग्न कुंडली (D1)'}
                  </h3>
                  <p
                    className={`text-xs ${
                      paperTheme === 'parchment' ? 'text-[#6E5423]' : 'text-[var(--ak-muted)]'
                    }`}
                  >
                    {isEn ? 'Ascendant:' : 'उदय लग्न:'} {ascendant.rashiNameHi} ({ascendant.degreeFormatted})
                  </p>
                </div>
              </div>
              <KundliChartSVG
                styleType={chartStyle}
                division="D1"
                lagnaRashiIndex={ascendant.rashiIndex}
                planets={kundli.planets}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
                onSelectPlanet={(pid) => setDeepPlanetModal({ planetId: pid })}
                language={settings.language}
                theme={svgTheme}
              />
            </div>

            <div className={chartBoxClass}>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3
                    className={`text-lg font-bold ${
                      paperTheme === 'parchment'
                        ? 'text-[#1F1810]'
                        : 'text-[var(--ak-gold-champagne)]'
                    }`}
                  >
                    {isEn ? 'Navamsa Chart (D9)' : 'नवांश कुंडली (D9)'}
                  </h3>
                  <p
                    className={`text-xs ${
                      paperTheme === 'parchment' ? 'text-[#6E5423]' : 'text-[var(--ak-muted)]'
                    }`}
                  >
                    {isEn
                      ? `Marriage & Internal Strength · D9 Lagna: ${ascendant.navamsaRashiNameHi}`
                      : `विवाह व आंतरिक ग्रह बल · नवांश लग्न: ${ascendant.navamsaRashiNameHi}`}
                  </p>
                </div>
              </div>
              <KundliChartSVG
                styleType={chartStyle}
                division="D9"
                lagnaRashiIndex={ascendant.navamsaRashiIndex}
                planets={kundli.planets}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
                onSelectPlanet={(pid) => setDeepPlanetModal({ planetId: pid, vargaId: 'D9' })}
                language={settings.language}
                theme={svgTheme}
              />
            </div>
          </div>

          {selectedHouseData && (
            <div className="obsidian-card rounded-2xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? 'Selected House:' : 'चयनित भाव:'}{' '}
                  {isEn ? selectedHouseData.bhavaNameEn : selectedHouseData.bhavaNameHi}
                </h3>
                <div className="text-xs sm:text-sm font-medium text-[var(--ak-gold)] tabular-nums">
                  {isEn ? 'Sign:' : 'राशि:'} {selectedHouseData.signNameHi} · {isEn ? 'Lord' : 'स्वामी'}{' '}
                  {selectedHouseData.lordNameHi} ({selectedHouseData.lordPlacedHouse}
                  {isEn ? 'H' : 'वाँ भाव'})
                </div>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--ak-text)]/90">
                {isEn && selectedHouseData.summaryEn ? selectedHouseData.summaryEn : selectedHouseData.summaryHi}
              </p>
            </div>
          )}

          {/* Quick Exploration Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 no-print">
            {[
              {
                sec: 'divisional' as DashboardSection,
                kicker: 'D1 से D81 तक',
                title: 'सभी 16 शोडषवर्ग चार्ट →',
              },
              {
                sec: 'sudarshan' as DashboardSection,
                kicker: 'लग्न · चंद्र · सूर्य त्रिवलय',
                title: 'सुदर्शन चक्र, षड्बल व जैमिनी →',
              },
              {
                sec: 'ashtakvarga' as DashboardSection,
                kicker: `कुल ${kundli.ashtakvarga.grandTotal} बिंदु`,
                title: 'भिन्नाष्टकवर्ग व सर्वाष्टकवर्ग →',
              },
              {
                sec: 'dasha' as DashboardSection,
                kicker: '5-स्तरीय विम्शोत्तरी + योगिनी',
                title: 'महादशा, अंतर्दशा व प्रत्यंतर →',
              },
              {
                sec: 'yogas' as DashboardSection,
                kicker: 'मांगलिक व कालसर्प भंग सहित',
                title: 'राजयोग एवं दोष परीक्षण →',
              },
              {
                sec: 'transits' as DashboardSection,
                kicker: 'साढ़ेसाती व ताजिक मुंथा',
                title: 'लाइव गोचर एवं वर्षफल →',
              },
              {
                sec: 'lifebook' as DashboardSection,
                kicker: '19 अध्याय संपूर्ण विश्लेषण',
                title: 'संपूर्ण जीवन फलादेश पुस्तक →',
              },
              {
                sec: 'remedies' as DashboardSection,
                kicker: 'रत्न · दान · 108 जप माला',
                title: 'व्यक्तिगत वैदिक उपाय →',
              },
              {
                sec: 'full_report' as DashboardSection,
                kicker: '26 खंड · सभी 16 शोडषवर्ग',
                title: '100–150 पृष्ठ संपूर्ण रिपोर्ट →',
              },
            ].map((card) => (
              <button
                key={card.sec}
                type="button"
                onClick={() => onSelectSection(card.sec)}
                className="text-left p-4 rounded-2xl obsidian-card obsidian-card-hover cursor-pointer"
              >
                <div className="text-xs text-[var(--ak-gold)] font-medium">{card.kicker}</div>
                <div className="mt-1 text-sm font-bold text-[var(--ak-text)]">{card.title}</div>
              </button>
            ))}
          </div>
          </div>
        </section>
      )}

      {/* SECTION: CHARTS (D1 + D9 + CHALIT + CHANDRA) */}
      {activeSection === 'charts' && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--ak-border)]">
            <div>
              <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
                {isEn
                  ? 'Lagna (D1), Navamsa (D9), Bhava Chalit & Chandra Charts'
                  : 'लग्न कुंडली (D1), नवांश (D9), भाव चलित एवं चंद्र कुंडली'}
              </h2>
              <p className="text-sm text-[var(--ak-muted)] mt-1">
                {isEn
                  ? 'Switch North, South, or East chart styles and click any planet symbol to open its deep 8-tab analysis.'
                  : 'उत्तर, दक्षिण व पूर्वी भारतीय शैली बदलें और किसी भी ग्रह पर क्लिक कर उसका गहरा विश्लेषण खोलें।'}
              </p>
            </div>
            {renderChartControls()}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className={chartBoxClass}>
              <h3
                className={`text-lg font-bold mb-2 ${
                  paperTheme === 'parchment'
                    ? 'text-[#1F1810]'
                    : 'text-[var(--ak-gold-champagne)]'
                }`}
              >
                {isEn ? `1. Lagna Chart (D1) — ${ascendant.rashiNameHi}` : `1. लग्न कुंडली (D1) — ${ascendant.rashiNameHi}`}
              </h3>
              <KundliChartSVG
                styleType={chartStyle}
                division="D1"
                lagnaRashiIndex={ascendant.rashiIndex}
                planets={kundli.planets}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
                onSelectPlanet={(pid) => setDeepPlanetModal({ planetId: pid })}
                language={settings.language}
                theme={svgTheme}
              />
            </div>

            <div className={chartBoxClass}>
              <h3
                className={`text-lg font-bold mb-2 ${
                  paperTheme === 'parchment'
                    ? 'text-[#1F1810]'
                    : 'text-[var(--ak-gold-champagne)]'
                }`}
              >
                {isEn ? `2. Navamsa Chart (D9) — ${ascendant.navamsaRashiNameHi}` : `2. नवांश कुंडली (D9) — ${ascendant.navamsaRashiNameHi}`}
              </h3>
              <KundliChartSVG
                styleType={chartStyle}
                division="D9"
                lagnaRashiIndex={ascendant.navamsaRashiIndex}
                planets={kundli.planets}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
                onSelectPlanet={(pid) => setDeepPlanetModal({ planetId: pid, vargaId: 'D9' })}
                language={settings.language}
                theme={svgTheme}
              />
            </div>

            <div className={chartBoxClass}>
              <h3
                className={`text-lg font-bold mb-2 ${
                  paperTheme === 'parchment'
                    ? 'text-[#1F1810]'
                    : 'text-[var(--ak-gold-champagne)]'
                }`}
              >
                {isEn ? '3. Bhava Chalit Chart (Midpoint)' : '3. भाव चलित कुंडली (Bhava Chalit — Midpoint)'}
              </h3>
              <KundliChartSVG
                styleType={chartStyle}
                division="CHALIT"
                lagnaRashiIndex={ascendant.rashiIndex}
                planets={kundli.planets}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
                onSelectPlanet={(pid) => setDeepPlanetModal({ planetId: pid })}
                language={settings.language}
                theme={svgTheme}
              />
            </div>

            <div className={chartBoxClass}>
              <h3
                className={`text-lg font-bold mb-2 ${
                  paperTheme === 'parchment'
                    ? 'text-[#1F1810]'
                    : 'text-[var(--ak-gold-champagne)]'
                }`}
              >
                {isEn ? `4. Moon Chart (Chandra Lagna) — ${moonSignInfo.rashiNameHi}` : `4. चंद्र कुंडली (Chandra Lagna) — ${moonSignInfo.rashiNameHi}`}
              </h3>
              <KundliChartSVG
                styleType={chartStyle}
                division="D1"
                titleOverride={isEn ? `Moon (${moonSignInfo.rashiNameHi})` : `चंद्र (${moonSignInfo.rashiNameHi})`}
                lagnaRashiIndex={moonSignInfo.rashiIndex}
                planets={kundli.planets}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
                onSelectPlanet={(pid) => setDeepPlanetModal({ planetId: pid })}
                language={settings.language}
                theme={svgTheme}
              />
            </div>
          </div>

          {sunPlanet && (
            <div className="obsidian-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[var(--ak-gold)] font-semibold">
                  {isEn ? 'Sun Sign & Midheaven Reference' : 'सूर्य कुंडली एवं संधि संकेत'}
                </div>
                <div className="text-sm text-[var(--ak-text)] mt-0.5">
                  {isEn ? 'Sun Sign:' : 'सूर्य राशि:'} <strong>{sunPlanet.rashiNameHi}</strong> ·{' '}
                  {isEn ? 'Midheaven (MC):' : 'दशम मध्य (MC):'}{' '}
                  <strong>
                    {ascendant.midheavenRashiNameHi} ({ascendant.midheavenFormatted})
                  </strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectSection('divisional')}
                className="min-h-[40px] px-4 py-2 rounded-xl obsidian-btn-gold text-xs cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                {isEn ? 'Open All 16 Divisional Charts →' : 'सभी 16 वर्ग चार्ट खोलें →'}
              </button>
            </div>
          )}

          {selectedHouseData && (
            <div className="obsidian-card rounded-2xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? 'Selected House:' : 'चयनित भाव:'}{' '}
                  {isEn ? selectedHouseData.bhavaNameEn : selectedHouseData.bhavaNameHi}
                </h3>
                <div className="text-xs sm:text-sm font-medium text-[var(--ak-gold)] tabular-nums">
                  {isEn ? 'Sign:' : 'राशि:'} {selectedHouseData.signNameHi} · {isEn ? 'Lord' : 'स्वामी'}{' '}
                  {selectedHouseData.lordNameHi} ({selectedHouseData.lordPlacedHouse}
                  {isEn ? 'H' : 'वाँ भाव'})
                </div>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--ak-text)]/90">
                {isEn && selectedHouseData.summaryEn ? selectedHouseData.summaryEn : selectedHouseData.summaryHi}
              </p>
            </div>
          )}
        </section>
      )}

      {/* SECTION: DIVISIONAL CHARTS */}
      {activeSection === 'divisional' && (
        <DivisionalChartsSection
          kundli={kundli}
          defaultChartStyle={settings.chartStyle}
          defaultPaperTheme={settings.chartPaperTheme}
          language={settings.language}
          onSelectPlanet={(pid, vid) => setDeepPlanetModal({ planetId: pid, vargaId: vid })}
        />
      )}

      {/* SECTION: SUDARSHAN CHAKRA, SHADBALA, JAIMINI */}
      {activeSection === 'sudarshan' && (
        <SpecialChartsSection
          kundli={kundli}
          defaultChartStyle={settings.chartStyle}
          defaultPaperTheme={settings.chartPaperTheme}
          language={settings.language}
          onSelectPlanet={(pid) => setDeepPlanetModal({ planetId: pid })}
        />
      )}

      {/* SECTION: PLANETS & 12 HOUSES */}
      {activeSection === 'planets' && (
        <PlanetsAndHousesSection
          kundli={kundli}
          highlightedHouse={selectedHouse}
          language={settings.language}
          onSelectPlanetModal={(pid) => setDeepPlanetModal({ planetId: pid })}
        />
      )}

      {/* SECTION: ASHTAKVARGA */}
      {activeSection === 'ashtakvarga' && (
        <AshtakvargaSection kundli={kundli} language={settings.language} />
      )}

      {/* SECTION: DASHA SYSTEM */}
      {activeSection === 'dasha' && (
        <DashaSection kundli={kundli} language={settings.language} />
      )}

      {/* SECTION: YOGAS & DOSHAS */}
      {activeSection === 'yogas' && (
        <YogasDoshasSection
          kundli={kundli}
          language={settings.language}
          onOpenRemedies={() => onSelectSection('remedies')}
          onSelectPlanet={(pid) => setDeepPlanetModal({ planetId: pid })}
        />
      )}

      {/* SECTION: TRANSITS & VARSHAPHAL */}
      {activeSection === 'transits' && (
        <TransitsAndVarshaphalSection kundli={kundli} language={settings.language} />
      )}

      {/* SECTION: PANCHANG */}
      {activeSection === 'panchang' && (
        <PanchangSection kundli={kundli} language={settings.language} />
      )}

      {/* SECTION: PANCHANG CALENDAR */}
      {activeSection === 'panchang_calendar' && (
        <PanchangCalendarSection
          kundli={kundli}
          language={settings.language}
          defaultAyanamsa={settings.ayanamsa}
        />
      )}

      {/* SECTION: 19-CHAPTER LIFE PREDICTION BOOK */}
      {activeSection === 'lifebook' && (
        <LifePredictionBookSection
          key={`book-${bd.name}-${bd.date}-${initialBookChapter}`}
          kundli={kundli}
          language={settings.language}
          initialChapterNumber={initialBookChapter}
        />
      )}

      {/* SECTION: REMEDIES */}
      {activeSection === 'remedies' && (
        <RemediesSection
          kundli={kundli}
          language={settings.language}
          initialFilter={initialRemedyTab}
        />
      )}

      {/* SECTION: AI PREDICTIONS & 7 LIFE AREAS */}
      {activeSection === 'ai' && (
        <div className="space-y-6">
          <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub">
            <button
              type="button"
              onClick={() => setAiLifeTab('ai')}
              className={`min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                aiLifeTab === 'ai'
                  ? 'obsidian-btn-gold'
                  : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
              }`}
            >
              {isEn
                ? 'AI Vedic Forecast (Marriage · Career · Business)'
                : 'AI भविष्यवाणी (Marriage · Job · Business · House)'}
            </button>
            <button
              type="button"
              onClick={() => setAiLifeTab('life')}
              className={`min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                aiLifeTab === 'life'
                  ? 'obsidian-btn-gold'
                  : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
              }`}
            >
              {isEn ? '7 Classical Life Areas' : 'शास्त्रीय 7 जीवन क्षेत्र विश्लेषण'}
            </button>
          </div>

          {aiLifeTab === 'ai' ? (
            <AiPredictionSection
              kundli={kundli}
              language={settings.language}
              onOpenAstroVaani={onOpenAstroVaani}
              onAskInAstroVaani={onAskInAstroVaani}
            />
          ) : (
            <LifeAreasSection kundli={kundli} language={settings.language} />
          )}
        </div>
      )}

      {/* SECTION: PRAMANA AI EVIDENCE VERIFIER */}
      {activeSection === 'pramana_ai' && (
        <PramanaAiSection kundli={kundli} language={settings.language} />
      )}

      {/* SECTION: ASTRONOMICAL AUDIT & SENSITIVITY */}
      {activeSection === 'transparency' && (
        <CalculationTransparencySection
          kundli={kundli}
          lang={isEn ? 'en' : 'hi'}
        />
      )}

      {/* SECTION: 100–150 PAGE COMPLETE VEDIC REPORT DASHBOARD */}
      {activeSection === 'full_report' && (
        <FullReportDashboard
          kundli={kundli}
          settings={settings}
          onOpenClassicPdf={() => onSelectSection('pdf')}
          onReportExported={onPdfExported}
        />
      )}

      {/* SECTION: COMPLETE KUNDLI PDF CENTER */}
      {activeSection === 'pdf' && (
        <section className="space-y-6">
          <div className="obsidian-card rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
                <FileText className="w-4 h-4" />
                <span>OBSIDIAN ROYAL A4 PDF REPORT</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-[var(--ak-gold-champagne)]">
                {isEn
                  ? `Download Complete Kundli PDF — ${bd.name}`
                  : `संपूर्ण वैदिक जन्मपत्रिका PDF — ${bd.name}`}
              </h2>
              <p className="text-sm text-[var(--ak-muted)] leading-relaxed">
                {isEn
                  ? 'Includes Royal Obsidian cover, D1 North & South + D9 charts, 9 Planets & Shadbala, 16 Shodashvarga summary, Sudarshan Chakra, 337-pt Ashtakvarga, Vimshottari Mahadasha, Yogas/Doshas, Remedies & 7 Life Areas.'
                  : 'इस 4-पृष्ठीय लक्ज़री PDF में रॉयल कवर, D1 (उत्तर व दक्षिण) व D9 नवांश चार्ट, नवग्रह स्पष्ट, षड्बल, 16 शोडषवर्ग सारांश, सुदर्शन चक्र, 337-बिंदु अष्टकवर्ग, विम्शोत्तरी महादशा, योग-दोष, रत्न-मंत्र व 7 जीवन क्षेत्र फलादेश शामिल हैं।'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isExportingPdf}
                className="min-h-[48px] px-6 py-3 rounded-xl obsidian-btn-gold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>
                  {isExportingPdf
                    ? isEn
                      ? 'Generating A4 PDF...'
                      : 'PDF तैयार हो रही है...'
                    : isEn
                    ? 'Download Complete PDF'
                    : 'संपूर्ण कुंडली PDF डाउनलोड करें'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[48px] px-5 py-3 rounded-xl obsidian-btn-outline text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                <span>{isEn ? 'Print View' : 'सीधे प्रिंट करें'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectSection('full_report')}
                className="min-h-[48px] px-5 py-3 rounded-xl obsidian-btn-outline text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-4 h-4 text-[var(--ak-gold)]" />
                <span>{isEn ? 'Open 100–150 Page Report' : '100–150 पृष्ठ महाग्रंथ खोलें'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {[
              {
                page: 'Page 1',
                titleHi: 'रॉयल कवर, लग्न (D1) व नवांश (D9)',
                descHi: 'जन्म विवरण, अवकहड़ा चक्र व पारंपरिक पत्र चार्ट',
              },
              {
                page: 'Page 2',
                titleHi: 'नवग्रह, षड्बल, सुदर्शन व 16 वर्ग',
                descHi: 'संपूर्ण ग्रह अंश तालिका, षड्बल रूप एवं 16 शोडषवर्ग लग्न',
              },
              {
                page: 'Page 3',
                titleHi: 'सर्वाष्टकवर्ग (337), दशा व राजयोग',
                descHi: '12 भावों के अष्टकवर्ग बिंदु, 120-वर्षीय महादशा व दोष परीक्षण',
              },
              {
                page: 'Page 4',
                titleHi: 'जीवन फलादेश व रत्न-मंत्र उपाय',
                descHi: 'करियर, विवाह, धन, स्वास्थ्य, इष्ट देव व मुख्य रत्न मार्गदर्शन',
              },
            ].map((p) => (
              <div key={p.page} className="obsidian-card rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[var(--ak-gold)] font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{p.page}</span>
                </div>
                <div className="text-sm font-bold text-[var(--ak-text)]">{p.titleHi}</div>
                <div className="text-[var(--ak-muted)] leading-relaxed">{p.descHi}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Direct Astrologer WhatsApp Consultation Branding */}
      <AstrologerConsultStrip
        variant="obsidian"
        language={settings.language}
        activeKundli={kundli}
        contextTopic={`Kundli (${activeSection})`}
      />

      {deepPlanetModal && (
        <GrahaDeepModal
          isOpen={true}
          kundli={kundli}
          planetId={deepPlanetModal.planetId}
          vargaId={deepPlanetModal.vargaId}
          language={settings.language}
          onSelectPlanet={(pid) =>
            setDeepPlanetModal((prev) => ({ planetId: pid, vargaId: prev?.vargaId }))
          }
          onClose={() => setDeepPlanetModal(null)}
          onAskAi={(q) => {
            setDeepPlanetModal(null);
            if (onAskInAstroVaani) {
              onAskInAstroVaani(q);
            } else {
              onOpenAstroVaani();
            }
          }}
        />
      )}

      {/* Offscreen Multi-Page PDF Capture Surface */}
      <PdfExportReport kundli={kundli} pageRefs={pdfPageRefs} />
    </div>
  );
};
