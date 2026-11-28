import React from 'react';
import { RASHIS } from '../lib/vedicEngine';
import type { DivisionId, GrahaId, PlanetPosition, VargaPlanetPlacement } from '../types/kundli';

export type ChartStyle = 'north' | 'south' | 'east';
export type ChartDivision = DivisionId | 'CHALIT';

interface KundliChartSVGProps {
  styleType: ChartStyle;
  division?: ChartDivision;
  lagnaRashiIndex: number; // 0-11 (Ascendant sign of this chart)
  planets?: PlanetPosition[];
  customPlacements?: VargaPlanetPlacement[];
  titleOverride?: string;
  selectedHouse?: number | null;
  onSelectHouse?: (houseNumber: number) => void;
  onSelectPlanet?: (planetId: GrahaId) => void;
  language?: 'hi-IN' | 'en-IN';
  compact?: boolean;
  theme?: 'cosmic' | 'print';
}

interface ChartCellData {
  houseNumber: number; // 1-12
  signIndex: number; // 0-11
  planets: { label: string; isRetro: boolean; isCombust: boolean; id: string }[];
}

const PLANET_SHORT_EN: Record<string, string> = {
  Surya: 'Su',
  Chandra: 'Mo',
  Mangal: 'Ma',
  Budha: 'Me',
  Guru: 'Ju',
  Shukra: 'Ve',
  Shani: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

function formatTag(
  id: string,
  shortHi: string,
  isRetrograde: boolean,
  isCombust: boolean,
  isEn: boolean
) {
  let suffix = '';
  if (isRetrograde && id !== 'Rahu' && id !== 'Ketu') suffix += '*';
  if (isCombust) suffix += isEn ? '^' : 'अ';
  const base = isEn ? PLANET_SHORT_EN[id] ?? shortHi : shortHi;
  return {
    id,
    label: `${base}${suffix}`,
    isRetro: isRetrograde,
    isCombust,
  };
}

function buildChartData(
  division: ChartDivision,
  lagnaRashiIndex: number,
  planets: PlanetPosition[],
  isEn: boolean,
  customPlacements?: VargaPlanetPlacement[]
): ChartCellData[] {
  const cells: ChartCellData[] = [];
  for (let h = 1; h <= 12; h++) {
    const signIndex = (lagnaRashiIndex + h - 1) % 12;

    if (customPlacements && customPlacements.length > 0) {
      const occupants = customPlacements
        .filter((p) => p.rashiIndex === signIndex)
        .map((p) => formatTag(p.planetId, p.shortHi, p.isRetrograde, p.isCombust, isEn));
      cells.push({ houseNumber: h, signIndex, planets: occupants });
    } else {
      const occupants = planets
        .filter((p) => {
          if (division === 'D9') return p.navamsaRashiIndex === signIndex;
          if (division === 'CHALIT') return p.bhavaChalitHouse === h;
          return p.rashiIndex === signIndex;
        })
        .map((p) => formatTag(p.id, p.shortHi, p.isRetrograde, p.isCombust, isEn));
      cells.push({ houseNumber: h, signIndex, planets: occupants });
    }
  }
  return cells;
}

const NORTH_HOUSE_GEOM: Record<
  number,
  {
    polygon: string;
    rashiPos: { x: number; y: number };
    centerPos: { x: number; y: number };
  }
> = {
  1: { polygon: '200,10 300,105 200,200 100,105', rashiPos: { x: 200, y: 176 }, centerPos: { x: 200, y: 98 } },
  2: { polygon: '10,10 200,10 100,105', rashiPos: { x: 100, y: 84 }, centerPos: { x: 100, y: 46 } },
  3: { polygon: '10,10 100,105 10,200', rashiPos: { x: 76, y: 108 }, centerPos: { x: 42, y: 108 } },
  4: { polygon: '100,105 200,200 100,295 10,200', rashiPos: { x: 172, y: 204 }, centerPos: { x: 96, y: 200 } },
  5: { polygon: '10,200 100,295 10,390', rashiPos: { x: 76, y: 298 }, centerPos: { x: 42, y: 298 } },
  6: { polygon: '10,390 100,295 200,390', rashiPos: { x: 100, y: 322 }, centerPos: { x: 100, y: 358 } },
  7: { polygon: '200,200 300,295 200,390 100,295', rashiPos: { x: 200, y: 232 }, centerPos: { x: 200, y: 306 } },
  8: { polygon: '200,390 300,295 390,390', rashiPos: { x: 300, y: 322 }, centerPos: { x: 300, y: 358 } },
  9: { polygon: '390,390 300,295 390,200', rashiPos: { x: 324, y: 298 }, centerPos: { x: 358, y: 298 } },
  10: { polygon: '300,105 390,200 300,295 200,200', rashiPos: { x: 228, y: 204 }, centerPos: { x: 304, y: 200 } },
  11: { polygon: '390,10 390,200 300,105', rashiPos: { x: 324, y: 108 }, centerPos: { x: 358, y: 108 } },
  12: { polygon: '200,10 390,10 300,105', rashiPos: { x: 300, y: 84 }, centerPos: { x: 300, y: 46 } },
};

const SOUTH_SIGN_CELL: Record<number, { row: number; col: number }> = {
  11: { row: 0, col: 0 }, 0: { row: 0, col: 1 }, 1: { row: 0, col: 2 }, 2: { row: 0, col: 3 },
  3: { row: 1, col: 3 }, 4: { row: 2, col: 3 }, 5: { row: 3, col: 3 }, 6: { row: 3, col: 2 },
  7: { row: 3, col: 1 }, 8: { row: 3, col: 0 }, 9: { row: 2, col: 0 }, 10: { row: 1, col: 0 },
};

/**
 * East Indian (Bengali / Oriya / Assamese) 3x3 grid coordinates for fixed Rashis 0..11 on 400x400 viewBox.
 */
const EAST_SIGN_GEOM: Record<
  number,
  { shape: string; labelPos: { x: number; y: number }; planetPos: { x: number; y: number } }
> = {
  0: { shape: '137,10 263,10 263,137 137,137', labelPos: { x: 200, y: 26 }, planetPos: { x: 200, y: 80 } },
  1: { shape: '10,10 137,10 137,137', labelPos: { x: 106, y: 26 }, planetPos: { x: 88, y: 58 } },
  2: { shape: '10,10 137,137 10,137', labelPos: { x: 34, y: 120 }, planetPos: { x: 56, y: 92 } },
  3: { shape: '10,137 137,137 137,263 10,263', labelPos: { x: 36, y: 154 }, planetPos: { x: 74, y: 204 } },
  4: { shape: '10,263 137,263 10,390', labelPos: { x: 36, y: 280 }, planetPos: { x: 56, y: 312 } },
  5: { shape: '137,263 137,390 10,390', labelPos: { x: 108, y: 374 }, planetPos: { x: 90, y: 342 } },
  6: { shape: '137,263 263,263 263,390 137,390', labelPos: { x: 200, y: 374 }, planetPos: { x: 200, y: 320 } },
  7: { shape: '263,263 390,390 263,390', labelPos: { x: 294, y: 374 }, planetPos: { x: 310, y: 344 } },
  8: { shape: '263,263 390,263 390,390', labelPos: { x: 364, y: 280 }, planetPos: { x: 344, y: 312 } },
  9: { shape: '263,137 390,137 390,263 263,263', labelPos: { x: 364, y: 154 }, planetPos: { x: 326, y: 204 } },
  10: { shape: '263,137 390,10 390,137', labelPos: { x: 364, y: 120 }, planetPos: { x: 344, y: 92 } },
  11: { shape: '263,10 390,10 263,137', labelPos: { x: 294, y: 26 }, planetPos: { x: 310, y: 58 } },
};

function renderPlanetLines(
  planets: { id: string; label: string; isRetro: boolean }[],
  cx: number,
  cy: number,
  maxPerRow: number,
  fontSize: number,
  textColor: string,
  retroColor: string,
  onSelectPlanet?: (planetId: GrahaId) => void
) {
  if (planets.length === 0) return null;
  const rows: typeof planets[] = [];
  for (let i = 0; i < planets.length; i += maxPerRow) {
    rows.push(planets.slice(i, i + maxPerRow));
  }
  const lineHeight = fontSize + 4;
  const startY = cy - ((rows.length - 1) * lineHeight) / 2;

  return rows.map((row, rowIdx) => (
    <text
      key={rowIdx}
      x={cx}
      y={startY + rowIdx * lineHeight}
      textAnchor="middle"
      dominantBaseline="middle"
      fontSize={fontSize}
      fontWeight={600}
      fill={textColor}
      className="select-none"
    >
      {row.map((p, idx) => (
        <React.Fragment key={p.id + idx}>
          <tspan
            fill={p.isRetro ? retroColor : textColor}
            onClick={
              onSelectPlanet
                ? (e) => {
                    e.stopPropagation();
                    onSelectPlanet(p.id as GrahaId);
                  }
                : undefined
            }
            className={onSelectPlanet ? 'cursor-pointer hover:underline hover:opacity-80' : undefined}
          >
            {p.label}
          </tspan>
          {idx < row.length - 1 ? <tspan>{' '}</tspan> : null}
        </React.Fragment>
      ))}
    </text>
  ));
}

export const KundliChartSVG: React.FC<KundliChartSVGProps> = ({
  styleType,
  division = 'D1',
  lagnaRashiIndex,
  planets = [],
  customPlacements,
  titleOverride,
  selectedHouse,
  onSelectHouse,
  onSelectPlanet,
  language = 'hi-IN',
  compact = false,
  theme = 'cosmic',
}) => {
  const isEn = language.startsWith('en');
  const cells = buildChartData(division, lagnaRashiIndex, planets, isEn, customPlacements);
  const titleLabel =
    titleOverride ||
    (division === 'D1'
      ? isEn
        ? 'Lagna Chart (D1)'
        : 'लग्न कुंडली (D1)'
      : division === 'D9'
        ? isEn
          ? 'Navamsa (D9)'
          : 'नवांश कुंडली (D9)'
        : division === 'CHALIT'
          ? isEn
            ? 'Bhava Chalit'
            : 'भाव चलित चक्र'
          : isEn
            ? `${division} Varga`
            : `${division} वर्ग चार्ट`);

  const palette =
    theme === 'print'
      ? {
          bg: '#FFFEFA',
          centerBg: '#FAF7F0',
          lagnaBg: '#FDF8EE',
          selectedBg: '#FFF2E8',
          strokeOuter: '#9A6B16',
          strokeInner: '#C5B496',
          rashiText: '#9A6B16',
          planetText: '#1A1714',
          retroText: '#C2410C',
          lagnaText: '#C2410C',
          mutedText: '#6F655A',
        }
      : {
          bg: '#0E152E',
          centerBg: '#131C3D',
          lagnaBg: 'rgba(212, 175, 55, 0.13)',
          selectedBg: 'rgba(212, 175, 55, 0.24)',
          strokeOuter: '#D4AF37',
          strokeInner: 'rgba(212, 175, 55, 0.42)',
          rashiText: '#F3D37A',
          planetText: '#F8F2E4',
          retroText: '#FB923C',
          lagnaText: '#FBBF24',
          mutedText: '#9EA7C2',
        };

  if (styleType === 'north') {
    return (
      <svg
        viewBox="0 0 400 400"
        role="img"
        aria-label={isEn ? `North Indian ${titleLabel}` : `उत्तर भारतीय ${titleLabel}`}
        className="w-full h-auto max-w-[420px] mx-auto block"
      >
        <rect x="10" y="10" width="380" height="380" rx="6" fill={palette.bg} stroke={palette.strokeOuter} strokeWidth="1.75" />

        {cells.map((cell) => {
          const geom = NORTH_HOUSE_GEOM[cell.houseNumber];
          const isSelected = selectedHouse === cell.houseNumber;
          const isLagna = cell.houseNumber === 1;
          return (
            <g
              key={cell.houseNumber}
              onClick={() => onSelectHouse?.(cell.houseNumber)}
              className={onSelectHouse ? 'cursor-pointer' : undefined}
            >
              <polygon
                points={geom.polygon}
                fill={isSelected ? palette.selectedBg : isLagna ? palette.lagnaBg : 'transparent'}
                stroke={palette.strokeInner}
                strokeWidth="1.25"
              />
              <text
                x={geom.rashiPos.x}
                y={geom.rashiPos.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="11"
                fontWeight="600"
                fill={palette.rashiText}
                className="font-mono-tabular select-none"
              >
                {cell.signIndex + 1}
              </text>

              {isLagna && (
                <text
                  x={geom.centerPos.x}
                  y={geom.centerPos.y - (cell.planets.length > 0 ? 22 : 0)}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill={palette.lagnaText}
                  className="select-none"
                >
                  {isEn ? 'Asc' : 'लग्न'}
                </text>
              )}

              {renderPlanetLines(
                cell.planets,
                geom.centerPos.x,
                isLagna && cell.planets.length > 0 ? geom.centerPos.y + 8 : geom.centerPos.y,
                [1, 4, 7, 10].includes(cell.houseNumber) ? 3 : 2,
                compact ? 11.5 : 13,
                palette.planetText,
                palette.retroText,
                onSelectPlanet
              )}
            </g>
          );
        })}

        <line x1="10" y1="10" x2="390" y2="390" stroke={palette.strokeOuter} strokeWidth="1.25" pointerEvents="none" />
        <line x1="390" y1="10" x2="10" y2="390" stroke={palette.strokeOuter} strokeWidth="1.25" pointerEvents="none" />
        <polygon points="200,10 390,200 200,390 10,200" fill="none" stroke={palette.strokeOuter} strokeWidth="1.25" pointerEvents="none" />
        <rect x="10" y="10" width="380" height="380" rx="6" fill="none" stroke={palette.strokeOuter} strokeWidth="2" pointerEvents="none" />
      </svg>
    );
  }

  if (styleType === 'east') {
    return (
      <svg
        viewBox="0 0 400 400"
        role="img"
        aria-label={isEn ? `East Indian ${titleLabel}` : `पूर्वी भारतीय ${titleLabel}`}
        className="w-full h-auto max-w-[420px] mx-auto block"
      >
        <rect x="10" y="10" width="380" height="380" rx="6" fill={palette.bg} stroke={palette.strokeOuter} strokeWidth="2" />

        {/* Center Box */}
        <rect x="137" y="137" width="126" height="126" fill={palette.centerBg} stroke={palette.strokeInner} strokeWidth="1.25" />
        <text x="200" y="184" textAnchor="middle" fontSize="13.5" fontWeight="700" fill={palette.planetText}>
          {titleLabel}
        </text>
        <text x="200" y="206" textAnchor="middle" fontSize="11.5" fill={palette.rashiText}>
          {isEn ? `Asc: ${RASHIS[lagnaRashiIndex].nameEn}` : `लग्न: ${RASHIS[lagnaRashiIndex].nameHi}`}
        </text>
        <text x="200" y="226" textAnchor="middle" fontSize="10" fill={palette.mutedText}>
          {isEn ? 'East Indian Style' : 'पूर्वी भारतीय शैली'}
        </text>

        {cells.map((cell) => {
          const geom = EAST_SIGN_GEOM[cell.signIndex];
          const isLagna = cell.houseNumber === 1;
          const isSelected = selectedHouse === cell.houseNumber;
          const signShort = isEn
            ? RASHIS[cell.signIndex].nameEn.slice(0, 3)
            : RASHIS[cell.signIndex].nameHi.slice(0, 3);
          return (
            <g
              key={cell.signIndex}
              onClick={() => onSelectHouse?.(cell.houseNumber)}
              className={onSelectHouse ? 'cursor-pointer' : undefined}
            >
              <polygon
                points={geom.shape}
                fill={isSelected ? palette.selectedBg : isLagna ? palette.lagnaBg : 'transparent'}
                stroke={palette.strokeInner}
                strokeWidth="1.25"
              />
              <text
                x={geom.labelPos.x}
                y={geom.labelPos.y}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill={isLagna ? palette.lagnaText : palette.rashiText}
              >
                {cell.signIndex + 1}·{signShort}
                {isLagna ? (isEn ? ' (Asc)' : ' (ल)') : ''}
              </text>
              {renderPlanetLines(
                cell.planets,
                geom.planetPos.x,
                geom.planetPos.y,
                2,
                compact ? 11 : 12,
                palette.planetText,
                palette.retroText,
                onSelectPlanet
              )}
            </g>
          );
        })}
        <rect x="10" y="10" width="380" height="380" rx="6" fill="none" stroke={palette.strokeOuter} strokeWidth="2" pointerEvents="none" />
      </svg>
    );
  }

  // South Indian Chart (4x4 grid, fixed signs)
  const cellSize = 95;
  const origin = 10;

  return (
    <svg
      viewBox="0 0 400 400"
      role="img"
      aria-label={isEn ? `South Indian ${titleLabel}` : `दक्षिण भारतीय ${titleLabel}`}
      className="w-full h-auto max-w-[420px] mx-auto block"
    >
      <rect x={origin} y={origin} width={cellSize * 4} height={cellSize * 4} rx="6" fill={palette.bg} stroke={palette.strokeOuter} strokeWidth="2" />

      <rect x={origin + cellSize} y={origin + cellSize} width={cellSize * 2} height={cellSize * 2} fill={palette.centerBg} stroke={palette.strokeInner} strokeWidth="1.25" />
      <text x="200" y="186" textAnchor="middle" fontSize="15" fontWeight="700" fill={palette.planetText}>
        {titleLabel}
      </text>
      <text x="200" y="212" textAnchor="middle" fontSize="12" fill={palette.rashiText}>
        {isEn ? `Asc: ${RASHIS[lagnaRashiIndex].nameEn}` : `लग्न: ${RASHIS[lagnaRashiIndex].nameHi}`}
      </text>
      <text x="200" y="232" textAnchor="middle" fontSize="11" fill={palette.mutedText}>
        {isEn ? 'South Indian Chart' : 'दक्षिण भारतीय चक्र'}
      </text>

      {cells.map((cell) => {
        const pos = SOUTH_SIGN_CELL[cell.signIndex];
        const x = origin + pos.col * cellSize;
        const y = origin + pos.row * cellSize;
        const isLagna = cell.houseNumber === 1;
        const isSelected = selectedHouse === cell.houseNumber;

        return (
          <g
            key={cell.signIndex}
            onClick={() => onSelectHouse?.(cell.houseNumber)}
            className={onSelectHouse ? 'cursor-pointer' : undefined}
          >
            <rect
              x={x}
              y={y}
              width={cellSize}
              height={cellSize}
              fill={isSelected ? palette.selectedBg : isLagna ? palette.lagnaBg : palette.bg}
              stroke={palette.strokeInner}
              strokeWidth="1.25"
            />
            {isLagna && (
              <line x1={x} y1={y + 24} x2={x + 24} y2={y} stroke={palette.lagnaText} strokeWidth="1.5" />
            )}
            <text x={x + 6} y={y + 15} fontSize="10" fontWeight="600" fill={isLagna ? palette.lagnaText : palette.rashiText}>
              {isEn ? RASHIS[cell.signIndex].nameEn : RASHIS[cell.signIndex].nameHi}
            </text>
            <text x={x + cellSize - 6} y={y + 15} textAnchor="end" fontSize="10" fill={palette.mutedText} className="font-mono-tabular">
              {cell.houseNumber}
            </text>

            {isLagna && (
              <text x={x + cellSize / 2} y={y + 34} textAnchor="middle" fontSize="11" fontWeight="700" fill={palette.lagnaText}>
                {isEn ? 'Asc' : 'लग्न'}
              </text>
            )}

            {renderPlanetLines(
              cell.planets,
              x + cellSize / 2,
              y + (isLagna ? 62 : 54),
              2,
              compact ? 11.5 : 13,
              palette.planetText,
              palette.retroText,
              onSelectPlanet
            )}
          </g>
        );
      })}
    </svg>
  );
};
