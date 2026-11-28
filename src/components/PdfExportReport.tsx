import React, { useMemo } from 'react';
import { KundliChartSVG } from './KundliChartSVG';
import { SudarshanChakraSVG } from './SudarshanChakraSVG';
import { buildRemediesReport } from '../lib/remediesEngine';
import type { KundliResult } from '../types/kundli';

interface PdfExportReportProps {
  kundli: KundliResult;
  pageRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
}

export const PdfExportReport: React.FC<PdfExportReportProps> = ({
  kundli,
  pageRefs,
}) => {
  const { birthDetails: bd, ascendant, moonSignInfo, avakahada } = kundli;
  const remedies = useMemo(() => buildRemediesReport(kundli), [kundli]);

  const sunPlanet = kundli.planets.find((p) => p.id === 'Surya');
  const sunSignIndex = sunPlanet ? sunPlanet.rashiIndex : ascendant.rashiIndex;
  const shodashvargas = (kundli.divisionalCharts || []).filter(
    (v) => v.group === 'shodashvarga'
  );

  return (
    <div
      aria-hidden="true"
      className="fixed -left-[12000px] top-0 pointer-events-none select-none z-[-1]"
    >
      {/* PAGE 1: Obsidian Luxury Header + Core Birth Summary + D1 North/South + D9 */}
      <div
        ref={(el) => {
          pageRefs.current[0] = el;
        }}
        className="w-[794px] bg-white text-[#1A1714] p-9 space-y-5 font-sans"
      >
        {/* Obsidian Black & Gold Cover Banner */}
        <div className="bg-[#0B0B0D] text-[#F8F5EC] border-2 border-[#C6A15B] rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold tracking-wider text-[#E8D19A]">
              ॐ · APNI KUNDLI — OBSIDIAN ROYAL VEDIC EDITION
            </div>
            <h1 className="text-3xl font-bold text-[#F8F5EC] font-display">
              {bd.name}
            </h1>
            <div className="text-xs text-[#B7B0A3]">
              {kundli.engineName} · {kundli.ayanamsaName} ({kundli.ayanamsaFormatted})
            </div>
          </div>

          <div className="text-right text-xs text-[#E8D19A] tabular-nums space-y-0.5">
            <div>जन्म तिथि: {bd.date}</div>
            <div>जन्म समय: {bd.time} ({bd.city.timezone})</div>
            <div>
              स्थान: {bd.city.nameHi} ({bd.city.latitude.toFixed(2)}°,{' '}
              {bd.city.longitude.toFixed(2)}°)
            </div>
          </div>
        </div>

        {/* Core Panchang / Lagna Summary Grid */}
        <div className="grid grid-cols-4 gap-3 bg-[#FCF7EA] border border-[#C6A15B] rounded-xl p-4 text-xs">
          <div>
            <div className="text-[#6E5423]">लग्न (Ascendant)</div>
            <div className="font-bold text-sm text-[#991B1B] mt-0.5">
              {ascendant.rashiNameHi} ({ascendant.degreeFormatted})
            </div>
          </div>
          <div>
            <div className="text-[#6E5423]">चंद्र राशि</div>
            <div className="font-bold text-sm text-[#1A1714] mt-0.5">
              {moonSignInfo.rashiNameHi} ({moonSignInfo.rashiLordHi})
            </div>
          </div>
          <div>
            <div className="text-[#6E5423]">जन्म नक्षत्र व चरण</div>
            <div className="font-bold text-sm text-[#1A1714] mt-0.5">
              {moonSignInfo.nakshatraNameHi} · चरण {moonSignInfo.pada}
            </div>
          </div>
          <div>
            <div className="text-[#6E5423]">गण / नाड़ी / पाया</div>
            <div className="font-bold text-sm text-[#1A1714] mt-0.5">
              {avakahada.gan} / {avakahada.nadi} / {avakahada.paya.split(' ')[0]}
            </div>
          </div>
        </div>

        {/* D1 North & South Charts */}
        <div className="grid grid-cols-2 gap-5">
          <div className="border border-[#C6A15B] bg-[#FCF7EA] rounded-xl p-3.5">
            <h2 className="text-sm font-bold text-center mb-2 text-[#1A1714]">
              लग्न कुंडली (D1 — उत्तर भारतीय)
            </h2>
            <KundliChartSVG
              styleType="north"
              division="D1"
              lagnaRashiIndex={ascendant.rashiIndex}
              planets={kundli.planets}
              theme="print"
              compact
            />
          </div>
          <div className="border border-[#C6A15B] bg-[#FCF7EA] rounded-xl p-3.5">
            <h2 className="text-sm font-bold text-center mb-2 text-[#1A1714]">
              लग्न कुंडली (D1 — दक्षिण भारतीय)
            </h2>
            <KundliChartSVG
              styleType="south"
              division="D1"
              lagnaRashiIndex={ascendant.rashiIndex}
              planets={kundli.planets}
              theme="print"
              compact
            />
          </div>
        </div>

        {/* D9 Navamsa Charts + Avakahada */}
        <div className="grid grid-cols-2 gap-5">
          <div className="border border-[#C6A15B] bg-[#FCF7EA] rounded-xl p-3.5">
            <h2 className="text-sm font-bold text-center mb-2 text-[#1A1714]">
              नवांश कुंडली (D9 — उत्तर भारतीय)
            </h2>
            <KundliChartSVG
              styleType="north"
              division="D9"
              lagnaRashiIndex={ascendant.navamsaRashiIndex}
              planets={kundli.planets}
              theme="print"
              compact
            />
          </div>
          <div className="border border-[#C6A15B] rounded-xl p-4 flex flex-col justify-between bg-[#FAF7F0]">
            <div>
              <h2 className="text-sm font-bold text-[#1A1714] pb-2 border-b border-[#D6C3A0]">
                अवकहड़ा चक्र एवं दशमांश (D10) संकेत
              </h2>
              <div className="grid grid-cols-2 gap-y-2 gap-x-3 mt-3 text-xs">
                <div>लग्नेश: <strong>{avakahada.lagnaLord}</strong></div>
                <div>राशि स्वामी: <strong>{avakahada.rashiLord}</strong></div>
                <div>नक्षत्र स्वामी: <strong>{avakahada.nakshatraLord}</strong></div>
                <div>नामाक्षर: <strong>{avakahada.nameLetter}</strong></div>
                <div>योनि: <strong>{avakahada.yoni}</strong></div>
                <div>वर्ण: <strong>{avakahada.varna}</strong></div>
                <div>वश्य: <strong>{avakahada.vashya}</strong></div>
                <div>तत्व: <strong>{avakahada.tatva}</strong></div>
              </div>
            </div>
            <div className="text-[11px] text-[#5C5349] pt-3 border-t border-[#D6C3A0]">
              नोट: चार्ट में ग्रहों पर (*) वक्री तथा (अ) अस्त अवस्था दर्शाता है।
            </div>
          </div>
        </div>
      </div>

      {/* PAGE 2: Planetary Positions, Shadbala, 16 Shodashvarga Summary & Sudarshan Chakra */}
      <div
        ref={(el) => {
          pageRefs.current[1] = el;
        }}
        className="w-[794px] bg-white text-[#1A1714] p-9 space-y-5 font-sans"
      >
        <div className="border-b-2 border-[#C6A15B] pb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#1A1714]">
            नवग्रह स्पष्ट तालिका, षड्बल एवं सुदर्शन चक्र — {bd.name}
          </h2>
          <span className="text-xs text-[#6E5423] font-semibold">पृष्ठ 2</span>
        </div>

        <table className="w-full text-left border-collapse border border-[#D6C3A0] text-xs">
          <thead>
            <tr className="bg-[#FAF7F0] border-b border-[#D6C3A0] text-[#5C5349]">
              <th className="py-1.5 px-2.5">ग्रह</th>
              <th className="py-1.5 px-2.5">राशि</th>
              <th className="py-1.5 px-2.5">अंश</th>
              <th className="py-1.5 px-2.5">नक्षत्र (चरण)</th>
              <th className="py-1.5 px-2.5">भाव</th>
              <th className="py-1.5 px-2.5">नवांश</th>
              <th className="py-1.5 px-2.5">स्थिति</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEAE0]">
            <tr className="bg-[#FDF8EE]">
              <td className="py-1.5 px-2.5 font-bold text-[#991B1B]">लग्न</td>
              <td className="py-1.5 px-2.5">{ascendant.rashiNameHi}</td>
              <td className="py-1.5 px-2.5 font-mono-tabular">{ascendant.degreeFormatted}</td>
              <td className="py-1.5 px-2.5">{ascendant.nakshatraNameHi} ({ascendant.pada})</td>
              <td className="py-1.5 px-2.5">1</td>
              <td className="py-1.5 px-2.5">{ascendant.navamsaRashiNameHi}</td>
              <td className="py-1.5 px-2.5">उदय लग्न</td>
            </tr>
            {kundli.planets.map((p) => (
              <tr key={p.id}>
                <td className="py-1.5 px-2.5 font-semibold">{p.nameHi}</td>
                <td className="py-1.5 px-2.5">{p.rashiNameHi}</td>
                <td className="py-1.5 px-2.5 font-mono-tabular">{p.degreeFormatted}</td>
                <td className="py-1.5 px-2.5">{p.nakshatraNameHi} ({p.pada})</td>
                <td className="py-1.5 px-2.5 tabular-nums">{p.house}</td>
                <td className="py-1.5 px-2.5">{p.navamsaRashiNameHi}</td>
                <td className="py-1.5 px-2.5">
                  {p.dignity}
                  {p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? ' · वक्री' : ''}
                  {p.isCombust ? ' · अस्त' : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Shadbala + Sudarshan Row */}
        <div className="grid grid-cols-12 gap-5 items-start">
          <div className="col-span-5 border border-[#C6A15B] bg-[#FCF7EA] rounded-xl p-3">
            <h3 className="text-xs font-bold text-center text-[#1A1714] mb-1.5">
              सुदर्शन चक्र (लग्न · चंद्र · सूर्य)
            </h3>
            <SudarshanChakraSVG
              lagnaRashiIndex={ascendant.rashiIndex}
              moonRashiIndex={moonSignInfo.rashiIndex}
              sunRashiIndex={sunSignIndex}
              planets={kundli.planets}
              theme="print"
            />
          </div>

          <div className="col-span-7 space-y-3">
            {kundli.specialCharts?.shadbala && (
              <div>
                <h3 className="text-sm font-bold text-[#1A1714] mb-1.5">
                  षड्बल शक्ति सारणी (Shadbala — रूप/विरूप)
                </h3>
                <table className="w-full text-left border-collapse border border-[#D6C3A0] text-[11px] tabular-nums">
                  <thead>
                    <tr className="bg-[#FAF7F0] border-b border-[#D6C3A0] text-[#5C5349]">
                      <th className="py-1 px-2">ग्रह</th>
                      <th className="py-1 px-2">कुल रूप</th>
                      <th className="py-1 px-2">आवश्यक</th>
                      <th className="py-1 px-2">अनुपात</th>
                      <th className="py-1 px-2">स्तर</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE0]">
                    {kundli.specialCharts.shadbala.map((row) => (
                      <tr key={row.planetId}>
                        <td className="py-1 px-2 font-semibold">{row.planetNameHi}</td>
                        <td className="py-1 px-2">{row.totalRupas}</td>
                        <td className="py-1 px-2">{row.requiredRupas}</td>
                        <td className="py-1 px-2 font-bold">{row.strengthRatio}x</td>
                        <td className="py-1 px-2">{row.statusHi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {shodashvargas.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#1A1714] mb-1.5">
                  16 शोडषवर्ग लग्न एवं बल सारांश
                </h3>
                <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                  {shodashvargas.map((v) => (
                    <div
                      key={v.id}
                      className="p-1.5 rounded border border-[#D6C3A0] bg-[#FAF9F6]"
                    >
                      <div className="font-bold text-[#991B1B]">
                        {v.id} · {v.lagnaRashiNameHi}
                      </div>
                      <div className="text-[#5C5349] truncate">
                        {v.nameHi} ({v.strengthScore}%)
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* PAGE 3: Ashtakvarga (337), Vimshottari Mahadasha & Yogas/Doshas */}
      <div
        ref={(el) => {
          pageRefs.current[2] = el;
        }}
        className="w-[794px] bg-white text-[#1A1714] p-9 space-y-5 font-sans"
      >
        <div className="border-b-2 border-[#C6A15B] pb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#1A1714]">
            सर्वाष्टकवर्ग (337 बिंदु), दशा चक्र एवं राजयोग-दोष — {bd.name}
          </h2>
          <span className="text-xs text-[#6E5423] font-semibold">पृष्ठ 3</span>
        </div>

        {/* Sarvashtakvarga 12 Houses */}
        <div>
          <h3 className="text-sm font-bold text-[#1A1714] mb-2">
            सर्वाष्टकवर्ग भाव-वार बिंदु (कुल: {kundli.ashtakvarga.grandTotal})
          </h3>
          <div className="grid grid-cols-6 gap-2 text-xs tabular-nums">
            {kundli.ashtakvarga.sarvashtakvargaHouses.map((h) => (
              <div
                key={h.houseNumber}
                className="p-2 rounded-lg border border-[#D6C3A0] bg-[#FAF7F0] text-center"
              >
                <div className="text-[10px] text-[#5C5349]">
                  भाव {h.houseNumber} ({h.rashiNameHi})
                </div>
                <div className="text-base font-bold text-[#991B1B]">
                  {h.totalBindus}
                </div>
                <div className="text-[10px] text-[#6E5423]">{h.strengthLabel}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Vimshottari Mahadasha */}
        <div>
          <h3 className="text-sm font-bold text-[#1A1714] mb-2">
            विम्शोत्तरी महादशा चक्र (120 वर्ष)
          </h3>
          {kundli.currentMahadasha && kundli.currentAntardasha && (
            <div className="mb-2.5 p-2.5 bg-[#FDF8EE] border border-[#C6A15B] rounded-lg text-xs">
              <strong>वर्तमान सक्रिय दशा:</strong> {kundli.currentMahadasha.lordNameHi} महादशा (
              {kundli.currentMahadasha.startDate} से {kundli.currentMahadasha.endDate}) ·{' '}
              <strong>अंतर्दशा:</strong> {kundli.currentAntardasha.lordNameHi} (
              {kundli.currentAntardasha.startDate} से {kundli.currentAntardasha.endDate})
            </div>
          )}
          <div className="grid grid-cols-3 gap-2 text-xs">
            {kundli.mahadashas.map((md) => (
              <div
                key={md.lordId}
                className={`p-2 rounded-lg border ${
                  md.isCurrent
                    ? 'border-[#991B1B] bg-[#FFF8F2]'
                    : 'border-[#D6C3A0] bg-[#FAF9F6]'
                }`}
              >
                <div className="font-bold text-[#1A1714]">
                  {md.lordNameHi} ({md.yearsTotal} वर्ष)
                </div>
                <div className="text-[#5C5349] tabular-nums">
                  {md.startDate} → {md.endDate}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Yogas and Doshas */}
        <div>
          <h3 className="text-sm font-bold text-[#1A1714] mb-2">
            प्रमुख योग एवं दोष परीक्षण
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {kundli.yogasAndDoshas.slice(0, 10).map((y) => (
              <div key={y.id} className="p-2.5 border border-[#D6C3A0] rounded-lg">
                <div className="font-bold text-[#1A1714]">
                  {y.titleHi} — <span className="text-[#991B1B]">{y.statusLabelHi}</span>
                </div>
                <p className="text-[#4A433B] mt-0.5 leading-snug line-clamp-2">
                  {y.explanationHi}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* PAGE 4: 7 Life Areas + Remedies & Gemstones + Official Footer */}
      <div
        ref={(el) => {
          pageRefs.current[3] = el;
        }}
        className="w-[794px] bg-white text-[#1A1714] p-9 space-y-4 font-sans"
      >
        <div className="border-b-2 border-[#C6A15B] pb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#1A1714]">
            जीवन फलादेश एवं व्यक्तिगत वैदिक उपाय — {bd.name}
          </h2>
          <span className="text-xs text-[#6E5423] font-semibold">पृष्ठ 4</span>
        </div>

        <div className="space-y-2.5">
          {kundli.lifeAreas.map((area) => (
            <div key={area.id} className="p-3 border border-[#D6C3A0] rounded-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1A1714]">{area.titleHi}</h3>
                <span className="text-xs font-semibold text-[#991B1B]">
                  {area.outlookLabelHi}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#3B352E]">
                {area.detailedAnalysisHi}
              </p>
              <div className="mt-1 text-[11px] text-[#5C5349]">
                <strong>सुझाव:</strong> {area.practicalAdviceHi}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3.5 bg-[#FAF7F0] border border-[#C6A15B] rounded-xl space-y-2 text-xs">
          <div className="font-bold text-sm text-[#1A1714]">
            रत्न, इष्ट देव व मुख्य मंत्र सारांश
          </div>
          <div>
            <strong>आराध्य इष्ट देव:</strong> {remedies.ishtaDevataHi}
          </div>
          <div>
            <strong>मुख्य रत्न सुझाव:</strong>{' '}
            {remedies.gemstones
              .map((g) => `${g.gemstoneNameHi} (${g.planetNameHi})`)
              .join(' · ')}
          </div>
          {remedies.mantras[0] && (
            <div>
              <strong>प्रमुख साधना मंत्र:</strong> {remedies.mantras[0].sanskritMantraHi} (
              {remedies.mantras[0].japaCountHi})
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[#D6C3A0] flex flex-col gap-1 text-[11px] text-[#5C5349]">
          <div className="flex items-center justify-between">
            <span>Apni Kundli — सटीक वैदिक जन्म कुंडली · {kundli.engineName}</span>
            <span className="font-semibold text-[#1A1714]">WhatsApp परामर्श उपलब्ध</span>
          </div>
          <div className="text-[10.5px] font-semibold text-[#4E3510]">
            परामर्श: Astrologer Shiv Shankar Tiwari Ji (9891199085, 8800619065) · Astrologer Aditya Tripathi (9711269596)
          </div>
        </div>
      </div>
    </div>
  );
};
