import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  Compass,
  Copy,
  Mic,
  RefreshCw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { fetchWithTimeout, formatApiErrorMessage } from '../lib/httpClient';
import type { AiPredictionResponse, KundliResult } from '../types/kundli';

interface AiPredictionSectionProps {
  kundli: KundliResult;
  language?: 'hi-IN' | 'en-IN';
  onOpenAstroVaani?: () => void;
  onAskInAstroVaani?: (question: string) => void;
}

type FocusAreaId = 'all' | 'marriage' | 'career' | 'business' | 'property' | 'health';
type TimeframeId = '1yr' | '3yr' | 'lifetime';

const FOCUS_TABS: { id: FocusAreaId; hi: string; en: string }[] = [
  { id: 'all', hi: 'संपूर्ण 6 क्षेत्र', en: 'All 6 Areas' },
  { id: 'marriage', hi: 'विवाह व जीवनसाथी', en: 'Marriage' },
  { id: 'career', hi: 'नौकरी व करियर', en: 'Career & Govt Job' },
  { id: 'business', hi: 'व्यापार व धन', en: 'Business & Wealth' },
  { id: 'property', hi: 'घर व प्रॉपर्टी', en: 'Property & Home' },
  { id: 'health', hi: 'स्वास्थ्य व समय', en: 'Health & Timing' },
];

const TIMEFRAME_OPTIONS: { id: TimeframeId; hi: string; en: string }[] = [
  { id: '1yr', hi: 'आगामी 1 वर्ष (गोचर + दशा)', en: 'Next 1 Year (Gochar + Dasha)' },
  { id: '3yr', hi: 'आगामी 3 वर्ष', en: 'Next 3 Years' },
  { id: 'lifetime', hi: 'दीर्घकालिक महादशा पथ', en: 'Full Mahadasha Trajectory' },
];

const QUICK_QUESTIONS_HI = [
  'मेरा विवाह कब और जीवनसाथी का स्वभाव कैसा रहेगा?',
  'नौकरी में प्रमोशन, बदलाव या सरकारी नौकरी का योग कब है?',
  'खुद का व्यापार (Business) या निवेश शुरू करने का सही समय क्या है?',
  'घर, ज़मीन, वाहन या विदेश यात्रा का योग कब बनेगा?',
];

const QUICK_QUESTIONS_EN = [
  'When is marriage indicated and what will partner compatibility be?',
  'When are career promotions, job switch or govt job yogas strongest?',
  'What is the right window to launch my own business or investments?',
  'When do property, home, vehicle or foreign settlement yogas activate?',
];

