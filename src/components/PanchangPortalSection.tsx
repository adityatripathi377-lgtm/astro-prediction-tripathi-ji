import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Download,
  ExternalLink,
  Flame,
  Globe,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { CURATED_CITIES } from '../data/indianCities';
import {
  CLIENT_MUHURAT_CATEGORIES,
  PANCHANG_AYANAMSA_OPTIONS,
  PANCHANG_TRADITION_OPTIONS,
} from '../data/panchangMeta';
import { fetchWithTimeout, formatApiErrorMessage } from '../lib/httpClient';
import { exportDomPagesToPdf } from '../lib/pdfExport';
import { calculateMonthlyPanchang } from '../lib/panchangEngine';
import { MonthlyPanchangPdfSheets, YearlyCalendarPdfSheets } from './PanchangPdfSheet';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';
import type {
  AyanamsaCode,
  BirthDetails,
  CalendarTradition,
  ChoghadiyaSlot,
  CityOption,
  GeminiGroundingResponse,
  KundliResult,
  MuhuratCategoryId,
  MuhuratDayResult,
  MuhuratSearchResponse,
  ObservanceConvention,
  PanchangFestivalItem,
  PanchangMonthSummary,
  PanchangReport,
  PanchangVerificationReport,
  SavedKundliProfile,
  YearlyCalendarData,
  YearlyCalendarEventEntry,
} from '../types/kundli';

export type PanchangPortalTab =
  | 'today'
  | 'complete'
  | 'calendar'
  | 'vrat'
  | 'festival'
  | 'muhurat'
  | 'personalized'
  | 'monthly'
  | 'yearly'
  | 'verification'
  | 'sources';

interface PanchangPortalSectionProps {
  kundli?: KundliResult | null;
  savedProfiles?: SavedKundliProfile[];
  language?: 'hi-IN' | 'en-IN';
  defaultAyanamsa?: AyanamsaCode;
  initialTab?: PanchangPortalTab;
}

const PORTAL_TABS: { id: PanchangPortalTab; hi: string; en: string }[] = [
  { id: 'today', hi: 'आज का पंचांग', en: "Today's Panchang" },
  { id: 'complete', hi: 'संपूर्ण पंचांग (27 अंग)', en: 'Complete Panchang' },
  { id: 'calendar', hi: 'हिंदू कैलेंडर (9 परंपरा)', en: 'Hindu Calendar' },
  { id: 'vrat', hi: 'व्रत कैलेंडर', en: 'Vrat Calendar' },
  { id: 'festival', hi: 'त्योहार कैलेंडर', en: 'Festival Calendar' },
  { id: 'muhurat', hi: 'मुहूर्त कैलकुलेटर (18)', en: 'Muhurat Calculator' },
  { id: 'personalized', hi: 'व्यक्तिगत मुहूर्त', en: 'Personalized Muhurat' },
  { id: 'monthly', hi: 'मासिक कैलेंडर + PDF', en: 'Monthly Calendar' },
  { id: 'yearly', hi: 'वार्षिक कैलेंडर + PDF', en: 'Yearly Calendar' },
  { id: 'verification', hi: 'पंचांग सत्यापन', en: 'Verification' },
  { id: 'sources', hi: 'संदर्भ व AI ग्राउंडिंग', en: 'Sources & Grounding' },
];

