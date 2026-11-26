import React, { useState } from 'react';
import { RASHIS } from '../lib/vedicEngine';
import type { KundliResult } from '../types/kundli';

interface AshtakvargaSectionProps {
  kundli: KundliResult;
  language?: 'hi-IN' | 'en-IN';
}

export const AshtakvargaSection: React.FC<AshtakvargaSectionProps> = ({
  kundli,
  language = 'hi-IN',
}) => {
  const isEn = language.startsWith('en');
  const { ashtakvarga, ascendant } = kundli;
  const [selectedPlanetId, setSelectedPlanetId] = useState(
    ashtakvarga.bhinnashtakvarga[0].planetId
  );

  const selectedBav =
    ashtakvarga.bhinnashtakvarga.find((b) => b.planetId === selectedPlanetId) ||
    ashtakvarga.bhinnashtakvarga[0];

  const getHouseNumberForSign = (rashiIdx: number) =>
    ((rashiIdx - ascendant.rashiIndex + 12) % 12) + 1;

  const getBinduTone = (val: number) => {
    if (val >= 5) return 'text-emerald-400 font-bold bg-emerald-500/10';
    if (val === 4) return 'text-[var(--ak-gold-champagne)] font-semibold';
    return 'text-amber-400 font-semibold bg-amber-500/10';
  };

  const getSavTone = (val: number) => {
    if (val >= 30) return 'text-emerald-400 font-bold';
    if (val >= 28) return 'text-emerald-300 font-semibold';
    if (val >= 25) return 'text-[var(--ak-gold-champagne)] font-semibold';
    return 'text-amber-400 font-semibold';
  };

  return (
    <section className="space-y-8">
      <div className="pb-4 border-b border-[var(--ak-border)]">
        <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
          {isEn
            ? 'Ashtakavarga (Bhinnashtakvarga, Sarvashtakvarga & Prastarashtakvarga)'
            : 'अष्टकवर्ग (भिन्नाष्टकवर्ग एवं सर्वाष्टकवर्ग — 337 बिंदु)'}
        </h2>
        <p className="text-sm text-[var(--ak-muted)] mt-1">
          पाराशरी अष्टकवर्ग के अनुसार प्रत्येक राशि व भाव में ग्रहों का शुभ-अशुभ बिंदु बल (कुल योग: {ashtakvarga.grandTotal} बिंदु)।
        </p>
      </div>

      {/* 1. Bhinnashtakvarga Matrix Table */}
      <div className="obsidian-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--ak-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-[var(--ak-gold-champagne)]">
              भिन्नाष्टकवर्ग सारणी (Bhinnashtakvarga Matrix)
            </h3>
            <p className="text-xs text-[var(--ak-muted)]">
              प्रत्येक ग्रह के लिए 0–8 बिंदु (5–8 प्रबल · 4 मध्यम · 0–3 सावधानी योग्य)
            </p>
          </div>
          <span className="text-xs font-medium text-[var(--ak-gold)]">
            लग्न: {ascendant.rashiNameHi} (भाव 1)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-[var(--ak-bg-secondary)] border-b border-[var(--ak-border)] text-xs font-semibold text-[var(--ak-muted)]">
                <th className="py-3 px-4 text-left sticky left-0 bg-[var(--ak-bg-secondary)] z-10 border-r border-[var(--ak-border)]">
                  ग्रह / राशि
                </th>
                {RASHIS.map((rashi) => {
                  const hNum = getHouseNumberForSign(rashi.index);
                  return (
                    <th key={rashi.index} className="py-2.5 px-2 min-w-[54px]">
                      <div className="text-[var(--ak-text)]">{rashi.nameHi}</div>
                      <div className="text-[10px] font-normal text-[var(--ak-muted)] tabular-nums">
                        भाव {hNum}
                      </div>
                    </th>
                  );
                })}
                <th className="py-3 px-3 bg-[var(--ak-card-elevated)] text-[var(--ak-gold-champagne)] border-l border-[var(--ak-border)]">
                  कुल
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ak-border)] text-sm tabular-nums">
              {ashtakvarga.bhinnashtakvarga.map((row) => {
                const isSelected = row.planetId === selectedPlanetId;
                const planetObj = kundli.planets.find((p) => p.id === row.planetId);
                return (
                  <tr
                    key={row.planetId}
                    onClick={() => setSelectedPlanetId(row.planetId)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[var(--ak-gold)]/12'
                        : 'hover:bg-[var(--ak-bg-secondary)]/60'
                    }`}
                  >
                    <td className="py-3 px-4 text-left font-semibold text-[var(--ak-text)] sticky left-0 bg-[var(--ak-card)] z-10 border-r border-[var(--ak-border)]">
                      {row.planetNameHi}
                    </td>
                    {row.bindusByRashi.map((val, rIdx) => {
                      const isNatalSign = planetObj?.rashiIndex === rIdx;
                      return (
                        <td
                          key={rIdx}
                          className={`py-2.5 px-2 font-mono-tabular ${getBinduTone(val)} ${
                            isNatalSign ? 'ring-1 ring-inset ring-[#C6A15B]' : ''
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-3 font-mono-tabular font-bold text-[var(--ak-gold-champagne)] bg-[var(--ak-bg-secondary)] border-l border-[var(--ak-border)]">
                      {row.totalBindus}
                    </td>
                  </tr>
                );
              })}

              <tr className="bg-[var(--ak-card-elevated)] border-t-2 border-[var(--ak-gold)] font-bold">
                <td className="py-3.5 px-4 text-left text-[var(--ak-gold-champagne)] sticky left-0 bg-[var(--ak-card-elevated)] z-10 border-r border-[var(--ak-border)]">
                  सर्वाष्टकवर्ग (योग)
                </td>
                {ashtakvarga.sarvashtakvargaByRashi.map((sum, rIdx) => (
                  <td key={rIdx} className={`py-3 px-2 font-mono-tabular ${getSavTone(sum)}`}>
                    {sum}
                  </td>
                ))}
                <td className="py-3 px-3 font-mono-tabular text-[var(--ak-gold)] border-l border-[var(--ak-border)]">
                  {ashtakvarga.grandTotal}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. 12 Houses Sarvashtakvarga Strength Grid */}
      <div className="obsidian-card rounded-2xl p-5 sm:p-6">
        <div className="pb-4 border-b border-[var(--ak-border)]">
          <h3 className="text-lg font-bold text-[var(--ak-gold-champagne)]">
            12 भावों का सर्वाष्टकवर्ग बल (Sarvashtakvarga Houses)
          </h3>
          <p className="text-xs text-[var(--ak-muted)]">
            28 या अधिक बिंदु वाले भाव जीवन में उत्तम फल व सहारा देते हैं।
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {ashtakvarga.sarvashtakvargaHouses.map((h) => {
            const pct = Math.min(100, Math.round((h.totalBindus / 44) * 100));
            return (
              <div key={h.houseNumber} className="obsidian-surface-sub rounded-xl p-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--ak-muted)] tabular-nums">
                    भाव {h.houseNumber} · {h.rashiNameHi}
                  </span>
                  <span
                    className={`font-semibold ${
                      h.strengthLabel === 'उत्तम'
                        ? 'text-emerald-400'
                        : h.strengthLabel === 'संतुलित'
                          ? 'text-[var(--ak-gold)]'
                          : 'text-amber-400'
                    }`}
                  >
                    {h.strengthLabel}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold font-mono-tabular text-[var(--ak-text)]">
                    {h.totalBindus}
                  </span>
                  <span className="text-xs text-[var(--ak-muted)]">बिंदु</span>
                </div>
                <div className="mt-2 h-1.5 w-full bg-[var(--ak-card)] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      h.strengthLabel === 'उत्तम'
                        ? 'bg-emerald-500'
                        : h.strengthLabel === 'संतुलित'
                          ? 'bg-[#C6A15B]'
                          : 'bg-amber-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Prastarashtakvarga */}
      <div className="obsidian-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--ak-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[var(--ak-gold-champagne)]">
              {selectedBav.planetNameHi} — प्रस्ताराष्टकवर्ग विवरण
            </h3>
            <p className="text-xs text-[var(--ak-muted)]">
              किस ग्रह/लग्न ने {selectedBav.planetNameHi} को किस राशि में शुभ बिंदु (1) दिया है।
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {ashtakvarga.bhinnashtakvarga.map((row) => (
              <button
                key={row.planetId}
                type="button"
                onClick={() => setSelectedPlanetId(row.planetId)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  row.planetId === selectedPlanetId ? 'obsidian-btn-gold' : 'obsidian-btn-outline'
                }`}
              >
                {row.planetNameHi}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse min-w-[740px] text-xs tabular-nums">
            <thead>
              <tr className="bg-[var(--ak-bg-secondary)] border-b border-[var(--ak-border)] text-[var(--ak-muted)]">
                <th className="py-2.5 px-4 text-left sticky left-0 bg-[var(--ak-bg-secondary)] z-10 border-r border-[var(--ak-border)]">
                  दाता ग्रह
                </th>
                {RASHIS.map((r) => (
                  <th key={r.index} className="py-2.5 px-2">
                    {r.nameHi}
                  </th>
                ))}
                <th className="py-2.5 px-3 bg-[var(--ak-card-elevated)] border-l border-[var(--ak-border)]">
                  योग
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ak-border)]">
              {selectedBav.contributors.map((c) => (
                <tr key={c.contributorHi} className="hover:bg-[var(--ak-bg-secondary)]/60">
                  <td className="py-2.5 px-4 text-left font-semibold text-[var(--ak-text)] sticky left-0 bg-[var(--ak-card)] z-10 border-r border-[var(--ak-border)]">
                    {c.contributorHi}
                  </td>
                  {c.marks.map((mark, idx) => (
                    <td
                      key={idx}
                      className={`py-2 px-2 font-mono-tabular ${
                        mark === 1 ? 'text-emerald-400 font-bold' : 'text-[var(--ak-muted)]/45'
                      }`}
                    >
                      {mark}
                    </td>
                  ))}
                  <td className="py-2 px-3 font-mono-tabular font-semibold bg-[var(--ak-bg-secondary)] border-l border-[var(--ak-border)]">
                    {c.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
