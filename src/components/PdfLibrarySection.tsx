import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Download,
  FileText,
  FolderOpen,
  PlusCircle,
  Printer,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import { PdfExportReport } from './PdfExportReport';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';
import { exportKundliToPdf } from '../lib/pdfExport';
import type {
  KundliResult,
  SavedKundliProfile,
  SavedReportRecord,
} from '../types/kundli';

interface PdfLibrarySectionProps {
  activeKundli: KundliResult | null;
  savedProfiles: SavedKundliProfile[];
  recentReports: SavedReportRecord[];
  language?: 'hi-IN' | 'en-IN';
  onOpenFullReport: () => void;
  onOpenPanchangPdf: () => void;
  onCreateKundli: () => void;
  onLoadProfileForPdf: (profile: SavedKundliProfile) => void;
  onPdfExported?: () => void;
}

export const PdfLibrarySection: React.FC<PdfLibrarySectionProps> = ({
  activeKundli,
  savedProfiles,
  recentReports,
  language = 'hi-IN',
  onOpenFullReport,
  onOpenPanchangPdf,
  onCreateKundli,
  onLoadProfileForPdf,
  onPdfExported,
}) => {
  const isEn = language.startsWith('en');
  const pdfPageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleExportActivePdf = async () => {
    if (!activeKundli || isExporting) return;
    setIsExporting(true);
    setStatusMsg(null);
    try {
      const elements = pdfPageRefs.current.filter(
        (el): el is HTMLDivElement => el !== null
      );
      await exportKundliToPdf(elements, activeKundli.birthDetails.name);
      setStatusMsg(
        isEn
          ? 'Kundli PDF downloaded successfully.'
          : 'संपूर्ण कुंडली PDF सफलतापूर्वक डाउनलोड हो गई।'
      );
      onPdfExported?.();
    } catch {
      setStatusMsg(
        isEn
          ? 'Could not generate PDF. Please try again or use Print.'
          : 'PDF तैयार करने में समस्या आई। कृपया पुनः प्रयास करें।'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 pb-28 lg:pb-12 space-y-6">
      {/* Page Header */}
      <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
          <FolderOpen className="w-4 h-4" />
          <span>{isEn ? 'APNI KUNDLI · DOCUMENT ARCHIVE' : 'अपनी कुंडली · PDF व रिपोर्ट पुस्तकालय'}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--ak-gold-champagne)] text-balance">
          {isEn ? 'PDF Library & Vedic Reports' : 'PDF लाइब्रेरी एवं वैदिक रिपोर्ट्स'}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--ak-muted)] leading-relaxed">
          {isEn
            ? 'Download 4-page Royal Kundli PDFs, open the 100–150 page Vedic Mahagranth report, export Monthly/Yearly Panchang PDFs, or reopen saved charts.'
            : 'यहाँ से 4-पृष्ठीय रॉयल कुंडली PDF, 100–150 पृष्ठ संपूर्ण वैदिक रिपोर्ट, मासिक/वार्षिक पंचांग कैलेंडर PDF डाउनलोड करें या सुरक्षित प्रोफ़ाइल खोलें।'}
        </p>
      </section>

      {statusMsg && (
        <div
          role="status"
          className="obsidian-surface-sub rounded-xl px-4 py-3 text-xs sm:text-sm text-[var(--ak-gold-champagne)]"
        >
          {statusMsg}
        </div>
      )}

      {/* Active Kundli & Panchang PDF Actions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Card 1: Active Kundli PDF */}
        <div className="obsidian-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
              <FileText className="w-4 h-4" />
              <span>{isEn ? 'Kundli PDF Center' : 'जन्म कुंडली PDF केंद्र'}</span>
            </div>
            {activeKundli ? (
              <>
                <h2 className="text-lg sm:text-xl font-display font-bold text-[var(--ak-text)]">
                  {activeKundli.birthDetails.name}
                </h2>
                <div className="text-xs text-[var(--ak-muted)] tabular-nums">
                  {activeKundli.ascendant.rashiNameHi} लग्न · {activeKundli.moonSignInfo.rashiNameHi} राशि ·{' '}
                  {activeKundli.birthDetails.date} · {activeKundli.birthDetails.city.nameHi}
                </div>
                <p className="text-xs text-[var(--ak-muted)] leading-relaxed pt-1">
                  {isEn
                    ? 'Includes D1, D9, 16 Shodashvarga summary, Sudarshan Chakra, 337-pt Ashtakvarga, Vimshottari Dasha, Yogas & Remedies.'
                    : 'D1, D9, 16 शोडषवर्ग, सुदर्शन चक्र, 337-बिंदु अष्टकवर्ग, विम्शोत्तरी दशा, राजयोग व रत्न-मंत्र उपाय सहित।'}
                </p>
              </>
            ) : (
              <>
                <h2 className="text-lg font-display font-bold text-[var(--ak-text)]">
                  {isEn ? 'No Active Kundli Loaded' : 'कोई सक्रिय कुंडली चयनित नहीं है'}
                </h2>
                <p className="text-xs text-[var(--ak-muted)] leading-relaxed">
                  {isEn
                    ? 'Create a new Kundli or pick a saved profile below to generate printable 4-page and 100–150 page PDF reports.'
                    : 'PDF डाउनलोड करने के लिए नीचे से किसी सुरक्षित प्रोफ़ाइल को चुनें या नई जन्म कुंडली बनाएँ।'}
                </p>
              </>
            )}
          </div>

          {activeKundli ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleExportActivePdf}
                disabled={isExporting}
                className="min-h-[44px] px-4 py-2.5 rounded-xl obsidian-btn-gold text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {isExporting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{isExporting ? (isEn ? 'Building...' : 'तैयार...') : isEn ? '4-Pg PDF' : '4-पृष्ठ PDF'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenFullReport}
                className="min-h-[44px] px-4 py-2.5 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-[var(--ak-gold)]" />
                <span>{isEn ? '100–150 Pg Report' : '100–150 पृष्ठ PDF'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] px-4 py-2.5 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4 text-[var(--ak-muted)]" />
                <span>{isEn ? 'Print' : 'प्रिंट'}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onCreateKundli}
              className="min-h-[44px] px-5 py-2.5 rounded-xl obsidian-btn-gold text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer self-start"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isEn ? 'Create New Kundli' : 'नई कुंडली बनाएँ'}</span>
            </button>
          )}
        </div>

        {/* Card 2: Panchang & Festival Almanac PDF */}
        <div className="obsidian-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
              <Calendar className="w-4 h-4" />
              <span>{isEn ? 'Hindu Almanac & Calendar PDFs' : 'पंचांग एवं व्रत-त्योहार कैलेंडर PDF'}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-display font-bold text-[var(--ak-text)]">
              {isEn ? 'Monthly & Annual Panchang PDF' : 'मासिक व वार्षिक हिंदू पंचांग PDF'}
            </h2>
            <p className="text-xs text-[var(--ak-muted)] leading-relaxed">
              {isEn
                ? 'Export crisp Devanagari & English A4 calendar sheets with Tithi, Nakshatra, Sunrise/Sunset, Rahu Kaal, Ekadashi, Purnima, Amavasya & festivals for any city.'
                : 'किसी भी शहर व क्षेत्रीय परंपरा (पूर्णिमांत/अमांत/गुजराती/मराठी/तमिल आदि) के अनुसार मासिक व वार्षिक पंचांग PDF डाउनलोड करें।'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenPanchangPdf}
            className="min-h-[44px] px-5 py-2.5 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer self-start"
          >
            <Calendar className="w-4 h-4 text-[var(--ak-gold)]" />
            <span>{isEn ? 'Open Panchang PDF Exporter →' : 'पंचांग PDF पोर्टल खोलें →'}</span>
          </button>
        </div>
      </section>

      {/* Saved Profiles Quick Export */}
      <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--ak-border)]">
          <h2 className="text-base sm:text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
            {isEn ? `Saved Kundlis (${savedProfiles.length})` : `सुरक्षित कुंडलियाँ (${savedProfiles.length})`}
          </h2>
          <button
            type="button"
            onClick={onCreateKundli}
            className="text-xs font-semibold text-[var(--ak-gold)] hover:underline cursor-pointer"
          >
            {isEn ? '+ Add New' : '+ नई जोड़ें'}
          </button>
        </div>

        {savedProfiles.length === 0 ? (
          <div className="text-xs text-[var(--ak-muted)] py-4">
            {isEn
              ? 'No saved Kundli profiles yet. Generate a Kundli and keep Save checked to list it here.'
              : 'अभी कोई सुरक्षित कुंडली नहीं है। नई कुंडली बनाते समय "सुरक्षित रखें" चुनें।'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedProfiles.map((prof) => (
              <div
                key={prof.id}
                className="obsidian-surface-sub rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-sm text-[var(--ak-gold-champagne)] truncate">
                    {prof.birthDetails.name}
                  </div>
                  <div className="text-xs text-[var(--ak-muted)] tabular-nums mt-0.5">
                    {prof.birthDetails.date} · {prof.birthDetails.time}
                  </div>
                  <div className="text-xs text-[var(--ak-muted)] truncate">
                    {prof.birthDetails.city.nameHi}, {prof.birthDetails.city.stateOrCountry}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onLoadProfileForPdf(prof)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl obsidian-btn-gold text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Open PDF Options' : 'PDF विकल्प खोलें'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Reports History */}
      <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-[var(--ak-border)]">
          <FileText className="w-4 h-4 text-[var(--ak-gold)]" />
          <h2 className="text-base sm:text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
            {isEn ? 'Recent Generated Reports History' : 'हालिया तैयार रिपोर्ट्स इतिहास'}
          </h2>
        </div>

        {recentReports.length === 0 ? (
          <div className="text-xs text-[var(--ak-muted)] py-4">
            {isEn
              ? 'Your exported Kundli charts and PDF reports will appear here automatically.'
              : 'आपके द्वारा बनाए गए चार्ट और डाउनलोड की गई PDF रिपोर्ट्स यहाँ स्वतः दिखाई देंगी।'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {recentReports.map((rep) => (
              <div key={rep.id} className="obsidian-surface-sub rounded-xl p-4 space-y-1.5">
                <div className="text-[11px] font-semibold text-[var(--ak-gold)] tabular-nums">
                  {rep.reportType} · {rep.createdAt.slice(0, 10)}
                </div>
                <div className="font-bold text-sm text-[var(--ak-text)] truncate">{rep.title}</div>
                <div className="text-[var(--ak-muted)] line-clamp-2 leading-relaxed">
                  {rep.summary}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <AstrologerConsultStrip
        variant="obsidian"
        language={language}
        activeKundli={activeKundli}
        contextTopic={isEn ? 'Kundli PDF Report Review' : 'कुंडली PDF रिपोर्ट विश्लेषण'}
      />

      {/* Offscreen Multi-Page PDF Capture Surface */}
      {activeKundli && <PdfExportReport kundli={activeKundli} pageRefs={pdfPageRefs} />}
    </div>
  );
};
