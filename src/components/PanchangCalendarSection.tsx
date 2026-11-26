import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { CURATED_CITIES } from '../data/indianCities';
import { calculateMonthlyPanchang } from '../lib/panchangEngine';
import { fetchWithTimeout } from '../lib/httpClient';
import type {
  AyanamsaCode,
  ChoghadiyaSlot,
  CityOption,
  KundliResult,
  PanchangFestivalItem,
  PanchangMonthSummary,
  PanchangReport,
} from '../types/kundli';

interface PanchangCalendarSectionProps {
  kundli?: KundliResult | null;
  language?: 'hi-IN' | 'en-IN';
  defaultAyanamsa?: AyanamsaCode;
}

const MONTHS_HI = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
];

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const AYANAMSA_OPTIONS: { code: AyanamsaCode; hi: string; en: string }[] = [
  { code: 'LAHIRI', hi: 'लाहिड़ी (चित्रपक्ष)', en: 'Lahiri (Chitrapaksha)' },
  { code: 'KP', hi: 'कृष्णमूर्ति (KP)', en: 'Krishnamurti (KP)' },
  { code: 'RAMAN', hi: 'बी.वी. रमन', en: 'B.V. Raman' },
  { code: 'TRUE_CITRA', hi: 'सत्य चित्रा', en: 'True Citra' },
  { code: 'YUKTESHWAR', hi: 'श्री युक्तेश्वर', en: 'Sri Yukteshwar' },
  { code: 'FAGAN_BRADLEY', hi: 'फ़ैगन-ब्रैडली', en: 'Fagan-Bradley' },
];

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

function formatDisplayLunarTime(raw: string | undefined, isEn: boolean): string {
  if (!raw) return '—';
  if (raw === 'चंद्रोदय नहीं') return isEn ? 'No Moonrise' : 'चंद्रोदय नहीं';
  if (raw === 'चंद्रास्त नहीं') return isEn ? 'No Moonset' : 'चंद्रास्त नहीं';
  return raw;
}

function formatEndTime(raw: string | undefined, isEn: boolean): string {
  if (!raw) return '—';
  return isEn ? `Until ${raw}` : `${raw} तक`;
}

