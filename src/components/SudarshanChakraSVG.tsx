import React, { useState } from 'react';
import { RASHIS } from '../lib/vedicEngine';
import type { PlanetPosition } from '../types/kundli';

interface SudarshanChakraSVGProps {
  lagnaRashiIndex: number;
  moonRashiIndex: number;
  sunRashiIndex: number;
  planets: PlanetPosition[];
  theme?: 'cosmic' | 'print';
}

export const SudarshanChakraSVG: React.FC<SudarshanChakraSVGProps> = ({
  lagnaRashiIndex,
  moonRashiIndex,
  sunRashiIndex,
  planets,
  theme = 'cosmic',
}) => {
  const [activeSector, setActiveSector] = useState<number>(1);
  const cx = 250;
  const cy = 250;

  const rings = [
    { rInner: 60, rOuter: 118, baseSign: lagnaRashiIndex, labelHi: 'लग्न' },
    { rInner: 118, rOuter: 178, baseSign: moonRashiIndex, labelHi: 'चंद्र' },
    { rInner: 178, rOuter: 238, baseSign: sunRashiIndex, labelHi: 'सूर्य' },
  ];

  const isPrint = theme === 'print';
  const strokeColor = isPrint ? '#9A6B16' : 'rgba(212, 175, 55, 0.45)';
  const bgCenter = isPrint ? '#FAF7F0' : '#121936';
  const textMain = isPrint ? '#1A1714' : '#F8F2E4';
  const goldText = isPrint ? '#9A6B16' : '#F3D37A';

  function polar(r: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  }

  function sectorPath(r1: number, r2: number, a1: number, a2: number) {
    const p1 = polar(r2, a1);
    const p2 = polar(r2, a2);
    const p3 = polar(r1, a2);
    const p4 = polar(r1, a1);
    return `M ${p1.x} ${p1.y} A ${r2} ${r2} 0 0 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${r1} ${r1} 0 0 0 ${p4.x} ${p4.y} Z`;
  }

  const sectorInfo = {
    house: activeSector,
    lagnaSign: (lagnaRashiIndex + activeSector - 1) % 12,
    moonSign: (moonRashiIndex + activeSector - 1) % 12,
    sunSign: (sunRashiIndex + activeSector - 1) % 12,
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <svg
        viewBox="0 0 500 500"
        role="img"
        aria-label="सुदर्शन चक्र (लग्न, चंद्र व सूर्य)"
        className="w-full max-w-[460px] h-auto"
      >
        <circle cx={cx} cy={cy} r={242} fill={isPrint ? '#FFFEFA' : '#0B1024'} stroke={strokeColor} strokeWidth="2" />

        {Array.from({ length: 12 }, (_, idx) => {
          const houseNum = idx + 1;
          const startAngle = idx * 30 - 15;
          const endAngle = startAngle + 30;
          const midAngle = idx * 30;
          const isSelected = activeSector === houseNum;

          return (
            <g
              key={houseNum}
              onClick={() => setActiveSector(houseNum)}
              className="cursor-pointer"
            >
              {rings.map((ring, rIdx) => {
                const signIdx = (ring.baseSign + idx) % 12;
                const occ = planets
                  .filter((p) => p.rashiIndex === signIdx)
                  .map((p) => p.shortHi)
                  .join(' ');
                const rMid = (ring.rInner + ring.rOuter) / 2;
                const posSign = polar(rMid + 8, midAngle);
                const posOcc = polar(rMid - 9, midAngle);

                const fillColors = isPrint
                  ? ['#FDF8EE', '#FAF3E3', '#F5ECD8']
                  : ['rgba(212, 175, 55, 0.08)', 'rgba(88, 24, 40, 0.25)', 'rgba(32, 21, 58, 0.35)'];

                return (
                  <g key={rIdx}>
                    <path
                      d={sectorPath(ring.rInner, ring.rOuter, startAngle, endAngle)}
                      fill={
                        isSelected
                          ? isPrint
                            ? '#FFEEDB'
                            : 'rgba(212, 175, 55, 0.28)'
                          : fillColors[rIdx]
                      }
                      stroke={strokeColor}
                      strokeWidth="1"
                    />
                    <text
                      x={posSign.x}
                      y={posSign.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="8.5"
                      fontWeight="600"
                      fill={goldText}
                    >
                      {signIdx + 1}·{RASHIS[signIdx].nameHi.slice(0, 2)}
                    </text>
                    {occ && (
                      <text
                        x={posOcc.x}
                        y={posOcc.y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="9.5"
                        fontWeight="700"
                        fill={textMain}
                      >
                        {occ}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* House number indicator on perimeter */}
              {(() => {
                const hp = polar(245, midAngle);
                return (
                  <text
                    x={hp.x}
                    y={hp.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill={isSelected ? '#FB923C' : goldText}
                  >
                    {houseNum}
                  </text>
                );
              })()}
            </g>
          );
        })}

        <circle cx={cx} cy={cy} r={60} fill={bgCenter} stroke={strokeColor} strokeWidth="1.5" />
        <text x={cx} y={cy - 14} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={goldText}>
          सुदर्शन चक्र
        </text>
        <text x={cx} y={cy + 4} textAnchor="middle" fontSize="9.5" fill={textMain}>
          अंदर: लग्न
        </text>
        <text x={cx} y={cy + 18} textAnchor="middle" fontSize="9.5" fill={textMain}>
          मध्य: चंद्र · बाहर: सूर्य
        </text>
      </svg>

      <div
        className={`w-full rounded-xl px-4 py-3 text-xs sm:text-sm border ${
          isPrint
            ? 'bg-[#FAF7F0] border-[#E7DCC7] text-[#1A1714]'
            : 'bg-[#101730] border-[#D4AF37]/30 text-[#F7F1E3]'
        }`}
      >
        <div className="font-semibold text-[#F3D37A] mb-1">
          भाव {sectorInfo.house} (त्रिवलय तुलना — चक्र के किसी भी खंड पर क्लिक करें)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            लग्न से भाव {sectorInfo.house}: <strong>{RASHIS[sectorInfo.lagnaSign].nameHi}</strong> (
            {planets.filter((p) => p.rashiIndex === sectorInfo.lagnaSign).map((p) => p.nameHi).join(', ') || 'रिक्त'})
          </div>
          <div>
            चंद्र से भाव {sectorInfo.house}: <strong>{RASHIS[sectorInfo.moonSign].nameHi}</strong> (
            {planets.filter((p) => p.rashiIndex === sectorInfo.moonSign).map((p) => p.nameHi).join(', ') || 'रिक्त'})
          </div>
          <div>
            सूर्य से भाव {sectorInfo.house}: <strong>{RASHIS[sectorInfo.sunSign].nameHi}</strong> (
            {planets.filter((p) => p.rashiIndex === sectorInfo.sunSign).map((p) => p.nameHi).join(', ') || 'रिक्त'})
          </div>
        </div>
      </div>
    </div>
  );
};
