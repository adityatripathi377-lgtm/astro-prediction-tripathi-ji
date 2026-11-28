import React, { useState } from 'react';
import { NAKSHATRAS, RASHIS } from '../lib/vedicEngine';
import type { GrahaId, KundliResult, PlanetPosition } from '../types/kundli';

interface PlanetsAndHousesSectionProps {
  kundli: KundliResult;
  highlightedHouse?: number | null;
  language?: 'hi-IN' | 'en-IN';
  initialViewTab?: 'planets' | 'houses' | 'nakshatras' | 'avakahada';
  onSelectPlanetModal?: (planetId: GrahaId) => void;
}

export const PlanetsAndHousesSection: React.FC<PlanetsAndHousesSectionProps> = ({
  kundli,
  highlightedHouse,
  language = 'hi-IN',
  initialViewTab = 'planets',
  onSelectPlanetModal,
}) => {
  const isEn = language.startsWith('en');
  const [viewTab, setViewTab] = useState<'planets' | 'houses' | 'nakshatras' | 'avakahada'>(
    initialViewTab
  );
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetPosition>(kundli.planets[0]);

  const planetShadbala = kundli.specialCharts?.shadbala.find(
    (s) => s.planetId === selectedPlanet.id
  );
  const planetBav = kundli.ashtakvarga.bhinnashtakvarga.find(
    (b) => b.planetId === selectedPlanet.id
  );

  const ascNak =
    NAKSHATRAS.find((n) => n.nameHi === kundli.ascendant.nakshatraNameHi) ??
    NAKSHATRAS[Math.floor(((kundli.ascendant.longitude % 360) + 360) % 360 / (360 / 27))] ??
    NAKSHATRAS[0];
  const moonNak =
    NAKSHATRAS.find((n) => n.nameHi === kundli.moonSignInfo.nakshatraNameHi) ?? NAKSHATRAS[0];
  const midheavenRashiIdx =
    Math.floor((((kundli.ascendant.midheavenLongitude % 360) + 360) % 360) / 30);

  return (
    <section className="space-y-6">
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[var(--ak-text)]">
            {isEn
              ? '9 Grahas, 12 Houses, Nakshatra Analysis & Avakahada'
              : 'नवग्रह स्थिति, 12 भाव, नक्षत्र विश्लेषण एवं अवकहड़ा चक्र'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--ak-muted)] mt-1 tabular-nums">
            {kundli.ayanamsaName} ({kundli.ayanamsaFormatted}) · {kundli.engineName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl obsidian-surface-sub self-start max-w-full">
          {(
            [
              { id: 'planets', hi: '9 ग्रहों की स्थिति', en: '9 Planets' },
              { id: 'houses', hi: '12 भाव विश्लेषण', en: '12 Houses' },
              { id: 'nakshatras', hi: 'नक्षत्र विश्लेषण', en: 'Nakshatra Analysis' },
              { id: 'avakahada', hi: 'अवकहड़ा चक्र', en: 'Avakahada' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewTab(tab.id)}
              className={`min-h-[40px] px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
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
                      {isEn ? RASHIS[kundli.ascendant.rashiIndex].nameEn : kundli.ascendant.rashiNameHi}{' '}
                      <span className="text-xs text-[var(--ak-muted)]">
                        ({isEn ? RASHIS[kundli.ascendant.rashiIndex].lordId : kundli.ascendant.rashiLordHi})
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[var(--ak-text)]">
                      {kundli.ascendant.degreeFormatted}
                    </td>
                    <td className="py-3 px-4 text-[var(--ak-text)] tabular-nums">
                      {isEn ? ascNak.nameEn : kundli.ascendant.nakshatraNameHi} · {isEn ? 'Pada' : 'चरण'}{' '}
                      {kundli.ascendant.pada}
                    </td>
                    <td className="py-3 px-4 text-center font-mono-tabular font-semibold text-[var(--ak-gold)]">
                      1 / 1
                    </td>
                    <td className="py-3 px-4 text-[var(--ak-text)]">
                      {isEn
                        ? RASHIS[kundli.ascendant.navamsaRashiIndex].nameEn
                        : kundli.ascendant.navamsaRashiNameHi}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--ak-muted)]">
                      MC: {isEn ? RASHIS[midheavenRashiIdx].nameEn : kundli.ascendant.midheavenRashiNameHi} ({kundli.ascendant.midheavenFormatted})
                    </td>
                  </tr>

                  {kundli.planets.map((p) => {
                    const isSelected = selectedPlanet.id === p.id;
                    const statusParts: string[] = [isEn ? (p.dignityEn ?? p.dignity) : p.dignity];
                    if (p.isRetrograde || p.id === 'Rahu' || p.id === 'Ketu') {
                      statusParts.push(isEn ? 'Retro' : 'वक्री');
                    }
                    if (p.isCombust) statusParts.push(isEn ? 'Combust' : 'अस्त');

                    return (
                      <tr
                        key={p.id}
                        onClick={() => {
                          setSelectedPlanet(p);
                          onSelectPlanetModal?.(p.id);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[var(--ak-gold)]/12'
                            : highlightedHouse === p.house
                              ? 'bg-[var(--ak-card-elevated)]/70'
                              : 'hover:bg-[var(--ak-bg-secondary)]/60'
                        }`}
                      >
                        <td className="py-3 px-4 font-semibold text-[var(--ak-gold-champagne)]">
                          {isEn ? `${p.nameEn} (${p.nameHi})` : p.nameHi}
                        </td>
                        <td className="py-3 px-4 text-[var(--ak-text)]">
                          {isEn ? (p.rashiNameEn ?? p.rashiNameHi) : p.rashiNameHi}{' '}
                          <span className="text-xs text-[var(--ak-muted)]">
                            ({isEn ? (p.rashiLordEn ?? p.rashiLordHi) : p.rashiLordHi})
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-[var(--ak-text)]">
                          {p.degreeFormatted}
                        </td>
                        <td className="py-3 px-4 text-[var(--ak-text)] tabular-nums">
                          {isEn ? (p.nakshatraNameEn ?? p.nakshatraNameHi) : p.nakshatraNameHi} ·{' '}
                          {isEn ? 'Pada' : 'चरण'} {p.pada}
                        </td>
                        <td className="py-3 px-4 text-center font-mono-tabular font-semibold text-[var(--ak-gold-champagne)]">
                          {p.house} / {p.bhavaChalitHouse}
                        </td>
                        <td className="py-3 px-4 text-[var(--ak-text)]">
                          {isEn ? (p.navamsaRashiNameEn ?? p.navamsaRashiNameHi) : p.navamsaRashiNameHi}{' '}
                          <span className="text-xs text-[var(--ak-muted)]">
                            ({isEn ? `H${p.navamsaHouse}` : `भाव ${p.navamsaHouse}`})
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <span
                            className={
                              p.dignity === 'उच्च' ||
                              p.dignity === 'स्वराशि' ||
                              p.dignity === 'मूलत्रिकोण'
                                ? 'text-emerald-400 font-semibold'
                                : p.dignity === 'नीच'
                                  ? 'text-red-400 font-semibold'
                                  : 'text-[var(--ak-muted)]'
                            }
                          >
                            {statusParts.join(' · ')}
                          </span>
                          <span className="text-[var(--ak-gold)] ml-1.5">
                            · {isEn ? (p.functionalNatureEn ?? p.functionalNature) : p.functionalNature}
                          </span>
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
                  onClick={() => {
                    setSelectedPlanet(p);
                    onSelectPlanetModal?.(p.id);
                  }}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    selectedPlanet.id === p.id ? 'bg-[var(--ak-gold)]/12' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-base text-[var(--ak-gold-champagne)]">
                      {isEn ? p.nameEn : p.nameHi}
                    </span>
                    <span className="font-mono-tabular text-xs text-[var(--ak-text)]">
                      {isEn ? (p.rashiNameEn ?? p.rashiNameHi) : p.rashiNameHi} · {p.degreeFormatted}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                    {isEn
                      ? `H${p.house} (Chalit H${p.bhavaChalitHouse}) · ${p.nakshatraNameEn ?? p.nakshatraNameHi} (Pada ${p.pada}) · ${p.dignityEn ?? p.dignity} · ${p.functionalNatureEn ?? p.functionalNature}`
                      : `भाव ${p.house} (चलित ${p.bhavaChalitHouse}) · ${p.nakshatraNameHi} (चरण ${p.pada}) · ${p.dignity} · ${p.functionalNature}`}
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
                  {selectedPlanet.nameHi} ({selectedPlanet.nameEn}) —{' '}
                  {isEn ? (selectedPlanet.rashiNameEn ?? selectedPlanet.rashiNameHi) : selectedPlanet.rashiNameHi}{' '}
                  {selectedPlanet.degreeFormatted}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn
                    ? `${selectedPlanet.functionalNatureEn ?? selectedPlanet.functionalNature} · ${selectedPlanet.dignityEn ?? selectedPlanet.dignity}`
                    : `प्रकृति: ${selectedPlanet.functionalNature} · ${selectedPlanet.dignity}`}
                </div>
                {onSelectPlanetModal && (
                  <button
                    type="button"
                    onClick={() => onSelectPlanetModal(selectedPlanet.id)}
                    className="min-h-[36px] px-3 py-1 rounded-lg obsidian-btn-gold text-xs font-semibold cursor-pointer"
                  >
                    {isEn ? 'Open 8-Tab Deep Analysis →' : '8-चरणीय गहन रिपोर्ट खोलें →'}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'House Lordship' : 'भाव स्वामित्व (Lordship)'}</div>
                <div className="mt-1 font-bold text-[var(--ak-text)]">
                  {selectedPlanet.lordshipHouses.length > 0
                    ? isEn
                      ? `House(s) ${selectedPlanet.lordshipHouses.join(', ')}`
                      : `भाव ${selectedPlanet.lordshipHouses.join(', ')}`
                    : isEn
                      ? 'Lunar Node (acts via dispositor)'
                      : 'छाया ग्रह (राशि/भाव अनुसार फल)'}
                </div>
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Aspects Cast & Received' : 'दृष्टि (Aspects)'}</div>
                <div className="mt-1 font-bold text-[var(--ak-text)]">
                  {isEn ? 'To H:' : 'दृष्टि भाव:'} {selectedPlanet.aspectsToHouses.join(', ')}
                </div>
                {selectedPlanet.aspectsFromPlanets && selectedPlanet.aspectsFromPlanets.length > 0 && (
                  <div className="mt-0.5 text-[11px] text-[var(--ak-gold)]">
                    {isEn ? 'Aspected by:' : 'प्राप्त दृष्टि:'}{' '}
                    {selectedPlanet.aspectsFromPlanets.join(', ')}
                  </div>
                )}
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5">
                <div className="text-[var(--ak-muted)]">{isEn ? 'Conjunctions & Avasthas' : 'युति व अवस्थाएँ'}</div>
                <div className="mt-1 font-bold text-[var(--ak-text)]">
                  {selectedPlanet.conjunctions.length > 0
                    ? selectedPlanet.conjunctions.join(', ')
                    : isEn
                      ? 'Unaccompanied'
                      : 'कोई युति नहीं'}
                </div>
                {selectedPlanet.avasthas && (
                  <div className="mt-0.5 text-[11px] text-[var(--ak-muted)]">
                    {isEn
                      ? `${selectedPlanet.avasthas.baladiEn} · ${selectedPlanet.avasthas.deeptadiEn}`
                      : `${selectedPlanet.avasthas.baladiHi} · ${selectedPlanet.avasthas.deeptadiHi}`}
                  </div>
                )}
              </div>
              <div className="obsidian-surface-sub rounded-xl p-3.5 tabular-nums">
                <div className="text-[var(--ak-muted)]">
                  {isEn ? 'Shadbala & Ashtakvarga' : 'षड्बल व अष्टकवर्ग बिंदु'}
                </div>
                <div className="mt-1 font-bold text-[var(--ak-gold-champagne)]">
                  {planetShadbala
                    ? isEn
                      ? `${planetShadbala.totalRupas} Rupas (${planetShadbala.strengthRatio}x)`
                      : `${planetShadbala.totalRupas} रूपा (${planetShadbala.statusHi})`
                    : isEn
                      ? 'Lunar Node'
                      : 'छाया ग्रह'}
                  {planetBav
                    ? ` · ${planetBav.bindusByRashi[selectedPlanet.rashiIndex]} ${isEn ? 'pts' : 'बिंदु'}`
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
            const lifeAreas = isEn ? house.lifeAreasEn : house.lifeAreasHi;
            const beneficList = isEn ? house.beneficInfluencesEn : house.beneficInfluencesHi;
            const maleficList = isEn ? house.maleficInfluencesEn : house.maleficInfluencesHi;
            return (
              <article
                key={house.houseNumber}
                className={`obsidian-card rounded-2xl p-5 transition-colors space-y-3 ${
                  isHighlighted ? 'border-[var(--ak-gold)]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[var(--ak-gold-champagne)]">
                      {isEn ? house.bhavaNameEn : house.bhavaNameHi}
                    </h3>
                    <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                      {isEn
                        ? `Sign: ${house.signNameEn} · Lord: ${house.lordNameEn ?? house.lordNameHi} (in H${house.lordPlacedHouse})`
                        : `राशि: ${house.signNameHi} · भावेश: ${house.lordNameHi} (${house.lordPlacedHouse}वाँ भाव)`}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[var(--ak-gold)] shrink-0">
                    {isEn ? (house.strengthLabelEn ?? house.strengthLabel) : house.strengthLabel}
                  </span>
                </div>

                {lifeAreas && lifeAreas.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {lifeAreas.map((area) => (
                      <span
                        key={area}
                        className="px-2 py-0.5 rounded bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-[11px] text-[var(--ak-muted)]"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-sm leading-relaxed text-[var(--ak-text)]">
                  {isEn ? house.summaryEn : house.summaryHi}
                </p>

                {house.occupants.length > 0 && (
                  <div className="pt-2.5 border-t border-[var(--ak-border)] text-xs text-[var(--ak-muted)] flex flex-wrap items-center gap-1.5">
                    <span>{isEn ? 'Occupants:' : 'स्थित ग्रह:'}</span>
                    {house.occupants.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => onSelectPlanetModal?.(o.id)}
                        className="font-semibold text-[var(--ak-gold-champagne)] hover:underline cursor-pointer"
                      >
                        {isEn ? o.nameEn : o.nameHi} ({o.degreeFormatted})
                      </button>
                    ))}
                  </div>
                )}

                {((beneficList && beneficList.length > 0) || (maleficList && maleficList.length > 0)) && (
                  <div className="text-[11px] text-[var(--ak-muted)] space-y-0.5">
                    {beneficList && beneficList.length > 0 && (
                      <div>
                        <strong className="text-emerald-400">{isEn ? 'Benefic:' : 'शुभ प्रभाव:'}</strong>{' '}
                        {beneficList.join(', ')}
                      </div>
                    )}
                    {maleficList && maleficList.length > 0 && (
                      <div>
                        <strong className="text-amber-400">{isEn ? 'Intensity / Challenging:' : 'चुनौती / तीव्र प्रभाव:'}</strong>{' '}
                        {maleficList.join(', ')}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* 3. Nakshatra Analysis */}
      {viewTab === 'nakshatras' && (
        <div className="space-y-5">
          {/* Birth Janma Nakshatra Spotlight */}
          <div className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--ak-border)]">
              <div>
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? 'Birth Janma Nakshatra (Moon Star)' : 'जन्म नक्षत्र एवं चरण परिचय'}
                </div>
                <h3 className="text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                  {isEn ? moonNak.nameEn : moonNak.nameHi} — {isEn ? 'Pada' : 'चरण'} {kundli.moonSignInfo.pada}
                </h3>
              </div>
              <span className="text-xs font-mono-tabular px-3 py-1 rounded-lg obsidian-surface-sub text-[var(--ak-gold)]">
                {isEn
                  ? `Lord: ${moonNak.lordEn} · Deity: ${moonNak.deityEn}`
                  : `स्वामी: ${moonNak.lordHi} · देवता: ${moonNak.deityHi}`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                {
                  hi: 'नामाक्षर (Syllable)',
                  en: 'Birth Syllable',
                  val: kundli.avakahada.nameLetter,
                },
                {
                  hi: 'गण / नाड़ी',
                  en: 'Gana / Nadi',
                  val: `${kundli.avakahada.gan} · ${kundli.avakahada.nadi}`,
                },
                {
                  hi: 'योनि / वर्ण',
                  en: 'Yoni / Varna',
                  val: `${kundli.avakahada.yoni} · ${kundli.avakahada.varna}`,
                },
                {
                  hi: 'तत्व / पाया',
                  en: 'Element / Paya',
                  val: `${kundli.avakahada.tatva} · ${kundli.avakahada.paya}`,
                },
              ].map((stat) => (
                <div key={stat.en} className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">{isEn ? stat.en : stat.hi}</div>
                  <div className="mt-1 font-bold text-[var(--ak-text)]">{stat.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Complete 9 Planets + Lagna Nakshatra Matrix */}
          <div className="obsidian-card rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--ak-border)] flex items-center justify-between text-sm font-bold text-[var(--ak-text)]">
              <span>{isEn ? 'Nakshatra Mapping of All 9 Grahas & Ascendant' : 'लग्न व नवग्रह नक्षत्र तालिका'}</span>
              {onSelectPlanetModal && (
                <span className="text-[11px] font-normal text-[var(--ak-gold)]">
                  {isEn ? 'Click planet to open deep view' : 'विवरण हेतु ग्रह पर क्लिक करें'}
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[var(--ak-bg-secondary)] border-b border-[var(--ak-border)] text-[var(--ak-muted)]">
                    <th className="py-3 px-4">{isEn ? 'Body' : 'ग्रह / लग्न'}</th>
                    <th className="py-3 px-4">{isEn ? 'House' : 'भाव'}</th>
                    <th className="py-3 px-4">{isEn ? 'Nakshatra' : 'नक्षत्र'}</th>
                    <th className="py-3 px-4 text-center">{isEn ? 'Pada' : 'चरण'}</th>
                    <th className="py-3 px-4">{isEn ? 'Nakshatra Lord' : 'नक्षत्र स्वामी'}</th>
                    <th className="py-3 px-4">{isEn ? 'Presiding Deity' : 'अधिष्ठाता देवता'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ak-border)]">
                  <tr className="bg-[var(--ak-card-elevated)]/50">
                    <td className="py-2.5 px-4 font-bold text-[var(--ak-gold-champagne)]">
                      {isEn ? 'Ascendant (Lagna)' : 'लग्न (Asc)'}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular">1</td>
                    <td className="py-2.5 px-4">{isEn ? ascNak.nameEn : ascNak.nameHi}</td>
                    <td className="py-2.5 px-4 text-center font-mono-tabular">{kundli.ascendant.pada}</td>
                    <td className="py-2.5 px-4">{isEn ? ascNak.lordEn : ascNak.lordHi}</td>
                    <td className="py-2.5 px-4 text-[var(--ak-muted)]">{isEn ? ascNak.deityEn : ascNak.deityHi}</td>
                  </tr>
                  {kundli.planets.map((p) => {
                    const nMeta = NAKSHATRAS[p.nakshatraIndex] ?? NAKSHATRAS[0];
                    return (
                      <tr
                        key={p.id}
                        onClick={() => onSelectPlanetModal?.(p.id)}
                        className={`hover:bg-[var(--ak-bg-secondary)]/60 ${onSelectPlanetModal ? 'cursor-pointer' : ''}`}
                      >
                        <td className="py-2.5 px-4 font-semibold text-[var(--ak-gold-champagne)]">
                          {isEn ? p.nameEn : p.nameHi}
                        </td>
                        <td className="py-2.5 px-4 font-mono-tabular">{p.house}</td>
                        <td className="py-2.5 px-4">{isEn ? nMeta.nameEn : nMeta.nameHi}</td>
                        <td className="py-2.5 px-4 text-center font-mono-tabular">{p.pada}</td>
                        <td className="py-2.5 px-4">{isEn ? nMeta.lordEn : nMeta.lordHi}</td>
                        <td className="py-2.5 px-4 text-[var(--ak-muted)]">{isEn ? nMeta.deityEn : nMeta.deityHi}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. Avakahada Chakra */}
      {viewTab === 'avakahada' && (
        <div className="obsidian-card rounded-2xl p-6">
          <h3 className="text-lg font-display font-bold text-[var(--ak-gold-champagne)] mb-4">
            {isEn ? 'Avakahada Chakra & Birth Parameters' : 'अवकहड़ा चक्र एवं जन्म विवरण'}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-y-5 gap-x-6">
            {[
              {
                label: isEn ? 'Ascendant (Lagna)' : 'लग्न (Ascendant)',
                value: `${isEn ? RASHIS[kundli.ascendant.rashiIndex].nameEn : kundli.avakahada.lagna} (${kundli.avakahada.lagnaLord})`,
              },
              {
                label: isEn ? 'Moon Sign (Rashi)' : 'चंद्र राशि (Moon Sign)',
                value: `${isEn ? RASHIS[kundli.moonSignInfo.rashiIndex].nameEn : kundli.avakahada.rashi} (${kundli.avakahada.rashiLord})`,
              },
              {
                label: isEn ? 'Janma Nakshatra & Pada' : 'जन्म नक्षत्र व चरण',
                value: `${isEn ? moonNak.nameEn : kundli.avakahada.nakshatra} · ${isEn ? 'Pada' : 'चरण'} ${kundli.avakahada.nakshatraPada}`,
              },
              {
                label: isEn ? 'Nakshatra Lord' : 'नक्षत्र स्वामी',
                value: isEn ? moonNak.lordEn : kundli.avakahada.nakshatraLord,
              },
              { label: isEn ? 'Name Syllable' : 'नामाक्षर (प्रथम अक्षर)', value: kundli.avakahada.nameLetter },
              { label: isEn ? 'Gana' : 'गण (Gana)', value: kundli.avakahada.gan },
              { label: isEn ? 'Nadi' : 'नाड़ी (Nadi)', value: kundli.avakahada.nadi },
              { label: isEn ? 'Yoni' : 'योनि (Yoni)', value: kundli.avakahada.yoni },
              { label: isEn ? 'Varna' : 'वर्ण (Varna)', value: kundli.avakahada.varna },
              { label: isEn ? 'Vashya' : 'वश्य (Vashya)', value: kundli.avakahada.vashya },
              { label: isEn ? 'Element (Tatva)' : 'तत्व (Element)', value: kundli.avakahada.tatva },
              { label: isEn ? 'Paya' : 'पाया (Paya)', value: kundli.avakahada.paya },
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
