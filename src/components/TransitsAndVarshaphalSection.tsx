import React, { useEffect, useState } from 'react';
import { Calendar, Orbit, RefreshCw, Compass } from 'lucide-react';
import { KundliChartSVG } from './KundliChartSVG';
import { fetchWithTimeout, formatApiErrorMessage } from '../lib/httpClient';
import type { KundliResult, TransitReport, VarshaphalReport } from '../types/kundli';

interface TransitsAndVarshaphalSectionProps {
  kundli: KundliResult;
  language?: 'hi-IN' | 'en-IN';
}

export const TransitsAndVarshaphalSection: React.FC<TransitsAndVarshaphalSectionProps> = ({
  kundli,
  language = 'hi-IN',
}) => {
  const isEn = language.startsWith('en');
  const currentYear = new Date().getFullYear();

  const [tab, setTab] = useState<'transits' | 'varshaphal'>('transits');
  const [targetDate, setTargetDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [transitReport, setTransitReport] = useState<TransitReport | null>(null);
  const [transitLoading, setTransitLoading] = useState(false);

  const [varshaYear, setVarshaYear] = useState<number>(currentYear);
  const [varshaReport, setVarshaReport] = useState<VarshaphalReport | null>(null);
  const [varshaLoading, setVarshaLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchTransits = async () => {
      setTransitLoading(true);
      setError(null);
      try {
        const res = await fetchWithTimeout('/api/transits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ birthDetails: kundli.birthDetails, targetDate }),
          timeoutMs: 16_000,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'गोचर गणना त्रुटि');
        if (!cancelled) setTransitReport(data as TransitReport);
      } catch (err) {
        if (!cancelled) {
          setError(formatApiErrorMessage(err, isEn, 'गोचर लोड करने में समस्या आई।'));
        }
      } finally {
        if (!cancelled) setTransitLoading(false);
      }
    };
    void fetchTransits();
    return () => {
      cancelled = true;
    };
  }, [isEn, kundli.birthDetails, targetDate]);

  useEffect(() => {
    if (tab !== 'varshaphal') return;
    let cancelled = false;
    const fetchVarshaphal = async () => {
      setVarshaLoading(true);
      setError(null);
      try {
        const res = await fetchWithTimeout('/api/varshaphal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ birthDetails: kundli.birthDetails, year: varshaYear }),
          timeoutMs: 16_000,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'वर्षफल गणना त्रुटि');
        if (!cancelled) setVarshaReport(data as VarshaphalReport);
      } catch (err) {
        if (!cancelled) {
          setError(formatApiErrorMessage(err, isEn, 'वर्षफल लोड करने में समस्या आई।'));
        }
      } finally {
        if (!cancelled) setVarshaLoading(false);
      }
    };
    void fetchVarshaphal();
    return () => {
      cancelled = true;
    };
  }, [isEn, tab, kundli.birthDetails, varshaYear]);

  return (
    <section className="space-y-6">
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
            {isEn ? 'Live Gochar Transits & Tajika Varshaphal' : 'गोचर फल (Transits) एवं वार्षिक वर्षफल'}
          </h2>
          <p className="text-sm text-[var(--ak-muted)] mt-1">
            {isEn
              ? 'Real-time Swiss Ephemeris planetary transits from Lagna & Moon, Sade Sati check & Solar Return Varshaphal.'
              : 'लग्न व चंद्र राशि से शनि साढ़ेसाती, ढैय्या, गुरु-राहु गोचर एवं ताजिक सूर्य वापसी वर्षफल विश्लेषण।'}
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub self-start">
          <button
            type="button"
            onClick={() => setTab('transits')}
            className={`min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
              tab === 'transits' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
            }`}
          >
            {isEn ? 'Gochar (Transits)' : 'वर्तमान गोचर विश्लेषण'}
          </button>
          <button
            type="button"
            onClick={() => setTab('varshaphal')}
            className={`min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
              tab === 'varshaphal' ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
            }`}
          >
            {isEn ? 'Yearly Horoscope (Varshaphal)' : 'वार्षिक वर्षफल (Solar Return)'}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="obsidian-card rounded-xl p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* TAB 1: TRANSITS (GOCHAR) */}
      {tab === 'transits' && (
        <div className="space-y-6">
          <div className="obsidian-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ak-gold-champagne)]">
              <Orbit className="w-4 h-4 text-[var(--ak-gold)]" />
              <span>{isEn ? 'Select Gochar Evaluation Date' : 'गोचर परीक्षण की तिथि चुनें'}</span>
            </div>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] tabular-nums"
            />
          </div>

          {transitLoading && !transitReport && (
            <div className="obsidian-card rounded-2xl p-8 flex items-center justify-center gap-3 text-sm text-[var(--ak-muted)]">
              <RefreshCw className="w-4 h-4 animate-spin text-[var(--ak-gold)]" />
              <span>{isEn ? 'Computing Swiss Ephemeris transits...' : 'गोचर की गणना हो रही है...'}</span>
            </div>
          )}

          {transitReport && (
            <div className="space-y-6">
              {/* Sade Sati & Dhaiya Status + Combined Note */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="obsidian-card rounded-2xl p-5">
                  <div className="text-xs font-semibold text-[var(--ak-gold)]">
                    शनि साढ़ेसाती स्थिति (Sade Sati)
                  </div>
                  <div className="mt-1 text-lg font-bold text-[var(--ak-text)]">
                    {transitReport.sadeSatiStatus.phaseHi}
                  </div>
                  <p className="mt-2 text-xs sm:text-sm text-[var(--ak-muted)] leading-relaxed">
                    {transitReport.sadeSatiStatus.explanationHi}
                  </p>
                </div>

                <div className="obsidian-card rounded-2xl p-5">
                  <div className="text-xs font-semibold text-[var(--ak-gold)]">
                    शनि ढैय्या एवं दशा-गोचर संयोग
                  </div>
                  <div className="mt-1 text-lg font-bold text-[var(--ak-text)]">
                    {transitReport.dhaiyaStatus.active
                      ? `सक्रिय (चंद्र से ${transitReport.dhaiyaStatus.houseFromMoon}वाँ भाव)`
                      : 'वर्तमान में ढैय्या नहीं है'}
                  </div>
                  <p className="mt-2 text-xs sm:text-sm text-[var(--ak-muted)] leading-relaxed">
                    {transitReport.dashaGocharCombinedHi}
                  </p>
                </div>
              </div>

              {/* 9 Transiting Planets Table */}
              <div className="obsidian-card rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[var(--ak-border)] font-bold text-base text-[var(--ak-gold-champagne)]">
                  {isEn ? 'Planetary Gochar Table' : `नवग्रह गोचर तालिका (${transitReport.targetDateIso})`}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[760px]">
                    <thead>
                      <tr className="bg-[var(--ak-bg-secondary)] border-b border-[var(--ak-border)] text-[var(--ak-muted)]">
                        <th className="py-3 px-4">ग्रह</th>
                        <th className="py-3 px-4">गोचर राशि · अंश</th>
                        <th className="py-3 px-3 text-center">लग्न से भाव</th>
                        <th className="py-3 px-3 text-center">चंद्र से भाव</th>
                        <th className="py-3 px-3 text-center">BAV बिंदु</th>
                        <th className="py-3 px-4">प्रभाव</th>
                        <th className="py-3 px-4">संकेत</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--ak-border)]">
                      {transitReport.transits.map((t) => (
                        <tr key={t.id} className="hover:bg-[var(--ak-bg-secondary)]/60">
                          <td className="py-3 px-4 font-bold text-[var(--ak-text)]">
                            {isEn ? t.nameEn : t.nameHi}
                            {t.isRetrograde ? ' (वक्री)' : ''}
                          </td>
                          <td className="py-3 px-4 tabular-nums text-[var(--ak-text)]">
                            {t.transitRashiNameHi} · {t.degreeFormatted}
                          </td>
                          <td className="py-3 px-3 text-center font-mono-tabular text-[var(--ak-gold-champagne)]">
                            {t.houseFromLagna}
                          </td>
                          <td className="py-3 px-3 text-center font-mono-tabular text-[var(--ak-gold-champagne)]">
                            {t.houseFromMoon}
                          </td>
                          <td className="py-3 px-3 text-center font-mono-tabular font-semibold">
                            {t.ashtakvargaBindusInTransitSign}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[var(--ak-gold)]">
                            {t.effectLabelHi}
                          </td>
                          <td className="py-3 px-4 text-xs text-[var(--ak-muted)] max-w-xs">
                            {t.interpretationHi}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Saturn / Jupiter / Rahu-Ketu Multi-Year Timelines */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {transitReport.timelines.map((tl) => (
                  <div key={tl.planetNameHi} className="obsidian-card rounded-2xl p-5 space-y-2 text-xs">
                    <div className="text-base font-bold text-[var(--ak-gold-champagne)]">
                      {tl.planetNameHi} गोचर चक्र
                    </div>
                    <div className="text-[var(--ak-muted)]">
                      <strong className="text-[var(--ak-text)]">विगत: </strong>
                      {tl.pastPeriodHi}
                    </div>
                    <div className="text-[var(--ak-text)]">
                      <strong className="text-[var(--ak-gold)]">वर्तमान: </strong>
                      {tl.currentPeriodHi}
                    </div>
                    <div className="text-[var(--ak-muted)]">
                      <strong className="text-[var(--ak-text)]">आगामी: </strong>
                      {tl.upcomingPeriodHi}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: VARSHAPHAL (SOLAR RETURN) */}
      {tab === 'varshaphal' && (
        <div className="space-y-6">
          <div className="obsidian-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ak-gold-champagne)]">
              <Calendar className="w-4 h-4 text-[var(--ak-gold)]" />
              <span>{isEn ? 'Select Solar Return Year' : 'वर्षफल का वर्ष चुनें'}</span>
            </div>
            <div className="flex items-center gap-2">
              {[currentYear - 1, currentYear, currentYear + 1, currentYear + 2].map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => setVarshaYear(y)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-mono-tabular font-semibold cursor-pointer ${
                    varshaYear === y ? 'obsidian-btn-gold' : 'obsidian-btn-outline'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>

          {varshaLoading && !varshaReport && (
            <div className="obsidian-card rounded-2xl p-8 flex items-center justify-center gap-3 text-sm text-[var(--ak-muted)]">
              <RefreshCw className="w-4 h-4 animate-spin text-[var(--ak-gold)]" />
              <span>{isEn ? 'Computing Tajika Solar Return...' : 'ताजिक वर्षफल गणना जारी...'}</span>
            </div>
          )}

          {varshaReport && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 obsidian-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[var(--ak-gold-champagne)]">
                    <Compass className="w-4 h-4 text-[var(--ak-gold)]" />
                    <span>वर्ष कुंडली ({varshaReport.year})</span>
                  </div>
                  <div className="parchment-surface rounded-xl p-3">
                    <KundliChartSVG
                      styleType="north"
                      division="D1"
                      lagnaRashiIndex={varshaReport.varshaLagnaRashiIndex}
                      planets={varshaReport.planets}
                      titleOverride={`वर्षफल ${varshaReport.year}`}
                      theme="print"
                    />
                  </div>
                </div>

                <div className="lg:col-span-7 obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="obsidian-surface-sub rounded-xl p-3">
                      <div className="text-[var(--ak-muted)]">वर्ष लग्न</div>
                      <div className="mt-1 text-base font-bold text-[var(--ak-gold-champagne)]">
                        {varshaReport.varshaLagnaRashiNameHi}
                      </div>
                    </div>
                    <div className="obsidian-surface-sub rounded-xl p-3">
                      <div className="text-[var(--ak-muted)]">मुंथा भाव</div>
                      <div className="mt-1 text-base font-bold text-[var(--ak-text)]">
                        भाव {varshaReport.munthaHouseInVarsha}
                      </div>
                    </div>
                    <div className="obsidian-surface-sub rounded-xl p-3">
                      <div className="text-[var(--ak-muted)]">मुंथा स्वामी</div>
                      <div className="mt-1 text-base font-bold text-[var(--ak-text)]">
                        {varshaReport.munthaLordNameHi}
                      </div>
                    </div>
                    <div className="obsidian-surface-sub rounded-xl p-3">
                      <div className="text-[var(--ak-muted)]">वर्षेश (Year Lord)</div>
                      <div className="mt-1 text-base font-bold text-[var(--ak-gold)]">
                        {varshaReport.varsheshLordNameHi}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-[var(--ak-muted)] tabular-nums">
                    सटीक ताजिक सूर्य प्रवेश (Solar Return): {varshaReport.solarReturnLocalFormatted}
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--ak-text)]">
                    {isEn ? varshaReport.yearSummaryEn : varshaReport.yearSummaryHi}
                  </p>

                  <div>
                    <h4 className="text-sm font-bold text-[var(--ak-gold-champagne)] mb-2.5">
                      मुद्दा दशा क्रम ({varshaReport.year})
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
                      {varshaReport.muddaDashas.map((md, idx) => (
                        <div key={idx} className="obsidian-surface-sub rounded-xl p-3">
                          <div className="flex items-center justify-between font-bold text-[var(--ak-text)]">
                            <span>{md.lordNameHi}</span>
                            <span className="font-mono-tabular text-[var(--ak-gold)]">
                              {md.days} दिन
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--ak-muted)] tabular-nums mt-0.5">
                            {md.startDate} → {md.endDate}
                          </div>
                          <div className="text-[11px] text-[var(--ak-muted)] mt-1">
                            {md.themeHi}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
