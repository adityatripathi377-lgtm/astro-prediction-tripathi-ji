import React, { useEffect, useState } from 'react';
import { RASHIS } from '../lib/vedicEngine';

interface CinematicIntroProps {
  onComplete: () => void;
  language?: 'hi-IN' | 'en-IN';
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({
  onComplete,
  language = 'hi-IN',
}) => {
  const [fadingOut, setFadingOut] = useState(false);
  const [stage, setStage] = useState<number>(1);
  const isEn = language.startsWith('en');

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const quick = setTimeout(() => onComplete(), 150);
      return () => clearTimeout(quick);
    }

    const t1 = setTimeout(() => setStage(2), 650);
    const t2 = setTimeout(() => setStage(3), 1450);
    const t3 = setTimeout(() => setFadingOut(true), 3350);
    const t4 = setTimeout(() => onComplete(), 3950);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onComplete]);

  const handleSkip = () => {
    setFadingOut(true);
    setTimeout(() => onComplete(), 240);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Apni Kundli Opening Sequence"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080808] text-[#F8F5EC] overflow-hidden transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Cosmic Backdrop Glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(198,161,91,0.18) 0%, rgba(88,28,60,0.16) 38%, rgba(8,8,8,1) 76%)',
        }}
      />

      {/* Skip Intro Button (Accessibility & Instant Navigation) */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-5 right-5 z-20 min-h-[40px] px-4 py-2 rounded-lg bg-[#171717]/90 border border-[#80602F] hover:border-[#E8D19A] text-xs font-semibold text-[#E8D19A] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8D19A]"
      >
        {isEn ? 'Skip Intro' : 'सीधे प्रवेश करें (Skip)'}
      </button>

      {/* Sacred Mandala + Rotating 12-Sign Zodiac Wheel + Brand Logo */}
      <div className="relative flex flex-col items-center justify-center px-6 text-center max-w-xl">
        <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
          {/* Outer Rotating 12-Sign Zodiac Wheel */}
          <svg
            viewBox="0 0 360 360"
            aria-hidden="true"
            className={`absolute inset-0 w-full h-full animate-slow-orbit transition-opacity duration-700 ${
              stage >= 1 ? 'opacity-90' : 'opacity-0'
            }`}
          >
            <circle
              cx="180"
              cy="180"
              r="168"
              fill="none"
              stroke="rgba(198,161,91,0.45)"
              strokeWidth="1.25"
            />
            <circle
              cx="180"
              cy="180"
              r="134"
              fill="none"
              stroke="rgba(232,209,154,0.28)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            {RASHIS.map((rashi, idx) => {
              const angle = (idx * 30 - 90) * (Math.PI / 180);
              const x1 = 180 + 134 * Math.cos(angle);
              const y1 = 180 + 134 * Math.sin(angle);
              const x2 = 180 + 168 * Math.cos(angle);
              const y2 = 180 + 168 * Math.sin(angle);
              const midAngle = (idx * 30 + 15 - 90) * (Math.PI / 180);
              const tx = 180 + 151 * Math.cos(midAngle);
              const ty = 180 + 151 * Math.sin(midAngle);
              return (
                <g key={rashi.index}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="rgba(198,161,91,0.42)"
                    strokeWidth="1"
                  />
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#E8D19A"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {rashi.nameHi.slice(0, 2)}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Inner Counter-Rotating Sacred Geometry Mandala */}
          <svg
            viewBox="0 0 240 240"
            aria-hidden="true"
            className={`absolute w-44 h-44 sm:w-56 sm:h-56 animate-reverse-orbit transition-opacity duration-700 ${
              stage >= 2 ? 'opacity-85' : 'opacity-0'
            }`}
          >
            <polygon
              points="120,16 208,168 32,168"
              fill="none"
              stroke="rgba(198,161,91,0.35)"
              strokeWidth="1"
            />
            <polygon
              points="120,224 208,72 32,72"
              fill="none"
              stroke="rgba(198,161,91,0.35)"
              strokeWidth="1"
            />
            <circle
              cx="120"
              cy="120"
              r="66"
              fill="none"
              stroke="rgba(232,209,154,0.35)"
              strokeWidth="1"
            />
          </svg>

          {/* Centerpiece: Original Logo + Glowing Om */}
          <div
            className={`relative z-10 flex flex-col items-center justify-center transition-all duration-700 ${
              stage >= 2 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
            }`}
          >
            <div className="text-xl sm:text-2xl text-[#E8D19A] font-display mb-1.5 tracking-widest">
              ॐ
            </div>
            <img
              src="/logo.jpg"
              alt="Apni Kundli Logo"
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-2 border-[#C6A15B] shadow-[0_0_32px_rgba(198,161,91,0.38)]"
            />
          </div>
        </div>

        {/* Title & Tagline */}
        <div
          className={`mt-4 space-y-2 transition-all duration-700 ${
            stage >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
          }`}
        >
          <div className="text-xs tracking-wider text-[#C6A15B] font-medium">
            Swiss Ephemeris · संपूर्ण वैदिक ज्योतिष
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-bold text-[#F8F5EC] tracking-tight">
            Apni Kundli
          </h1>
          <p className="text-sm sm:text-base text-[#E8D19A] font-medium text-balance">
            {isEn
              ? 'Your Birth Chart, Vedic Guidance for Your Life Journey'
              : 'आपकी जन्म कुंडली, आपके जीवन का ज्योतिषीय मार्गदर्शन'}
          </p>
        </div>
      </div>
    </div>
  );
};
