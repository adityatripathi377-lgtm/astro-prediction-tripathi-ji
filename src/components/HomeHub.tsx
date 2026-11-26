import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Briefcase,
  Coins,
  Compass,
  Download,
  FileText,
  Grid3X3,
  HeartHandshake,
  Layers,
  Mic,
  Orbit,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserCheck,
  Calendar,
} from 'lucide-react';
import { CURATED_CITIES } from '../data/indianCities';
import { calculatePanchang } from '../lib/panchangEngine';
import { fetchWithTimeout } from '../lib/httpClient';
import { RASHIS } from '../lib/vedicEngine';
import type { DashboardSection, TopView } from './Header';
import type {
  KundliResult,
  PanchangReport,
  SavedKundliProfile,
  SavedReportRecord,
} from '../types/kundli';

interface HomeHubProps {
  activeKundli: KundliResult | null;
  savedProfiles: SavedKundliProfile[];
  recentReports: SavedReportRecord[];
  language?: 'hi-IN' | 'en-IN';
  onNavigateView: (view: TopView) => void;
  onOpenKundliSection: (section: DashboardSection, chapterNum?: number) => void;
  onLoadProfile: (profile: SavedKundliProfile) => void;
  onDeleteProfile: (id: string) => void;
}

interface QuickFeatureCard {
  id: string;
  titleHi: string;
  titleEn: string;
  descHi: string;
  descEn: string;
  Icon: React.FC<{ className?: string }>;
  action: () => void;
}

