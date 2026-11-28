import React from 'react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { RASHIS } from '../lib/vedicEngine';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';
import type { DashboardSection, TopView } from './Header';
import type { KundliResult } from '../types/kundli';

interface HomeHubProps {
  activeKundli: KundliResult | null;
  language?: 'hi-IN' | 'en-IN';
  onNavigateView: (view: TopView) => void;
  onOpenKundliSection: (section: DashboardSection, chapterNum?: number) => void;
  onOpenPanchang: () => void;
  onOpenMuhurat: () => void;
  onOpenGemstones: () => void;
  onOpenRemedies: () => void;
  onOpenProfile: () => void;
  onOpenPramanaAi?: () => void;
}

interface DashboardFeatureCard {
  id: string;
  emoji: string;
  label: string;
  action: () => void;
  visible?: boolean;
}

export const HomeHub: React.FC<HomeHubProps> = ({
  activeKundli,
  language = 'hi-IN',
  onNavigateView,
  onOpenKundliSection,
  onOpenPanchang,
  onOpenMuhurat,
  onOpenGemstones,
  onOpenRemedies,
  onOpenProfile,
  onOpenPramanaAi,
}) => {
  const { siteConfig } = useSiteConfig();
  const isEn = language.startsWith('en');
  const toggles = siteConfig.featureToggles;

  const cards: DashboardFeatureCard[] = [
    {
      id: 'kundli_milan',
      emoji: '❤️',
      label: 'Kundli Milan',
      action: () => onNavigateView('matching'),
      visible: toggles.kundliMatching,
    },
    {
      id: 'kundli',
      emoji: '🔮',
      label: 'Kundli',
      action: () => onOpenKundliSection('overview'),
    },
    {
      id: 'graha_analysis',
      emoji: '🪐',
      label: 'Graha Analysis',
      action: () => onOpenKundliSection('planets'),
    },
    {
      id: 'shodashvarg',
      emoji: '📊',
      label: 'Shodashvarg',
      action: () => onOpenKundliSection('divisional'),
    },
    {
      id: 'dasha',
      emoji: '⏳',
      label: 'Dasha',
      action: () => onOpenKundliSection('dasha'),
    },
    {
      id: 'yog_dosha',
      emoji: '🧿',
      label: 'Yog & Dosha',
      action: () => onOpenKundliSection('yogas'),
    },
    {
      id: 'panchang',
      emoji: '📅',
      label: 'Panchang',
      action: onOpenPanchang,
    },
    {
      id: 'muhurat',
      emoji: '🙏',
      label: 'Muhurat',
      action: onOpenMuhurat,
    },
    {
      id: 'gemstone',
      emoji: '💎',
      label: 'Gemstone',
      action: onOpenGemstones,
    },
    {
      id: 'remedies',
      emoji: '🕉️',
      label: 'Remedies',
      action: onOpenRemedies,
    },
    {
      id: 'reports',
      emoji: '📄',
      label: 'Reports',
      action: () => onNavigateView('pdf_library'),
    },
    {
      id: 'my_profile',
      emoji: '👤',
      label: 'My Profile',
      action: onOpenProfile,
    },
  ].filter((card) => card.visible !== false);

  return (
    <div
      className="min-h-[calc(100vh-3.5rem)] w-full pb-24 lg:pb-12"
      style={{
        background:
          'linear-gradient(180deg, #FAF3E3 0%, #F4E8CF 55%, #EFE0C1 100%)',
      }}
    >
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-7 space-y-5 sm:space-y-6">
        {/* Top Dashboard Brand Header — Deep Purple, Cream & Gold + Rotating Zodiac Emblem */}
        <section
          className="relative overflow-hidden rounded-3xl px-5 py-5 sm:px-7 sm:py-6 border border-[#D4AF37]/55 shadow-[0_14px_34px_rgba(38,16,66,0.22)]"
          style={{
            background:
              'linear-gradient(135deg, #240E42 0%, #381762 55%, #271045 100%)',
          }}
        >
          <div
            aria-hidden="true"
            className="absolute -right-12 -top-12 w-48 h-48 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(212,175,55,0.22) 0%, transparent 70%)',
            }}
          />

          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6">
            <div className="text-center sm:text-left min-w-0 space-y-2">
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F7E3B5] tracking-tight truncate">
                🔱 Apni Kundli
              </h1>
              <p className="text-xs sm:text-sm font-medium text-[#F5EBDC]/90">
                Welcome to Your Astrology Dashboard
              </p>

              <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                {activeKundli && (
                  <button
                    type="button"
                    onClick={() => onOpenKundliSection('overview')}
                    className="inline-flex items-center gap-2 min-h-[38px] px-4 py-1.5 rounded-xl bg-[#FAF3E3] text-[#2A114B] border border-[#D4AF37] text-xs font-bold shadow-sm hover:bg-[#FFF9EC] transition cursor-pointer"
                  >
                    <span>🔮</span>
                    <span className="max-w-[160px] truncate">{activeKundli.birthDetails.name}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => (onOpenPramanaAi ? onOpenPramanaAi() : onNavigateView('pramana_ai'))}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#E8D19A] to-[#C6A15B] text-[#240E42] text-xs font-bold shadow-[0_4px_16px_rgba(212,175,55,0.3)] hover:brightness-105 transition cursor-pointer"
                >
                  <span>🔬</span>
                  <span>
                    {isEn ? 'Pramāṇa AI · Truth Audit' : 'प्रमाण AI · सत्यता जाँच'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateView('astro_vaani')}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-xl bg-[#FAF3E3] text-[#240E42] border border-[#D4AF37] text-xs font-bold shadow-[0_4px_16px_rgba(212,175,55,0.25)] hover:bg-white transition cursor-pointer"
                >
                  <span>🔱</span>
                  <span>
                    {isEn ? 'AI Jyotish Guru' : 'ज्योतिष गुरु AI'}
                  </span>
                </button>
              </div>
            </div>

            {/* Golden Animated 12-Sign Zodiac Wheel + Sacred Om & Original Circular Logo */}
            <div className="relative w-40 h-40 sm:w-48 sm:h-48 flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 360 360"
                aria-hidden="true"
                className="w-full h-full animate-slow-orbit"
              >
                <defs>
                  <radialGradient id="heroOrbGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="rgba(212,175,55,0.26)" />
                    <stop offset="100%" stopColor="rgba(212,175,55,0)" />
                  </radialGradient>
                </defs>
                <circle cx="180" cy="180" r="170" fill="url(#heroOrbGlow)" />
                <circle
                  cx="180"
                  cy="180"
                  r="168"
                  fill="none"
                  stroke="rgba(212,175,55,0.55)"
                  strokeWidth="1.5"
                />
                <circle
                  cx="180"
                  cy="180"
                  r="130"
                  fill="none"
                  stroke="rgba(232,209,154,0.36)"
                  strokeWidth="1.2"
                />
                <circle
                  cx="180"
                  cy="180"
                  r="96"
                  fill="none"
                  stroke="rgba(212,175,55,0.28)"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
                {RASHIS.map((rashi, idx) => {
                  const a = (idx * 30 - 90) * (Math.PI / 180);
                  const x1 = 180 + 130 * Math.cos(a);
                  const y1 = 180 + 130 * Math.sin(a);
                  const x2 = 180 + 168 * Math.cos(a);
                  const y2 = 180 + 168 * Math.sin(a);
                  const ma = (idx * 30 + 15 - 90) * (Math.PI / 180);
                  const tx = 180 + 149 * Math.cos(ma);
                  const ty = 180 + 149 * Math.sin(ma);
                  return (
                    <g key={rashi.index}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="rgba(212,175,55,0.5)"
                        strokeWidth="1.1"
                      />
                      <text
                        x={tx}
                        y={ty}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#F7E3B5"
                        fontSize="11.5"
                        fontWeight="600"
                      >
                        {rashi.nameHi.slice(0, 3)}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Center Divine Mandala Emblem & Om */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-sm sm:text-base text-[#F7E3B5] font-display leading-none mb-0.5">
                  ॐ
                </div>
                <img
                  src={siteConfig.logoUrl || '/logo.jpg'}
                  alt={siteConfig.siteTitle || 'Apni Kundli'}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-[#E8D19A] shadow-[0_0_24px_rgba(212,175,55,0.4)]"
                />
                <div className="mt-1 text-[9px] sm:text-[10px] font-semibold tracking-wide text-[#E8D19A]">
                  नक्षत्र · लग्न · दशा
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Clean 2-Column Mobile Grid (3 col tablet / 4 col desktop) of 12 Feature Cards */}
        <section aria-label="Main Astrology Features">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {cards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={card.action}
                className="group relative rounded-2xl sm:rounded-3xl p-4 sm:p-5 min-h-[136px] sm:min-h-[152px] flex flex-col items-center justify-center gap-3 text-center border border-[#C6A15B]/45 bg-gradient-to-b from-[#FFFDF8] to-[#F8EED8] shadow-[0_6px_20px_rgba(42,17,75,0.09),inset_0_1px_0_rgba(255,255,255,0.9)] hover:border-[#3B1866]/55 hover:shadow-[0_12px_28px_rgba(42,17,75,0.16)] hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B1866]"
              >
                <div
                  aria-hidden="true"
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center border border-[#C6A15B]/40 shadow-[inset_0_1px_2px_rgba(255,255,255,0.85),0_4px_12px_rgba(198,161,91,0.18)] group-hover:scale-105 transition-transform duration-150"
                  style={{
                    background:
                      'linear-gradient(145deg, #F5ECFA 0%, #F8E8C6 100%)',
                  }}
                >
                  <span className="text-3xl sm:text-4xl leading-none select-none">
                    {card.emoji}
                  </span>
                </div>

                <span className="text-sm sm:text-[15px] font-bold text-[#2A114B] tracking-tight leading-snug">
                  {card.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Direct WhatsApp Consultation Branding */}
        <AstrologerConsultStrip
          variant="home-cream"
          language={language}
          activeKundli={activeKundli}
        />
      </div>
    </div>
  );
};
