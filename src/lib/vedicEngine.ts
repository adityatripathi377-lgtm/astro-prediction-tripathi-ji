import * as Astronomy from 'astronomy-engine';
import type {
  AntardashaPeriod,
  AscendantInfo,
  AshtakvargaData,
  AvakahadaDetails,
  AyanamsaCode,
  BhinnashtakvargaRow,
  BirthDetails,
  CalculationSettings,
  DignityState,
  GrahaId,
  HouseAnalysis,
  KundliResult,
  LifeAreaAnalysis,
  MahadashaPeriod,
  PlanetPosition,
  SarvashtakvargaSign,
  YogaDoshaItem,
} from '../types/kundli.ts';
import {
  attachPratyantardasha,
  buildLifePredictionBook,
  computeAllDivisionalCharts,
  computeExpandedYogasAndDoshas,
  computeMultiDashas,
  computeSpecialCharts,
} from './advancedJyotish.ts';

export const AYANAMSA_LABELS: Record<AyanamsaCode, { hi: string; en: string }> = {
  LAHIRI: { hi: 'लाहिड़ी (चित्रपक्ष)', en: 'Lahiri (Chitra Paksha)' },
  KP: { hi: 'कृष्णमूर्ति (KP)', en: 'Krishnamurti (KP)' },
  RAMAN: { hi: 'बी. वी. रमन', en: 'B. V. Raman' },
  FAGAN_BRADLEY: { hi: 'फेगन-ब्रैडली', en: 'Fagan-Bradley' },
  YUKTESHWAR: { hi: 'श्री युक्तेश्वर', en: 'Sri Yukteshwar' },
  TRUE_CITRA: { hi: 'सत्य चित्रा (True Citra)', en: 'True Chitra Paksha' },
};

// 12 Rashis (Zodiac Signs)
export const RASHIS = [
  { index: 0, nameHi: 'मेष', nameEn: 'Aries', lordId: 'Mangal' as GrahaId, lordHi: 'मंगल', element: 'अग्नि', tatva: 'अग्नि', vashya: 'चतुष्पद', nature: 'चर' },
  { index: 1, nameHi: 'वृषभ', nameEn: 'Taurus', lordId: 'Shukra' as GrahaId, lordHi: 'शुक्र', element: 'पृथ्वी', tatva: 'पृथ्वी', vashya: 'चतुष्पद', nature: 'स्थिर' },
  { index: 2, nameHi: 'मिथुन', nameEn: 'Gemini', lordId: 'Budha' as GrahaId, lordHi: 'बुध', element: 'वायु', tatva: 'वायु', vashya: 'द्विपद', nature: 'द्विस्वभाव' },
  { index: 3, nameHi: 'कर्क', nameEn: 'Cancer', lordId: 'Chandra' as GrahaId, lordHi: 'चंद्र', element: 'जल', tatva: 'जल', vashya: 'जलचर', nature: 'चर' },
  { index: 4, nameHi: 'सिंह', nameEn: 'Leo', lordId: 'Surya' as GrahaId, lordHi: 'सूर्य', element: 'अग्नि', tatva: 'अग्नि', vashya: 'वनचर', nature: 'स्थिर' },
  { index: 5, nameHi: 'कन्या', nameEn: 'Virgo', lordId: 'Budha' as GrahaId, lordHi: 'बुध', element: 'पृथ्वी', tatva: 'पृथ्वी', vashya: 'द्विपद', nature: 'द्विस्वभाव' },
  { index: 6, nameHi: 'तुला', nameEn: 'Libra', lordId: 'Shukra' as GrahaId, lordHi: 'शुक्र', element: 'वायु', tatva: 'वायु', vashya: 'द्विपद', nature: 'चर' },
  { index: 7, nameHi: 'वृश्चिक', nameEn: 'Scorpio', lordId: 'Mangal' as GrahaId, lordHi: 'मंगल', element: 'जल', tatva: 'जल', vashya: 'कीट', nature: 'स्थिर' },
  { index: 8, nameHi: 'धनु', nameEn: 'Sagittarius', lordId: 'Guru' as GrahaId, lordHi: 'गुरु', element: 'अग्नि', tatva: 'अग्नि', vashya: 'द्विपद', nature: 'द्विस्वभाव' },
  { index: 9, nameHi: 'मकर', nameEn: 'Capricorn', lordId: 'Shani' as GrahaId, lordHi: 'शनि', element: 'पृथ्वी', tatva: 'पृथ्वी', vashya: 'चतुष्पद', nature: 'चर' },
  { index: 10, nameHi: 'कुंभ', nameEn: 'Aquarius', lordId: 'Shani' as GrahaId, lordHi: 'शनि', element: 'वायु', tatva: 'वायु', vashya: 'द्विपद', nature: 'स्थिर' },
  { index: 11, nameHi: 'मीन', nameEn: 'Pisces', lordId: 'Guru' as GrahaId, lordHi: 'गुरु', element: 'जल', tatva: 'जल', vashya: 'जलचर', nature: 'द्विस्वभाव' },
];

// 27 Nakshatras with Vedic attributes & Pada syllables
export const NAKSHATRAS = [
  { nameHi: 'अश्विनी', lordId: 'Ketu' as GrahaId, lordHi: 'केतु', gan: 'देव', nadi: 'आदि', yoni: 'अश्व', letters: ['चू', 'चे', 'चो', 'ला'] },
  { nameHi: 'भरणी', lordId: 'Shukra' as GrahaId, lordHi: 'शुक्र', gan: 'मनुष्य', nadi: 'मध्य', yoni: 'गज', letters: ['ली', 'लू', 'ले', 'लो'] },
  { nameHi: 'कृत्तिका', lordId: 'Surya' as GrahaId, lordHi: 'सूर्य', gan: 'राक्षस', nadi: 'अंत्य', yoni: 'मेष', letters: ['अ', 'ई', 'उ', 'ए'] },
  { nameHi: 'रोहिणी', lordId: 'Chandra' as GrahaId, lordHi: 'चंद्र', gan: 'मनुष्य', nadi: 'अंत्य', yoni: 'सर्प', letters: ['ओ', 'वा', 'वी', 'वू'] },
  { nameHi: 'मृगशिरा', lordId: 'Mangal' as GrahaId, lordHi: 'मंगल', gan: 'देव', nadi: 'मध्य', yoni: 'सर्प', letters: ['वे', 'वो', 'का', 'की'] },
  { nameHi: 'आर्द्रा', lordId: 'Rahu' as GrahaId, lordHi: 'राहु', gan: 'मनुष्य', nadi: 'आदि', yoni: 'श्वान', letters: ['कू', 'घ', 'ङ', 'छ'] },
  { nameHi: 'पुनर्वसु', lordId: 'Guru' as GrahaId, lordHi: 'गुरु', gan: 'देव', nadi: 'आदि', yoni: 'मार्जार', letters: ['के', 'को', 'हा', 'ही'] },
  { nameHi: 'पुष्य', lordId: 'Shani' as GrahaId, lordHi: 'शनि', gan: 'देव', nadi: 'मध्य', yoni: 'मेष', letters: ['हू', 'हे', 'हो', 'डा'] },
  { nameHi: 'आश्लेषा', lordId: 'Budha' as GrahaId, lordHi: 'बुध', gan: 'राक्षस', nadi: 'अंत्य', yoni: 'मार्जार', letters: ['डी', 'डू', 'डे', 'डो'] },
  { nameHi: 'मघा', lordId: 'Ketu' as GrahaId, lordHi: 'केतु', gan: 'राक्षस', nadi: 'अंत्य', yoni: 'मूषक', letters: ['मा', 'मी', 'मू', 'मे'] },
  { nameHi: 'पूर्वा फाल्गुनी', lordId: 'Shukra' as GrahaId, lordHi: 'शुक्र', gan: 'मनुष्य', nadi: 'मध्य', yoni: 'मूषक', letters: ['मो', 'टा', 'टी', 'टू'] },
  { nameHi: 'उत्तरा फाल्गुनी', lordId: 'Surya' as GrahaId, lordHi: 'सूर्य', gan: 'मनुष्य', nadi: 'आदि', yoni: 'गौ', letters: ['टे', 'टो', 'पा', 'पी'] },
  { nameHi: 'हस्त', lordId: 'Chandra' as GrahaId, lordHi: 'चंद्र', gan: 'देव', nadi: 'आदि', yoni: 'महिष', letters: ['पू', 'ष', 'ण', 'ठ'] },
  { nameHi: 'चित्रा', lordId: 'Mangal' as GrahaId, lordHi: 'मंगल', gan: 'राक्षस', nadi: 'मध्य', yoni: 'व्याघ्र', letters: ['पे', 'पो', 'रा', 'री'] },
  { nameHi: 'स्वाति', lordId: 'Rahu' as GrahaId, lordHi: 'राहु', gan: 'देव', nadi: 'अंत्य', yoni: 'महिष', letters: ['रू', 'रे', 'रो', 'ता'] },
  { nameHi: 'विशाखा', lordId: 'Guru' as GrahaId, lordHi: 'गुरु', gan: 'राक्षस', nadi: 'अंत्य', yoni: 'व्याघ्र', letters: ['ती', 'तू', 'ते', 'तो'] },
  { nameHi: 'अनुराधा', lordId: 'Shani' as GrahaId, lordHi: 'शनि', gan: 'देव', nadi: 'मध्य', yoni: 'मृग', letters: ['ना', 'नी', 'नू', 'ने'] },
  { nameHi: 'ज्येष्ठा', lordId: 'Budha' as GrahaId, lordHi: 'बुध', gan: 'राक्षस', nadi: 'आदि', yoni: 'मृग', letters: ['नो', 'या', 'यी', 'यू'] },
  { nameHi: 'मूल', lordId: 'Ketu' as GrahaId, lordHi: 'केतु', gan: 'राक्षस', nadi: 'आदि', yoni: 'श्वान', letters: ['ये', 'यो', 'भा', 'भी'] },
  { nameHi: 'पूर्वाषाढ़ा', lordId: 'Shukra' as GrahaId, lordHi: 'शुक्र', gan: 'मनुष्य', nadi: 'मध्य', yoni: 'वानर', letters: ['भू', 'धा', 'फा', 'ढा'] },
  { nameHi: 'उत्तराषाढ़ा', lordId: 'Surya' as GrahaId, lordHi: 'सूर्य', gan: 'मनुष्य', nadi: 'अंत्य', yoni: 'नकुल', letters: ['भे', 'भो', 'जा', 'जी'] },
  { nameHi: 'श्रवण', lordId: 'Chandra' as GrahaId, lordHi: 'चंद्र', gan: 'देव', nadi: 'अंत्य', yoni: 'वानर', letters: ['खी', 'खू', 'खे', 'खो'] },
  { nameHi: 'धनिष्ठा', lordId: 'Mangal' as GrahaId, lordHi: 'मंगल', gan: 'राक्षस', nadi: 'मध्य', yoni: 'सिंह', letters: ['गा', 'गी', 'गू', 'गे'] },
  { nameHi: 'शतभिषा', lordId: 'Rahu' as GrahaId, lordHi: 'राहु', gan: 'राक्षस', nadi: 'आदि', yoni: 'अश्व', letters: ['गो', 'सा', 'सी', 'सू'] },
  { nameHi: 'पूर्वा भाद्रपद', lordId: 'Guru' as GrahaId, lordHi: 'गुरु', gan: 'मनुष्य', nadi: 'आदि', yoni: 'सिंह', letters: ['से', 'सो', 'दा', 'दी'] },
  { nameHi: 'उत्तरा भाद्रपद', lordId: 'Shani' as GrahaId, lordHi: 'शनि', gan: 'मनुष्य', nadi: 'मध्य', yoni: 'गौ', letters: ['दू', 'थ', 'झ', 'ञ'] },
  { nameHi: 'रेवती', lordId: 'Budha' as GrahaId, lordHi: 'बुध', gan: 'देव', nadi: 'अंत्य', yoni: 'गज', letters: ['दे', 'दो', 'चा', 'ची'] },
];

