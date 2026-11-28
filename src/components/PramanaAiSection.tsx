import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  Gem,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { fetchWithTimeout, formatApiErrorMessage } from '../lib/httpClient';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';
import type {
  KundliResult,
  PramanaAuditReport,
  PramanaClaimVerification,
  PramanaStatus,
  SavedKundliProfile,
} from '../types/kundli';

interface PramanaAiSectionProps {
  kundli: KundliResult | null;
  savedProfiles?: SavedKundliProfile[];
  language?: 'hi-IN' | 'en-IN';
  onSelectProfile?: (profile: SavedKundliProfile) => void;
  onCreateKundli?: () => void;
}

type PramanaTab = 'audit' | 'verify';

const STATUS_STYLE: Record<
  PramanaStatus,
  { badgeClass: string; labelHi: string; labelEn: string }
> = {
  verified: {
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    labelHi: 'पूर्ण प्रमाणित',
    labelEn: 'Verified Exact',
  },
  conditional: {
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    labelHi: 'परिहार / सशर्त',
    labelEn: 'Conditional / Bhanga',
  },
  sensitive: {
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
    labelHi: 'समय संवेदनशील (±5m)',
    labelEn: 'Time-Sensitive (±5m)',
  },
  caution: {
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/35',
    labelHi: 'सावधानी आवश्यक',
    labelEn: 'Caution Advised',
  },
};