const MONTHS_HI = [
  'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
  'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर',
];
const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getLocalTodayIso(timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function addDaysIsoClient(dateIso: string, delta: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

function fmtLunar(raw: string | undefined, isEn: boolean): string {
  if (!raw) return '—';
  if (raw === 'चंद्रोदय नहीं') return isEn ? 'No Moonrise' : 'चंद्रोदय नहीं';
  if (raw === 'चंद्रास्त नहीं') return isEn ? 'No Moonset' : 'चंद्रास्त नहीं';
  return raw;
}

export const PanchangPortalSection: React.FC<PanchangPortalSectionProps> = ({
  kundli,
  savedProfiles = [],
  language = 'hi-IN',
  defaultAyanamsa = 'LAHIRI',
  initialTab = 'today',
}) => {
  const isEn = language.startsWith('en');

  const initialCity = kundli?.birthDetails.city || CURATED_CITIES[0];
  const initialToday = getLocalTodayIso(initialCity.timezone || 'Asia/Kolkata');
  const [initY, initM] = initialToday.split('-').map(Number);

  // Active 11-Module Tab
  const [activeTab, setActiveTab] = useState<PanchangPortalTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Module 9: Global Location, Regional Tradition, Observance & Ayanamsa Settings
  const [selectedCity, setSelectedCity] = useState<CityOption>(initialCity);
  const [tradition, setTradition] = useState<CalendarTradition>('north_purnimanta');
  const [observance, setObservance] = useState<ObservanceConvention>('smarta');
  const [ayanamsa, setAyanamsa] = useState<AyanamsaCode>(defaultAyanamsa);

  // City search + Custom coordinate editor
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<CityOption[]>([]);
  const [isSearchingCity, setIsSearchingCity] = useState(false);
  const [showCustomCoords, setShowCustomCoords] = useState(false);
  const [customLat, setCustomLat] = useState<string>(String(initialCity.latitude));
  const [customLon, setCustomLon] = useState<string>(String(initialCity.longitude));
  const [customName, setCustomName] = useState<string>(initialCity.nameEn);
  const [coordError, setCoordError] = useState<string | null>(null);

  // Selected Date & Month state
  const [selectedDateIso, setSelectedDateIso] = useState<string>(initialToday);
  const [year, setYear] = useState<number>(initY);
  const [month, setMonth] = useState<number>(initM);

  // Daily & Monthly Panchang Data
  const [dailyReport, setDailyReport] = useState<PanchangReport | null>(null);
  const [isDailyLoading, setIsDailyLoading] = useState(false);
  const [dailyError, setDailyError] = useState<string | null>(null);

  const [monthData, setMonthData] = useState<PanchangMonthSummary | null>(null);
  const [isMonthLoading, setIsMonthLoading] = useState(false);
  const [choghadiyaTab, setChoghadiyaTab] = useState<'day' | 'night'>('day');

  // Search / Filter inside Monthly, Vrat, Festival
  const [monthlyFestSearch, setMonthlyFestSearch] = useState('');
  const [vratFilter, setVratFilter] = useState<'all' | 'ekadashi' | 'pradosh' | 'shivaratri' | 'chaturthi' | 'purnima_amavasya'>('all');
  const [vratScope, setVratScope] = useState<'month' | 'year'>('year');
  const [festivalSearch, setFestivalSearch] = useState('');
  const [festivalCatFilter, setFestivalCatFilter] = useState<string>('all');

  // Yearly Calendar State (Module 7)
  const [yearlyMode, setYearlyMode] = useState<'civil' | 'hindu'>('civil');
  const [yearlyData, setYearlyData] = useState<YearlyCalendarData | null>(null);
  const [isYearlyLoading, setIsYearlyLoading] = useState(false);
  const [yearlyError, setYearlyError] = useState<string | null>(null);
  const [yearlySelectedMonthIdx, setYearlySelectedMonthIdx] = useState<number | null>(null);

  // PDF Export Refs & Status
  const monthlyPdfRefs = useRef<(HTMLDivElement | null)[]>([]);
  const yearlyPdfRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  // Module 5: General Muhurat Calculator State
  const [muhuratCat, setMuhuratCat] = useState<MuhuratCategoryId>('vivah');
  const [muhuratStart, setMuhuratStart] = useState<string>(initialToday);
  const [muhuratEnd, setMuhuratEnd] = useState<string>(addDaysIsoClient(initialToday, 30));
  const [muhuratRes, setMuhuratRes] = useState<MuhuratSearchResponse | null>(null);
  const [isMuhuratLoading, setIsMuhuratLoading] = useState(false);
  const [muhuratError, setMuhuratError] = useState<string | null>(null);
  const [showOnlyAuspicious, setShowOnlyAuspicious] = useState(false);

  // Module 6: Personalized Muhurat State
  const [persProfileId, setPersProfileId] = useState<string>(
    kundli ? '__active__' : savedProfiles[0]?.id || '__custom__'
  );
  const [persName, setPersName] = useState(kundli?.birthDetails.name || '');
  const [persDate, setPersDate] = useState(kundli?.birthDetails.date || '1995-05-15');
  const [persTime, setPersTime] = useState(kundli?.birthDetails.time || '09:30:00');
  const [persBirthCity, setPersBirthCity] = useState<CityOption>(
    kundli?.birthDetails.city || CURATED_CITIES[0]
  );
  const [persCat, setPersCat] = useState<MuhuratCategoryId>('griha_pravesh');
  const [persStart, setPersStart] = useState<string>(initialToday);
  const [persEnd, setPersEnd] = useState<string>(addDaysIsoClient(initialToday, 21));
  const [persRes, setPersRes] = useState<MuhuratSearchResponse | null>(null);
  const [isPersLoading, setIsPersLoading] = useState(false);
  const [persError, setPersError] = useState<string | null>(null);

  // Module 10: Verification State
  const [verifyReport, setVerifyReport] = useState<PanchangVerificationReport | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Module 8: Gemini Search Grounding State
  const [groundingQuery, setGroundingQuery] = useState('');
  const [groundingCtx, setGroundingCtx] = useState<'festival' | 'muhurat' | 'calendar' | 'general'>('festival');
  const [groundingResult, setGroundingResult] = useState<GeminiGroundingResponse | null>(null);
  const [isGroundingLoading, setIsGroundingLoading] = useState(false);
  const [groundingError, setGroundingError] = useState<string | null>(null);

  useEffect(() => {
    setAyanamsa(defaultAyanamsa);
  }, [defaultAyanamsa]);

  // Global city search via /api/cities + curated local match
  useEffect(() => {
    const q = cityQuery.trim();
    if (q.length < 2) {
      setCityResults([]);
      return;
    }
    const qLower = q.toLowerCase();
    const localMatches = CURATED_CITIES.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(qLower) ||
        c.nameHi.toLowerCase().includes(qLower) ||
        c.stateOrCountry.toLowerCase().includes(qLower)
    ).slice(0, 6);
    setCityResults(localMatches);

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearchingCity(true);
      try {
        const res = await fetchWithTimeout(`/api/cities?q=${encodeURIComponent(q)}`, {
          timeoutMs: 8_000,
        });
        if (res.ok && !cancelled) {
          const payload = (await res.json()) as { cities?: CityOption[] };
          const remote = Array.isArray(payload.cities) ? payload.cities : [];
          const combined = [...localMatches];
          for (const item of remote) {
            if (
              !combined.some(
                (ex) =>
                  ex.id === item.id ||
                  (Math.abs(ex.latitude - item.latitude) < 0.05 &&
                    Math.abs(ex.longitude - item.longitude) < 0.05)
              )
            ) {
              combined.push(item);
            }
          }
          setCityResults(combined.slice(0, 8));
        }
      } catch {
        // retain local matches
      } finally {
        if (!cancelled) setIsSearchingCity(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cityQuery]);

  // Fetch Exact Daily Panchang whenever date/city/ayanamsa/tradition/observance changes
  useEffect(() => {
    let cancelled = false;
    const loadDaily = async () => {
      setIsDailyLoading(true);
      setDailyError(null);
      try {
        const res = await fetchWithTimeout('/api/panchang', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            date: selectedDateIso,
            city: selectedCity,
            ayanamsa,
            tradition,
            observance,
          }),
          timeoutMs: 12_000,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'पंचांग गणना में त्रुटि हुई।');
        }
        if (!cancelled) {
          setDailyReport(data as PanchangReport);
        }
      } catch (err) {
        if (!cancelled) {
          setDailyError(
            formatApiErrorMessage(err, isEn, 'दैनिक पंचांग लोड करने में समस्या आई।')
          );
        }
      } finally {
        if (!cancelled) setIsDailyLoading(false);
      }
    };
    void loadDaily();
    return () => {
      cancelled = true;
    };
  }, [selectedDateIso, selectedCity, ayanamsa, tradition, observance, isEn]);

  // Fetch Monthly Panchang whenever year/month/city/ayanamsa/tradition/observance changes
  useEffect(() => {
    let cancelled = false;
    const loadMonth = async () => {
      setIsMonthLoading(true);
      try {
        const res = await fetchWithTimeout('/api/panchang/month', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            year,
            month,
            city: selectedCity,
            ayanamsa,
            tradition,
            observance,
          }),
          timeoutMs: 16_000,
        });
        if (res.ok) {
          const data = (await res.json()) as PanchangMonthSummary;
          if (!cancelled && Array.isArray(data?.days) && data.days.length > 0) {
            setMonthData(data);
            setIsMonthLoading(false);
            return;
          }
        }
      } catch {
        // Fallback for offline browsing
      }
      if (!cancelled) {
        setMonthData(calculateMonthlyPanchang({ year, month, city: selectedCity }));
        setIsMonthLoading(false);
      }
    };
    void loadMonth();
    return () => {
      cancelled = true;
    };
  }, [year, month, selectedCity, ayanamsa, tradition, observance]);

  // Load Yearly Calendar whenever needed (yearly, vrat, festival tabs)
  const loadYearlyCalendar = useCallback(async () => {
    setIsYearlyLoading(true);
    setYearlyError(null);
    try {
      const res = await fetchWithTimeout('/api/panchang/year', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year,
          mode: yearlyMode,
          city: selectedCity,
          ayanamsa,
          tradition,
          observance,
        }),
        timeoutMs: 28_000,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'वार्षिक पंचांग गणना में त्रुटि हुई।');
      }
      setYearlyData(data as YearlyCalendarData);
    } catch (err) {
      setYearlyError(
        formatApiErrorMessage(err, isEn, 'वार्षिक कैलेंडर लोड करने में समस्या आई।')
      );
    } finally {
      setIsYearlyLoading(false);
    }
  }, [year, yearlyMode, selectedCity, ayanamsa, tradition, observance, isEn]);

  useEffect(() => {
    if (activeTab === 'yearly' || activeTab === 'vrat' || activeTab === 'festival') {
      void loadYearlyCalendar();
    }
  }, [activeTab, loadYearlyCalendar]);

  // Auto-run Verification Suite when opening Verification tab for the first time
  const runVerification = useCallback(async () => {
    setIsVerifying(true);
    setVerifyError(null);
    try {
      const res = await fetchWithTimeout('/api/panchang/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: selectedDateIso }),
        timeoutMs: 25_000,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'सत्यापन चलाने में त्रुटि हुई।');
      }
      setVerifyReport(data as PanchangVerificationReport);
    } catch (err) {
      setVerifyError(
        formatApiErrorMessage(err, isEn, 'पंचांग सत्यापन सूट चलाने में समस्या आई।')
      );
    } finally {
      setIsVerifying(false);
    }
  }, [selectedDateIso, isEn]);

  useEffect(() => {
    if (activeTab === 'verification' && !verifyReport && !isVerifying) {
      void runVerification();
    }
  }, [activeTab, verifyReport, isVerifying, runVerification]);

  // Apply custom lat/lon
  const handleApplyCustomCoords = async (e: React.FormEvent) => {
    e.preventDefault();
    setCoordError(null);
    const lat = Number(customLat);
    const lon = Number(customLon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setCoordError(isEn ? 'Latitude must be between -90 and +90.' : 'अक्षांश -90 से +90 के बीच होना चाहिए।');
      return;
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      setCoordError(isEn ? 'Longitude must be between -180 and +180.' : 'देशांतर -180 से +180 के बीच होना चाहिए।');
      return;
    }

    let resolvedTz = selectedCity.timezone || 'Asia/Kolkata';
    try {
      const res = await fetchWithTimeout(`/api/panchang/timezone?lat=${lat}&lon=${lon}`, {
        timeoutMs: 6_000,
      });
      if (res.ok) {
        const data = (await res.json()) as { timezone?: string };
        if (data.timezone) resolvedTz = data.timezone;
      }
    } catch {
      // keep existing fallback
    }

    const label = customName.trim() || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
    setSelectedCity({
      id: `custom-${lat.toFixed(3)}-${lon.toFixed(3)}`,
      nameHi: label,
      nameEn: label,
      stateOrCountry: isEn ? 'Custom Coordinates' : 'कस्टम निर्देशांक',
      latitude: Number(lat.toFixed(4)),
      longitude: Number(lon.toFixed(4)),
      timezone: resolvedTz,
    });
    setShowCustomCoords(false);
  };

  // Helper to jump to a specific date & open its complete Panchang
  const jumpToDateAndInspect = (dateIso: string, targetTab?: PanchangPortalTab) => {
    const [y, m] = dateIso.split('-').map(Number);
    setSelectedDateIso(dateIso);
    if (y >= 1950 && y <= 2050) setYear(y);
    if (m >= 1 && m <= 12) setMonth(m);
    if (targetTab) setActiveTab(targetTab);
  };

  const todayIsoInCity = useMemo(
    () => getLocalTodayIso(selectedCity.timezone || 'Asia/Kolkata'),
    [selectedCity.timezone]
  );

  // Selected day full details: prefer exact /api/panchang result when matching dateIso, else monthData day
  const activeDayDetail: PanchangReport | null = useMemo(() => {
    if (dailyReport && dailyReport.dateIso === selectedDateIso) return dailyReport;
    return monthData?.days.find((d) => d.dateIso === selectedDateIso) || dailyReport || monthData?.days[0] || null;
  }, [dailyReport, monthData, selectedDateIso]);

  const leadingEmptyDays = useMemo(() => {
    const firstUtc = new Date(Date.UTC(year, month - 1, 1));
    return firstUtc.getUTCDay();
  }, [year, month]);

  // Search Muhurat (Module 5)
  const handleSearchGeneralMuhurat = async () => {
    setIsMuhuratLoading(true);
    setMuhuratError(null);
    try {
      const res = await fetchWithTimeout('/api/muhurat/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId: muhuratCat,
          startDate: muhuratStart,
          endDate: muhuratEnd,
          city: selectedCity,
          ayanamsa,
        }),
        timeoutMs: 25_000,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'मुहूर्त खोज में त्रुटि हुई।');
      }
      setMuhuratRes(data as MuhuratSearchResponse);
    } catch (err) {
      setMuhuratError(
        formatApiErrorMessage(err, isEn, 'मुहूर्त गणना में समस्या आई।')
      );
    } finally {
      setIsMuhuratLoading(false);
    }
  };

  // Search Personalized Muhurat (Module 6)
  const handleSearchPersonalizedMuhurat = async (e: React.FormEvent) => {
    e.preventDefault();
    setPersError(null);

    let resolvedBirth: BirthDetails | null = null;
    if (persProfileId === '__active__' && kundli) {
      resolvedBirth = kundli.birthDetails;
    } else if (persProfileId !== '__custom__') {
      const found = savedProfiles.find((p) => p.id === persProfileId);
      if (found) resolvedBirth = found.birthDetails;
    }

    if (!resolvedBirth) {
      if (!persName.trim()) {
        setPersError(isEn ? 'Please enter your name.' : 'कृपया नाम दर्ज करें।');
        return;
      }
      resolvedBirth = {
        name: persName.trim(),
        date: persDate,
        time: persTime.length === 5 ? `${persTime}:00` : persTime,
        city: persBirthCity,
        settings: { ayanamsa, nodeType: 'MEAN', houseSystem: 'W' },
      };
    }

    setIsPersLoading(true);
    try {
      const res = await fetchWithTimeout('/api/muhurat/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId: persCat,
          startDate: persStart,
          endDate: persEnd,
          city: selectedCity,
          ayanamsa,
          birthDetails: resolvedBirth,
        }),
        timeoutMs: 25_000,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'व्यक्तिगत मुहूर्त गणना में त्रुटि हुई।');
      }
      setPersRes(data as MuhuratSearchResponse);
    } catch (err) {
      setPersError(
        formatApiErrorMessage(err, isEn, 'व्यक्तिगत मुहूर्त गणना में समस्या आई।')
      );
    } finally {
      setIsPersLoading(false);
    }
  };

  // Gemini Search Grounding Query (Module 8)
  const handleAskGrounding = async (overrideQuestion?: string) => {
    const q = (overrideQuestion ?? groundingQuery).trim();
    if (!q) return;
    if (overrideQuestion) setGroundingQuery(overrideQuestion);
    setIsGroundingLoading(true);
    setGroundingError(null);
    try {
      const res = await fetchWithTimeout('/api/panchang/grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          date: selectedDateIso,
          city: selectedCity,
          ayanamsa,
          tradition,
          observance,
          language: isEn ? 'en' : 'hi',
          contextType: groundingCtx,
        }),
        timeoutMs: 24_000,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'संदर्भ सत्यापन में त्रुटि हुई।');
      }
      setGroundingResult(data as GeminiGroundingResponse);
    } catch (err) {
      setGroundingError(
        formatApiErrorMessage(err, isEn, 'Google Search Grounding सेवा अभी उपलब्ध नहीं है।')
      );
    } finally {
      setIsGroundingLoading(false);
    }
  };

  // Download Monthly PDF
  const handleDownloadMonthlyPdf = async () => {
    if (!monthData) return;
    setIsExportingPdf(true);
    setPdfNotice(null);
    try {
      const els = monthlyPdfRefs.current.filter((e): e is HTMLDivElement => e !== null);
      await exportDomPagesToPdf(
        els,
        `Apni_Kundli_Panchang_${monthData.year}_${String(monthData.month).padStart(2, '0')}`
      );
      setPdfNotice(isEn ? 'Monthly Panchang PDF downloaded.' : 'मासिक पंचांग PDF डाउनलोड हो गई।');
    } catch (err) {
      setPdfNotice(formatApiErrorMessage(err, isEn, 'PDF बनाने में त्रुटि हुई।'));
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Download Yearly PDF
  const handleDownloadYearlyPdf = async () => {
    if (!yearlyData) return;
    setIsExportingPdf(true);
    setPdfNotice(null);
    try {
      const els = yearlyPdfRefs.current.filter((e): e is HTMLDivElement => e !== null);
      await exportDomPagesToPdf(
        els,
        `Apni_Kundli_Hindu_Calendar_${yearlyData.year}_${yearlyData.mode}`
      );
      setPdfNotice(isEn ? 'Annual Calendar PDF downloaded.' : 'वार्षिक कैलेंडर PDF डाउनलोड हो गई।');
    } catch (err) {
      setPdfNotice(formatApiErrorMessage(err, isEn, 'वार्षिक PDF बनाने में त्रुटि हुई।'));
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Filtered Vrats for Tab 4
  const filteredVrats: YearlyCalendarEventEntry[] = useMemo(() => {
    const sourceEvents: YearlyCalendarEventEntry[] =
      vratScope === 'month' && monthData
        ? monthData.days.flatMap((d) =>
            (d.festivals || []).map((f) => ({
              dateIso: d.dateIso,
              varaHi: d.varaHi,
              varaEn: d.varaEn,
              hinduMonthHi: d.hinduMonthHi || '',
              hinduMonthEn: d.hinduMonthEn || '',
              tithiNameHi: d.tithiNameHi,
              tithiNameEn: d.tithiNameEn,
              pakshaHi: d.pakshaHi,
              nakshatraNameHi: d.nakshatraNameHi,
              sunriseLocal: d.sunriseLocal,
              festival: f,
            }))
          )
        : yearlyData?.events || [];

    return sourceEvents.filter(({ festival }) => {
      const isVratLike =
        festival.type === 'ekadashi' ||
        festival.type === 'vrat' ||
        festival.type === 'purnima' ||
        festival.type === 'amavasya' ||
        festival.category === 'shivaratri';
      if (!isVratLike) return false;
      if (vratFilter === 'all') return true;
      if (vratFilter === 'ekadashi') return festival.category === 'ekadashi';
      if (vratFilter === 'pradosh') return festival.category === 'pradosh';
      if (vratFilter === 'shivaratri') return festival.category === 'shivaratri';
      if (vratFilter === 'chaturthi') return festival.category === 'chaturthi';
      if (vratFilter === 'purnima_amavasya') {
        return festival.category === 'purnima' || festival.category === 'amavasya';
      }
      return true;
    });
  }, [vratScope, monthData, yearlyData, vratFilter]);

  // Filtered Festivals for Tab 5
  const filteredFestivals: YearlyCalendarEventEntry[] = useMemo(() => {
    const q = festivalSearch.trim().toLowerCase();
    const events = yearlyData?.events || [];
    return events.filter(({ dateIso, festival }) => {
      if (festivalCatFilter !== 'all') {
        if (festivalCatFilter === 'major' && festival.category !== 'major_festival') return false;
        if (festivalCatFilter === 'navratri' && festival.category !== 'navratri') return false;
        if (festivalCatFilter === 'sankranti' && festival.category !== 'sankranti') return false;
        if (festivalCatFilter === 'ekadashi' && festival.category !== 'ekadashi') return false;
        if (festivalCatFilter === 'regional' && !festival.regionalTraditions?.length) return false;
      } else {
        // Show all major, navratri, sankranti, regional, major vrats (exclude generic monthly repeats unless searched)
        if (!q && (festival.id === 'pradosh-12' || festival.id === 'pradosh-27' || festival.id === 'vinayaka-chaturthi' || festival.id === 'sankashti-chaturthi' || festival.id === 'masik-shivaratri')) {
          return false;
        }
      }
      if (!q) return true;
      return (
        festival.nameHi.toLowerCase().includes(q) ||
        festival.nameEn.toLowerCase().includes(q) ||
        dateIso.includes(q) ||
        (festival.reasonHi || '').toLowerCase().includes(q)
      );
    });
  }, [yearlyData, festivalSearch, festivalCatFilter]);

  const yearOptions = useMemo(() => {
    const arr: number[] = [];
    for (let y = 1950; y <= 2050; y++) arr.push(y);
    return arr;
  }, []);

  const activeChoghadiyas: ChoghadiyaSlot[] =
    choghadiyaTab === 'day'
      ? activeDayDetail?.dayChoghadiya || []
      : activeDayDetail?.nightChoghadiya || [];

  // Shared Date-Detail Panel used in Today, Complete, and Monthly views
  const renderFiveAngasAndRiseSet = (day: PanchangReport) => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
        <div className="obsidian-surface-sub rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[var(--ak-muted)]">
            <Sunrise className="w-3.5 h-3.5 text-amber-300" />
            <span>{isEn ? 'Sunrise' : 'सूर्योदय'}</span>
          </div>
          <div className="mt-1 font-bold text-[var(--ak-text)]">{day.sunriseLocal}</div>
          <div className="mt-0.5 text-[11px] text-[var(--ak-muted)]">
            {isEn ? 'Day:' : 'दिनमान:'} {day.dayDuration || '—'}
          </div>
        </div>
        <div className="obsidian-surface-sub rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[var(--ak-muted)]">
            <Sunset className="w-3.5 h-3.5 text-amber-400" />
            <span>{isEn ? 'Sunset' : 'सूर्यास्त'}</span>
          </div>
          <div className="mt-1 font-bold text-[var(--ak-text)]">{day.sunsetLocal}</div>
          <div className="mt-0.5 text-[11px] text-[var(--ak-muted)]">
            {isEn ? 'Night:' : 'रात्रिमान:'} {day.nightDuration || '—'}
          </div>
        </div>
        <div className="obsidian-surface-sub rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[var(--ak-muted)]">
            <Moon className="w-3.5 h-3.5 text-indigo-300" />
            <span>{isEn ? 'Moonrise' : 'चंद्रोदय'}</span>
          </div>
          <div className="mt-1 font-bold text-[var(--ak-text)]">
            {fmtLunar(day.moonriseLocal, isEn)}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--ak-muted)]">{day.moonRashiHi}</div>
        </div>
        <div className="obsidian-surface-sub rounded-xl p-3">
          <div className="flex items-center gap-1.5 text-[var(--ak-muted)]">
            <Moon className="w-3.5 h-3.5 text-[var(--ak-muted)]" />
            <span>{isEn ? 'Moonset' : 'चंद्रास्त'}</span>
          </div>
          <div className="mt-1 font-bold text-[var(--ak-text)]">
            {fmtLunar(day.moonsetLocal, isEn)}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--ak-muted)]">{day.sunRashiHi}</div>
        </div>
      </div>

      {day.tithiAnomalyNoteHi && (
        <div className="rounded-xl p-3 border border-amber-500/40 bg-amber-950/20 text-xs text-amber-200">
          <strong className="text-[var(--ak-gold-champagne)]">
            {isEn ? 'Tithi Note: ' : 'तिथि विशेष सूचना: '}
          </strong>
          {isEn ? day.tithiAnomalyNoteEn : day.tithiAnomalyNoteHi}
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12 space-y-6">
      {/* ================================================================= */}
      {/* GLOBAL PANCHANG CONTROLS & MODULE 9 LOCATION / TRADITION HEADER  */}
      {/* ================================================================= */}
      <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[var(--ak-border)]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
              <CalendarIcon className="w-4 h-4" />
              <span>
                {isEn
                  ? 'SWISS EPHEMERIS · DRIK GANITA HINDU PANCHANG & MUHURAT PLATFORM'
                  : 'SWISS EPHEMERIS · दृक् गणित हिंदू पंचांग, व्रत, त्योहार एवं मुहूर्त मंच'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--ak-gold-champagne)]">
              {isEn
                ? 'Vedic Panchang, Calendar & Muhurat System'
                : 'संपूर्ण हिंदू पंचांग, कैलेंडर एवं मुहूर्त प्रणाली'}
            </h1>
          </div>

          {activeDayDetail && (
            <div className="obsidian-surface-sub rounded-xl px-4 py-2.5 text-xs shrink-0 tabular-nums space-y-0.5">
              <div className="font-bold text-[var(--ak-gold-champagne)]">
                {activeDayDetail.locationNameHi} ({activeDayDetail.timezone})
              </div>
              <div className="text-[var(--ak-muted)]">
                {activeDayDetail.calculationSource || 'Swiss Ephemeris'} · {activeDayDetail.latitude?.toFixed(2)}°N, {activeDayDetail.longitude?.toFixed(2)}°E
              </div>
              <div className="text-[11px] text-[var(--ak-muted)]">
                {isEn ? 'Updated:' : 'गणना:'} {activeDayDetail.lastCalculatedIso?.slice(0, 19).replace('T', ' ') || 'Live'} UTC
              </div>
            </div>
          )}
        </div>

        {/* Location, Date, 9 Traditions, Smarta/Vaishnava & Ayanamsa Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          {/* Date Picker + Today Button */}
          <div className="lg:col-span-3 space-y-1">
            <label htmlFor="portal-date-input" className="block text-xs font-semibold text-[var(--ak-gold)]">
              {isEn ? 'Active Date' : 'दिनांक चुनें'}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="portal-date-input"
                type="date"
                value={selectedDateIso}
                onChange={(e) => {
                  if (e.target.value) jumpToDateAndInspect(e.target.value);
                }}
                className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs sm:text-sm text-[var(--ak-text)] tabular-nums focus:outline-none focus:border-[var(--ak-gold)]"
              />
              <button
                type="button"
                onClick={() => jumpToDateAndInspect(todayIsoInCity)}
                className="min-h-[42px] px-3 rounded-xl obsidian-btn-gold text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
              >
                {isEn ? 'Today' : 'आज'}
              </button>
            </div>
          </div>

          {/* City Dropdown + Global Search + Custom Coords Toggle */}
          <div className="lg:col-span-4 space-y-1 relative">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="portal-city-select" className="flex items-center gap-1 text-xs font-semibold text-[var(--ak-gold)]">
                <MapPin className="w-3.5 h-3.5" />
                <span>{isEn ? 'Location' : 'स्थान (शहर / देश)'}</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setCustomLat(String(selectedCity.latitude));
                  setCustomLon(String(selectedCity.longitude));
                  setCustomName(selectedCity.nameEn);
                  setShowCustomCoords((v) => !v);
                }}
                className="text-[11px] font-semibold text-[var(--ak-gold-champagne)] underline cursor-pointer whitespace-nowrap"
              >
                {isEn ? 'Custom Lat/Lon' : 'कस्टम अक्षांश/देशांतर'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                id="portal-city-select"
                value={selectedCity.id}
                onChange={(e) => {
                  const found =
                    CURATED_CITIES.find((c) => c.id === e.target.value) ||
                    (kundli?.birthDetails.city.id === e.target.value ? kundli.birthDetails.city : null);
                  if (found) setSelectedCity(found);
                }}
                className="w-full min-h-[42px] px-2.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)]"
              >
                {!CURATED_CITIES.some((c) => c.id === selectedCity.id) && (
                  <option value={selectedCity.id}>
                    {selectedCity.nameHi} ({selectedCity.timezone})
                  </option>
                )}
                {CURATED_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameHi} ({c.nameEn})
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--ak-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={isEn ? 'Search any city...' : 'कोई शहर खोजें...'}
                  aria-label={isEn ? 'Search global city' : 'विश्व का कोई शहर खोजें'}
                  className="w-full min-h-[42px] pl-8 pr-2.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] placeholder:text-[var(--ak-muted)]/70 focus:outline-none focus:border-[var(--ak-gold)]"
                />
                {cityQuery.trim().length >= 2 && (
                  <div className="absolute left-0 right-0 top-[46px] z-30 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-gold)]/50 shadow-2xl max-h-56 overflow-y-auto">
                    {isSearchingCity && cityResults.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-[var(--ak-muted)]">
                        {isEn ? 'Searching...' : 'खोज जारी है...'}
                      </div>
                    ) : cityResults.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-[var(--ak-muted)]">
                        {isEn ? 'No match found' : 'कोई शहर नहीं मिला'}
                      </div>
                    ) : (
                      cityResults.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedCity(c);
                            setCityQuery('');
                            setCityResults([]);
                          }}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-[var(--ak-card-elevated)] border-b border-[var(--ak-border)]/40 last:border-b-0 cursor-pointer"
                        >
                          <div className="font-semibold text-[var(--ak-gold-champagne)]">
                            {c.nameHi !== c.nameEn ? `${c.nameHi} (${c.nameEn})` : c.nameEn}
                          </div>
                          <div className="text-[11px] text-[var(--ak-muted)] truncate">
                            {c.stateOrCountry} · {c.timezone}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 9 Regional Traditions Selector */}
          <div className="lg:col-span-3 space-y-1">
            <label htmlFor="portal-tradition" className="flex items-center gap-1 text-xs font-semibold text-[var(--ak-gold)]">
              <Globe className="w-3.5 h-3.5" />
              <span>{isEn ? 'Regional Calendar' : 'क्षेत्रीय पंचांग परंपरा'}</span>
            </label>
            <select
              id="portal-tradition"
              value={tradition}
              onChange={(e) => setTradition(e.target.value as CalendarTradition)}
              className="w-full min-h-[42px] px-2.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)]"
            >
              {PANCHANG_TRADITION_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {isEn ? t.en : t.hi}
                </option>
              ))}
            </select>
          </div>

          {/* Observance (Smarta vs Vaishnava) & Ayanamsa */}
          <div className="lg:col-span-2 space-y-1">
            <label htmlFor="portal-observance" className="flex items-center gap-1 text-xs font-semibold text-[var(--ak-gold)]">
              <Compass className="w-3.5 h-3.5" />
              <span>{isEn ? 'Vrat Rule' : 'व्रत परंपरा'}</span>
            </label>
            <select
              id="portal-observance"
              value={observance}
              onChange={(e) => setObservance(e.target.value as ObservanceConvention)}
              className="w-full min-h-[42px] px-2.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)]"
            >
              <option value="smarta">{isEn ? 'Smarta (Udaya)' : 'स्मार्त (उदया नियम)'}</option>
              <option value="vaishnava">{isEn ? 'Vaishnava (Arunodaya)' : 'वैष्णव (अरुणोदय-शुद्ध)'}</option>
            </select>
          </div>
        </div>

        {/* Optional Custom Lat/Lon Drawer */}
        {showCustomCoords && (
          <form
            onSubmit={(e) => void handleApplyCustomCoords(e)}
            className="obsidian-surface-sub rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-[11px] font-semibold text-[var(--ak-gold)] mb-1">
                {isEn ? 'Place Label' : 'स्थान नाम'}
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full min-h-[38px] px-3 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--ak-gold)] mb-1">
                {isEn ? 'Latitude (-90..90)' : 'अक्षांश (Latitude)'}
              </label>
              <input
                type="number"
                step="0.0001"
                value={customLat}
                onChange={(e) => setCustomLat(e.target.value)}
                className="w-full min-h-[38px] px-3 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--ak-gold)] mb-1">
                {isEn ? 'Longitude (-180..180)' : 'देशांतर (Longitude)'}
              </label>
              <input
                type="number"
                step="0.0001"
                value={customLon}
                onChange={(e) => setCustomLon(e.target.value)}
                className="w-full min-h-[38px] px-3 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] tabular-nums"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 min-h-[38px] px-3 rounded-lg obsidian-btn-gold text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {isEn ? 'Apply Coords' : 'निर्देशांक लागू करें'}
              </button>
              <button
                type="button"
                onClick={() => setShowCustomCoords(false)}
                className="min-h-[38px] px-3 rounded-lg obsidian-btn-outline text-xs cursor-pointer"
              >
                {isEn ? 'Cancel' : 'रद्द'}
              </button>
            </div>
            {coordError && (
              <div className="sm:col-span-4 text-xs text-red-300">{coordError}</div>
            )}
          </form>
        )}

        {/* Secondary Ayanamsa & Convention Line */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ak-muted)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--ak-gold-champagne)]">
              {isEn ? 'Ayanamsa:' : 'अयनांश:'}
            </span>
            <select
              aria-label={isEn ? 'Select Ayanamsa' : 'अयनांश चुनें'}
              value={ayanamsa}
              onChange={(e) => setAyanamsa(e.target.value as AyanamsaCode)}
              className="px-2.5 py-1 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)]"
            >
              {PANCHANG_AYANAMSA_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {isEn ? opt.en : opt.hi}
                </option>
              ))}
            </select>
            {activeDayDetail?.ayanamsaFormatted && (
              <span className="tabular-nums">({activeDayDetail.ayanamsaFormatted})</span>
            )}
          </div>
          <div>
            {activeDayDetail
              ? isEn
                ? activeDayDetail.conventionNoteEn
                : activeDayDetail.conventionNoteHi
              : ''}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 11-SECTION SINGLE-LINE HORIZONTAL TAB BAR                         */}
      {/* ================================================================= */}
      <nav
        aria-label={isEn ? 'Panchang & Muhurat Sections' : 'पंचांग एवं मुहूर्त अनुभाग'}
        className="flex items-center gap-2 overflow-x-auto pb-1.5"
      >
        {PORTAL_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'obsidian-btn-gold'
                  : 'obsidian-btn-outline text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
              }`}
            >
              {isEn ? t.en : t.hi}
            </button>
          );
        })}
      </nav>

      {dailyError && (
        <div role="alert" className="rounded-xl p-4 bg-red-950/60 border border-red-500/40 text-xs sm:text-sm text-red-200">
          {dailyError}
        </div>
      )}

      {pdfNotice && (
        <div className="rounded-xl p-3.5 obsidian-surface-sub border border-[var(--ak-gold)]/40 text-xs sm:text-sm text-[var(--ak-gold-champagne)]">
          {pdfNotice}
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 1: TODAY'S PANCHANG                                          */}
      {/* ================================================================= */}
      {activeTab === 'today' && activeDayDetail && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--ak-border)]">
              <div>
                <div className="text-xs font-semibold text-[var(--ak-gold)] tabular-nums">
                  {activeDayDetail.dateIso} · {isEn ? activeDayDetail.varaEn : activeDayDetail.varaHi} ·{' '}
                  {isEn ? activeDayDetail.hinduMonthEn : activeDayDetail.hinduMonthHi} ({isEn ? activeDayDetail.pakshaEn : activeDayDetail.pakshaHi})
                </div>
                <h2 className="mt-1 text-2xl font-display font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? activeDayDetail.tithiNameEn : activeDayDetail.tithiNameHi}
                </h2>
                <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                  {isEn
                    ? `Vikram Samvat ${activeDayDetail.vikramSamvat || '—'} · Shaka ${activeDayDetail.shakaSamvat || '—'} · Samvatsara: ${activeDayDetail.samvatsaraEn || '—'}`
                    : `विक्रम संवत् ${activeDayDetail.vikramSamvat || '—'} · शक संवत् ${activeDayDetail.shakaSamvat || '—'} · संवत्सर: ${activeDayDetail.samvatsaraHi || '—'}`}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isDailyLoading && <RefreshCw className="w-4 h-4 animate-spin text-[var(--ak-gold)]" />}
                <button
                  type="button"
                  onClick={() => jumpToDateAndInspect(addDaysIsoClient(selectedDateIso, -1))}
                  aria-label={isEn ? 'Previous Day' : 'पिछला दिन'}
                  className="min-h-[38px] min-w-[38px] rounded-lg obsidian-btn-outline flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => jumpToDateAndInspect(addDaysIsoClient(selectedDateIso, 1))}
                  aria-label={isEn ? 'Next Day' : 'अगला दिन'}
                  className="min-h-[38px] min-w-[38px] rounded-lg obsidian-btn-outline flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('complete')}
                  className="min-h-[38px] px-3 rounded-lg obsidian-btn-outline text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {isEn ? 'All 27 Elements →' : 'सभी 27 अंग →'}
                </button>
              </div>
            </div>

            {/* 5 Core Angas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs tabular-nums">
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Tithi' : 'तिथि'}</div>
                <div className="mt-1 text-base font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? activeDayDetail.tithiNameEn : activeDayDetail.tithiNameHi}
                </div>
                <div className="mt-1 text-[11px] text-[var(--ak-muted)]">
                  {activeDayDetail.tithiStartTimeLocal} → {activeDayDetail.tithiEndTimeLocal}
                </div>
              </div>

              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Nakshatra & Pada' : 'नक्षत्र व चरण'}</div>
                <div className="mt-1 text-base font-bold text-[var(--ak-text)]">
                  {isEn ? activeDayDetail.nakshatraNameEn : activeDayDetail.nakshatraNameHi} ({activeDayDetail.nakshatraPada})
                </div>
                <div className="mt-1 text-[11px] text-[var(--ak-muted)]">
                  {activeDayDetail.nakshatraEndTimeLocal ? `${isEn ? 'Ends' : 'समाप्ति'}: ${activeDayDetail.nakshatraEndTimeLocal}` : ''}
                </div>
              </div>

              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Nitya Yoga' : 'नित्य योग'}</div>
                <div className="mt-1 text-base font-bold text-[var(--ak-text)]">
                  {isEn ? activeDayDetail.yogaNameEn : activeDayDetail.yogaNameHi}
                </div>
                <div className="mt-1 text-[11px] text-[var(--ak-muted)]">
                  {activeDayDetail.yogaEndTimeLocal ? `${isEn ? 'Ends' : 'समाप्ति'}: ${activeDayDetail.yogaEndTimeLocal}` : ''}
                </div>
              </div>

              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Karana' : 'करण'}</div>
                <div className="mt-1 text-base font-bold text-[var(--ak-text)]">
                  {isEn ? activeDayDetail.karanaNameEn : activeDayDetail.karanaNameHi}
                </div>
                <div className="mt-1 text-[11px] text-[var(--ak-muted)]">
                  {activeDayDetail.karanaEndTimeLocal ? `${isEn ? 'Ends' : 'समाप्ति'}: ${activeDayDetail.karanaEndTimeLocal}` : ''}
                </div>
              </div>

              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Abhijit & Rahu Kaal' : 'अभिजीत एवं राहुकाल'}</div>
                <div className="mt-1 font-bold text-emerald-400 text-xs">
                  {activeDayDetail.abhijitMuhurat}
                </div>
                <div className="mt-1 font-bold text-amber-400 text-xs">
                  {isEn ? 'Rahu:' : 'राहु:'} {activeDayDetail.rahuKaal}
                </div>
              </div>
            </div>

            {renderFiveAngasAndRiseSet(activeDayDetail)}

            {/* Festivals & Alerts on this day */}
            {activeDayDetail.festivals && activeDayDetail.festivals.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--ak-gold)] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Festivals & Vrats on This Date' : 'आज के प्रमुख व्रत एवं पर्व'}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeDayDetail.festivals.map((f) => (
                    <div key={f.id} className="obsidian-surface-sub rounded-xl p-3.5 border border-[var(--ak-gold)]/30 space-y-1">
                      <div className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                        {isEn ? f.nameEn : f.nameHi}
                      </div>
                      <div className="text-xs text-[var(--ak-text)]">
                        {isEn ? f.descriptionEn : f.descriptionHi}
                      </div>
                      {(f.reasonHi || f.reasonEn) && (
                        <div className="text-[11px] text-[var(--ak-muted)]">
                          <strong>{isEn ? 'Selection Rule:' : 'तिथि निर्णय:'}</strong>{' '}
                          {isEn ? f.reasonEn : f.reasonHi}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Panchak / Bhadra / Ganda Moola Status Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {activeDayDetail.panchak && (
                <div className="obsidian-surface-sub rounded-xl p-3.5 space-y-1">
                  <div className="font-bold text-[var(--ak-gold-champagne)]">
                    {isEn ? 'Panchak Status:' : 'पंचक स्थिति:'}{' '}
                    <span className={activeDayDetail.panchak.active ? 'text-amber-400' : 'text-emerald-400'}>
                      {isEn ? activeDayDetail.panchak.typeEn : activeDayDetail.panchak.typeHi}
                    </span>
                  </div>
                  <div className="text-[var(--ak-muted)]">
                    {isEn ? activeDayDetail.panchak.noteEn : activeDayDetail.panchak.noteHi}
                  </div>
                </div>
              )}
              {activeDayDetail.bhadra && (
                <div className="obsidian-surface-sub rounded-xl p-3.5 space-y-1">
                  <div className="font-bold text-[var(--ak-gold-champagne)]">
                    {isEn ? 'Bhadra (Vishti):' : 'भद्रा (विष्टि) स्थिति:'}{' '}
                    <span className={activeDayDetail.bhadra.active ? 'text-amber-400' : 'text-emerald-400'}>
                      {isEn ? activeDayDetail.bhadra.vaasEn : activeDayDetail.bhadra.vaasHi}
                    </span>
                  </div>
                  <div className="text-[var(--ak-muted)]">
                    {isEn ? activeDayDetail.bhadra.noteEn : activeDayDetail.bhadra.noteHi}
                  </div>
                </div>
              )}
              {activeDayDetail.gandaMoola && (
                <div className="obsidian-surface-sub rounded-xl p-3.5 space-y-1">
                  <div className="font-bold text-[var(--ak-gold-champagne)]">
                    {isEn ? 'Ganda Moola:' : 'गण्डमूल विचार:'}{' '}
                    <span className={activeDayDetail.gandaMoola.active ? 'text-amber-400' : 'text-emerald-400'}>
                      {activeDayDetail.gandaMoola.active
                        ? isEn
                          ? 'Active'
                          : 'सक्रिय'
                        : isEn
                          ? 'None'
                          : 'नहीं'}
                    </span>
                  </div>
                  <div className="text-[var(--ak-muted)]">
                    {isEn ? activeDayDetail.gandaMoola.noteEn : activeDayDetail.gandaMoola.noteHi}
                  </div>
                </div>
              )}
            </div>

            {/* Day / Night Choghadiya */}
            <div className="space-y-3 pt-2 border-t border-[var(--ak-border)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--ak-gold)]">
                  {isEn ? 'Day & Night Choghadiya' : 'दिन व रात्रि चौघड़िया मुहूर्त'}
                </h3>
                <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub">
                  <button
                    type="button"
                    onClick={() => setChoghadiyaTab('day')}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      choghadiyaTab === 'day' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
                    }`}
                  >
                    {isEn ? 'Daytime (8)' : 'दिन का चौघड़िया'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setChoghadiyaTab('night')}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      choghadiyaTab === 'night' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
                    }`}
                  >
                    {isEn ? 'Nighttime (8)' : 'रात्रि का चौघड़िया'}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs tabular-nums">
                {activeChoghadiyas.map((slot, idx) => (
                  <div
                    key={`${slot.nameEn}-${idx}`}
                    className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div
                        className={`font-bold ${
                          slot.isAuspicious ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {isEn ? slot.nameEn : slot.nameHi}
                      </div>
                      <div className="text-[11px] text-[var(--ak-muted)]">
                        {isEn ? slot.natureLabelEn : slot.natureLabelHi}
                      </div>
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[var(--ak-text)] text-right">
                      <div>{slot.startTime}</div>
                      <div className="text-[var(--ak-muted)]">{slot.endTime}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: COMPLETE PANCHANG (ALL 27 REQUIRED ITEMS)                 */}
      {/* ================================================================= */}
      {activeTab === 'complete' && activeDayDetail && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--ak-border)]">
              <div>
                <h2 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                  {isEn
                    ? `Complete 27-Element Daily Panchang (${activeDayDetail.dateIso})`
                    : `संपूर्ण 27-अंग दैनिक पंचांग विवरण (${activeDayDetail.dateIso})`}
                </h2>
                <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                  {activeDayDetail.locationNameHi} · {activeDayDetail.timezone} ·{' '}
                  {activeDayDetail.calculationSource}
                </p>
              </div>
            </div>

            {/* 27-Item Master Table */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs tabular-nums">
              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2.5">
                <h3 className="text-sm font-bold text-[var(--ak-gold)]">
                  {isEn ? 'Panchang Elements & Exact Transition Spans' : 'पंचांग के प्रमुख अंग व सटीक समाप्ति काल'}
                </h3>
                <div className="divide-y divide-[var(--ak-border)]/50">
                  {[
                    [isEn ? '1. Tithi & Span' : '1. तिथि व अवधि', `${isEn ? activeDayDetail.tithiNameEn : activeDayDetail.tithiNameHi} (${activeDayDetail.tithiStartTimeLocal || '—'} → ${activeDayDetail.tithiEndTimeLocal || '—'})`],
                    [isEn ? '2. Paksha' : '2. पक्ष', isEn ? activeDayDetail.pakshaEn || '' : activeDayDetail.pakshaHi],
                    [isEn ? '3. Vara (Weekday)' : '3. वार (दिन)', isEn ? activeDayDetail.varaEn : activeDayDetail.varaHi],
                    [isEn ? '4. Nakshatra & Span' : '4. नक्षत्र व समाप्ति', `${isEn ? activeDayDetail.nakshatraNameEn : activeDayDetail.nakshatraNameHi} (${activeDayDetail.nakshatraStartTimeLocal || '—'} → ${activeDayDetail.nakshatraEndTimeLocal || '—'})`],
                    [isEn ? '5. Nakshatra Pada' : '5. नक्षत्र चरण', `${activeDayDetail.nakshatraPada} (${isEn ? 'Ends' : 'समाप्ति'}: ${activeDayDetail.nakshatraPadaEndTimeLocal || '—'})`],
                    [isEn ? '6. Yoga & End Time' : '6. नित्य योग व समाप्ति', `${isEn ? activeDayDetail.yogaNameEn : activeDayDetail.yogaNameHi} (${activeDayDetail.yogaEndTimeLocal || '—'})`],
                    [isEn ? '7. Karanas (1st & 2nd)' : '7. करण (प्रथम व द्वितीय)', `${isEn ? activeDayDetail.karanaNameEn : activeDayDetail.karanaNameHi} (${activeDayDetail.karanaEndTimeLocal || '—'})${activeDayDetail.nextKaranaNameHi ? ` → ${isEn ? activeDayDetail.nextKaranaNameEn : activeDayDetail.nextKaranaNameHi} (${activeDayDetail.nextKaranaEndTimeLocal || '—'})` : ''}`],
                    [isEn ? '8. Hindu Lunar Month' : '8. हिंदू चंद्र मास', `${isEn ? activeDayDetail.hinduMonthEn : activeDayDetail.hinduMonthHi} (अमांत: ${activeDayDetail.amantaMonthHi})`],
                    [isEn ? '9. Sun & Moon Rashi' : '9. सूर्य व चंद्र राशि', `${isEn ? 'Sun' : 'सूर्य'}: ${activeDayDetail.sunRashiHi} · ${isEn ? 'Moon' : 'चंद्र'}: ${activeDayDetail.moonRashiHi}`],
                    [isEn ? '10. Sunrise & Sunset' : '10–11. सूर्योदय एवं सूर्यास्त', `${activeDayDetail.sunriseLocal} / ${activeDayDetail.sunsetLocal}`],
                    [isEn ? '12–13. Moonrise & Moonset' : '12–13. चंद्रोदय एवं चंद्रास्त', `${fmtLunar(activeDayDetail.moonriseLocal, isEn)} / ${fmtLunar(activeDayDetail.moonsetLocal, isEn)}`],
                    [isEn ? '14–15. Dinamana & Ratrimana' : '14–15. दिनमान एवं रात्रिमान', `${activeDayDetail.dayDuration || '—'} / ${activeDayDetail.nightDuration || '—'}`],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="py-2 flex items-start justify-between gap-3">
                      <span className="text-[var(--ak-muted)] shrink-0">{k}</span>
                      <span className="font-semibold text-[var(--ak-text)] text-right">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2.5">
                <h3 className="text-sm font-bold text-[var(--ak-gold)]">
                  {isEn ? 'Muhurat, Kaal & Dosha Indicators (16–27)' : 'शुभ-अशुभ मुहूर्त, काल एवं दोष (16–27)'}
                </h3>
                <div className="divide-y divide-[var(--ak-border)]/50">
                  {[
                    [isEn ? '16. Brahma Muhurta' : '16. ब्रह्म मुहूर्त', activeDayDetail.brahmaMuhurta || '—'],
                    [isEn ? '17. Pratah Sandhya' : '17. प्रातः संध्या', activeDayDetail.pratahSandhya || '—'],
                    [isEn ? '18. Abhijit Muhurta' : '18. अभिजीत मुहूर्त', activeDayDetail.abhijitMuhurat],
                    [isEn ? '19. Rahu Kaal' : '19. राहुकाल', activeDayDetail.rahuKaal],
                    [isEn ? '20. Yamaganda Kaal' : '20. यमगंड काल', activeDayDetail.yamagandaKaal],
                    [isEn ? '21. Gulika Kaal' : '21. गुलिक काल', activeDayDetail.gulikaKaal],
                    [isEn ? '22. Dur Muhurta' : '22. दुर्मुहूर्त', activeDayDetail.durMuhurta?.join(' | ') || '—'],
                    [isEn ? '23. Varjyam' : '23. वर्ज्यम् (त्याज्य)', activeDayDetail.varjyam || '—'],
                    [isEn ? '24. Amrit Kaal' : '24. अमृत काल', activeDayDetail.amritKaal || '—'],
                    [isEn ? '25. Panchak Status' : '25. पंचक स्थिति', `${isEn ? activeDayDetail.panchak?.typeEn : activeDayDetail.panchak?.typeHi}${activeDayDetail.panchak?.active && activeDayDetail.panchak.endLocal ? ` (${activeDayDetail.panchak.endLocal} तक)` : ''}`],
                    [isEn ? '26. Bhadra & Vaas' : '26. भद्रा व भद्रा-वास', `${isEn ? activeDayDetail.bhadra?.vaasEn : activeDayDetail.bhadra?.vaasHi}${activeDayDetail.bhadra?.active ? ` (${activeDayDetail.bhadra.startLocal} – ${activeDayDetail.bhadra.endLocal})` : ''}`],
                    [isEn ? '27. Ganda Moola' : '27. गण्डमूल नक्षत्र', activeDayDetail.gandaMoola?.active ? `${activeDayDetail.gandaMoola.nakshatraHi} (${isEn ? 'Active' : 'सक्रिय'})` : isEn ? 'Not Active' : 'नहीं'],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="py-2 flex items-start justify-between gap-3">
                      <span className="text-[var(--ak-muted)] shrink-0">{k}</span>
                      <span className="font-semibold text-[var(--ak-text)] text-right">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Multiple Transitions Within Same Day */}
            {(activeDayDetail.tithiSpans?.length || 0) > 1 || (activeDayDetail.nakshatraSpans?.length || 0) > 1 ? (
              <div className="obsidian-surface-sub rounded-xl p-4 space-y-2 text-xs">
                <div className="font-bold text-[var(--ak-gold)]">
                  {isEn ? 'Intraday Transitions Until Next Sunrise' : 'सूर्योदय से अगले सूर्योदय तक के परिवर्तन'}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 tabular-nums">
                  {activeDayDetail.tithiSpans && (
                    <div>
                      <div className="font-semibold text-[var(--ak-gold-champagne)] mb-1">
                        {isEn ? 'Tithi Transitions:' : 'तिथि क्रम:'}
                      </div>
                      {activeDayDetail.tithiSpans.map((sp) => (
                        <div key={`ts-${sp.index}`} className="text-[var(--ak-muted)]">
                          • {isEn ? sp.nameEn : sp.nameHi}: {sp.startLocal} → {sp.endLocal}
                        </div>
                      ))}
                    </div>
                  )}
                  {activeDayDetail.nakshatraSpans && (
                    <div>
                      <div className="font-semibold text-[var(--ak-gold-champagne)] mb-1">
                        {isEn ? 'Nakshatra Transitions:' : 'नक्षत्र क्रम:'}
                      </div>
                      {activeDayDetail.nakshatraSpans.map((sp) => (
                        <div key={`ns-${sp.index}`} className="text-[var(--ak-muted)]">
                          • {isEn ? sp.nameEn : sp.nameHi}: {sp.startLocal} → {sp.endLocal}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {/* Active Planetary Events */}
            {activeDayDetail.planetaryEvents && activeDayDetail.planetaryEvents.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[var(--ak-gold)]">
                  {isEn ? 'Astronomical & Planetary Muhurat Events' : 'प्रमुख ग्रह गोचर, अस्त, वक्री एवं खरमास स्थिति'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {activeDayDetail.planetaryEvents.map((ev, idx) => (
                    <div key={idx} className="obsidian-surface-sub rounded-xl p-3 space-y-1">
                      <div className={`font-bold ${ev.isAuspiciousRestriction ? 'text-amber-300' : 'text-[var(--ak-gold-champagne)]'}`}>
                        {isEn ? ev.labelEn : ev.labelHi}
                      </div>
                      <div className="text-[var(--ak-muted)]">
                        {isEn ? ev.detailEn : ev.detailHi}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 3: HINDU CALENDAR (SAMVAT, RITUS, SANKRANTI, 9 TRADITIONS)    */}
      {/* ================================================================= */}
      {activeTab === 'calendar' && activeDayDetail && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="pb-4 border-b border-[var(--ak-border)]">
              <h2 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                {isEn
                  ? 'Hindu Calendar Alignment & 9 Regional Systems'
                  : 'हिंदू पंचांग संवत्, ऋतु, संक्रांति एवं 9 क्षेत्रीय कैलेंडर परंपराएँ'}
              </h2>
              <p className="text-xs text-[var(--ak-muted)] mt-1">
                {isEn
                  ? 'Accurate Swiss Ephemeris solar ingress (Sankranti) and lunar synodic calendar comparisons.'
                  : 'सूर्य संक्रांति, अधिक/क्षय मास तथा पूर्णिमांत, अमांत और सौर कैलेंडर प्रणालियों की स्पष्ट तुलना।'}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs tabular-nums">
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Vikram Samvat' : 'विक्रम संवत्'}</div>
                <div className="mt-1 text-lg font-bold text-[var(--ak-gold-champagne)]">
                  {activeDayDetail.vikramSamvat || '—'}
                </div>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Shaka Samvat' : 'शक संवत्'}</div>
                <div className="mt-1 text-lg font-bold text-[var(--ak-text)]">
                  {activeDayDetail.shakaSamvat || '—'}
                </div>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? '60-Yr Samvatsara' : 'संवत्सर नाम'}</div>
                <div className="mt-1 text-base font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? activeDayDetail.samvatsaraEn : activeDayDetail.samvatsaraHi}
                </div>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Ayana' : 'अयन'}</div>
                <div className="mt-1 text-base font-bold text-[var(--ak-text)]">
                  {isEn ? activeDayDetail.ayanaEn : activeDayDetail.ayanaHi}
                </div>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Ritu (Season)' : 'ऋतु'}</div>
                <div className="mt-1 text-base font-bold text-[var(--ak-text)]">
                  {isEn ? activeDayDetail.rituEn : activeDayDetail.rituHi}
                </div>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Adhik / Kshaya' : 'अधिक / क्षय मास'}</div>
                <div className="mt-1 text-base font-bold text-emerald-400">
                  {activeDayDetail.isAdhikMaas
                    ? isEn ? 'Adhik Maas' : 'अधिक मास'
                    : activeDayDetail.isKshayaMaas
                      ? isEn ? 'Kshaya Maas' : 'क्षय मास'
                      : isEn ? 'Pure (Nija)' : 'शुद्ध मास'}
                </div>
              </div>
            </div>

            {/* Active Regional Calendar Highlight + Solar vs Lunar Comparison */}
            {activeDayDetail.regionalCalendar && (
              <div className="obsidian-surface-sub rounded-2xl p-4 sm:p-5 border border-[var(--ak-gold)]/35 space-y-2 text-xs sm:text-sm">
                <div className="font-bold text-[var(--ak-gold-champagne)]">
                  {isEn
                    ? activeDayDetail.regionalCalendar.traditionLabelEn
                    : activeDayDetail.regionalCalendar.traditionLabelHi}
                  {' · '}
                  {isEn
                    ? activeDayDetail.regionalCalendar.yearLabelEn
                    : activeDayDetail.regionalCalendar.yearLabelHi}
                  {' · '}
                  {isEn
                    ? activeDayDetail.regionalCalendar.monthNameEn
                    : activeDayDetail.regionalCalendar.monthNameHi}
                </div>
                <div className="text-[var(--ak-muted)]">
                  {isEn
                    ? activeDayDetail.regionalCalendar.comparisonNoteEn
                    : activeDayDetail.regionalCalendar.comparisonNoteHi}
                </div>
                <div className="text-xs text-[var(--ak-text)] tabular-nums pt-1">
                  {isEn ? 'Purnimanta Month:' : 'पूर्णिमांत मास:'}{' '}
                  <strong>{isEn ? activeDayDetail.purnimantaMonthEn : activeDayDetail.purnimantaMonthHi}</strong>
                  {' · '}
                  {isEn ? 'Amanta Month:' : 'अमांत मास:'}{' '}
                  <strong>{isEn ? activeDayDetail.amantaMonthEn : activeDayDetail.amantaMonthHi}</strong>
                  {' · '}
                  {isEn ? 'Solar Sign Day:' : 'सौर दिवस:'}{' '}
                  <strong>{activeDayDetail.solarDay} ({activeDayDetail.sunRashiHi})</strong>
                </div>
              </div>
            )}

            {/* Sankranti Info */}
            {activeDayDetail.sankrantiInfo?.hasSankrantiToday && (
              <div className="obsidian-surface-sub rounded-xl p-4 border border-amber-400/40 space-y-1 text-xs tabular-nums">
                <div className="font-bold text-amber-300">
                  {isEn
                    ? `Sankranti Today: Sun enters ${activeDayDetail.sankrantiInfo.rashiEn} at ${activeDayDetail.sankrantiInfo.exactTimeLocal}`
                    : `आज सूर्य संक्रांति: ${activeDayDetail.sankrantiInfo.rashiHi} प्रवेश — ${activeDayDetail.sankrantiInfo.exactTimeLocal}`}
                </div>
                <div className="text-[var(--ak-muted)]">
                  {isEn ? 'Punya Kaal:' : 'पुण्यकाल:'} {activeDayDetail.sankrantiInfo.punyaKaal} ·{' '}
                  {isEn ? 'Maha Punya Kaal:' : 'महापुण्यकाल:'} {activeDayDetail.sankrantiInfo.mahaPunyaKaal}
                </div>
              </div>
            )}

            {/* Quick Switch Grid of All 9 Regional Traditions */}
            <div>
              <h3 className="text-sm font-bold text-[var(--ak-gold)] mb-3">
                {isEn ? 'Switch Between 9 Regional Hindu Calendar Traditions' : 'सभी 9 क्षेत्रीय हिंदू कैलेंडर प्रणालियाँ (क्लिक कर चुनें)'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {PANCHANG_TRADITION_OPTIONS.map((t) => {
                  const selected = tradition === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTradition(t.id)}
                      className={`text-left rounded-xl p-3.5 border transition cursor-pointer ${
                        selected
                          ? 'bg-[var(--ak-card-elevated)] border-[var(--ak-gold)]'
                          : 'obsidian-surface-sub border-[var(--ak-border)]/60 hover:border-[var(--ak-gold)]/50'
                      }`}
                    >
                      <div className="font-bold text-[var(--ak-gold-champagne)]">
                        {isEn ? t.en : t.hi}
                      </div>
                      <div className="mt-1 text-[11px] text-[var(--ak-muted)]">
                        {isEn ? t.basisEn : t.basisHi}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 4: VRAT CALENDAR (EKADASHI, PRADOSH, SHIVARATRI, ETC.)       */}
      {/* ================================================================= */}
      {activeTab === 'vrat' && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[var(--ak-border)]">
              <div>
                <h2 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? `Vrat & Fasting Calendar — ${year}` : `व्रत एवं उपवास कैलेंडर — ${year}`}
                </h2>
                <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                  {isEn
                    ? `Active Tradition: ${observance === 'vaishnava' ? 'Vaishnava (Arunodaya-pure Ekadashi)' : 'Smarta (Sunrise Udaya Tithi)'}. Switch above to compare Parana & dates.`
                    : `सक्रिय परंपरा: ${observance === 'vaishnava' ? 'वैष्णव (अरुणोदय-शुद्ध एकादशी)' : 'स्मार्त (उदया तिथि नियम)'}। तिथि व पारण तुलना हेतु ऊपर से परंपरा बदलें।`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Year"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="min-h-[38px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] tabular-nums"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <div className="inline-flex p-1 rounded-xl obsidian-surface-sub text-xs">
                  <button
                    type="button"
                    onClick={() => setVratScope('year')}
                    className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${vratScope === 'year' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'}`}
                  >
                    {isEn ? 'Full Year' : 'संपूर्ण वर्ष'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVratScope('month')}
                    className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${vratScope === 'month' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'}`}
                  >
                    {isEn ? 'Active Month' : 'चयनित माह'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', hi: 'सभी व्रत', en: 'All Vrats' },
                { id: 'ekadashi', hi: 'एकादशी (24+)', en: 'Ekadashi' },
                { id: 'pradosh', hi: 'प्रदोष व्रत', en: 'Pradosh' },
                { id: 'shivaratri', hi: 'शिवरात्रि', en: 'Shivaratri' },
                { id: 'chaturthi', hi: 'संकष्टी / विनायक', en: 'Chaturthi' },
                { id: 'purnima_amavasya', hi: 'पूर्णिमा व अमावस्या', en: 'Purnima & Amavasya' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setVratFilter(f.id as typeof vratFilter)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    vratFilter === f.id ? 'obsidian-btn-gold' : 'obsidian-btn-outline'
                  }`}
                >
                  {isEn ? f.en : f.hi}
                </button>
              ))}
            </div>

            {vratScope === 'year' && isYearlyLoading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-xs text-[var(--ak-muted)]">
                <RefreshCw className="w-4 h-4 animate-spin text-[var(--ak-gold)]" />
                <span>{isEn ? 'Computing annual Vrat dates...' : 'वार्षिक व्रत तिथियों की गणना जारी है...'}</span>
              </div>
            ) : yearlyError && vratScope === 'year' ? (
              <div className="p-4 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200">
                {yearlyError}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {filteredVrats.map((entry, idx) => (
                  <button
                    key={`${entry.dateIso}-${entry.festival.id}-${idx}`}
                    type="button"
                    onClick={() => jumpToDateAndInspect(entry.dateIso, 'today')}
                    className="text-left obsidian-surface-sub rounded-xl p-4 border border-[var(--ak-border)]/70 hover:border-[var(--ak-gold)] transition space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 tabular-nums">
                      <span className="font-bold text-[var(--ak-gold-champagne)] text-sm">
                        {isEn ? entry.festival.nameEn : entry.festival.nameHi}
                      </span>
                      <span className="font-mono-tabular font-semibold text-emerald-300 whitespace-nowrap">
                        {entry.dateIso} ({isEn ? entry.varaEn.slice(0, 3) : entry.varaHi.slice(0, 4)})
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--ak-muted)] tabular-nums">
                      {isEn ? entry.hinduMonthEn : entry.hinduMonthHi} · {entry.pakshaHi} · {isEn ? entry.tithiNameEn : entry.tithiNameHi} · {isEn ? 'Sunrise:' : 'सूर्योदय:'} {entry.sunriseLocal}
                    </div>
                    {(entry.festival.reasonHi || entry.festival.reasonEn) && (
                      <div className="text-[11px] text-[var(--ak-text)]/90 leading-relaxed">
                        {isEn ? entry.festival.reasonEn : entry.festival.reasonHi}
                      </div>
                    )}
                    {entry.festival.paranaWindowHi && (
                      <div className="text-[11px] text-amber-300">
                        {isEn ? entry.festival.paranaWindowEn : entry.festival.paranaWindowHi}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 5: FESTIVAL CALENDAR (SEARCH, OBSERVANCE RULES & REASON)     */}
      {/* ================================================================= */}
      {activeTab === 'festival' && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[var(--ak-border)]">
              <div>
                <h2 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? `Major Hindu Festivals & Rule Reasoning (${year})` : `प्रमुख हिंदू त्योहार, नियम व तिथि आधार (${year})`}
                </h2>
                <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                  {isEn
                    ? 'Every date shows the governing Dharmashastra rule (Udaya Tithi, Nishita, Pradosh, Madhyahna, Chandrodaya, Sankranti).'
                    : 'प्रत्येक पर्व के साथ धर्मशास्त्र नियम (उदया तिथि, निशीथ, प्रदोष, मध्याह्न, चंद्रोदय, संक्रांति) एवं क्षेत्रीय परंपरा विवरण।'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Year"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="min-h-[38px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] tabular-nums"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--ak-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={festivalSearch}
                    onChange={(e) => setFestivalSearch(e.target.value)}
                    placeholder={isEn ? 'Search Holi, Diwali, 2026-11...' : 'होली, दीपावली, शिवरात्रि खोजें...'}
                    className="min-h-[38px] pl-8 pr-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', hi: 'मुख्य पर्व एवं संक्रांति', en: 'All Major Festivals' },
                { id: 'major', hi: 'महापर्व', en: 'Major Festivals' },
                { id: 'navratri', hi: 'नवरात्रि', en: 'Navratri' },
                { id: 'sankranti', hi: 'संक्रांति (12)', en: 'Sankrantis' },
                { id: 'ekadashi', hi: 'एकादशी', en: 'Ekadashi' },
                { id: 'regional', hi: 'क्षेत्रीय नववर्ष/पर्व', en: 'Regional' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFestivalCatFilter(c.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    festivalCatFilter === c.id ? 'obsidian-btn-gold' : 'obsidian-btn-outline'
                  }`}
                >
                  {isEn ? c.en : c.hi}
                </button>
              ))}
            </div>

            {isYearlyLoading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-xs text-[var(--ak-muted)]">
                <RefreshCw className="w-4 h-4 animate-spin text-[var(--ak-gold)]" />
                <span>{isEn ? 'Computing Festival Almanac...' : 'त्योहार पंचांग की गणना हो रही है...'}</span>
              </div>
            ) : yearlyError ? (
              <div className="p-4 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200">
                {yearlyError}
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                {filteredFestivals.map((entry, idx) => (
                  <div
                    key={`${entry.dateIso}-${entry.festival.id}-${idx}`}
                    className="obsidian-surface-sub rounded-xl p-4 border border-[var(--ak-border)]/70 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[var(--ak-gold-champagne)]">
                          {isEn ? entry.festival.nameEn : entry.festival.nameHi}
                        </span>
                        <span className="text-[11px] font-semibold text-amber-300">
                          [{entry.festival.ruleType || 'udaya_tithi'}]
                        </span>
                      </div>
                      <div className="text-[var(--ak-text)]/90">
                        {isEn ? entry.festival.descriptionEn : entry.festival.descriptionHi}
                      </div>
                      {(entry.festival.reasonHi || entry.festival.reasonEn) && (
                        <div className="text-[11px] text-[var(--ak-muted)]">
                          <strong>{isEn ? 'Why Selected:' : 'तिथि चयन आधार:'}</strong>{' '}
                          {isEn ? entry.festival.reasonEn : entry.festival.reasonHi}
                        </div>
                      )}
                      {entry.festival.regionalTraditions && (
                        <div className="text-[11px] text-emerald-300">
                          {isEn ? 'Regions:' : 'क्षेत्रीय परंपरा:'}{' '}
                          {entry.festival.regionalTraditions.join(' · ')}
                        </div>
                      )}
                    </div>

                    <div className="flex md:flex-col items-end justify-between gap-2 shrink-0 tabular-nums">
                      <div className="text-right">
                        <div className="font-mono-tabular font-bold text-sm text-[var(--ak-gold)]">
                          {entry.dateIso}
                        </div>
                        <div className="text-[11px] text-[var(--ak-muted)]">
                          {isEn ? entry.varaEn : entry.varaHi} · {isEn ? entry.hinduMonthEn : entry.hinduMonthHi}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => jumpToDateAndInspect(entry.dateIso, 'today')}
                        className="px-3 py-1.5 rounded-lg obsidian-btn-outline text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {isEn ? 'View Panchang →' : 'पंचांग देखें →'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 6: ADVANCED MUHURAT CALCULATOR (ALL 18 CATEGORIES)           */}
      {/* ================================================================= */}
      {activeTab === 'muhurat' && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="pb-4 border-b border-[var(--ak-border)]">
              <h2 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                {isEn
                  ? 'Advanced Vedic Muhurat Calculator (18 Ceremonies & Activities)'
                  : 'संपूर्ण वैदिक मुहूर्त कैलकुलेटर (18 प्रमुख संस्कार व शुभ कार्य)'}
              </h2>
              <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                {isEn
                  ? 'Evaluates Tithi, Vara, Nakshatra, Lagna Shuddhi windows, Panchak, Bhadra, Rahu Kaal, Guru/Shukra Asta, Kharmas & Adhik Maas via Swiss Ephemeris.'
                  : 'तिथि, वार, नक्षत्र, लग्न शुद्धि, पंचक, भद्रा, राहुकाल, गुरु-शुक्र अस्त, खरमास एवं अधिक मास की वास्तविक गणना।'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-5 space-y-1">
                <label htmlFor="muh-cat" className="block text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? 'Select Ceremony / Activity (18)' : 'कार्य / संस्कार चुनें (18 श्रेणी)'}
                </label>
                <select
                  id="muh-cat"
                  value={muhuratCat}
                  onChange={(e) => setMuhuratCat(e.target.value as MuhuratCategoryId)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs sm:text-sm text-[var(--ak-text)]"
                >
                  {CLIENT_MUHURAT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isEn ? c.nameEn : c.nameHi}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2 space-y-1">
                <label htmlFor="muh-start" className="block text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? 'From Date' : 'प्रारंभ तिथि'}
                </label>
                <input
                  id="muh-start"
                  type="date"
                  value={muhuratStart}
                  onChange={(e) => setMuhuratStart(e.target.value)}
                  className="w-full min-h-[42px] px-2.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] tabular-nums"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label htmlFor="muh-end" className="block text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? 'To Date (max 60d)' : 'अंतिम तिथि (अधिकतम 60 दिन)'}
                </label>
                <input
                  id="muh-end"
                  type="date"
                  value={muhuratEnd}
                  onChange={(e) => setMuhuratEnd(e.target.value)}
                  className="w-full min-h-[42px] px-2.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] tabular-nums"
                />
              </div>
              <div className="md:col-span-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleSearchGeneralMuhurat()}
                  disabled={isMuhuratLoading}
                  className="w-full min-h-[42px] px-4 rounded-xl obsidian-btn-gold text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  {isMuhuratLoading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Flame className="w-4 h-4" />
                  )}
                  <span>{isEn ? 'Find Muhurat Dates' : 'शुभ मुहूर्त खोजें'}</span>
                </button>
              </div>
            </div>

            {/* Category Classical Basis Preview */}
            {(() => {
              const cat = CLIENT_MUHURAT_CATEGORIES.find((c) => c.id === muhuratCat);
              return cat ? (
                <div className="obsidian-surface-sub rounded-xl p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[var(--ak-gold-champagne)]">
                      {isEn ? cat.nameEn : cat.nameHi}:{' '}
                    </span>
                    <span className="text-[var(--ak-muted)]">
                      {isEn ? cat.shortDescEn : cat.shortDescHi}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--ak-gold)] shrink-0">
                    {isEn ? cat.classicalBasisEn : cat.classicalBasisHi}
                  </div>
                </div>
              ) : null;
            })()}

            {muhuratError && (
              <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                {muhuratError}
              </div>
            )}

            {muhuratRes && (
              <div className="space-y-4">
                <div className="obsidian-surface-sub rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="font-bold text-[var(--ak-gold-champagne)]">
                      {isEn
                        ? `Found ${muhuratRes.auspiciousCount} auspicious day(s) out of ${muhuratRes.days.length} evaluated`
                        : `${muhuratRes.days.length} दिनों में से ${muhuratRes.auspiciousCount} शुभ मुहूर्त दिवस प्राप्त`}
                    </div>
                    <div className="text-[var(--ak-muted)]">
                      {isEn
                        ? muhuratRes.planetaryCombustionSummary.summaryEn
                        : muhuratRes.planetaryCombustionSummary.summaryHi}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer shrink-0 font-semibold text-[var(--ak-text)]">
                    <input
                      type="checkbox"
                      checked={showOnlyAuspicious}
                      onChange={(e) => setShowOnlyAuspicious(e.target.checked)}
                    />
                    <span>{isEn ? 'Show Auspicious Only' : 'केवल शुभ दिन दिखाएँ'}</span>
                  </label>
                </div>

                <div className="space-y-3">
                  {muhuratRes.days
                    .filter((d) => !showOnlyAuspicious || d.isGenerallyAuspicious)
                    .map((day) => renderMuhuratDayCard(day, isEn, jumpToDateAndInspect))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 7: PERSONALIZED MUHURAT (BIRTH CHART + CHANDRA/TARA BALA)    */}
      {/* ================================================================= */}
      {activeTab === 'personalized' && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="pb-4 border-b border-[var(--ak-border)]">
              <h2 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                {isEn
                  ? 'Personalized Muhurat (Janma Nakshatra Tara Bala & Chandra Bala)'
                  : 'व्यक्तिगत कुंडली आधारित मुहूर्त (तारा बल, चंद्र बल व लग्न शुद्धि)'}
              </h2>
              <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                {isEn
                  ? 'Computes your natal Moon Rashi, Janma Nakshatra & active Dashas via Swiss Ephemeris and overlays them onto general Panchang Muhurats.'
                  : 'आपकी जन्म कुंडली की चंद्र राशि, जन्म नक्षत्र व दशा के अनुसार सामान्य मुहूर्त के साथ-साथ व्यक्तिगत तारा बल व चंद्र बल परीक्षण।'}
              </p>
            </div>

            <form onSubmit={(e) => void handleSearchPersonalizedMuhurat(e)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-4 space-y-1">
                  <label className="block text-xs font-semibold text-[var(--ak-gold)]">
                    {isEn ? 'Birth Profile Source' : 'जन्म कुंडली प्रोफ़ाइल चुनें'}
                  </label>
                  <select
                    value={persProfileId}
                    onChange={(e) => setPersProfileId(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)]"
                  >
                    {kundli && (
                      <option value="__active__">
                        ★ {kundli.birthDetails.name} ({kundli.moonSignInfo.rashiNameHi})
                      </option>
                    )}
                    {savedProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.birthDetails.name} ({p.birthDetails.date})
                      </option>
                    ))}
                    <option value="__custom__">
                      {isEn ? '+ Enter Custom Birth Details' : '+ नया जन्म विवरण दर्ज करें'}
                    </option>
                  </select>
                </div>

                <div className="md:col-span-4 space-y-1">
                  <label className="block text-xs font-semibold text-[var(--ak-gold)]">
                    {isEn ? 'Activity / Ceremony' : 'मुहूर्त श्रेणी'}
                  </label>
                  <select
                    value={persCat}
                    onChange={(e) => setPersCat(e.target.value as MuhuratCategoryId)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)]"
                  >
                    {CLIENT_MUHURAT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isEn ? c.nameEn : c.nameHi}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2 space-y-1">
                  <label className="block text-xs font-semibold text-[var(--ak-gold)]">
                    {isEn ? 'From' : 'प्रारंभ'}
                  </label>
                  <input
                    type="date"
                    value={persStart}
                    onChange={(e) => setPersStart(e.target.value)}
                    className="w-full min-h-[42px] px-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] tabular-nums"
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="block text-xs font-semibold text-[var(--ak-gold)]">
                    {isEn ? 'To' : 'समाप्ति'}
                  </label>
                  <input
                    type="date"
                    value={persEnd}
                    onChange={(e) => setPersEnd(e.target.value)}
                    className="w-full min-h-[42px] px-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] tabular-nums"
                  />
                </div>
              </div>

              {persProfileId === '__custom__' && (
                <div className="obsidian-surface-sub rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--ak-gold)] mb-1">
                      {isEn ? 'Person Name' : 'जातक का नाम'}
                    </label>
                    <input
                      type="text"
                      value={persName}
                      onChange={(e) => setPersName(e.target.value)}
                      placeholder={isEn ? 'Full name' : 'पूरा नाम'}
                      className="w-full min-h-[38px] px-3 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-[var(--ak-text)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--ak-gold)] mb-1">
                      {isEn ? 'Birth Date' : 'जन्म तारीख'}
                    </label>
                    <input
                      type="date"
                      value={persDate}
                      onChange={(e) => setPersDate(e.target.value)}
                      className="w-full min-h-[38px] px-3 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-[var(--ak-text)] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--ak-gold)] mb-1">
                      {isEn ? 'Birth Time' : 'जन्म समय'}
                    </label>
                    <input
                      type="time"
                      step="1"
                      value={persTime}
                      onChange={(e) => setPersTime(e.target.value)}
                      className="w-full min-h-[38px] px-3 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-[var(--ak-text)] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--ak-gold)] mb-1">
                      {isEn ? 'Birth City' : 'जन्म स्थान'}
                    </label>
                    <select
                      value={persBirthCity.id}
                      onChange={(e) => {
                        const found = CURATED_CITIES.find((c) => c.id === e.target.value);
                        if (found) setPersBirthCity(found);
                      }}
                      className="w-full min-h-[38px] px-2.5 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-[var(--ak-text)]"
                    >
                      {CURATED_CITIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nameHi} ({c.nameEn})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isPersLoading}
                className="min-h-[44px] px-6 rounded-xl obsidian-btn-gold text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {isPersLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <UserCheck className="w-4 h-4" />
                )}
                <span>{isEn ? 'Calculate Personalized Muhurat' : 'व्यक्तिगत मुहूर्त गणना करें'}</span>
              </button>
            </form>

            {persError && (
              <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                {persError}
              </div>
            )}

            {persRes && (
              <div className="space-y-4">
                {/* Explicit Guidance Disclaimer */}
                <div className="rounded-xl p-4 bg-amber-950/25 border border-amber-500/40 text-xs text-amber-200 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[var(--ak-gold-champagne)]">
                      {isEn ? 'Important Vedic Guidance Notice: ' : 'महत्वपूर्ण वैदिक परामर्श सूचना: '}
                    </strong>
                    {isEn ? persRes.disclaimerEn : persRes.disclaimerHi}
                  </div>
                </div>

                <div className="space-y-3">
                  {persRes.days.map((day) => renderMuhuratDayCard(day, isEn, jumpToDateAndInspect))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 8: MONTHLY CALENDAR + SEARCH + MONTHLY PDF DOWNLOAD          */}
      {/* ================================================================= */}
      {activeTab === 'monthly' && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[var(--ak-border)]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (month === 1) {
                      setYear((y) => Math.max(1950, y - 1));
                      setMonth(12);
                    } else {
                      setMonth((m) => m - 1);
                    }
                  }}
                  aria-label={isEn ? 'Previous Month' : 'पिछला माह'}
                  className="min-h-[40px] min-w-[40px] rounded-xl obsidian-btn-outline flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <select
                  aria-label={isEn ? 'Month' : 'माह'}
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs sm:text-sm text-[var(--ak-text)]"
                >
                  {(isEn ? MONTHS_EN : MONTHS_HI).map((label, i) => (
                    <option key={i + 1} value={i + 1}>{label}</option>
                  ))}
                </select>
                <select
                  aria-label={isEn ? 'Year' : 'वर्ष'}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs sm:text-sm text-[var(--ak-text)] tabular-nums"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (month === 12) {
                      setYear((y) => Math.min(2050, y + 1));
                      setMonth(1);
                    } else {
                      setMonth((m) => m + 1);
                    }
                  }}
                  aria-label={isEn ? 'Next Month' : 'अगला माह'}
                  className="min-h-[40px] min-w-[40px] rounded-xl obsidian-btn-outline flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--ak-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={monthlyFestSearch}
                    onChange={(e) => setMonthlyFestSearch(e.target.value)}
                    placeholder={isEn ? 'Highlight festival/tithi...' : 'पर्व / एकादशी हाइलाइट करें...'}
                    className="min-h-[40px] pl-8 pr-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)]"
                  />
                </div>
                <button
                  type="button"
                  disabled={!monthData || isExportingPdf}
                  onClick={() => void handleDownloadMonthlyPdf()}
                  className="min-h-[40px] px-3.5 rounded-xl obsidian-btn-gold text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExportingPdf ? (isEn ? 'Generating...' : 'PDF तैयार...') : isEn ? 'Download Monthly PDF' : 'मासिक PDF डाउनलोड'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Calendar Grid */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between text-sm font-bold text-[var(--ak-gold-champagne)]">
                  <span>{isEn ? MONTHS_EN[month - 1] : MONTHS_HI[month - 1]} {year}</span>
                  {isMonthLoading && <RefreshCw className="w-4 h-4 animate-spin text-[var(--ak-gold)]" />}
                </div>
                <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[11px] font-semibold text-[var(--ak-gold)]">
                  {(isEn ? WEEKDAYS_EN : WEEKDAYS_HI).map((wd) => (
                    <div key={wd} className="py-1">{wd}</div>
                  ))}
                </div>

                {monthData && (
                  <div className="grid grid-cols-7 gap-1 sm:gap-2">
                    {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
                      <div key={`empty-${idx}`} className="min-h-[58px] sm:min-h-[78px] rounded-xl bg-[var(--ak-bg-secondary)]/30" />
                    ))}
                    {monthData.days.map((d) => {
                      const dayNum = Number(d.dateIso.slice(8, 10));
                      const isSel = selectedDateIso === d.dateIso;
                      const isToday = d.dateIso === todayIsoInCity;
                      const q = monthlyFestSearch.trim().toLowerCase();
                      const matchesSearch =
                        q.length >= 2 &&
                        ((d.tithiNameHi + d.tithiNameEn).toLowerCase().includes(q) ||
                          (d.festivals || []).some((f) =>
                            (f.nameHi + f.nameEn).toLowerCase().includes(q)
                          ));
                      const firstFest = d.festivals?.[0];
                      return (
                        <button
                          key={d.dateIso}
                          type="button"
                          onClick={() => jumpToDateAndInspect(d.dateIso)}
                          className={`min-h-[60px] sm:min-h-[82px] p-1.5 rounded-xl border text-left flex flex-col justify-between transition cursor-pointer ${
                            matchesSearch
                              ? 'bg-emerald-950/50 border-emerald-400'
                              : isSel
                                ? 'bg-[var(--ak-card-elevated)] border-[var(--ak-gold)]'
                                : isToday
                                  ? 'bg-[var(--ak-bg-secondary)] border-[var(--ak-gold-champagne)]/60'
                                  : 'bg-[var(--ak-bg-secondary)]/70 border-[var(--ak-border)]/50 hover:border-[var(--ak-gold)]/50'
                          }`}
                        >
                          <div className="flex items-start justify-between w-full">
                            <span className={`text-xs font-bold tabular-nums ${isSel ? 'text-[var(--ak-gold-champagne)]' : isToday ? 'text-emerald-300' : 'text-[var(--ak-text)]'}`}>
                              {dayNum}
                            </span>
                            <span className="text-[10px]">
                              {d.isPurnima ? '●' : d.isAmavasya ? '◐' : d.isEkadashi ? '✦' : firstFest ? '★' : ''}
                            </span>
                          </div>
                          <div className="w-full overflow-hidden">
                            <div className="text-[10px] font-medium text-[var(--ak-text)]/90 truncate">
                              {isEn ? d.tithiNameEn : d.tithiNameHi}
                            </div>
                            <div className="hidden sm:block text-[9.5px] text-[var(--ak-muted)] truncate">
                              {firstFest
                                ? isEn
                                  ? firstFest.nameEn
                                  : firstFest.nameHi
                                : d.nakshatraNameHi}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Selected Date Detail */}
              <div className="lg:col-span-5 obsidian-surface-sub rounded-2xl p-4 sm:p-5 space-y-4">
                {activeDayDetail ? (
                  <>
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--ak-border)]">
                      <div>
                        <div className="text-xs font-semibold text-[var(--ak-gold)] tabular-nums">
                          {activeDayDetail.dateIso} · {isEn ? activeDayDetail.varaEn : activeDayDetail.varaHi}
                        </div>
                        <div className="text-lg font-display font-bold text-[var(--ak-gold-champagne)] mt-0.5">
                          {isEn ? activeDayDetail.tithiNameEn : activeDayDetail.tithiNameHi}
                        </div>
                        <div className="text-[11px] text-[var(--ak-muted)]">
                          {isEn ? activeDayDetail.hinduMonthEn : activeDayDetail.hinduMonthHi} · {isEn ? activeDayDetail.pakshaEn : activeDayDetail.pakshaHi}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('complete')}
                        className="px-2.5 py-1.5 rounded-lg obsidian-btn-outline text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {isEn ? 'Full 27 →' : '27 अंग →'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                      <div>
                        <span className="text-[var(--ak-muted)]">{isEn ? 'Nakshatra:' : 'नक्षत्र:'}</span>{' '}
                        <strong>{activeDayDetail.nakshatraNameHi}</strong>
                      </div>
                      <div>
                        <span className="text-[var(--ak-muted)]">{isEn ? 'Yoga:' : 'योग:'}</span>{' '}
                        <strong>{activeDayDetail.yogaNameHi}</strong>
                      </div>
                      <div>
                        <span className="text-[var(--ak-muted)]">{isEn ? 'Sunrise:' : 'सूर्योदय:'}</span>{' '}
                        <strong>{activeDayDetail.sunriseLocal}</strong>
                      </div>
                      <div>
                        <span className="text-[var(--ak-muted)]">{isEn ? 'Sunset:' : 'सूर्यास्त:'}</span>{' '}
                        <strong>{activeDayDetail.sunsetLocal}</strong>
                      </div>
                      <div>
                        <span className="text-emerald-400">{isEn ? 'Abhijit:' : 'अभिजीत:'}</span>{' '}
                        <strong>{activeDayDetail.abhijitMuhurat}</strong>
                      </div>
                      <div>
                        <span className="text-amber-400">{isEn ? 'Rahu Kaal:' : 'राहुकाल:'}</span>{' '}
                        <strong>{activeDayDetail.rahuKaal}</strong>
                      </div>
                    </div>

                    {activeDayDetail.festivals && activeDayDetail.festivals.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-[var(--ak-border)]/60">
                        {activeDayDetail.festivals.map((f) => (
                          <div key={f.id} className="text-xs">
                            <span className="font-bold text-[var(--ak-gold-champagne)]">
                              ★ {isEn ? f.nameEn : f.nameHi}
                            </span>
                            {f.reasonHi && (
                              <div className="text-[11px] text-[var(--ak-muted)]">
                                {isEn ? f.reasonEn : f.reasonHi}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : null}
              </div>
            </div>
          </section>

          {monthData && (
            <MonthlyPanchangPdfSheets
              monthData={monthData}
              isEn={isEn}
              sheetRefRegister={(idx, el) => {
                monthlyPdfRefs.current[idx] = el;
              }}
            />
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 9: YEARLY CALENDAR (CIVIL & HINDU + ANNUAL PDF DOWNLOAD)     */}
      {/* ================================================================= */}
      {activeTab === 'yearly' && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[var(--ak-border)]">
              <div>
                <h2 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                  {isEn
                    ? `Annual Hindu & Civil Almanac (${year})`
                    : `वार्षिक हिंदू एवं ग्रेगोरियन पंचांग कैलेंडर (${year})`}
                </h2>
                <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                  {yearlyData
                    ? `${isEn ? 'Vikram Samvat' : 'विक्रम संवत्'} ${yearlyData.vikramSamvatRange} · ${isEn ? 'Shaka' : 'शक संवत्'} ${yearlyData.shakaSamvatRange} · ${yearlyData.events.length} ${isEn ? 'events' : 'प्रमुख तिथियाँ'}`
                    : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Year"
                  value={year}
                  onChange={(e) => {
                    setYear(Number(e.target.value));
                    setYearlySelectedMonthIdx(null);
                  }}
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)] tabular-nums"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <div className="inline-flex p-1 rounded-xl obsidian-surface-sub text-xs">
                  <button
                    type="button"
                    onClick={() => setYearlyMode('civil')}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap ${yearlyMode === 'civil' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'}`}
                  >
                    {isEn ? 'Jan–Dec (Civil)' : 'जनवरी–दिसंबर'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setYearlyMode('hindu')}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap ${yearlyMode === 'hindu' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'}`}
                  >
                    {isEn ? 'Chaitra–Phalguna' : 'चैत्र–फाल्गुन (हिंदू वर्ष)'}
                  </button>
                </div>
                <button
                  type="button"
                  disabled={!yearlyData || isExportingPdf}
                  onClick={() => void handleDownloadYearlyPdf()}
                  className="min-h-[40px] px-3.5 rounded-xl obsidian-btn-gold text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExportingPdf ? (isEn ? 'Generating...' : 'PDF तैयार...') : isEn ? 'Download Annual PDF' : 'वार्षिक PDF डाउनलोड'}</span>
                </button>
              </div>
            </div>

            {isYearlyLoading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-xs text-[var(--ak-muted)]">
                <RefreshCw className="w-4 h-4 animate-spin text-[var(--ak-gold)]" />
                <span>{isEn ? 'Calculating 365+ days via Swiss Ephemeris...' : 'Swiss Ephemeris से पूरे वर्ष के 365+ दिनों की गणना हो रही है...'}</span>
              </div>
            ) : yearlyError ? (
              <div className="p-4 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200">
                {yearlyError}
              </div>
            ) : yearlyData ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs tabular-nums">
                  {yearlyData.months.map((m) => {
                    const isOpen = yearlySelectedMonthIdx === m.monthIndex;
                    return (
                      <button
                        key={m.monthIndex}
                        type="button"
                        onClick={() => setYearlySelectedMonthIdx(isOpen ? null : m.monthIndex)}
                        className={`text-left rounded-xl p-4 border transition cursor-pointer space-y-2 ${
                          isOpen
                            ? 'bg-[var(--ak-card-elevated)] border-[var(--ak-gold)]'
                            : 'obsidian-surface-sub border-[var(--ak-border)]/70 hover:border-[var(--ak-gold)]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                            {isEn ? m.labelEn : m.labelHi}
                          </span>
                          <span className="text-[11px] text-[var(--ak-muted)]">
                            {m.totalDays} {isEn ? 'days' : 'दिन'}
                          </span>
                        </div>
                        <div className="space-y-0.5 text-[11px] text-[var(--ak-muted)]">
                          <div>
                            ● {isEn ? 'Purnima:' : 'पूर्णिमा:'} <span className="text-[var(--ak-text)]">{m.purnimaDates.join(', ') || '—'}</span>
                          </div>
                          <div>
                            ◐ {isEn ? 'Amavasya:' : 'अमावस्या:'} <span className="text-[var(--ak-text)]">{m.amavasyaDates.join(', ') || '—'}</span>
                          </div>
                          <div>
                            ✦ {isEn ? 'Ekadashi:' : 'एकादशी:'} <span className="text-emerald-300">{m.ekadashiDates.join(', ') || '—'}</span>
                          </div>
                          <div>
                            ★ {isEn ? 'Vrats & Festivals:' : 'व्रत व पर्व:'} <span className="text-[var(--ak-gold)]">{m.festivalCount}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Month Drill-down Days */}
                {yearlySelectedMonthIdx !== null && (() => {
                  const mBucket = yearlyData.months.find((x) => x.monthIndex === yearlySelectedMonthIdx);
                  if (!mBucket) return null;
                  return (
                    <div className="obsidian-surface-sub rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[var(--ak-gold)]">
                          {isEn ? mBucket.labelEn : mBucket.labelHi} — {isEn ? 'Daily Dates (Click for Complete Panchang)' : 'दैनिक तिथियाँ (संपूर्ण पंचांग हेतु क्लिक करें)'}
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs tabular-nums max-h-96 overflow-y-auto pr-1">
                        {mBucket.days.map((d) => (
                          <button
                            key={d.dateIso}
                            type="button"
                            onClick={() => jumpToDateAndInspect(d.dateIso, 'complete')}
                            className="text-left p-2.5 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)]/50 hover:border-[var(--ak-gold)] cursor-pointer"
                          >
                            <div className="flex justify-between font-bold text-[var(--ak-gold-champagne)]">
                              <span>{d.dateIso}</span>
                              <span>{isEn ? d.varaEn.slice(0, 3) : d.varaHi.slice(0, 4)}</span>
                            </div>
                            <div className="text-[11px] text-[var(--ak-text)]">
                              {d.pakshaHi} · {isEn ? d.tithiNameEn : d.tithiNameHi}
                            </div>
                            {d.festivals && d.festivals.length > 0 && (
                              <div className="text-[10.5px] text-amber-300 truncate">
                                ★ {d.festivals.map((f) => (isEn ? f.nameEn : f.nameHi)).join(', ')}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : null}
          </section>

          {yearlyData && (
            <YearlyCalendarPdfSheets
              yearData={yearlyData}
              isEn={isEn}
              sheetRefRegister={(idx, el) => {
                yearlyPdfRefs.current[idx] = el;
              }}
            />
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 10: INDEPENDENT PANCHANG VERIFICATION SUITE                  */}
      {/* ================================================================= */}
      {activeTab === 'verification' && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--ak-border)]">
              <div>
                <h2 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                  {isEn
                    ? 'Independent Panchang & Astronomical Verification'
                    : 'स्वतंत्र पंचांग एवं खगोलीय सटीकता सत्यापन'}
                </h2>
                <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                  {isEn
                    ? 'Live cross-checks against Swiss Ephemeris longitudes, multi-city Sunrise gradients, London/New York DST shifts, Adhik Maas, Kshaya Tithi & 2026 anchor festivals.'
                    : 'Swiss Ephemeris देशांतर, बहु-शहर सूर्योदय क्रम, लंदन/न्यूयॉर्क DST, अधिक मास, क्षय तिथि व 2026 प्रमुख पर्वों का लाइव स्वचालित परीक्षण।'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void runVerification()}
                disabled={isVerifying}
                className="min-h-[40px] px-4 rounded-xl obsidian-btn-gold text-xs font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${isVerifying ? 'animate-spin' : ''}`} />
                <span>{isEn ? 'Re-run Audit Suite' : 'पुनः सत्यापन चलाएँ'}</span>
              </button>
            </div>

            {verifyError && (
              <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                {verifyError}
              </div>
            )}

            {verifyReport && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                  <div className="obsidian-surface-sub rounded-xl p-3.5">
                    <div className="text-[var(--ak-muted)]">Swiss Ephemeris</div>
                    <div className="mt-1 font-bold text-[var(--ak-gold-champagne)]">
                      v{verifyReport.swissEphVersion} ({verifyReport.ephemerisMode})
                    </div>
                  </div>
                  <div className="obsidian-surface-sub rounded-xl p-3.5">
                    <div className="text-[var(--ak-muted)]">{isEn ? 'Total Checks' : 'कुल परीक्षण'}</div>
                    <div className="mt-1 font-bold text-[var(--ak-text)]">{verifyReport.totalChecks}</div>
                  </div>
                  <div className="obsidian-surface-sub rounded-xl p-3.5">
                    <div className="text-[var(--ak-muted)]">{isEn ? 'Passed' : 'उत्तीर्ण'}</div>
                    <div className="mt-1 font-bold text-emerald-400">{verifyReport.passedChecks}</div>
                  </div>
                  <div className="obsidian-surface-sub rounded-xl p-3.5">
                    <div className="text-[var(--ak-muted)]">{isEn ? 'Failed' : 'विफल'}</div>
                    <div className="mt-1 font-bold text-red-400">{verifyReport.failedChecks}</div>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  {verifyReport.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className="obsidian-surface-sub rounded-xl p-4 border border-[var(--ak-border)]/70 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 font-bold text-sm text-[var(--ak-text)]">
                          {chk.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                          )}
                          <span>{isEn ? chk.titleEn : chk.titleHi}</span>
                        </div>
                        <div className="text-[var(--ak-muted)]">
                          <strong>{isEn ? 'Expected:' : 'अपेक्षित:'}</strong> {chk.expectedHi}
                        </div>
                        <div className="text-[var(--ak-gold-champagne)] tabular-nums">
                          <strong>{isEn ? 'Observed:' : 'प्राप्त परिणाम:'}</strong> {chk.observedHi}
                        </div>
                      </div>
                      <div className="text-[11px] text-[var(--ak-muted)] tabular-nums shrink-0">
                        {chk.deltaNote}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 11: SOURCES, REFERENCES & GEMINI GOOGLE SEARCH GROUNDING     */}
      {/* ================================================================= */}
      {activeTab === 'sources' && (
        <div className="space-y-6">
          <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="pb-4 border-b border-[var(--ak-border)]">
              <h2 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                {isEn
                  ? 'Sources, Classical Authority & Gemini Search Grounding'
                  : 'प्रामाणिक ग्रंथ स्रोत एवं Gemini Google Search Grounding सत्यापन'}
              </h2>
              <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                {isEn
                  ? 'Astronomical calculations run strictly in Swiss Ephemeris. Gemini + Google Search Grounding verifies Dharmashastra & IMD Rashtriya Panchang observance rules with citations.'
                  : 'सभी खगोलीय समय Swiss Ephemeris से निकाले जाते हैं; Gemini + Google Search Grounding का उपयोग केवल धर्मशास्त्र व राष्ट्रीय पंचांग नियमों के संदर्भ सत्यापन हेतु किया जाता है।'}
              </p>
            </div>

            {/* Classical & Astronomical Authorities */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="obsidian-surface-sub rounded-xl p-4 space-y-1">
                <div className="font-bold text-[var(--ak-gold-champagne)] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[var(--ak-gold)]" />
                  <span>Swiss Ephemeris & Lahiri Drik Ganita</span>
                </div>
                <div className="text-[var(--ak-muted)] leading-relaxed">
                  {isEn
                    ? 'Apparent geocentric Sun/Moon longitudes, Lahiri (Chitrapaksha) Ayanamsa, topocentric sunrise/sunset & moonrise/moonset, historical IANA DST conversion.'
                    : 'वास्तविक दृश्य भू-केंद्रित सूर्य-चंद्र देशांतर, लाहिड़ी (चित्रपक्ष) अयनांश, स्थान-आधारित सूर्योदय-चंद्रोदय तथा ऐतिहासिक टाइमज़ोन व DST गणना।'}
                </div>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-4 space-y-1">
                <div className="font-bold text-[var(--ak-gold-champagne)] flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[var(--ak-gold)]" />
                  <span>{isEn ? 'Dharmashastra Texts' : 'धर्मसिंधु, निर्णयसिंधु व मुहूर्त चिंतामणि'}</span>
                </div>
                <div className="text-[var(--ak-muted)] leading-relaxed">
                  {isEn
                    ? 'Governs Smarta vs Vaishnava Ekadashi (Arunodaya Viddha), Pradosh Trayodashi, Nishita Shivaratri/Janmashtami, Chandrodaya Sankashti & 18 Muhurat rules.'
                    : 'स्मार्त बनाम वैष्णव एकादशी (अरुणोदय नियम), प्रदोष, निशीथ शिवरात्रि/जन्माष्टमी, चंद्रोदय संकष्टी तथा 18 संस्कारों के शास्त्रीय मुहूर्त नियम।'}
                </div>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-4 space-y-1">
                <div className="font-bold text-[var(--ak-gold-champagne)] flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[var(--ak-gold)]" />
                  <span>{isEn ? 'IMD Positional Astronomy Centre' : 'भारत मौसम विज्ञान विभाग / राष्ट्रीय पंचांग'}</span>
                </div>
                <div className="text-[var(--ak-muted)] leading-relaxed">
                  {isEn
                    ? 'Standard Indian Calendar Reform Committee Lahiri baseline (Chitra at 180°) used across Rashtriya Panchang and traditional Drik Panchangs.'
                    : 'राष्ट्रीय पंचांग व कैलेंडर सुधार समिति द्वारा स्वीकृत लाहिड़ी चित्रा पक्ष (180°) मानक आधारित गणना।'}
                </div>
              </div>
            </div>

            {/* Interactive Gemini Google Search Grounding Verifier */}
            <div className="obsidian-surface-sub rounded-2xl p-4 sm:p-5 space-y-4 border border-[var(--ak-gold)]/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                  {isEn
                    ? 'Verify Observance Rule / Festival Tradition with Google Search Grounding'
                    : 'Google Search Grounding द्वारा धर्मशास्त्र व पंचांग नियम सत्यापित करें'}
                </div>
                <select
                  aria-label="Context Type"
                  value={groundingCtx}
                  onChange={(e) => setGroundingCtx(e.target.value as typeof groundingCtx)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs text-[var(--ak-text)]"
                >
                  <option value="festival">{isEn ? 'Festival / Vrat Rule' : 'पर्व / व्रत नियम'}</option>
                  <option value="muhurat">{isEn ? 'Muhurat Rule' : 'मुहूर्त नियम'}</option>
                  <option value="calendar">{isEn ? 'Regional Calendar' : 'क्षेत्रीय कैलेंडर'}</option>
                  <option value="general">{isEn ? 'General Panchang' : 'सामान्य पंचांग'}</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-2">
                {(isEn
                  ? [
                      'Why does Vaishnava Ekadashi differ from Smarta Ekadashi?',
                      'Explain Pradosh Vrat vs Nishita Kaal rule in Dharma Sindhu.',
                      'Why is Guru or Shukra Asta avoided in Vivah Muhurat?',
                    ]
                  : [
                      'स्मार्त और वैष्णव एकादशी की तिथि में अंतर क्यों होता है?',
                      'महाशिवरात्रि और जन्माष्टमी में निशीथ काल का नियम क्या है?',
                      'विवाह व गृह प्रवेश में खरमास और गुरु-शुक्र अस्त क्यों वर्जित रहते हैं?',
                    ]
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => void handleAskGrounding(preset)}
                    className="px-3 py-1.5 rounded-lg obsidian-btn-outline text-[11px] cursor-pointer text-left"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={groundingQuery}
                  onChange={(e) => setGroundingQuery(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Ask about Dharmashastra observance rule, Parana, or regional calendar...'
                      : 'व्रत नियम, पारण, मुहूर्त या राष्ट्रीय पंचांग संदर्भ के बारे में पूछें...'
                  }
                  className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs sm:text-sm text-[var(--ak-text)]"
                />
                <button
                  type="button"
                  disabled={isGroundingLoading || !groundingQuery.trim()}
                  onClick={() => void handleAskGrounding()}
                  className="min-h-[42px] px-5 rounded-xl obsidian-btn-gold text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {isGroundingLoading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>{isEn ? 'Verify with Search' : 'संदर्भ सत्यापित करें'}</span>
                </button>
              </div>

              {groundingError && (
                <div role="alert" className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                  {groundingError}
                </div>
              )}

              {groundingResult && (
                <div className="space-y-3 pt-2 border-t border-[var(--ak-border)]">
                  <div className="text-xs sm:text-sm text-[var(--ak-text)] whitespace-pre-line leading-relaxed">
                    {groundingResult.explanation}
                  </div>
                  <div className="text-[11px] text-amber-300">
                    {groundingResult.disclaimer}
                  </div>
                  {groundingResult.citations.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-[var(--ak-gold)]">
                        {isEn ? 'Google Search Grounding Citations:' : 'सत्यापित वेब स्रोत (Citations):'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {groundingResult.citations.map((c, idx) => (
                          <a
                            key={`${c.uri}-${idx}`}
                            href={c.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2.5 rounded-lg bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] hover:border-[var(--ak-gold)] flex items-center justify-between gap-2 text-xs text-[var(--ak-gold-champagne)]"
                          >
                            <span className="truncate">{c.title}</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      <AstrologerConsultStrip
        variant="obsidian"
        language={language}
        activeKundli={kundli}
        contextTopic={isEn ? 'Panchang, Muhurat & Vrat Consultation' : 'पंचांग, शुभ मुहूर्त एवं व्रत परामर्श'}
      />
    </div>
  );
};

function renderMuhuratDayCard(
  day: MuhuratDayResult,
  isEn: boolean,
  onInspectDate: (dateIso: string, tab?: PanchangPortalTab) => void
) {
  return (
    <div
      key={day.dateIso}
      className={`obsidian-surface-sub rounded-xl p-4 border space-y-3 text-xs ${
        day.isGenerallyAuspicious
          ? 'border-emerald-500/45'
          : 'border-[var(--ak-border)]/70'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[var(--ak-border)]/50">
        <div>
          <div className="flex flex-wrap items-center gap-2 tabular-nums">
            <span className="text-sm font-bold text-[var(--ak-gold-champagne)]">
              {day.dateIso} ({isEn ? day.varaEn : day.varaHi})
            </span>
            <span
              className={`font-bold ${
                day.isGenerallyAuspicious ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {isEn ? day.verdictEn : day.verdictHi} · {day.generalScore}/100
            </span>
          </div>
          <div className="text-[11px] text-[var(--ak-muted)] mt-0.5 tabular-nums">
            {day.hinduMonthHi} · {day.pakshaHi} · {isEn ? day.tithiNameEn : day.tithiNameHi} ·{' '}
            {isEn ? day.nakshatraNameEn : day.nakshatraNameHi} · {isEn ? 'Sunrise:' : 'सूर्योदय:'} {day.sunriseLocal}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onInspectDate(day.dateIso, 'complete')}
          className="px-3 py-1.5 rounded-lg obsidian-btn-outline text-[11px] font-semibold cursor-pointer whitespace-nowrap self-start"
        >
          {isEn ? 'Full Panchang →' : 'पंचांग खोलें →'}
        </button>
      </div>

      {/* Personalized Chandra & Tara Bala Overlay */}
      {day.personalized && (
        <div className="rounded-xl p-3 bg-[var(--ak-bg-secondary)] border border-[var(--ak-gold)]/35 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[var(--ak-gold-champagne)]">
              {isEn ? 'Personalized Compatibility:' : 'व्यक्तिगत कुंडली अनुकूलता:'}{' '}
              {day.personalized.personalizedScore}/100
            </span>
            <span className="text-[11px] text-emerald-300 font-semibold">
              {isEn ? day.personalized.personalizedVerdictEn : day.personalized.personalizedVerdictHi}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className={day.personalized.chandraBalaPassed ? 'text-emerald-300' : 'text-amber-300'}>
              • {isEn ? day.personalized.chandraBalaNoteEn : day.personalized.chandraBalaNoteHi}
            </div>
            <div className={day.personalized.taraBalaPassed ? 'text-emerald-300' : 'text-amber-300'}>
              • {isEn ? day.personalized.taraBalaNoteEn : day.personalized.taraBalaNoteHi}
            </div>
          </div>
          <div className="text-[11px] text-[var(--ak-muted)]">
            {isEn ? day.personalized.natalDashaSupportEn : day.personalized.natalDashaSupportHi}
          </div>
        </div>
      )}

      {/* Factor Checks & Windows */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1">
          <div className="font-semibold text-[var(--ak-gold)]">
            {isEn ? 'Vedic Rule Checklist:' : 'शास्त्रीय नियम परीक्षण:'}
          </div>
          {day.factors.map((f) => (
            <div key={f.id} className="flex items-start gap-1.5 text-[11px]">
              <span className={f.passed ? 'text-emerald-400' : 'text-amber-400'}>
                {f.passed ? '✓' : '✗'}
              </span>
              <span className="text-[var(--ak-muted)]">
                <strong className="text-[var(--ak-text)]">{isEn ? f.labelEn : f.labelHi}:</strong>{' '}
                {isEn ? f.detailEn : f.detailHi}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-2 tabular-nums">
          <div>
            <div className="font-semibold text-emerald-400">
              {isEn ? 'Best Lagna Shuddhi & Timing Windows:' : 'शुभ लग्न शुद्धि व मुहूर्त समय:'}
            </div>
            <div className="text-[11px] text-[var(--ak-text)] mt-0.5">
              {isEn ? 'Primary:' : 'मुख्य:'} <strong>{day.bestWindowLocal}</strong>
            </div>
            {day.lagnaWindows.map((lw, i) => (
              <div key={i} className="text-[11px] text-[var(--ak-muted)]">
                • {isEn ? lw.lagnaRashiEn : lw.lagnaRashiHi} लग्न: {lw.startLocal} – {lw.endLocal} ({isEn ? lw.noteEn : lw.noteHi})
              </div>
            ))}
          </div>
          <div>
            <div className="font-semibold text-amber-400">
              {isEn ? 'Avoid Windows:' : 'वर्जित / त्याज्य काल:'}
            </div>
            {day.avoidWindows.map((av, i) => (
              <div key={i} className="text-[11px] text-[var(--ak-muted)]">• {av}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