export const AiPredictionSection: React.FC<AiPredictionSectionProps> = ({
  kundli,
  language = 'hi-IN',
  onOpenAstroVaani,
  onAskInAstroVaani,
}) => {
  const isEn = language.startsWith('en');
  const [focusArea, setFocusArea] = useState<FocusAreaId>('all');
  const [timeframe, setTimeframe] = useState<TimeframeId>('1yr');
  const [customQuestion, setCustomQuestion] = useState('');
  const [prediction, setPrediction] = useState<AiPredictionResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speechSessionRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      speechSessionRef.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeech = () => {
    speechSessionRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speakForecastText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    const clean = text.replace(/[*#_`]/g, '').trim();
    if (!clean) return;

    const parts = clean.split(/(?<=[।.!?])\s+/).filter(Boolean);
    const session = speechSessionRef.current + 1;
    speechSessionRef.current = session;
    window.speechSynthesis.cancel();
    setIsSpeaking(true);

    const speakIdx = (idx: number) => {
      if (speechSessionRef.current !== session || idx >= parts.length) {
        if (speechSessionRef.current === session) setIsSpeaking(false);
        return;
      }
      const u = new SpeechSynthesisUtterance(parts[idx]);
      u.lang = language;
      u.onend = () => speakIdx(idx + 1);
      u.onerror = () => {
        if (speechSessionRef.current === session) setIsSpeaking(false);
      };
      window.speechSynthesis.speak(u);
    };
    speakIdx(0);
  };

  const quickQuestions = isEn ? QUICK_QUESTIONS_EN : QUICK_QUESTIONS_HI;

  const fetchPrediction = async (questionOverride?: string, areaOverride?: FocusAreaId) => {
    stopSpeech();
    setIsLoading(true);
    setErrorMsg(null);
    const questionToSend =
      typeof questionOverride === 'string' ? questionOverride : customQuestion;
    const areaToSend = areaOverride ?? focusArea;

    try {
      const response = await fetchWithTimeout('/api/ai-prediction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          birthDetails: kundli.birthDetails,
          customQuestion: questionToSend.trim() || undefined,
          focusArea: areaToSend,
          timeframe,
          language: isEn ? 'en' : 'hi',
        }),
        timeoutMs: 35_000,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof data?.error === 'string'
            ? data.error
            : 'AI भविष्यफल प्राप्त करने में समस्या आई।'
        );
      }
      setPrediction(data as AiPredictionResponse);
    } catch (err) {
      setErrorMsg(
        formatApiErrorMessage(err, isEn, 'AI भविष्यफल प्राप्त करने में समस्या आई।')
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchPrediction();
  };

  const handleCopyFullReport = async () => {
    if (!prediction) return;
    const lines = [
      `${kundli.birthDetails.name} — ${kundli.ascendant.rashiNameHi} लग्न AI भविष्यफल`,
      '',
      prediction.customAnswerHi ? `प्रश्न उत्तर:\n${prediction.customAnswerHi}\n` : '',
      `समग्र निष्कर्ष:\n${prediction.summaryHi}\n`,
      `वर्तमान दशा प्रभाव:\n${prediction.currentDashaImpactHi}\n`,
      prediction.transitHighlightsHi ? `गोचर प्रभाव:\n${prediction.transitHighlightsHi}\n` : '',
      ...prediction.topics.map(
        (t) =>
          `◆ ${t.titleHi} (${t.timeframeHi} | ${t.outlookHi})\n${t.predictionHi}\nआधार: ${t.astrologicalBasisHi}\nसुझाव: ${t.actionableAdviceHi}`
      ),
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleFollowUpInVaani = () => {
    const q = customQuestion.trim()
      ? isEn
        ? `Follow-up on my ${kundli.ascendant.rashiNameHi} Lagna chart: ${customQuestion.trim()}`
        : `मेरी ${kundli.ascendant.rashiNameHi} लग्न कुंडली के संदर्भ में विस्तार से बताएँ: ${customQuestion.trim()}`
      : isEn
        ? `Explain my current ${kundli.currentMahadasha?.lordNameHi || ''} Mahadasha & upcoming Gochar focus areas.`
        : `मेरी वर्तमान ${kundli.currentMahadasha?.lordNameHi || ''} महादशा और आगामी गोचर का सरल मार्गदर्शन दें।`;

    if (onAskInAstroVaani) {
      onAskInAstroVaani(q);
    } else {
      onOpenAstroVaani?.();
    }
  };

  return (
    <section className="space-y-6">
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
            {isEn
              ? 'AI Vedic Prediction Studio (Dasha + Live Gochar + Vargas)'
              : 'AI वैदिक भविष्यवाणी स्टूडियो (दशा + लाइव गोचर + वर्ग चार्ट)'}
          </h2>
          <p className="text-sm text-[var(--ak-muted)] mt-1">
            {isEn
              ? 'Precision synthesis of Swiss Ephemeris Kundli, D9/D10 charts, Ashtakvarga bindus, active Dasha & live planetary transits.'
              : 'आपकी वास्तविक Swiss Ephemeris कुंडली, D9/D10 वर्ग, 337 अष्टकवर्ग बिंदु, सक्रिय दशा और आज के लाइव गोचर का समन्वित AI विश्लेषण।'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          {(onOpenAstroVaani || onAskInAstroVaani) && (
            <button
              type="button"
              onClick={handleFollowUpInVaani}
              className="min-h-[44px] px-4 py-2 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Mic className="w-4 h-4 text-[var(--ak-gold)]" />
              <span>{isEn ? 'Discuss in Astro Vaani' : 'Astro Vaani में सुनें/पूछें'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={isLoading}
            onClick={() => void fetchPrediction()}
            className="min-h-[44px] px-5 py-2.5 rounded-xl obsidian-btn-gold disabled:opacity-60 text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{isEn ? 'Synthesizing...' : 'गहन AI विश्लेषण...'}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>
                  {prediction
                    ? isEn
                      ? 'Regenerate Forecast'
                      : 'भविष्यफल अपडेट करें'
                    : isEn
                    ? 'Generate AI Forecast'
                    : 'AI भविष्यफल प्राप्त करें'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Focus Area + Time Horizon Controls & Question Box */}
      <div className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ak-gold)]">
              <Compass className="w-3.5 h-3.5" />
              <span>{isEn ? 'Select Prediction Focus' : 'भविष्यवाणी प्राथमिकता क्षेत्र चुनें'}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {FOCUS_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => setFocusArea(tab.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    focusArea === tab.id
                      ? 'obsidian-btn-gold'
                      : 'obsidian-btn-outline text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                  }`}
                >
                  {isEn ? tab.en : tab.hi}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-2">
            <label
              htmlFor="ai-timeframe-select"
              className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ak-gold)]"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>{isEn ? 'Time Horizon' : 'समय अवधि (Timeframe)'}</span>
            </label>
            <select
              id="ai-timeframe-select"
              value={timeframe}
              disabled={isLoading}
              onChange={(e) => setTimeframe(e.target.value as TimeframeId)}
              className="w-full min-h-[40px] px-3.5 py-2 rounded-xl obsidian-surface-sub text-xs sm:text-sm text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)] cursor-pointer"
            >
              {TIMEFRAME_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isEn ? opt.en : opt.hi}
                </option>
              ))}
            </select>
          </div>
        </div>

        <form onSubmit={handleAskSubmit} className="space-y-3 pt-3 border-t border-[var(--ak-border)]">
          <label
            htmlFor="ai-custom-question"
            className="block text-sm font-semibold text-[var(--ak-gold-champagne)]"
          >
            {isEn ? 'Ask Your Specific Question (Optional)' : 'अपना विशेष भविष्य प्रश्न पूछें (वैकल्पिक)'}
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="ai-custom-question"
              type="text"
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              maxLength={360}
              placeholder={
                isEn
                  ? 'Example: Will 2026–2027 bring a promotion, marriage, or new home?'
                  : 'उदाहरण: मेरी शादी कब होगी, या 2026–2027 में नौकरी बदलना व घर खरीदना कैसा रहेगा?'
              }
              className="flex-1 min-h-[46px] px-4 py-2.5 obsidian-surface-sub rounded-xl text-sm text-[var(--ak-text)] placeholder:text-[var(--ak-muted)] focus:outline-none focus:border-[var(--ak-gold)]"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="min-h-[46px] px-5 py-2.5 rounded-xl obsidian-btn-gold disabled:opacity-60 text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>{isEn ? 'Predict Now' : 'भविष्य जानें'}</span>
            </button>
          </div>
        </form>

        {/* Quick Question Shortcuts */}
        <div className="flex flex-wrap gap-2">
          {quickQuestions.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isLoading}
              onClick={() => {
                setCustomQuestion(q);
                void fetchPrediction(q);
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-lg obsidian-btn-outline text-xs font-medium cursor-pointer text-left"
            >
              ✦ {q}
            </button>
          ))}
        </div>
      </div>

      {/* Error State */}
      {errorMsg && (
        <div
          role="alert"
          className="px-5 py-4 rounded-2xl bg-red-950/50 border border-red-500/40 text-sm font-medium text-red-200"
        >
          {errorMsg}
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-4">
          <div className="obsidian-card rounded-2xl p-6 animate-pulse space-y-3">
            <div className="h-4 w-56 bg-[var(--ak-card-elevated)] rounded" />
            <div className="h-3 w-full bg-[var(--ak-bg-secondary)] rounded" />
            <div className="h-3 w-5/6 bg-[var(--ak-bg-secondary)] rounded" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="obsidian-card rounded-2xl p-6 animate-pulse space-y-3"
              >
                <div className="h-5 w-40 bg-[var(--ak-card-elevated)] rounded" />
                <div className="h-3 w-full bg-[var(--ak-bg-secondary)] rounded" />
                <div className="h-3 w-4/5 bg-[var(--ak-bg-secondary)] rounded" />
                <div className="h-3 w-2/3 bg-[var(--ak-bg-secondary)] rounded" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty Initial Prompt State */}
      {!isLoading && !prediction && !errorMsg && (
        <div className="obsidian-card rounded-2xl p-6 sm:p-8 text-center space-y-3">
          <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
            {isEn
              ? 'Ready to Synthesize Your Kundli & Live Transits'
              : 'आपकी कुंडली व लाइव गोचर का समन्वित AI भविष्यफल तैयार है'}
          </h3>
          <p className="text-sm text-[var(--ak-muted)] max-w-2xl mx-auto leading-relaxed">
            {isEn
              ? `Using ${kundli.ascendant.rashiNameHi} Lagna, ${kundli.moonSignInfo.rashiNameHi} Rashi, ${kundli.currentMahadasha?.lordNameHi || ''} Mahadasha, ${kundli.ashtakvarga.grandTotal} Sarvashtakvarga bindus & live Gochar to predict Timing, Strengths, Cautions & Remedies.`
              : `AI आपकी वास्तविक कुंडली (${kundli.ascendant.rashiNameHi} लग्न, ${kundli.moonSignInfo.rashiNameHi} राशि, ${kundli.currentMahadasha?.lordNameHi || ''} महादशा, ${kundli.ashtakvarga.grandTotal} अष्टकवर्ग बिंदु) तथा आज के लाइव ग्रह गोचर का मिलान करके सटीक समय, अवसर, सावधानी और उपाय बताएगा।`}
          </p>
        </div>
      )}

      {/* AI Prediction Result */}
      {!isLoading && prediction && (
        <div className="space-y-6">
          {/* Toolbar: Listen Aloud + Copy Full Report */}
          <div className="flex flex-wrap items-center justify-between gap-3 obsidian-surface-sub rounded-2xl px-4 py-3">
            <div className="text-xs text-[var(--ak-gold)] font-semibold">
              {isEn
                ? `Generated for ${kundli.birthDetails.name} · ${kundli.ascendant.rashiNameHi} Lagna`
                : `${kundli.birthDetails.name} · ${kundli.ascendant.rashiNameHi} लग्न · ताज़ा AI भविष्यफल`}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  speakForecastText(
                    `${prediction.customAnswerHi ? `${prediction.customAnswerHi} ` : ''}${prediction.summaryHi} ${prediction.currentDashaImpactHi}`
                  )
                }
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {isSpeaking ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-red-400" />
                    <span>{isEn ? 'Stop Audio' : 'सुनना रोकें'}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[var(--ak-gold)]" />
                    <span>{isEn ? 'Listen Summary' : 'सारांश सुनें'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleCopyFullReport()}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {copiedAll ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{isEn ? 'Copied Report' : 'रिपोर्ट कॉपी हुई'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Copy Report' : 'पूरी रिपोर्ट कॉपी करें'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {prediction.customAnswerHi && prediction.customAnswerHi.trim().length > 0 && (
            <div className="obsidian-card rounded-2xl p-6 border-[var(--ak-gold)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? 'AI Answer to Your Question' : 'आपके विशेष प्रश्न का AI ज्योतिषीय उत्तर'}
                </div>
                {(onAskInAstroVaani || onOpenAstroVaani) && (
                  <button
                    type="button"
                    onClick={handleFollowUpInVaani}
                    className="text-xs font-semibold text-[var(--ak-gold-champagne)] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Follow-up in Voice →' : 'वॉइस में आगे पूछें →'}</span>
                  </button>
                )}
              </div>
              {customQuestion && (
                <div className="text-base font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? 'Question:' : 'प्रश्न:'} {customQuestion}
                </div>
              )}
              <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--ak-text)]">
                {prediction.customAnswerHi}
              </p>
            </div>
          )}

          {/* Overall Summary, Current Dasha Impact & Live Gochar Synthesis */}
          <div className="obsidian-card rounded-2xl p-6 space-y-4">
            <div>
              <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
                {isEn ? 'Overall Chart & Future Summary' : 'समग्र कुंडली व भविष्य निष्कर्ष'}
              </h3>
              <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[var(--ak-text)]/95">
                {prediction.summaryHi}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[var(--ak-border)]">
              <div className="obsidian-surface-sub rounded-xl p-4">
                <h4 className="text-sm font-bold text-[var(--ak-gold)]">
                  {isEn ? 'Current Mahadasha / Antardasha Impact' : 'वर्तमान महादशा / अंतर्दशा का प्रभाव'}
                </h4>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[var(--ak-muted)]">
                  {prediction.currentDashaImpactHi}
                </p>
              </div>

              {prediction.transitHighlightsHi && (
                <div className="obsidian-surface-sub rounded-xl p-4">
                  <h4 className="text-sm font-bold text-[var(--ak-gold)]">
                    {isEn ? 'Live Gochar & Sade Sati Synthesis' : 'वर्तमान गोचर व साढ़ेसाती समन्वय'}
                  </h4>
                  <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[var(--ak-muted)]">
                    {prediction.transitHighlightsHi}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 6 Dedicated Future Topic Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {prediction.topics.map((topic, idx) => (
              <article
                key={topic.id || idx}
                className="obsidian-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-[var(--ak-text)]">
                        {topic.titleHi}
                      </h3>
                      <div className="mt-1 text-xs font-medium text-[var(--ak-gold)] tabular-nums">
                        {isEn ? 'Timeframe:' : 'संभावित समय:'} {topic.timeframeHi}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-semibold text-amber-300">
                        {topic.outlookHi}
                      </div>
                      {topic.confidenceLabelHi && (
                        <div className="text-[11px] text-[var(--ak-muted)] mt-0.5">
                          {topic.confidenceLabelHi}
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[var(--ak-text)]/90">
                    {topic.predictionHi}
                  </p>
                </div>

                <div className="space-y-2.5 pt-3.5 border-t border-[var(--ak-border)] text-xs leading-relaxed">
                  <div className="text-[var(--ak-muted)]">
                    <strong className="text-[var(--ak-gold-champagne)]">
                      {isEn ? 'Astrological Basis: ' : 'ज्योतिषीय आधार: '}
                    </strong>
                    {topic.astrologicalBasisHi}
                  </div>
                  {topic.cautionHi && (
                    <div className="text-amber-200/90 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-amber-300">
                          {isEn ? 'Caution: ' : 'सावधानी: '}
                        </strong>
                        {topic.cautionHi}
                      </span>
                    </div>
                  )}
                  <div className="text-[var(--ak-text)]/90 obsidian-surface-sub p-3 rounded-xl">
                    <strong className="text-[var(--ak-gold-champagne)]">
                      {isEn ? 'Actionable Advice: ' : 'सुझाव व उपाय: '}
                    </strong>
                    {topic.actionableAdviceHi}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