export const HomeHub: React.FC<HomeHubProps> = ({
  activeKundli,
  savedProfiles,
  recentReports,
  language = 'hi-IN',
  onNavigateView,
  onOpenKundliSection,
  onLoadProfile,
  onDeleteProfile,
}) => {
  const isEn = language.startsWith('en');
  const [todayPanchang, setTodayPanchang] = useState<PanchangReport | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const city = activeKundli?.birthDetails.city || CURATED_CITIES[0];
    const todayIso = new Date().toISOString().slice(0, 10);
    let cancelled = false;
    fetchWithTimeout('/api/panchang', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: todayIso, city }),
      timeoutMs: 8_000,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled) {
          setTodayPanchang(data || calculatePanchang({ dateIso: todayIso, city }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTodayPanchang(calculatePanchang({ dateIso: todayIso, city }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeKundli]);

  const featureCards: QuickFeatureCard[] = [
    {
      id: 'gen',
      titleHi: '1. जन्म कुंडली बनाएँ',
      titleEn: '1. Generate Birth Kundli',
      descHi: 'Swiss Ephemeris से सटीक लग्न व ग्रह गणना',
      descEn: 'Precision Swiss Ephemeris birth chart',
      Icon: PlusCircle,
      action: () => onNavigateView('create'),
    },
    {
      id: 'horoscope',
      titleHi: '2. संपूर्ण जन्मपत्रिका',
      titleEn: '2. Complete Horoscope',
      descHi: '19 अध्यायों वाला संपूर्ण जीवन फलादेश',
      descEn: '19-chapter personalized life reading',
      Icon: BookOpen,
      action: () => onOpenKundliSection('lifebook', 1),
    },
    {
      id: 'lagna',
      titleHi: '3. लग्न कुंडली (D1)',
      titleEn: '3. Lagna Chart (D1)',
      descHi: 'उत्तर, दक्षिण व पूर्वी भारतीय चार्ट',
      descEn: 'North, South & East Indian chart styles',
      Icon: Compass,
      action: () => onOpenKundliSection('charts'),
    },
    {
      id: 'navamsha',
      titleHi: '4. नवांश कुंडली (D9)',
      titleEn: '4. Navamsa Chart (D9)',
      descHi: 'विवाह व ग्रहों के आंतरिक बल की कुंजी',
      descEn: 'Marriage harmony & inner planetary strength',
      Icon: Sparkles,
      action: () => onOpenKundliSection('charts'),
    },
    {
      id: 'divisional',
      titleHi: '5. सभी 16 शोडषवर्ग चार्ट',
      titleEn: '5. All Divisional Charts',
      descHi: 'D1 से D60 एवं अतिरिक्त D5–D81 चार्ट',
      descEn: 'D1 through D60 & extra D5–D81 vargas',
      Icon: Layers,
      action: () => onOpenKundliSection('divisional'),
    },
    {
      id: 'sudarshan',
      titleHi: '6. सुदर्शन चक्र व षड्बल',
      titleEn: '6. Sudarshan Chakra',
      descHi: 'लग्न, चंद्र, सूर्य त्रिवलय एवं जैमिनी कारक',
      descEn: 'Triple-ring Chakra, Shadbala & Jaimini',
      Icon: Sun,
      action: () => onOpenKundliSection('sudarshan'),
    },
    {
      id: 'planets',
      titleHi: '7. ग्रह स्थिति व 12 भाव',
      titleEn: '7. Planetary Positions',
      descHi: 'नवग्रह अंश, नक्षत्र, चरण व अवकहड़ा',
      descEn: 'Degrees, Nakshatras, Pada & 12 Bhavas',
      Icon: Orbit,
      action: () => onOpenKundliSection('planets'),
    },
    {
      id: 'ashtakvarga',
      titleHi: '8. अष्टकवर्ग (337 बिंदु)',
      titleEn: '8. Ashtakavarga',
      descHi: 'भिन्नाष्टकवर्ग, प्रस्तार व सर्वाष्टकवर्ग',
      descEn: 'Bhinnashtakvarga & Sarvashtakvarga grid',
      Icon: Grid3X3,
      action: () => onOpenKundliSection('ashtakvarga'),
    },
    {
      id: 'dasha',
      titleHi: '9. विम्शोत्तरी व अन्य दशाएँ',
      titleEn: '9. Vimshottari Dasha',
      descHi: 'महादशा, अंतर्दशा, प्रत्यंतर, योगिनी व चर',
      descEn: 'MD, AD, PD, Yogini & Chara timelines',
      Icon: Calendar,
      action: () => onOpenKundliSection('dasha'),
    },
    {
      id: 'yogas',
      titleHi: '10. राजयोग व दोष परीक्षण',
      titleEn: '10. Yogas & Doshas',
      descHi: 'मांगलिक, कालसर्प, पंच महापुरुष व भंग नियम',
      descEn: 'Mangal, Kaal Sarp, Rajyogas & cancellations',
      Icon: Award,
      action: () => onOpenKundliSection('yogas'),
    },
    {
      id: 'matching',
      titleHi: '11. कुंडली मिलान (36 गुण)',
      titleEn: '11. Kundli Matching',
      descHi: 'अष्टकूट, नाड़ी/भकूट परिहार व D9 तुलना',
      descEn: 'Ashtakoota, Dosha checks & compatibility PDF',
      Icon: HeartHandshake,
      action: () => onNavigateView('matching'),
    },
    {
      id: 'marriage',
      titleHi: '12. विवाह भविष्यफल',
      titleEn: '12. Marriage Prediction',
      descHi: 'सप्तमेश, नवांश व दारकारक आधारित फल',
      descEn: '7th House, D9 Navamsha & Darakaraka timing',
      Icon: HeartHandshake,
      action: () => onOpenKundliSection('lifebook', 7),
    },
    {
      id: 'career',
      titleHi: '13. करियर व नौकरी फल',
      titleEn: '13. Career Prediction',
      descHi: 'दशम भाव व दशमांश (D10) विश्लेषण',
      descEn: '10th house & D10 Dashamsha career path',
      Icon: Briefcase,
      action: () => onOpenKundliSection('lifebook', 4),
    },
    {
      id: 'wealth',
      titleHi: '14. धन, लाभ व संपत्ति योग',
      titleEn: '14. Wealth Prediction',
      descHi: 'धन भाव (2), लाभ (11) व होरा (D2) विश्लेषण',
      descEn: '2nd/11th houses & D2 Hora wealth analysis',
      Icon: Coins,
      action: () => onOpenKundliSection('lifebook', 6),
    },
    {
      id: 'health',
      titleHi: '15. स्वास्थ्य व आयु ज्योतिष',
      titleEn: '15. Health Astrology',
      descHi: 'लग्न, षष्ठेश व षड्वर्ग रोग-प्रतिरोध संकेत',
      descEn: 'Vitality, constitution & preventive care',
      Icon: Activity,
      action: () => onOpenKundliSection('lifebook', 2),
    },
    {
      id: 'yearly',
      titleHi: '16. वार्षिक वर्षफल (ताजिक)',
      titleEn: '16. Yearly Horoscope',
      descHi: 'सूर्य वापसी कुंडली, मुंथा व मुद्दा दशा',
      descEn: 'Solar Return chart, Muntha & Mudda Dasha',
      Icon: Sun,
      action: () => onOpenKundliSection('transits'),
    },
    {
      id: 'transits',
      titleHi: '17. लाइव गोचर (Transits)',
      titleEn: '17. Transit Analysis',
      descHi: 'साढ़ेसाती, ढैय्या, गुरु-शनि-राहु गोचर',
      descEn: 'Live Gochar, Sade Sati & Dasha synthesis',
      Icon: Orbit,
      action: () => onOpenKundliSection('transits'),
    },
    {
      id: 'remedies',
      titleHi: '18. वैदिक उपाय, रत्न व मंत्र',
      titleEn: '18. Remedies & Upay',
      descHi: 'लग्न रत्न, दोष निवारण व 108 जप माला',
      descEn: 'Gemstones, mantras & 108-bead Japa counter',
      Icon: ShieldCheck,
      action: () => onOpenKundliSection('remedies'),
    },
    {
      id: 'ai',
      titleHi: '19. Astro Vaani AI ज्योतिषी',
      titleEn: '19. AI Astrologer (Voice)',
      descHi: 'बोलकर व लिखकर कुंडली आधारित उत्तर सुनें',
      descEn: 'Hindi & English Voice + Chat Vedic AI',
      Icon: Mic,
      action: () => onNavigateView('astro_vaani'),
    },
    {
      id: 'pdf',
      titleHi: '20. संपूर्ण कुंडली PDF डाउनलोड',
      titleEn: '20. Download Kundli PDF',
      descHi: 'चार्ट, दशा, अष्टकवर्ग व फलादेश सहित PDF',
      descEn: 'Royal multi-page printable Vedic report',
      Icon: Download,
      action: () => onOpenKundliSection('pdf'),
    },
    {
      id: 'panchang_calendar',
      titleHi: '21. मासिक पंचांग कैलेंडर',
      titleEn: '21. Panchang Calendar',
      descHi: 'मासिक तिथि, व्रत, चौघड़िया, सूर्योदय व चंद्रोदय',
      descEn: 'Monthly Tithi, Choghadiya, Sunrise & Festivals',
      Icon: Calendar,
      action: () => onNavigateView('panchang_calendar'),
    },
    {
      id: 'ai_prediction',
      titleHi: '22. AI भविष्यवाणी स्टूडियो',
      titleEn: '22. AI Prediction Studio',
      descHi: 'विवाह, करियर, व्यापार व प्रॉपर्टी AI गोचर फल',
      descEn: 'Multi-domain AI Forecast with Live Gochar & Dasha',
      Icon: Sparkles,
      action: () => onOpenKundliSection('ai'),
    },
  ];

  return (
    <div className="space-y-10 pb-24 lg:pb-12">
      {/* 1. LUXURY OBSIDIAN COSMIC HERO */}
      <section className="relative overflow-hidden border-b border-[var(--ak-border)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 68% 58% at 75% 42%, rgba(198,161,91,0.16), transparent 68%), radial-gradient(ellipse 55% 50% at 15% 20%, rgba(88,28,60,0.22), transparent 65%)',
          }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7 space-y-5">
            <div className="text-xs sm:text-sm font-medium text-[var(--ak-gold)] tracking-wide">
              Swiss Ephemeris · संपूर्ण वैदिक जन्म कुंडली · Obsidian Royal Edition
            </div>

            <h1 className="text-3xl sm:text-5xl font-display font-bold text-[var(--ak-text)] leading-tight text-balance">
              {isEn
                ? 'Your Kundli, Your Sacred Life Journey'
                : 'आपकी कुंडली, आपकी जीवन यात्रा'}
            </h1>

            <p className="text-sm sm:text-base leading-relaxed text-[var(--ak-muted)] max-w-2xl">
              {isEn
                ? 'Authentic Swiss Ephemeris astronomical precision paired with Parashari Shodashvarga (D1–D81), Sudarshan Chakra, Shadbala, 337-point Ashtakvarga, 5-level Vimshottari Dasha, 36-Guna Kundli Matching & Astro Vaani AI Voice guidance.'
                : 'वास्तविक Swiss Ephemeris खगोलीय गणना पर आधारित लग्न, नवांश, सभी 16 शोडषवर्ग, सुदर्शन चक्र, षड्बल, 337-बिंदु अष्टकवर्ग, 5-स्तरीय विम्शोत्तरी दशा, 36-गुण विवाह मिलान एवं Astro Vaani AI वॉइस मार्गदर्शन।'}
            </p>

            {/* Focused Primary & Secondary CTA */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigateView('create')}
                className="min-h-[48px] px-6 py-3 rounded-xl obsidian-btn-gold text-sm sm:text-base cursor-pointer whitespace-nowrap"
              >
                {isEn ? '✦ Generate Your Kundli' : '✦ अपनी कुंडली बनाएं'}
              </button>

              <button
                type="button"
                onClick={() => onNavigateView('matching')}
                className="min-h-[48px] px-5 py-3 rounded-xl obsidian-btn-outline text-sm sm:text-base font-semibold cursor-pointer whitespace-nowrap"
              >
                {isEn ? 'Kundli Matching' : 'कुंडली मिलान करें'}
              </button>

              <button
                type="button"
                onClick={() => onNavigateView('astro_vaani')}
                className="min-h-[48px] px-5 py-3 rounded-xl obsidian-btn-outline text-sm sm:text-base font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Mic className="w-4 h-4 text-[var(--ak-gold)]" />
                <span>Astro Vaani AI</span>
              </button>
            </div>

            {activeKundli && (
              <div className="pt-2 text-xs sm:text-sm text-[var(--ak-gold-champagne)]">
                {isEn ? 'Active Profile:' : 'सक्रिय कुंडली:'}{' '}
                <strong>{activeKundli.birthDetails.name}</strong> ·{' '}
                {activeKundli.ascendant.rashiNameHi} लग्न ·{' '}
                {activeKundli.moonSignInfo.nakshatraNameHi} नक्षत्र ·{' '}
                <button
                  type="button"
                  onClick={() => onNavigateView('kundli')}
                  className="underline font-semibold hover:text-white cursor-pointer"
                >
                  {isEn ? 'Open Dashboard →' : 'डैशबोर्ड खोलें →'}
                </button>
              </div>
            )}
          </div>

          {/* Right: Golden Animated 12-Sign Zodiac Wheel + Sacred Om & Original Emblem */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="relative w-72 h-72 sm:w-88 sm:h-88 flex items-center justify-center">
              <svg
                viewBox="0 0 360 360"
                aria-hidden="true"
                className="w-full h-full animate-slow-orbit"
              >
                <defs>
                  <radialGradient id="heroOrbGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="rgba(198,161,91,0.22)" />
                    <stop offset="100%" stopColor="rgba(198,161,91,0)" />
                  </radialGradient>
                </defs>
                <circle cx="180" cy="180" r="170" fill="url(#heroOrbGlow)" />
                <circle
                  cx="180"
                  cy="180"
                  r="168"
                  fill="none"
                  stroke="rgba(198,161,91,0.5)"
                  strokeWidth="1.25"
                />
                <circle
                  cx="180"
                  cy="180"
                  r="132"
                  fill="none"
                  stroke="rgba(232,209,154,0.32)"
                  strokeWidth="1"
                />
                <circle
                  cx="180"
                  cy="180"
                  r="98"
                  fill="none"
                  stroke="rgba(198,161,91,0.25)"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
                {RASHIS.map((rashi, idx) => {
                  const a = (idx * 30 - 90) * (Math.PI / 180);
                  const x1 = 180 + 132 * Math.cos(a);
                  const y1 = 180 + 132 * Math.sin(a);
                  const x2 = 180 + 168 * Math.cos(a);
                  const y2 = 180 + 168 * Math.sin(a);
                  const ma = (idx * 30 + 15 - 90) * (Math.PI / 180);
                  const tx = 180 + 150 * Math.cos(ma);
                  const ty = 180 + 150 * Math.sin(ma);
                  return (
                    <g key={rashi.index}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="rgba(198,161,91,0.45)"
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
                        {rashi.nameHi.slice(0, 3)}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Center Divine Mandala Emblem & Om */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-xl text-[#E8D19A] font-display mb-1">ॐ</div>
                <img
                  src="/logo.jpg"
                  alt="Apni Kundli Sacred Emblem"
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-2 border-[#C6A15B] shadow-[0_0_32px_rgba(198,161,91,0.3)]"
                />
                <div className="mt-1.5 text-[11px] font-semibold tracking-wider text-[#C6A15B]">
                  नक्षत्र · लग्न · दशा
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* 2. LIVE ASTROLOGY INSIGHTS & TODAY'S PANCHANG */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Today's Panchang Live Widget */}
          <div className="lg:col-span-7 obsidian-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--ak-border)]">
              <div>
                <div className="text-xs font-semibold text-[var(--ak-gold)]">
                  {isEn ? "Today's Panchang (Swiss Ephemeris)" : 'आज का दैनिक पंचांग'}
                </div>
                <h2 className="text-lg sm:text-xl font-display font-bold text-[var(--ak-text)]">
                  {todayPanchang
                    ? `${todayPanchang.locationNameHi} · ${isEn ? todayPanchang.varaEn : todayPanchang.varaHi}`
                    : 'नई दिल्ली पंचांग'}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateView('panchang_calendar')}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg obsidian-btn-gold text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {isEn ? 'Calendar' : 'पंचांग कैलेंडर'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateView('panchang')}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg obsidian-btn-outline text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {isEn ? 'Full Panchang →' : 'विस्तृत पंचांग →'}
                </button>
              </div>
            </div>

            {todayPanchang ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Tithi' : 'तिथि'}</div>
                  <div className="mt-1 font-bold text-[var(--ak-gold-champagne)]">
                    {isEn ? todayPanchang.tithiNameEn : todayPanchang.tithiNameHi}
                  </div>
                  <div className="text-[11px] text-[var(--ak-muted)]">{todayPanchang.pakshaHi}</div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Nakshatra' : 'नक्षत्र'}</div>
                  <div className="mt-1 font-bold text-[var(--ak-text)]">
                    {todayPanchang.nakshatraNameHi}
                  </div>
                  <div className="text-[11px] text-[var(--ak-muted)]">
                    चरण {todayPanchang.nakshatraPada}
                  </div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Yoga / Karana' : 'योग / करण'}</div>
                  <div className="mt-1 font-bold text-[var(--ak-text)]">
                    {todayPanchang.yogaNameHi}
                  </div>
                  <div className="text-[11px] text-[var(--ak-muted)]">{todayPanchang.karanaNameHi}</div>
                </div>
                <div className="obsidian-surface-sub rounded-xl p-3 tabular-nums">
                  <div className="text-[var(--ak-muted)]">{isEn ? 'Rahu Kaal' : 'राहुकाल'}</div>
                  <div className="mt-1 font-bold text-amber-400">{todayPanchang.rahuKaal}</div>
                  <div className="text-[11px] text-[var(--ak-muted)]">
                    सूर्योदय: {todayPanchang.sunriseLocal}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-[var(--ak-muted)] py-4">
                पंचांग डेटा लोड हो रहा है...
              </div>
            )}
          </div>

          {/* Active Kundli Insight or Quick Start */}
          <div className="lg:col-span-5 obsidian-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
            {activeKundli ? (
              <>
                <div>
                  <div className="text-xs font-semibold text-[var(--ak-gold)]">
                    {isEn ? 'Active Dasha & Chart Insight' : 'सक्रिय कुंडली व महादशा संकेत'}
                  </div>
                  <h2 className="mt-1 text-lg sm:text-xl font-display font-bold text-[var(--ak-gold-champagne)]">
                    {activeKundli.birthDetails.name}
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-[var(--ak-muted)] leading-relaxed">
                    लग्न: <strong className="text-[var(--ak-text)]">{activeKundli.ascendant.rashiNameHi}</strong> ·
                    चंद्र: <strong className="text-[var(--ak-text)]">{activeKundli.moonSignInfo.rashiNameHi}</strong> ·
                    वर्तमान दशा:{' '}
                    <strong className="text-[var(--ak-gold-champagne)]">
                      {activeKundli.currentMahadasha?.lordNameHi} – {activeKundli.currentAntardasha?.lordNameHi}
                    </strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateView('kundli')}
                    className="min-h-[40px] px-4 py-2 rounded-xl obsidian-btn-gold text-xs cursor-pointer"
                  >
                    {isEn ? 'Open Full Kundli' : 'पूरी कुंडली खोलें →'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenKundliSection('transits')}
                    className="min-h-[40px] px-4 py-2 rounded-xl obsidian-btn-outline text-xs font-semibold cursor-pointer"
                  >
                    {isEn ? 'Check Gochar' : 'आज का गोचर देखें'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <div className="text-xs font-semibold text-[var(--ak-gold)]">
                    {isEn ? 'Personalized Vedic Reading' : 'व्यक्तिगत कुंडली प्रारंभ करें'}
                  </div>
                  <h2 className="mt-1 text-lg sm:text-xl font-display font-bold text-[var(--ak-text)]">
                    {isEn ? 'No Active Kundli Loaded' : 'अपनी जन्म तिथि व समय से कुंडली बनाएँ'}
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-[var(--ak-muted)] leading-relaxed">
                    {isEn
                      ? 'Enter birth details once to unlock all 16 Divisional Charts, Shadbala, Dasha timelines, Life Horoscope Book & Voice AI.'
                      : 'एक बार जन्म विवरण भरें और सभी 16 वर्ग चार्ट, षड्बल, दशा-गोचर, 19-अध्याय फलादेश तथा Astro Vaani AI अनलॉक करें।'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateView('create')}
                  className="min-h-[42px] px-4 py-2 rounded-xl obsidian-btn-gold text-xs sm:text-sm self-start cursor-pointer"
                >
                  {isEn ? '✦ Create First Kundli' : '✦ कुंडली बनाना शुरू करें'}
                </button>
              </>
            )}
          </div>
        </section>

        {/* 3. SAVED "MY KUNDLIS" */}
        {savedProfiles.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl sm:text-2xl font-display font-bold text-[var(--ak-text)]">
                {isEn ? 'My Saved Kundlis' : 'मेरी सुरक्षित कुंडलियाँ (Saved Profiles)'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigateView('create')}
                className="text-xs font-semibold text-[var(--ak-gold-champagne)] hover:underline cursor-pointer"
              >
                {isEn ? '+ Add New Profile' : '+ नई कुंडली जोड़ें'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedProfiles.map((profile) => {
                const bd = profile.birthDetails;
                const isConfirm = confirmDeleteId === profile.id;
                return (
                  <div
                    key={profile.id}
                    className="obsidian-card obsidian-card-hover rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[var(--ak-gold-champagne)] truncate">
                          {bd.name}
                        </h3>
                        {profile.relation && (
                          <span className="text-[11px] text-[var(--ak-muted)]">
                            {profile.relation}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-[var(--ak-muted)] tabular-nums">
                        {bd.date} · {bd.time}
                      </div>
                      <div className="mt-0.5 text-xs text-[var(--ak-muted)] truncate">
                        {bd.city.nameHi}, {bd.city.stateOrCountry}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--ak-border)]">
                      <button
                        type="button"
                        onClick={() => onLoadProfile(profile)}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg obsidian-btn-gold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Open Kundli' : 'कुंडली खोलें'}</span>
                      </button>

                      {!isConfirm ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(profile.id)}
                          aria-label={`${bd.name} डिलीट करें`}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs text-[var(--ak-muted)] hover:text-red-400 flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Delete' : 'हटाएँ'}</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProfile(profile.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            {isEn ? 'Confirm' : 'पुष्टि'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[34px] px-2 py-1 rounded-lg obsidian-btn-outline text-xs cursor-pointer"
                          >
                            {isEn ? 'No' : 'नहीं'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. ALL 20 DEDICATED VEDIC ASTROLOGY MODULES */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[var(--ak-text)]">
              {isEn
                ? 'Complete Jyotish Suite (22 Dedicated Modules)'
                : 'संपूर्ण वैदिक ज्योतिष सेवाएँ (22 समर्पित अनुभाग)'}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ak-muted)] mt-0.5">
              {isEn
                ? 'Select any module to launch directly into its dedicated interactive view.'
                : 'किसी भी विषय पर क्लिक करके सीधे उसका संपूर्ण व विस्तृत पृष्ठ खोलें।'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {featureCards.map(({ id, titleHi, titleEn, descHi, descEn, Icon, action }) => (
              <button
                key={id}
                type="button"
                onClick={action}
                className="text-left p-4 rounded-2xl obsidian-card obsidian-card-hover flex flex-col justify-between gap-2.5 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl obsidian-surface-sub flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[var(--ak-gold)]" />
                  </div>
                </div>
                <div>
                  <div className="text-sm font-bold text-[var(--ak-gold-champagne)]">
                    {isEn ? titleEn : titleHi}
                  </div>
                  <div className="mt-1 text-xs text-[var(--ak-muted)] leading-snug">
                    {isEn ? descEn : descHi}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 5. RECENT REPORTS */}
        {recentReports.length > 0 && (
          <section className="obsidian-card rounded-2xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-base font-bold text-[var(--ak-gold-champagne)]">
              <FileText className="w-4 h-4 text-[var(--ak-gold)]" />
              <span>{isEn ? 'Recent Reports & Exports' : 'हालिया कुंडली रिपोर्ट इतिहास'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {recentReports.slice(0, 6).map((rep) => (
                <div key={rep.id} className="obsidian-surface-sub rounded-xl p-3.5 space-y-1">
                  <div className="font-bold text-[var(--ak-text)] truncate">{rep.title}</div>
                  <div className="text-[var(--ak-muted)] line-clamp-2">{rep.summary}</div>
                  <div className="text-[11px] text-[var(--ak-gold)] tabular-nums">
                    {rep.reportType} · {rep.createdAt.slice(0, 10)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
