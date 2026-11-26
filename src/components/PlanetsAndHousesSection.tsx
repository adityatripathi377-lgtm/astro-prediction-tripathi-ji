import React, { useState } from 'react';
import type { KundliResult, PlanetPosition } from '../types/kundli';

interface PlanetsAndHousesSectionProps {
  kundli: KundliResult;
  highlightedHouse?: number | null;
  language?: 'hi-IN' | 'en-IN';
}

export const PlanetsAndHousesSection: React.FC<PlanetsAndHousesSectionProps> = ({
  kundli,
  highlightedHouse,
  language = 'hi-IN',
}) => {
  const isEn = language.startsWith('en');
  const [viewTab, setViewTab] = useState<'planets' | 'houses' | 'avakahada'>('planets');
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetPosition>(kundli.planets[0]);

  const planetShadbala = kundli.specialCharts?.shadbala.find(
    (s) => s.planetId === selectedPlanet.id
  );
  const planetBav = kundli.ashtakvarga.bhinnashtakvarga.find(
    (b) => b.planetId === selectedPlanet.id
  );

  return (
    <section className="space-y-6">
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
            {isEn
              ? 'Planetary Positions (9 Grahas), 12 Houses & Avakahada'
              : 'नवग्रह स्थिति, 12 भाव विश्लेषण एवं अवकहड़ा चक्र'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--ak-muted)] mt-1 tabular-nums">
            {kundli.ayanamsaName} ({kundli.ayanamsaFormatted}) · {kundli.engineName}
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub self-start">
          {(
            [
              { id: 'planets', hi: '9 ग्रहों की स्थिति', en: '9 Planets' },
              { id: 'houses', hi: '12 भाव विश्लेषण', en: '12 Houses' },
              { id: 'avakahada', hi: 'अवकहड़ा चक्र', en: 'Avakahada' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewTab(tab.id)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                viewTab === tab.id ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
              }`}
            >
              {isEn ? tab.en : tab.hi}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Planetary Positions Table + Deep Planet Inspector */}
      {viewTab === 'planets' && (
        <div className="space-y-6">
          <div className="obsidian-card rounded-2xl overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--ak-bg-secondary)] border-b border-[var(--ak-border)] text-xs font-semibold text-[var(--ak-muted)]">
                    <th className="py-3.5 px-4">{isEn ? 'Planet' : 'ग्रह'}</th>
                    <th className="py-3.5 px-4">{isEn ? 'Rashi (Lord)' : 'राशि (स्वामी)'}</th>
                    <th className="py-3.5 px-4">{isEn ? 'Degree' : 'अंश'}</th>
                    <th className="py-3.5 px-4">{isEn ? 'Nakshatra · Pada' : 'नक्षत्र · चरण'}</th>
                    <th className="py-3.5 px-4 text-center">{isEn ? 'D1 / Chalit' : 'D1 / चलित'}</th>
                    <th className="py-3.5 px-4">{isEn ? 'D9 Navamsha' : 'नवांश (D9)'}</th>
                    <th className="py-3.5 px-4">{isEn ? 'Dignity & Role' : 'अवस्था व भूमिका'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ak-border)] text-sm">
                  <tr className="bg-[var(--ak-card-elevated)]/60">
                    <td className="py-3 px-4 font-bold text-[var(--ak-gold-champagne)]">
                      {isEn ? 'Lagna (Asc)' : 'लग्न (Lagna)'}
                    </td>
                    <td className="py-3 px-4 text-[var(--ak-text)]">
                      {kundli.ascendant.rashiNameHi}{' '}
                      <span className="text-xs text-[var(--ak-muted)]">({kundli.ascendant.rashiLordHi})</span>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[var(--ak-text)]">
                      {kundli.ascendant.degreeFormatted}
                    </td>
                    <td className="py-3 px-4 text-[var(--ak-text)] tabular-nums">
                      {kundli.ascendant.nakshatraNameHi} · चरण {kundli.ascendant.pada}
                    </td>
                    <td className="py-3 px-4 text-center font-mono-tabular font-semibold text-[var(--ak-gold)]">
                      1 / 1
                    </td>
                    <td className="py-3 px-4 text-[var(--ak-text)]">
                      {kundli.ascendant.navamsaRashiNameHi}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--ak-muted)]">
                      MC: {kundli.ascendant.midheavenRashiNameHi} ({kundli.ascendant.midheavenFormatted})
                    </td>
                  </tr>

                  {kundli.planets.map((p) => {
                    const isSelected = selectedPlanet.id === p.id;
                    const statusParts: string[] = [p.dignity];
                    if (p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu') statusParts.push('वक्री');
                    else if (p.id === 'Rahu' || p.id === 'Ketu') statusParts.push('वक्री');
                    if (p.isCombust) statusParts.push('अस्त');

                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedPlanet(p)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[var(--ak-gold)]/12'
                            : highlightedHouse === p.house
                              ? 'bg-[var(--ak-card-elevated)]/70'
                              : 'hover:bg-[var(--ak-bg-secondary)]/60'
                        }`}
                      >
                        <td className="py-3 px-4 font-semibold text-[var(--ak-text)]">
                          {isEn ? `${p.nameEn} (${p.nameHi})` : p.nameHi}
                        </td>
                        <td className="py-3 px-4 text-[var(--ak-text)]">
                          {p.rashiNameHi}{' '}
                          <span className="text-xs text-[var(--ak-muted)]">({p.rashiLordHi})</span>
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-[var(--ak-text)]">
                          {p.degreeFormatted}
                        </td>
                        <td className="py-3 px-4 text-[var(--ak-text)] tabular-nums">
                          {p.nakshatraNameHi} · चरण {p.pada}
                        </td>
                        <td className="py-3 px-4 text-center font-mono-tabular font-semibold text-[var(--ak-gold-champagne)]">
                          {p.house} / {p.bhavaChalitHouse}
                        </td>
                        <td className="py-3 px-4 text-[var(--ak-text)]">
                          {p.navamsaRashiNameHi}{' '}
                          <span className="text-xs text-[var(--ak-muted)]">(भाव {p.navamsaHouse})</span>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <span
                            className={
                              p.dignity === 'उच्च' || p.dignity === 'स्वराशि' || p.dignity === 'मूलत्रिकोण'
                                ? 'text-emerald-400 font-semibold'
                                : p.dignity === 'नीच'
                                  ? 'text-red-400 font-semibold'
                                  : 'text-[var(--ak-muted)]'
                            }
                          >
                            {statusParts.join(' · ')}
                          </span>
                          <span className="text-[var(--ak-gold)] ml-1.5">· {p.functionalNature}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-[var(--ak-border)]">
              {kundli.planets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPlanet(p)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    selectedPlanet.id === p.id ? 'bg-[var(--ak-gold)]/12' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-base text-[var(--ak-gold-champagne)]">
                      {p.nameHi}
                    </span>
                    <span className="font-mono-tabular text-xs text-[var(--ak-text)]">
                      {p.rashiNameHi} · {p.degreeFormatted}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                    भाव {p.house} (चलित {p.bhavaChalitHouse}) · {p.nakshatraNameHi} (चरण {p.pada}) ·{' '}
                    {p.dignity} · {p.functionalNature}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Dedicated Individual Graha Deep Inspector Card */}
          <div className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--ak-border)]">
              <div>
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? 'Planet Deep Profile (Click any planet row)' : 'चयनित ग्रह का गहन विवरण'}
                </div>
                <h3 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                  {selectedPlanet.nameHi} ({selectedPlanet.nameEn}) — {selectedPlanet.rashiNameHi}{' '}
                  {selectedPlanet.degreeFormatted}
                </h3>
              </div>
              <div className="text-xs font-semibold text-[var(--ak-gold)]">
                प्रकृति: {selectedPlanet.functionalNature} · {selectedPlanet.dignity}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">भाव स्वामित्व (Lordship)</div>
                <div className="mt-1 font-bold text-[var(--ak-text)]">
                  {selectedPlanet.lordshipHouses.length > 0
                    ? `भाव ${selectedPlanet.lordshipHouses.join(', ')}`
                    : 'छाया ग्रह (राशि/भाव अनुसार फल)'}
                </div>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">दृष्टि (Aspects)</div>
                <div className="mt-1 font-bold text-[var(--ak-text)]">
                  भाव {selectedPlanet.aspectsToHouses.join(', ')}
                </div>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">युति (Conjunctions)</div>
                <div className="mt-1 font-bold text-[var(--ak-text)]">
                  {selectedPlanet.conjunctions.length > 0
                    ? selectedPlanet.conjunctions.join(', ')
                    : 'कोई युति नहीं'}
                </div>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5 tabular-nums">
                <div className="text-[var(--ak-muted)]">षड्बल व अष्टकवर्ग बिंदु</div>
                <div className="mt-1 font-bold text-[var(--ak-gold-champagne)]">
                  {planetShadbala
                    ? `${planetShadbala.totalRupas} रूपा (${planetShadbala.statusHi})`
                    : 'छाया ग्रह'}
                  {planetBav
                    ? ` · ${planetBav.bindusByRashi[selectedPlanet.rashiIndex]} बिंदु`
                    : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. 12 Houses Detailed Analysis */}
      {viewTab === 'houses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {kundli.houses.map((house) => {
            const isHighlighted = highlightedHouse === house.houseNumber;
            return (
              <article
                key={house.houseNumber}
                className={`obsidian-card rounded-2xl p-5 transition-colors ${
                  isHighlighted ? 'border-[var(--ak-gold)]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[var(--ak-gold-champagne)]">
                      {house.bhavaNameHi}
                    </h3>
                    <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                      राशि: {house.signNameHi} · भावेश: {house.lordNameHi} ({house.lordPlacedHouse}वाँ भाव)
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[var(--ak-gold)] shrink-0">
                    {house.strengthLabel}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[var(--ak-text)]">
                  {house.summaryHi}
                </p>

                {house.occupants.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[var(--ak-border)] text-xs text-[var(--ak-muted)]">
                    स्थित ग्रह:{' '}
                    <span className="font-semibold text-[var(--ak-gold-champagne)]">
                      {house.occupants.map((o) => `${o.nameHi} (${o.degreeFormatted})`).join(', ')}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* 3. Avakahada Chakra */}
      {viewTab === 'avakahada' && (
        <div className="obsidian-card rounded-2xl p-6">
          <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)] mb-4">
            अवकहड़ा चक्र एवं जन्म विवरण
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-y-5 gap-x-6">
            {[
              { label: 'लग्न (Ascendant)', value: `${kundli.avakahada.lagna} (${kundli.avakahada.lagnaLord})` },
              { label: 'चंद्र राशि (Moon Sign)', value: `${kundli.avakahada.rashi} (${kundli.avakahada.rashiLord})` },
              { label: 'जन्म नक्षत्र व चरण', value: `${kundli.avakahada.nakshatra} · चरण ${kundli.avakahada.nakshatraPada}` },
              { label: 'नक्षत्र स्वामी', value: kundli.avakahada.nakshatraLord },
              { label: 'नामाक्षर (प्रथम अक्षर)', value: kundli.avakahada.nameLetter },
              { label: 'गण (Gana)', value: kundli.avakahada.gan },
              { label: 'नाड़ी (Nadi)', value: kundli.avakahada.nadi },
              { label: 'योनि (Yoni)', value: kundli.avakahada.yoni },
              { label: 'वर्ण (Varna)', value: kundli.avakahada.varna },
              { label: 'वश्य (Vashya)', value: kundli.avakahada.vashya },
              { label: 'तत्व (Element)', value: kundli.avakahada.tatva },
              { label: 'पाया (Paya)', value: kundli.avakahada.paya },
            ].map((item) => (
              <div key={item.label} className="border-b border-[var(--ak-border)] pb-3">
                <div className="text-xs text-[var(--ak-muted)]">{item.label}</div>
                <div className="mt-1 text-sm font-semibold text-[var(--ak-text)]">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
