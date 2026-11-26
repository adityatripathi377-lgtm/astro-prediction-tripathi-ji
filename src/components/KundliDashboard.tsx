import React, { useRef, useState } from 'react';
import {
  Download,
  BookmarkCheck,
  Bookmark,
  Trash2,
  Edit3,
  Printer,
  Mic,
  FileText,
  Sparkles,
} from 'lucide-react';
import { KundliChartSVG, type ChartStyle } from './KundliChartSVG';
import { PlanetsAndHousesSection } from './PlanetsAndHousesSection';
import { AshtakvargaSection } from './AshtakvargaSection';
import { DashaSection } from './DashaSection';
import { YogasDoshasSection } from './YogasDoshasSection';
import { LifeAreasSection } from './LifeAreasSection';
import { AiPredictionSection } from './AiPredictionSection';
import { RemediesSection } from './RemediesSection';
import { DivisionalChartsSection } from './DivisionalChartsSection';
import { SpecialChartsSection } from './SpecialChartsSection';
import { TransitsAndVarshaphalSection } from './TransitsAndVarshaphalSection';
import { PanchangSection } from './PanchangSection';
import { PanchangCalendarSection } from './PanchangCalendarSection';
import { LifePredictionBookSection } from './LifePredictionBookSection';
import { PdfExportReport } from './PdfExportReport';
import { ShareAppButton } from './ShareAppButton';
import { exportKundliToPdf } from '../lib/pdfExport';
import type { DashboardSection } from './Header';
import type { AppSettings, KundliResult } from '../types/kundli';

interface KundliDashboardProps {
  kundli: KundliResult;
  activeSection: DashboardSection;
  initialBookChapter?: number;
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
  { id: 'pdf', hi: 'संपूर्ण PDF', en: 'PDF Report' },
];

