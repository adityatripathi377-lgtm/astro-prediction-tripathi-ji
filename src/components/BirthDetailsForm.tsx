import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin,
  Search,
  Trash2,
  UserCheck,
  Calendar,
  Clock,
  Sliders,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { CURATED_CITIES } from '../data/indianCities';
import { fetchWithTimeout } from '../lib/httpClient';
import type {
  AyanamsaCode,
  BirthDetails,
  CalculationSettings,
  CityOption,
  HouseSystemCode,
  NodeType,
  SavedKundliProfile,
} from '../types/kundli';

interface BirthDetailsFormProps {
  initialDetails?: BirthDetails | null;
  defaultAyanamsa?: AyanamsaCode;
  savedProfiles: SavedKundliProfile[];
  isSubmitting?: boolean;
  language?: 'hi-IN' | 'en-IN';
  onSubmit: (details: BirthDetails, shouldSave: boolean) => void;
  onLoadProfile: (profile: SavedKundliProfile) => void;
  onDeleteProfile: (id: string) => void;
}

const DEFAULT_CITY = CURATED_CITIES[0]; // New Delhi

function parseInitialTime(time24: string): {
  hour12: string;
  minute: string;
  second: string;
  period: 'AM' | 'PM';
} {
  const [hRaw = '09', mRaw = '30', sRaw = '00'] = time24.split(':');
  const h24 = Math.max(0, Math.min(23, Number(hRaw) || 0));
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    hour12: String(h12).padStart(2, '0'),
    minute: String(Math.max(0, Math.min(59, Number(mRaw) || 0))).padStart(2, '0'),
    second: String(Math.max(0, Math.min(59, Number(sRaw) || 0))).padStart(2, '0'),
    period,
  };
}

function to24HourString(
  hour12: string,
  minute: string,
  second: string,
  period: 'AM' | 'PM'
): string {
  let h = Number(hour12) || 12;
  if (period === 'AM' && h === 12) h = 0;
  else if (period === 'PM' && h < 12) h += 12;
  return `${String(h).padStart(2, '0')}:${minute}:${second}`;
}