export const GRAHA_META: Record<GrahaId, { nameHi: string; shortHi: string; nameEn: string; nature: 'शुभ' | 'पाप' | 'मिश्रित' }> = {
  Surya: { nameHi: 'सूर्य', shortHi: 'सू', nameEn: 'Sun', nature: 'पाप' },
  Chandra: { nameHi: 'चंद्र', shortHi: 'चं', nameEn: 'Moon', nature: 'शुभ' },
  Mangal: { nameHi: 'मंगल', shortHi: 'मं', nameEn: 'Mars', nature: 'पाप' },
  Budha: { nameHi: 'बुध', shortHi: 'बु', nameEn: 'Mercury', nature: 'शुभ' },
  Guru: { nameHi: 'गुरु', shortHi: 'गु', nameEn: 'Jupiter', nature: 'शुभ' },
  Shukra: { nameHi: 'शुक्र', shortHi: 'शु', nameEn: 'Venus', nature: 'शुभ' },
  Shani: { nameHi: 'शनि', shortHi: 'श', nameEn: 'Saturn', nature: 'पाप' },
  Rahu: { nameHi: 'राहु', shortHi: 'रा', nameEn: 'Rahu', nature: 'पाप' },
  Ketu: { nameHi: 'केतु', shortHi: 'के', nameEn: 'Ketu', nature: 'पाप' },
};

// Vimshottari Dasha sequence & durations (total 120 years)
const VIMSHOTTARI_ORDER: { id: GrahaId; years: number }[] = [
  { id: 'Ketu', years: 7 },
  { id: 'Shukra', years: 20 },
  { id: 'Surya', years: 6 },
  { id: 'Chandra', years: 10 },
  { id: 'Mangal', years: 7 },
  { id: 'Rahu', years: 18 },
  { id: 'Guru', years: 16 },
  { id: 'Shani', years: 19 },
  { id: 'Budha', years: 17 },
];

// Exaltation (उच्च), Debilitation (नीच), Own (स्वराशि), Moolatrikona signs (0-11)
const EXALTATION_SIGN: Partial<Record<GrahaId, number>> = {
  Surya: 0, // Mesha
  Chandra: 1, // Vrishabha
  Mangal: 9, // Makara
  Budha: 5, // Kanya
  Guru: 3, // Karka
  Shukra: 11, // Meena
  Shani: 6, // Tula
  Rahu: 1, // Vrishabha
  Ketu: 7, // Vrishchika
};

const DEBILITATION_SIGN: Partial<Record<GrahaId, number>> = {
  Surya: 6,
  Chandra: 7,
  Mangal: 3,
  Budha: 11,
  Guru: 9,
  Shukra: 5,
  Shani: 0,
  Rahu: 7,
  Ketu: 1,
};

const OWN_SIGNS: Record<GrahaId, number[]> = {
  Surya: [4],
  Chandra: [3],
  Mangal: [0, 7],
  Budha: [2, 5],
  Guru: [8, 11],
  Shukra: [1, 6],
  Shani: [9, 10],
  Rahu: [10], // Co-lord Aquarius in classical Jyotish
  Ketu: [7], // Co-lord Scorpio
};

const FRIENDS: Record<GrahaId, GrahaId[]> = {
  Surya: ['Chandra', 'Mangal', 'Guru'],
  Chandra: ['Surya', 'Budha'],
  Mangal: ['Surya', 'Chandra', 'Guru'],
  Budha: ['Surya', 'Shukra'],
  Guru: ['Surya', 'Chandra', 'Mangal'],
  Shukra: ['Budha', 'Shani'],
  Shani: ['Budha', 'Shukra'],
  Rahu: ['Budha', 'Shukra', 'Shani'],
  Ketu: ['Mangal', 'Guru', 'Shukra'],
};

const ENEMIES: Record<GrahaId, GrahaId[]> = {
  Surya: ['Shukra', 'Shani'],
  Chandra: [],
  Mangal: ['Budha'],
  Budha: ['Chandra'],
  Guru: ['Budha', 'Shukra'],
  Shukra: ['Surya', 'Chandra'],
  Shani: ['Surya', 'Chandra', 'Mangal'],
  Rahu: ['Surya', 'Chandra', 'Mangal'],
  Ketu: ['Surya', 'Chandra'],
};

const BHAVA_TITLES: Record<number, string> = {
  1: 'प्रथम भाव (लग्न / तनु भाव)',
  2: 'द्वितीय भाव (धन एवं कुटुंब)',
  3: 'तृतीय भाव (पराक्रम एवं सहोदर)',
  4: 'चतुर्थ भाव (सुख, माता एवं वाहन)',
  5: 'पंचम भाव (संतान, बुद्धि एवं प्रेम)',
  6: 'षष्ठ भाव (रोग, ऋण एवं शत्रु)',
  7: 'सप्तम भाव (विवाह एवं साझेदारी)',
  8: 'अष्टम भाव (आयु, रहस्य एवं परिवर्तन)',
  9: 'नवम भाव (भाग्य, धर्म एवं उच्च शिक्षा)',
  10: 'दशम भाव (कर्म, करियर एवं प्रतिष्ठा)',
  11: 'एकादश भाव (लाभ, आय एवं इच्छापूर्ति)',
  12: 'द्वादश भाव (व्यय, विदेश एवं मोक्ष)',
};

export function normalizeDeg(deg: number): number {
  const res = deg % 360;
  return res < 0 ? res + 360 : res;
}

