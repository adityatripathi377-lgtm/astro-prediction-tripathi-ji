import React from 'react';
import { KundliChartSVG, type ChartStyle } from './KundliChartSVG';
import { SudarshanChakraSVG } from './SudarshanChakraSVG';
import { RASHIS } from '../lib/vedicEngine';
import type {
  FullReportLanguage,
  KundliResult,
  ReportPageBlock,
  ReportPageModel,
} from '../types/kundli';

interface ReportA4PageProps {
  page: ReportPageModel;
  totalPages: number;
  kundli: KundliResult;
  chartStyle: ChartStyle;
  language: FullReportLanguage;
  siteTitle?: string;
  onJumpToPage?: (pageNumber: number) => void;
  pageRef?: React.Ref<HTMLDivElement>;
}

export const ReportA4Page: React.FC<ReportA4PageProps> = ({
  page,
  totalPages,
  kundli,
  chartStyle,
  language,
  siteTitle = 'ASTRO PREDICTION TRIPATHI JI',
  onJumpToPage,
  pageRef,
}) => {
  const isEn = language === 'en';

  const renderBlock = (block: ReportPageBlock, idx: number) => {
    switch (block.kind) {
      case 'facts_grid': {
        return (
          <div
            key={idx}
            className="border border-[#D6C3A0] rounded-lg bg-[#FCF9F2] p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#E5D7BC]">
              <h3 className="text-[11px] font-bold tracking-wider uppercase text-[#7C5313]">
                {block.title}
              </h3>
              <span className="text-[9.5px] font-semibold text-[#8A7553] tracking-wide">
                {isEn ? 'CALCULATED FACTS' : 'गणितीय खगोलीय तथ्य'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
              {block.items.map((item, i) => (
                <div
                  key={i}
                  className="py-1 border-b border-[#EFE6D5] last:border-b-0 flex flex-col"
                >
                  <span className="text-[9.5px] font-medium text-[#6C5E49]">{item.label}</span>
                  <span className="text-[11.5px] font-bold text-[#1A1714] tabular-nums leading-snug">
                    {item.value}
                  </span>
                  {item.note && (
                    <span className="text-[9.5px] text-[#7A6B52] mt-0.5">{item.note}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'interpretation': {
        return (
          <div
            key={idx}
            className="border border-[#D9CCB3] rounded-lg bg-white p-3.5 space-y-2"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#EFE6D5]">
              <h3 className="text-[11px] font-bold tracking-wide text-[#4E3510]">
                {block.title}
              </h3>
              <span className="text-[9.5px] font-semibold text-[#8A7553] tracking-wide">
                {isEn ? 'TRADITIONAL INTERPRETATION' : 'पारंपरिक शास्त्रीय फल'}
              </span>
            </div>
            <p className="text-[11.5px] leading-[1.6] text-[#26211B] whitespace-pre-line">
              {block.body}
            </p>
            {block.highlights && block.highlights.length > 0 && (
              <ul className="pt-1 space-y-1 text-[10.5px] text-[#2D251C]">
                {block.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-1.5 leading-snug">
                    <span className="text-[#8E621C] font-bold">•</span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            )}
            {block.caution && (
              <div className="mt-1.5 pt-1.5 border-t border-[#EFE6D5] text-[10px] text-[#7A3516] leading-snug">
                <strong>{isEn ? 'Note:' : 'सावधानी / संकेत:'}</strong> {block.caution}
              </div>
            )}
          </div>
        );
      }

      case 'table': {
        return (
          <div
            key={idx}
            className="border border-[#D6C3A0] rounded-lg bg-white overflow-hidden"
          >
            <div className="px-3.5 py-2 bg-[#FAF5EA] border-b border-[#E5D7BC] flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold text-[#7C5313]">{block.title}</h3>
              <span className="text-[9.5px] font-semibold text-[#8A7553]">
                {isEn ? 'DATA TABLE' : 'गणना तालिका'}
              </span>
            </div>
            <table className="w-full text-left border-collapse text-[10px]">
              <thead>
                <tr className="bg-[#FDFBF7] border-b border-[#E5D7BC] text-[#5D4C32]">
                  {block.columns.map((col, cIdx) => (
                    <th key={cIdx} className="px-2.5 py-1.5 font-bold">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={`border-b border-[#F2ECE0] last:border-b-0 ${
                      rIdx % 2 === 1 ? 'bg-[#FCFBF8]' : 'bg-white'
                    }`}
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-2.5 py-1.5 text-[#1E1A15] align-top tabular-nums leading-snug"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {block.footnote && (
              <div className="px-3.5 py-1.5 bg-[#FAF7F0] border-t border-[#EFE6D5] text-[9.5px] text-[#6A5A42]">
                {block.footnote}
              </div>
            )}
          </div>
        );
      }

      case 'chart_pair': {
        const renderHalf = (side: typeof block.left) => {
          const customVarga =
            side.division !== 'CHALIT'
              ? kundli.divisionalCharts?.find((v) => v.id === side.division)
              : undefined;

          return (
            <div className="border border-[#D6C3A0] rounded-lg bg-[#FCF9F2] p-3 flex flex-col items-center">
              <div className="w-full mb-1.5 text-center border-b border-[#E8DEC8] pb-1">
                <div className="text-[11.5px] font-bold text-[#4B310B]">{side.title}</div>
                {side.subtitle && (
                  <div className="text-[9.5px] text-[#6E5C42]">{side.subtitle}</div>
                )}
              </div>
              <div className="w-full max-w-[295px]">
                <KundliChartSVG
                  styleType={chartStyle}
                  division={side.division}
                  lagnaRashiIndex={side.lagnaRashiIndex}
                  planets={kundli.planets}
                  customPlacements={customVarga?.placements}
                  compact
                  theme="print"
                />
              </div>
            </div>
          );
        };

        return (
          <div key={idx} className="grid grid-cols-2 gap-4">
            {renderHalf(block.left)}
            {renderHalf(block.right)}
          </div>
        );
      }

      case 'varga_single': {
        const v = block.varga;
        return (
          <div
            key={idx}
            className="border border-[#D6C3A0] rounded-lg bg-[#FCF9F2] p-3.5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#E5D7BC]">
              <div>
                <h3 className="text-[12px] font-bold text-[#4E3510]">
                  {v.id} · {isEn ? v.nameEn : v.nameHi} ({v.sanskritName})
                </h3>
                <div className="text-[10px] text-[#6E5C42]">
                  {isEn ? v.domainEn : v.domainHi}
                </div>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-[10px] font-bold text-[#7C5313]">
                  {isEn ? 'Varga Lagna' : 'वर्ग लग्न'}:{' '}
                  {RASHIS[v.lagnaRashiIndex]?.[isEn ? 'nameEn' : 'nameHi'] || v.lagnaRashiNameHi}
                </div>
                <div className="text-[9.5px] text-[#6E5C42]">
                  {isEn ? 'Strength Score' : 'वर्ग बल'}: {v.strengthScore}/100
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-3.5 items-start">
              <div className="col-span-6 flex justify-center">
                <div className="w-full max-w-[285px]">
                  <KundliChartSVG
                    styleType={chartStyle}
                    division={v.id}
                    lagnaRashiIndex={v.lagnaRashiIndex}
                    customPlacements={v.placements}
                    compact
                    theme="print"
                  />
                </div>
              </div>
              <div className="col-span-6">
                <table className="w-full text-left border-collapse text-[9.5px] bg-white border border-[#E5D7BC]">
                  <thead>
                    <tr className="bg-[#FAF5EA] border-b border-[#E5D7BC] text-[#5D4C32]">
                      <th className="px-2 py-1 font-bold">{isEn ? 'Planet' : 'ग्रह'}</th>
                      <th className="px-2 py-1 font-bold">{isEn ? 'Sign' : 'राशि'}</th>
                      <th className="px-2 py-1 font-bold">{isEn ? 'H' : 'भाव'}</th>
                      <th className="px-2 py-1 font-bold">{isEn ? 'Dignity' : 'स्थिति'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {v.placements.map((pl) => (
                      <tr key={pl.planetId} className="border-b border-[#F2ECE0] last:border-b-0">
                        <td className="px-2 py-1 font-semibold text-[#1A1714]">
                          {isEn ? pl.nameEn : pl.nameHi}
                          {pl.isRetrograde && pl.planetId !== 'Rahu' && pl.planetId !== 'Ketu'
                            ? ' (R)'
                            : ''}
                        </td>
                        <td className="px-2 py-1 text-[#2A241C]">
                          {RASHIS[pl.rashiIndex]?.[isEn ? 'nameEn' : 'nameHi'] || pl.rashiNameHi}
                        </td>
                        <td className="px-2 py-1 tabular-nums text-[#2A241C]">{pl.houseNumber}</td>
                        <td className="px-2 py-1 text-[#5E4823]">{pl.dignityInVarga}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="mt-2 text-[9.5px] text-[#5D4E37] leading-snug">
                  <strong>{isEn ? 'Rule:' : 'गणना नियम:'}</strong>{' '}
                  {isEn ? v.calculationRuleEn : v.calculationRuleHi}
                </div>
              </div>
            </div>
          </div>
        );
      }

      case 'sudarshan': {
        return (
          <div
            key={idx}
            className="border border-[#D6C3A0] rounded-lg bg-[#FCF9F2] p-3.5 flex flex-col items-center"
          >
            <h3 className="text-[11.5px] font-bold text-[#4E3510] mb-2">{block.title}</h3>
            <div className="w-full max-w-[380px]">
              <SudarshanChakraSVG
                lagnaRashiIndex={block.lagnaRashiIndex}
                moonRashiIndex={block.moonRashiIndex}
                sunRashiIndex={block.sunRashiIndex}
                planets={kundli.planets}
                theme="print"
              />
            </div>
          </div>
        );
      }

      case 'bullets': {
        return (
          <div
            key={idx}
            className="border border-[#D9CCB3] rounded-lg bg-white p-3.5 space-y-2"
          >
            <h3 className="text-[11px] font-bold text-[#4E3510] pb-1.5 border-b border-[#EFE6D5]">
              {block.title}
            </h3>
            <div className="space-y-1.5">
              {block.items.map((item, i) => (
                <div key={i} className="text-[10.5px] leading-[1.5] text-[#26211B]">
                  {item.heading ? (
                    <>
                      <strong className="text-[#5E3F0F]">{item.heading}: </strong>
                      <span>{item.text}</span>
                    </>
                  ) : (
                    <span>• {item.text}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'toc': {
        const half = Math.ceil(block.entries.length / 2);
        const col1 = block.entries.slice(0, half);
        const col2 = block.entries.slice(half);

        const renderCol = (entries: typeof block.entries) => (
          <div className="space-y-1">
            {entries.map((entry) => (
              <div
                key={entry.moduleNumber}
                onClick={
                  onJumpToPage ? () => onJumpToPage(entry.startPage) : undefined
                }
                role={onJumpToPage ? 'button' : undefined}
                tabIndex={onJumpToPage ? 0 : undefined}
                onKeyDown={
                  onJumpToPage
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onJumpToPage(entry.startPage);
                        }
                      }
                    : undefined
                }
                className={`flex items-baseline justify-between gap-2 py-1 px-1.5 border-b border-dotted border-[#DFD2BA] text-[10.2px] ${
                  onJumpToPage
                    ? 'hover:bg-[#FAF2E1] cursor-pointer rounded'
                    : ''
                }`}
              >
                <span className="text-[#1E1A15] font-medium truncate">
                  <strong className="text-[#7C5313] tabular-nums mr-1">
                    {entry.moduleNumber}.
                  </strong>
                  {entry.title}
                </span>
                <span className="text-[9.5px] text-[#5F4B2B] font-semibold tabular-nums whitespace-nowrap shrink-0">
                  {isEn ? 'P.' : 'पृ.'} {entry.startPage}
                  {entry.pageCount > 1 ? `–${entry.startPage + entry.pageCount - 1}` : ''}
                </span>
              </div>
            ))}
          </div>
        );

        return (
          <div
            key={idx}
            className="border border-[#D6C3A0] rounded-lg bg-[#FCF9F2] p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-[#E5D7BC] pb-2">
              <h3 className="text-[12px] font-bold text-[#4E3510]">{block.title}</h3>
              <span className="text-[9.5px] text-[#7A6647] tabular-nums">
                {block.entries.length} {isEn ? 'Verified Modules' : 'सत्यापित खंड'} · {totalPages}{' '}
                {isEn ? 'Pages' : 'पृष्ठ'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-5">
              {renderCol(col1)}
              {renderCol(col2)}
            </div>
          </div>
        );
      }

      case 'unavailable_notice': {
        return (
          <div
            key={idx}
            className="border border-[#D29E79] rounded-lg bg-[#FFF8F3] p-3.5 space-y-1"
          >
            <div className="text-[10.5px] font-bold text-[#8A3B12]">{block.title}</div>
            <p className="text-[10.5px] text-[#6B371B] leading-relaxed">{block.reason}</p>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div
      ref={pageRef}
      className="report-print-page w-[794px] min-h-[1123px] bg-white text-[#1A1714] border border-[#C9B38C] p-8 flex flex-col justify-between box-border shadow-sm select-text"
    >
      {/* Top Running Header + Page Title */}
      <div className="space-y-3.5">
        {page.isCover ? (
          <header className="border-2 border-[#B38637] rounded-xl bg-gradient-to-b from-[#FCF7EC] to-white p-6 text-center space-y-2">
            <div className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#8A5F16]">
              ॐ · {siteTitle} · {isEn ? 'AUTHENTIC VEDIC ARCHIVE' : 'प्रामाणिक वैदिक जन्मपत्रिका'}
            </div>
            <h1 className="text-[24px] font-display font-bold text-[#1A1714] leading-tight">
              {page.pageTitle}
            </h1>
            {page.subtitle && (
              <div className="text-[12px] font-semibold text-[#694814] tabular-nums">
                {page.subtitle}
              </div>
            )}
            <div className="pt-1 text-[10px] text-[#7D6C52]">
              {isEn
                ? `${totalPages}-Page Personalized Swiss Ephemeris & Brihat Parashara Hora Shastra Edition`
                : `${totalPages}-पृष्ठीय व्यक्तिगत Swiss Ephemeris एवं बृहत् पाराशर होरा शास्त्र संस्करण`}
            </div>
            <div className="pt-1 text-[10px] font-semibold text-[#4E3510]">
              WhatsApp: Astrologer Shiv Shankar Tiwari Ji (9891199085, 8800619065) · Astrologer Aditya Tripathi (9711269596)
            </div>
          </header>
        ) : (
          <header className="space-y-1.5 pb-2.5 border-b border-[#C9B38C]">
            <div className="flex items-center justify-between gap-4 text-[9.5px] font-semibold text-[#7E663D]">
              <span className="truncate">
                {siteTitle} · {kundli.birthDetails.name}
              </span>
              <span className="whitespace-nowrap shrink-0">
                {page.moduleNumber > 0
                  ? `${isEn ? 'Module' : 'खंड'} ${page.moduleNumber}: ${page.moduleTitle}`
                  : page.moduleTitle}
              </span>
            </div>
            <h2 className="text-[17px] font-display font-bold text-[#1A1714] leading-snug">
              {page.pageTitle}
            </h2>
            {page.subtitle && (
              <div className="text-[10.5px] text-[#66563D]">{page.subtitle}</div>
            )}
          </header>
        )}

        {/* Main Content Blocks */}
        <div className="space-y-3">{page.blocks.map((block, i) => renderBlock(block, i))}</div>
      </div>

      {/* Bottom Running Footer */}
      <footer className="pt-2.5 mt-4 border-t border-[#D6C3A0] flex items-center justify-between gap-3 text-[9px] text-[#6E5C42]">
        <span className="truncate">
          WhatsApp: Astrologer Shiv Shankar Tiwari Ji (9891199085, 8800619065) · Astrologer Aditya Tripathi (9711269596)
        </span>
        <span className="font-bold text-[#4E3510] tabular-nums whitespace-nowrap shrink-0">
          {isEn ? `Page ${page.pageNumber} of ${totalPages}` : `पृष्ठ ${page.pageNumber} / ${totalPages}`}
        </span>
      </footer>
    </div>
  );
};