export const BirthDetailsForm: React.FC<BirthDetailsFormProps> = ({
  initialDetails,
  defaultAyanamsa = 'LAHIRI',
  savedProfiles,
  isSubmitting = false,
  language = 'hi-IN',
  onSubmit,
  onLoadProfile,
  onDeleteProfile,
}) => {
  const isEn = language.startsWith('en');
  const initTime = parseInitialTime(initialDetails?.time || '09:30:00');

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [name, setName] = useState(initialDetails?.name || '');
  const [relation, setRelation] = useState(initialDetails?.relation || 'Self');
  const [date, setDate] = useState(initialDetails?.date || '1998-08-15');
  const [hour12, setHour12] = useState(initTime.hour12);
  const [minute, setMinute] = useState(initTime.minute);
  const [second, setSecond] = useState(initTime.second);
  const [period, setPeriod] = useState<'AM' | 'PM'>(initTime.period);
  const [timeCertainty, setTimeCertainty] = useState<'exact' | 'approx' | 'unknown'>('exact');

  const [selectedCity, setSelectedCity] = useState<CityOption | null>(
    initialDetails?.city || DEFAULT_CITY
  );
  const [cityQuery, setCityQuery] = useState(
    initialDetails?.city
      ? `${initialDetails.city.nameHi} (${initialDetails.city.stateOrCountry})`
      : `${DEFAULT_CITY.nameHi} (${DEFAULT_CITY.stateOrCountry})`
  );
  const [cityDirty, setCityDirty] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [remoteCities, setRemoteCities] = useState<CityOption[]>([]);
  const [isSearchingCity, setIsSearchingCity] = useState(false);
  const [isResolvingCity, setIsResolvingCity] = useState(false);

  const [manualCoordMode, setManualCoordMode] = useState(false);
  const [manualLat, setManualLat] = useState(String(initialDetails?.city.latitude ?? 28.6139));
  const [manualLon, setManualLon] = useState(String(initialDetails?.city.longitude ?? 77.209));
  const [manualTz, setManualTz] = useState(initialDetails?.city.timezone ?? 'Asia/Kolkata');

  const [calcSettings, setCalcSettings] = useState<CalculationSettings>(
    initialDetails?.settings || {
      ayanamsa: defaultAyanamsa,
      nodeType: 'MEAN',
      houseSystem: 'W',
    }
  );

  const [shouldSave, setShouldSave] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const localMatches = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q || cityQuery.includes('(')) return CURATED_CITIES.slice(0, 8);
    return CURATED_CITIES.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(q) ||
        c.nameHi.toLowerCase().includes(q) ||
        c.stateOrCountry.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [cityQuery]);

  useEffect(() => {
    const q = cityQuery.trim();
    if (!showDropdown || q.length < 2 || q.includes('(')) {
      setRemoteCities([]);
      setIsSearchingCity(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingCity(true);
      try {
        const res = await fetchWithTimeout(`/api/cities?q=${encodeURIComponent(q)}`, {
          timeoutMs: 8_000,
        });
        if (res.ok) {
          const data = (await res.json()) as { cities?: CityOption[] };
          setRemoteCities(Array.isArray(data.cities) ? data.cities : []);
        }
      } catch {
        // Fallback cleanly
      } finally {
        setIsSearchingCity(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [cityQuery, showDropdown]);

  useEffect(() => {
    const handleOutside = (e: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, []);

  const mergedCityOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: CityOption[] = [];
    for (const c of [...localMatches, ...remoteCities]) {
      const key = `${c.nameEn.toLowerCase()}-${c.latitude.toFixed(1)}-${c.longitude.toFixed(1)}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(c);
      }
    }
    return list.slice(0, 10);
  }, [localMatches, remoteCities]);

  const handleSelectCity = (city: CityOption) => {
    setSelectedCity(city);
    setCityQuery(`${city.nameHi} (${city.stateOrCountry})`);
    setManualLat(String(city.latitude));
    setManualLon(String(city.longitude));
    setManualTz(city.timezone);
    setCityDirty(false);
    setShowDropdown(false);
    setFormError(null);
  };

  const handleFillSample = () => {
    const sampleCity =
      CURATED_CITIES.find((c) => c.id === 'in-varanasi') || CURATED_CITIES[0];
    setName('आरव त्रिपाठी');
    setRelation('Self');
    setDate('1995-11-14');
    setHour12('07');
    setMinute('45');
    setSecond('00');
    setPeriod('AM');
    setTimeCertainty('exact');
    handleSelectCity(sampleCity);
  };

  const resolveCityForSubmit = async (): Promise<CityOption | null> => {
    if (manualCoordMode) {
      const lat = Number(manualLat);
      const lon = Number(manualLon);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        setFormError('अक्षांश (Latitude) -90 से +90 के बीच होना चाहिए।');
        return null;
      }
      if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
        setFormError('देशांतर (Longitude) -180 से +180 के बीच होना चाहिए।');
        return null;
      }
      const label = cityQuery.split('(')[0]?.trim() || 'चयनित स्थान';
      return {
        id: 'manual-coord',
        nameHi: label,
        nameEn: label,
        stateOrCountry: 'Manual Coordinates',
        latitude: lat,
        longitude: lon,
        timezone: manualTz.trim() || 'Asia/Kolkata',
      };
    }

    let resolvedCity = selectedCity;
    if (cityDirty || !resolvedCity) {
      const q = cityQuery.trim();
      if (q.length < 2) {
        setFormError('कृपया जन्म स्थान (शहर का नाम) दर्ज करें और सूची से चुनें।');
        return null;
      }
      const exactLocal = CURATED_CITIES.find(
        (c) =>
          c.nameEn.toLowerCase() === q.toLowerCase() ||
          c.nameHi.toLowerCase() === q.toLowerCase()
      );
      if (exactLocal) {
        resolvedCity = exactLocal;
      } else if (mergedCityOptions.length > 0 && localMatches.length > 0) {
        resolvedCity = mergedCityOptions[0];
      } else {
        setIsResolvingCity(true);
        try {
          const res = await fetchWithTimeout(`/api/cities?q=${encodeURIComponent(q)}`, {
            timeoutMs: 8_000,
          });
          if (res.ok) {
            const data = (await res.json()) as { cities?: CityOption[] };
            if (Array.isArray(data.cities) && data.cities.length > 0) {
              resolvedCity = data.cities[0];
            }
          }
        } catch {
          // ignore
        } finally {
          setIsResolvingCity(false);
        }
      }
      if (!resolvedCity) {
        setFormError('लिखा गया शहर नहीं मिल सका। कृपया सही शहर का नाम चुनें।');
        return null;
      }
      handleSelectCity(resolvedCity);
    }
    return resolvedCity;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setStep(1);
      setFormError('कृपया जातक का नाम दर्ज करें।');
      return;
    }
    if (!date) {
      setStep(1);
      setFormError('कृपया जन्म की सही तारीख चुनें।');
      return;
    }

    const resolvedCity = await resolveCityForSubmit();
    if (!resolvedCity) return;

    setFormError(null);
    const time24 =
      timeCertainty === 'unknown'
        ? '12:00:00'
        : to24HourString(hour12, minute, second, period);

    onSubmit(
      {
        name: cleanName,
        relation,
        date,
        time: time24,
        city: resolvedCity,
        settings: calcSettings,
      },
      shouldSave
    );
  };

  const busy = isSubmitting || isResolvingCity;

  const stepsMeta = [
    { num: 1 as const, hi: '1. नाम व तिथि', en: '1. Identity & Date' },
    { num: 2 as const, hi: '2. जन्म समय', en: '2. Exact Time' },
    { num: 3 as const, hi: '3. जन्म स्थान', en: '3. Birth Place' },
    { num: 4 as const, hi: '4. अयनांश सेटिंग्स', en: '4. Calculation' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-24 lg:pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Royal Obsidian Astrolabe Card */}
        <div className="lg:col-span-5 obsidian-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--ak-gold)] tracking-wide">
              Swiss Ephemeris 2.10.3 · लाहिड़ी / KP / रमण अयनांश
            </p>
            <h1 className="mt-3 text-2xl sm:text-4xl font-display font-bold text-[var(--ak-text)] leading-tight text-balance">
              {isEn
                ? 'Generate Precision Vedic Birth Kundli'
                : 'सटीक वैदिक जन्म कुंडली निर्माण'}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ak-muted)]">
              {isEn
                ? 'Compute Lagna D1, Navamsha D9, all 16 Shodashvarga, Sudarshan Chakra, Shadbala, 337-point Ashtakvarga, 5-level Dashas & 19-chapter Horoscope.'
                : 'सही लग्न, नवांश (D9), सभी 16 शोडषवर्ग, सुदर्शन चक्र, षड्बल, 337-बिंदु अष्टकवर्ग, 5-स्तरीय दशा व 19-अध्याय जीवन फलादेश।'}
            </p>
          </div>

          <div className="mt-6 rounded-xl overflow-hidden border border-[var(--ak-border)] bg-[var(--ak-bg-secondary)] aspect-[4/3] relative">
            {!imgError ? (
              <img
                src="/src/assets/images/vedic_astrology_mandala_1795668773284.jpg"
                alt="वैदिक खगोलीय चक्र एवं नक्षत्र मंडल"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                <svg
                  viewBox="0 0 120 120"
                  className="w-24 h-24 text-[var(--ak-gold)] mb-2 animate-slow-orbit"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                >
                  <circle cx="60" cy="60" r="50" />
                  <polygon points="60,12 108,60 60,108 12,60" />
                  <circle cx="60" cy="60" r="14" />
                </svg>
                <span className="text-xs font-medium text-[var(--ak-gold-champagne)]">
                  वैदिक नक्षत्र एवं लग्न चक्र
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: 4-Step Birth Details Wizard */}
        <div className="lg:col-span-7 obsidian-card rounded-2xl p-5 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? 'Birth Details Entry' : 'जन्म विवरण प्रविष्टि'}
                </h2>
                <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                  {isEn ? '4 quick steps for astronomical accuracy' : 'सटीक गणना के लिए 4 सरल चरण'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleFillSample}
                className="text-xs font-semibold text-[var(--ak-gold)] hover:text-[var(--ak-gold-champagne)] underline self-start sm:self-auto cursor-pointer whitespace-nowrap"
              >
                {isEn ? 'Fill Sample Data' : 'उदाहरण विवरण भरें'}
              </button>
            </div>

            {/* Step Tabs */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {stepsMeta.map((s) => (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setStep(s.num)}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer truncate ${
                    step === s.num ? 'obsidian-btn-gold' : 'obsidian-btn-outline'
                  }`}
                >
                  {isEn ? s.en : s.hi}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5 flex-1 flex flex-col justify-between">
            <div className="space-y-5">
              {/* STEP 1: Identity, Relation & Date */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="kundli-name"
                      className="block text-sm font-semibold text-[var(--ak-text)] mb-1.5"
                    >
                      {isEn ? 'Full Name' : 'जातक का पूरा नाम'}
                    </label>
                    <input
                      id="kundli-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={isEn ? 'e.g., Aarav Sharma' : 'उदाहरण: आरव त्रिपाठी'}
                      maxLength={60}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="kundli-date"
                        className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ak-text)] mb-1.5"
                      >
                        <Calendar className="w-4 h-4 text-[var(--ak-gold)]" />
                        <span>{isEn ? 'Date of Birth' : 'जन्म तारीख'}</span>
                      </label>
                      <input
                        id="kundli-date"
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        max="2099-12-31"
                        min="1900-01-01"
                        className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] tabular-nums focus:outline-none focus:border-[var(--ak-gold)]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="kundli-relation"
                        className="block text-sm font-semibold text-[var(--ak-text)] mb-1.5"
                      >
                        {isEn ? 'Relation Tag' : 'संबंध श्रेणी'}
                      </label>
                      <select
                        id="kundli-relation"
                        value={relation}
                        onChange={(e) => setRelation(e.target.value)}
                        className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)]"
                      >
                        <option value="Self">{isEn ? 'Self' : 'स्वयं (Self)'}</option>
                        <option value="Spouse">{isEn ? 'Spouse / Partner' : 'जीवनसाथी (Spouse)'}</option>
                        <option value="Child">{isEn ? 'Child' : 'संतान (Child)'}</option>
                        <option value="Parent">{isEn ? 'Parent' : 'माता-पिता (Parent)'}</option>
                        <option value="Client">{isEn ? 'Client' : 'क्लाइंट (Client)'}</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Exact Birth Time */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ak-text)]">
                    <Clock className="w-4 h-4 text-[var(--ak-gold)]" />
                    <span>{isEn ? 'Exact Birth Time (AM/PM)' : 'सटीक जन्म समय (AM / PM)'}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <select
                      aria-label="घंटा"
                      value={hour12}
                      disabled={timeCertainty === 'unknown'}
                      onChange={(e) => setHour12(e.target.value)}
                      className="min-h-[46px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] tabular-nums disabled:opacity-50"
                    >
                      {Array.from({ length: 12 }, (_, i) => {
                        const val = String(i + 1).padStart(2, '0');
                        return (
                          <option key={val} value={val}>
                            {val} घं
                          </option>
                        );
                      })}
                    </select>

                    <select
                      aria-label="मिनट"
                      value={minute}
                      disabled={timeCertainty === 'unknown'}
                      onChange={(e) => setMinute(e.target.value)}
                      className="min-h-[46px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] tabular-nums disabled:opacity-50"
                    >
                      {Array.from({ length: 60 }, (_, i) => {
                        const val = String(i).padStart(2, '0');
                        return (
                          <option key={val} value={val}>
                            {val} मि
                          </option>
                        );
                      })}
                    </select>

                    <select
                      aria-label="सेकंड"
                      value={second}
                      disabled={timeCertainty === 'unknown'}
                      onChange={(e) => setSecond(e.target.value)}
                      className="min-h-[46px] px-3 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] tabular-nums disabled:opacity-50"
                    >
                      {Array.from({ length: 60 }, (_, i) => {
                        const val = String(i).padStart(2, '0');
                        return (
                          <option key={val} value={val}>
                            {val} से
                          </option>
                        );
                      })}
                    </select>

                    <div className="grid grid-cols-2 p-1 rounded-xl obsidian-surface-sub">
                      <button
                        type="button"
                        disabled={timeCertainty === 'unknown'}
                        onClick={() => setPeriod('AM')}
                        className={`text-xs font-semibold rounded-lg cursor-pointer ${
                          period === 'AM' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
                        }`}
                      >
                        AM
                      </button>
                      <button
                        type="button"
                        disabled={timeCertainty === 'unknown'}
                        onClick={() => setPeriod('PM')}
                        className={`text-xs font-semibold rounded-lg cursor-pointer ${
                          period === 'PM' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
                        }`}
                      >
                        PM
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-[var(--ak-muted)] mb-2">
                      {isEn ? 'Birth Time Accuracy' : 'जन्म समय की सटीकता'}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'exact', hi: 'सटीक समय (Exact)', en: 'Exact Time' },
                          { id: 'approx', hi: 'अनुमानित (±15 मि)', en: 'Approximate' },
                          { id: 'unknown', hi: 'अज्ञात (दोपहर 12)', en: 'Unknown (12 PM)' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTimeCertainty(opt.id)}
                          className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                            timeCertainty === opt.id ? 'obsidian-btn-gold' : 'obsidian-btn-outline'
                          }`}
                        >
                          {isEn ? opt.en : opt.hi}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Birth Place + Coordinates */}
              {step === 3 && (
                <div className="space-y-4">
                  <div ref={dropdownRef} className="relative">
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="kundli-city"
                        className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ak-text)]"
                      >
                        <MapPin className="w-4 h-4 text-[var(--ak-gold)]" />
                        <span>{isEn ? 'Birth City / Town' : 'जन्म स्थान (शहर / गाँव)'}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setManualCoordMode((m) => !m)}
                        className="text-xs text-[var(--ak-gold)] hover:underline cursor-pointer"
                      >
                        {manualCoordMode
                          ? isEn
                            ? 'Search City Instead'
                            : 'शहर खोजें'
                          : isEn
                            ? 'Enter Manual Lat/Lon'
                            : 'मैन्युअल अक्षांश/देशांतर'}
                      </button>
                    </div>

                    {!manualCoordMode ? (
                      <>
                        <div className="relative">
                          <Search className="w-4 h-4 text-[var(--ak-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="kundli-city"
                            type="text"
                            value={cityQuery}
                            onFocus={() => {
                              setShowDropdown(true);
                              if (cityQuery.includes('(')) setCityQuery('');
                            }}
                            onChange={(e) => {
                              setCityQuery(e.target.value);
                              setCityDirty(true);
                              setShowDropdown(true);
                            }}
                            placeholder="शहर का नाम लिखें (Varanasi, Jaipur, Mumbai, New York...)"
                            autoComplete="off"
                            className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)]"
                          />
                        </div>

                        {selectedCity && !cityDirty && (
                          <div className="mt-1.5 text-xs text-[var(--ak-muted)] tabular-nums">
                            {selectedCity.nameHi} · अक्षांश {selectedCity.latitude.toFixed(4)}° · देशांतर{' '}
                            {selectedCity.longitude.toFixed(4)}° · {selectedCity.timezone}
                          </div>
                        )}

                        {showDropdown && (
                          <div className="absolute left-0 right-0 mt-1.5 obsidian-card rounded-xl z-30 max-h-60 overflow-y-auto divide-y divide-[var(--ak-border)]">
                            {isSearchingCity && mergedCityOptions.length === 0 && (
                              <div className="px-4 py-3 text-xs text-[var(--ak-muted)]">
                                शहर खोजा जा रहा है...
                              </div>
                            )}
                            {mergedCityOptions.map((city) => (
                              <button
                                key={city.id}
                                type="button"
                                onClick={() => handleSelectCity(city)}
                                className="w-full text-left px-4 py-2.5 hover:bg-[var(--ak-bg-secondary)] flex items-center justify-between gap-2 cursor-pointer"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-[var(--ak-text)] truncate">
                                    {city.nameHi} {city.nameEn !== city.nameHi ? `(${city.nameEn})` : ''}
                                  </div>
                                  <div className="text-xs text-[var(--ak-muted)] truncate">
                                    {city.stateOrCountry} · {city.timezone}
                                  </div>
                                </div>
                                <span className="text-xs font-mono-tabular text-[var(--ak-gold)] shrink-0">
                                  {city.latitude.toFixed(2)}°, {city.longitude.toFixed(2)}°
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs text-[var(--ak-muted)] mb-1">Latitude</label>
                          <input
                            type="number"
                            step="0.0001"
                            value={manualLat}
                            onChange={(e) => setManualLat(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[var(--ak-muted)] mb-1">Longitude</label>
                          <input
                            type="number"
                            step="0.0001"
                            value={manualLon}
                            onChange={(e) => setManualLon(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[var(--ak-muted)] mb-1">Timezone</label>
                          <input
                            type="text"
                            value={manualTz}
                            onChange={(e) => setManualTz(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 4: Ayanamsa, Node & House System */}
              {step === 4 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ak-gold-champagne)]">
                    <Sliders className="w-4 h-4 text-[var(--ak-gold)]" />
                    <span>{isEn ? 'Astrological Calculation Settings' : 'खगोलीय गणना सेटिंग्स'}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-[var(--ak-muted)] mb-1">
                        {isEn ? 'Ayanamsa' : 'अयनांश'}
                      </label>
                      <select
                        value={calcSettings.ayanamsa}
                        onChange={(e) =>
                          setCalcSettings({
                            ...calcSettings,
                            ayanamsa: e.target.value as AyanamsaCode,
                          })
                        }
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs sm:text-sm text-[var(--ak-text)]"
                      >
                        <option value="LAHIRI">लाहिड़ी (Lahiri)</option>
                        <option value="KP">के.पी. (KP)</option>
                        <option value="RAMAN">रमण (Raman)</option>
                        <option value="FAGAN_BRADLEY">Fagan-Bradley</option>
                        <option value="YUKTESHWAR">श्री युक्तेश्वर</option>
                        <option value="TRUE_CITRA">True Citra</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-[var(--ak-muted)] mb-1">
                        {isEn ? 'Rahu/Ketu Node' : 'राहु-केतु गणना'}
                      </label>
                      <select
                        value={calcSettings.nodeType}
                        onChange={(e) =>
                          setCalcSettings({
                            ...calcSettings,
                            nodeType: e.target.value as NodeType,
                          })
                        }
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs sm:text-sm text-[var(--ak-text)]"
                      >
                        <option value="MEAN">Mean Node (पारंपरिक)</option>
                        <option value="TRUE">True Node (स्पष्ट)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-[var(--ak-muted)] mb-1">
                        {isEn ? 'House System' : 'भाव प्रणाली'}
                      </label>
                      <select
                        value={calcSettings.houseSystem}
                        onChange={(e) =>
                          setCalcSettings({
                            ...calcSettings,
                            houseSystem: e.target.value as HouseSystemCode,
                          })
                        }
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-xs sm:text-sm text-[var(--ak-text)]"
                      >
                        <option value="W">Whole Sign (राशि-भाव)</option>
                        <option value="E">Equal House (समान)</option>
                        <option value="P">Placidus (के.पी. भाव)</option>
                        <option value="C">Campanus</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <label className="flex items-center gap-3 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={shouldSave}
                  onChange={(e) => setShouldSave(e.target.checked)}
                  className="w-4 h-4 accent-[#C6A15B]"
                />
                <span className="text-xs sm:text-sm text-[var(--ak-muted)]">
                  {isEn
                    ? 'Save this profile in My Kundlis'
                    : 'इस कुंडली प्रोफ़ाइल को भविष्य के लिए सुरक्षित रखें'}
                </span>
              </label>

              {formError && (
                <div role="alert" className="px-4 py-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs sm:text-sm text-red-300">
                  {formError}
                </div>
              )}
            </div>

            {/* Footer Controls: Back / Next / Calculate */}
            <div className="pt-4 border-t border-[var(--ak-border)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
                    className="min-h-[44px] px-4 py-2 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>{isEn ? 'Back' : 'पिछला'}</span>
                  </button>
                )}
                {step < 4 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s))}
                    className="min-h-[44px] px-4 py-2 rounded-xl obsidian-btn-outline text-xs sm:text-sm font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <span>{isEn ? 'Next Step' : 'अगला चरण'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="flex-1 sm:flex-none min-h-[46px] px-6 py-2.5 rounded-xl obsidian-btn-gold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {busy && (
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4 h-4 animate-slow-orbit"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="9" strokeDasharray="18 6" />
                  </svg>
                )}
                <span>
                  {busy
                    ? isEn
                      ? 'Calculating Swiss Ephemeris...'
                      : 'Swiss Ephemeris गणना जारी...'
                    : isEn
                      ? '✦ Generate Complete Kundli'
                      : '✦ संपूर्ण कुंडली तैयार करें'}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Saved Profiles Section */}
      <section className="mt-10 obsidian-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[var(--ak-border)]">
          <div>
            <h2 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
              {isEn ? 'Saved Kundli Profiles' : 'सुरक्षित की गई कुंडलियाँ'}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ak-muted)]">
              {isEn
                ? 'One-click load or manage saved birth charts.'
                : 'पूर्व में सहेजे गए जन्म विवरण यहाँ से एक क्लिक में खोलें या हटाएँ।'}
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-[var(--ak-gold)]">
            {isEn ? 'Total Saved:' : 'कुल सुरक्षित:'} {savedProfiles.length}
          </span>
        </div>

        {savedProfiles.length === 0 ? (
          <div className="py-8 text-center text-sm text-[var(--ak-muted)]">
            {isEn
              ? 'No profiles saved yet. Generate a Kundli above to save.'
              : 'अभी कोई कुंडली सुरक्षित नहीं है। ऊपर विवरण भरकर कुंडली बनाएँ।'}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedProfiles.map((profile) => {
              const bd = profile.birthDetails;
              const isConfirming = confirmDeleteId === profile.id;
              return (
                <div
                  key={profile.id}
                  className="obsidian-surface-sub rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-base text-[var(--ak-text)] truncate">
                        {bd.name}
                      </div>
                      {profile.relation && (
                        <span className="text-[11px] text-[var(--ak-gold)]">
                          {profile.relation}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                      {bd.date} · {bd.time}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--ak-muted)] truncate">
                      {bd.city.nameHi}, {bd.city.stateOrCountry}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--ak-border)]">
                    <button
                      type="button"
                      onClick={() => onLoadProfile(profile)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg obsidian-btn-gold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Open' : 'कुंडली खोलें'}</span>
                    </button>

                    {!isConfirming ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(profile.id)}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs text-[var(--ak-muted)] hover:text-red-400 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Delete' : 'डिलीट'}</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProfile(profile.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          पुष्टि
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[34px] px-2 py-1 rounded-lg obsidian-btn-outline text-xs cursor-pointer"
                        >
                          रद्द
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