export const PanchangCalendarSection: React.FC<PanchangCalendarSectionProps> = ({
  kundli,
  language = 'hi-IN',
  defaultAyanamsa = 'LAHIRI',
}) => {
  const isEn = language.startsWith('en');

  const initialCity = kundli?.birthDetails.city || CURATED_CITIES[0];
  const initialToday = getLocalTodayIso(initialCity.timezone || 'Asia/Kolkata');
  const [initY, initM] = initialToday.split('-').map(Number);

  const [selectedCity, setSelectedCity] = useState<CityOption>(initialCity);
  const [ayanamsa, setAyanamsa] = useState<AyanamsaCode>(defaultAyanamsa);
  const [year, setYear] = useState<number>(initY);
  const [month, setMonth] = useState<number>(initM);
  const [selectedDateIso, setSelectedDateIso] = useState<string>(initialToday);
  const [monthData, setMonthData] = useState<PanchangMonthSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [choghadiyaTab, setChoghadiyaTab] = useState<'day' | 'night'>('day');
  const [eventFilter, setEventFilter] = useState<'all' | 'festivals' | 'lunar' | 'ekadashi'>('all');

  // City search state
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<CityOption[]>([]);
  const [isSearchingCity, setIsSearchingCity] = useState(false);

  const detailRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAyanamsa(defaultAyanamsa);
  }, [defaultAyanamsa]);

  // Global city search via /api/cities + instant local curated city matching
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
                (existing) =>
                  existing.id === item.id ||
                  (Math.abs(existing.latitude - item.latitude) < 0.05 &&
                    Math.abs(existing.longitude - item.longitude) < 0.05)
              )
            ) {
              combined.push(item);
            }
          }
          setCityResults(combined.slice(0, 8));
        }
      } catch {
        // Retain local matches silently
      } finally {
        if (!cancelled) setIsSearchingCity(false);
      }
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cityQuery]);

  // Load monthly Swiss Ephemeris Panchang
  useEffect(() => {
    let cancelled = false;
    const fetchMonth = async () => {
      setIsLoading(true);
      try {
        const res = await fetchWithTimeout('/api/panchang/month', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            year,
            month,
            city: selectedCity,
            ayanamsa,
          }),
          timeoutMs: 14_000,
        });
        if (res.ok) {
          const data = (await res.json()) as PanchangMonthSummary;
          if (!cancelled && Array.isArray(data?.days) && data.days.length > 0) {
            setMonthData(data);
            setIsLoading(false);
            return;
          }
        }
      } catch {
        // Fallback to client engine
      }
      if (!cancelled) {
        setMonthData(calculateMonthlyPanchang({ year, month, city: selectedCity }));
        setIsLoading(false);
      }
    };
    void fetchMonth();
    return () => {
      cancelled = true;
    };
  }, [year, month, selectedCity, ayanamsa]);

  // Keep selected date synchronized inside viewed month
  useEffect(() => {
    if (!monthData?.days?.length) return;
    const exists = monthData.days.some((d) => d.dateIso === selectedDateIso);
    if (!exists) {
      const todayInCity = getLocalTodayIso(selectedCity.timezone || 'Asia/Kolkata');
      const todayMatch = monthData.days.find((d) => d.dateIso === todayInCity);
      setSelectedDateIso(todayMatch ? todayMatch.dateIso : monthData.days[0].dateIso);
    }
  }, [monthData, selectedCity.timezone, selectedDateIso]);

  const todayIso = useMemo(
    () => getLocalTodayIso(selectedCity.timezone || 'Asia/Kolkata'),
    [selectedCity.timezone]
  );

  const selectedDay: PanchangReport | null = useMemo(() => {
    if (!monthData?.days?.length) return null;
    return (
      monthData.days.find((d) => d.dateIso === selectedDateIso) || monthData.days[0]
    );
  }, [monthData, selectedDateIso]);

  // Leading empty cells for Sun-Sat grid
  const leadingEmptyDays = useMemo(() => {
    const firstUtc = new Date(Date.UTC(year, month - 1, 1));
    return firstUtc.getUTCDay(); // 0=Sun..6=Sat
  }, [year, month]);

  const monthEvents = useMemo(() => {
    if (!monthData?.days) return [];
    const list: { day: PanchangReport; item: PanchangFestivalItem }[] = [];
    for (const day of monthData.days) {
      const fests = day.festivals || [];
      for (const item of fests) {
        list.push({ day, item });
      }
    }
    return list.filter(({ item }) => {
      if (eventFilter === 'all') return true;
      if (eventFilter === 'festivals') return item.type === 'festival' || item.type === 'vrat' || item.type === 'sankranti';
      if (eventFilter === 'lunar') return item.type === 'purnima' || item.type === 'amavasya';
      if (eventFilter === 'ekadashi') return item.type === 'ekadashi';
      return true;
    });
  }, [monthData, eventFilter]);

  const handlePrevMonth = () => {
    if (month === 1) {
      setYear((y) => Math.max(1950, y - 1));
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setYear((y) => Math.min(2050, y + 1));
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const tIso = getLocalTodayIso(selectedCity.timezone || 'Asia/Kolkata');
    const [ty, tm] = tIso.split('-').map(Number);
    setYear(ty);
    setMonth(tm);
    setSelectedDateIso(tIso);
  };

  const handleStepDay = (delta: number) => {
    if (!selectedDay) return;
    const [cy, cm, cd] = selectedDay.dateIso.split('-').map(Number);
    const nextDt = new Date(Date.UTC(cy, cm - 1, cd + delta));
    const nextIso = nextDt.toISOString().slice(0, 10);
    const ny = nextDt.getUTCFullYear();
    const nm = nextDt.getUTCMonth() + 1;
    if (ny !== year) setYear(ny);
    if (nm !== month) setMonth(nm);
    setSelectedDateIso(nextIso);
  };

  const yearOptions = useMemo(() => {
    const arr: number[] = [];
    for (let y = 1950; y <= 2050; y++) arr.push(y);
    return arr;
  }, []);

  const hinduMonthRangeLabel = useMemo(() => {
    if (!monthData?.days?.length) return '';
    const first = monthData.days[0];
    const last = monthData.days[monthData.days.length - 1];
    const m1 = isEn ? first.hinduMonthEn : first.hinduMonthHi;
    const m2 = isEn ? last.hinduMonthEn : last.hinduMonthHi;
    const vs = first.vikramSamvat;
    if (!m1) return '';
    const monthPart = m1 === m2 ? m1 : `${m1} – ${m2}`;
    return isEn
      ? `${monthPart} · Vikram Samvat ${vs || ''}`
      : `${monthPart} मास · विक्रम संवत् ${vs || ''}`;
  }, [monthData, isEn]);

  const activeChoghadiyas: ChoghadiyaSlot[] =
    choghadiyaTab === 'day'
      ? selectedDay?.dayChoghadiya || []
      : selectedDay?.nightChoghadiya || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12 space-y-6">
      {/* 1. LUXURY VEDIC PANCHANG CALENDAR HERO HEADER */}
      <section className="obsidian-card rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--ak-border)]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ak-gold)]">
              <CalendarIcon className="w-4 h-4" />
              <span>
                {isEn
                  ? 'SWISS EPHEMERIS · DRIK GANITA PANCHANG CALENDAR'
                  : 'SWISS EPHEMERIS · दृक् गणित वैदिक पंचांग कैलेंडर'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--ak-gold-champagne)]">
              {isEn ? 'Monthly Vedic Panchang Calendar' : 'मासिक वैदिक पंचांग एवं मुहूर्त कैलेंडर'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ak-muted)] max-w-3xl leading-relaxed">
              {isEn
                ? 'Explore monthly Tithi, Nakshatra, Yoga, Karana, Hindu Maas, Vikram Samvat, Sunrise/Sunset, Moonrise/Moonset, Rahu/Yamaganda/Gulika Kaal, Day & Night Choghadiya, Purnima, Amavasya, Ekadashi & Festivals.'
                : 'किसी भी माह व स्थान के लिए तिथि, नक्षत्र, योग, करण, हिंदू मास, विक्रम संवत्, सूर्योदय-सूर्यास्त, चंद्रोदय-चंद्रास्त, राहु-यमगंड-गुलिक काल, दिन व रात्रि चौघड़िया, पूर्णिमा, अमावस्या एवं प्रमुख व्रत-त्योहार देखें।'}
            </p>
          </div>

          {hinduMonthRangeLabel && (
            <div className="obsidian-surface-sub rounded-xl px-4 py-3 text-xs sm:text-sm shrink-0 tabular-nums">
              <div className="text-[var(--ak-muted)] text-[11px]">
                {isEn ? 'Hindu Calendar Alignment' : 'हिंदू पंचांग संवत् एवं मास'}
              </div>
              <div className="mt-0.5 font-bold text-[var(--ak-gold-champagne)]">
                {hinduMonthRangeLabel}
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--ak-muted)]">
                {selectedCity.nameHi} ({selectedCity.timezone})
              </div>
            </div>
          )}
        </div>

        {/* Month / Year / Today + Location + Search + Ayanamsa Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          {/* Month Navigation Group */}
          <div className="md:col-span-5 space-y-1.5">
            <span className="block text-xs font-semibold text-[var(--ak-gold)]">
              {isEn ? 'Month & Year' : 'माह एवं वर्ष चुनें'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label={isEn ? 'Previous Month' : 'पिछला माह'}
                className="min-h-[44px] min-w-[44px] rounded-xl obsidian-btn-outline flex items-center justify-center cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <select
                aria-label={isEn ? 'Select Month' : 'माह चुनें'}
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)]"
              >
                {(isEn ? MONTHS_EN : MONTHS_HI).map((label, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {label}
                  </option>
                ))}
              </select>

              <select
                aria-label={isEn ? 'Select Year' : 'वर्ष चुनें'}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-24 min-h-[44px] px-2.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] tabular-nums focus:outline-none focus:border-[var(--ak-gold)]"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleNextMonth}
                aria-label={isEn ? 'Next Month' : 'अगला माह'}
                className="min-h-[44px] min-w-[44px] rounded-xl obsidian-btn-outline flex items-center justify-center cursor-pointer shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleJumpToday}
                className="min-h-[44px] px-3.5 rounded-xl obsidian-btn-gold text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
              >
                {isEn ? 'Today' : 'आज'}
              </button>
            </div>
          </div>

          {/* City Selector + Global Search */}
          <div className="md:col-span-4 space-y-1.5 relative">
            <label
              htmlFor="pcal-city-select"
              className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ak-gold)]"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{isEn ? 'Location (Sunrise / Rise-Set)' : 'स्थान (सूर्योदय व टाइमज़ोन)'}</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <select
                id="pcal-city-select"
                value={selectedCity.id}
                onChange={(e) => {
                  const found =
                    CURATED_CITIES.find((c) => c.id === e.target.value) ||
                    (kundli?.birthDetails.city.id === e.target.value
                      ? kundli.birthDetails.city
                      : null);
                  if (found) setSelectedCity(found);
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs sm:text-sm text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)]"
              >
                {kundli && !CURATED_CITIES.some((c) => c.id === kundli.birthDetails.city.id) && (
                  <option value={kundli.birthDetails.city.id}>
                    ★ {kundli.birthDetails.city.nameHi}
                  </option>
                )}
                {!CURATED_CITIES.some((c) => c.id === selectedCity.id) &&
                  selectedCity.id !== kundli?.birthDetails.city.id && (
                    <option value={selectedCity.id}>
                      {selectedCity.nameHi} ({selectedCity.nameEn})
                    </option>
                  )}
                {CURATED_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameHi} ({c.nameEn})
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--ak-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={isEn ? 'Search any city...' : 'कोई भी शहर खोजें...'}
                  aria-label={isEn ? 'Search city worldwide' : 'शहर खोजें'}
                  className="w-full min-h-[44px] pl-8 pr-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs sm:text-sm text-[var(--ak-text)] placeholder:text-[var(--ak-muted)]/70 focus:outline-none focus:border-[var(--ak-gold)]"
                />
                {cityQuery.trim().length >= 2 && (
                  <div className="absolute left-0 right-0 top-[48px] z-30 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-gold)]/50 shadow-2xl max-h-60 overflow-y-auto">
                    {isSearchingCity && cityResults.length === 0 ? (
                      <div className="px-3 py-2.5 text-xs text-[var(--ak-muted)]">
                        {isEn ? 'Searching...' : 'खोज जारी है...'}
                      </div>
                    ) : cityResults.length === 0 ? (
                      <div className="px-3 py-2.5 text-xs text-[var(--ak-muted)]">
                        {isEn ? 'No matching city found' : 'कोई शहर नहीं मिला'}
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
                          className="w-full text-left px-3 py-2.5 text-xs hover:bg-[var(--ak-card-elevated)] border-b border-[var(--ak-border)]/40 last:border-b-0 cursor-pointer"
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

          {/* Ayanamsa Selector */}
          <div className="md:col-span-3 space-y-1.5">
            <label
              htmlFor="pcal-ayanamsa"
              className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ak-gold)]"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{isEn ? 'Ayanamsa System' : 'अयनांश पद्धति'}</span>
            </label>
            <select
              id="pcal-ayanamsa"
              value={ayanamsa}
              onChange={(e) => setAyanamsa(e.target.value as AyanamsaCode)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs sm:text-sm text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)]"
            >
              {AYANAMSA_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {isEn ? opt.en : opt.hi}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Convention & Precision Readout */}
        {monthData && (
          <div className="text-xs text-[var(--ak-muted)] pt-1 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-[var(--ak-gold-champagne)]">
                {isEn ? 'Calculation Convention:' : 'गणना विधि:'}
              </strong>{' '}
              {isEn ? monthData.conventionNoteEn : monthData.conventionNoteHi}
            </span>
            <span className="tabular-nums">
              {selectedCity.latitude.toFixed(2)}°N, {selectedCity.longitude.toFixed(2)}°E
            </span>
          </div>
        )}
      </section>

      {/* 2. MAIN WORKSPACE: MONTHLY CALENDAR GRID + SELECTED DATE DETAIL PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT (7 COLS): MONTHLY CALENDAR GRID */}
        <section className="lg:col-span-7 obsidian-card rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--ak-border)]">
            <h2 className="text-lg sm:text-xl font-display font-bold text-[var(--ak-gold-champagne)] tabular-nums">
              {isEn ? MONTHS_EN[month - 1] : MONTHS_HI[month - 1]} {year}
            </h2>
            {isLoading && (
              <div className="flex items-center gap-1.5 text-xs text-[var(--ak-gold)]">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>{isEn ? 'Calculating month...' : 'मासिक गणना जारी...'}</span>
              </div>
            )}
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[11px] sm:text-xs font-semibold text-[var(--ak-gold)]">
            {(isEn ? WEEKDAYS_EN : WEEKDAYS_HI).map((wd, idx) => (
              <div
                key={wd}
                className={`py-1.5 ${idx === 0 ? 'text-amber-300' : ''}`}
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Calendar Days Grid */}
          {!monthData ? (
            <div className="py-16 flex items-center justify-center gap-2 text-sm text-[var(--ak-muted)]">
              <RefreshCw className="w-4 h-4 animate-spin text-[var(--ak-gold)]" />
              <span>{isEn ? 'Loading Panchang Calendar...' : 'पंचांग कैलेंडर लोड हो रहा है...'}</span>
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {Array.from({ length: leadingEmptyDays }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  aria-hidden="true"
                  className="min-h-[58px] sm:min-h-[82px] rounded-xl bg-[var(--ak-bg-secondary)]/30"
                />
              ))}

              {monthData.days.map((day) => {
                const dayNum = Number(day.dateIso.slice(8, 10));
                const isSelected = selectedDay?.dateIso === day.dateIso;
                const isToday = day.dateIso === todayIso;
                const hasFestival = (day.festivals || []).some(
                  (f) => f.type === 'festival' || f.type === 'vrat' || f.type === 'sankranti'
                );
                const firstFestival = (day.festivals || []).find(
                  (f) => f.type === 'festival' || f.type === 'vrat' || f.type === 'sankranti'
                );

                return (
                  <button
                    key={day.dateIso}
                    type="button"
                    onClick={() => {
                      setSelectedDateIso(day.dateIso);
                    }}
                    aria-label={`${day.dateIso} ${isEn ? day.tithiNameEn : day.tithiNameHi}`}
                    aria-pressed={isSelected}
                    className={`min-h-[60px] sm:min-h-[86px] p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer relative ${
                      isSelected
                        ? 'bg-[var(--ak-card-elevated)] border-[var(--ak-gold)] shadow-[0_0_0_1px_rgba(198,161,91,0.4)]'
                        : isToday
                        ? 'bg-[var(--ak-bg-secondary)] border-[var(--ak-gold-champagne)]/60 hover:border-[var(--ak-gold)]'
                        : 'bg-[var(--ak-bg-secondary)]/70 border-[var(--ak-border)]/50 hover:border-[var(--ak-gold)]/50 hover:bg-[var(--ak-card-elevated)]/60'
                    }`}
                  >
                    {/* Top row: Date number + astronomical symbols */}
                    <div className="flex items-start justify-between gap-0.5 w-full">
                      <span
                        className={`text-xs sm:text-sm font-bold tabular-nums leading-none ${
                          isSelected
                            ? 'text-[var(--ak-gold-champagne)]'
                            : isToday
                            ? 'text-emerald-300'
                            : 'text-[var(--ak-text)]'
                        }`}
                      >
                        {dayNum}
                      </span>

                      <span className="flex items-center gap-0.5 text-[10px] leading-none shrink-0">
                        {day.isPurnima && (
                          <span
                            title={isEn ? 'Purnima (Full Moon)' : 'पूर्णिमा'}
                            className="text-amber-300"
                          >
                            ●
                          </span>
                        )}
                        {day.isAmavasya && (
                          <span
                            title={isEn ? 'Amavasya (New Moon)' : 'अमावस्या'}
                            className="text-indigo-300"
                          >
                            ◐
                          </span>
                        )}
                        {day.isEkadashi && (
                          <span
                            title={isEn ? 'Ekadashi' : 'एकादशी'}
                            className="text-emerald-300"
                          >
                            ✦
                          </span>
                        )}
                        {hasFestival && (
                          <span
                            title={firstFestival ? (isEn ? firstFestival.nameEn : firstFestival.nameHi) : undefined}
                            className="text-[var(--ak-gold)]"
                          >
                            ★
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Middle/Bottom: Tithi & optional festival label */}
                    <div className="mt-1 space-y-0.5 w-full overflow-hidden">
                      <div className="text-[10px] sm:text-[11px] font-medium text-[var(--ak-text)]/90 truncate leading-tight">
                        {isEn ? day.tithiNameEn : day.tithiNameHi}
                      </div>
                      <div className="hidden sm:block text-[10px] text-[var(--ak-muted)] truncate leading-tight">
                        {firstFestival
                          ? isEn
                            ? firstFestival.nameEn
                            : firstFestival.nameHi
                          : day.isPurnima
                          ? isEn
                            ? 'Purnima'
                            : 'पूर्णिमा'
                          : day.isAmavasya
                          ? isEn
                            ? 'Amavasya'
                            : 'अमावस्या'
                          : isEn
                          ? `${day.pakshaEn?.slice(0, 1) || ''} · ${day.nakshatraNameHi.slice(0, 6)}`
                          : `${day.pakshaHi.startsWith('शु') ? 'शु' : 'कृ'} · ${day.nakshatraNameHi.slice(0, 7)}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Clean Unboxed Legend */}
          <div className="pt-3 border-t border-[var(--ak-border)]/70 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] sm:text-xs text-[var(--ak-muted)]">
            <span className="flex items-center gap-1">
              <span className="text-amber-300">●</span>
              <span>{isEn ? 'Purnima' : 'पूर्णिमा'}</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="text-indigo-300">◐</span>
              <span>{isEn ? 'Amavasya' : 'अमावस्या'}</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="text-emerald-300">✦</span>
              <span>{isEn ? 'Ekadashi' : 'एकादशी'}</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="text-[var(--ak-gold)]">★</span>
              <span>{isEn ? 'Festival / Vrat' : 'पर्व / व्रत'}</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="text-emerald-300 font-bold">12</span>
              <span>{isEn ? 'Today' : 'आज की तिथि'}</span>
            </span>
          </div>
        </section>

        {/* RIGHT (5 COLS): SELECTED DATE COMPLETE DAILY PANCHANG */}
        <section
          ref={detailRef}
          className="lg:col-span-5 obsidian-card rounded-2xl p-5 sm:p-6 space-y-5"
        >
          {selectedDay ? (
            <>
              {/* Selected Date Banner + Prev/Next Day Steppers */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--ak-border)]">
                <div>
                  <div className="text-xs font-semibold text-[var(--ak-gold)] tabular-nums">
                    {selectedDay.dateIso} · {isEn ? selectedDay.varaEn : selectedDay.varaHi}
                  </div>
                  <h2 className="mt-0.5 text-xl sm:text-2xl font-display font-bold text-[var(--ak-gold-champagne)]">
                    {isEn ? selectedDay.tithiNameEn : selectedDay.tithiNameHi}
                  </h2>
                  <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                    {isEn
                      ? `${selectedDay.pakshaEn || ''} · ${selectedDay.hinduMonthEn || ''} (Amanta: ${selectedDay.amantaMonthEn || ''})`
                      : `${selectedDay.pakshaHi} · ${selectedDay.hinduMonthHi || ''} (अमांत: ${selectedDay.amantaMonthHi || ''})`}
                    {selectedDay.isAdhikMaas
                      ? isEn
                        ? ' · Adhik Maas'
                        : ' · अधिक मास'
                      : ''}
                  </div>
                  <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                    {isEn
                      ? `Vikram Samvat ${selectedDay.vikramSamvat || '—'} · Shaka ${selectedDay.shakaSamvat || '—'}`
                      : `विक्रम संवत् ${selectedDay.vikramSamvat || '—'} · शक संवत् ${selectedDay.shakaSamvat || '—'}`}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStepDay(-1)}
                    aria-label={isEn ? 'Previous Day' : 'पिछला दिन'}
                    className="min-h-[40px] min-w-[40px] rounded-lg obsidian-btn-outline flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepDay(1)}
                    aria-label={isEn ? 'Next Day' : 'अगला दिन'}
                    className="min-h-[40px] min-w-[40px] rounded-lg obsidian-btn-outline flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Festivals & Special Markers on Selected Date */}
              {selectedDay.festivals && selectedDay.festivals.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[var(--ak-gold)] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Festivals, Vrats & Lunar Observances' : 'इस दिन के पर्व, व्रत एवं विशेष योग'}</span>
                  </div>
                  <div className="space-y-2">
                    {selectedDay.festivals.map((fest) => (
                      <div
                        key={fest.id}
                        className="obsidian-surface-sub rounded-xl p-3 border border-[var(--ak-gold)]/30"
                      >
                        <div className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                          {isEn ? fest.nameEn : fest.nameHi}
                        </div>
                        <div className="mt-0.5 text-xs text-[var(--ak-muted)] leading-relaxed">
                          {isEn ? fest.descriptionEn : fest.descriptionHi}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Five Angas + Rashis */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Tithi' : 'तिथि'}</div>
                  <div className="mt-0.5 font-bold text-[var(--ak-gold-champagne)]">
                    {isEn ? selectedDay.tithiNameEn : selectedDay.tithiNameHi}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ak-muted)] tabular-nums">
                    {selectedDay.tithiPercentElapsed}% · {formatEndTime(selectedDay.tithiEndTimeLocal, isEn)}
                  </div>
                </div>

                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Nakshatra' : 'नक्षत्र एवं चरण'}</div>
                  <div className="mt-0.5 font-bold text-[var(--ak-text)]">
                    {selectedDay.nakshatraNameHi} ({isEn ? `P${selectedDay.nakshatraPada}` : `चरण ${selectedDay.nakshatraPada}`})
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ak-muted)] tabular-nums">
                    {selectedDay.nakshatraLordHi} · {formatEndTime(selectedDay.nakshatraEndTimeLocal, isEn)}
                  </div>
                </div>

                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Nitya Yoga' : 'नित्य योग'}</div>
                  <div className="mt-0.5 font-bold text-[var(--ak-text)]">
                    {isEn ? selectedDay.yogaNameEn : selectedDay.yogaNameHi}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ak-muted)]">
                    {isEn ? 'Sun-Moon Yoga' : 'सूर्य-चंद्र संयोग'}
                  </div>
                </div>

                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Karana & Rashi' : 'करण व राशि'}</div>
                  <div className="mt-0.5 font-bold text-[var(--ak-text)]">
                    {isEn ? selectedDay.karanaNameEn : selectedDay.karanaNameHi}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ak-muted)]">
                    {isEn ? 'Moon:' : 'चंद्र:'} {selectedDay.moonRashiHi} · {isEn ? 'Sun:' : 'सूर्य:'} {selectedDay.sunRashiHi}
                  </div>
                </div>
              </div>

              {/* Sunrise / Sunset / Moonrise / Moonset */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--ak-gold)] flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Sun & Moon Rise / Set Timings' : 'सूर्योदय, सूर्यास्त, चंद्रोदय एवं चंद्रास्त'}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs tabular-nums">
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[var(--ak-muted)]">
                      <Sunrise className="w-3.5 h-3.5 text-amber-300" />
                      <span>{isEn ? 'Sunrise' : 'सूर्योदय'}</span>
                    </span>
                    <span className="font-mono-tabular font-bold text-[var(--ak-text)]">
                      {selectedDay.sunriseLocal}
                    </span>
                  </div>
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[var(--ak-muted)]">
                      <Sunset className="w-3.5 h-3.5 text-amber-400" />
                      <span>{isEn ? 'Sunset' : 'सूर्यास्त'}</span>
                    </span>
                    <span className="font-mono-tabular font-bold text-[var(--ak-text)]">
                      {selectedDay.sunsetLocal}
                    </span>
                  </div>
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[var(--ak-muted)]">
                      <Moon className="w-3.5 h-3.5 text-indigo-300" />
                      <span>{isEn ? 'Moonrise' : 'चंद्रोदय'}</span>
                    </span>
                    <span className="font-mono-tabular font-bold text-[var(--ak-text)]">
                      {formatDisplayLunarTime(selectedDay.moonriseLocal, isEn)}
                    </span>
                  </div>
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[var(--ak-muted)]">
                      <Moon className="w-3.5 h-3.5 text-[var(--ak-muted)]" />
                      <span>{isEn ? 'Moonset' : 'चंद्रास्त'}</span>
                    </span>
                    <span className="font-mono-tabular font-bold text-[var(--ak-text)]">
                      {formatDisplayLunarTime(selectedDay.moonsetLocal, isEn)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Shubh & Ashubh Muhurats */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--ak-gold)] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Abhijit Muhurat & Kaal Windows' : 'शुभ मुहूर्त एवं वर्जित काल'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs tabular-nums">
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="font-semibold text-emerald-400">
                      {isEn ? 'Abhijit Muhurat' : 'अभिजीत मुहूर्त'}
                    </span>
                    <span className="font-mono-tabular font-bold text-[var(--ak-gold-champagne)]">
                      {selectedDay.abhijitMuhurat}
                    </span>
                  </div>
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-400">
                      {isEn ? 'Rahu Kaal' : 'राहुकाल'}
                    </span>
                    <span className="font-mono-tabular font-bold text-[var(--ak-text)]">
                      {selectedDay.rahuKaal}
                    </span>
                  </div>
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--ak-muted)]">
                      {isEn ? 'Yamaganda Kaal' : 'यमगंड काल'}
                    </span>
                    <span className="font-mono-tabular font-semibold text-[var(--ak-text)]">
                      {selectedDay.yamagandaKaal}
                    </span>
                  </div>
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--ak-muted)]">
                      {isEn ? 'Gulika Kaal' : 'गुलिक काल'}
                    </span>
                    <span className="font-mono-tabular font-semibold text-[var(--ak-text)]">
                      {selectedDay.gulikaKaal}
                    </span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-[var(--ak-muted)]">
              {isEn ? 'Select a day to view Panchang details.' : 'विवरण देखने के लिए कैलेंडर से किसी तिथि का चयन करें।'}
            </div>
          )}
        </section>
      </div>

      {/* 3. CHOGHADIYA TABLE & MONTHLY FESTIVALS / VRATS INDEX */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* CHOGHADIYA (DAY & NIGHT 8+8 SLOTS) */}
        <section className="lg:col-span-7 obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--ak-border)]">
            <div>
              <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
                {isEn
                  ? `Choghadiya Muhurat (${selectedDay?.dateIso || ''})`
                  : `दैनिक चौघड़िया मुहूर्त (${selectedDay?.dateIso || ''})`}
              </h3>
              <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                {isEn
                  ? 'Divides Dinamana (Sunrise→Sunset) and Ratrimana (Sunset→Next Sunrise) into 8 auspicious/inauspicious spans.'
                  : 'दिनमान (सूर्योदय→सूर्यास्त) एवं रात्रिमान (सूर्यास्त→अगला सूर्योदय) के 8–8 पारंपरिक चौघड़िया खंड।'}
              </p>
            </div>

            <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub">
              <button
                type="button"
                onClick={() => setChoghadiyaTab('day')}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  choghadiyaTab === 'day'
                    ? 'obsidian-btn-gold'
                    : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                }`}
              >
                {isEn ? 'Day (8 Slots)' : 'दिन का चौघड़िया'}
              </button>
              <button
                type="button"
                onClick={() => setChoghadiyaTab('night')}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  choghadiyaTab === 'night'
                    ? 'obsidian-btn-gold'
                    : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                }`}
              >
                {isEn ? 'Night (8 Slots)' : 'रात्रि चौघड़िया'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs tabular-nums">
            {activeChoghadiyas.map((slot, idx) => (
              <div
                key={`${choghadiyaTab}-${idx}`}
                className="obsidian-surface-sub rounded-xl p-3.5 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-bold text-sm ${
                        slot.isAuspicious ? 'text-emerald-300' : 'text-amber-400'
                      }`}
                    >
                      {isEn ? slot.nameEn : slot.nameHi}
                    </span>
                    <span className="text-[11px] text-[var(--ak-muted)]">
                      ({isEn ? slot.rulerEn : slot.rulerHi})
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--ak-muted)] mt-0.5">
                    {isEn ? slot.natureLabelEn : slot.natureLabelHi}
                  </div>
                </div>

                <div className="text-right font-mono-tabular font-semibold text-[var(--ak-gold-champagne)] whitespace-nowrap">
                  {slot.startTime} – {slot.endTime}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* MONTHLY FESTIVALS, VRATS, PURNIMA & AMAVASYA INDEX */}
        <section className="lg:col-span-5 obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="space-y-2.5 pb-3 border-b border-[var(--ak-border)]">
            <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
              {isEn
                ? `Festivals, Purnima & Amavasya — ${MONTHS_EN[month - 1]} ${year}`
                : `${MONTHS_HI[month - 1]} ${year} — व्रत, पर्व, पूर्णिमा व अमावस्या`}
            </h3>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', hi: 'सभी', en: 'All' },
                  { id: 'festivals', hi: 'पर्व व व्रत', en: 'Festivals' },
                  { id: 'lunar', hi: 'पूर्णिमा / अमावस्या', en: 'Purnima / Amavasya' },
                  { id: 'ekadashi', hi: 'एकादशी', en: 'Ekadashi' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEventFilter(tab.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    eventFilter === tab.id
                      ? 'obsidian-btn-gold'
                      : 'obsidian-surface-sub text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                  }`}
                >
                  {isEn ? tab.en : tab.hi}
                </button>
              ))}
            </div>
          </div>

          {monthEvents.length === 0 ? (
            <div className="py-6 text-xs text-[var(--ak-muted)]">
              {isEn
                ? 'No matching observances in this filter for the current month.'
                : 'इस श्रेणी में इस माह कोई विशेष पर्व या तिथि नहीं है।'}
            </div>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {monthEvents.map(({ day, item }) => {
                const isActive = selectedDay?.dateIso === day.dateIso;
                return (
                  <button
                    key={`${day.dateIso}-${item.id}`}
                    type="button"
                    onClick={() => {
                      setSelectedDateIso(day.dateIso);
                      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--ak-card-elevated)] border-[var(--ak-gold)]'
                        : 'obsidian-surface-sub border-transparent hover:border-[var(--ak-gold)]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                        {isEn ? item.nameEn : item.nameHi}
                      </span>
                      <span className="text-xs font-mono-tabular text-[var(--ak-gold)] shrink-0">
                        {day.dateIso}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[var(--ak-muted)]">
                      {isEn ? item.descriptionEn : item.descriptionHi} ·{' '}
                      {isEn ? day.varaEn : day.varaHi}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
