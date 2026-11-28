import React, { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, Moon, RefreshCw, Sun, Sunrise, Sunset } from 'lucide-react';
import { CURATED_CITIES } from '../data/indianCities';
import { calculatePanchang } from '../lib/panchangEngine';
import { fetchWithTimeout } from '../lib/httpClient';
import type { CityOption, KundliResult, PanchangReport } from '../types/kundli';

interface PanchangSectionProps {
  kundli?: KundliResult | null;
  language?: 'hi-IN' | 'en-IN';
}

export const PanchangSection: React.FC<PanchangSectionProps> = ({
  kundli,
  language = 'hi-IN',
}) => {
  const isEn = language.startsWith('en');
  const todayIso = new Date().toISOString().slice(0, 10);

  const [mode, setMode] = useState<'today' | 'birth'>(kundli ? 'birth' : 'today');
  const [selectedCity, setSelectedCity] = useState<CityOption>(
    kundli?.birthDetails.city || CURATED_CITIES[0]
  );
  const [dateIso, setDateIso] = useState<string>(
    kundli ? kundli.birthDetails.date : todayIso
  );
  const [report, setReport] = useState<PanchangReport | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    if (kundli && mode === 'birth') {
      setSelectedCity(kundli.birthDetails.city);
      setDateIso(kundli.birthDetails.date);
    } else if (mode === 'today') {
      setDateIso(todayIso);
      if (kundli) setSelectedCity(kundli.birthDetails.city);
    }
  }, [kundli, mode, todayIso]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await fetchWithTimeout('/api/panchang', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            date: dateIso,
            city: selectedCity,
          }),
          timeoutMs: 10_000,
        });
        if (res.ok) {
          const data = (await res.json()) as PanchangReport;
          if (!cancelled) {
            setReport(data);
            setIsLoading(false);
            return;
          }
        }
      } catch {
        // Offline / local fallback
      }
      if (!cancelled) {
        setReport(calculatePanchang({ dateIso, city: selectedCity }));
        setIsLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [dateIso, selectedCity]);

  return (
    <section className="space-y-6">
      {/* Header & Mode Switch */}
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
            {isEn ? 'Complete Daily & Birth Vedic Panchang' : 'संपूर्ण दैनिक व जन्म वैदिक पंचांग'}
          </h2>
          <p className="text-sm text-[var(--ak-muted)] mt-1">
            {isEn
              ? 'Swiss Ephemeris Tithi, Nakshatra, Yoga, Karana, Sunrise/Sunset, Moonrise/Moonset, Brahma Muhurta, Varjyam, Panchak, Bhadra & Rahu Kaal.'
              : 'चयनित स्थान के सूर्योदय-सूर्यास्त, चंद्रोदय-चंद्रास्त, तिथि, नक्षत्र, योग, करण, ब्रह्म मुहूर्त, वर्ज्यम्, पंचक, भद्रा एवं राहुकाल की सटीक गणना।'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {kundli && (
            <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub">
              <button
                type="button"
                onClick={() => setMode('birth')}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'birth'
                    ? 'obsidian-btn-gold'
                    : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                }`}
              >
                {isEn ? 'Birth Panchang' : 'जन्म पंचांग'}
              </button>
              <button
                type="button"
                onClick={() => setMode('today')}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'today'
                    ? 'obsidian-btn-gold'
                    : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
                }`}
              >
                {isEn ? "Today's Panchang" : 'आज का पंचांग'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Location & Date Controls */}
      <div className="obsidian-card rounded-2xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="panchang-date"
            className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ak-gold)] mb-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{isEn ? 'Select Date' : 'दिनांक चुनें'}</span>
          </label>
          <input
            id="panchang-date"
            type="date"
            value={dateIso}
            onChange={(e) => setDateIso(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] tabular-nums focus:outline-none focus:border-[var(--ak-gold)]"
          />
        </div>

        <div>
          <label
            htmlFor="panchang-city"
            className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ak-gold)] mb-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{isEn ? 'Location' : 'स्थान (सूर्योदय आधार)'}</span>
          </label>
          <select
            id="panchang-city"
            value={selectedCity.id}
            onChange={(e) => {
              const found =
                CURATED_CITIES.find((c) => c.id === e.target.value) ||
                kundli?.birthDetails.city;
              if (found) setSelectedCity(found);
            }}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] focus:outline-none focus:border-[var(--ak-gold)]"
          >
            {kundli && !CURATED_CITIES.some((c) => c.id === kundli.birthDetails.city.id) && (
              <option value={kundli.birthDetails.city.id}>
                {kundli.birthDetails.city.nameHi} ({kundli.birthDetails.city.stateOrCountry})
              </option>
            )}
            {CURATED_CITIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameHi} ({c.nameEn}) — {c.stateOrCountry}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading && !report && (
        <div className="obsidian-card rounded-2xl p-8 flex items-center justify-center gap-3 text-sm text-[var(--ak-muted)]">
          <RefreshCw className="w-4 h-4 animate-spin text-[var(--ak-gold)]" />
          <span>{isEn ? 'Calculating Panchang...' : 'पंचांग की गणना हो रही है...'}</span>
        </div>
      )}

      {report && (
        <div className="space-y-5">
          {/* Primary Five Angas Grid */}
          <div className="obsidian-card rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--ak-border)]">
              <div className="text-sm font-semibold text-[var(--ak-gold-champagne)] tabular-nums">
                {report.locationNameHi} · {report.dateIso} · {isEn ? report.varaEn : report.varaHi}
                {report.hinduMonthHi ? ` · ${isEn ? report.hinduMonthEn : report.hinduMonthHi}` : ''}
                {report.vikramSamvat ? ` · संवत् ${report.vikramSamvat}` : ''}
              </div>
              <div className="text-xs text-[var(--ak-muted)] tabular-nums">
                {report.timezone} {report.calculationSource ? `· ${report.calculationSource}` : ''}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="obsidian-surface-sub rounded-xl p-4">
                <div className="text-xs text-[var(--ak-muted)]">
                  {isEn ? 'Tithi (Lunar Day)' : 'तिथि व पक्ष'}
                </div>
                <div className="mt-1 text-lg font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? report.tithiNameEn : report.tithiNameHi}
                </div>
                <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                  {report.pakshaHi} · {report.tithiEndTimeLocal ? `${report.tithiEndTimeLocal} तक` : `${report.tithiPercentElapsed}%`}
                </div>
              </div>

              <div className="obsidian-surface-sub rounded-xl p-4">
                <div className="text-xs text-[var(--ak-muted)]">
                  {isEn ? 'Nakshatra' : 'नक्षत्र व चरण'}
                </div>
                <div className="mt-1 text-lg font-bold text-[var(--ak-text)]">
                  {isEn ? report.nakshatraNameEn || report.nakshatraNameHi : report.nakshatraNameHi}
                </div>
                <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                  चरण {report.nakshatraPada} · {report.nakshatraEndTimeLocal ? `${report.nakshatraEndTimeLocal} तक` : report.nakshatraLordHi}
                </div>
              </div>

              <div className="obsidian-surface-sub rounded-xl p-4">
                <div className="text-xs text-[var(--ak-muted)]">
                  {isEn ? 'Nitya Yoga' : 'नित्य योग'}
                </div>
                <div className="mt-1 text-lg font-bold text-[var(--ak-text)]">
                  {isEn ? report.yogaNameEn : report.yogaNameHi}
                </div>
                <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                  {report.yogaEndTimeLocal ? `${report.yogaEndTimeLocal} तक` : 'सूर्य-चंद्र योग'}
                </div>
              </div>

              <div className="obsidian-surface-sub rounded-xl p-4">
                <div className="text-xs text-[var(--ak-muted)]">
                  {isEn ? 'Karana' : 'करण'}
                </div>
                <div className="mt-1 text-lg font-bold text-[var(--ak-text)]">
                  {isEn ? report.karanaNameEn : report.karanaNameHi}
                </div>
                <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                  {report.karanaEndTimeLocal ? `${report.karanaEndTimeLocal} तक` : 'अर्ध-तिथि काल'}
                </div>
              </div>

              <div className="obsidian-surface-sub rounded-xl p-4">
                <div className="text-xs text-[var(--ak-muted)]">
                  {isEn ? 'Sun & Moon Rashi' : 'सूर्य व चंद्र राशि'}
                </div>
                <div className="mt-1 text-lg font-bold text-[var(--ak-text)]">
                  {report.moonRashiHi}
                </div>
                <div className="mt-1 text-xs text-[var(--ak-muted)]">
                  सूर्य: {report.sunRashiHi}
                  {report.rituHi ? ` · ${report.rituHi}` : ''}
                </div>
              </div>
            </div>
          </div>

          {/* Sunrise/Sunset/Moonrise/Moonset & Muhurat/Kaal Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-[var(--ak-text)] flex items-center gap-2">
                <Sun className="w-4 h-4 text-[var(--ak-gold)]" />
                <span>{isEn ? 'Sun & Moon Timings & Auspicious Muhurat' : 'सूर्य-चंद्र समय एवं शुभ मुहूर्त'}</span>
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm tabular-nums">
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--ak-muted)]">
                    <Sunrise className="w-3.5 h-3.5 text-[var(--ak-gold)]" />
                    <span>{isEn ? 'Sunrise' : 'सूर्योदय'}</span>
                  </div>
                  <div className="mt-1 font-bold text-[var(--ak-text)]">{report.sunriseLocal}</div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--ak-muted)]">
                    <Sunset className="w-3.5 h-3.5 text-[var(--ak-gold)]" />
                    <span>{isEn ? 'Sunset' : 'सूर्यास्त'}</span>
                  </div>
                  <div className="mt-1 font-bold text-[var(--ak-text)]">{report.sunsetLocal}</div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--ak-muted)]">
                    <Moon className="w-3.5 h-3.5 text-indigo-300" />
                    <span>{isEn ? 'Moonrise' : 'चंद्रोदय'}</span>
                  </div>
                  <div className="mt-1 font-bold text-[var(--ak-text)]">{report.moonriseLocal || '—'}</div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--ak-muted)]">
                    <Moon className="w-3.5 h-3.5 text-[var(--ak-muted)]" />
                    <span>{isEn ? 'Moonset' : 'चंद्रास्त'}</span>
                  </div>
                  <div className="mt-1 font-bold text-[var(--ak-text)]">{report.moonsetLocal || '—'}</div>
                </div>
              </div>
              <div className="space-y-2 text-xs tabular-nums">
                <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                  <span className="font-semibold text-emerald-400">
                    {isEn ? 'Abhijit Muhurat' : 'अभिजीत मुहूर्त'}
                  </span>
                  <span className="font-mono-tabular font-bold text-[var(--ak-gold-champagne)]">
                    {report.abhijitMuhurat}
                  </span>
                </div>
                {report.brahmaMuhurta && (
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="text-[var(--ak-muted)]">{isEn ? 'Brahma Muhurta' : 'ब्रह्म मुहूर्त'}</span>
                    <span className="font-mono-tabular font-semibold text-[var(--ak-text)]">{report.brahmaMuhurta}</span>
                  </div>
                )}
                {report.amritKaal && (
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="text-[var(--ak-muted)]">{isEn ? 'Amrit Kaal' : 'अमृत काल'}</span>
                    <span className="font-mono-tabular font-semibold text-emerald-300">{report.amritKaal}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-3">
              <h3 className="text-base font-bold text-[var(--ak-text)] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--ak-gold)]" />
                <span>{isEn ? 'Kaal Windows, Varjyam & Doshas' : 'राहुकाल, वर्ज्यम्, पंचक एवं भद्रा'}</span>
              </h3>
              <div className="space-y-2 text-xs sm:text-sm tabular-nums">
                <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                  <span className="font-semibold text-amber-400">{isEn ? 'Rahu Kaal' : 'राहुकाल'}</span>
                  <span className="font-mono-tabular font-bold text-[var(--ak-text)]">{report.rahuKaal}</span>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                  <span className="text-[var(--ak-muted)]">{isEn ? 'Yamaganda / Gulika' : 'यमगंड / गुलिक'}</span>
                  <span className="font-mono-tabular font-semibold text-[var(--ak-text)]">
                    {report.yamagandaKaal} · {report.gulikaKaal}
                  </span>
                </div>
                {report.varjyam && (
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="text-[var(--ak-muted)]">{isEn ? 'Varjyam' : 'वर्ज्यम्'}</span>
                    <span className="font-mono-tabular font-semibold text-amber-300">{report.varjyam}</span>
                  </div>
                )}
                {report.panchak && (
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="text-[var(--ak-muted)]">{isEn ? 'Panchak' : 'पंचक'}</span>
                    <span className={report.panchak.active ? 'font-semibold text-amber-300' : 'text-emerald-300'}>
                      {isEn ? report.panchak.typeEn : report.panchak.typeHi}
                    </span>
                  </div>
                )}
                {report.bhadra && (
                  <div className="obsidian-surface-sub rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="text-[var(--ak-muted)]">{isEn ? 'Bhadra' : 'भद्रा'}</span>
                    <span className={report.bhadra.active ? 'font-semibold text-amber-300' : 'text-emerald-300'}>
                      {isEn ? report.bhadra.vaasEn : report.bhadra.vaasHi}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