export const KundliDashboard: React.FC<KundliDashboardProps> = ({
  kundli,
  activeSection,
  initialBookChapter = 1,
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
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfMessage, setPdfMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12 space-y-6">
      {/* Top Jatak Summary Banner + Actions */}
      <section className="obsidian-card rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-[var(--ak-border)]">
          <div>
            <div className="text-xs font-medium text-[var(--ak-gold)]">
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

      {/* Horizontal Scrollable Dashboard Section Navigation */}
      <nav
        aria-label={isEn ? 'Kundli Modules' : 'कुंडली अनुभाग'}
        className="flex items-center gap-2 overflow-x-auto pb-2 no-print"
      >
        {SECTION_TABS.map((tab) => {
          const isCurrent = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectSection(tab.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[var(--ak-border)]">
            <div>
              <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
                {isEn
                  ? 'Kundli Overview — Lagna (D1) & Navamsa (D9)'
                  : 'संपूर्ण कुंडली सारांश — लग्न (D1) एवं नवांश (D9)'}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--ak-muted)] mt-1">
                {isEn
                  ? 'Click any house inside the chart to inspect its sign, lordship & planetary influence.'
                  : 'चार्ट के किसी भी भाव पर क्लिक करके उसका स्वामी व फल जानें।'}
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
                    लग्न कुंडली (D1)
                  </h3>
                  <p
                    className={`text-xs ${
                      paperTheme === 'parchment' ? 'text-[#6E5423]' : 'text-[var(--ak-muted)]'
                    }`}
                  >
                    उदय लग्न: {ascendant.rashiNameHi} ({ascendant.degreeFormatted})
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
                    नवांश कुंडली (D9)
                  </h3>
                  <p
                    className={`text-xs ${
                      paperTheme === 'parchment' ? 'text-[#6E5423]' : 'text-[var(--ak-muted)]'
                    }`}
                  >
                    विवाह व आंतरिक ग्रह बल · नवांश लग्न: {ascendant.navamsaRashiNameHi}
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
                theme={svgTheme}
              />
            </div>
          </div>

          {selectedHouseData && (
            <div className="obsidian-card rounded-2xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? 'Selected House:' : 'चयनित भाव:'} {selectedHouseData.bhavaNameHi}
                </h3>
                <div className="text-xs sm:text-sm font-medium text-[var(--ak-gold)] tabular-nums">
                  राशि: {selectedHouseData.signNameHi} · स्वामी {selectedHouseData.lordNameHi} (
                  {selectedHouseData.lordPlacedHouse}वाँ भाव)
                </div>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--ak-text)]/90">
                {selectedHouseData.summaryHi}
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
                उत्तर, दक्षिण व पूर्वी भारतीय शैली तथा पारंपरिक पत्र / कॉस्मिक थीम बदलकर देखें।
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
                1. लग्न कुंडली (D1) — {ascendant.rashiNameHi}
              </h3>
              <KundliChartSVG
                styleType={chartStyle}
                division="D1"
                lagnaRashiIndex={ascendant.rashiIndex}
                planets={kundli.planets}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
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
                2. नवांश कुंडली (D9) — {ascendant.navamsaRashiNameHi}
              </h3>
              <KundliChartSVG
                styleType={chartStyle}
                division="D9"
                lagnaRashiIndex={ascendant.navamsaRashiIndex}
                planets={kundli.planets}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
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
                3. भाव चलित कुंडली (Bhava Chalit — Midpoint)
              </h3>
              <KundliChartSVG
                styleType={chartStyle}
                division="CHALIT"
                lagnaRashiIndex={ascendant.rashiIndex}
                planets={kundli.planets}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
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
                4. चंद्र कुंडली (Chandra Lagna) — {moonSignInfo.rashiNameHi}
              </h3>
              <KundliChartSVG
                styleType={chartStyle}
                division="D1"
                titleOverride={`चंद्र (${moonSignInfo.rashiNameHi})`}
                lagnaRashiIndex={moonSignInfo.rashiIndex}
                planets={kundli.planets}
                selectedHouse={selectedHouse}
                onSelectHouse={setSelectedHouse}
                theme={svgTheme}
              />
            </div>
          </div>

          {sunPlanet && (
            <div className="obsidian-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[var(--ak-gold)] font-semibold">
                  सूर्य कुंडली एवं संधि संकेत
                </div>
                <div className="text-sm text-[var(--ak-text)] mt-0.5">
                  सूर्य राशि: <strong>{sunPlanet.rashiNameHi}</strong> · दशम मध्य (MC):{' '}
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
                सभी 16 वर्ग चार्ट खोलें →
              </button>
            </div>
          )}

          {selectedHouseData && (
            <div className="obsidian-card rounded-2xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[var(--ak-gold-champagne)]">
                  चयनित भाव: {selectedHouseData.bhavaNameHi}
                </h3>
                <div className="text-xs sm:text-sm font-medium text-[var(--ak-gold)] tabular-nums">
                  राशि: {selectedHouseData.signNameHi} · स्वामी {selectedHouseData.lordNameHi} (
                  {selectedHouseData.lordPlacedHouse}वाँ भाव)
                </div>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--ak-text)]/90">
                {selectedHouseData.summaryHi}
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
        />
      )}

      {/* SECTION: SUDARSHAN CHAKRA, SHADBALA, JAIMINI */}
      {activeSection === 'sudarshan' && (
        <SpecialChartsSection
          kundli={kundli}
          defaultChartStyle={settings.chartStyle}
          defaultPaperTheme={settings.chartPaperTheme}
          language={settings.language}
        />
      )}

      {/* SECTION: PLANETS & 12 HOUSES */}
      {activeSection === 'planets' && (
        <PlanetsAndHousesSection
          kundli={kundli}
          highlightedHouse={selectedHouse}
          language={settings.language}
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
        <RemediesSection kundli={kundli} language={settings.language} />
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

      {/* Offscreen Multi-Page PDF Capture Surface */}
      <PdfExportReport kundli={kundli} pageRefs={pdfPageRefs} />
    </div>
  );
};
