import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Cpu, ShieldCheck } from 'lucide-react';
import type { KundliResult, LanguageCode } from '../types/kundli.ts';

interface CalculationTransparencySectionProps {
  kundli: KundliResult;
  lang: LanguageCode;
}

export const CalculationTransparencySection: React.FC<CalculationTransparencySectionProps> = ({
  kundli,
  lang,
}) => {
  const isEn = lang === 'en';
  const audit = kundli.calculationAudit;

  if (!audit) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#121622] p-6 text-center text-sm text-[#9CA6B8]">
        {isEn
          ? 'Calculation audit metadata is generated on fresh Kundli runs. Re-generate chart to inspect astronomical telemetry.'
          : 'गणना ऑडिट विवरण नई कुंडली गणना पर उपलब्ध होता है। कृपया चार्ट पुनः जनरेट करें।'}
      </div>
    );
  }

  const dstWarning = audit.dstStatus === 'ambiguous' || audit.dstStatus === 'nonexistent';

  const dstLabel = (() => {
    switch (audit.dstStatus) {
      case 'dst':
        return isEn ? 'Daylight Saving Time (Active)' : 'DST सक्रिय (Daylight Saving)';
      case 'ambiguous':
        return isEn
          ? 'Ambiguous DST Fold (Fall-back hour — verify clock time)'
          : 'संदिग्ध DST समय (घड़ी पीछे होने का घंटा)';
      case 'nonexistent':
        return isEn
          ? 'Non-existent DST Gap (Spring-forward skipped hour)'
          : 'अमान्य DST अंतराल (घड़ी आगे बढ़ने का समय)';
      default:
        return isEn ? 'Standard Local Time' : 'मानक स्थानीय समय (Standard)';
    }
  })();

  return (
    <div className="space-y-5">
      {/* Astronomical Telemetry Card */}
      <div className="rounded-xl border border-[#C6A15B]/30 bg-[#121622] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-[#E2C285]" />
            <div>
              <h3 className="text-base font-bold text-[#F3EFE6]">
                {isEn
                  ? 'Astronomical Audit & Swiss Ephemeris Parameters'
                  : 'खगोलीय गणना पारदर्शिता एवं Swiss Ephemeris ऑडिट'}
              </h3>
              <p className="text-xs text-[#9CA6B8]">
                {isEn
                  ? 'Exact Julian Day (UT & TT), ΔT correction, Ayanamsa, and IANA historical DST resolution.'
                  : 'सटीक जूलियन दिवस (UT व TT), ΔT सुधार, अयनांश और ऐतिहासिक IANA समय-क्षेत्र सत्यापन।'}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold border self-start sm:self-center ${
              audit.ephemerisMode === 'SWIEPH'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {audit.ephemerisMode === 'SWIEPH'
              ? 'SwissEph .se1 Precision (SWIEPH)'
              : 'Moshier Ephemeris (MOSEPH)'}
          </span>
        </div>

        {dstWarning && (
          <div className="rounded-lg border border-amber-500/45 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">{dstLabel}</p>
              <p className="text-amber-200/80 mt-0.5">
                {isEn
                  ? 'This birth time fell on a daylight saving transition hour. Please double-check hospital records.'
                  : 'यह जन्म समय डे-लाइट सेविंग बदलाव के घंटे में आता है। कृपया जन्म समय की पुष्टि करें।'}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg bg-[#0D1017] border border-white/10 p-3">
            <span className="text-[#9CA6B8] block">
              {isEn ? 'UTC Conversion' : 'UTC रूपांतरण'}
            </span>
            <span className="text-[#F3EFE6] font-mono font-semibold mt-0.5 block">
              {audit.utcTimestampIso}
            </span>
          </div>

          <div className="rounded-lg bg-[#0D1017] border border-white/10 p-3">
            <span className="text-[#9CA6B8] block">
              {isEn ? 'Timezone & DST Status' : 'समय-क्षेत्र व DST स्थिति'}
            </span>
            <span className="text-[#F3EFE6] font-semibold mt-0.5 block">
              {audit.timezone} ({audit.timezoneOffsetLabel})
            </span>
            <span className="text-[11px] text-emerald-300 flex items-center gap-1 mt-0.5">
              {!dstWarning && <CheckCircle2 className="w-3 h-3" />}
              {dstLabel}
            </span>
          </div>

          <div className="rounded-lg bg-[#0D1017] border border-white/10 p-3">
            <span className="text-[#9CA6B8] block">
              {isEn ? 'Julian Day (UT1 / TT)' : 'जूलियन दिवस (UT1 / TT)'}
            </span>
            <span className="text-[#F3EFE6] font-mono font-semibold mt-0.5 block">
              UT: {audit.julianDayUT.toFixed(6)}
            </span>
            <span className="text-[11px] text-[#9CA6B8] font-mono">
              TT: {audit.julianDayTT.toFixed(6)} (ΔT: {audit.deltaTSeconds.toFixed(2)}s)
            </span>
          </div>

          <div className="rounded-lg bg-[#0D1017] border border-white/10 p-3">
            <span className="text-[#9CA6B8] block">
              {isEn ? 'Ayanamsa & Value' : 'अयनांश पद्धति एवं मान'}
            </span>
            <span className="text-[#E2C285] font-semibold mt-0.5 block">
              {kundli.ayanamsaName} ({kundli.ayanamsaFormatted})
            </span>
            <span className="text-[11px] text-[#9CA6B8] font-mono">
              {audit.ayanamsaDeg.toFixed(6)}°
            </span>
          </div>

          <div className="rounded-lg bg-[#0D1017] border border-white/10 p-3">
            <span className="text-[#9CA6B8] block">
              {isEn ? 'Node, Drishti & House System' : 'राहु-केतु, दृष्टि व भाव पद्धति'}
            </span>
            <span className="text-[#F3EFE6] font-semibold mt-0.5 block">
              {audit.nodeType === 'TRUE' ? 'True Nodes (Spashta)' : 'Mean Nodes (Madhya)'} · House {audit.houseSystem}
            </span>
            <span className="text-[11px] text-[#9CA6B8]">
              {audit.rahuKetuAspects === 'seventh_only'
                ? isEn
                  ? 'Rahu/Ketu Aspects: 7th Only'
                  : 'राहु-केतु दृष्टि: केवल 7वीं'
                : isEn
                  ? 'Rahu/Ketu Aspects: Parashari 5/7/9'
                  : 'राहु-केतु दृष्टि: पराशरी 5/7/9'}
            </span>
          </div>

          <div className="rounded-lg bg-[#0D1017] border border-white/10 p-3">
            <span className="text-[#9CA6B8] block">
              {isEn ? 'Vimshottari Year Basis' : 'विम्शोत्तरी दशा वर्ष मान'}
            </span>
            <span className="text-[#F3EFE6] font-semibold mt-0.5 block">
              {audit.dashaYearDays} {isEn ? 'days / year' : 'दिन / वर्ष'}
            </span>
            <span className="text-[11px] text-[#9CA6B8]">
              {audit.swissEphVersion}
            </span>
          </div>
        </div>
      </div>

      {/* Birth Time Sensitivity Table */}
      <div className="rounded-xl border border-[#C6A15B]/30 bg-[#121622] p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <Clock className="w-5 h-5 text-[#E2C285]" />
          <div>
            <h3 className="text-base font-bold text-[#F3EFE6]">
              {isEn
                ? 'Birth Time Sensitivity Analysis (-5m to +15m)'
                : 'जन्म समय संवेदनशीलता तालिका (-5 से +15 मिनट)'}
            </h3>
            <p className="text-xs text-[#9CA6B8]">
              {isEn
                ? 'Check whether a small inaccuracy in recorded birth time shifts your Ascendant (Lagna), D9 Navamsa, or Moon Nakshatra.'
                : 'देखें कि यदि जन्म समय में कुछ मिनटों का अंतर हो, तो लग्न, नवांश (D9) या चंद्र नक्षत्र चरण बदलता है या नहीं।'}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[#C6A15B]">
                <th className="py-2.5 px-3">{isEn ? 'Shift' : 'अंतर'}</th>
                <th className="py-2.5 px-3">{isEn ? 'Local Time' : 'स्थानीय समय'}</th>
                <th className="py-2.5 px-3">{isEn ? 'Lagna (D1)' : 'लग्न (D1)'}</th>
                <th className="py-2.5 px-3">{isEn ? 'Navamsa (D9)' : 'नवांश (D9)'}</th>
                <th className="py-2.5 px-3">{isEn ? 'Moon Nakshatra' : 'चंद्र नक्षत्र'}</th>
                <th className="py-2.5 px-3">{isEn ? 'Stability' : 'स्थिति'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {audit.sensitivityTable.map((row) => {
                const isBase = row.offsetMinutes === 0;
                return (
                  <tr
                    key={row.offsetMinutes}
                    className={
                      isBase
                        ? 'bg-[#C6A15B]/15 font-semibold text-[#F3EFE6]'
                        : row.changedFromBase
                          ? 'bg-amber-500/10 text-amber-100'
                          : 'text-[#D0D7E2]'
                    }
                  >
                    <td className="py-2.5 px-3 font-mono">
                      {row.offsetMinutes > 0 ? `+${row.offsetMinutes}m` : `${row.offsetMinutes}m`}
                    </td>
                    <td className="py-2.5 px-3 font-mono">{row.localTimeFormatted}</td>
                    <td className="py-2.5 px-3">
                      {row.lagnaRashiNameHi} ({row.lagnaDegreeFormatted})
                    </td>
                    <td className="py-2.5 px-3">{row.navamsaRashiNameHi}</td>
                    <td className="py-2.5 px-3">
                      {row.moonNakshatraNameHi} · {isEn ? 'Pada' : 'चरण'} {row.moonPada}
                    </td>
                    <td className="py-2.5 px-3">
                      {isBase ? (
                        <span className="px-2 py-0.5 rounded bg-[#C6A15B] text-[#0D1017] text-[10px] font-bold">
                          {isEn ? 'Selected' : 'वर्तमान'}
                        </span>
                      ) : row.changedFromBase ? (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-semibold">
                          {isEn ? 'Chart Shifts' : 'राशि/नक्षत्र बदला'}
                        </span>
                      ) : (
                        <span className="text-emerald-300 text-[11px]">
                          {isEn ? 'Stable' : 'स्थिर'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
