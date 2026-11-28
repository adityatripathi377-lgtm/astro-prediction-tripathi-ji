import React from 'react';
import type { PanchangMonthSummary, YearlyCalendarData } from '../types/kundli';

interface MonthlyPdfSheetsProps {
  monthData: PanchangMonthSummary;
  isEn: boolean;
  sheetRefRegister: (index: number, el: HTMLDivElement | null) => void;
}

export const MonthlyPanchangPdfSheets: React.FC<MonthlyPdfSheetsProps> = ({
  monthData,
  isEn,
  sheetRefRegister,
}) => {
  const half = Math.ceil(monthData.days.length / 2);
  const chunks = [monthData.days.slice(0, half), monthData.days.slice(half)];

  return (
    <div className="fixed -left-[99999px] top-0 pointer-events-none" aria-hidden="true">
      {chunks.map((daysChunk, pageIdx) => (
        <div
          key={`mpdf-${pageIdx}`}
          ref={(el) => sheetRefRegister(pageIdx, el)}
          className="w-[794px] min-h-[1123px] bg-white text-slate-900 p-8 font-sans flex flex-col justify-between"
        >
          <div>
            <div className="border-b-2 border-amber-700 pb-3 mb-4 flex items-end justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Apni Kundli · {monthData.calculationSource || 'Swiss Ephemeris Drik Ganita'}
                </div>
                <h1 className="text-xl font-bold text-slate-900 mt-0.5">
                  {isEn
                    ? `Monthly Hindu Panchang — ${monthData.year}-${String(monthData.month).padStart(2, '0')}`
                    : `मासिक वैदिक पंचांग — ${monthData.year}-${String(monthData.month).padStart(2, '0')}`}
                </h1>
                <div className="text-xs text-slate-600 mt-0.5">
                  {monthData.locationNameHi} ({monthData.locationNameEn}) · {monthData.timezone} ·{' '}
                  {isEn ? monthData.conventionNoteEn : monthData.conventionNoteHi}
                </div>
              </div>
              <div className="text-right text-xs font-semibold text-slate-700">
                {isEn ? `Page ${pageIdx + 1} / ${chunks.length}` : `पृष्ठ ${pageIdx + 1} / ${chunks.length}`}
              </div>
            </div>

            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr className="bg-amber-50 border-y border-amber-700/50 text-left text-slate-800">
                  <th className="py-1.5 px-1.5">{isEn ? 'Date / Day' : 'दिनांक / वार'}</th>
                  <th className="py-1.5 px-1.5">{isEn ? 'Maas / Paksha' : 'मास / पक्ष'}</th>
                  <th className="py-1.5 px-1.5">{isEn ? 'Tithi (End)' : 'तिथि (समाप्ति)'}</th>
                  <th className="py-1.5 px-1.5">{isEn ? 'Nakshatra (End)' : 'नक्षत्र (समाप्ति)'}</th>
                  <th className="py-1.5 px-1.5">{isEn ? 'Sun Rise/Set' : 'सूर्योदय / अस्त'}</th>
                  <th className="py-1.5 px-1.5">{isEn ? 'Rahu Kaal' : 'राहुकाल'}</th>
                  <th className="py-1.5 px-1.5">{isEn ? 'Vrat / Festival' : 'व्रत / पर्व'}</th>
                </tr>
              </thead>
              <tbody>
                {daysChunk.map((d) => (
                  <tr key={d.dateIso} className="border-b border-slate-200 align-top">
                    <td className="py-1.5 px-1.5 font-semibold whitespace-nowrap">
                      {d.dateIso}
                      <div className="text-[9.5px] font-normal text-slate-600">
                        {isEn ? d.varaEn : d.varaHi}
                      </div>
                    </td>
                    <td className="py-1.5 px-1.5">
                      <div>{isEn ? d.hinduMonthEn : d.hinduMonthHi}</div>
                      <div className="text-[9.5px] text-slate-600">
                        {isEn ? d.pakshaEn : d.pakshaHi}
                      </div>
                    </td>
                    <td className="py-1.5 px-1.5">
                      <div className="font-medium">
                        {isEn ? d.tithiNameEn : d.tithiNameHi}
                      </div>
                      <div className="text-[9.5px] text-slate-600">{d.tithiEndTimeLocal || '—'}</div>
                    </td>
                    <td className="py-1.5 px-1.5">
                      <div>{isEn ? d.nakshatraNameEn || d.nakshatraNameHi : d.nakshatraNameHi}</div>
                      <div className="text-[9.5px] text-slate-600">
                        {d.nakshatraEndTimeLocal || '—'}
                      </div>
                    </td>
                    <td className="py-1.5 px-1.5 whitespace-nowrap">
                      <div>{d.sunriseLocal}</div>
                      <div className="text-[9.5px] text-slate-600">{d.sunsetLocal}</div>
                    </td>
                    <td className="py-1.5 px-1.5 whitespace-nowrap text-slate-700">
                      {d.rahuKaal}
                    </td>
                    <td className="py-1.5 px-1.5 text-amber-900 font-medium">
                      {d.festivals && d.festivals.length > 0
                        ? d.festivals.map((f) => (isEn ? f.nameEn : f.nameHi)).join(', ')
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-300 pt-2 text-[9.5px] text-slate-500 flex justify-between">
            <span>{monthData.ayanamsaName}</span>
            <span>
              {isEn
                ? 'Generated from Swiss Ephemeris astronomical engine · Apni Kundli'
                : 'Swiss Ephemeris खगोलीय गणना आधारित · अपनी कुंडली'}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

interface YearlyPdfSheetsProps {
  yearData: YearlyCalendarData;
  isEn: boolean;
  sheetRefRegister: (index: number, el: HTMLDivElement | null) => void;
}

export const YearlyCalendarPdfSheets: React.FC<YearlyPdfSheetsProps> = ({
  yearData,
  isEn,
  sheetRefRegister,
}) => {
  const eventsPerPage = 28;
  const eventChunks: YearlyCalendarData['events'][] = [];
  for (let i = 0; i < yearData.events.length; i += eventsPerPage) {
    eventChunks.push(yearData.events.slice(i, i + eventsPerPage));
  }
  if (eventChunks.length === 0) {
    eventChunks.push([]);
  }
  const totalPages = 1 + eventChunks.length;

  return (
    <div className="fixed -left-[99999px] top-0 pointer-events-none" aria-hidden="true">
      {/* Page 1: Annual Overview & 12-Month Summary */}
      <div
        ref={(el) => sheetRefRegister(0, el)}
        className="w-[794px] min-h-[1123px] bg-white text-slate-900 p-8 font-sans flex flex-col justify-between"
      >
        <div>
          <div className="border-b-2 border-amber-700 pb-3 mb-5 flex items-end justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Apni Kundli · {yearData.calculationSource}
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
                {isEn
                  ? `${yearData.year} Annual Hindu Panchang & Festival Almanac`
                  : `वार्षिक हिंदू पंचांग एवं व्रत-त्योहार कैलेंडर — ${yearData.year}`}
              </h1>
              <div className="text-xs text-slate-600 mt-1">
                {yearData.locationNameHi} ({yearData.locationNameEn}) · {yearData.timezone} ·{' '}
                {isEn ? 'Vikram Samvat' : 'विक्रम संवत्'}: {yearData.vikramSamvatRange} ·{' '}
                {isEn ? 'Shaka' : 'शक संवत्'}: {yearData.shakaSamvatRange}
              </div>
            </div>
            <div className="text-right text-xs font-semibold text-slate-700">
              {isEn ? `Page 1 / ${totalPages}` : `पृष्ठ 1 / ${totalPages}`}
            </div>
          </div>

          <h2 className="text-sm font-bold text-amber-900 mb-2">
            {isEn ? '12-Month Panchang Summary' : 'मासिक पंचांग सारांश'}
          </h2>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-amber-50 border-y border-amber-700/50 text-left text-slate-800">
                <th className="py-2 px-2">{isEn ? 'Month' : 'माह'}</th>
                <th className="py-2 px-2">{isEn ? 'Days' : 'दिन'}</th>
                <th className="py-2 px-2">{isEn ? 'Purnima' : 'पूर्णिमा'}</th>
                <th className="py-2 px-2">{isEn ? 'Amavasya' : 'अमावस्या'}</th>
                <th className="py-2 px-2">{isEn ? 'Ekadashi Dates' : 'एकादशी तिथियाँ'}</th>
                <th className="py-2 px-2">{isEn ? 'Events' : 'पर्व'}</th>
              </tr>
            </thead>
            <tbody>
              {yearData.months.map((m) => (
                <tr key={m.monthIndex} className="border-b border-slate-200 align-top">
                  <td className="py-2 px-2 font-bold text-slate-900">
                    {isEn ? m.labelEn : m.labelHi}
                  </td>
                  <td className="py-2 px-2">{m.totalDays}</td>
                  <td className="py-2 px-2">{m.purnimaDates.join(', ') || '—'}</td>
                  <td className="py-2 px-2">{m.amavasyaDates.join(', ') || '—'}</td>
                  <td className="py-2 px-2">{m.ekadashiDates.join(', ') || '—'}</td>
                  <td className="py-2 px-2 font-semibold text-amber-900">{m.festivalCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-300 pt-2 text-[10px] text-slate-500 flex justify-between">
          <span>{yearData.ayanamsaName}</span>
          <span>
            {isEn
              ? 'Drik Ganita Astronomical Calendar · Apni Kundli'
              : 'दृक् गणित खगोलीय वार्षिक कैलेंडर · अपनी कुंडली'}
          </span>
        </div>
      </div>

      {/* Pages 2..N: Complete Annual Vrat & Festival Schedule */}
      {eventChunks.map((chunk, idx) => (
        <div
          key={`ypdf-${idx}`}
          ref={(el) => sheetRefRegister(idx + 1, el)}
          className="w-[794px] min-h-[1123px] bg-white text-slate-900 p-8 font-sans flex flex-col justify-between"
        >
          <div>
            <div className="border-b border-amber-700 pb-2 mb-3 flex items-end justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {isEn
                    ? `${yearData.year} Vrats, Ekadashis, Sankrantis & Festivals`
                    : `${yearData.year} व्रत, एकादशी, संक्रांति एवं प्रमुख त्योहार`}
                </h2>
                <div className="text-[11px] text-slate-600">
                  {yearData.locationNameHi} · {yearData.tradition} · {yearData.observance}
                </div>
              </div>
              <div className="text-xs font-semibold text-slate-700">
                {isEn ? `Page ${idx + 2} / ${totalPages}` : `पृष्ठ ${idx + 2} / ${totalPages}`}
              </div>
            </div>

            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr className="bg-amber-50 border-y border-amber-700/50 text-left">
                  <th className="py-1.5 px-2">{isEn ? 'Date' : 'दिनांक'}</th>
                  <th className="py-1.5 px-2">{isEn ? 'Day' : 'वार'}</th>
                  <th className="py-1.5 px-2">{isEn ? 'Hindu Month & Tithi' : 'हिंदू मास व तिथि'}</th>
                  <th className="py-1.5 px-2">{isEn ? 'Sunrise' : 'सूर्योदय'}</th>
                  <th className="py-1.5 px-2">{isEn ? 'Festival / Vrat' : 'पर्व / व्रत'}</th>
                </tr>
              </thead>
              <tbody>
                {chunk.map((ev, rIdx) => (
                  <tr
                    key={`${ev.dateIso}-${ev.festival.id}-${rIdx}`}
                    className="border-b border-slate-200 align-top"
                  >
                    <td className="py-1.5 px-2 font-semibold whitespace-nowrap">{ev.dateIso}</td>
                    <td className="py-1.5 px-2 whitespace-nowrap">
                      {isEn ? ev.varaEn : ev.varaHi}
                    </td>
                    <td className="py-1.5 px-2">
                      {isEn ? ev.hinduMonthEn : ev.hinduMonthHi} · {ev.pakshaHi} ·{' '}
                      {isEn ? ev.tithiNameEn : ev.tithiNameHi}
                    </td>
                    <td className="py-1.5 px-2 whitespace-nowrap">{ev.sunriseLocal}</td>
                    <td className="py-1.5 px-2 font-semibold text-amber-900">
                      {isEn ? ev.festival.nameEn : ev.festival.nameHi}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-300 pt-2 text-[9.5px] text-slate-500 flex justify-between">
            <span>{yearData.calculationSource}</span>
            <span>{isEn ? `Part ${idx + 1}` : `भाग ${idx + 1}`}</span>
          </div>
        </div>
      ))}
    </div>
  );
};
