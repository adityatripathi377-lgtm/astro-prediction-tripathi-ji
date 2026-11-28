import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Clock,
  Home,
  MapPin,
  Menu,
  Search,
  Settings,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { CURATED_CITIES } from '../data/indianCities';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';
import { fetchWithTimeout } from '../lib/httpClient';
import type {
  AyanamsaCode,
  BirthDetails,
  CalculationSettings,
  CityOption,
  DashaYearConvention,
  HouseSystemCode,
  NodeType,
  RahuKetuAspectTradition,
  SavedKundliProfile,
} from '../types/kundli';

interface BirthDetailsFormProps {
  initialDetails?: BirthDetails | null;
  defaultAyanamsa?: AyanamsaCode;
  savedProfiles: SavedKundliProfile[];
  isSubmitting?: boolean;
  language?: 'hi-IN' | 'en-IN';
  initialTab?: 'open' | 'new';
  onSubmit: (details: BirthDetails, shouldSave: boolean) => void;
  onLoadProfile: (profile: SavedKundliProfile) => void;
  onDeleteProfile: (id: string) => void;
  onNavigateHome?: () => void;
  onOpenMenu?: () => void;
}

const DEFAULT_CITY = CURATED_CITIES[0]; // New Delhi

const MONTH_ABBR = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatDateDdMmmYyyy(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d || m < 1 || m > 12) return isoDate;
  return `${String(d).padStart(2, '0')}-${MONTH_ABBR[m - 1]}-${y}`;
}