export function formatDegMinSec(degInSign: number): string {
  const totalSec = Math.round(degInSign * 3600);
  const d = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(d).padStart(2, '0')}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`;
}

/**
 * Converts local wall-clock birth date/time in an IANA timezone to exact UTC Date.
 */
export function localDateTimeToUTC(
  dateStr: string,
  timeStr: string,
  ianaTimezone: string
): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  const timeParts = timeStr.split(':').map(Number);
  const hour = timeParts[0] || 0;
  const minute = timeParts[1] || 0;
  const second = timeParts[2] || 0;

  const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  let guess = targetAsUtc;

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: ianaTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  for (let i = 0; i < 3; i++) {
    const parts = formatter.formatToParts(new Date(guess));
    const map: Record<string, number> = {};
    for (const p of parts) {
      if (p.type !== 'literal') {
        map[p.type] = Number(p.value);
      }
    }
    const h = map.hour === 24 ? 0 : map.hour;
    const renderedAsUtc = Date.UTC(
      map.year,
      map.month - 1,
      map.day,
      h,
      map.minute,
      map.second
    );
    const diff = targetAsUtc - renderedAsUtc;
    guess += diff;
    if (Math.abs(diff) < 1000) break;
  }

  return new Date(guess);
}

/**
 * Exact Lahiri (Chitra Paksha) True Ayanamsa in degrees.
 * Uses Indian Astronomical Ephemeris anchor + IAU precession + IAU 2000B nutation (dpsi).
 */
export function getLahiriAyanamsaDeg(time: Astronomy.AstroTime): number {
  const T = time.tt / 36525.0; // Julian centuries from J2000.0
  const meanAyanamsa =
    23.857092 + (5028.796195 * T + 1.1054348 * T * T) / 3600.0;
  const tilt = Astronomy.e_tilt(time);
  return meanAyanamsa + tilt.dpsi / 3600.0;
}

/**
 * Exact Mean Lunar Node (Rahu) tropical longitude of date (Meeus Ch. 47 / ELP2000-82).
 */
function getTropicalRahuLongitude(time: Astronomy.AstroTime): number {
  const T = time.tt / 36525.0;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;
  const omega =
    125.0445479 -
    1934.1362891 * T +
    0.0020754 * T2 +
    T3 / 467441.0 -
    T4 / 60616000.0;
  return normalizeDeg(omega);
}

function getTropicalPlanetLon(body: Astronomy.Body, time: Astronomy.AstroTime): number {
  if (body === Astronomy.Body.Sun) {
    return Astronomy.SunPosition(time).elon;
  }
  if (body === Astronomy.Body.Moon) {
    return Astronomy.EclipticGeoMoon(time).lon;
  }
  const vec = Astronomy.GeoVector(body, time, true);
  return Astronomy.Ecliptic(vec).elon;
}

/**
 * Calculates True Sidereal Ascendant (Lagna) in degrees [0, 360).
 */
function getSiderealAscendantDeg(
  time: Astronomy.AstroTime,
  latitudeDeg: number,
  longitudeDeg: number,
  ayanamsaDeg: number
): number {
  const gastHours = Astronomy.SiderealTime(time);
  const lstHours = (gastHours + longitudeDeg / 15.0 + 24.0) % 24.0;
  const ramcRad = lstHours * 15.0 * Astronomy.DEG2RAD;

  const tilt = Astronomy.e_tilt(time);
  const epsRad = tilt.tobl * Astronomy.DEG2RAD;
  const latRad = latitudeDeg * Astronomy.DEG2RAD;

  // Spherical astronomy formula for eastern horizon ecliptic intersection
  const y = Math.cos(ramcRad);
  const x = -(Math.sin(ramcRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad));
  const tropicalAsc = normalizeDeg(Math.atan2(y, x) * Astronomy.RAD2DEG);
  return normalizeDeg(tropicalAsc - ayanamsaDeg);
}

function getNavamsaRashiIndex(siderealLon: number): number {
  const rashiIndex = Math.floor(siderealLon / 30);
  const degInSign = siderealLon % 30;
  const padaInSign = Math.min(8, Math.floor(degInSign / (30 / 9))); // 0..8
  // Fire (0,4,8) -> start 0 (Aries)
  // Earth (1,5,9) -> start 9 (Capricorn)
  // Air (2,6,10) -> start 6 (Libra)
  // Water (3,7,11) -> start 3 (Cancer)
  const mod = rashiIndex % 4;
  const startSign = mod === 0 ? 0 : mod === 1 ? 9 : mod === 2 ? 6 : 3;
  return (startSign + padaInSign) % 12;
}

function getDignity(id: GrahaId, rashiIndex: number): DignityState {
  if (EXALTATION_SIGN[id] === rashiIndex) return 'उच्च';
  if (DEBILITATION_SIGN[id] === rashiIndex) return 'नीच';
  if (OWN_SIGNS[id].includes(rashiIndex)) return 'स्वराशि';

  const signLord = RASHIS[rashiIndex].lordId;
  if (FRIENDS[id].includes(signLord)) return 'मित्र राशि';
  if (ENEMIES[id].includes(signLord)) return 'शत्रु राशि';
  return 'सम राशि';
}

function addDaysToIso(startDate: Date, days: number): Date {
  return new Date(startDate.getTime() + days * 86400000);
}

function formatDateIso(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getVarnaFromRashi(rashiIndex: number): string {
  // Water (3,7,11) -> ब्राह्मण; Fire (0,4,8) -> क्षत्रिय; Earth (1,5,9) -> वैश्य; Air (2,6,10) -> शूद्र
  const m = rashiIndex % 4;
  if (m === 3) return 'ब्राह्मण';
  if (m === 0) return 'क्षत्रिय';
  if (m === 1) return 'वैश्य';
  return 'शूद्र';
}

function getPayaFromMoonHouse(moonHouse: number): string {
  if ([1, 6, 11].includes(moonHouse)) return 'स्वर्ण (सोना)';
  if ([2, 5, 9].includes(moonHouse)) return 'रजत (चाँदी)';
  if ([3, 7, 10].includes(moonHouse)) return 'ताम्र (ताँबा)';
  return 'लौह (लोहा)';
}

function getAspectedHouses(planetId: GrahaId, fromHouse: number): number[] {
  const wrap = (h: number) => ((h - 1) % 12) + 1;
  const targets = [wrap(fromHouse + 6)]; // 7th aspect common to all
  if (planetId === 'Mangal') {
    targets.push(wrap(fromHouse + 3), wrap(fromHouse + 7)); // 4th & 8th
  } else if (planetId === 'Guru' || planetId === 'Rahu' || planetId === 'Ketu') {
    targets.push(wrap(fromHouse + 4), wrap(fromHouse + 8)); // 5th & 9th
  } else if (planetId === 'Shani') {
    targets.push(wrap(fromHouse + 2), wrap(fromHouse + 9)); // 3rd & 10th
  }
  return targets;
}

function buildHouseAnalyses(
  lagnaRashiIndex: number,
  planets: PlanetPosition[],
  bhavaCusps?: number[]
): HouseAnalysis[] {
  const planetById = new Map(planets.map((p) => [p.id, p]));
  const analyses: HouseAnalysis[] = [];

  for (let h = 1; h <= 12; h++) {
    const signIndex = (lagnaRashiIndex + h - 1) % 12;
    const rashi = RASHIS[signIndex];
    const lordPlanet = planetById.get(rashi.lordId)!;
    const occupants = planets.filter((p) => p.house === h);
    const cuspLongitude =
      bhavaCusps && bhavaCusps.length === 12
        ? normalizeDeg(bhavaCusps[h - 1])
        : signIndex * 30;

    // Find aspects falling on this house
    const aspectsFrom: string[] = [];
    for (const p of planets) {
      if (p.house === h) continue;
      const aspected = getAspectedHouses(p.id, p.house);
      if (aspected.includes(h)) {
        aspectsFrom.push(p.nameHi);
      }
    }

    const beneficOccupants = occupants.filter((p) =>
      ['Guru', 'Shukra', 'Chandra', 'Budha'].includes(p.id)
    );
    const maleficOccupants = occupants.filter((p) =>
      ['Shani', 'Rahu', 'Ketu', 'Mangal'].includes(p.id)
    );
    const isLordStrong =
      ['उच्च', 'स्वराशि', 'मित्र राशि'].includes(lordPlanet.dignity) &&
      ![6, 8, 12].includes(lordPlanet.house);

    let strengthLabel: 'प्रबल' | 'संतुलित' | 'प्रयास साध्य' = 'संतुलित';
    if (isLordStrong || beneficOccupants.length > maleficOccupants.length) {
      strengthLabel = 'प्रबल';
    } else if (
      lordPlanet.dignity === 'नीच' ||
      ([6, 8, 12].includes(lordPlanet.house) && ![6, 8, 12].includes(h)) ||
      (maleficOccupants.length >= 2 && beneficOccupants.length === 0)
    ) {
      strengthLabel = 'प्रयास साध्य';
    }

    const occNames = occupants.map((o) => `${o.nameHi} (${o.dignity})`).join(', ');
    const aspectText =
      aspectsFrom.length > 0
        ? `इस भाव पर ${aspectsFrom.join(', ')} की दृष्टि पड़ रही है। `
        : '';

    const lordLocationText = `इस भाव में ${rashi.nameHi} राशि है, जिसके स्वामी ${rashi.lordHi} कुंडली के ${lordPlanet.house}वें भाव (${lordPlanet.rashiNameHi} राशि, ${lordPlanet.dignity}) में स्थित हैं। `;

    const occText =
      occupants.length > 0
        ? `यहाँ ${occNames} विराजमान हैं। `
        : `इस भाव में कोई ग्रह स्थित नहीं है, अतः इस भाव का फल मुख्यतः भावेश ${rashi.lordHi} और दृष्टियों से तय होगा। `;

    const domainNuance = getHouseMeaningHindi(h, lordPlanet.house, occupants, aspectsFrom);

    analyses.push({
      houseNumber: h,
      bhavaNameHi: BHAVA_TITLES[h],
      signIndex,
      signNameHi: rashi.nameHi,
      cuspLongitude: Number(cuspLongitude.toFixed(4)),
      lordId: rashi.lordId,
      lordNameHi: rashi.lordHi,
      lordPlacedHouse: lordPlanet.house,
      occupants,
      aspectsFrom,
      summaryHi: `${lordLocationText}${occText}${aspectText}${domainNuance}`,
      strengthLabel,
    });
  }

  return analyses;
}

function getHouseMeaningHindi(
  house: number,
  lordHouse: number,
  occupants: PlanetPosition[],
  aspects: string[]
): string {
  const hasGuruAspectOrOcc =
    occupants.some((p) => p.id === 'Guru') || aspects.includes('गुरु');
  const hasShaniImpact =
    occupants.some((p) => p.id === 'Shani') || aspects.includes('शनि');

  switch (house) {
    case 1:
      return `यह भाव आपके व्यक्तित्व, स्वास्थ्य और जीवन की दिशा दर्शाता है। ${
        hasGuruAspectOrOcc
          ? 'गुरु का प्रभाव व्यक्तित्व में विवेक, शालीनता और आत्मविश्वास बढ़ाता है।'
          : 'आत्मबल और स्पष्ट निर्णय क्षमता आपकी मुख्य शक्ति रहेंगे।'
      }`;
    case 2:
      return `संचित धन, वाणी और पारिवारिक संस्कार यहाँ से देखे जाते हैं। ${
        [2, 5, 9, 11].includes(lordHouse)
          ? 'धनेश का शुभ भाव में होना आर्थिक स्थिरता और मधुर वाणी में सहायक है।'
          : 'नियमित बचत और संयमित वाणी से पारिवारिक सुख व आर्थिक स्थिति मजबूत होगी।'
      }`;
    case 3:
      return `यह साहस, मेहनत, संवाद और छोटे भाई-बहनों का भाव है। ${
        occupants.some((p) => p.id === 'Mangal' || p.id === 'Surya')
          ? 'यहाँ तेजस्वी ग्रह होने से पराक्रम और पहल करने की क्षमता प्रबल रहती है।'
          : 'निरंतर प्रयास और संचार कौशल से आप कठिन लक्ष्यों को भी प्राप्त कर सकते हैं।'
      }`;
    case 4:
      return `माता, मन की शांति, घर और वाहन सुख का विचार चतुर्थ भाव से होता है। ${
        [1, 4, 7, 10, 9].includes(lordHouse)
          ? 'चतुर्थेश की स्थिति भूमि-भवन और पारिवारिक सुख के लिए अनुकूल संकेत देती है।'
          : 'जीवन में स्थायी संपत्ति और मानसिक शांति बनाने के लिए धैर्यपूर्वक प्रयास लाभदायक रहेगा।'
      }`;
    case 5:
      return `बुद्धि, संतान, रचनात्मकता और पूर्व पुण्य का संबंध पंचम भाव से है। ${
        hasGuruAspectOrOcc
          ? 'गुरु का संबंध उच्च ज्ञान, निर्णय क्षमता और संतान पक्ष से शुभ फल देता है।'
          : 'योजनाबद्ध अध्ययन और रचनात्मक सोच से सफलता के अवसर बढ़ते हैं।'
      }`;
    case 6:
      return `प्रतिस्पर्धा, सेवा कार्य, ऋण और स्वास्थ्य संबंधी सावधानियों का यह भाव है। ${
        hasShaniImpact || occupants.some((p) => p.id === 'Mangal')
          ? 'परिश्रम और अनुशासन से आप विरोधियों व चुनौतियों पर विजय प्राप्त करने में सक्षम हैं।'
          : 'संतुलित दिनचर्या और समय प्रबंधन से स्वास्थ्य व कार्यक्षेत्र सुगम बना रहेगा।'
      }`;
    case 7:
      return `जीवनसाथी, विवाह और व्यावसायिक साझेदारी इस भाव के मुख्य विषय हैं। ${
        hasGuruAspectOrOcc
          ? 'गुरु की शुभता वैवाहिक जीवन में समझदारी और तालमेल बढ़ाने में मददगार होती है।'
          : 'परस्पर संवाद और विश्वास से वैवाहिक एवं साझेदारी संबंध मधुर रहेंगे।'
      }`;
    case 8:
      return `अष्टम भाव गूढ़ ज्ञान, शोध, अचानक बदलाव और दीर्घायु का प्रतीक है। ${
        [1, 5, 9].includes(lordHouse)
          ? 'अनुसंधान, ज्योतिष या गहन विश्लेषण वाले क्षेत्रों में रुचि और गहराई मिल सकती है।'
          : 'आर्थिक लेन-देन और स्वास्थ्य के प्रति सजग रहना अनावश्यक उतार-चढ़ाव से बचाता है।'
      }`;
    case 9:
      return `भाग्य, धर्म, पिता, गुरु और लंबी यात्राएँ नवम भाव से देखी जाती हैं। ${
        [1, 4, 5, 9, 10, 11].includes(lordHouse)
          ? 'भाग्येश की स्थिति जीवन के महत्वपूर्ण मोड़ों पर सही मार्गदर्शन और सहयोग दिलाती है।'
          : 'सकारात्मक दृष्टिकोण, बड़ों का सम्मान और निरंतर कर्म से भाग्योदय होता है।'
      }`;
    case 10:
      return `कर्म, आजीविका, पद-प्रतिष्ठा और सामाजिक सम्मान का प्रमुख भाव है। ${
        [1, 4, 5, 9, 10, 11].includes(lordHouse)
          ? 'दशमेश की स्थिति कार्यक्षेत्र में निरंतर उन्नति और नेतृत्व क्षमता प्रदान करती है।'
          : 'धैर्य, कौशल विकास और अनुशासित कार्यशैली से करियर में ठोस पहचान बनेगी।'
      }`;
    case 11:
      return `आय, लाभ, बड़े भाई-बहन और मित्र नेटवर्क एकादश भाव से जुड़ते हैं। ${
        occupants.length > 0 || [1, 2, 5, 9, 10, 11].includes(lordHouse)
          ? 'लाभेश का सहयोग आय के विविध स्रोत और सामाजिक संपर्क मजबूत करता है।'
          : 'सही संगति और दीर्घकालिक निवेश से आर्थिक लाभ क्रमिक रूप से बढ़ता है।'
      }`;
    default:
      return `व्यय, विदेश संपर्क, आध्यात्मिकता और निद्रा का विचार द्वादश भाव से होता है। ${
        hasGuruAspectOrOcc
          ? 'खर्च शुभ कार्यों, यात्रा या ज्ञान अर्जन में होने से मानसिक संतोष बना रहता है।'
          : 'बजट नियंत्रण और नियमित विश्राम आपके जीवन में संतुलन बनाए रखेगा।'
      }`;
  }
}

function calculateVimshottariDasha(
  moonSiderealLon: number,
  birthUtc: Date,
  now: Date
): {
  mahadashas: MahadashaPeriod[];
  currentMahadasha: MahadashaPeriod | null;
  currentAntardasha: AntardashaPeriod | null;
} {
  const nakshatraSpan = 360 / 27; // 13.333333... deg
  const nakIdx = Math.floor(moonSiderealLon / nakshatraSpan);
  const posInNak = moonSiderealLon - nakIdx * nakshatraSpan;
  const fractionRemaining = 1 - posInNak / nakshatraSpan;

  const startLordId = NAKSHATRAS[nakIdx].lordId;
  const startOrderIdx = VIMSHOTTARI_ORDER.findIndex((x) => x.id === startLordId);

  const DAYS_PER_YEAR = 365.2425;
  const mahadashas: MahadashaPeriod[] = [];
  let cursorDate = new Date(birthUtc.getTime());
  let currentMahadasha: MahadashaPeriod | null = null;
  let currentAntardasha: AntardashaPeriod | null = null;

  // Generate 1 full 120-year cycle (9 Mahadashas) + 1 extra if needed to cover 100+ years
  for (let i = 0; i < 9; i++) {
    const seq = VIMSHOTTARI_ORDER[(startOrderIdx + i) % 9];
    const effectiveYears = i === 0 ? seq.years * fractionRemaining : seq.years;
    const mStart = new Date(cursorDate.getTime());
    const mEnd = addDaysToIso(mStart, effectiveYears * DAYS_PER_YEAR);
    const isMCurrent = now >= mStart && now < mEnd;

    // Antardashas within this Mahadasha
    // Note: For the very first partial Mahadasha at birth, calculate full theoretical MD dates backwards from mEnd so Antardasha slices match exact birth balance!
    const fullMStart =
      i === 0
        ? addDaysToIso(mEnd, -(seq.years * DAYS_PER_YEAR))
        : mStart;

    const antardashas: AntardashaPeriod[] = [];
    let adCursor = new Date(fullMStart.getTime());
    const mdStartOrderIdx = VIMSHOTTARI_ORDER.findIndex((x) => x.id === seq.id);

    for (let j = 0; j < 9; j++) {
      const adSeq = VIMSHOTTARI_ORDER[(mdStartOrderIdx + j) % 9];
      const adYears = (seq.years * adSeq.years) / 120.0;
      const adStart = new Date(adCursor.getTime());
      const adEnd = addDaysToIso(adStart, adYears * DAYS_PER_YEAR);
      adCursor = adEnd;

      // Skip Antardashas that ended completely before birth
      if (adEnd <= birthUtc) continue;

      const clampedStart = adStart < birthUtc ? birthUtc : adStart;
      const isAdCurrent = now >= clampedStart && now < adEnd;

      const adObj: AntardashaPeriod = {
        lordId: adSeq.id,
        lordNameHi: GRAHA_META[adSeq.id].nameHi,
        startDate: formatDateIso(clampedStart),
        endDate: formatDateIso(adEnd),
        durationMonths: Number((adYears * 12).toFixed(1)),
        isCurrent: isAdCurrent,
      };
      antardashas.push(adObj);
      if (isAdCurrent) {
        currentAntardasha = adObj;
      }
    }

    const mdObj: MahadashaPeriod = {
      lordId: seq.id,
      lordNameHi: GRAHA_META[seq.id].nameHi,
      yearsTotal: seq.years,
      startDate: formatDateIso(mStart),
      endDate: formatDateIso(mEnd),
      isCurrent: isMCurrent,
      antardashas,
    };
    mahadashas.push(mdObj);
    if (isMCurrent) {
      currentMahadasha = mdObj;
    }

    cursorDate = mEnd;
  }

  return { mahadashas, currentMahadasha, currentAntardasha };
}

function isOnArc(lon: number, start: number, end: number): boolean {
  const a = normalizeDeg(lon);
  const s = normalizeDeg(start);
  const e = normalizeDeg(end);
  if (s <= e) {
    return a >= s && a <= e;
  }
  return a >= s || a <= e;
}

const KAALSARP_NAMES: Record<number, string> = {
  1: 'अनंत कालसर्प योग',
  2: 'कुलिक कालसर्प योग',
  3: 'वासुकि कालसर्प योग',
  4: 'शंखपाल कालसर्प योग',
  5: 'पद्म कालसर्प योग',
  6: 'महापद्म कालसर्प योग',
  7: 'तक्षक कालसर्प योग',
  8: 'कर्कोटक कालसर्प योग',
  9: 'शंखचूड़ कालसर्प योग',
  10: 'घातक कालसर्प योग',
  11: 'विषधर कालसर्प योग',
  12: 'शेषनाग कालसर्प योग',
};

function analyzeYogasAndDoshas(
  lagnaRashiIndex: number,
  planets: PlanetPosition[]
): YogaDoshaItem[] {
  const getP = (id: GrahaId) => planets.find((p) => p.id === id)!;
  const surya = getP('Surya');
  const chandra = getP('Chandra');
  const mangal = getP('Mangal');
  const budha = getP('Budha');
  const guru = getP('Guru');
  const shukra = getP('Shukra');
  const shani = getP('Shani');
  const rahu = getP('Rahu');
  const ketu = getP('Ketu');

  const items: YogaDoshaItem[] = [];

  // 1. Manglik Dosha (Kuja Dosha)
  const manglikHouses = [1, 2, 4, 7, 8, 12];
  const isMangalLagna = manglikHouses.includes(mangal.house);
  const moonHouseFromMoon = ((mangal.rashiIndex - chandra.rashiIndex + 12) % 12) + 1;
  const isMangalChandra = manglikHouses.includes(moonHouseFromMoon);

  let manglikCancelled = false;
  let cancelReason = '';
  if (isMangalLagna) {
    if (['उच्च', 'स्वराशि'].includes(mangal.dignity)) {
      manglikCancelled = true;
      cancelReason = `मंगल अपनी ${mangal.dignity} (${mangal.rashiNameHi}) में होने से दोष का प्रभाव काफी शांत हो जाता है।`;
    } else if (
      guru.house === mangal.house ||
      getAspectedHouses('Guru', guru.house).includes(mangal.house)
    ) {
      manglikCancelled = true;
      cancelReason = 'मंगल पर देवगुरु बृहस्पति की शुभ दृष्टि या युति होने से मांगलिक दोष का परिहार हो रहा है।';
    }
  }

  items.push({
    id: 'manglik-dosha',
    titleHi: 'मांगलिक दोष (मंगल दोष)',
    category: 'दोष',
    present: isMangalLagna,
    statusLabelHi: isMangalLagna
      ? manglikCancelled
        ? 'आंशिक / परिहार युक्त मांगलिक'
        : 'मांगलिक दोष उपस्थित'
      : 'मांगलिक दोष नहीं है',
    severityOrStrengthHi: isMangalLagna
      ? manglikCancelled
        ? 'सौम्य प्रभाव'
        : 'प्रभावी'
      : 'दोष मुक्त',
    explanationHi: isMangalLagna
      ? `कुंडली में मंगल ${mangal.house}वें भाव (${mangal.rashiNameHi} राशि) में स्थित हैं${
          isMangalChandra ? ` तथा चंद्र कुंडली से भी ${moonHouseFromMoon}वें भाव में हैं` : ''
        }। वैदिक ज्योतिष में 1, 2, 4, 7, 8 या 12वें भाव में मंगल होने से मांगलिक योग बनता है। ${cancelReason}`
      : `मंगल कुंडली के ${mangal.house}वें भाव में स्थित हैं (1, 2, 4, 7, 8, 12 में नहीं), इसलिए लग्न से मांगलिक दोष नहीं बनता है।${
          isMangalChandra ? ` (नोट: चंद्र कुंडली से मंगल ${moonHouseFromMoon}वें भाव में हैं, जिसका प्रभाव अत्यंत सामान्य रहता है।)` : ''
        }`,
    remedyOrGuidanceHi: isMangalLagna
      ? 'विवाह से पूर्व कुंडली मिलान अवश्य कराएँ। मंगलवार को हनुमान चालीसा का पाठ व क्रोध पर संयम शुभ फल देता है।'
      : 'मंगल ग्रह से संबंधित किसी विशेष दोष निवारण की आवश्यकता नहीं है।',
  });

  // 2. Kaal Sarp Yog
  const classical7 = [surya, chandra, mangal, budha, guru, shukra, shani];
  const allRahuToKetu = classical7.every((p) =>
    isOnArc(p.longitude, rahu.longitude, ketu.longitude)
  );
  const allKetuToRahu = classical7.every((p) =>
    isOnArc(p.longitude, ketu.longitude, rahu.longitude)
  );
  const hasKaalSarp = allRahuToKetu || allKetuToRahu;
  const ksName = KAALSARP_NAMES[rahu.house] || 'कालसर्प योग';

  items.push({
    id: 'kaalsarp-yog',
    titleHi: hasKaalSarp ? ksName : 'कालसर्प योग',
    category: 'दोष',
    present: hasKaalSarp,
    statusLabelHi: hasKaalSarp ? `${ksName} उपस्थित` : 'कालसर्प योग नहीं है',
    severityOrStrengthHi: hasKaalSarp ? 'प्रभावी' : 'दोष मुक्त',
    explanationHi: hasKaalSarp
      ? `कुंडली में सभी सातों ग्रह (सूर्य से शनि तक) राहु (${rahu.house}वाँ भाव) और केतु (${ketu.house}वाँ भाव) के मध्य एक ही अक्ष पर आ गए हैं। राहु ${rahu.house}वें भाव में होने से यह "${ksName}" कहलाता है।`
      : `सूर्य से शनि के मध्य के सभी ग्रह राहु-केतु अक्ष के एक ही तरफ सीमित नहीं हैं, इसलिए आपकी कुंडली में कालसर्प योग नहीं बन रहा है।`,
    remedyOrGuidanceHi: hasKaalSarp
      ? 'जीवन में धैर्य और निरंतरता बनाए रखें। शिव आराधना, महामृत्युंजय मंत्र जाप तथा राहु-केतु शांति इस योग के संघर्ष को कम कर सकारात्मक परिणाम देती है।'
      : 'राहु-केतु के इस योग की कोई बाधा आपकी कुंडली में नहीं है।',
  });

  // 3. Gajakesari Yog (Guru in Kendra 1,4,7,10 from Chandra)
  const guruFromMoon = ((guru.rashiIndex - chandra.rashiIndex + 12) % 12) + 1;
  const hasGajakesari = [1, 4, 7, 10].includes(guruFromMoon);
  items.push({
    id: 'gajakesari-yog',
    titleHi: 'गजकेसरी राजयोग',
    category: 'राजयोग',
    present: hasGajakesari,
    statusLabelHi: hasGajakesari ? 'शुभ गजकेसरी योग उपस्थित' : 'अनुपस्थित',
    severityOrStrengthHi: hasGajakesari
      ? ['उच्च', 'स्वराशि', 'मित्र राशि'].includes(guru.dignity)
        ? 'अत्यंत प्रबल'
        : 'शुभ'
      : 'सामान्य',
    explanationHi: hasGajakesari
      ? `देवगुरु बृहस्पति चंद्रमा से केंद्र (${guruFromMoon}वें भाव) में स्थित हैं। यह अत्यंत शुभ राजयोग माना जाता है जो व्यक्ति को बुद्धि, मान-सम्मान, नेतृत्व गुण और आर्थिक समृद्धि प्रदान करता है।`
      : `चंद्रमा से गुरु ${guruFromMoon}वें भाव में हैं (केंद्र 1, 4, 7, 10 में नहीं), अतः यह विशिष्ट योग नहीं बन रहा है।`,
    remedyOrGuidanceHi: hasGajakesari
      ? 'ज्ञान, शिक्षा, सलाहकार या प्रबंधन से जुड़े कार्यों में यह योग आपको विशेष ऊँचाई दिला सकता है।'
      : 'बृहस्पतिवार को गुरुजनों का सम्मान व ज्ञान अर्जन से गुरु का शुभ बल बढ़ता है।',
  });

  // 4. Budhaditya Yog (Surya + Budha in same sign)
  const hasBudhaditya = surya.rashiIndex === budha.rashiIndex;
  items.push({
    id: 'budhaditya-yog',
    titleHi: 'बुधादित्य योग',
    category: 'शुभ योग',
    present: hasBudhaditya,
    statusLabelHi: hasBudhaditya
      ? budha.isCombust
        ? 'उपस्थित (बुध अस्त अवस्था)'
        : 'प्रबल बुधादित्य योग उपस्थित'
      : 'अनुपस्थित',
    severityOrStrengthHi: hasBudhaditya ? (budha.isCombust ? 'मध्यम' : 'प्रबल') : 'सामान्य',
    explanationHi: hasBudhaditya
      ? `सूर्य और बुध एक साथ ${surya.rashiNameHi} राशि (${surya.house}वें भाव) में स्थित हैं। यह योग प्रखर बुद्धि, संवाद कौशल, विश्लेषण क्षमता और प्रशासनिक सफलता का सूचक है।`
      : `सूर्य (${surya.rashiNameHi}) और बुध (${budha.rashiNameHi}) अलग-अलग राशियों में हैं।`,
    remedyOrGuidanceHi: hasBudhaditya
      ? 'बौद्धिक कार्यों, लेखन, व्यापार, तकनीक या प्रशासन में आप शीघ्र निर्णय लेकर आगे बढ़ सकते हैं।'
      : 'सूर्य और बुध दोनों के अपने-अपने भावों में अलग शुभ प्रभाव मिलेंगे।',
  });

  // 5. Pancha Mahapurusha Yoga
  const mahapurushaList: {
    name: string;
    planet: PlanetPosition;
  }[] = [
    { name: 'रुचक राजयोग (मंगल)', planet: mangal },
    { name: 'भद्र राजयोग (बुध)', planet: budha },
    { name: 'हंस राजयोग (गुरु)', planet: guru },
    { name: 'मालव्य राजयोग (शुक्र)', planet: shukra },
    { name: 'शश राजयोग (शनि)', planet: shani },
  ];

  const activeMahapurusha = mahapurushaList.filter(
    (m) =>
      [1, 4, 7, 10].includes(m.planet.house) &&
      ['उच्च', 'स्वराशि'].includes(m.planet.dignity)
  );

  items.push({
    id: 'pancha-mahapurusha',
    titleHi:
      activeMahapurusha.length > 0
        ? `पंच महापुरुष योग: ${activeMahapurusha.map((x) => x.name).join(', ')}`
        : 'पंच महापुरुष राजयोग',
    category: 'राजयोग',
    present: activeMahapurusha.length > 0,
    statusLabelHi:
      activeMahapurusha.length > 0 ? 'विशिष्ट राजयोग उपस्थित' : 'अनुपस्थित',
    severityOrStrengthHi: activeMahapurusha.length > 0 ? 'अत्यंत श्रेष्ठ' : 'सामान्य',
    explanationHi:
      activeMahapurusha.length > 0
        ? `${activeMahapurusha
            .map((x) => `${x.planet.nameHi} (${x.planet.house}वें भाव में ${x.planet.dignity})`)
            .join(' तथा ')} केंद्र भाव में स्थित हैं। वैदिक शास्त्रों में इसे उच्च सफलता, प्रतिष्ठा और दीर्घकालीन सुख देने वाला दुर्लभ राजयोग माना गया है।`
        : 'मंगल, बुध, गुरु, शुक्र या शनि में से कोई भी ग्रह एक साथ केंद्र भाव (1, 4, 7, 10) और अपनी स्व/उच्च राशि में नहीं है।',
    remedyOrGuidanceHi:
      activeMahapurusha.length > 0
        ? 'इस ग्रह की महादशा या अंतर्दशा में जीवन में बड़े सकारात्मक परिवर्तन व पदोन्नति के योग बनते हैं।'
        : 'अन्य केंद्र-त्रिकोण संबंधों से राजयोग व सफलता प्राप्त होती है।',
  });

  // 6. Kendra-Trikona Rajyog (Lord of Kendra & Lord of Trikona conjunct or exchanging)
  const getLordOfHouse = (h: number) => {
    const signIdx = (lagnaRashiIndex + h - 1) % 12;
    return getP(RASHIS[signIdx].lordId);
  };
  const kendraLords = [1, 4, 7, 10].map((h) => ({ h, p: getLordOfHouse(h) }));
  const trikonaLords = [1, 5, 9].map((h) => ({ h, p: getLordOfHouse(h) }));
  const ktPairs: string[] = [];
  for (const k of kendraLords) {
    for (const t of trikonaLords) {
      if (k.p.id === t.p.id) continue; // Yogakaraka single planet handled implicitly
      if (k.p.house === t.p.house) {
        ktPairs.push(`${k.h}वें व ${t.h}वें भाव के स्वामी (${k.p.nameHi} + ${t.p.nameHi}) की ${k.p.house}वें भाव में युति`);
      }
    }
  }
  const uniqueKt = Array.from(new Set(ktPairs));
  items.push({
    id: 'kendra-trikona-rajyog',
    titleHi: 'केंद्र-त्रिकोण राजयोग',
    category: 'राजयोग',
    present: uniqueKt.length > 0,
    statusLabelHi: uniqueKt.length > 0 ? 'राजयोग उपस्थित' : 'अनुपस्थित',
    severityOrStrengthHi: uniqueKt.length > 0 ? 'शुभ राजयोग' : 'सामान्य',
    explanationHi:
      uniqueKt.length > 0
        ? `आपकी कुंडली में ${uniqueKt.slice(0, 2).join(' तथा ')} बन रही है। केंद्र (विष्णु स्थान) और त्रिकोण (लक्ष्मी स्थान) के स्वामियों का संबंध कार्यसिद्धि और समृद्धि लाता है।`
        : 'केंद्र और त्रिकोण भावों के स्वामियों की सीधी युति नहीं बन रही है।',
    remedyOrGuidanceHi:
      uniqueKt.length > 0
        ? 'इन दोनों ग्रहों की दशा-अंतर्दशा में करियर और आर्थिक उन्नति के श्रेष्ठ अवसर प्राप्त होते हैं।'
        : 'भावेशों की अपनी स्थिति और नवांश बल के अनुसार शुभ फल मिलते हैं।',
  });

  // 7. Chandra-Mangal Yoga (Chandra + Mangal conjunct)
  const hasChandraMangal = chandra.rashiIndex === mangal.rashiIndex;
  if (hasChandraMangal) {
    items.push({
      id: 'chandra-mangal-yog',
      titleHi: 'चंद्र-मंगल लक्ष्मी योग',
      category: 'शुभ योग',
      present: true,
      statusLabelHi: 'धन योग उपस्थित',
      severityOrStrengthHi: 'सक्रिय',
      explanationHi: `चंद्रमा और मंगल ${chandra.house}वें भाव (${chandra.rashiNameHi}) में एक साथ स्थित हैं। यह योग व्यापारिक सूझबूझ, साहस और स्वयं के प्रयासों से धन अर्जन की क्षमता देता है।`,
      remedyOrGuidanceHi: 'भावनाओं में बहकर जल्दबाज़ी में वित्तीय निर्णय लेने से बचें तो यह योग अत्यधिक लाभकारी रहेगा।',
    });
  }

  // 8. Guru Chandal / Grahan Check (only show clearly as awareness if present)
  const hasGuruChandal = guru.rashiIndex === rahu.rashiIndex || guru.rashiIndex === ketu.rashiIndex;
  if (hasGuruChandal) {
    items.push({
      id: 'guru-chandal-yog',
      titleHi: 'गुरु-चांडाल योग',
      category: 'अन्य योग',
      present: true,
      statusLabelHi: 'युति उपस्थित (सावधानी योग्य)',
      severityOrStrengthHi: 'मिश्रित',
      explanationHi: `गुरु और ${guru.rashiIndex === rahu.rashiIndex ? 'राहु' : 'केतु'} एक ही राशि (${guru.rashiNameHi}, ${guru.house}वाँ भाव) में स्थित हैं। यह व्यक्ति को अपरंपरागत सोच व शोध क्षमता देता है, किंतु कभी-कभी निर्णय में भ्रम या बड़े-बुजुर्गों से वैचारिक मतभेद दे सकता है।`,
      remedyOrGuidanceHi: 'किसी अनुभवी गुरु या मार्गदर्शक की सलाह लेकर महत्वपूर्ण निर्णय लेना और नैतिक मूल्यों पर टिके रहना अत्यंत लाभदायक है।',
    });
  }

  // 9. Vipreet Rajyog (6/8/12 lords in 6/8/12)
  const dusthanaLords = [6, 8, 12]
    .map((h) => ({ h, p: getLordOfHouse(h) }))
    .filter((x) => [6, 8, 12].includes(x.p.house) && x.p.house !== x.h);
  if (dusthanaLords.length > 0) {
    items.push({
      id: 'vipreet-rajyog',
      titleHi: 'विपरीत राजयोग',
      category: 'राजयोग',
      present: true,
      statusLabelHi: 'विपरीत राजयोग उपस्थित',
      severityOrStrengthHi: 'चुनौती के बाद सफलता',
      explanationHi: `${dusthanaLords
        .map((d) => `${d.h}वें भाव के स्वामी ${d.p.nameHi} (${d.p.house}वें भाव में)`)
        .join(', ')} स्थित हैं। यह योग शुरुआती संघर्ष के बाद अचानक बड़ी सफलता और विपरीत परिस्थितियों से उबरने की अद्भुत शक्ति देता है।`,
      remedyOrGuidanceHi: 'कठिन समय में धैर्य न खोएँ; आपकी कुंडली में बाधाओं को अवसर में बदलने की क्षमता विद्यमान है।',
    });
  }

  return items;
}

function buildLifeAreasAnalysis(
  ascendant: AscendantInfo,
  planets: PlanetPosition[],
  houses: HouseAnalysis[],
  yogas: YogaDoshaItem[]
): LifeAreaAnalysis[] {
  const getP = (id: GrahaId) => planets.find((p) => p.id === id)!;
  const h1 = houses[0];
  const h2 = houses[1];
  const h4 = houses[3];
  const h5 = houses[4];
  const h6 = houses[5];
  const h7 = houses[6];
  const h9 = houses[8];
  const h10 = houses[9];
  const h11 = houses[10];

  const guru = getP('Guru');
  const shukra = getP('Shukra');
  const budha = getP('Budha');
  const shani = getP('Shani');
  const chandra = getP('Chandra');
  const surya = getP('Surya');
  const mangal = getP('Mangal');

  const manglik = yogas.find((y) => y.id === 'manglik-dosha');

  const careerOutlook =
    h10.strengthLabel === 'प्रबल' || h9.strengthLabel === 'प्रबल'
      ? 'अत्यंत अनुकूल'
      : h10.strengthLabel === 'संतुलित'
      ? 'सकारात्मक'
      : 'धैर्य आवश्यक';

  const marriageOutlook =
    h7.strengthLabel === 'प्रबल' && !manglik?.present
      ? 'अत्यंत अनुकूल'
      : manglik?.present && manglik.statusLabelHi.includes('प्रभावी')
      ? 'संतुलित'
      : 'सकारात्मक';

  return [
    {
      id: 'career',
      titleHi: 'करियर एवं आजीविका',
      subtitleHi: 'दशम भाव, कर्मेश व सूर्य-शनि की स्थिति',
      keyHouseLabelHi: `दशम भाव (${h10.signNameHi}) · स्वामी ${h10.lordNameHi} (${h10.lordPlacedHouse}वाँ भाव)`,
      outlookLabelHi: careerOutlook,
      detailedAnalysisHi: `आपके कर्म भाव (दशम) में ${h10.signNameHi} राशि है और दशमेश ${h10.lordNameHi} कुंडली के ${h10.lordPlacedHouse}वें भाव में स्थित हैं। ${
        h10.occupants.length > 0
          ? `दशम भाव में ${h10.occupants.map((o) => o.nameHi).join(', ')} की उपस्थिति कार्यक्षेत्र में सक्रियता और महत्वाकांक्षा को बढ़ाती है।`
          : `दशम भाव पर ${h10.aspectsFrom.length > 0 ? h10.aspectsFrom.join(', ') + ' की दृष्टि' : 'भावेश की स्थिति'} आपके पेशेवर जीवन को दिशा देती है।`
      } ${
        [1, 5, 9, 10, 11].includes(h10.lordPlacedHouse)
          ? 'कर्मेश का शुभ भाव में बैठना नौकरी, प्रबंधन या स्वतंत्र व्यवसाय में निरंतर प्रगति और सम्मान दिलाने में सहायक है।'
          : 'करियर में स्थिरता पाने के लिए शुरुआती वर्षों में कौशल-निर्माण और धैर्य जरूरी होगा, जिसके बाद ठोस उन्नति मिलेगी।'
      } सूर्य (${surya.house}वाँ भाव) प्रशासनिक क्षमता और शनि (${shani.house}वाँ भाव) कार्य में निरंतरता दर्शाते हैं।`,
      keyStrengthsHi: [
        `कर्मेश ${h10.lordNameHi} की ${getP(h10.lordId).dignity} अवस्था`,
        budha.house === 10 || budha.house === 1 || budha.house === 5
          ? 'व्यापार, तकनीक और विश्लेषण में प्रखर बुद्धि'
          : 'व्यावहारिक अनुभव से क्रमशः उच्च पद की प्राप्ति',
        `नवांश कुंडली (D9) में दशमेश ${getP(h10.lordId).navamsaRashiNameHi} राशि में`,
      ],
      practicalAdviceHi:
        'अपने मुख्य कौशल में विशेषज्ञता बढ़ाएँ और महत्वपूर्ण प्रोजेक्ट्स को समयबद्ध अनुशासन के साथ पूरा करें।',
    },
    {
      id: 'marriage',
      titleHi: 'विवाह एवं दांपत्य जीवन',
      subtitleHi: 'सप्तम भाव, नवांश (D9) व शुक्र-गुरु का विश्लेषण',
      keyHouseLabelHi: `सप्तम भाव (${h7.signNameHi}) · स्वामी ${h7.lordNameHi} (${h7.lordPlacedHouse}वाँ भाव)`,
      outlookLabelHi: marriageOutlook,
      detailedAnalysisHi: `सप्तम भाव में ${h7.signNameHi} राशि है जिसके स्वामी ${h7.lordNameHi} ${h7.lordPlacedHouse}वें भाव में स्थित हैं। विवाह के नैसर्गिक कारक शुक्र ${shukra.house}वें भाव (${shukra.rashiNameHi}, ${shukra.dignity}) में तथा नवांश कुंडली में ${shukra.navamsaRashiNameHi} राशि में हैं। ${
        manglik?.present
          ? `कुंडली में मंगल ${mangal.house}वें भाव में होने से मांगलिक स्थिति बनती है, इसलिए गुण व मंगल मिलान पर ध्यान देना उत्तम रहेगा। `
          : 'सप्तम भाव पर क्रूर मांगलिक दोष का अभाव वैवाहिक सामंजस्य के लिए शुभ संकेत है। '
      }${
        guru.house === 7 || h7.aspectsFrom.includes('गुरु')
          ? 'देवगुरु बृहस्पति का संबंध जीवनसाथी में समझदारी, निष्ठा और पारिवारिक मर्यादा की भावना को प्रबल करता है।'
          : 'परस्पर सम्मान और खुले संवाद से दांपत्य जीवन सुखद और स्थायी बना रहेगा।'
      }`,
      keyStrengthsHi: [
        `नवांश लग्न: ${ascendant.navamsaRashiNameHi} · सप्तमेश ${h7.lordNameHi} की D9 स्थिति (${getP(h7.lordId).navamsaRashiNameHi})`,
        `प्रेम व सौहार्द के कारक शुक्र: ${shukra.dignity}`,
        manglik?.present ? 'मांगलिक विचार सहित सुयोग्य मिलान' : 'मांगलिक दोष से मुक्त कुंडली',
      ],
      practicalAdviceHi:
        'विवाह के निर्णय में जल्दबाज़ी न करें; भावनात्मक परिपक्वता और पारिवारिक मूल्यों की समानता को प्राथमिकता दें।',
    },
    {
      id: 'love',
      titleHi: 'प्रेम एवं संबंध',
      subtitleHi: 'पंचम भाव, चंद्रमा एवं शुक्र की भावनात्मक स्थिति',
      keyHouseLabelHi: `पंचम भाव (${h5.signNameHi}) · शुक्र (${shukra.rashiNameHi})`,
      outlookLabelHi:
        h5.strengthLabel === 'प्रबल' || ['उच्च', 'स्वराशि', 'मित्र राशि'].includes(shukra.dignity)
          ? 'अत्यंत अनुकूल'
          : 'सकारात्मक',
      detailedAnalysisHi: `प्रेम, आकर्षण और भावनात्मक जुड़ाव पंचम भाव (${h5.signNameHi}), चंद्रमा (${chandra.rashiNameHi}) और शुक्र (${shukra.rashiNameHi}) से देखे जाते हैं। पंचमेश ${h5.lordNameHi} का ${h5.lordPlacedHouse}वें भाव में होना दर्शाता है कि आप रिश्तों में ईमानदारी और गहराई चाहते हैं। ${
        h5.lordPlacedHouse === 7 || h7.lordPlacedHouse === 5
          ? 'पंचमेश और सप्तम भाव का संबंध प्रेम संबंध को विवाह में बदलने के मजबूत योग दर्शाता है।'
          : 'रिश्तों में धैर्य और स्पष्ट संवाद से गलतफहमियाँ दूर रहेंगी और भावनात्मक स्थिरता बढ़ेगी।'
      }`,
      keyStrengthsHi: [
        `चंद्र राशि (${chandra.rashiNameHi}) के अनुसार संवेदनशील व समर्पित स्वभाव`,
        `पंचमेश ${h5.lordNameHi} की ${getP(h5.lordId).dignity} स्थिति`,
      ],
      practicalAdviceHi:
        'अपनी अपेक्षाओं को साथी के सामने सरल और शांत तरीके से रखें; अनावश्यक संदेह से रिश्ते को बचाएँ।',
    },
    {
      id: 'wealth',
      titleHi: 'धन, संपत्ति एवं निवेश',
      subtitleHi: 'द्वितीय (धन), एकादश (लाभ) व गुरु की स्थिति',
      keyHouseLabelHi: `धन भाव (${h2.signNameHi}) · लाभ भाव (${h11.signNameHi})`,
      outlookLabelHi:
        h2.strengthLabel === 'प्रबल' || h11.strengthLabel === 'प्रबल'
          ? 'अत्यंत अनुकूल'
          : 'सकारात्मक',
      detailedAnalysisHi: `संचित धन के द्वितीय भाव के स्वामी ${h2.lordNameHi} (${h2.lordPlacedHouse}वें भाव) तथा आय के एकादश भाव के स्वामी ${h11.lordNameHi} (${h11.lordPlacedHouse}वें भाव) हैं। धन के कारक गुरु ${guru.house}वें भाव में ${guru.dignity} अवस्था में हैं। ${
        [1, 2, 4, 5, 9, 10, 11].includes(h11.lordPlacedHouse)
          ? 'लाभेश का शुभ स्थान में होना जीवन में आय के निरंतर और एकाधिक स्रोतों का संकेत देता है।'
          : 'आय होने के साथ-साथ व्यय नियंत्रण पर ध्यान देने से अच्छी बचत संभव होगी।'
      } चतुर्थ भाव (${h4.signNameHi}) भूमि, घर और स्थायी संपत्ति के निर्माण को दर्शाता है।`,
      keyStrengthsHi: [
        `धनेश ${h2.lordNameHi} व लाभेश ${h11.lordNameHi} की स्थिति`,
        `धन कारक गुरु का ${guru.house}वें भाव में प्रभाव`,
      ],
      practicalAdviceHi:
        'दीर्घकालिक सुरक्षित निवेश (भूमि, सोना या व्यवस्थित बचत) अपनाएँ और बिना सोचे जोखिम भरे लेन-देन से बचें।',
    },
    {
      id: 'education',
      titleHi: 'शिक्षा, बुद्धि एवं ज्ञान',
      subtitleHi: 'चतुर्थ-पंचम भाव, बुध एवं गुरु का संयोग',
      keyHouseLabelHi: `बुध (${budha.rashiNameHi}) · गुरु (${guru.rashiNameHi})`,
      outlookLabelHi:
        ['उच्च', 'स्वराशि', 'मित्र राशि'].includes(budha.dignity) || h5.strengthLabel === 'प्रबल'
          ? 'अत्यंत अनुकूल'
          : 'सकारात्मक',
      detailedAnalysisHi: `बौद्धिक क्षमता और शिक्षा का विश्लेषण चतुर्थ भाव (${h4.signNameHi}), पंचम भाव (${h5.signNameHi}), बुध (${budha.house}वाँ भाव, ${budha.dignity}) और गुरु (${guru.house}वाँ भाव) से किया जाता है। ${
        budha.isCombust
          ? 'बुध सूर्य के समीप होने से एकाग्रता बढ़ाने के लिए नियमित अभ्यास आवश्यक है, यद्यपि विश्लेषण शक्ति उत्तम रहती है।'
          : 'बुध की स्थिति स्मरण शक्ति, गणित, भाषा और तार्किक क्षमता में अच्छा सहयोग करती है।'
      } नवम भाव (${h9.signNameHi}) उच्च शिक्षा, शोध और प्रतियोगी परीक्षाओं में मार्गदर्शन को दर्शाता है।`,
      keyStrengthsHi: [
        `बुध (${budha.dignity}) से तार्किक एवं संचार कौशल`,
        `नवम भाव स्वामी ${h9.lordNameHi} उच्च शिक्षा के सूचक`,
      ],
      practicalAdviceHi:
        'पढ़ाई या नए कौशल सीखते समय निरंतर अभ्यास और लिखित नोट्स की आदत आपको प्रतिस्पर्धा में आगे रखेगी।',
    },
    {
      id: 'family',
      titleHi: 'परिवार, माता-पिता एवं सुख',
      subtitleHi: 'द्वितीय (कुटुंब), चतुर्थ (माता) व नवम (पिता) भाव',
      keyHouseLabelHi: `चतुर्थ भाव (${h4.signNameHi}) · कुटुंब (${h2.signNameHi})`,
      outlookLabelHi:
        h4.strengthLabel === 'प्रबल' && h2.strengthLabel !== 'प्रयास साध्य'
          ? 'अत्यंत अनुकूल'
          : 'संतुलित',
      detailedAnalysisHi: `परिवार और घरेलू माहौल द्वितीय भाव (${h2.signNameHi}) और चतुर्थ भाव (${h4.signNameHi}) से देखा जाता है। चतुर्थेश ${h4.lordNameHi} कुंडली के ${h4.lordPlacedHouse}वें भाव में स्थित हैं, जबकि मातृ कारक चंद्रमा ${chandra.house}वें भाव में और पितृ कारक सूर्य ${surya.house}वें भाव में हैं। परिवार के प्रति आपका कर्तव्यबोध मजबूत है और बड़ों के आशीर्वाद से कठिन समय में भी सहयोग प्राप्त होता है।`,
      keyStrengthsHi: [
        `चतुर्थेश ${h4.lordNameHi} व द्वितीयेश ${h2.lordNameHi} का पारिवारिक आधार`,
        'पारिवारिक जिम्मेदारियों को निभाने की स्वाभाविक क्षमता',
      ],
      practicalAdviceHi:
        'काम की व्यस्तता के बीच परिवार के साथ समय बिताएँ और छोटे मतभेदों को शांत संवाद से सुलझाएँ।',
    },
    {
      id: 'health',
      titleHi: 'स्वास्थ्य एवं जीवन ऊर्जा',
      subtitleHi: 'लग्न, लग्नेश, षष्ठ भाव व सूर्य-चंद्र बल',
      keyHouseLabelHi: `लग्न (${h1.signNameHi}) · लग्नेश ${h1.lordNameHi} (${h1.lordPlacedHouse}वाँ भाव)`,
      outlookLabelHi:
        h1.strengthLabel === 'प्रबल' && h6.strengthLabel !== 'प्रयास साध्य'
          ? 'सकारात्मक'
          : 'संतुलित',
      detailedAnalysisHi: `आपका लग्न ${h1.signNameHi} है और लग्नेश ${h1.lordNameHi} ${h1.lordPlacedHouse}वें भाव में (${getP(h1.lordId).dignity}) स्थित हैं। जीवन शक्ति के कारक सूर्य ${surya.house}वें भाव में और मन के कारक चंद्रमा ${chandra.house}वें भाव में हैं। ${
        h6.occupants.length > 0
          ? `षष्ठ भाव में ${h6.occupants.map((o) => o.nameHi).join(', ')} होने के कारण पाचन, तनाव या मौसमी बदलाव के प्रति नियमित सावधानी रखना लाभदायक रहेगा।`
          : 'षष्ठ भाव संतुलित रहने से सामान्य रोग प्रतिरोधक क्षमता अच्छी बनी रहती है।'
      } नियमित योग, प्राणायाम और समय पर भोजन-निद्रा आपके शारीरिक व मानसिक स्वास्थ्य को सुदृढ़ रखेंगे।`,
      keyStrengthsHi: [
        `लग्नेश ${h1.lordNameHi} की शारीरिक ऊर्जा (${getP(h1.lordId).dignity})`,
        `चंद्रमा (${chandra.rashiNameHi}) से मानसिक लचीलापन`,
      ],
      practicalAdviceHi:
        'तनाव से बचने के लिए सुबह की धूप, हल्का व्यायाम और पर्याप्त नींद को अपनी दैनिक दिनचर्या का हिस्सा बनाएँ।',
    },
  ];
}

export interface RawEphemerisBody {
  id: GrahaId;
  lon: number;
  speed: number;
}

function getFunctionalNature(
  planetId: GrahaId,
  lordshipHouses: number[]
): PlanetPosition['functionalNature'] {
  if (planetId === 'Rahu' || planetId === 'Ketu') {
    return 'सम';
  }
  const hasKendra = lordshipHouses.some((h) => [1, 4, 7, 10].includes(h));
  const hasTrikona = lordshipHouses.some((h) => [1, 5, 9].includes(h));
  const onlyDusthana =
    lordshipHouses.length > 0 && lordshipHouses.every((h) => [3, 6, 8, 12].includes(h));
  const hasMaraka = lordshipHouses.some((h) => [2, 7].includes(h));

  if (hasKendra && hasTrikona && !lordshipHouses.includes(1)) {
    return 'योगकारक';
  }
  if (hasTrikona) {
    return 'कारक / शुभ';
  }
  if (onlyDusthana || (hasMaraka && !hasTrikona && lordshipHouses.some((h) => [6, 8, 12].includes(h)))) {
    return 'मारक / संघर्षप्रद';
  }
  return 'सम';
}

function getBhavaChalitHouse(lon: number, ascSiderealLon: number, cusps?: number[]): number {
  if (cusps && cusps.length === 12) {
    // Sripati / House-midpoint Bhava Chalit: planet falls in house i if between midpoint(i-1,i) and midpoint(i,i+1)
    for (let i = 0; i < 12; i++) {
      const prev = cusps[(i + 11) % 12];
      const curr = cusps[i];
      const next = cusps[(i + 1) % 12];
      const spanPrev = normalizeDeg(curr - prev);
      const start = normalizeDeg(prev + spanPrev / 2);
      const spanNext = normalizeDeg(next - curr);
      const end = normalizeDeg(curr + spanNext / 2);
      const inArc = start <= end ? lon >= start && lon < end : lon >= start || lon < end;
      if (inArc) return i + 1;
    }
  }
  // Equal-house midpoint around Lagna degree (+-15 deg)
  const lagnaStart = normalizeDeg(ascSiderealLon - 15);
  const diff = normalizeDeg(lon - lagnaStart);
  return Math.min(12, Math.floor(diff / 30) + 1);
}

export function buildKundliFromEphemeris(params: {
  details: BirthDetails;
  birthUtc: Date;
  julianDayUT: number;
  ayanamsaDeg: number;
  ascSiderealLon: number;
  midheavenLon?: number;
  bhavaCusps?: number[];
  settings?: CalculationSettings;
  rawBodies: RawEphemerisBody[];
  engineName: string;
}): KundliResult {
  const {
    details,
    birthUtc,
    julianDayUT,
    ayanamsaDeg,
    ascSiderealLon: rawAscLon,
    midheavenLon: rawMcLon,
    bhavaCusps,
    settings,
    rawBodies,
    engineName,
  } = params;

  const effectiveSettings: CalculationSettings = settings ?? details.settings ?? {
    ayanamsa: 'LAHIRI',
    nodeType: 'MEAN',
    houseSystem: 'W',
  };

  const ascSiderealLon = normalizeDeg(rawAscLon);
  const ascRashiIndex = Math.floor(ascSiderealLon / 30);
  const ascDegInSign = ascSiderealLon % 30;
  const nakSpan = 360 / 27;
  const ascNakIdx = Math.floor(ascSiderealLon / nakSpan);
  const ascPada = Math.min(4, Math.floor((ascSiderealLon % nakSpan) / (nakSpan / 4)) + 1);
  const ascNavamsaIdx = getNavamsaRashiIndex(ascSiderealLon);
  const mcLon = normalizeDeg(rawMcLon ?? ascSiderealLon + 270);
  const mcRashiIdx = Math.floor(mcLon / 30);

  const ascendant: AscendantInfo = {
    longitude: ascSiderealLon,
    rashiIndex: ascRashiIndex,
    rashiNameHi: RASHIS[ascRashiIndex].nameHi,
    rashiLordHi: RASHIS[ascRashiIndex].lordHi,
    degreeInSign: ascDegInSign,
    degreeFormatted: formatDegMinSec(ascDegInSign),
    nakshatraNameHi: NAKSHATRAS[ascNakIdx].nameHi,
    nakshatraLordHi: NAKSHATRAS[ascNakIdx].lordHi,
    pada: ascPada,
    navamsaRashiIndex: ascNavamsaIdx,
    navamsaRashiNameHi: RASHIS[ascNavamsaIdx].nameHi,
    midheavenLongitude: mcLon,
    midheavenFormatted: formatDegMinSec(mcLon % 30),
    midheavenRashiNameHi: RASHIS[mcRashiIdx].nameHi,
  };

  // Precompute lordships by Lagna
  const lordshipMap = new Map<GrahaId, number[]>();
  for (let h = 1; h <= 12; h++) {
    const signIdx = (ascRashiIndex + h - 1) % 12;
    const lord = RASHIS[signIdx].lordId;
    const list = lordshipMap.get(lord) ?? [];
    list.push(h);
    lordshipMap.set(lord, list);
  }

  const sunLon = normalizeDeg(rawBodies.find((b) => b.id === 'Surya')?.lon ?? 0);

  const basePlanets: PlanetPosition[] = rawBodies.map(({ id, lon: rawLon, speed }) => {
    const lon = normalizeDeg(rawLon);
    const rashiIndex = Math.floor(lon / 30);
    const degInSign = lon % 30;
    const nakIdx = Math.floor(lon / nakSpan);
    const pada = Math.min(4, Math.floor((lon % nakSpan) / (nakSpan / 4)) + 1);
    const house = ((rashiIndex - ascRashiIndex + 12) % 12) + 1;
    const bhavaChalitHouse = getBhavaChalitHouse(lon, ascSiderealLon, bhavaCusps);
    const navamsaRashiIndex = getNavamsaRashiIndex(lon);
    const navamsaHouse = ((navamsaRashiIndex - ascNavamsaIdx + 12) % 12) + 1;
    const isRetrograde = id !== 'Surya' && id !== 'Chandra' && speed < 0;

    // Classical Surya Siddhanta / Parashari combustion orbs
    let angDiff = Math.abs(lon - sunLon);
    if (angDiff > 180) angDiff = 360 - angDiff;
    let isCombust = false;
    if (id === 'Chandra') isCombust = angDiff <= 12;
    else if (id === 'Mangal') isCombust = angDiff <= 17;
    else if (id === 'Budha') isCombust = angDiff <= (isRetrograde ? 12 : 14);
    else if (id === 'Guru') isCombust = angDiff <= 11;
    else if (id === 'Shukra') isCombust = angDiff <= (isRetrograde ? 8 : 10);
    else if (id === 'Shani') isCombust = angDiff <= 15;

    const meta = GRAHA_META[id];
    const rashiMeta = RASHIS[rashiIndex];
    const nakMeta = NAKSHATRAS[nakIdx];
    const lordshipHouses = lordshipMap.get(id) ?? [];

    return {
      id,
      nameHi: meta.nameHi,
      shortHi: meta.shortHi,
      nameEn: meta.nameEn,
      longitude: lon,
      rashiIndex,
      rashiNameHi: rashiMeta.nameHi,
      rashiLordHi: rashiMeta.lordHi,
      degreeInSign: degInSign,
      degreeFormatted: formatDegMinSec(degInSign),
      nakshatraIndex: nakIdx,
      nakshatraNameHi: nakMeta.nameHi,
      nakshatraLordHi: nakMeta.lordHi,
      pada,
      house,
      bhavaChalitHouse,
      navamsaRashiIndex,
      navamsaRashiNameHi: RASHIS[navamsaRashiIndex].nameHi,
      navamsaHouse,
      isRetrograde,
      isCombust,
      dignity: getDignity(id, rashiIndex),
      nature: meta.nature,
      functionalNature: getFunctionalNature(id, lordshipHouses),
      lordshipHouses,
      aspectsToHouses: getAspectedHouses(id, house),
      conjunctions: [],
      speedDegPerDay: Number(speed.toFixed(4)),
    };
  });

  const planets: PlanetPosition[] = basePlanets.map((p) => ({
    ...p,
    conjunctions: basePlanets
      .filter((other) => other.id !== p.id && other.rashiIndex === p.rashiIndex)
      .map((other) => other.nameHi),
  }));

  const moon = planets.find((p) => p.id === 'Chandra')!;
  const moonNak = NAKSHATRAS[moon.nakshatraIndex];
  const moonRashi = RASHIS[moon.rashiIndex];

  const avakahada: AvakahadaDetails = {
    lagna: ascendant.rashiNameHi,
    lagnaLord: ascendant.rashiLordHi,
    rashi: moon.rashiNameHi,
    rashiLord: moon.rashiLordHi,
    nakshatra: moon.nakshatraNameHi,
    nakshatraPada: moon.pada,
    nakshatraLord: moon.nakshatraLordHi,
    varna: getVarnaFromRashi(moon.rashiIndex),
    vashya: moonRashi.vashya,
    yoni: moonNak.yoni,
    gan: moonNak.gan,
    nadi: moonNak.nadi,
    tatva: moonRashi.tatva,
    paya: getPayaFromMoonHouse(moon.house),
    nameLetter: moonNak.letters[moon.pada - 1] || moonNak.letters[0],
  };

type SevenGraha = Exclude<GrahaId, 'Rahu' | 'Ketu'>;
type ContributorKey = SevenGraha | 'Lagna';

const ASHTAKVARGA_TABLES: Record<SevenGraha, Record<ContributorKey, number[]>> = {
  Surya: {
    Surya: [1, 2, 4, 7, 8, 9, 10, 11],
    Chandra: [3, 6, 10, 11],
    Mangal: [1, 2, 4, 7, 8, 9, 10, 11],
    Budha: [3, 5, 6, 9, 10, 11, 12],
    Guru: [5, 6, 9, 11],
    Shukra: [6, 7, 12],
    Shani: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [3, 4, 6, 10, 11, 12],
  },
  Chandra: {
    Surya: [3, 6, 7, 8, 10, 11],
    Chandra: [1, 3, 6, 7, 10, 11],
    Mangal: [2, 3, 5, 6, 9, 10, 11],
    Budha: [1, 3, 4, 5, 7, 8, 10, 11],
    Guru: [1, 4, 7, 8, 10, 11, 12],
    Shukra: [3, 4, 5, 7, 9, 10, 11],
    Shani: [3, 5, 6, 11],
    Lagna: [3, 6, 10, 11],
  },
  Mangal: {
    Surya: [3, 5, 6, 10, 11],
    Chandra: [3, 6, 11],
    Mangal: [1, 2, 4, 7, 8, 10, 11],
    Budha: [3, 5, 6, 11],
    Guru: [6, 10, 11, 12],
    Shukra: [6, 8, 11, 12],
    Shani: [1, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 3, 6, 10, 11],
  },
  Budha: {
    Surya: [5, 6, 9, 11, 12],
    Chandra: [2, 4, 6, 8, 10, 11],
    Mangal: [1, 2, 4, 7, 8, 9, 10, 11],
    Budha: [1, 3, 5, 6, 9, 10, 11, 12],
    Guru: [6, 8, 11, 12],
    Shukra: [1, 2, 3, 4, 5, 8, 9, 11],
    Shani: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  Guru: {
    Surya: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Chandra: [2, 5, 7, 9, 11],
    Mangal: [1, 2, 4, 7, 8, 10, 11],
    Budha: [1, 2, 4, 5, 6, 9, 10, 11],
    Guru: [1, 2, 3, 4, 7, 8, 10, 11],
    Shukra: [2, 5, 6, 9, 10, 11],
    Shani: [3, 5, 6, 12],
    Lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  Shukra: {
    Surya: [8, 11, 12],
    Chandra: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Mangal: [3, 5, 6, 9, 11, 12],
    Budha: [3, 5, 6, 9, 11],
    Guru: [5, 8, 9, 10, 11],
    Shukra: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Shani: [3, 4, 5, 8, 9, 10, 11],
    Lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  Shani: {
    Surya: [1, 2, 4, 7, 8, 10, 11],
    Chandra: [3, 6, 11],
    Mangal: [3, 5, 6, 10, 11, 12],
    Budha: [6, 8, 9, 10, 11, 12],
    Guru: [5, 6, 11, 12],
    Shukra: [6, 11, 12],
    Shani: [3, 5, 6, 11],
    Lagna: [1, 3, 4, 6, 10, 11],
  },
};

const CONTRIBUTOR_LIST: { key: ContributorKey; labelHi: string }[] = [
  { key: 'Surya', labelHi: 'सूर्य' },
  { key: 'Chandra', labelHi: 'चंद्र' },
  { key: 'Mangal', labelHi: 'मंगल' },
  { key: 'Budha', labelHi: 'बुध' },
  { key: 'Guru', labelHi: 'गुरु' },
  { key: 'Shukra', labelHi: 'शुक्र' },
  { key: 'Shani', labelHi: 'शनि' },
  { key: 'Lagna', labelHi: 'लग्न' },
];

const SEVEN_GRAHAS: SevenGraha[] = [
  'Surya',
  'Chandra',
  'Mangal',
  'Budha',
  'Guru',
  'Shukra',
  'Shani',
];

function calculateAshtakvarga(
  ascRashiIndex: number,
  planets: PlanetPosition[]
): AshtakvargaData {
  const rashiOfContributor: Record<ContributorKey, number> = {
    Surya: planets.find((p) => p.id === 'Surya')!.rashiIndex,
    Chandra: planets.find((p) => p.id === 'Chandra')!.rashiIndex,
    Mangal: planets.find((p) => p.id === 'Mangal')!.rashiIndex,
    Budha: planets.find((p) => p.id === 'Budha')!.rashiIndex,
    Guru: planets.find((p) => p.id === 'Guru')!.rashiIndex,
    Shukra: planets.find((p) => p.id === 'Shukra')!.rashiIndex,
    Shani: planets.find((p) => p.id === 'Shani')!.rashiIndex,
    Lagna: ascRashiIndex,
  };

  const sarvashtakvargaByRashi = Array<number>(12).fill(0);
  const bhinnashtakvarga: BhinnashtakvargaRow[] = [];

  for (const targetPlanet of SEVEN_GRAHAS) {
    const bindusByRashi = Array<number>(12).fill(0);
    const contributors: BhinnashtakvargaRow['contributors'] = [];

    for (const contrib of CONTRIBUTOR_LIST) {
      const marks = Array<number>(12).fill(0);
      const baseSign = rashiOfContributor[contrib.key];
      const auspiciousHouses = ASHTAKVARGA_TABLES[targetPlanet][contrib.key];

      for (const h of auspiciousHouses) {
        const targetSign = (baseSign + h - 1) % 12;
        marks[targetSign] = 1;
        bindusByRashi[targetSign] += 1;
      }

      contributors.push({
        contributorHi: contrib.labelHi,
        marks,
        total: auspiciousHouses.length,
      });
    }

    let totalBindus = 0;
    for (let r = 0; r < 12; r++) {
      totalBindus += bindusByRashi[r];
      sarvashtakvargaByRashi[r] += bindusByRashi[r];
    }

    bhinnashtakvarga.push({
      planetId: targetPlanet,
      planetNameHi: GRAHA_META[targetPlanet].nameHi,
      bindusByRashi,
      totalBindus,
      contributors,
    });
  }

  const sarvashtakvargaHouses: SarvashtakvargaSign[] = [];
  for (let h = 1; h <= 12; h++) {
    const rashiIndex = (ascRashiIndex + h - 1) % 12;
    const totalBindus = sarvashtakvargaByRashi[rashiIndex];
    const strengthLabel: SarvashtakvargaSign['strengthLabel'] =
      totalBindus >= 28 ? 'उत्तम' : totalBindus >= 25 ? 'संतुलित' : 'सावधानी';

    sarvashtakvargaHouses.push({
      rashiIndex,
      rashiNameHi: RASHIS[rashiIndex].nameHi,
      houseNumber: h,
      totalBindus,
      strengthLabel,
    });
  }

  const grandTotal = sarvashtakvargaByRashi.reduce((acc, v) => acc + v, 0);

  return {
    bhinnashtakvarga,
    sarvashtakvargaByRashi,
    sarvashtakvargaHouses,
    grandTotal,
  };
}

  const now = new Date();
  const houses = buildHouseAnalyses(ascRashiIndex, planets, bhavaCusps);
  const ashtakvarga = calculateAshtakvarga(ascRashiIndex, planets);
  const { mahadashas: rawMahadashas, currentMahadasha: rawCurrentMd, currentAntardasha } =
    calculateVimshottariDasha(moon.longitude, birthUtc, now);
  const mahadashas = attachPratyantardasha(rawMahadashas, now);
  const currentMahadasha = rawCurrentMd
    ? mahadashas.find((m) => m.startDate === rawCurrentMd.startDate && m.lordId === rawCurrentMd.lordId) ?? rawCurrentMd
    : null;

  const baseYogas = analyzeYogasAndDoshas(ascRashiIndex, planets);
  const yogasAndDoshas = computeExpandedYogasAndDoshas(baseYogas, ascendant, planets, houses);
  const lifeAreas = buildLifeAreasAnalysis(
    ascendant,
    planets,
    houses,
    yogasAndDoshas
  );

  const divisionalCharts = computeAllDivisionalCharts(ascendant, planets);
  const specialCharts = computeSpecialCharts(ascendant, planets, houses);
  const multiDasha = computeMultiDashas(ascendant, planets, birthUtc, now);

  const baseResult: KundliResult = {
    birthDetails: { ...details, settings: effectiveSettings },
    calculationSettings: effectiveSettings,
    engineName,
    utcTimestampIso: birthUtc.toISOString(),
    julianDay: Number(julianDayUT.toFixed(5)),
    ayanamsaName: AYANAMSA_LABELS[effectiveSettings.ayanamsa]?.hi ?? 'लाहिड़ी (चित्रपक्ष)',
    ayanamsaFormatted: formatDegMinSec(ayanamsaDeg),
    ascendant,
    moonSignInfo: {
      rashiIndex: moon.rashiIndex,
      rashiNameHi: moon.rashiNameHi,
      rashiLordHi: moon.rashiLordHi,
      nakshatraNameHi: moon.nakshatraNameHi,
      pada: moon.pada,
    },
    avakahada,
    planets,
    houses,
    ashtakvarga,
    mahadashas,
    currentMahadasha,
    currentAntardasha,
    yogasAndDoshas,
    lifeAreas,
    divisionalCharts,
    specialCharts,
    multiDasha,
  };

  baseResult.lifeBook = buildLifePredictionBook(baseResult);
  return baseResult;
}

export function calculateKundli(details: BirthDetails): KundliResult {
  const birthUtc = localDateTimeToUTC(
    details.date,
    details.time,
    details.city.timezone || 'Asia/Kolkata'
  );
  const astroTime = Astronomy.MakeTime(birthUtc);
  const julianDayUT = astroTime.ut + 2451545.0;
  const ayanamsaDeg = getLahiriAyanamsaDeg(astroTime);

  const ascSiderealLon = getSiderealAscendantDeg(
    astroTime,
    details.city.latitude,
    details.city.longitude,
    ayanamsaDeg
  );

  // Time offsets for daily velocity & retrograde detection (+- 6 hours)
  const dtDays = 0.25;
  const timePrev = Astronomy.MakeTime(new Date(birthUtc.getTime() - dtDays * 86400000));
  const timeNext = Astronomy.MakeTime(new Date(birthUtc.getTime() + dtDays * 86400000));
  const ayanPrev = getLahiriAyanamsaDeg(timePrev);
  const ayanNext = getLahiriAyanamsaDeg(timeNext);

  const computeBody = (
    body: Astronomy.Body | 'Rahu' | 'Ketu'
  ): { lon: number; speed: number } => {
    if (body === 'Rahu') {
      const lon = normalizeDeg(getTropicalRahuLongitude(astroTime) - ayanamsaDeg);
      return { lon, speed: -0.05295 };
    }
    if (body === 'Ketu') {
      const rahuLon = normalizeDeg(getTropicalRahuLongitude(astroTime) - ayanamsaDeg);
      return { lon: normalizeDeg(rahuLon + 180), speed: -0.05295 };
    }

    const lonNow = normalizeDeg(getTropicalPlanetLon(body, astroTime) - ayanamsaDeg);
    const lonPrev = normalizeDeg(getTropicalPlanetLon(body, timePrev) - ayanPrev);
    const lonNext = normalizeDeg(getTropicalPlanetLon(body, timeNext) - ayanNext);

    let diff = lonNext - lonPrev;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    const speed = diff / (2 * dtDays);
    return { lon: lonNow, speed };
  };

  const bodySpecs: { id: GrahaId; body: Astronomy.Body | 'Rahu' | 'Ketu' }[] = [
    { id: 'Surya', body: Astronomy.Body.Sun },
    { id: 'Chandra', body: Astronomy.Body.Moon },
    { id: 'Mangal', body: Astronomy.Body.Mars },
    { id: 'Budha', body: Astronomy.Body.Mercury },
    { id: 'Guru', body: Astronomy.Body.Jupiter },
    { id: 'Shukra', body: Astronomy.Body.Venus },
    { id: 'Shani', body: Astronomy.Body.Saturn },
    { id: 'Rahu', body: 'Rahu' },
    { id: 'Ketu', body: 'Ketu' },
  ];

  const rawBodies: RawEphemerisBody[] = bodySpecs.map((spec) => ({
    id: spec.id,
    ...computeBody(spec.body),
  }));

  return buildKundliFromEphemeris({
    details,
    birthUtc,
    julianDayUT,
    ayanamsaDeg,
    ascSiderealLon,
    rawBodies,
    engineName: 'Astronomy Engine (JPL/VSOP87) · लाहिड़ी अयनांश',
  });
}