export const PramanaAiSection: React.FC<PramanaAiSectionProps> = ({
  kundli,
  savedProfiles = [],
  language = 'hi-IN',
  onSelectProfile,
  onCreateKundli,
}) => {
  const isEn = language.startsWith('en');
  const langCode = isEn ? 'en' : 'hi';

  const [activeTab, setActiveTab] = useState<PramanaTab>('audit');
  const [partnerProfileId, setPartnerProfileId] = useState<string>('');

  const [auditReport, setAuditReport] = useState<PramanaAuditReport | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  const [claimInput, setClaimInput] = useState('');
  const [claimResult, setClaimResult] = useState<PramanaClaimVerification | null>(null);
  const [isVerifyingClaim, setIsVerifyingClaim] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  const partnerProfile = useMemo(
    () => savedProfiles.find((p) => p.id === partnerProfileId) || null,
    [partnerProfileId, savedProfiles]
  );

  const presetClaims = useMemo(
    () =>
      isEn
        ? [
            'Which gemstones are 100% safe for my Lagna and which ones are Maraka to strictly avoid?',
            'Verify whether Manglik, Kaal Sarp, or Sade Sati is actually active or classically cancelled in my chart.',
            'Audit my birth-time sensitivity (±5 minutes): could my Lagna, D9 Navamsa, or Bhava Chalit shift?',
            'Verify how my current Vimshottari Dasha interacts with Jupiter & Saturn Gochar + Ashtakvarga Bindus.',
            "Cross-verify today's local Panchang, Tithi, Abhijit Muhurat, and Rahu Kaal with Dharmashastra & Search sources.",
          ]
        : [
            'मेरे लग्न के लिए कौन-से रत्न 100% सुरक्षित हैं और कौन-से मारक रत्न मुझे बिल्कुल नहीं पहनने चाहिए?',
            'प्रमाण सहित जाँचें कि मेरी कुंडली में मांगलिक, कालसर्प या साढ़ेसाती सक्रिय है या शास्त्रीय नियम से भंग (परिहार) है?',
            'मेरे जन्म समय की संवेदनशीलता (±5 मिनट) जाँचें: क्या D1 लग्न, नवांश (D9) या भाव चलित में कोई बदलाव होता है?',
            'वर्तमान विम्शोत्तरी महादशा-अंतर्दशा और गुरु/शनि गोचर + अष्टकवर्ग बिंदुओं का सटीक प्रमाणित प्रभाव बताएँ।',
            'आज के स्थानीय पंचांग, तिथि, अभिजित मुहूर्त व राहुकाल को धर्मशास्त्र एवं लाइव स्रोत से सत्यापित करें।',
          ],
    [isEn]
  );

  const runFullAudit = useCallback(async () => {
    if (!kundli) return;
    setIsAuditing(true);
    setAuditError(null);
    try {
      const response = await fetchWithTimeout('/api/pramana/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          birthDetails: kundli.birthDetails,
          partnerBirthDetails: partnerProfile?.birthDetails || undefined,
          language: langCode,
        }),
        timeoutMs: 30_000,
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload?.error === 'string'
            ? payload.error
            : isEn
              ? 'Could not run Pramana AI audit.'
              : 'प्रमाण AI ऑडिट चलाने में त्रुटि हुई।'
        );
      }
      setAuditReport(payload as PramanaAuditReport);
    } catch (err) {
      setAuditError(
        formatApiErrorMessage(
          err,
          isEn,
          isEn
            ? 'Could not complete Pramana AI audit.'
            : 'प्रमाण AI ऑडिट पूरा करने में समस्या आई।'
        )
      );
    } finally {
      setIsAuditing(false);
    }
  }, [isEn, kundli, langCode, partnerProfile?.birthDetails]);

  useEffect(() => {
    if (!kundli) {
      setAuditReport(null);
      return;
    }
    void runFullAudit();
  }, [kundli?.utcTimestampIso, kundli?.birthDetails.name, partnerProfileId, langCode]);

  const handleVerifyClaim = async (overrideClaim?: string) => {
    const query = (overrideClaim ?? claimInput).trim();
    if (!query || !kundli) return;
    if (overrideClaim) setClaimInput(overrideClaim);

    setIsVerifyingClaim(true);
    setClaimError(null);
    try {
      const response = await fetchWithTimeout('/api/pramana/verify-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          claim: query,
          birthDetails: kundli.birthDetails,
          language: langCode,
        }),
        timeoutMs: 36_000,
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload?.error === 'string'
            ? payload.error
            : isEn
              ? 'Could not verify claim.'
              : 'दावे का सत्यापन नहीं हो सका।'
        );
      }
      setClaimResult(payload as PramanaClaimVerification);
    } catch (err) {
      setClaimError(
        formatApiErrorMessage(
          err,
          isEn,
          isEn
            ? 'Claim verification failed. Please retry.'
            : 'सत्यापन करने में अस्थायी समस्या आई। कृपया पुनः प्रयास करें।'
        )
      );
    } finally {
      setIsVerifyingClaim(false);
    }
  };

  if (!kundli) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 lg:pb-12">
        <section className="obsidian-card rounded-3xl p-6 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#C6A15B]/15 border border-[#C6A15B]/45 flex items-center justify-center mx-auto text-[#E8D19A]">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="space-y-2 max-w-2xl mx-auto">
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--ak-gold-champagne)]">
              {isEn
                ? 'Pramāṇa AI · Evidence & Accuracy Engine'
                : 'प्रमाण AI · सटीकता एवं शास्त्रीय सत्यापन इंजन'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ak-muted)] leading-relaxed">
              {isEn
                ? 'Cross-verify every Kundli module, ±5 min birth-time sensitivity, Dosha cancellations, Ratna-Pariksha gemstone safety, and Panchang timings with Swiss Ephemeris math + Google Search citations.'
                : 'Swiss Ephemeris गणित, ±5 मिनट जन्म-समय संवेदनशीलता, दोष परिहार (भंग), रत्न-सुरक्षा परीक्षण और Google Search शास्त्र संदर्भों के साथ हर कुंडली सेवा की सत्यता जाँचें।'}
            </p>
          </div>

          {savedProfiles.length > 0 ? (
            <div className="space-y-3 pt-2">
              <div className="text-xs font-semibold text-[var(--ak-gold)]">
                {isEn
                  ? 'Select a Saved Kundli to Launch 360° Evidence Audit:'
                  : '360° प्रमाण ऑडिट के लिए सुरक्षित कुंडली चुनें:'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-left">
                {savedProfiles.map((prof) => (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => onSelectProfile?.(prof)}
                    className="obsidian-surface-sub rounded-2xl p-4 hover:border-[var(--ak-gold)] transition flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[var(--ak-gold-champagne)] truncate">
                        {prof.birthDetails.name}
                      </div>
                      <div className="text-xs text-[var(--ak-muted)] tabular-nums mt-0.5">
                        {prof.birthDetails.date} · {prof.birthDetails.city.nameHi}
                      </div>
                    </div>
                    <UserCheck className="w-4 h-4 text-[var(--ak-gold)] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onCreateKundli}
              className="min-h-[48px] px-6 py-3 rounded-xl obsidian-btn-gold text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>
                {isEn
                  ? 'Create Kundli to Start Verification'
                  : 'सत्यापन हेतु जन्म कुंडली बनाएँ'}
              </span>
            </button>
          )}
        </section>

        <div className="mt-6">
          <AstrologerConsultStrip
            variant="obsidian"
            language={language}
            contextTopic={isEn ? 'Pramana AI Verification & Gemstone Check' : 'प्रमाण AI सत्यापन एवं रत्न जाँच'}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 pb-28 lg:pb-12 space-y-6">
      {/* Top Engine Header */}
      <section className="obsidian-card rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isEn
                  ? 'HYBRID SWISS EPHEMERIS + GEMINI SEARCH GROUNDING'
                  : 'हाइब्रिड SWISS EPHEMERIS + GEMINI शास्त्र प्रमाण इंजन'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--ak-gold-champagne)] text-balance">
              {isEn
                ? `Pramāṇa AI Evidence Engine — ${kundli.birthDetails.name}`
                : `प्रमाण AI सत्यता एवं साक्ष्य इंजन — ${kundli.birthDetails.name}`}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ak-muted)] leading-relaxed">
              {isEn
                ? 'Zero-hallucination astrological verifier: audits Lagna ±5m sensitivity, Shadbala, Varga strength, Dosha cancellations, Maraka gemstones & Panchang rules with live proofs.'
                : 'शून्य-भ्रम वैदिक सत्यापन: लग्न ±5 मिनट संवेदनशीलता, षड्बल, वर्ग बल, दोष भंग, मारक रत्न सुरक्षा और पंचांग नियमों का लाइव गणितीय व शास्त्रीय प्रमाण।'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {savedProfiles.length > 1 && (
              <select
                aria-label={isEn ? 'Compare Partner for Milan Audit' : 'मिलान ऑडिट हेतु पार्टनर चुनें'}
                value={partnerProfileId}
                onChange={(e) => setPartnerProfileId(e.target.value)}
                className="min-h-[42px] px-3 py-2 rounded-xl obsidian-surface-sub text-xs text-[var(--ak-text)] outline-none focus:border-[var(--ak-gold)]"
              >
                <option value="">
                  {isEn ? '+ Optional: Audit 36-Guna Milan' : '+ वैकल्पिक: 36-गुण मिलान ऑडिट'}
                </option>
                {savedProfiles
                  .filter((p) => p.birthDetails.name !== kundli.birthDetails.name || p.birthDetails.date !== kundli.birthDetails.date)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.birthDetails.name} ({p.birthDetails.date})
                    </option>
                  ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => void runFullAudit()}
              disabled={isAuditing}
              className="min-h-[42px] px-4 py-2 rounded-xl obsidian-btn-gold text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isAuditing ? 'animate-spin' : ''}`} />
              <span>{isEn ? 'Re-Run 360° Audit' : 'पुनः 360° ऑडिट करें'}</span>
            </button>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--ak-border)]">
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'audit'
                ? 'obsidian-btn-gold'
                : 'obsidian-btn-outline'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>
              {isEn
                ? '360° All-Feature Evidence Audit'
                : '360° संपूर्ण फीचर प्रमाण ऑडिट'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('verify')}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'verify'
                ? 'obsidian-btn-gold'
                : 'obsidian-btn-outline'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>
              {isEn
                ? 'Ask & Fact-Check Any Claim (Hybrid AI)'
                : 'कोई भी दावा / रत्न / दोष जाँचें (Hybrid AI)'}
            </span>
          </button>
        </div>
      </section>

      {/* TAB 1: 360 ALL-FEATURE AUDIT */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          {auditError && (
            <div
              role="alert"
              className="rounded-2xl bg-red-950/60 border border-red-500/40 px-4 py-3 text-xs sm:text-sm text-red-200"
            >
              {auditError}
            </div>
          )}

          {isAuditing && !auditReport && (
            <div className="obsidian-card rounded-3xl p-8 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-[var(--ak-gold)] animate-spin mx-auto" />
              <div className="text-sm font-semibold text-[var(--ak-gold-champagne)]">
                {isEn
                  ? 'Auditing all Kundli, Shadbala, Varga, Dosha & Gemstone rules with Swiss Ephemeris + Gemini Grounding...'
                  : 'Swiss Ephemeris गणित व Gemini शास्त्र ग्राउंडिंग से सभी 8 सेवाओं का प्रमाण तैयार हो रहा है...'}
              </div>
            </div>
          )}

          {auditReport && (
            <>
              {/* Top Metric Summary Row */}
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="obsidian-card rounded-2xl p-4 space-y-1">
                  <div className="text-[11px] font-semibold text-[var(--ak-gold)] uppercase tracking-wider">
                    {isEn ? 'Overall Truth Score' : 'कुल गणना सटीकता'}
                  </div>
                  <div className="text-3xl font-display font-bold text-emerald-300 tabular-nums">
                    {auditReport.overallAccuracyScore}%
                  </div>
                  <div className="text-xs text-[var(--ak-muted)] truncate">
                    {auditReport.ephemerisEngine}
                  </div>
                </div>

                <div className="obsidian-card rounded-2xl p-4 space-y-1">
                  <div className="text-[11px] font-semibold text-[var(--ak-gold)] uppercase tracking-wider">
                    {isEn ? 'Birth-Time Stability (±5m)' : 'जन्म-समय स्थिरता (±5 मि)'}
                  </div>
                  <div className="text-sm font-bold text-[var(--ak-gold-champagne)] pt-1">
                    {auditReport.birthTimeStabilityLabel}
                  </div>
                  <div className="text-xs text-[var(--ak-muted)] truncate">
                    {auditReport.ayanamsaUsed}
                  </div>
                </div>

                <div className="obsidian-card rounded-2xl p-4 space-y-1">
                  <div className="text-[11px] font-semibold text-emerald-300 uppercase tracking-wider">
                    {isEn ? 'Safe Benefic Gemstones' : 'लग्न-सुरक्षित शुभ रत्न'}
                  </div>
                  <div className="text-xs font-semibold text-[var(--ak-text)] leading-relaxed pt-0.5">
                    {auditReport.recommendedSafeStones.slice(0, 3).join(' · ') ||
                      (isEn ? 'None required' : 'कोई अनिवार्य नहीं')}
                  </div>
                </div>

                <div className="obsidian-card rounded-2xl p-4 space-y-1">
                  <div className="text-[11px] font-semibold text-red-300 uppercase tracking-wider">
                    {isEn ? 'Avoid Maraka Stones' : 'वर्जित / मारक रत्न'}
                  </div>
                  <div className="text-xs font-semibold text-red-200/90 leading-relaxed pt-0.5">
                    {auditReport.avoidStones.slice(0, 3).join(' · ')}
                  </div>
                </div>
              </section>

              {/* Sensitivity Alerts */}
              {auditReport.sensitivityAlerts.length > 0 && (
                <section className="rounded-2xl bg-amber-950/35 border border-amber-500/40 p-4 sm:p-5 space-y-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {isEn
                        ? 'Astronomical Boundary & Bhava Chalit Alert'
                        : 'खगोलीय संधि व भाव चलित सतर्कता'}
                    </span>
                  </div>
                  <ul className="space-y-1 text-xs text-amber-100/90 list-disc pl-5">
                    {auditReport.sensitivityAlerts.map((al, idx) => (
                      <li key={idx}>{al}</li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Gemini Search-Grounded Executive Synthesis */}
              <section className="obsidian-card rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--ak-border)]">
                  <div className="flex items-center gap-2 text-sm font-bold text-[var(--ak-gold-champagne)]">
                    <Sparkles className="w-4 h-4 text-[var(--ak-gold)]" />
                    <span>
                      {isEn
                        ? 'AI Shastra Cross-Verification & Synthesis'
                        : 'Gemini AI शास्त्रीय प्रमाण एवं निष्कर्ष'}
                    </span>
                  </div>
                  {auditReport.modelUsed && (
                    <span className="text-[11px] px-2.5 py-1 rounded-lg obsidian-surface-sub text-[var(--ak-gold)]">
                      {auditReport.modelUsed} + Search Grounding
                    </span>
                  )}
                </div>

                {auditReport.aiStatusError && (
                  <div className="rounded-xl bg-amber-950/40 border border-amber-500/40 p-3.5 text-xs text-amber-200">
                    {auditReport.aiStatusError}
                  </div>
                )}

                {auditReport.aiExecutiveVerdict && (
                  <div className="text-xs sm:text-sm leading-relaxed text-[var(--ak-text)] whitespace-pre-line">
                    {auditReport.aiExecutiveVerdict}
                  </div>
                )}

                {auditReport.citations.length > 0 && (
                  <div className="pt-3 border-t border-[var(--ak-border)] space-y-2">
                    <div className="text-xs font-semibold text-[var(--ak-gold)]">
                      {isEn
                        ? 'Verified Google Search Grounding Sources:'
                        : 'सत्यापित वेब एवं शास्त्र संदर्भ (Google Search Grounding):'}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {auditReport.citations.slice(0, 6).map((c) => (
                        <a
                          key={c.uri}
                          href={c.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-lg obsidian-surface-sub text-[var(--ak-gold-champagne)] hover:border-[var(--ak-gold)] transition max-w-xs truncate"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate">{c.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Per-Module Deterministic Evidence Cards */}
              <section className="space-y-4">
                <h2 className="text-lg sm:text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                  {isEn
                    ? `Module-by-Module Astronomical & Classical Evidence (${auditReport.modules.length})`
                    : `प्रत्येक सेवा का गणितीय व शास्त्रीय साक्ष्य (${auditReport.modules.length} अनुभाग)`}
                </h2>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {auditReport.modules.map((mod) => {
                    const st = STATUS_STYLE[mod.status] || STATUS_STYLE.verified;
                    return (
                      <article
                        key={mod.id}
                        className="obsidian-card rounded-2xl p-5 flex flex-col justify-between gap-3.5"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm sm:text-base font-bold text-[var(--ak-gold-champagne)] leading-snug">
                              {isEn ? mod.titleEn : mod.titleHi}
                            </h3>
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border shrink-0 ${st.badgeClass}`}
                            >
                              {isEn ? st.labelEn : st.labelHi} · {mod.accuracyPercent}%
                            </span>
                          </div>

                          <p className="text-xs sm:text-sm text-[var(--ak-text)] leading-relaxed">
                            {mod.findingSummary}
                          </p>

                          <div className="obsidian-surface-sub rounded-xl p-3 space-y-1.5">
                            <div className="text-[11px] font-semibold text-[var(--ak-gold)]">
                              {isEn ? 'Mathematical Proof:' : 'खगोलीय / गणितीय प्रमाण:'}
                            </div>
                            <ul className="space-y-1 text-xs text-[var(--ak-text)]/90 tabular-nums">
                              {mod.mathematicalProof.map((line, i) => (
                                <li key={i}>• {line}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-[var(--ak-border)] text-xs">
                          <div className="flex items-start gap-2 text-[var(--ak-muted)]">
                            <BookOpen className="w-3.5 h-3.5 text-[var(--ak-gold)] shrink-0 mt-0.5" />
                            <span>
                              <strong className="text-[var(--ak-text)]">
                                {isEn ? 'Shastra:' : 'शास्त्र संदर्भ:'}
                              </strong>{' '}
                              {mod.classicalEvidence}
                            </span>
                          </div>
                          <div className="flex items-start gap-2 text-emerald-200/85">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{mod.hallucinationGuard}</span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* TAB 2: HYBRID CLAIM & REMEDY FACT-CHECKER */}
      {activeTab === 'verify' && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
                {isEn
                  ? 'Verify Any Astrological Claim, Dosha, Muhurat or Gemstone'
                  : 'किसी भी ज्योतिष दावे, दोष, रत्न या मुहूर्त का लाइव प्रमाण जाँचें'}
              </h2>
              <p className="text-xs text-[var(--ak-muted)]">
                {isEn
                  ? 'Gemini dynamically invokes Swiss Ephemeris calculation tools + Google Search Grounding to prove or debunk any claim with hard numbers.'
                  : 'Gemini AI स्वयं Swiss Ephemeris टूल्स व Google Search Grounding चलाकर हर बात को संख्याओं और शास्त्रों से सिद्ध करता है।'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {presetClaims.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => void handleVerifyClaim(preset)}
                  disabled={isVerifyingClaim}
                  className="text-left text-xs px-3 py-2 rounded-xl obsidian-surface-sub text-[var(--ak-text)] hover:border-[var(--ak-gold)] hover:text-[var(--ak-gold-champagne)] transition cursor-pointer disabled:opacity-60"
                >
                  ✦ {preset}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleVerifyClaim();
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={claimInput}
                onChange={(e) => setClaimInput(e.target.value)}
                maxLength={500}
                placeholder={
                  isEn
                    ? 'Type any question or claim (e.g. "Should I wear Blue Sapphire Neelam?" or "Check my 10th house career Yoga")'
                    : 'कोई भी प्रश्न या दावा लिखें (जैसे: "क्या मुझे नीलम रत्न पहनना चाहिए?" या "मेरा कर्म भाव व D10 योग प्रमाणित करें")'
                }
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl obsidian-surface-sub text-sm text-[var(--ak-text)] outline-none focus:border-[var(--ak-gold)]"
              />
              <button
                type="submit"
                disabled={isVerifyingClaim || !claimInput.trim()}
                className="min-h-[46px] px-6 py-2.5 rounded-xl obsidian-btn-gold text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-60"
              >
                {isVerifyingClaim ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>
                  {isVerifyingClaim
                    ? isEn
                      ? 'Verifying...'
                      : 'प्रमाण जाँच जारी...'
                    : isEn
                      ? 'Verify with Evidence'
                      : 'प्रमाण सहित जाँचें'}
                </span>
              </button>
            </form>

            {claimError && (
              <div
                role="alert"
                className="rounded-xl bg-red-950/60 border border-red-500/40 px-4 py-3 text-xs sm:text-sm text-red-200"
              >
                {claimError}
              </div>
            )}
          </section>

          {claimResult && (
            <section className="obsidian-card rounded-3xl p-5 sm:p-7 space-y-5">
              {/* Verdict Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--ak-border)]">
                <div className="flex items-center gap-3">
                  {claimResult.verdict === 'VERIFIED_TRUE' && (
                    <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />
                  )}
                  {claimResult.verdict === 'CONDITIONALLY_TRUE' && (
                    <Award className="w-8 h-8 text-amber-400 shrink-0" />
                  )}
                  {claimResult.verdict === 'NOT_SUPPORTED' && (
                    <XCircle className="w-8 h-8 text-red-400 shrink-0" />
                  )}
                  {claimResult.verdict === 'CAUTION_REQUIRED' && (
                    <ShieldAlert className="w-8 h-8 text-orange-400 shrink-0" />
                  )}
                  <div>
                    <div className="text-xs font-bold text-[var(--ak-gold)] uppercase tracking-wider">
                      {claimResult.verdictLabel} · {claimResult.confidenceScore}%{' '}
                      {isEn ? 'Confidence' : 'विश्वसनीयता'}
                    </div>
                    <h3 className="text-base sm:text-lg font-display font-bold text-[var(--ak-text)] mt-0.5">
                      {claimResult.claim}
                    </h3>
                  </div>
                </div>

                <span className="text-[11px] px-3 py-1 rounded-lg obsidian-surface-sub text-[var(--ak-gold)] self-start sm:self-auto">
                  {claimResult.modelUsed}
                </span>
              </div>

              {/* Executed Tools Chain */}
              {claimResult.toolsExecuted.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-semibold text-[var(--ak-muted)]">
                    {isEn ? 'Live Verification Chain:' : 'चलाए गए सत्यापन टूल्स:'}
                  </span>
                  {claimResult.toolsExecuted.map((tool) => (
                    <span
                      key={tool}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-mono-tabular"
                    >
                      ✓ {tool}
                    </span>
                  ))}
                </div>
              )}

              {/* Executive Answer */}
              <div className="text-sm leading-relaxed text-[var(--ak-text)]">
                {claimResult.executiveAnswer}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Astronomical Proofs */}
                <div className="obsidian-surface-sub rounded-2xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--ak-gold)]">
                    <Compass className="w-4 h-4" />
                    <span>
                      {isEn
                        ? 'Swiss Ephemeris Astronomical Proofs'
                        : 'Swiss Ephemeris खगोलीय व गणितीय साक्ष्य'}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[var(--ak-text)]/90 tabular-nums">
                    {claimResult.astronomicalProofs.map((proof, idx) => (
                      <li key={idx}>• {proof}</li>
                    ))}
                  </ul>
                </div>

                {/* Scriptural Citations */}
                <div className="obsidian-surface-sub rounded-2xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--ak-gold)]">
                    <BookOpen className="w-4 h-4" />
                    <span>
                      {isEn
                        ? 'Classical Scriptural Evidence'
                        : 'शास्त्रीय ग्रंथ एवं नियम प्रमाण'}
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    {claimResult.scripturalCitations.map((cit, idx) => (
                      <div key={idx} className="space-y-0.5">
                        <div className="font-semibold text-[var(--ak-gold-champagne)]">
                          [{cit.reference}]
                        </div>
                        <div className="text-[var(--ak-text)]/90 leading-relaxed">
                          {cit.text}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Myth vs Reality + Safe Recommendation */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                {claimResult.mythVsReality && (
                  <div className="rounded-2xl bg-amber-950/30 border border-amber-500/35 p-4 space-y-1">
                    <div className="font-bold text-amber-300">
                      {isEn ? 'Myth vs Chart Reality' : 'भ्रम बनाम वास्तविक कुंडली सत्य'}
                    </div>
                    <p className="text-amber-100/90 leading-relaxed">
                      {claimResult.mythVsReality}
                    </p>
                  </div>
                )}

                {claimResult.safeRecommendation && (
                  <div className="rounded-2xl bg-emerald-950/30 border border-emerald-500/35 p-4 space-y-1">
                    <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                      <Gem className="w-3.5 h-3.5" />
                      <span>
                        {isEn ? 'Verified Safe Guidance' : 'सुरक्षित एवं प्रामाणिक मार्गदर्शन'}
                      </span>
                    </div>
                    <p className="text-emerald-100/90 leading-relaxed">
                      {claimResult.safeRecommendation}
                    </p>
                  </div>
                )}
              </div>

              {/* Real Google Search Citations */}
              {claimResult.citations.length > 0 && (
                <div className="pt-3 border-t border-[var(--ak-border)] space-y-2">
                  <div className="text-xs font-semibold text-[var(--ak-gold)]">
                    {isEn
                      ? 'Google Search Grounding Citations:'
                      : 'Google Search द्वारा सत्यापित वेब स्रोत:'}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {claimResult.citations.map((c) => (
                      <a
                        key={c.uri}
                        href={c.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-lg obsidian-surface-sub text-[var(--ak-gold-champagne)] hover:border-[var(--ak-gold)] transition max-w-xs truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{c.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      <AstrologerConsultStrip
        variant="obsidian"
        language={language}
        activeKundli={kundli}
        contextTopic={isEn ? 'Pramana AI Evidence Review' : 'प्रमाण AI साक्ष्य एवं उपाय परामर्श'}
      />
    </div>
  );
};