function parseInitialTime(time24: string): {
  hour12: string;
  minute: string;
  second: string;
  period: 'AM' | 'PM';
} {
  const [hRaw = '19', mRaw = '45', sRaw = '00'] = time24.split(':');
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

const PROFESSION_OPTIONS = [
  'व्यवसाय',
  'नौकरी',
  'सरकारी सेवा',
  'विद्यार्थी',
  'गृहिणी',
  'चिकित्सा / इंजीनियरिंग',
  'अन्य',
];

export const BirthDetailsForm: React.FC<BirthDetailsFormProps> = ({
  initialDetails,
  defaultAyanamsa = 'LAHIRI',
  savedProfiles,
  isSubmitting = false,
  language = 'hi-IN',
  initialTab = 'new',
  onSubmit,
  onLoadProfile,
  onDeleteProfile,
  onNavigateHome,
  onOpenMenu,
}) => {
  const isEn = language.startsWith('en');
  const initTime = parseInitialTime(initialDetails?.time || '19:45:00');

  const [activeTab, setActiveTab] = useState<'open' | 'new'>(initialTab);
  const [name, setName] = useState(initialDetails?.name || '');
  const [date, setDate] = useState(initialDetails?.date || '1998-08-15');
  const [hour12, setHour12] = useState(initTime.hour12);
  const [minute, setMinute] = useState(initTime.minute);
  const [second, setSecond] = useState(initTime.second);
  const [period, setPeriod] = useState<'AM' | 'PM'>(initTime.period);

  const [gender, setGender] = useState<'पुरुष' | 'स्त्री'>(initialDetails?.gender || 'पुरुष');
  const [maritalStatus, setMaritalStatus] = useState<'अविवाहित' | 'विवाहित' | 'अन्य'>(
    initialDetails?.maritalStatus || 'अविवाहित'
  );
  const [profession, setProfession] = useState(initialDetails?.profession || 'व्यवसाय');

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

  const [showSettings, setShowSettings] = useState(false);
  const [calcSettings, setCalcSettings] = useState<CalculationSettings>({
    ayanamsa: initialDetails?.settings?.ayanamsa || defaultAyanamsa,
    nodeType: initialDetails?.settings?.nodeType || 'MEAN',
    houseSystem: initialDetails?.settings?.houseSystem || 'W',
    dashaYearConvention: initialDetails?.settings?.dashaYearConvention || '365.2425',
    rahuKetuAspects: initialDetails?.settings?.rahuKetuAspects || 'parashari_5_7_9',
  });

  const [shouldSave, setShouldSave] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [profileSearch, setProfileSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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
        // Fallback cleanly to local list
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

  const handleParsePaste = () => {
    const text = pasteText.trim();
    if (!text) return;

    const nameMatch = text.match(/(?:नाम|Name)\s*[:\-]\s*([^\n,]+)/i);
    if (nameMatch?.[1]) setName(nameMatch[1].trim());

    const isoMatch = text.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    const dmyMatch = text.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (isoMatch) {
      setDate(`${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`);
    } else if (dmyMatch) {
      setDate(`${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`);
    }

    const timeMatch = text.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i);
    if (timeMatch) {
      let h = Number(timeMatch[1]);
      const m = timeMatch[2].padStart(2, '0');
      const s = (timeMatch[3] || '00').padStart(2, '0');
      const ampm = timeMatch[4]?.toUpperCase() as 'AM' | 'PM' | undefined;
      if (ampm) {
        setHour12(String(h % 12 === 0 ? 12 : h % 12).padStart(2, '0'));
        setMinute(m);
        setSecond(s);
        setPeriod(ampm);
      } else {
        const p: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
        h = h % 12 === 0 ? 12 : h % 12;
        setHour12(String(h).padStart(2, '0'));
        setMinute(m);
        setSecond(s);
        setPeriod(p);
      }
    }

    const lower = text.toLowerCase();
    const matchedCity = CURATED_CITIES.find(
      (c) => lower.includes(c.nameEn.toLowerCase()) || lower.includes(c.nameHi)
    );
    if (matchedCity) {
      handleSelectCity(matchedCity);
    }

    setShowPasteBox(false);
    setPasteText('');
    setFormError(null);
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
        setFormError('लिखा गया जन्म स्थान नहीं मिल सका। कृपया सूची से शहर चुनें।');
        return null;
      }
      handleSelectCity(resolvedCity);
    }
    return resolvedCity;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName || !date || !cityQuery.trim()) {
      setFormError('कृपया सभी जरूरी जन्म विवरण भरें।');
      return;
    }

    const parsedDate = new Date(`${date}T00:00:00`);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate > todayEnd) {
      setFormError('जन्म तारीख भविष्य की नहीं हो सकती।');
      return;
    }

    const resolvedCity = await resolveCityForSubmit();
    if (!resolvedCity || !Number.isFinite(resolvedCity.latitude) || !Number.isFinite(resolvedCity.longitude)) {
      setFormError('कृपया जन्म स्थान के सही निर्देशांक चुनें।');
      return;
    }

    setFormError(null);
    const time24 = to24HourString(hour12, minute, second, period);

    onSubmit(
      {
        name: cleanName,
        relation: 'Self',
        date,
        time: time24,
        gender,
        maritalStatus,
        profession,
        city: resolvedCity,
        settings: calcSettings,
      },
      shouldSave
    );
  };

  const filteredSavedProfiles = useMemo(() => {
    const q = profileSearch.trim().toLowerCase();
    if (!q) return savedProfiles;
    return savedProfiles.filter(
      (p) =>
        p.birthDetails.name.toLowerCase().includes(q) ||
        p.birthDetails.city.nameHi.toLowerCase().includes(q) ||
        p.birthDetails.date.includes(q)
    );
  }, [savedProfiles, profileSearch]);

  const busy = isSubmitting || isResolvingCity;
  const fieldClass =
    'w-full border-2 border-[#FF7900] rounded-sm px-3.5 py-2.5 text-base bg-white text-[#1F1F1F] placeholder-[#9CA3AF] outline-none focus:border-[#E06400] transition';
  const labelClass = 'block text-[15px] font-semibold text-[#1F1F1F] mb-1.5';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F7F5F2] py-0 sm:py-6 px-0 sm:px-4">
      <div className="mx-auto max-w-xl bg-white min-h-[calc(100vh-4rem)] sm:min-h-0 sm:rounded-lg sm:shadow-xl sm:border sm:border-orange-200 overflow-hidden">
        {/* Top App Bar matching reference mobile UI */}
        <div className="bg-white border-b border-gray-200 px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="मेनू खोलें"
            className="p-2 -ml-2 text-[#1F1F1F] hover:text-[#FF7900] cursor-pointer"
          >
            <Menu className="w-6 h-6" />
          </button>

          <h1 className="text-xl font-bold text-[#1F1F1F] tracking-wide">
            {isEn ? 'Kundli' : 'कुंडली'}
          </h1>

          <button
            type="button"
            onClick={onNavigateHome}
            aria-label="होम पर जाएँ"
            className="p-2 -mr-2 text-[#1F1F1F] hover:text-[#FF7900] cursor-pointer"
          >
            <Home className="w-5 h-5" />
          </button>
        </div>

        {/* Two Top Tabs: "कुंडली खोलें" & "नवीन कुंडली" */}
        <div className="grid grid-cols-2 border-b border-gray-200 bg-white">
          <button
            type="button"
            onClick={() => setActiveTab('open')}
            className={`py-3.5 text-sm sm:text-base font-bold transition border-b-[3px] cursor-pointer ${
              activeTab === 'open'
                ? 'border-[#FF7900] text-[#FF7900] bg-orange-50/40'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            कुंडली खोलें ({savedProfiles.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('new')}
            className={`py-3.5 text-sm sm:text-base font-bold transition border-b-[3px] cursor-pointer ${
              activeTab === 'new'
                ? 'border-[#FF7900] text-[#FF7900] bg-orange-50/40'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            नवीन कुंडली
          </button>
        </div>

        {/* TAB 1: कुंडली खोलें (Saved Profiles List) */}
        {activeTab === 'open' && (
          <div className="p-4 sm:p-6 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#FF7900] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={profileSearch}
                onChange={(e) => setProfileSearch(e.target.value)}
                placeholder="सुरक्षित कुंडली खोजें (नाम, शहर, तारीख)..."
                className="w-full border-2 border-[#FF7900]/70 rounded-sm pl-9 pr-3 py-2 text-sm text-[#1F1F1F] bg-white outline-none focus:border-[#FF7900]"
              />
            </div>

            {filteredSavedProfiles.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-gray-600">
                  अभी कोई सुरक्षित कुंडली नहीं मिली।
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('new')}
                  className="px-5 py-2.5 rounded-sm bg-[#FF7900] text-white font-bold text-sm hover:bg-[#E86D00] cursor-pointer"
                >
                  + नवीन कुंडली बनाएँ
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSavedProfiles.map((profile) => {
                  const bd = profile.birthDetails;
                  const isConfirming = confirmDeleteId === profile.id;
                  return (
                    <div
                      key={profile.id}
                      className="border-2 border-orange-200 rounded-sm p-3.5 bg-white flex flex-col gap-2.5 hover:border-[#FF7900] transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-base text-[#1F1F1F]">{bd.name}</div>
                          <div className="text-xs text-gray-600 mt-0.5 tabular-nums">
                            {formatDateDdMmmYyyy(bd.date)} · {bd.time}
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">
                            {bd.city.nameHi}, {bd.city.stateOrCountry}
                          </div>
                        </div>
                        {bd.gender && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-orange-50 text-[#D96300] border border-orange-200">
                            {bd.gender}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <button
                          type="button"
                          onClick={() => onLoadProfile(profile)}
                          className="px-4 py-2 rounded-sm bg-[#FF7900] hover:bg-[#E86D00] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>कुंडली खोलें</span>
                        </button>

                        {!isConfirming ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(profile.id)}
                            className="px-2.5 py-1.5 text-xs text-gray-500 hover:text-red-600 flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>हटाएँ</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProfile(profile.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              पुष्टि करें
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 rounded border border-gray-300 text-xs text-gray-700 cursor-pointer"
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
          </div>
        )}

        {/* TAB 2: नवीन कुंडली (Birth Details Form) */}
        {activeTab === 'new' && (
          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
            {/* Quick Utility Row: Paste Details */}
            <div className="flex items-center justify-between gap-2 pb-1">
              <span className="text-xs font-medium text-gray-500">
                Swiss Ephemeris · सटीक वैदिक जन्म विवरण
              </span>
              <button
                type="button"
                onClick={() => setShowPasteBox((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#D96300] hover:underline cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>डिटेल्स पेस्ट करें</span>
              </button>
            </div>

            {showPasteBox && (
              <div className="border border-orange-300 bg-orange-50/70 rounded-sm p-3 space-y-2">
                <textarea
                  rows={3}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="यहाँ नाम, जन्म तारीख (15-08-1998), समय (07:45 PM) और शहर का विवरण पेस्ट करें..."
                  className="w-full border border-orange-300 rounded-sm p-2 text-xs text-[#1F1F1F] bg-white outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPasteBox(false)}
                    className="px-3 py-1 text-xs text-gray-600 cursor-pointer"
                  >
                    बंद करें
                  </button>
                  <button
                    type="button"
                    onClick={handleParsePaste}
                    className="px-3 py-1 rounded-sm bg-[#FF7900] text-white text-xs font-bold cursor-pointer"
                  >
                    विवरण भरें
                  </button>
                </div>
              </div>
            )}

            {/* 1. Name */}
            <div>
              <label htmlFor="janam-name" className={labelClass}>
                नाम
              </label>
              <input
                id="janam-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="अपना पूरा नाम लिखें"
                maxLength={80}
                className={fieldClass}
              />
            </div>

            {/* 2. Date of Birth */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="janam-date" className="flex items-center gap-1.5 text-[15px] font-semibold text-[#1F1F1F]">
                  <Calendar className="w-4 h-4 text-[#FF7900]" />
                  <span>जन्म तारीख</span>
                </label>
                <span className="text-xs font-semibold text-[#D96300] bg-orange-50 px-2 py-0.5 rounded border border-orange-200 tabular-nums">
                  {formatDateDdMmmYyyy(date)}
                </span>
              </div>
              <input
                id="janam-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min="1900-01-01"
                max="2099-12-31"
                className={fieldClass}
              />
            </div>

            {/* 3. Time of Birth (12-Hour AM/PM) */}
            <div>
              <label className="flex items-center gap-1.5 text-[15px] font-semibold text-[#1F1F1F] mb-1.5">
                <Clock className="w-4 h-4 text-[#FF7900]" />
                <span>जन्म समय (12-घंटे AM/PM)</span>
              </label>
              <div className="grid grid-cols-4 gap-2">
                <select
                  aria-label="घंटा"
                  value={hour12}
                  onChange={(e) => setHour12(e.target.value)}
                  className="border-2 border-[#FF7900] rounded-sm px-2 py-2.5 text-base bg-white text-[#1F1F1F] tabular-nums outline-none"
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
                  onChange={(e) => setMinute(e.target.value)}
                  className="border-2 border-[#FF7900] rounded-sm px-2 py-2.5 text-base bg-white text-[#1F1F1F] tabular-nums outline-none"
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
                  onChange={(e) => setSecond(e.target.value)}
                  className="border-2 border-[#FF7900] rounded-sm px-2 py-2.5 text-base bg-white text-[#1F1F1F] tabular-nums outline-none"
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

                <div className="grid grid-cols-2 border-2 border-[#FF7900] rounded-sm overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setPeriod('AM')}
                    className={`text-xs font-bold cursor-pointer transition ${
                      period === 'AM' ? 'bg-[#FF7900] text-white' : 'bg-white text-gray-700'
                    }`}
                  >
                    AM
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeriod('PM')}
                    className={`text-xs font-bold cursor-pointer transition ${
                      period === 'PM' ? 'bg-[#FF7900] text-white' : 'bg-white text-gray-700'
                    }`}
                  >
                    PM
                  </button>
                </div>
              </div>
              <p className="mt-1 text-xs text-gray-500 tabular-nums">
                चयनित समय: {hour12}:{minute} {period} ({to24HourString(hour12, minute, second, period)})
              </p>
            </div>

            {/* 4. Place of Birth */}
            <div ref={dropdownRef} className="relative">
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="janam-place" className="flex items-center gap-1.5 text-[15px] font-semibold text-[#1F1F1F]">
                  <MapPin className="w-4 h-4 text-[#FF7900]" />
                  <span>जन्म स्थान</span>
                </label>
                <button
                  type="button"
                  onClick={() => setManualCoordMode((m) => !m)}
                  className="text-xs font-semibold text-[#D96300] hover:underline cursor-pointer"
                >
                  {manualCoordMode ? 'शहर सूची से चुनें' : 'अक्षांश/देशांतर लिखें'}
                </button>
              </div>

              {!manualCoordMode ? (
                <>
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="janam-place"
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
                      placeholder="जन्म शहर / गाँव खोजें (जैसे Delhi, Varanasi, Jaipur)..."
                      autoComplete="off"
                      className={`${fieldClass} pl-9`}
                    />
                  </div>

                  {selectedCity && !cityDirty && (
                    <div className="mt-1.5 px-2.5 py-1.5 rounded-sm bg-orange-50 border border-orange-200 text-xs text-[#7C3A00] tabular-nums">
                      अक्षांश: <strong>{selectedCity.latitude.toFixed(4)}°</strong> · देशांतर:{' '}
                      <strong>{selectedCity.longitude.toFixed(4)}°</strong> · समय-क्षेत्र:{' '}
                      <strong>{selectedCity.timezone}</strong>
                    </div>
                  )}

                  {showDropdown && (
                    <div className="absolute left-0 right-0 mt-1 bg-white border-2 border-[#FF7900] rounded-sm shadow-xl z-30 max-h-60 overflow-y-auto divide-y divide-orange-100">
                      {isSearchingCity && mergedCityOptions.length === 0 && (
                        <div className="px-3.5 py-2.5 text-xs text-gray-500">
                          शहर खोजा जा रहा है...
                        </div>
                      )}
                      {mergedCityOptions.map((city) => (
                        <button
                          key={city.id}
                          type="button"
                          onClick={() => handleSelectCity(city)}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-orange-50 flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#1F1F1F] truncate">
                              {city.nameHi} {city.nameEn !== city.nameHi ? `(${city.nameEn})` : ''}
                            </div>
                            <div className="text-xs text-gray-500 truncate">
                              {city.stateOrCountry} · {city.timezone}
                            </div>
                          </div>
                          <span className="text-xs font-mono text-[#D96300] shrink-0">
                            {city.latitude.toFixed(2)}°, {city.longitude.toFixed(2)}°
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">अक्षांश (Lat)</label>
                    <input
                      type="number"
                      step="0.0001"
                      value={manualLat}
                      onChange={(e) => setManualLat(e.target.value)}
                      className="w-full border-2 border-[#FF7900] rounded-sm px-2.5 py-2 text-sm text-[#1F1F1F] tabular-nums outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">देशांतर (Lon)</label>
                    <input
                      type="number"
                      step="0.0001"
                      value={manualLon}
                      onChange={(e) => setManualLon(e.target.value)}
                      className="w-full border-2 border-[#FF7900] rounded-sm px-2.5 py-2 text-sm text-[#1F1F1F] tabular-nums outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Timezone</label>
                    <input
                      type="text"
                      value={manualTz}
                      onChange={(e) => setManualTz(e.target.value)}
                      className="w-full border-2 border-[#FF7900] rounded-sm px-2.5 py-2 text-sm text-[#1F1F1F] outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 5. Gender */}
            <div>
              <label className={labelClass}>लिंग</label>
              <div className="grid grid-cols-2 border-2 border-[#FF7900] rounded-sm overflow-hidden">
                {(['पुरुष', 'स्त्री'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setGender(opt)}
                    className={`py-2.5 text-base font-bold cursor-pointer transition ${
                      gender === opt
                        ? 'bg-[#FF7900] text-white'
                        : 'bg-white text-[#1F1F1F] hover:bg-orange-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* 6. Marital Status */}
            <div>
              <label className={labelClass}>वैवाहिक स्थिति</label>
              <div className="grid grid-cols-3 border-2 border-[#FF7900] rounded-sm overflow-hidden">
                {(['अविवाहित', 'विवाहित', 'अन्य'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setMaritalStatus(opt)}
                    className={`py-2.5 text-sm font-bold cursor-pointer transition ${
                      maritalStatus === opt
                        ? 'bg-[#FF7900] text-white'
                        : 'bg-white text-[#1F1F1F] hover:bg-orange-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* 7. Profession */}
            <div>
              <label htmlFor="janam-profession" className={labelClass}>
                व्यवसाय
              </label>
              <select
                id="janam-profession"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                className={fieldClass}
              >
                {PROFESSION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* 8. Save Checkbox */}
            <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={shouldSave}
                onChange={(e) => setShouldSave(e.target.checked)}
                className="w-5 h-5 accent-[#FF7900]"
              />
              <span className="text-sm font-medium text-[#1F1F1F]">
                सुरक्षित रखें (मेरी कुंडली सूची में जोड़ें)
              </span>
            </label>

            {/* 9. Expandable Advanced Settings */}
            <div className="border border-orange-200 rounded-sm bg-orange-50/40">
              <button
                type="button"
                onClick={() => setShowSettings((s) => !s)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-sm font-bold text-[#D96300] cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Settings className="w-4 h-4" />
                  <span>सेटिंग्स (अयनांश, दशा वर्ष, भाव प्रणाली)</span>
                </span>
                {showSettings ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showSettings && (
                <div className="px-3.5 pb-3.5 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-orange-200/80">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">अयनांश</label>
                    <select
                      value={calcSettings.ayanamsa}
                      onChange={(e) =>
                        setCalcSettings({
                          ...calcSettings,
                          ayanamsa: e.target.value as AyanamsaCode,
                        })
                      }
                      className="w-full border border-[#FF7900] rounded-sm px-2.5 py-2 text-xs bg-white text-[#1F1F1F]"
                    >
                      <option value="LAHIRI">लाहिड़ी (Chitra Paksha)</option>
                      <option value="KP">के.पी. (Krishnamurti)</option>
                      <option value="RAMAN">रमण (B.V. Raman)</option>
                      <option value="FAGAN_BRADLEY">Fagan-Bradley</option>
                      <option value="YUKTESHWAR">श्री युक्तेश्वर</option>
                      <option value="TRUE_CITRA">True Citra</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      राहु-केतु गणना
                    </label>
                    <select
                      value={calcSettings.nodeType}
                      onChange={(e) =>
                        setCalcSettings({
                          ...calcSettings,
                          nodeType: e.target.value as NodeType,
                        })
                      }
                      className="w-full border border-[#FF7900] rounded-sm px-2.5 py-2 text-xs bg-white text-[#1F1F1F]"
                    >
                      <option value="MEAN">Mean Node (पारंपरिक)</option>
                      <option value="TRUE">True Node (स्पष्ट)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      भाव प्रणाली
                    </label>
                    <select
                      value={calcSettings.houseSystem}
                      onChange={(e) =>
                        setCalcSettings({
                          ...calcSettings,
                          houseSystem: e.target.value as HouseSystemCode,
                        })
                      }
                      className="w-full border border-[#FF7900] rounded-sm px-2.5 py-2 text-xs bg-white text-[#1F1F1F]"
                    >
                      <option value="W">Whole Sign + श्रीपति चलित</option>
                      <option value="E">Equal House (समान)</option>
                      <option value="P">Placidus (KP भाव)</option>
                      <option value="C">Campanus</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      विम्शोत्तरी दशा वर्ष मान
                    </label>
                    <select
                      value={calcSettings.dashaYearConvention || '365.2425'}
                      onChange={(e) =>
                        setCalcSettings({
                          ...calcSettings,
                          dashaYearConvention: e.target.value as DashaYearConvention,
                        })
                      }
                      className="w-full border border-[#FF7900] rounded-sm px-2.5 py-2 text-xs bg-white text-[#1F1F1F]"
                    >
                      <option value="365.2425">सौर वर्ष (365.2425 दिन — मानक)</option>
                      <option value="365.25636">नाक्षत्र वर्ष (365.25636 दिन)</option>
                      <option value="360">सावन वर्ष (360 दिन — पारंपरिक)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      {isEn
                        ? 'Rahu / Ketu Aspect Tradition'
                        : 'राहु-केतु दृष्टि परंपरा (Rahu / Ketu Drishti)'}
                    </label>
                    <select
                      value={calcSettings.rahuKetuAspects || 'parashari_5_7_9'}
                      onChange={(e) =>
                        setCalcSettings({
                          ...calcSettings,
                          rahuKetuAspects: e.target.value as RahuKetuAspectTradition,
                        })
                      }
                      className="w-full border border-[#FF7900] rounded-sm px-2.5 py-2 text-xs bg-white text-[#1F1F1F]"
                    >
                      <option value="parashari_5_7_9">
                        {isEn
                          ? 'Parashari 5th, 7th & 9th Aspects (Standard)'
                          : 'पराशरी 5वीं, 7वीं व 9वीं दृष्टि (मानक)'}
                      </option>
                      <option value="seventh_only">
                        {isEn
                          ? '7th Aspect Only (Classical Shadow Convention)'
                          : 'केवल 7वीं दृष्टि (कुछ शास्त्रीय परंपराएँ)'}
                      </option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-sm border-2 border-red-500 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
              >
                {formError}
              </div>
            )}

            {/* 10. Submit Button */}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-sm bg-[#FF7900] hover:bg-[#E86D00] active:bg-[#D66300] text-white text-lg font-bold tracking-wide shadow-md transition disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'गणना हो रही है...' : 'कुंडली दिखाइए'}
            </button>
          </form>
        )}

        <AstrologerConsultStrip
          variant="light-form"
          language={language}
          contextTopic={isEn ? 'Birth Kundli Consultation' : 'जन्म कुंडली परामर्श'}
        />
      </div>
    </div>
  );
};
