import React, { useState } from 'react';
import { KundliChartSVG, type ChartStyle } from './KundliChartSVG';
import { SudarshanChakraSVG } from './SudarshanChakraSVG';
import { RASHIS } from '../lib/vedicEngine';
import type { KundliResult } from '../types/kundli';

interface SpecialChartsSectionProps {
  kundli: KundliResult;
  defaultChartStyle?: ChartStyle;
  defaultPaperTheme?: 'parchment' | 'cosmic';
  language?: 'hi-IN' | 'en-IN';
}

export const SpecialChartsSection: React.FC<SpecialChartsSectionProps> = ({
  kundli,
  defaultChartStyle = 'north',
  defaultPaperTheme = 'parchment',
  language = 'hi-IN',
}) => {
  const isEn = language.startsWith('en');
  const special = kundli.specialCharts;
  const [subTab, setSubTab] = useState<'sudarshan' | 'lagnas' | 'shadbala' | 'jaimini'>('sudarshan');
  const [chartStyle, setChartStyle] = useState<ChartStyle>(defaultChartStyle);
  const [paperTheme, setPaperTheme] = useState<'parchment' | 'cosmic'>(defaultPaperTheme);

  if (!special) {
    return (
      <div className="obsidian-card rounded-2xl p-6 text-sm text-[var(--ak-muted)]">
        {isEn ? 'Special charts data unavailable.' : 'विशेष चक्र व षड्बल डेटा उपलब्ध नहीं है।'}
      </div>
    );
  }

  const svgTheme = paperTheme === 'parchment' ? 'print' : 'cosmic';

  return (
    <section className="space-y-6">
      <div className="pb-4 border-b border-[var(--ak-border)] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-[var(--ak-text)]">
            {isEn
              ? 'Sudarshan Chakra, Bhava Chalit, Shadbala & Jaimini'
              : 'सुदर्शन चक्र, चंद्र-सूर्य-भाव चलित, षड्बल एवं जैमिनी कारक'}
          </h2>
          <p className="text-sm text-[var(--ak-muted)] mt-1">
            {isEn
              ? 'Triple-ring Lagna/Chandra/Surya alignment, six-fold Shadbala Virupas, Bhava Bala & Jaimini Arudha/Karakamsha.'
              : 'लग्न, चंद्र व सूर्य का संयुक्त सुदर्शन चक्र, 6-आयामी ग्रह बल (षड्बल), भाव बल और जैमिनी आत्मकारक/उपपद लग्न।'}
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub overflow-x-auto max-w-full">
          {(
            [
              { id: 'sudarshan', hi: 'सुदर्शन चक्र', en: 'Sudarshan' },
              { id: 'lagnas', hi: 'चंद्र · सूर्य · भाव चलित', en: 'Chandra/Surya/Chalit' },
              { id: 'shadbala', hi: 'षड्बल एवं भाव बल', en: 'Shadbala & Bhava Bala' },
              { id: 'jaimini', hi: 'जैमिनी व दृष्टि', en: 'Jaimini & Drishti' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === t.id
                  ? 'obsidian-btn-gold'
                  : 'text-[var(--ak-muted)] hover:text-[var(--ak-text)]'
              }`}
            >
              {isEn ? t.en : t.hi}
            </button>
          ))}
        </div>
      </div>

      {/* Style & Paper controls for Chakra / Chart tabs */}
      {(subTab === 'sudarshan' || subTab === 'lagnas') && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {subTab === 'lagnas' && (
            <div className="inline-flex items-center p-1 rounded-xl obsidian-surface-sub">
              {(['north', 'south', 'east'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setChartStyle(st)}
                  className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer ${
                    chartStyle === st ? 'obsidian-btn-gold' : 'text-[var(--ak-muted)]'
                  }`}
                >
                  {st === 'north' ? 'उत्तर' : st === 'south' ? 'दक्षिण' : 'पूर्वी'}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setPaperTheme((p) => (p === 'parchment' ? 'cosmic' : 'parchment'))}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold cursor-pointer"
          >
            {paperTheme === 'parchment'
              ? isEn
                ? 'Switch to Cosmic Gold'
                : 'कॉस्मिक गोल्ड शैली देखें'
              : isEn
                ? 'Switch to Parchment'
                : 'भोजपत्र क्रीम शैली देखें'}
          </button>
        </div>
      )}

      {/* 1. Sudarshan Chakra */}
      {subTab === 'sudarshan' && (
        <div className="obsidian-card rounded-2xl p-5 sm:p-8">
          <div className="max-w-2xl mx-auto">
            <SudarshanChakraSVG
              lagnaRashiIndex={kundli.ascendant.rashiIndex}
              moonRashiIndex={special.chandraLagnaRashiIndex}
              sunRashiIndex={special.suryaLagnaRashiIndex}
              planets={kundli.planets}
              theme={svgTheme}
            />
          </div>
        </div>
      )}

      {/* 2. Chandra Kundli, Surya Kundli & Bhava Chalit */}
      {subTab === 'lagnas' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[
            {
              title: isEn ? 'Chandra Kundli (Moon Chart)' : 'चंद्र कुंडली (मन व भावना)',
              sub: `${RASHIS[special.chandraLagnaRashiIndex].nameHi} लग्न`,
              lagna: special.chandraLagnaRashiIndex,
              div: 'D1' as const,
            },
            {
              title: isEn ? 'Surya Kundli (Sun Chart)' : 'सूर्य कुंडली (आत्मा व यश)',
              sub: `${RASHIS[special.suryaLagnaRashiIndex].nameHi} लग्न`,
              lagna: special.suryaLagnaRashiIndex,
              div: 'D1' as const,
            },
            {
              title: isEn ? 'Bhava Chalit Chart' : 'भाव चलित कुंडली (सटीक भाव संधि)',
              sub: `लग्न: ${kundli.ascendant.rashiNameHi}`,
              lagna: kundli.ascendant.rashiIndex,
              div: 'CHALIT' as const,
            },
          ].map((item) => (
            <div key={item.title} className="obsidian-card rounded-2xl p-4 sm:p-5 space-y-3">
              <div>
                <h3 className="text-base font-bold text-[var(--ak-gold-champagne)]">{item.title}</h3>
                <div className="text-xs text-[var(--ak-muted)]">{item.sub}</div>
              </div>
              <div
                className={`rounded-xl p-2.5 ${
                  paperTheme === 'parchment' ? 'parchment-surface' : 'obsidian-surface-sub'
                }`}
              >
                <KundliChartSVG
                  styleType={chartStyle}
                  division={item.div}
                  lagnaRashiIndex={item.lagna}
                  planets={kundli.planets}
                  compact
                  theme={svgTheme}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Shadbala & Bhava Bala */}
      {subTab === 'shadbala' && (
        <div className="space-y-6">
          <div className="obsidian-card rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--ak-border)]">
              <h3 className="text-lg font-bold text-[var(--ak-gold-champagne)]">
                {isEn
                  ? 'Shadbala — Six-Fold Planetary Strength (Virupas & Rupas)'
                  : 'षड्बल तालिका (Sthana, Dig, Kala, Chesta, Naisargika, Drik Bala)'}
              </h3>
              <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                {isEn
                  ? 'Planets exceeding 100% strength ratio fulfill natal yogas strongly.'
                  : '1.00 या अधिक अनुपात वाले ग्रह अपनी दशा में प्रबल और स्थायी फल देने में सक्षम होते हैं।'}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm tabular-nums min-w-[780px]">
                <thead>
                  <tr className="bg-[var(--ak-bg-secondary)] border-b border-[var(--ak-border)] text-[var(--ak-muted)]">
                    <th className="py-3 px-4">{isEn ? 'Planet' : 'ग्रह'}</th>
                    <th className="py-3 px-3 text-right">स्थान</th>
                    <th className="py-3 px-3 text-right">दिग्</th>
                    <th className="py-3 px-3 text-right">काल</th>
                    <th className="py-3 px-3 text-right">चेष्टा</th>
                    <th className="py-3 px-3 text-right">नैसर्गिक</th>
                    <th className="py-3 px-3 text-right">दृक्</th>
                    <th className="py-3 px-3 text-right">कुल रूपा</th>
                    <th className="py-3 px-3 text-right">इष्ट / कष्ट</th>
                    <th className="py-3 px-4">{isEn ? 'Status' : 'स्थिति'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ak-border)]">
                  {special.shadbala.map((row) => (
                    <tr key={row.planetId} className="hover:bg-[var(--ak-bg-secondary)]/60">
                      <td className="py-3 px-4 font-bold text-[var(--ak-text)]">
                        {isEn ? row.planetNameEn : row.planetNameHi}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular">{row.sthanaBala}</td>
                      <td className="py-3 px-3 text-right font-mono-tabular">{row.digBala}</td>
                      <td className="py-3 px-3 text-right font-mono-tabular">{row.kalaBala}</td>
                      <td className="py-3 px-3 text-right font-mono-tabular">{row.chestaBala}</td>
                      <td className="py-3 px-3 text-right font-mono-tabular">{row.naisargikaBala}</td>
                      <td className="py-3 px-3 text-right font-mono-tabular">{row.drikBala}</td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-bold text-[var(--ak-gold-champagne)]">
                        {row.totalRupas} / {row.requiredRupas}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-[var(--ak-muted)]">
                        {row.ishtaPhala} / {row.kashtaPhala}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[var(--ak-gold)]">
                        {row.statusHi}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="obsidian-card rounded-2xl p-5 sm:p-6">
            <h3 className="text-lg font-bold text-[var(--ak-gold-champagne)] mb-4">
              {isEn ? '12 Bhava Bala (House Strength Ranking)' : '12 भाव बल एवं वरीयता क्रम'}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {special.bhavaBala.map((b) => (
                <div key={b.houseNumber} className="obsidian-surface-sub rounded-xl p-3.5">
                  <div className="flex items-center justify-between text-xs text-[var(--ak-muted)]">
                    <span>
                      भाव {b.houseNumber} · {b.signNameHi}
                    </span>
                    <span className="font-mono-tabular font-bold text-[var(--ak-gold)]">
                      #{b.rank}
                    </span>
                  </div>
                  <div className="mt-1 text-base font-bold font-mono-tabular text-[var(--ak-text)]">
                    {b.totalRupas} रूपा
                  </div>
                  <div className="text-[11px] text-[var(--ak-muted)] truncate mt-0.5">
                    {b.bhavaNameHi}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Jaimini Karakas, Special Lagnas & Graha Drishti */}
      {subTab === 'jaimini' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            {[
              {
                labelHi: 'आरूढ़ लग्न (AL)',
                labelEn: 'Arudha Lagna (Image)',
                val: RASHIS[special.arudhaLagnaRashiIndex].nameHi,
              },
              {
                labelHi: 'उपपद लग्न (UL)',
                labelEn: 'Upapada Lagna (Marriage)',
                val: RASHIS[special.upapadaLagnaRashiIndex].nameHi,
              },
              {
                labelHi: 'कारकांश (KL)',
                labelEn: 'Karakamsha (AK in D9)',
                val: RASHIS[special.karakamshaRashiIndex].nameHi,
              },
              {
                labelHi: 'स्वांश लग्न',
                labelEn: 'Swamsha Lagna',
                val: RASHIS[special.swamshaRashiIndex].nameHi,
              },
            ].map((k) => (
              <div key={k.labelHi} className="obsidian-card rounded-xl p-4">
                <div className="text-xs text-[var(--ak-muted)]">{isEn ? k.labelEn : k.labelHi}</div>
                <div className="mt-1 text-lg font-bold text-[var(--ak-gold-champagne)]">{k.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 7 Chara Karakas */}
            <div className="obsidian-card rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--ak-border)] font-bold text-base text-[var(--ak-gold-champagne)]">
                {isEn ? 'Jaimini 7 Chara Karakas' : 'जैमिनी सप्त चर कारक (AK से DK)'}
              </div>
              <div className="divide-y divide-[var(--ak-border)] text-xs sm:text-sm">
                {special.jaiminiKarakas.map((jk) => (
                  <div key={jk.karakaCode} className="px-5 py-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-tabular font-bold text-[var(--ak-gold)] mr-2">
                        {jk.karakaCode}
                      </span>
                      <span className="font-semibold text-[var(--ak-text)]">
                        {isEn ? jk.karakaNameEn : jk.karakaNameHi}
                      </span>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="font-bold text-[var(--ak-gold-champagne)]">
                        {jk.planetNameHi}
                      </span>
                      <span className="text-[var(--ak-muted)] ml-2">
                        {jk.signNameHi} ({jk.degreeFormatted})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Graha Drishti Matrix */}
            <div className="obsidian-card rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--ak-border)] font-bold text-base text-[var(--ak-gold-champagne)]">
                {isEn ? 'Planetary Aspects (Graha Drishti)' : 'ग्रह दृष्टि संबंध तालिका'}
              </div>
              <div className="divide-y divide-[var(--ak-border)] text-xs sm:text-sm">
                {special.grahaDrishtiMatrix.map((row) => (
                  <div key={row.fromId} className="px-5 py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--ak-text)]">{row.fromNameHi}</span>
                      <span className="font-mono-tabular text-xs text-[var(--ak-gold)]">
                        दृष्टि भाव: {row.aspectedHouses.join(', ')}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--ak-muted)]">
                      प्रभावित ग्रह: {row.aspectedPlanets.length > 0 ? row.aspectedPlanets.join(', ') : 'कोई अन्य ग्रह नहीं'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
