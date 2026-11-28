import fs from 'node:fs';
import path from 'node:path';
import sweph from 'sweph';
import {
  AYANAMSA_LABELS,
  formatDegMinSec,
  localDateTimeToUTC,
  NAKSHATRAS,
  normalizeDeg,
  RASHIS,
} from './vedicEngine.ts';
import type {
  AyanamsaCode,
  BhadraInfo,
  CalendarTradition,
  ChoghadiyaSlot,
  CityOption,
  GandaMoolaInfo,
  ObservanceConvention,
  PanchakInfo,
  PanchangElementSpan,
  PanchangFestivalItem,
  PanchangMonthSummary,
  PanchangReport,
  PlanetaryEventNote,
  RegionalCalendarInfo,
  SankrantiDailyInfo,
  YearlyCalendarData,
  YearlyCalendarEventEntry,
  YearlyCalendarMonthSummary,
} from '../types/kundli.ts';

interface EpheConfigState {
  initialized: boolean;
  ephePath: string;
  mode: 'SWIEPH' | 'MOSEPH';
  epheFlag: number;
}

const epheConfig: EpheConfigState = {
  initialized: false,
  ephePath: './ephemeris',
  mode: 'MOSEPH',
  epheFlag: sweph.constants.SEFLG_MOSEPH,
};

export function ensureSwissEphConfig(): EpheConfigState {
  if (epheConfig.initialized) return epheConfig;

  const candidates = [
    process.env.SWISSEPH_PATH,
    path.resolve(process.cwd(), 'ephemeris'),
    path.resolve(process.cwd(), 'public', 'ephemeris'),
  ].filter((p): p is string => Boolean(p));

  let selectedPath = path.resolve(process.cwd(), 'ephemeris');
  let hasSe1 = false;

  for (const dir of candidates) {
    try {
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir);
        if (files.some((f) => f.endsWith('.se1'))) {
          selectedPath = dir;
          hasSe1 = true;
          break;
        }
      }
    } catch {
      // ignore fs access issues
    }
  }

  sweph.set_ephe_path(selectedPath);
  epheConfig.ephePath = selectedPath;
  epheConfig.mode = hasSe1 ? 'SWIEPH' : 'MOSEPH';
  epheConfig.epheFlag = hasSe1
    ? sweph.constants.SEFLG_SWIEPH
    : sweph.constants.SEFLG_MOSEPH;
  epheConfig.initialized = true;
  return epheConfig;
}

export function getSweSiderealMode(code: AyanamsaCode): number {
  switch (code) {
    case 'KP':
      return sweph.constants.SE_SIDM_KRISHNAMURTI;
    case 'RAMAN':
      return sweph.constants.SE_SIDM_RAMAN;
    case 'FAGAN_BRADLEY':
      return sweph.constants.SE_SIDM_FAGAN_BRADLEY;
    case 'YUKTESHWAR':
      return sweph.constants.SE_SIDM_YUKTESHWAR;
    case 'TRUE_CITRA':
      return sweph.constants.SE_SIDM_TRUE_CITRA;
    default:
      return sweph.constants.SE_SIDM_LAHIRI;
  }
}

export function utcDateToJd(d: Date): { jdET: number; jdUT: number } {
  const jdRes = sweph.utc_to_jd(
    d.getUTCFullYear(),
    d.getUTCMonth() + 1,
    d.getUTCDate(),
    d.getUTCHours(),
    d.getUTCMinutes(),
    d.getUTCSeconds() + d.getUTCMilliseconds() / 1000,
    sweph.constants.SE_GREG_CAL
  );
  if (jdRes.flag !== sweph.constants.OK) {
    throw new Error(jdRes.error || 'Swiss Ephemeris Julian Day conversion failed');
  }
  return { jdET: jdRes.data[0], jdUT: jdRes.data[1] };
}

export function jdUtToUtcDate(jdUt: number): Date {
  const res = sweph.jdut1_to_utc(jdUt, sweph.constants.SE_GREG_CAL);
  const wholeSec = Math.floor(res.second);
  const ms = Math.round((res.second - wholeSec) * 1000);
  return new Date(Date.UTC(res.year, res.month - 1, res.day, res.hour, res.minute, wholeSec, ms));
}

export function jdEtToUtcDate(jdEt: number): Date {
  const dtRes = sweph.deltat(jdEt);
  const deltaDays = typeof dtRes === 'number' && Number.isFinite(dtRes) ? dtRes : 69 / 86400;
  return jdUtToUtcDate(jdEt - deltaDays);
}

const TITHIS_HI = [
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा',
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'अमावस्या',
];

const TITHIS_EN = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Amavasya',
];

const NAKSHATRAS_EN = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu',
  'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta',
  'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Moola',
  'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

const NITYA_YOGAS_HI = [
  'विष्कंभ', 'प्रीति', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगंड', 'सुकर्मा', 'धृति', 'शूल',
  'गंड', 'वृद्धि', 'ध्रुव', 'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान',
  'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल', 'ब्रह्म', 'ऐंद्र', 'वैधृति',
];

const NITYA_YOGAS_EN = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shoola',
  'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyana',
  'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti',
];

export const HINDU_MONTHS = [
  { hi: 'चैत्र', en: 'Chaitra' },
  { hi: 'वैशाख', en: 'Vaishakha' },
  { hi: 'ज्येष्ठ', en: 'Jyeshtha' },
  { hi: 'आषाढ़', en: 'Ashadha' },
  { hi: 'श्रावण', en: 'Shravana' },
  { hi: 'भाद्रपद', en: 'Bhadrapada' },
  { hi: 'आश्विन', en: 'Ashwin' },
  { hi: 'कार्तिक', en: 'Kartika' },
  { hi: 'मार्गशीर्ष', en: 'Margashirsha' },
  { hi: 'पौष', en: 'Pausha' },
  { hi: 'माघ', en: 'Magha' },
  { hi: 'फाल्गुन', en: 'Phalguna' },
];

const TAMIL_MONTHS_BY_SUN_SIGN: { hi: string; en: string }[] = [
  { hi: 'चित्तिरै', en: 'Chithirai' },
  { hi: 'वैकासी', en: 'Vaikasi' },
  { hi: 'आनी', en: 'Aani' },
  { hi: 'आडी', en: 'Aadi' },
  { hi: 'आवणी', en: 'Aavani' },
  { hi: 'पुरट्टासी', en: 'Purattasi' },
  { hi: 'ऐप्पसी', en: 'Aippasi' },
  { hi: 'कार्तिगै', en: 'Karthigai' },
  { hi: 'मार्कज़ी', en: 'Margazhi' },
  { hi: 'तै (थाई)', en: 'Thai' },
  { hi: 'मासी', en: 'Maasi' },
  { hi: 'पंगुनी', en: 'Panguni' },
];

const MALAYALAM_MONTHS_BY_SUN_SIGN: { hi: string; en: string }[] = [
  { hi: 'मेडम', en: 'Medam' },
  { hi: 'एडवम', en: 'Edavam' },
  { hi: 'मिथुनम', en: 'Mithunam' },
  { hi: 'कर्किडकम', en: 'Karkidakam' },
  { hi: 'चिंगम', en: 'Chingam' },
  { hi: 'कन्नी', en: 'Kanni' },
  { hi: 'तुलाम', en: 'Thulam' },
  { hi: 'वृश्चिकम', en: 'Vrishchikam' },
  { hi: 'धनु', en: 'Dhanu' },
  { hi: 'मकरम', en: 'Makaram' },
  { hi: 'कुंभम', en: 'Kumbham' },
  { hi: 'मीनम', en: 'Meenam' },
];

const BENGALI_MONTHS_BY_SUN_SIGN: { hi: string; en: string }[] = [
  { hi: 'बैशाख (বৈশাখ)', en: 'Boishakh' },
  { hi: 'ज्येष्ठ (জ্যৈষ্ঠ)', en: 'Joishtho' },
  { hi: 'आषाढ़ (আষাঢ়)', en: 'Asharh' },
  { hi: 'श्रावण (শ্রাবণ)', en: 'Srabon' },
  { hi: 'भाद्र (ভাদ্র)', en: 'Bhadro' },
  { hi: 'आश्विन (আশ্বিন)', en: 'Ashwin' },
  { hi: 'कार्तिक (কার্তিক)', en: 'Kartik' },
  { hi: 'अग्रहायण (অগ্রহায়ণ)', en: 'Ogrohayon' },
  { hi: 'पौष (পৌষ)', en: 'Poush' },
  { hi: 'माघ (মাঘ)', en: 'Magh' },
  { hi: 'फाल्गुन (ফাল্গুন)', en: 'Falgun' },
  { hi: 'चैत्र (চৈত্র)', en: 'Choitro' },
];

const ODIA_MONTHS_BY_SUN_SIGN: { hi: string; en: string }[] = [
  { hi: 'बैशाख (ବୈଶାଖ)', en: 'Baisakha' },
  { hi: 'ज्येष्ठ (ଜ୍ୟେଷ୍ଠ)', en: 'Jyeshtha' },
  { hi: 'आषाढ़ (ଆଷାଢ଼)', en: 'Ashadha' },
  { hi: 'श्रावण (ଶ୍ରାବଣ)', en: 'Shravana' },
  { hi: 'भाद्रव (ଭାଦ୍ରବ)', en: 'Bhadraba' },
  { hi: 'आश्विन (ଆଶ୍ୱିନ)', en: 'Ashwina' },
  { hi: 'कार्तिक (କାର୍ତ୍ତିକ)', en: 'Kartika' },
  { hi: 'मार्गशीर्ष (ମାର୍ଗଶିର)', en: 'Margashira' },
  { hi: 'पौष (ପୌଷ)', en: 'Pausha' },
  { hi: 'माघ (ମାଘ)', en: 'Magha' },
  { hi: 'फाल्गुन (ଫାଲ୍ଗୁନ)', en: 'Phalguna' },
  { hi: 'चैत्र (ଚୈତ୍ର)', en: 'Chaitra' },
];

const SAMVATSARA_LIST: { hi: string; en: string }[] = [
  { hi: 'प्रभव', en: 'Prabhava' },
  { hi: 'विभव', en: 'Vibhava' },
  { hi: 'शुक्ल', en: 'Shukla' },
  { hi: 'प्रमोद', en: 'Pramoda' },
  { hi: 'प्रजापति', en: 'Prajapati' },
  { hi: 'अंगिरस', en: 'Angirasa' },
  { hi: 'श्रीमुख', en: 'Shrimukha' },
  { hi: 'भाव', en: 'Bhava' },
  { hi: 'युवा', en: 'Yuva' },
  { hi: 'धाता', en: 'Dhatri' },
  { hi: 'ईश्वर', en: 'Ishvara' },
  { hi: 'बहुधान्य', en: 'Bahudhanya' },
  { hi: 'प्रमाथी', en: 'Pramathi' },
  { hi: 'विक्रम', en: 'Vikrama' },
  { hi: 'वृष', en: 'Vrisha' },
  { hi: 'चित्रभानु', en: 'Chitrabhanu' },
  { hi: 'सुभानु', en: 'Subhanu' },
  { hi: 'तारण', en: 'Tarana' },
  { hi: 'पार्थिव', en: 'Parthiva' },
  { hi: 'व्यय', en: 'Vyaya' },
  { hi: 'सर्वजित', en: 'Sarvajit' },
  { hi: 'सर्वधारी', en: 'Sarvadharin' },
  { hi: 'विरोधी', en: 'Virodhin' },
  { hi: 'विकृत', en: 'Vikrita' },
  { hi: 'खर', en: 'Khara' },
  { hi: 'नंदन', en: 'Nandana' },
  { hi: 'विजय', en: 'Vijaya' },
  { hi: 'जय', en: 'Jaya' },
  { hi: 'मन्मथ', en: 'Manmatha' },
  { hi: 'दुर्मुख', en: 'Durmukha' },
  { hi: 'हेमलम्बी', en: 'Hevilambi' },
  { hi: 'विलम्बी', en: 'Vilambi' },
  { hi: 'विकारी', en: 'Vikarin' },
  { hi: 'शार्वरी', en: 'Sharvari' },
  { hi: 'प्लव', en: 'Plava' },
  { hi: 'शुभकृत', en: 'Shubhakrit' },
  { hi: 'शोभकृत', en: 'Shobhakrit' },
  { hi: 'क्रोधी', en: 'Krodhin' },
  { hi: 'विश्वावसु', en: 'Vishvavasu' },
  { hi: 'पराभव', en: 'Parabhava' },
  { hi: 'प्लवंग', en: 'Plavanga' },
  { hi: 'कीलक', en: 'Kilaka' },
  { hi: 'सौम्य', en: 'Saumya' },
  { hi: 'साधारण', en: 'Sadharana' },
  { hi: 'विरोधकृत', en: 'Virodhikrit' },
  { hi: 'परिधावी', en: 'Paridhavin' },
  { hi: 'प्रमादी', en: 'Pramadicha' },
  { hi: 'आनंद', en: 'Ananda' },
  { hi: 'राक्षस', en: 'Rakshasa' },
  { hi: 'नल (पिंगल पूर्व)', en: 'Nala' },
  { hi: 'पिंगल', en: 'Pingala' },
  { hi: 'कालयुक्त', en: 'Kalayukti' },
  { hi: 'सिद्धार्थी', en: 'Siddharthin' },
  { hi: 'रौद्र', en: 'Raudra' },
  { hi: 'दुर्मति', en: 'Durmati' },
  { hi: 'दुन्दुभि', en: 'Dundubhi' },
  { hi: 'रुधिरोद्गारी', en: 'Rudhirodgarin' },
  { hi: 'रक्ताक्ष', en: 'Raktaksha' },
  { hi: 'क्रोधन', en: 'Krodhana' },
  { hi: 'क्षय (अक्षय)', en: 'Akshaya' },
];

const RITUS: { hi: string; en: string }[] = [
  { hi: 'वसंत ऋतु', en: 'Vasanta (Spring)' },
  { hi: 'ग्रीष्म ऋतु', en: 'Grishma (Summer)' },
  { hi: 'वर्षा ऋतु', en: 'Varsha (Monsoon)' },
  { hi: 'शरद ऋतु', en: 'Sharad (Autumn)' },
  { hi: 'हेमंत ऋतु', en: 'Hemanta (Pre-Winter)' },
  { hi: 'शिशिर ऋतु', en: 'Shishira (Winter)' },
];

const VARA_NAMES = [
  { hi: 'रविवार', en: 'Sunday', rahuSlot: 8, yamaSlot: 5, gulikaSlot: 7, durSlots: [14] },
  { hi: 'सोमवार', en: 'Monday', rahuSlot: 2, yamaSlot: 4, gulikaSlot: 6, durSlots: [9, 12] },
  { hi: 'मंगलवार', en: 'Tuesday', rahuSlot: 7, yamaSlot: 3, gulikaSlot: 5, durSlots: [4] },
  { hi: 'बुधवार', en: 'Wednesday', rahuSlot: 5, yamaSlot: 2, gulikaSlot: 4, durSlots: [8] },
  { hi: 'गुरुवार', en: 'Thursday', rahuSlot: 6, yamaSlot: 1, gulikaSlot: 3, durSlots: [6, 12] },
  { hi: 'शुक्रवार', en: 'Friday', rahuSlot: 4, yamaSlot: 7, gulikaSlot: 2, durSlots: [4, 9] },
  { hi: 'शनिवार', en: 'Saturday', rahuSlot: 3, yamaSlot: 6, gulikaSlot: 1, durSlots: [1, 2] },
];

const MOVABLE_KARANAS = [
  { hi: 'बव', en: 'Bava' },
  { hi: 'बालव', en: 'Balava' },
  { hi: 'कौलव', en: 'Kaulava' },
  { hi: 'तैतिल', en: 'Taitila' },
  { hi: 'गर', en: 'Gara' },
  { hi: 'वणिज', en: 'Vanija' },
  { hi: 'विष्टि (भद्रा)', en: 'Vishti (Bhadra)' },
];

// Classical Muhurta Chintamani / Drik Ganita Varjyam start ghati (out of 60 ghatis of Nakshatra, duration 4 ghatis)
const NAK_VARJYAM_GHATI = [
  50, 24, 30, 40, 14, 21, 30, 20, 32,
  30, 20, 18, 21, 20, 14, 14, 10, 14,
  56, 24, 20, 10, 10, 18, 16, 24, 30,
];
// Amrit Kaal start ghati (out of 60 ghatis of Nakshatra, duration 4 ghatis)
const NAK_AMRIT_GHATI = [
  42, 48, 54, 52, 38, 35, 54, 44, 56,
  54, 44, 42, 45, 44, 38, 38, 34, 38,
  44, 48, 44, 34, 34, 42, 40, 48, 54,
];

const CHOGHADIYA_META: Record<
  ChoghadiyaSlot['nature'],
  {
    nameHi: string;
    nameEn: string;
    natureLabelHi: string;
    natureLabelEn: string;
    isAuspicious: boolean;
    rulerHi: string;
    rulerEn: string;
  }
> = {
  amrit: {
    nameHi: 'अमृत',
    nameEn: 'Amrit',
    natureLabelHi: 'अत्यंत शुभ',
    natureLabelEn: 'Most Auspicious',
    isAuspicious: true,
    rulerHi: 'चंद्र',
    rulerEn: 'Moon',
  },
  shubh: {
    nameHi: 'शुभ',
    nameEn: 'Shubh',
    natureLabelHi: 'शुभ',
    natureLabelEn: 'Auspicious',
    isAuspicious: true,
    rulerHi: 'गुरु',
    rulerEn: 'Jupiter',
  },
  labh: {
    nameHi: 'लाभ',
    nameEn: 'Labh',
    natureLabelHi: 'लाभदायक',
    natureLabelEn: 'Gain / Beneficial',
    isAuspicious: true,
    rulerHi: 'बुध',
    rulerEn: 'Mercury',
  },
  char: {
    nameHi: 'चर',
    nameEn: 'Char',
    natureLabelHi: 'सामान्य / यात्रा शुभ',
    natureLabelEn: 'Neutral / Good for Travel',
    isAuspicious: true,
    rulerHi: 'शुक्र',
    rulerEn: 'Venus',
  },
  udveg: {
    nameHi: 'उद्वेग',
    nameEn: 'Udveg',
    natureLabelHi: 'अशुभ (सरकारी कार्य मान्य)',
    natureLabelEn: 'Inauspicious',
    isAuspicious: false,
    rulerHi: 'सूर्य',
    rulerEn: 'Sun',
  },
  rog: {
    nameHi: 'रोग',
    nameEn: 'Rog',
    natureLabelHi: 'अशुभ',
    natureLabelEn: 'Inauspicious',
    isAuspicious: false,
    rulerHi: 'मंगल',
    rulerEn: 'Mars',
  },
  kaal: {
    nameHi: 'काल',
    nameEn: 'Kaal',
    natureLabelHi: 'अशुभ / धन हानि संकेत',
    natureLabelEn: 'Inauspicious',
    isAuspicious: false,
    rulerHi: 'शनि',
    rulerEn: 'Saturn',
  },
};

const DAY_CHOGHADIYA_CYCLE: ChoghadiyaSlot['nature'][] = [
  'udveg', 'char', 'labh', 'amrit', 'kaal', 'shubh', 'rog',
];
const DAY_START_IDX = [0, 3, 6, 2, 5, 1, 4];

const NIGHT_CHOGHADIYA_CYCLE: ChoghadiyaSlot['nature'][] = [
  'shubh', 'amrit', 'char', 'rog', 'kaal', 'labh', 'udveg',
];
const NIGHT_START_IDX = [0, 2, 4, 6, 1, 3, 5];

const EKADASHI_NAMES: Record<string, { hi: string; en: string }> = {
  '0-S': { hi: 'कामदा एकादशी', en: 'Kamada Ekadashi' },
  '0-K': { hi: 'वरुथिनी एकादशी', en: 'Varuthini Ekadashi' },
  '1-S': { hi: 'मोहिनी एकादशी', en: 'Mohini Ekadashi' },
  '1-K': { hi: 'अपरा एकादशी', en: 'Apara Ekadashi' },
  '2-S': { hi: 'निर्जला एकादशी', en: 'Nirjala Ekadashi' },
  '2-K': { hi: 'योगिनी एकादशी', en: 'Yogini Ekadashi' },
  '3-S': { hi: 'देवशयनी एकादशी', en: 'Devshayani Ekadashi' },
  '3-K': { hi: 'कामिका एकादशी', en: 'Kamika Ekadashi' },
  '4-S': { hi: 'श्रावण पुत्रदा एकादशी', en: 'Shravana Putrada Ekadashi' },
  '4-K': { hi: 'अजा एकादशी', en: 'Aja Ekadashi' },
  '5-S': { hi: 'परिवर्तिनी एकादशी', en: 'Parivartini Ekadashi' },
  '5-K': { hi: 'इंदिरा एकादशी', en: 'Indira Ekadashi' },
  '6-S': { hi: 'पापांकुशा एकादशी', en: 'Papankusha Ekadashi' },
  '6-K': { hi: 'रमा एकादशी', en: 'Rama Ekadashi' },
  '7-S': { hi: 'देवउठनी (प्रबोधिनी) एकादशी', en: 'Devutthana (Prabodhini) Ekadashi' },
  '7-K': { hi: 'उत्पन्ना एकादशी', en: 'Utpanna Ekadashi' },
  '8-S': { hi: 'मोक्षदा एकादशी (गीता जयंती)', en: 'Mokshada Ekadashi (Gita Jayanti)' },
  '8-K': { hi: 'सफला एकादशी', en: 'Saphala Ekadashi' },
  '9-S': { hi: 'पौष पुत्रदा एकादशी', en: 'Pausha Putrada Ekadashi' },
  '9-K': { hi: 'षटतिला एकादशी', en: 'Shattila Ekadashi' },
  '10-S': { hi: 'जया एकादशी', en: 'Jaya Ekadashi' },
  '10-K': { hi: 'विजया एकादशी', en: 'Vijaya Ekadashi' },
  '11-S': { hi: 'आमलकी एकादशी', en: 'Amalaki Ekadashi' },
  '11-K': { hi: 'पापमोचिनी एकादशी', en: 'Papamochani Ekadashi' },
};

const TRADITION_META: Record<
  CalendarTradition,
  { hi: string; en: string; basis: 'lunar_purnimanta' | 'lunar_amanta' | 'solar' }
> = {
  north_purnimanta: {
    hi: 'उत्तर भारतीय (पूर्णिमांत विक्रम संवत्)',
    en: 'North Indian (Purnimanta Vikram Samvat)',
    basis: 'lunar_purnimanta',
  },
  gujarati: {
    hi: 'गुजराती (अमांत कार्तिकादि विक्रम संवत्)',
    en: 'Gujarati (Amanta Kartikadi Vikram)',
    basis: 'lunar_amanta',
  },
  marathi: {
    hi: 'मराठी (अमांत चैत्रादि शालिवाहन शक)',
    en: 'Marathi (Amanta Chaitradi Shaka)',
    basis: 'lunar_amanta',
  },
  telugu: {
    hi: 'तेलुगु (अमांत उगादि शक संवत्)',
    en: 'Telugu (Amanta Ugadi Shaka)',
    basis: 'lunar_amanta',
  },
  kannada: {
    hi: 'कन्नड़ (अमांत युगादि शक संवत्)',
    en: 'Kannada (Amanta Yugadi Shaka)',
    basis: 'lunar_amanta',
  },
  bengali: {
    hi: 'बंगाली (सौर बंगाब्द / বৈশাখ)',
    en: 'Bengali (Solar Bangabda)',
    basis: 'solar',
  },
  tamil: {
    hi: 'तमिल (सौर तिरुक्कानिदम / சித்திரை)',
    en: 'Tamil (Solar Thirukkanidam)',
    basis: 'solar',
  },
  malayalam: {
    hi: 'मलयालम (सौर कोल्लम वर्ष / ചിങ്ങം)',
    en: 'Malayalam (Solar Kollam Era)',
    basis: 'solar',
  },
  odia: {
    hi: 'ओड़िया (सौर-पूर्णिमांत मेष संक्रांति)',
    en: 'Odia (Solar-Purnimanta)',
    basis: 'solar',
  },
};

export function getKaranaMeta(halfTithiIndex: number): { hi: string; en: string; isBhadra: boolean } {
  if (halfTithiIndex === 0) return { hi: 'किंस्तुघ्न', en: 'Kimstughna', isBhadra: false };
  if (halfTithiIndex === 57) return { hi: 'शकुनि', en: 'Shakuni', isBhadra: false };
  if (halfTithiIndex === 58) return { hi: 'चतुष्पाद', en: 'Chatushpada', isBhadra: false };
  if (halfTithiIndex === 59) return { hi: 'नाग', en: 'Naga', isBhadra: false };
  const idx = (halfTithiIndex - 1) % 7;
  const k = MOVABLE_KARANAS[idx];
  return { ...k, isBhadra: idx === 6 };
}

function fmtLocalTime(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

function fmtLocalDateIso(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function fmtEndDisplay(date: Date, timezone: string, baseDateIso: string): string {
  const endDateIso = fmtLocalDateIso(date, timezone);
  const tStr = fmtLocalTime(date, timezone);
  if (endDateIso === baseDateIso) return tStr;
  const [, m, d] = endDateIso.split('-');
  return `${tStr} (${d}/${m})`;
}

function fmtWindow(startMs: number, endMs: number, timezone: string): string {
  return `${fmtLocalTime(new Date(startMs), timezone)} – ${fmtLocalTime(new Date(endMs), timezone)}`;
}

function fmtDuration(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60000));
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  const totalPala = Math.round(totalMin * 2.5);
  const ghati = Math.floor(totalPala / 60);
  const pala = totalPala % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m (${ghati} घटी ${pala} पल)`;
}

function addDaysIso(dateIso: string, delta: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function signedDegDiff(target: number, current: number): number {
  let err = normalizeDeg(target) - normalizeDeg(current);
  if (err > 180) err -= 360;
  if (err < -180) err += 360;
  return err;
}

export function getSunMoonSiderealAtJdET(jdET: number): {
  sunLon: number;
  moonLon: number;
  sunSpeed: number;
  moonSpeed: number;
} {
  const { epheFlag } = ensureSwissEphConfig();
  const flags = epheFlag | sweph.constants.SEFLG_SIDEREAL | sweph.constants.SEFLG_SPEED;
  const sunRes = sweph.calc(jdET, sweph.constants.SE_SUN, flags);
  const moonRes = sweph.calc(jdET, sweph.constants.SE_MOON, flags);
  if (sunRes.flag < 0 || moonRes.flag < 0) {
    throw new Error('Swiss Ephemeris Sun/Moon calculation failed');
  }
  return {
    sunLon: normalizeDeg(sunRes.data[0]),
    moonLon: normalizeDeg(moonRes.data[0]),
    sunSpeed: sunRes.data[3] || 0.9856,
    moonSpeed: moonRes.data[3] || 13.1763,
  };
}

export function getBodySiderealAtJdET(jdET: number, sweId: number): {
  lon: number;
  speed: number;
} {
  const { epheFlag } = ensureSwissEphConfig();
  const flags = epheFlag | sweph.constants.SEFLG_SIDEREAL | sweph.constants.SEFLG_SPEED;
  const res = sweph.calc(jdET, sweId, flags);
  if (res.flag < 0) {
    throw new Error(`Swiss Ephemeris calc failed for body ${sweId}`);
  }
  return { lon: normalizeDeg(res.data[0]), speed: res.data[3] };
}

/**
 * Pure Swiss Ephemeris root-finder for an increasing ecliptic angle function
 * (e.g. Moon-Sun elongation, Moon sidereal longitude, Sun+Moon Yoga, or Sun longitude).
 * Accurate to < 1 second.
 */
export function findAngleCrossingJdET(params: {
  startJdET: number;
  targetDeg: number;
  direction: 1 | -1;
  evalAngle: (jdET: number) => number;
  approxDegPerDay: number;
}): number {
  const { startJdET, targetDeg, direction, evalAngle, approxDegPerDay } = params;
  const startVal = evalAngle(startJdET);
  let delta =
    direction === 1
      ? normalizeDeg(targetDeg - startVal)
      : -normalizeDeg(startVal - targetDeg);
  if (Math.abs(delta) < 1e-4) {
    delta = direction * 0.001;
  }

  let jd = startJdET + delta / approxDegPerDay;
  for (let i = 0; i < 8; i++) {
    const val = evalAngle(jd);
    const err = signedDegDiff(targetDeg, val);
    if (Math.abs(err) < 0.00015) break; // < 1 second for Moon
    jd += err / approxDegPerDay;
  }
  return jd;
}

function findNextNewMoonJdET(afterJdET: number): number {
  const cur = getSunMoonSiderealAtJdET(afterJdET);
  const diff = normalizeDeg(cur.moonLon - cur.sunLon);
  const remaining = diff < 0.2 ? 29.53 : 360 - diff;
  let jd = afterJdET + remaining / 12.19075;
  for (let i = 0; i < 8; i++) {
    const s = getSunMoonSiderealAtJdET(jd);
    const err = signedDegDiff(0, normalizeDeg(s.moonLon - s.sunLon));
    if (Math.abs(err) < 0.00015) break;
    jd += err / Math.max(8, s.moonSpeed - s.sunSpeed);
  }
  return jd;
}

function findPrevNewMoonJdET(beforeJdET: number): number {
  const cur = getSunMoonSiderealAtJdET(beforeJdET);
  const diff = normalizeDeg(cur.moonLon - cur.sunLon);
  const elapsed = diff < 0.2 ? 0.2 : diff;
  let jd = beforeJdET - elapsed / 12.19075;
  for (let i = 0; i < 8; i++) {
    const s = getSunMoonSiderealAtJdET(jd);
    const err = signedDegDiff(0, normalizeDeg(s.moonLon - s.sunLon));
    if (Math.abs(err) < 0.00015) break;
    jd += err / Math.max(8, s.moonSpeed - s.sunSpeed);
  }
  return jd;
}

function findSolarIngressJdET(aroundJdET: number, targetSignIdx: number): number {
  const targetDeg = normalizeDeg(targetSignIdx * 30);
  let jd = aroundJdET;
  for (let i = 0; i < 8; i++) {
    const { sunLon, sunSpeed } = getSunMoonSiderealAtJdET(jd);
    const err = signedDegDiff(targetDeg, sunLon);
    if (Math.abs(err) < 0.00005) break;
    jd += err / sunSpeed;
  }
  return jd;
}

function computeRiseSetUtc(
  startJdUt: number,
  bodyId: number,
  calcFlag: number,
  geopos: [number, number, number]
): Date | null {
  const { epheFlag } = ensureSwissEphConfig();
  const res = sweph.rise_trans(
    startJdUt,
    bodyId,
    null,
    epheFlag,
    calcFlag,
    geopos,
    1013.25,
    15
  );
  if (res.flag === sweph.constants.OK && typeof res.data === 'number' && Number.isFinite(res.data)) {
    return jdUtToUtcDate(res.data);
  }
  return null;
}

function buildChoghadiyaList(
  startMs: number,
  endMs: number,
  cycle: ChoghadiyaSlot['nature'][],
  startIdx: number,
  timezone: string
): ChoghadiyaSlot[] {
  const segMs = Math.max(60000, (endMs - startMs) / 8);
  const slots: ChoghadiyaSlot[] = [];
  for (let i = 0; i < 8; i++) {
    const nature = cycle[(startIdx + i) % 7];
    const meta = CHOGHADIYA_META[nature];
    slots.push({
      nature,
      ...meta,
      startTime: fmtLocalTime(new Date(startMs + i * segMs), timezone),
      endTime: fmtLocalTime(new Date(startMs + (i + 1) * segMs), timezone),
    });
  }
  return slots;
}

function getBhadraVaas(moonRashiIdx: number): {
  vaasHi: string;
  vaasEn: string;
  auspiciousToAvoid: boolean;
  noteHi: string;
  noteEn: string;
} {
  // Prithvi (Mrityuloka): Cancer(3), Leo(4), Aquarius(10), Pisces(11)
  if ([3, 4, 10, 11].includes(moonRashiIdx)) {
    return {
      vaasHi: 'मृत्युलोक (पृथ्वी वास — अशुभ)',
      vaasEn: 'Prithvi (Earth — Inauspicious)',
      auspiciousToAvoid: true,
      noteHi: 'भद्रा का वास पृथ्वी (मृत्युलोक) पर होने से शुभ व मांगलिक कार्य वर्जित रहते हैं।',
      noteEn: 'Bhadra resides on Earth (Prithvi); avoid auspicious ceremonies until Bhadra ends.',
    };
  }
  // Swarga: Aries(0), Taurus(1), Gemini(2), Scorpio(7)
  if ([0, 1, 2, 7].includes(moonRashiIdx)) {
    return {
      vaasHi: 'स्वर्ग वास (न्यून दोष)',
      vaasEn: 'Swarga (Heaven — Mild / Exempt)',
      auspiciousToAvoid: false,
      noteHi: 'स्वर्गलोक भद्रा सामान्य कार्यों में कम दोषकारी मानी जाती है, किंतु विवाह/गृहप्रवेश में सावधानी उचित है।',
      noteEn: 'Swarga Bhadra carries reduced restriction, though major ceremonies still prefer Bhadra-free time.',
    };
  }
  // Patala: Virgo(5), Libra(6), Sagittarius(8), Capricorn(9)
  return {
    vaasHi: 'पाताल लोक (धनदायक / न्यून दोष)',
    vaasEn: 'Patala (Netherworld — Mild)',
    auspiciousToAvoid: false,
    noteHi: 'पाताल वास भद्रा में आर्थिक व सामान्य कार्य किए जा सकते हैं।',
    noteEn: 'Patala Bhadra is considered permissible for routine or financial activities.',
  };
}

function getPanchakTypeByWeekday(weekdayIdx: number): {
  typeHi: string;
  typeEn: string;
  noteHi: string;
  noteEn: string;
} {
  switch (weekdayIdx) {
    case 0:
      return {
        typeHi: 'रोग पंचक (रविवार)',
        typeEn: 'Roga Panchak (Sunday)',
        noteHi: 'शारीरिक-मानसिक कष्ट व स्वास्थ्य सावधानी का संकेत; दक्षिण दिशा यात्रा व छत डलवाना वर्जित।',
        noteEn: 'Caution for health & fatigue; avoid southward travel and roof construction.',
      };
    case 1:
      return {
        typeHi: 'राज पंचक (सोमवार)',
        typeEn: 'Raja Panchak (Monday)',
        noteHi: 'राजकीय, संपत्ति व सरकारी कार्यों के लिए अपेक्षाकृत अनुकूल माना जाता है।',
        noteEn: 'Relatively favorable for administrative and property matters.',
      };
    case 2:
      return {
        typeHi: 'अग्नि पंचक (मंगलवार)',
        typeEn: 'Agni Panchak (Tuesday)',
        noteHi: 'अग्नि, बिजली, मशीनरी व निर्माण कार्यों से बचने का निर्देश।',
        noteEn: 'Avoid fire-related installations, heavy machinery starts, and construction.',
      };
    case 5:
      return {
        typeHi: 'चोर पंचक (शुक्रवार)',
        typeEn: 'Chora Panchak (Friday)',
        noteHi: 'लंबी यात्रा, धन लेन-देन व कीमती वस्तु सुरक्षा में सावधानी रखें।',
        noteEn: 'Exercise caution in travel and high-value financial transactions.',
      };
    case 6:
      return {
        typeHi: 'मृत्यु पंचक (शनिवार)',
        typeEn: 'Mrityu Panchak (Saturday)',
        noteHi: 'अत्यंत सावधानी योग्य पंचक; जोखिम भरे कार्य, चारपाई/पलंग बनवाना व दक्षिण यात्रा वर्जित।',
        noteEn: 'Most restricted Panchak; avoid risky ventures and southern travel.',
      };
    default:
      return {
        typeHi: 'दोष-रहित / सामान्य पंचक',
        typeEn: 'Mild Panchak (Wed/Thu)',
        noteHi: 'बुधवार-गुरुवार का पंचक अपेक्षाकृत कम दोषपूर्ण है, केवल पारंपरिक वर्जित कार्य टालें।',
        noteEn: 'Wednesday/Thursday Panchak carries lighter restrictions; avoid traditional Panchak taboos.',
      };
  }
}

function getTithiAtJd(jdET: number): {
  tithiIdx: number; // 0..29
  tithiNumber: number; // 1..15
  pakshaIsShukla: boolean;
  diffDeg: number;
  nakIdx: number;
  sunSign: number;
  moonSign: number;
} {
  const { sunLon, moonLon } = getSunMoonSiderealAtJdET(jdET);
  const diffDeg = normalizeDeg(moonLon - sunLon);
  const tithiIdx = Math.min(29, Math.floor(diffDeg / 12));
  const tithiNumber = (tithiIdx % 15) + 1;
  const pakshaIsShukla = tithiIdx < 15;
  const nakIdx = Math.min(26, Math.floor(moonLon / (360 / 27)));
  return {
    tithiIdx,
    tithiNumber,
    pakshaIsShukla,
    diffDeg,
    nakIdx,
    sunSign: Math.floor(sunLon / 30),
    moonSign: Math.floor(moonLon / 30),
  };
}

interface DaySnapshot {
  dateIso: string;
  srJdET: number;
  arunodayaJdET: number;
  madhyahnaJdET: number;
  ssJdET: number;
  pradoshJdET: number;
  nishitaJdET: number;
  moonriseJdET: number | null;
  srTithiIdx: number;
  arunodayaTithiIdx: number;
  madhyahnaTithiIdx: number;
  ssTithiIdx: number;
  pradoshTithiIdx: number;
  nishitaTithiIdx: number;
  moonriseTithiIdx: number | null;
  srNakIdx: number;
  nishitaNakIdx: number;
  sunSignSr: number;
}

function buildDaySnapshot(
  dateIso: string,
  city: CityOption,
  geopos: [number, number, number]
): DaySnapshot {
  const tz = city.timezone || 'Asia/Kolkata';
  const midnightLocalUtc = localDateTimeToUTC(dateIso, '00:05:00', tz);
  const { jdUT: midnightJdUt } = utcDateToJd(midnightLocalUtc);

  const sunriseUtc =
    computeRiseSetUtc(midnightJdUt, sweph.constants.SE_SUN, sweph.constants.SE_CALC_RISE, geopos) ||
    localDateTimeToUTC(dateIso, '06:00:00', tz);
  const { jdUT: srJdUt, jdET: srJdET } = utcDateToJd(sunriseUtc);

  const sunsetUtc =
    computeRiseSetUtc(srJdUt, sweph.constants.SE_SUN, sweph.constants.SE_CALC_SET, geopos) ||
    localDateTimeToUTC(dateIso, '18:00:00', tz);
  const { jdET: ssJdET } = utcDateToJd(sunsetUtc);

  const nextSunriseUtc =
    computeRiseSetUtc(srJdUt + 0.5, sweph.constants.SE_SUN, sweph.constants.SE_CALC_RISE, geopos) ||
    new Date(sunriseUtc.getTime() + 86400000);
  const { jdET: nextSrJdET } = utcDateToJd(nextSunriseUtc);

  const dayLenJd = ssJdET - srJdET;
  const nightLenJd = nextSrJdET - ssJdET;
  const arunodayaJdET = srJdET - 96 / 1440; // 4 ghatis before sunrise
  const madhyahnaJdET = srJdET + dayLenJd * 0.5;
  const pradoshJdET = ssJdET + 36 / 1440; // ~36 min post-sunset midpoint of early Pradosh
  const nishitaJdET = ssJdET + nightLenJd * 0.5;

  const moonriseUtc = computeRiseSetUtc(
    midnightJdUt,
    sweph.constants.SE_MOON,
    sweph.constants.SE_CALC_RISE,
    geopos
  );
  const moonriseJdET =
    moonriseUtc && fmtLocalDateIso(moonriseUtc, tz) === dateIso
      ? utcDateToJd(moonriseUtc).jdET
      : null;

  const srState = getTithiAtJd(srJdET);
  const arunState = getTithiAtJd(arunodayaJdET);
  const madhState = getTithiAtJd(madhyahnaJdET);
  const ssState = getTithiAtJd(ssJdET);
  const pradState = getTithiAtJd(pradoshJdET);
  const nishState = getTithiAtJd(nishitaJdET);
  const moonriseState = moonriseJdET ? getTithiAtJd(moonriseJdET) : null;

  return {
    dateIso,
    srJdET,
    arunodayaJdET,
    madhyahnaJdET,
    ssJdET,
    pradoshJdET,
    nishitaJdET,
    moonriseJdET,
    srTithiIdx: srState.tithiIdx,
    arunodayaTithiIdx: arunState.tithiIdx,
    madhyahnaTithiIdx: madhState.tithiIdx,
    ssTithiIdx: ssState.tithiIdx,
    pradoshTithiIdx: pradState.tithiIdx,
    nishitaTithiIdx: nishState.tithiIdx,
    moonriseTithiIdx: moonriseState ? moonriseState.tithiIdx : null,
    srNakIdx: srState.nakIdx,
    nishitaNakIdx: nishState.nakIdx,
    sunSignSr: srState.sunSign,
  };
}

function getObservanceEvaluations(params: {
  today: DaySnapshot;
  prev: DaySnapshot;
  next: DaySnapshot;
  purnimantaIdx: number;
  amantaIdx: number;
  dayOfWeek: number;
  isAdhikMaas: boolean;
  tradition: CalendarTradition;
  observance: ObservanceConvention;
  sankrantiInfo: SankrantiDailyInfo | null;
  bhadraEndsBeforePradosh: boolean;
}): {
  festivals: PanchangFestivalItem[];
  isEkadashiToday: boolean;
} {
  const {
    today,
    prev,
    next,
    purnimantaIdx,
    amantaIdx,
    dayOfWeek,
    isAdhikMaas,
    observance,
    sankrantiInfo,
  } = params;

  const items: PanchangFestivalItem[] = [];
  let isEkadashiToday = false;

  const add = (item: PanchangFestivalItem) => {
    if (!items.some((x) => x.id === item.id)) {
      items.push(item);
    }
  };

  // 1. EKADASHI (Smarta vs Vaishnava Arunodaya Viddha Rule)
  for (const targetEkIdx of [10, 25]) {
    const dashamiIdx = targetEkIdx - 1;
    const isShukla = targetEkIdx === 10;

    // Smarta date: day where Sunrise has Ekadashi (11th), OR if skipped at sunrise, day where Ekadashi begins early
    const smartaToday = today.srTithiIdx === targetEkIdx;
    // Vaishnava date: Ekadashi at Sunrise AND Dashami does NOT touch Arunodaya (96 min before Sunrise);
    // if Dashami touches Arunodaya today, Vaishnava shifts to tomorrow!
    const viddhaToday = today.srTithiIdx === targetEkIdx && today.arunodayaTithiIdx === dashamiIdx;
    const viddhaPrev = prev.srTithiIdx === targetEkIdx && prev.arunodayaTithiIdx === dashamiIdx;
    const vaishnavaToday =
      (today.srTithiIdx === targetEkIdx && !viddhaToday) || viddhaPrev;

    const smartaDateIso = smartaToday
      ? today.dateIso
      : viddhaPrev
        ? prev.dateIso
        : next.srTithiIdx === targetEkIdx
          ? next.dateIso
          : undefined;
    const vaishnavaDateIso = vaishnavaToday
      ? today.dateIso
      : viddhaToday
        ? next.dateIso
        : smartaToday
          ? today.dateIso
          : undefined;

    const activeForUser = observance === 'vaishnava' ? vaishnavaToday : smartaToday;
    // Handle rare Kshaya Ekadashi (starts after today's sunrise, ends before tomorrow's sunrise)
    const kshayaEkadashiToday =
      !smartaToday &&
      !vaishnavaToday &&
      today.srTithiIdx === dashamiIdx &&
      next.srTithiIdx === targetEkIdx + 1;

    if (activeForUser || kshayaEkadashiToday) {
      isEkadashiToday = true;
      const key = `${amantaIdx}-${isShukla ? 'S' : 'K'}`;
      const ekMeta = isAdhikMaas
        ? isShukla
          ? { hi: 'पद्मिनी एकादशी (अधिक मास)', en: 'Padmini Ekadashi (Adhik Maas)' }
          : { hi: 'परमा एकादशी (अधिक मास)', en: 'Parama Ekadashi (Adhik Maas)' }
        : EKADASHI_NAMES[key] || {
            hi: `${HINDU_MONTHS[purnimantaIdx].hi} एकादशी`,
            en: `${HINDU_MONTHS[purnimantaIdx].en} Ekadashi`,
          };

      const viddhaNoteHi =
        smartaDateIso && vaishnavaDateIso && smartaDateIso !== vaishnavaDateIso
          ? `स्मार्त तिथि: ${smartaDateIso} | वैष्णव (अरुणोदय-शुद्ध): ${vaishnavaDateIso}`
          : 'स्मार्त एवं वैष्णव दोनों परंपराओं में एक ही तिथि मान्य।';
      const viddhaNoteEn =
        smartaDateIso && vaishnavaDateIso && smartaDateIso !== vaishnavaDateIso
          ? `Smarta Date: ${smartaDateIso} | Vaishnava (Arunodaya-pure): ${vaishnavaDateIso}`
          : 'Observed on the same day by both Smarta and Vaishnava traditions.';

      add({
        id: `ekadashi-${key}${isAdhikMaas ? '-adhik' : ''}`,
        nameHi: ekMeta.hi,
        nameEn: ekMeta.en,
        type: 'ekadashi',
        category: 'ekadashi',
        ruleType: observance === 'vaishnava' ? 'arunodaya' : 'udaya_tithi',
        smartaDateIso,
        vaishnavaDateIso,
        reasonHi:
          kshayaEkadashiToday
            ? 'एकादशी तिथि सूर्योदय के बाद प्रारंभ होकर अगले सूर्योदय से पूर्व समाप्त (क्षय एकादशी नियम)।'
            : `${observance === 'vaishnava' ? 'अरुणोदय-विद्धा रहित द्वादशी-युक्ता नियम' : 'सूर्योदय (उदया तिथि) नियम'} से चयनित। ${viddhaNoteHi}`,
        reasonEn:
          kshayaEkadashiToday
            ? 'Ekadashi spans between two sunrises (Kshaya Tithi rule).'
            : `Selected via ${observance === 'vaishnava' ? 'Vaishnava Arunodaya purity' : 'Smarta Sunrise Udaya Tithi'} rule. ${viddhaNoteEn}`,
        paranaWindowHi: 'पारण (व्रत खोलने का समय): अगले दिन सूर्योदय के बाद, द्वादशी समाप्त होने व हरिवासर बीतने के पश्चात्।',
        paranaWindowEn: 'Parana: Next morning after sunrise, once Hari Vasara ends and before Dwadashi expires.',
        descriptionHi: 'भगवान श्री विष्णु आराधना एवं निर्जला/फलाहारी एकादशी महाव्रत।',
        descriptionEn: 'Sacred Ekadashi fasting dedicated to Lord Vishnu.',
      });
    }
  }

  // 2. PRADOSH VRAT (Trayodashi at Pradosh Kaal)
  for (const trayIdx of [12, 27]) {
    const isPradoshToday =
      today.pradoshTithiIdx === trayIdx ||
      (today.srTithiIdx === trayIdx && next.srTithiIdx !== trayIdx && prev.pradoshTithiIdx !== trayIdx);
    if (isPradoshToday) {
      const pradoshPrefix =
        dayOfWeek === 1
          ? 'सोम प्रदोष व्रत'
          : dayOfWeek === 2
            ? 'भौम प्रदोष व्रत'
            : dayOfWeek === 6
              ? 'शनि प्रदोष व्रत'
              : 'प्रदोष व्रत';
      const pradoshPrefixEn =
        dayOfWeek === 1
          ? 'Soma Pradosh Vrat'
          : dayOfWeek === 2
            ? 'Bhauma Pradosh Vrat'
            : dayOfWeek === 6
              ? 'Shani Pradosh Vrat'
              : 'Pradosh Vrat';
      add({
        id: `pradosh-${trayIdx}`,
        nameHi: pradoshPrefix,
        nameEn: pradoshPrefixEn,
        type: 'vrat',
        category: 'pradosh',
        ruleType: 'pradosh',
        reasonHi: 'सूर्यास्त के बाद प्रदोष काल में त्रयोदशी तिथि विद्यमान होने के कारण चयनित।',
        reasonEn: 'Assigned to this date because Trayodashi prevails during evening Pradosh Kaal.',
        descriptionHi: 'सांध्य प्रदोष वेला में भगवान शिव व माता पार्वती पूजन का कल्याणकारी व्रत।',
        descriptionEn: 'Evening twilight worship and fast dedicated to Lord Shiva.',
      });
    }
  }

  // 3. MASIK SHIVARATRI / MAHASHIVARATRI (Krishna Chaturdashi at Nishita Kaal)
  const isShivaratriNight =
    today.nishitaTithiIdx === 28 ||
    (today.srTithiIdx === 28 && prev.nishitaTithiIdx !== 28 && next.srTithiIdx !== 28);
  if (isShivaratriNight) {
    const isMaha = !isAdhikMaas && purnimantaIdx === 11; // Phalguna Krishna 14 (Magha in Amanta)
    add({
      id: isMaha ? 'mahashivaratri' : 'masik-shivaratri',
      nameHi: isMaha ? 'महाशिवरात्रि महापर्व' : 'मासिक शिवरात्रि',
      nameEn: isMaha ? 'Maha Shivaratri' : 'Masik Shivaratri',
      type: isMaha ? 'festival' : 'vrat',
      category: 'shivaratri',
      ruleType: 'nishita',
      reasonHi: 'मध्यरात्रि (निशीथ काल) में कृष्ण चतुर्दशी व्याप्त होने के कारण चयनित।',
      reasonEn: 'Assigned by Dharmashastra Nishita Kaal (solar midnight) Chaturdashi rule.',
      descriptionHi: 'निशीथ काल में चार प्रहर रुद्राभिषेक व शिव आराधना का महापर्व।',
      descriptionEn: 'Sacred night of Shiva meditation and Nishita Kaal Rudrabhisheka.',
    });
  }

  // 4. SANKASHTI & VINAYAKA CHATURTHI
  if (today.moonriseTithiIdx === 18 || (today.srTithiIdx === 18 && prev.moonriseTithiIdx !== 18 && next.moonriseTithiIdx !== 18)) {
    const isSakat = !isAdhikMaas && purnimantaIdx === 10;
    const isKarwa = !isAdhikMaas && purnimantaIdx === 7;
    if (isKarwa) {
      add({
        id: 'karwa-chauth',
        nameHi: 'करवा चौथ / संकष्टी चतुर्थी',
        nameEn: 'Karwa Chauth / Sankashti Chaturthi',
        type: 'festival',
        category: 'major_festival',
        ruleType: 'chandrodaya',
        reasonHi: 'कार्तिक कृष्ण चतुर्थी चंद्रोदय-व्यापिनी होने के कारण चयनित (चंद्रोदय अर्घ्य नियम)।',
        reasonEn: 'Assigned to the evening where Kartik Krishna Chaturthi prevails at Moonrise (Chandrodaya).',
        descriptionHi: 'अखंड सौभाग्य, चंद्र अर्घ्य एवं श्री गणेश पूजा का पावन व्रत।',
        descriptionEn: 'Traditional marital fast concluding with Moonrise Arghya.',
      });
    } else {
      add({
        id: isSakat ? 'sakat-chauth' : 'sankashti-chaturthi',
        nameHi: isSakat ? 'सकट चौथ (तिलकुट चतुर्थी)' : 'संकष्टी गणेश चतुर्थी',
        nameEn: isSakat ? 'Sakat Chauth' : 'Sankashti Chaturthi',
        type: 'vrat',
        category: 'chaturthi',
        ruleType: 'chandrodaya',
        reasonHi: 'चंद्रोदय के समय कृष्ण चतुर्थी तिथि होने से संकष्टी चतुर्थी नियम लागू।',
        reasonEn: 'Observed on the evening when Krishna Chaturthi is active at Moonrise.',
        descriptionHi: 'चंद्रोदय अर्घ्य व श्री गणेश विघ्नहर्ता उपासना व्रत।',
        descriptionEn: 'Monthly Ganesha Vrat ending with Moonrise sighting.',
      });
    }
  }

  if (today.madhyahnaTithiIdx === 3 || (today.srTithiIdx === 3 && prev.madhyahnaTithiIdx !== 3 && next.madhyahnaTithiIdx !== 3)) {
    const isGaneshChaturthi = !isAdhikMaas && purnimantaIdx === 5;
    add({
      id: isGaneshChaturthi ? 'ganesh-chaturthi' : 'vinayaka-chaturthi',
      nameHi: isGaneshChaturthi ? 'श्री गणेश चतुर्थी (गणेशोत्सव)' : 'विनायक चतुर्थी',
      nameEn: isGaneshChaturthi ? 'Shri Ganesh Chaturthi' : 'Vinayaka Chaturthi',
      type: isGaneshChaturthi ? 'festival' : 'vrat',
      category: isGaneshChaturthi ? 'major_festival' : 'chaturthi',
      ruleType: 'madhyahna',
      reasonHi: 'मध्याह्न काल में शुक्ल चतुर्थी व्याप्त होने के कारण चयनित (मध्याह्न नियम)।',
      reasonEn: 'Assigned by Madhyahna (midday) prevalence of Shukla Chaturthi.',
      descriptionHi: 'विघ्नहर्ता श्री गणेश जी के प्राकट्य व मध्याह्न पूजन का पर्व।',
      descriptionEn: 'Midday worship of Lord Ganesha on Shukla Chaturthi.',
    });
  }

  // 5. PURNIMA & AMAVASYA
  if (today.srTithiIdx === 14 || (today.pradoshTithiIdx === 14 && prev.srTithiIdx !== 14 && next.srTithiIdx !== 14)) {
    add({
      id: 'purnima',
      nameHi: `${HINDU_MONTHS[purnimantaIdx].hi} पूर्णिमा`,
      nameEn: `${HINDU_MONTHS[purnimantaIdx].en} Purnima`,
      type: 'purnima',
      category: 'purnima',
      ruleType: 'udaya_tithi',
      reasonHi: 'सूर्योदय / पूर्णिमा स्नान-दान एवं सत्यनारायण व्रत नियम के अनुसार।',
      reasonEn: 'Observed on the day governed by Purnima Tithi for sacred bath and Satyanarayan Vrat.',
      descriptionHi: 'सत्यनारायण व्रत, स्नान-दान एवं चंद्र पूजन का पुण्य दिवस।',
      descriptionEn: 'Full Moon day for Satyanarayan Puja and charity.',
    });
  }

  if (today.srTithiIdx === 29 || (today.pradoshTithiIdx === 29 && prev.srTithiIdx !== 29 && next.srTithiIdx !== 29)) {
    add({
      id: 'amavasya',
      nameHi: `${HINDU_MONTHS[purnimantaIdx].hi} अमावस्या`,
      nameEn: `${HINDU_MONTHS[purnimantaIdx].en} Amavasya`,
      type: 'amavasya',
      category: 'amavasya',
      ruleType: 'udaya_tithi',
      reasonHi: 'पितृ तर्पण व स्नान-दान हेतु मध्याह्न/उदया अमावस्या नियम से निर्धारित।',
      reasonEn: 'Observed per Amavasya Pitru Tarpan rule.',
      descriptionHi: 'पितृ तर्पण, पवित्र स्नान व दान का दिवस।',
      descriptionEn: 'New Moon day for ancestral remembrance and charity.',
    });
  }

  // 6. SANKRANTI & REGIONAL SOLAR NEW YEAR FESTIVALS
  if (sankrantiInfo?.hasSankrantiToday) {
    const isMakar = sankrantiInfo.rashiEn === 'Capricorn';
    const isMesha = sankrantiInfo.rashiEn === 'Aries';
    const isKarkata = sankrantiInfo.rashiEn === 'Cancer';

    add({
      id: `sankranti-${sankrantiInfo.rashiEn.toLowerCase()}`,
      nameHi: isMakar
        ? 'मकर संक्रांति / उत्तरायण / पोंगल'
        : isMesha
          ? 'मेष संक्रांति (बैसाखी / पुथांडु / विषु / पोहेला बैशाख)'
          : `${sankrantiInfo.rashiHi} संक्रांति`,
      nameEn: isMakar
        ? 'Makar Sankranti / Pongal'
        : isMesha
          ? 'Mesha Sankranti (Baisakhi / Puthandu / Vishu / Pana)'
          : `${sankrantiInfo.rashiEn} Sankranti`,
      type: 'sankranti',
      category: 'sankranti',
      ruleType: 'sankranti',
      reasonHi: `सूर्य का ${sankrantiInfo.rashiHi} राशि में वास्तविक प्रवेश (${sankrantiInfo.exactTimeLocal})। पुण्यकाल: ${sankrantiInfo.punyaKaal}`,
      reasonEn: `Exact sidereal solar ingress into ${sankrantiInfo.rashiEn} at ${sankrantiInfo.exactTimeLocal}. Punya Kaal: ${sankrantiInfo.punyaKaal}`,
      regionalTraditions: isMakar
        ? ['उत्तर भारत', 'तमिलनाडु (थाई पोंगल)', 'गुजरात (उत्तरायण)', 'असम (माघ बिहू)']
        : isMesha
          ? ['पंजाब (बैसाखी)', 'तमिलनाडु (पुथांडु)', 'केरल (विषु)', 'बंगाल (पहेला बैशाख)', 'ओडिशा (पणा संक्रांति)']
          : isKarkata
            ? ['केरल (कर्किडकम)', 'उत्तराखंड (हरेला)']
            : undefined,
      descriptionHi: isMakar
        ? 'सूर्य का मकर राशि में प्रवेश — दान, स्नान व उत्तरायण पर्व।'
        : `सूर्य का ${sankrantiInfo.rashiHi} राशि में संक्रांति पुण्यकाल।`,
      descriptionEn: `Sidereal Sun ingress into ${sankrantiInfo.rashiEn}.`,
    });
  }

  // 7. MAJOR ANNUAL FESTIVALS (Time-of-day anchored!)
  if (!isAdhikMaas) {
    // Chaitra (0)
    if (purnimantaIdx === 0) {
      if (today.srTithiIdx === 15 && prev.srTithiIdx !== 15) {
        add({
          id: 'holi-dhulandi',
          nameHi: 'रंगोत्सव होली (धुलेंडी)',
          nameEn: 'Holi (Rangwali / Dhulandi)',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'फाल्गुन पूर्णिमा के अगले दिन चैत्र कृष्ण प्रतिपदा (उदया तिथि) को रंगोत्सव होली।',
          reasonEn: 'Celebrated on Chaitra Krishna Pratipada sunrise following Holika Dahan.',
          descriptionHi: 'वसंत और रंगों के हर्षोल्लास का महापर्व।',
          descriptionEn: 'Festival of colors and spring.',
        });
      }
      if (today.srTithiIdx === 0) {
        add({
          id: 'chaitra-navratri',
          nameHi: 'चैत्र नवरात्रि घटस्थापना / गुड़ी पड़वा / उगादि',
          nameEn: 'Chaitra Navratri / Gudi Padwa / Ugadi',
          type: 'festival',
          category: 'navratri',
          ruleType: 'udaya_tithi',
          reasonHi: 'चैत्र शुक्ल प्रतिपदा सूर्योदय (उदया तिथि) नियम से हिन्दू नववर्ष एवं नवरात्रि प्रारंभ।',
          reasonEn: 'Hindu Lunar New Year (Chaitradi) & Chaitra Navratri start at Chaitra Shukla 1 sunrise.',
          regionalTraditions: ['उत्तर भारत (चैत्र नवरात्रि)', 'महाराष्ट्र (गुड़ी पड़वा)', 'आंध्र/तेलंगाना/कर्नाटक (उगादि)', 'सिंधी (चेटी चंड)'],
          descriptionHi: 'नूतन विक्रम/शक संवत्सर प्रारंभ एवं माँ दुर्गा उपासना नवरात्रि।',
          descriptionEn: 'Start of Hindu Lunar New Year and 9-night Goddess Durga festival.',
        });
      }
      if (today.srTithiIdx === 7) {
        add({
          id: 'chaitra-ashtami',
          nameHi: 'दुर्गाष्टमी (चैत्र नवरात्रि)',
          nameEn: 'Chaitra Durga Ashtami',
          type: 'festival',
          category: 'navratri',
          ruleType: 'udaya_tithi',
          reasonHi: 'चैत्र शुक्ल अष्टमी उदया तिथि अनुसार कन्या पूजन व महागौरी पूजा।',
          reasonEn: 'Chaitra Shukla Ashtami sunrise observance.',
          descriptionHi: 'वासंतिक नवरात्रि महाष्टमी पूजन।',
          descriptionEn: 'Eighth day Durga Puja during Chaitra Navratri.',
        });
      }
      if (today.madhyahnaTithiIdx === 8 || (today.srTithiIdx === 8 && prev.madhyahnaTithiIdx !== 8 && next.madhyahnaTithiIdx !== 8)) {
        add({
          id: 'ram-navami',
          nameHi: 'श्री राम नवमी',
          nameEn: 'Shri Ram Navami',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'madhyahna',
          reasonHi: 'मध्याह्न काल (दोपहर) में चैत्र शुक्ल नवमी होने के कारण चयनित (प्रभु श्रीराम प्राकट्य समय)।',
          reasonEn: 'Observed on the day when Chaitra Shukla Navami prevails at Madhyahna (midday).',
          descriptionHi: 'मर्यादा पुरुषोत्तम भगवान श्री राम का मध्याह्न प्राकट्योत्सव।',
          descriptionEn: 'Birth celebration of Lord Shri Rama at midday.',
        });
      }
      if (today.srTithiIdx === 14) {
        add({
          id: 'hanuman-jayanti',
          nameHi: 'हनुमान जयंती',
          nameEn: 'Hanuman Jayanti',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'चैत्र शुक्ल पूर्णिमा उदया तिथि नियम के अनुसार।',
          reasonEn: 'Observed on Chaitra Purnima sunrise.',
          descriptionHi: 'संकटमोचन श्री हनुमान जी का जन्मोत्सव।',
          descriptionEn: 'Birth celebration of Lord Hanuman.',
        });
      }
    }

    // Vaishakha (1)
    if (purnimantaIdx === 1) {
      if (today.srTithiIdx === 2) {
        add({
          id: 'akshaya-tritiya',
          nameHi: 'अक्षय तृतीया (आखा तीज / परशुराम जयंती)',
          nameEn: 'Akshaya Tritiya',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'वैशाख शुक्ल तृतीया (पूर्वान्ह/उदया तिथि) अबूझ मुहूर्त नियम।',
          reasonEn: 'Observed on Vaishakha Shukla Tritiya (Aparahna/Sunrise rule).',
          descriptionHi: 'स्वयंसिद्ध अबूझ मुहूर्त — शुभ कर्म, दान व समृद्धि का पावन दिवस।',
          descriptionEn: 'Self-auspicious Abujha Muhurat day for charity and new beginnings.',
        });
      }
      if (today.srTithiIdx === 14) {
        add({
          id: 'buddha-purnima',
          nameHi: 'बुद्ध पूर्णिमा / वैशाख पूर्णिमा',
          nameEn: 'Buddha Purnima',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'वैशाख शुक्ल पूर्णिमा उदया तिथि नियम।',
          reasonEn: 'Observed on Vaishakha Purnima sunrise.',
          descriptionHi: 'भगवान बुद्ध की जयंती एवं वैशाख स्नान पूर्णिमा।',
          descriptionEn: 'Buddha Purnima full moon observance.',
        });
      }
    }

    // Jyeshtha (2)
    if (purnimantaIdx === 2) {
      if (today.srTithiIdx === 29) {
        add({
          id: 'vat-savitri',
          nameHi: 'वट सावित्री व्रत / शनि जयंती',
          nameEn: 'Vat Savitri / Shani Jayanti',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'ज्येष्ठ अमावस्या (पूर्णिमांत) उदया नियम से वट सावित्री व शनिदेव जयंती।',
          reasonEn: 'Observed on Jyeshtha Amavasya (Purnimanta) for Vat Savitri and Shani Jayanti.',
          descriptionHi: 'अखंड सौभाग्य वट पूजा एवं श्री शनिदेव प्राकट्य दिवस।',
          descriptionEn: 'Vat Savitri Vrat and Lord Shani Jayanti.',
        });
      }
      if (today.srTithiIdx === 9) {
        add({
          id: 'ganga-dussehra',
          nameHi: 'गंगा दशहरा',
          nameEn: 'Ganga Dussehra',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'ज्येष्ठ शुक्ल दशमी उदया तिथि नियम।',
          reasonEn: 'Observed on Jyeshtha Shukla Dashami.',
          descriptionHi: 'माँ गंगा के पृथ्वी पर अवतरण का महापर्व।',
          descriptionEn: 'Sacred festival of River Ganga descent.',
        });
      }
    }

    // Ashadha (3)
    if (purnimantaIdx === 3) {
      if (today.srTithiIdx === 1) {
        add({
          id: 'rath-yatra',
          nameHi: 'जगन्नाथ रथ यात्रा',
          nameEn: 'Jagannath Ratha Yatra',
          type: 'festival',
          category: 'regional',
          ruleType: 'udaya_tithi',
          reasonHi: 'आषाढ़ शुक्ल द्वितीया उदया तिथि नियम।',
          reasonEn: 'Observed on Ashadha Shukla Dwitiya.',
          regionalTraditions: ['ओडिशा (पुरी)', 'गुजरात', 'संपूर्ण भारत'],
          descriptionHi: 'श्री जगन्नाथ, बलभद्र व सुभद्रा रथयात्रा महोत्सव।',
          descriptionEn: 'Sacred Chariot Festival of Lord Jagannath.',
        });
      }
      if (today.srTithiIdx === 14) {
        add({
          id: 'guru-purnima',
          nameHi: 'गुरु पूर्णिमा / व्यास पूर्णिमा',
          nameEn: 'Guru Purnima',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'आषाढ़ शुक्ल पूर्णिमा उदया तिथि नियम।',
          reasonEn: 'Observed on Ashadha Purnima.',
          descriptionHi: 'महर्षि वेदव्यास जयंती एवं गुरु पूजन महापर्व।',
          descriptionEn: 'Festival honoring gurus and Sage Vedavyasa.',
        });
      }
    }

    // Shravana (4)
    if (purnimantaIdx === 4) {
      if (today.srTithiIdx === 2) {
        add({
          id: 'hariyali-teej',
          nameHi: 'हरियाली तीज',
          nameEn: 'Hariyali Teej',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'श्रावण शुक्ल तृतीया उदया तिथि नियम।',
          reasonEn: 'Observed on Shravana Shukla Tritiya.',
          descriptionHi: 'माता पार्वती व शिव मिलन का पावन हरियाली तीज पर्व।',
          descriptionEn: 'Monsoon festival celebrating Shiva and Parvati.',
        });
      }
      if (today.srTithiIdx === 4) {
        add({
          id: 'nag-panchami',
          nameHi: 'नाग पंचमी',
          nameEn: 'Nag Panchami',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'श्रावण शुक्ल पंचमी उदया तिथि नियम।',
          reasonEn: 'Observed on Shravana Shukla Panchami.',
          descriptionHi: 'नाग देवता व शिव पूजन का पारंपरिक पर्व।',
          descriptionEn: 'Traditional Nag Panchami worship.',
        });
      }
      if (today.srTithiIdx === 14) {
        add({
          id: 'raksha-bandhan',
          nameHi: 'रक्षाबंधन (श्रावणी पूर्णिमा)',
          nameEn: 'Raksha Bandhan',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'श्रावण शुक्ल पूर्णिमा (अपराह्न भद्रा-मुक्त काल में रक्षासूत्र बांधने का शास्त्र नियम)।',
          reasonEn: 'Shravana Purnima (tie Rakhi during Aparahna/Pradosh after Bhadra ends).',
          descriptionHi: 'भाई-बहन के पवित्र स्नेह व रक्षासूत्र का पर्व।',
          descriptionEn: 'Festival of sibling bond and protection.',
        });
      }
    }

    // Bhadrapada (5)
    if (purnimantaIdx === 5) {
      const janmaNightToday =
        today.nishitaTithiIdx === 22 ||
        (today.srTithiIdx === 22 && prev.nishitaTithiIdx !== 22 && next.srTithiIdx !== 22);
      const isVaishnavaRohini =
        observance === 'vaishnava'
          ? (today.srTithiIdx === 22 && today.srNakIdx === 3) ||
            (janmaNightToday && today.srTithiIdx === 22) ||
            (prev.nishitaTithiIdx === 22 && prev.srTithiIdx !== 22 && today.srTithiIdx === 22)
          : janmaNightToday;

      if (
        (observance === 'smarta' && janmaNightToday) ||
        (observance === 'vaishnava' && isVaishnavaRohini)
      ) {
        add({
          id: 'janmashtami',
          nameHi: 'श्री कृष्ण जन्माष्टमी',
          nameEn: 'Shri Krishna Janmashtami',
          type: 'festival',
          category: 'major_festival',
          ruleType: observance === 'vaishnava' ? 'udaya_tithi' : 'nishita',
          smartaDateIso: janmaNightToday ? today.dateIso : prev.dateIso,
          vaishnavaDateIso: today.srTithiIdx === 22 ? today.dateIso : next.dateIso,
          reasonHi:
            observance === 'smarta'
              ? 'भाद्रपद कृष्ण अष्टमी के निशीथ काल (मध्यरात्रि जन्म समय) में व्याप्त होने से स्मार्त जन्माष्टमी चयनित।'
              : 'उदया-अष्टमी व रोहिणी नक्षत्र संयोग के कारण वैष्णव जन्माष्टमी चयनित।',
          reasonEn:
            observance === 'smarta'
              ? 'Selected per Smarta rule: Bhadrapada Krishna Ashtami prevails at Nishita Kaal (midnight).'
              : 'Selected per Vaishnava rule: Udaya Ashtami & Rohini Nakshatra alignment.',
          descriptionHi: 'योगेश्वर भगवान श्री कृष्ण का मध्यरात्रि जन्मोत्सव।',
          descriptionEn: 'Midnight birth celebration of Lord Shri Krishna.',
        });
      }
      if (today.srTithiIdx === 2) {
        add({
          id: 'hartalika-teej',
          nameHi: 'हरतालिका तीज',
          nameEn: 'Hartalika Teej',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'भाद्रपद शुक्ल तृतीया उदया (हस्त नक्षत्र युक्ता) नियम।',
          reasonEn: 'Observed on Bhadrapada Shukla Tritiya.',
          descriptionHi: 'अखंड सौभाग्य हेतु निर्जला हरतालिका तीज व्रत।',
          descriptionEn: 'Hartalika Teej Vrat dedicated to Parvati and Shiva.',
        });
      }
      if (today.madhyahnaTithiIdx === 7 || (today.srTithiIdx === 7 && prev.madhyahnaTithiIdx !== 7 && next.madhyahnaTithiIdx !== 7)) {
        add({
          id: 'radhashtami',
          nameHi: 'श्री राधाष्टमी',
          nameEn: 'Radhashtami',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'madhyahna',
          reasonHi: 'भाद्रपद शुक्ल अष्टमी मध्याह्न काल में व्याप्त होने के कारण।',
          reasonEn: 'Observed when Bhadrapada Shukla Ashtami prevails at Madhyahna.',
          descriptionHi: 'श्री राधा रानी का प्राकट्योत्सव।',
          descriptionEn: 'Appearance day of Goddess Radha.',
        });
      }
      if (today.srTithiIdx === 13) {
        add({
          id: 'anant-chaturdashi',
          nameHi: 'अनंत चतुर्दशी (गणेश विसर्जन)',
          nameEn: 'Anant Chaturdashi',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'भाद्रपद शुक्ल चतुर्दशी उदया तिथि नियम।',
          reasonEn: 'Observed on Bhadrapada Shukla Chaturdashi.',
          descriptionHi: 'भगवान अनंत विष्णु पूजा एवं गणेश विसर्जन पर्व।',
          descriptionEn: 'Anant Chaturdashi & Ganesh Visarjan.',
        });
      }
    }

    // Ashwin (6)
    if (purnimantaIdx === 6) {
      if (today.srTithiIdx === 29) {
        add({
          id: 'mahalaya-amavasya',
          nameHi: 'सर्वपितृ अमावस्या (महालया)',
          nameEn: 'Sarva Pitru Amavasya (Mahalaya)',
          type: 'festival',
          category: 'amavasya',
          ruleType: 'udaya_tithi',
          reasonHi: 'आश्विन कृष्ण अमावस्या अपराह्न/उदया पितृ तर्पण नियम।',
          reasonEn: 'Concluding day of Pitru Paksha on Ashwin Amavasya.',
          descriptionHi: 'पितृ पक्ष समापन एवं सर्वपितृ श्राद्ध तर्पण दिवस।',
          descriptionEn: 'Final day of Pitru Paksha.',
        });
      }
      if (today.srTithiIdx === 0) {
        add({
          id: 'sharad-navratri',
          nameHi: 'शारदीय नवरात्रि प्रारंभ (घटस्थापना)',
          nameEn: 'Sharad Navratri Begins',
          type: 'festival',
          category: 'navratri',
          ruleType: 'udaya_tithi',
          reasonHi: 'आश्विन शुक्ल प्रतिपदा सूर्योदय (उदया तिथि) एवं प्रातः कलश स्थापना नियम।',
          reasonEn: 'Observed on Ashwin Shukla Pratipada sunrise for Kalash Sthapana.',
          descriptionHi: 'माँ दुर्गा के नौ रूपों की उपासना का शारदीय नवरात्रि महापर्व।',
          descriptionEn: 'Start of 9-day Sharad Navratri festival.',
        });
      }
      if (today.srTithiIdx === 7) {
        add({
          id: 'durga-ashtami',
          nameHi: 'दुर्गा महाष्टमी',
          nameEn: 'Durga Maha Ashtami',
          type: 'festival',
          category: 'navratri',
          ruleType: 'udaya_tithi',
          reasonHi: 'आश्विन शुक्ल अष्टमी उदया नियम से महागौरी पूजा व कन्या पूजन।',
          reasonEn: 'Observed on Ashwin Shukla Ashtami.',
          descriptionHi: 'महाअष्टमी हवन व कन्या पूजन पर्व।',
          descriptionEn: 'Sacred eighth day of Sharad Navratri.',
        });
      }
      if (today.srTithiIdx === 8) {
        add({
          id: 'mahanavami',
          nameHi: 'महानवमी (शारदीय नवरात्रि)',
          nameEn: 'Mahanavami',
          type: 'festival',
          category: 'navratri',
          ruleType: 'udaya_tithi',
          reasonHi: 'आश्विन शुक्ल नवमी उदया तिथि नियम।',
          reasonEn: 'Observed on Ashwin Shukla Navami.',
          descriptionHi: 'माँ सिद्धिदात्री पूजन एवं नवरात्रि हवन पूर्णाहुति।',
          descriptionEn: 'Ninth day of Sharad Navratri.',
        });
      }
      if (today.srTithiIdx === 9 || (today.ssTithiIdx === 9 && prev.srTithiIdx !== 9 && next.srTithiIdx !== 9)) {
        add({
          id: 'vijayadashami',
          nameHi: 'विजयादशमी (दशहरा)',
          nameEn: 'Vijayadashami (Dussehra)',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'madhyahna',
          reasonHi: 'आश्विन शुक्ल दशमी अपराह्न/श्रवण नक्षत्र नियम के अनुसार धर्म-विजय पर्व।',
          reasonEn: 'Observed on Ashwin Shukla Dashami (Aparahna / Shravana rule).',
          descriptionHi: 'असत्य पर सत्य की विजय व शमी पूजन का महापर्व।',
          descriptionEn: 'Triumph of Dharma — Vijayadashami.',
        });
      }
      if (today.nishitaTithiIdx === 14 || (today.srTithiIdx === 14 && prev.nishitaTithiIdx !== 14)) {
        add({
          id: 'sharad-purnima',
          nameHi: 'शरद पूर्णिमा (कोजागरी लक्ष्मी पूजा)',
          nameEn: 'Sharad Purnima (Kojagari)',
          type: 'festival',
          category: 'purnima',
          ruleType: 'nishita',
          reasonHi: 'रात्रि / निशीथ काल में आश्विन शुक्ल पूर्णिमा होने के कारण कोजागरी नियम लागू।',
          reasonEn: 'Observed on the night when Ashwin Purnima prevails at Kojagari/Nishita.',
          descriptionHi: 'सोलह कला चंद्र किरणों व कोजागरी महालक्ष्मी जागरण की रात्रि।',
          descriptionEn: 'Full Moon Kojagari night.',
        });
      }
    }

    // Kartika (7)
    if (purnimantaIdx === 7) {
      if (today.ssTithiIdx === 22 || (today.srTithiIdx === 22 && prev.ssTithiIdx !== 22)) {
        add({
          id: 'ahoi-ashtami',
          nameHi: 'अहोई अष्टमी',
          nameEn: 'Ahoi Ashtami',
          type: 'vrat',
          category: 'major_festival',
          ruleType: 'sunset',
          reasonHi: 'कार्तिक कृष्ण अष्टमी सायंकाल तारा दर्शन वेला में होने के कारण चयनित।',
          reasonEn: 'Observed on the evening when Kartika Krishna Ashtami prevails at dusk.',
          descriptionHi: 'संतान के दीर्घायु व कल्याण हेतु अहोई माता व्रत।',
          descriptionEn: 'Mothers’ fasting festival for children well-being.',
        });
      }
      if (today.pradoshTithiIdx === 27 || (today.srTithiIdx === 27 && prev.pradoshTithiIdx !== 27 && next.pradoshTithiIdx !== 27)) {
        add({
          id: 'dhanteras',
          nameHi: 'धनतेरस (धन्वंतरि जयंती)',
          nameEn: 'Dhanteras (Dhanvantari Jayanti)',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'pradosh',
          reasonHi: 'प्रदोष काल में कार्तिक कृष्ण त्रयोदशी व्याप्त होने के कारण धनतेरस चयनित।',
          reasonEn: 'Observed when Kartika Krishna Trayodashi prevails during Pradosh Kaal.',
          descriptionHi: 'दीपोत्सव प्रारंभ, भगवान धन्वंतरि व कुबेर दीपदान पर्व।',
          descriptionEn: 'Start of Diwali week; worship of Dhanvantari & Lakshmi.',
        });
      }
      if (today.arunodayaTithiIdx === 28 || (today.srTithiIdx === 28 && prev.arunodayaTithiIdx !== 28)) {
        add({
          id: 'narak-chaturdashi',
          nameHi: 'नरक चतुर्दशी (छोटी दिवाली / रूप चौदस)',
          nameEn: 'Naraka Chaturdashi (Choti Diwali)',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'arunodaya',
          reasonHi: 'प्रातः अरुणोदय वेला में कृष्ण चतुर्दशी होने से अभ्यंग स्नान व छोटी दिवाली निर्धारित।',
          reasonEn: 'Assigned by Arunodaya Chaturdashi rule for Abhyanga Snan.',
          descriptionHi: 'यम दीपदान, अभ्यंग स्नान व छोटी दीपावली पर्व।',
          descriptionEn: 'Pre-dawn Abhyanga Snan and Choti Diwali.',
        });
      }
      if (today.pradoshTithiIdx === 29 || (today.srTithiIdx === 29 && prev.pradoshTithiIdx !== 29 && next.pradoshTithiIdx !== 29)) {
        add({
          id: 'diwali',
          nameHi: 'दीपावली (महालक्ष्मी पूजन)',
          nameEn: 'Diwali (Lakshmi Puja)',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'pradosh',
          reasonHi: 'प्रदोष काल एवं निशीथ काल में अमावस्या व्याप्त होने के कारण लक्ष्मी पूजन दीपावली चयनित।',
          reasonEn: 'Assigned by Dharmashastra rule: Amavasya prevails during evening Pradosh Kaal.',
          descriptionHi: 'महालक्ष्मी, श्री गणेश व कुबेर पूजन का मुख्य दीपोत्सव महापर्व।',
          descriptionEn: 'Main Festival of Lights & Goddess Lakshmi Puja.',
        });
      }
      if (today.srTithiIdx === 0) {
        add({
          id: 'govardhan-puja',
          nameHi: 'गोवर्धन पूजा / अन्नकूट / गुजराती नूतन वर्ष',
          nameEn: 'Govardhan Puja / Annakoot',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'udaya_tithi',
          reasonHi: 'कार्तिक शुक्ल प्रतिपदा उदया तिथि नियम (प्रतिपदा मध्याह्न-व्यापिनी)।',
          reasonEn: 'Observed on Kartika Shukla Pratipada sunrise.',
          regionalTraditions: ['उत्तर भारत (गोवर्धन)', 'गुजरात (बेस्तु वरस / नूतन वर्ष)', 'महाराष्ट्र (बलि प्रतिपदा)'],
          descriptionHi: 'गिरिराज गोवर्धन पूजा, अन्नकूट एवं विक्रम कार्तिकादि नववर्ष।',
          descriptionEn: 'Govardhan Puja and Gujarati New Year.',
        });
      }
      if (today.madhyahnaTithiIdx === 1 || (today.srTithiIdx === 1 && prev.madhyahnaTithiIdx !== 1 && next.madhyahnaTithiIdx !== 1)) {
        add({
          id: 'bhai-dooj',
          nameHi: 'भाई दूज (यम द्वितीया)',
          nameEn: 'Bhai Dooj',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'madhyahna',
          reasonHi: 'अपराह्न / मध्याह्न काल में कार्तिक शुक्ल द्वितीया होने से भाई दूज चयनित।',
          reasonEn: 'Observed when Kartika Shukla Dwitiya prevails in Aparahna/Madhyahna.',
          descriptionHi: 'भाई-बहन के पवित्र स्नेह व तिलक का पर्व।',
          descriptionEn: 'Traditional Bhai Dooj sibling festival.',
        });
      }
      if (today.ssTithiIdx === 5 || (today.srTithiIdx === 5 && prev.ssTithiIdx !== 5 && next.ssTithiIdx !== 5)) {
        add({
          id: 'chhath-puja',
          nameHi: 'छठ महापर्व (संध्या अर्घ्य)',
          nameEn: 'Chhath Puja (Sandhya Arghya)',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'sunset',
          reasonHi: 'सूर्यास्त (संध्या अर्घ्य) समय कार्तिक शुक्ल षष्ठी व्याप्त होने के कारण चयनित।',
          reasonEn: 'Observed on the evening when Kartika Shukla Shashthi prevails at Sunset.',
          regionalTraditions: ['बिहार', 'झारखंड', 'पूर्वी उत्तर प्रदेश', 'नेपाल'],
          descriptionHi: 'भगवान सूर्यदेव व छठी मैया को संध्या अर्घ्य का महापर्व।',
          descriptionEn: 'Chhath Puja Sunset Surya Arghya.',
        });
      }
      if (today.srTithiIdx === 11) {
        add({
          id: 'tulsi-vivah',
          nameHi: 'तुलसी विवाह (प्रबोधिनी द्वादशी)',
          nameEn: 'Tulsi Vivah',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'pradosh',
          reasonHi: 'कार्तिक शुक्ल द्वादशी प्रदोष/उदया नियम से चातुर्मास समापन व तुलसी विवाह।',
          reasonEn: 'Observed on Kartika Shukla Dwadashi.',
          descriptionHi: 'माता तुलसी व शालिग्राम भगवान का पावन विवाह उत्सव।',
          descriptionEn: 'Ceremonial wedding of Tulsi & Shaligram.',
        });
      }
      if (today.srTithiIdx === 14) {
        add({
          id: 'dev-diwali',
          nameHi: 'कार्तिक पूर्णिमा / देव दीपावली',
          nameEn: 'Kartik Purnima / Dev Diwali',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'pradosh',
          reasonHi: 'कार्तिक शुक्ल पूर्णिमा उदया/प्रदोष नियम से काशी देव दीपावली।',
          reasonEn: 'Observed on Kartik Purnima.',
          descriptionHi: 'काशी देव दीपावली, त्रिपुरारी पूर्णिमा व गुरु नानक जयंती।',
          descriptionEn: 'Dev Diwali festival of lights.',
        });
      }
    }

    // Magha (10)
    if (purnimantaIdx === 10) {
      if (today.madhyahnaTithiIdx === 4 || (today.srTithiIdx === 4 && prev.madhyahnaTithiIdx !== 4 && next.madhyahnaTithiIdx !== 4)) {
        add({
          id: 'vasant-panchami',
          nameHi: 'वसंत पंचमी (सरस्वती पूजा)',
          nameEn: 'Vasant Panchami (Saraswati Puja)',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'madhyahna',
          reasonHi: 'पूर्वाह्न / मध्याह्न काल में माघ शुक्ल पंचमी होने के कारण सरस्वती पूजा निर्धारित।',
          reasonEn: 'Observed on the day when Magha Shukla Panchami prevails in Purvahna/Madhyahna.',
          descriptionHi: 'विद्या की अधिष्ठात्री देवी माँ सरस्वती पूजा एवं वसंतोत्सव।',
          descriptionEn: 'Saraswati Puja and arrival of Spring.',
        });
      }
      if (today.srTithiIdx === 6) {
        add({
          id: 'ratha-saptami',
          nameHi: 'रथ सप्तमी (सूर्य जयंती)',
          nameEn: 'Ratha Saptami',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'arunodaya',
          reasonHi: 'अरुणोदय वेला में माघ शुक्ल सप्तमी होने से सूर्य रथ सप्तमी स्नान।',
          reasonEn: 'Observed on Magha Shukla Saptami (Arunodaya rule).',
          descriptionHi: 'भगवान सूर्य के उत्तरायण रथ संचरण का आरोग्य पर्व।',
          descriptionEn: 'Surya Jayanti / Ratha Saptami.',
        });
      }
    }

    // Phalguna (11)
    if (purnimantaIdx === 11) {
      if (today.pradoshTithiIdx === 14 || (today.srTithiIdx === 14 && prev.pradoshTithiIdx !== 14 && next.pradoshTithiIdx !== 14)) {
        add({
          id: 'holika-dahan',
          nameHi: 'होलिका दहन / फाल्गुन पूर्णिमा',
          nameEn: 'Holika Dahan / Phalguna Purnima',
          type: 'festival',
          category: 'major_festival',
          ruleType: 'pradosh',
          reasonHi: 'प्रदोष काल में फाल्गुन पूर्णिमा व्याप्त होने से होलिका दहन (भद्रा-रहित समय में प्रज्वलन)।',
          reasonEn: 'Assigned to the evening when Phalguna Purnima prevails during Pradosh Kaal (performed after Bhadra ends).',
          descriptionHi: 'होलिका दहन, प्रह्लाद भक्ति स्मरण व भद्रा-मुक्त अग्नि पूजन।',
          descriptionEn: 'Holika Dahan bonfire observance (after Bhadra ends).',
        });
      }
    }
  }

  return { festivals: items, isEkadashiToday };
}

function buildRegionalCalendarInfo(params: {
  tradition: CalendarTradition;
  dateIso: string;
  purnimantaIdx: number;
  amantaIdx: number;
  sunSignToday: number;
  solarDay: number;
  vikramSamvat: number;
  shakaSamvat: number;
  isAdhikMaas: boolean;
  pakshaIsShukla: boolean;
  tithiNumber: number;
}): RegionalCalendarInfo {
  const {
    tradition,
    dateIso,
    purnimantaIdx,
    amantaIdx,
    sunSignToday,
    solarDay,
    vikramSamvat,
    shakaSamvat,
    isAdhikMaas,
    pakshaIsShukla,
    tithiNumber,
  } = params;
  const meta = TRADITION_META[tradition];
  const [gregYear, gregMonth] = dateIso.split('-').map(Number);

  if (tradition === 'gujarati') {
    // Gujarati Vikram Samvat is Kartikadi (starts Kartika Shukla 1)
    const isAfterKartikNewYear = amantaIdx >= 7 && gregMonth >= 10;
    const isBeforeChaitra = gregMonth <= 4 && amantaIdx >= 9;
    const gujVikram = isBeforeChaitra || isAfterKartikNewYear ? vikramSamvat : vikramSamvat - 1;
    const adjVikram = amantaIdx >= 7 && gregMonth >= 10 ? gregYear + 57 : vikramSamvat;
    const finalGuj = Math.max(gujVikram, adjVikram);
    return {
      tradition,
      traditionLabelHi: meta.hi,
      traditionLabelEn: meta.en,
      yearNumber: finalGuj,
      yearLabelHi: `गुजराती विक्रम संवत् ${finalGuj}`,
      yearLabelEn: `Gujarati Vikram Samvat ${finalGuj}`,
      monthNameHi: `${isAdhikMaas ? 'अधिक ' : ''}${HINDU_MONTHS[amantaIdx].hi}`,
      monthNameEn: `${isAdhikMaas ? 'Adhik ' : ''}${HINDU_MONTHS[amantaIdx].en}`,
      dayNumber: tithiNumber,
      calendarBasis: 'lunar_amanta',
      comparisonNoteHi: 'अमांत चंद्र मास (अमावस्या पर मास समाप्त; नववर्ष कार्तिक शुक्ल 1 से)',
      comparisonNoteEn: 'Amanta lunar month ending on Amavasya; Gujarati New Year starts on Kartika Shukla 1.',
    };
  }

  if (tradition === 'marathi' || tradition === 'telugu' || tradition === 'kannada') {
    return {
      tradition,
      traditionLabelHi: meta.hi,
      traditionLabelEn: meta.en,
      yearNumber: shakaSamvat,
      yearLabelHi: `शालिवाहन शक संवत् ${shakaSamvat}`,
      yearLabelEn: `Shalivahana Shaka ${shakaSamvat}`,
      monthNameHi: `${isAdhikMaas ? 'अधिक ' : ''}${HINDU_MONTHS[amantaIdx].hi}`,
      monthNameEn: `${isAdhikMaas ? 'Adhik ' : ''}${HINDU_MONTHS[amantaIdx].en}`,
      dayNumber: tithiNumber,
      calendarBasis: 'lunar_amanta',
      comparisonNoteHi: 'अमांत चंद्र मास एवं चैत्रादि शक संवत् (गुड़ी पड़वा / उगादि से नववर्ष)',
      comparisonNoteEn: 'Amanta lunar month with Chaitradi Shaka Samvat starting on Gudi Padwa / Ugadi.',
    };
  }

  if (tradition === 'tamil') {
    const m = TAMIL_MONTHS_BY_SUN_SIGN[sunSignToday];
    const thiruvalluvarYear = gregYear + 31;
    return {
      tradition,
      traditionLabelHi: meta.hi,
      traditionLabelEn: meta.en,
      yearNumber: thiruvalluvarYear,
      yearLabelHi: `तिरुवल्लुवर वर्ष ${thiruvalluvarYear} / शक ${shakaSamvat}`,
      yearLabelEn: `Thiruvalluvar Year ${thiruvalluvarYear} / Shaka ${shakaSamvat}`,
      monthNameHi: m.hi,
      monthNameEn: m.en,
      dayNumber: solarDay,
      calendarBasis: 'solar',
      comparisonNoteHi: 'सौर तिरुक्कानिदम पद्धति (सूर्य की राशि संक्रांति आधारित, चित्तिरै से नववर्ष)',
      comparisonNoteEn: 'Sidereal solar calendar anchored by Surya Sankranti starting at Mesha (Chithirai).',
    };
  }

  if (tradition === 'malayalam') {
    const m = MALAYALAM_MONTHS_BY_SUN_SIGN[sunSignToday];
    // Kollam year starts at Chingam (Simha, sunSign=4) in mid-August
    const kollamYear =
      sunSignToday >= 4 && gregMonth >= 8 ? gregYear - 824 : gregYear - 825;
    return {
      tradition,
      traditionLabelHi: meta.hi,
      traditionLabelEn: meta.en,
      yearNumber: kollamYear,
      yearLabelHi: `कोल्लम संवत् ${kollamYear} (M.E.)`,
      yearLabelEn: `Kollam Era ${kollamYear} (M.E.)`,
      monthNameHi: m.hi,
      monthNameEn: m.en,
      dayNumber: solarDay,
      calendarBasis: 'solar',
      comparisonNoteHi: 'मलयालम सौर कोल्लम पंचांग (चिंगम / सिंह संक्रांति से नववर्ष)',
      comparisonNoteEn: 'Malayalam solar Kollam calendar starting with Chingam (Simha Sankranti).',
    };
  }

  if (tradition === 'bengali') {
    const m = BENGALI_MONTHS_BY_SUN_SIGN[sunSignToday];
    const bangabda =
      sunSignToday >= 0 && gregMonth >= 4 && !(gregMonth === 4 && sunSignToday === 11)
        ? gregYear - 593
        : gregYear - 594;
    return {
      tradition,
      traditionLabelHi: meta.hi,
      traditionLabelEn: meta.en,
      yearNumber: bangabda,
      yearLabelHi: `बंगाब्द ${bangabda}`,
      yearLabelEn: `Bangabda ${bangabda}`,
      monthNameHi: m.hi,
      monthNameEn: m.en,
      dayNumber: solarDay,
      calendarBasis: 'solar',
      comparisonNoteHi: 'सौर बंगाब्द पंचांग (मेष संक्रांति / पहेला बैशाख से नववर्ष)',
      comparisonNoteEn: 'Bengali solar Bangabda calendar beginning on Pohela Boishakh (Mesha Sankranti).',
    };
  }

  if (tradition === 'odia') {
    const m = ODIA_MONTHS_BY_SUN_SIGN[sunSignToday];
    return {
      tradition,
      traditionLabelHi: meta.hi,
      traditionLabelEn: meta.en,
      yearNumber: vikramSamvat,
      yearLabelHi: `ओड़िया संवत् / शक ${shakaSamvat}`,
      yearLabelEn: `Odia Solar · Shaka ${shakaSamvat}`,
      monthNameHi: `${m.hi} (पूर्णिमांत: ${HINDU_MONTHS[purnimantaIdx].hi})`,
      monthNameEn: `${m.en} (Purnimanta: ${HINDU_MONTHS[purnimantaIdx].en})`,
      dayNumber: solarDay,
      calendarBasis: 'solar',
      comparisonNoteHi: 'सौर संक्रांति व पूर्णिमांत समन्वित ओड़िया पंचांग (पणा संक्रांति से सौर नववर्ष)',
      comparisonNoteEn: 'Odia calendar combining solar Mesha Sankranti months with Purnimanta lunar observance.',
    };
  }

  // Default: North Indian Purnimanta Vikram Samvat
  return {
    tradition: 'north_purnimanta',
    traditionLabelHi: meta.hi,
    traditionLabelEn: meta.en,
    yearNumber: vikramSamvat,
    yearLabelHi: `विक्रम संवत् ${vikramSamvat}`,
    yearLabelEn: `Vikram Samvat ${vikramSamvat}`,
    monthNameHi: `${isAdhikMaas ? 'अधिक ' : ''}${HINDU_MONTHS[purnimantaIdx].hi}`,
    monthNameEn: `${isAdhikMaas ? 'Adhik ' : ''}${HINDU_MONTHS[purnimantaIdx].en}`,
    dayNumber: pakshaIsShukla ? tithiNumber : tithiNumber + 15,
    calendarBasis: 'lunar_purnimanta',
    comparisonNoteHi: 'पूर्णिमांत चंद्र मास (पूर्णिमा पर मास समाप्त; कृष्ण पक्ष पहले व शुक्ल पक्ष बाद में)',
    comparisonNoteEn: 'Purnimanta lunar month ending on Purnima; Krishna Paksha precedes Shukla Paksha.',
  };
}

function detectPlanetaryEvents(jdET: number): PlanetaryEventNote[] {
  const events: PlanetaryEventNote[] = [];
  const sun = getBodySiderealAtJdET(jdET, sweph.constants.SE_SUN);
  const guru = getBodySiderealAtJdET(jdET, sweph.constants.SE_JUPITER);
  const shukra = getBodySiderealAtJdET(jdET, sweph.constants.SE_VENUS);
  const budha = getBodySiderealAtJdET(jdET, sweph.constants.SE_MERCURY);
  const mangal = getBodySiderealAtJdET(jdET, sweph.constants.SE_MARS);
  const shani = getBodySiderealAtJdET(jdET, sweph.constants.SE_SATURN);

  const guruDiff = Math.abs(signedDegDiff(guru.lon, sun.lon));
  if (guruDiff <= 11) {
    events.push({
      labelHi: 'गुरु अस्त (Brihaspati Asta)',
      labelEn: 'Jupiter Combust (Guru Asta)',
      detailHi: `गुरु सूर्य से ${guruDiff.toFixed(1)}° अंतर पर अस्त हैं — विवाह व गृहप्रवेश मुहूर्त वर्जित।`,
      detailEn: `Jupiter is ${guruDiff.toFixed(1)}° from Sun (combust); major Vivah/Griha Pravesh rituals are avoided.`,
      isAuspiciousRestriction: true,
    });
  }

  const shukraOrb = shukra.speed < 0 ? 8 : 10;
  const shukraDiff = Math.abs(signedDegDiff(shukra.lon, sun.lon));
  if (shukraDiff <= shukraOrb) {
    events.push({
      labelHi: 'शुक्र अस्त (Shukra Asta)',
      labelEn: 'Venus Combust (Shukra Asta)',
      detailHi: `शुक्र सूर्य से ${shukraDiff.toFixed(1)}° अंतर पर अस्त हैं — विवाह व मांगलिक कार्य वर्जित।`,
      detailEn: `Venus is ${shukraDiff.toFixed(1)}° from Sun (combust); Vivah/Vastu/Pran Pratishtha restricted.`,
      isAuspiciousRestriction: true,
    });
  }

  const sunSign = Math.floor(sun.lon / 30);
  if (sunSign === 8 || sunSign === 11) {
    events.push({
      labelHi: sunSign === 8 ? 'धनु खरमास (Kharmas)' : 'मीन खरमास (Kharmas)',
      labelEn: sunSign === 8 ? 'Dhanu Kharmas' : 'Meena Kharmas',
      detailHi: `सूर्य ${RASHIS[sunSign].nameHi} राशि में होने से खरमास सक्रिय — विवाह, मुंडन, गृहप्रवेश वर्जित (पूजा-पाठ शुभ)।`,
      detailEn: `Sun in ${RASHIS[sunSign].nameEn} triggers Kharmas; Vivah & housewarming avoided while worship remains auspicious.`,
      isAuspiciousRestriction: true,
    });
  }

  const retroList = [
    guru.speed < 0 ? 'गुरु' : '',
    shani.speed < 0 ? 'शनि' : '',
    budha.speed < 0 ? 'बुध' : '',
    mangal.speed < 0 ? 'मंगल' : '',
    shukra.speed < 0 ? 'शुक्र' : '',
  ].filter(Boolean);
  if (retroList.length > 0) {
    events.push({
      labelHi: `वक्री ग्रह: ${retroList.join(', ')}`,
      labelEn: `Retrograde Planets Active`,
      detailHi: `गोचर में ${retroList.join(', ')} वक्री गति में संचरण कर रहे हैं।`,
      detailEn: `Active retrograde motion in transit: ${retroList.join(', ')}.`,
      isAuspiciousRestriction: false,
    });
  }

  return events;
}

/**
 * Computes complete 27-item Hindu Panchang + Regional Calendar + Vrat/Festival reasons
 * using native Swiss Ephemeris (`sweph`) exclusively on backend.
 */
export function calculateDailyPanchangWithSwissEph(params: {
  dateIso?: string;
  city: CityOption;
  ayanamsa?: AyanamsaCode;
  tradition?: CalendarTradition;
  observance?: ObservanceConvention;
}): PanchangReport {
  const { mode } = ensureSwissEphConfig();
  const dateIso =
    params.dateIso && /^\d{4}-\d{2}-\d{2}$/.test(params.dateIso)
      ? params.dateIso
      : new Date().toISOString().slice(0, 10);

  const ayanamsa = params.ayanamsa ?? 'LAHIRI';
  const tradition = params.tradition ?? 'north_purnimanta';
  const observance = params.observance ?? 'smarta';
  sweph.set_sid_mode(getSweSiderealMode(ayanamsa), 0, 0);

  const tz = params.city.timezone || 'Asia/Kolkata';
  const geopos: [number, number, number] = [params.city.longitude, params.city.latitude, 0];

  const midnightLocalUtc = localDateTimeToUTC(dateIso, '00:05:00', tz);
  const noonLocalUtc = localDateTimeToUTC(dateIso, '12:00:00', tz);
  const { jdUT: midnightJdUt } = utcDateToJd(midnightLocalUtc);

  // Sunrise, Sunset, Next Sunrise, Moonrise, Moonset via Swiss Ephemeris
  const sunriseUtc =
    computeRiseSetUtc(midnightJdUt, sweph.constants.SE_SUN, sweph.constants.SE_CALC_RISE, geopos) ||
    localDateTimeToUTC(dateIso, '06:00:00', tz);
  const { jdUT: sunriseJdUt, jdET: sunriseJdEt } = utcDateToJd(sunriseUtc);

  const sunsetUtc =
    computeRiseSetUtc(sunriseJdUt, sweph.constants.SE_SUN, sweph.constants.SE_CALC_SET, geopos) ||
    localDateTimeToUTC(dateIso, '18:00:00', tz);
  const { jdET: sunsetJdEt } = utcDateToJd(sunsetUtc);

  const nextSunriseUtc =
    computeRiseSetUtc(sunriseJdUt + 0.5, sweph.constants.SE_SUN, sweph.constants.SE_CALC_RISE, geopos) ||
    new Date(sunriseUtc.getTime() + 86400000);
  const { jdET: nextSunriseJdEt } = utcDateToJd(nextSunriseUtc);

  const moonriseUtc = computeRiseSetUtc(midnightJdUt, sweph.constants.SE_MOON, sweph.constants.SE_CALC_RISE, geopos);
  const moonriseLocal =
    moonriseUtc && fmtLocalDateIso(moonriseUtc, tz) === dateIso
      ? fmtLocalTime(moonriseUtc, tz)
      : 'चंद्रोदय नहीं';

  const moonsetUtc = computeRiseSetUtc(midnightJdUt, sweph.constants.SE_MOON, sweph.constants.SE_CALC_SET, geopos);
  const moonsetLocal =
    moonsetUtc && fmtLocalDateIso(moonsetUtc, tz) === dateIso
      ? fmtLocalTime(moonsetUtc, tz)
      : 'चंद्रास्त नहीं';

  // Astronomical state at sunrise
  const { sunLon, moonLon, sunSpeed, moonSpeed } = getSunMoonSiderealAtJdET(sunriseJdEt);
  const ayanRes = sweph.get_ayanamsa_ex_ut(sunriseJdUt, ensureSwissEphConfig().epheFlag);
  const ayanDeg = ayanRes.data;

  // 1. TITHI (Start & End + Multi-span + Kshaya/Vriddhi detection)
  const diff = normalizeDeg(moonLon - sunLon);
  const tithiIdx = Math.min(29, Math.floor(diff / 12));
  const tithiNumber = (tithiIdx % 15) + 1;
  const pakshaIsShukla = tithiIdx < 15;
  const tithiPercentElapsed = Math.round(((diff % 12) / 12) * 100);
  const pakshaHi = pakshaIsShukla ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष';
  const pakshaEn = pakshaIsShukla ? 'Shukla Paksha' : 'Krishna Paksha';

  const relSpeed = Math.max(8, moonSpeed - sunSpeed);
  const evalElongation = (jd: number) => {
    const s = getSunMoonSiderealAtJdET(jd);
    return normalizeDeg(s.moonLon - s.sunLon);
  };

  const tithiStartJd = findAngleCrossingJdET({
    startJdET: sunriseJdEt,
    targetDeg: normalizeDeg(tithiIdx * 12),
    direction: -1,
    evalAngle: evalElongation,
    approxDegPerDay: relSpeed,
  });
  const tithiEndJd = findAngleCrossingJdET({
    startJdET: sunriseJdEt,
    targetDeg: normalizeDeg((tithiIdx + 1) * 12),
    direction: 1,
    evalAngle: evalElongation,
    approxDegPerDay: relSpeed,
  });

  const tithiStartUtc = jdEtToUtcDate(tithiStartJd);
  const tithiEndUtc = jdEtToUtcDate(tithiEndJd);
  const tithiStartTimeLocal = fmtEndDisplay(tithiStartUtc, tz, dateIso);
  const tithiEndTimeLocal = fmtEndDisplay(tithiEndUtc, tz, dateIso);

  const tithiSpans: PanchangElementSpan[] = [
    {
      index: tithiIdx,
      nameHi: `${pakshaIsShukla ? 'शुक्ल' : 'कृष्ण'} ${TITHIS_HI[tithiIdx]}`,
      nameEn: `${pakshaIsShukla ? 'Shukla' : 'Krishna'} ${TITHIS_EN[tithiIdx]}`,
      startLocal: tithiStartTimeLocal,
      endLocal: tithiEndTimeLocal,
      startIso: tithiStartUtc.toISOString(),
      endIso: tithiEndUtc.toISOString(),
    },
  ];

  // Check if Tithi ends before next sunrise (so another Tithi runs during the day/night)
  const nextSrState = getTithiAtJd(nextSunriseJdEt);
  const skippedTithiNamesHi: string[] = [];
  let tithiAnomalyNoteHi: string | undefined;
  let tithiAnomalyNoteEn: string | undefined;

  if (tithiEndJd < nextSunriseJdEt) {
    let cursorIdx = (tithiIdx + 1) % 30;
    let cursorStartJd = tithiEndJd;
    for (let step = 0; step < 2 && cursorStartJd < nextSunriseJdEt; step++) {
      const nextEndJd = findAngleCrossingJdET({
        startJdET: cursorStartJd + 0.002,
        targetDeg: normalizeDeg((cursorIdx + 1) * 12),
        direction: 1,
        evalAngle: evalElongation,
        approxDegPerDay: relSpeed,
      });
      const sUtc = jdEtToUtcDate(cursorStartJd);
      const eUtc = jdEtToUtcDate(nextEndJd);
      const isShuk = cursorIdx < 15;
      tithiSpans.push({
        index: cursorIdx,
        nameHi: `${isShuk ? 'शुक्ल' : 'कृष्ण'} ${TITHIS_HI[cursorIdx]}`,
        nameEn: `${isShuk ? 'Shukla' : 'Krishna'} ${TITHIS_EN[cursorIdx]}`,
        startLocal: fmtEndDisplay(sUtc, tz, dateIso),
        endLocal: fmtEndDisplay(eUtc, tz, dateIso),
        startIso: sUtc.toISOString(),
        endIso: eUtc.toISOString(),
      });
      if (nextEndJd < nextSunriseJdEt && cursorIdx !== nextSrState.tithiIdx) {
        skippedTithiNamesHi.push(`${isShuk ? 'शुक्ल' : 'कृष्ण'} ${TITHIS_HI[cursorIdx]}`);
      }
      cursorStartJd = nextEndJd;
      cursorIdx = (cursorIdx + 1) % 30;
    }
  }

  if (skippedTithiNamesHi.length > 0) {
    tithiAnomalyNoteHi = `क्षय तिथि: ${skippedTithiNamesHi.join(', ')} आज सूर्योदय के बाद प्रारंभ होकर कल सूर्योदय से पूर्व समाप्त हो रही है।`;
    tithiAnomalyNoteEn = `Kshaya (Skipped) Tithi: ${skippedTithiNamesHi.join(', ')} starts after sunrise and ends before next sunrise.`;
  } else if (nextSrState.tithiIdx === tithiIdx) {
    tithiAnomalyNoteHi = `वृद्धि तिथि: ${TITHIS_HI[tithiIdx]} तिथि आज और कल दोनों सूर्योदय पर विद्यमान रहेगी।`;
    tithiAnomalyNoteEn = `Vriddhi (Extended) Tithi: ${TITHIS_EN[tithiIdx]} spans across both today's and tomorrow's sunrise.`;
  }

  // 2. NAKSHATRA & PADA (Start & End)
  const nakSpan = 360 / 27;
  const padaSpan = nakSpan / 4;
  const nakIdx = Math.min(26, Math.floor(moonLon / nakSpan));
  const nakPada = Math.min(4, Math.floor((moonLon % nakSpan) / padaSpan) + 1);
  const nakMeta = NAKSHATRAS[nakIdx];
  const nakNameEn = NAKSHATRAS_EN[nakIdx];

  const evalMoon = (jd: number) => getSunMoonSiderealAtJdET(jd).moonLon;
  const nakStartJd = findAngleCrossingJdET({
    startJdET: sunriseJdEt,
    targetDeg: normalizeDeg(nakIdx * nakSpan),
    direction: -1,
    evalAngle: evalMoon,
    approxDegPerDay: moonSpeed,
  });
  const nakEndJd = findAngleCrossingJdET({
    startJdET: sunriseJdEt,
    targetDeg: normalizeDeg((nakIdx + 1) * nakSpan),
    direction: 1,
    evalAngle: evalMoon,
    approxDegPerDay: moonSpeed,
  });
  const padaAbsIndex = nakIdx * 4 + (nakPada - 1);
  const padaEndJd = findAngleCrossingJdET({
    startJdET: sunriseJdEt,
    targetDeg: normalizeDeg((padaAbsIndex + 1) * padaSpan),
    direction: 1,
    evalAngle: evalMoon,
    approxDegPerDay: moonSpeed,
  });

  const nakStartUtc = jdEtToUtcDate(nakStartJd);
  const nakEndUtc = jdEtToUtcDate(nakEndJd);
  const padaEndUtc = jdEtToUtcDate(padaEndJd);

  const nakshatraStartTimeLocal = fmtEndDisplay(nakStartUtc, tz, dateIso);
  const nakshatraEndTimeLocal = fmtEndDisplay(nakEndUtc, tz, dateIso);
  const nakshatraPadaEndTimeLocal = fmtEndDisplay(padaEndUtc, tz, dateIso);

  const nakshatraSpans: PanchangElementSpan[] = [
    {
      index: nakIdx,
      nameHi: `${nakMeta.nameHi} (चरण ${nakPada})`,
      nameEn: `${nakNameEn} (Pada ${nakPada})`,
      startLocal: nakshatraStartTimeLocal,
      endLocal: nakshatraEndTimeLocal,
      startIso: nakStartUtc.toISOString(),
      endIso: nakEndUtc.toISOString(),
    },
  ];
  if (nakEndJd < nextSunriseJdEt) {
    const nextNakIdx = (nakIdx + 1) % 27;
    const nextNakEndJd = findAngleCrossingJdET({
      startJdET: nakEndJd + 0.002,
      targetDeg: normalizeDeg((nextNakIdx + 1) * nakSpan),
      direction: 1,
      evalAngle: evalMoon,
      approxDegPerDay: moonSpeed,
    });
    const nextNakEndUtc = jdEtToUtcDate(nextNakEndJd);
    nakshatraSpans.push({
      index: nextNakIdx,
      nameHi: NAKSHATRAS[nextNakIdx].nameHi,
      nameEn: NAKSHATRAS_EN[nextNakIdx],
      startLocal: nakshatraEndTimeLocal,
      endLocal: fmtEndDisplay(nextNakEndUtc, tz, dateIso),
      startIso: nakEndUtc.toISOString(),
      endIso: nextNakEndUtc.toISOString(),
    });
  }

  // Varjyam & Amrit Kaal from true Nakshatra span
  const nakStartMs = nakStartUtc.getTime();
  const nakDurMs = Math.max(3600000, nakEndUtc.getTime() - nakStartMs);
  const vGhati = NAK_VARJYAM_GHATI[nakIdx];
  const aGhati = NAK_AMRIT_GHATI[nakIdx];
  const varjyamStartMs = nakStartMs + (vGhati / 60) * nakDurMs;
  const varjyamEndMs = nakStartMs + ((vGhati + 4) / 60) * nakDurMs;
  const amritStartMs = nakStartMs + (aGhati / 60) * nakDurMs;
  const amritEndMs = nakStartMs + ((aGhati + 4) / 60) * nakDurMs;

  const varjyam = `${fmtEndDisplay(new Date(varjyamStartMs), tz, dateIso)} – ${fmtEndDisplay(new Date(varjyamEndMs), tz, dateIso)}`;
  const amritKaal = `${fmtEndDisplay(new Date(amritStartMs), tz, dateIso)} – ${fmtEndDisplay(new Date(amritEndMs), tz, dateIso)}`;

  // 3. YOGA (Start & End)
  const sumLon = normalizeDeg(sunLon + moonLon);
  const yogaIdx = Math.min(26, Math.floor(sumLon / nakSpan));
  const evalYoga = (jd: number) => {
    const s = getSunMoonSiderealAtJdET(jd);
    return normalizeDeg(s.sunLon + s.moonLon);
  };
  const yogaSpeed = moonSpeed + sunSpeed;
  const yogaStartJd = findAngleCrossingJdET({
    startJdET: sunriseJdEt,
    targetDeg: normalizeDeg(yogaIdx * nakSpan),
    direction: -1,
    evalAngle: evalYoga,
    approxDegPerDay: yogaSpeed,
  });
  const yogaEndJd = findAngleCrossingJdET({
    startJdET: sunriseJdEt,
    targetDeg: normalizeDeg((yogaIdx + 1) * nakSpan),
    direction: 1,
    evalAngle: evalYoga,
    approxDegPerDay: yogaSpeed,
  });
  const yogaStartUtc = jdEtToUtcDate(yogaStartJd);
  const yogaEndUtc = jdEtToUtcDate(yogaEndJd);
  const yogaEndTimeLocal = fmtEndDisplay(yogaEndUtc, tz, dateIso);

  const yogaSpans: PanchangElementSpan[] = [
    {
      index: yogaIdx,
      nameHi: NITYA_YOGAS_HI[yogaIdx],
      nameEn: NITYA_YOGAS_EN[yogaIdx],
      startLocal: fmtEndDisplay(yogaStartUtc, tz, dateIso),
      endLocal: yogaEndTimeLocal,
      startIso: yogaStartUtc.toISOString(),
      endIso: yogaEndUtc.toISOString(),
    },
  ];
  if (yogaEndJd < nextSunriseJdEt) {
    const nyIdx = (yogaIdx + 1) % 27;
    const nyEndJd = findAngleCrossingJdET({
      startJdET: yogaEndJd + 0.002,
      targetDeg: normalizeDeg((nyIdx + 1) * nakSpan),
      direction: 1,
      evalAngle: evalYoga,
      approxDegPerDay: yogaSpeed,
    });
    const nyEndUtc = jdEtToUtcDate(nyEndJd);
    yogaSpans.push({
      index: nyIdx,
      nameHi: NITYA_YOGAS_HI[nyIdx],
      nameEn: NITYA_YOGAS_EN[nyIdx],
      startLocal: yogaEndTimeLocal,
      endLocal: fmtEndDisplay(nyEndUtc, tz, dateIso),
      startIso: yogaEndUtc.toISOString(),
      endIso: nyEndUtc.toISOString(),
    });
  }

  // 4. KARANA (Start, End, Next Karana, and Bhadra check)
  const halfTithiIdx = Math.min(59, Math.floor(diff / 6));
  const karana = getKaranaMeta(halfTithiIdx);
  const karStartJd = findAngleCrossingJdET({
    startJdET: sunriseJdEt,
    targetDeg: normalizeDeg(halfTithiIdx * 6),
    direction: -1,
    evalAngle: evalElongation,
    approxDegPerDay: relSpeed,
  });
  const karEndJd = findAngleCrossingJdET({
    startJdET: sunriseJdEt,
    targetDeg: normalizeDeg((halfTithiIdx + 1) * 6),
    direction: 1,
    evalAngle: evalElongation,
    approxDegPerDay: relSpeed,
  });
  const karStartUtc = jdEtToUtcDate(karStartJd);
  const karEndUtc = jdEtToUtcDate(karEndJd);
  const karanaEndTimeLocal = fmtEndDisplay(karEndUtc, tz, dateIso);

  const karanaSpans: PanchangElementSpan[] = [
    {
      index: halfTithiIdx,
      nameHi: karana.hi,
      nameEn: karana.en,
      startLocal: fmtEndDisplay(karStartUtc, tz, dateIso),
      endLocal: karanaEndTimeLocal,
      startIso: karStartUtc.toISOString(),
      endIso: karEndUtc.toISOString(),
    },
  ];
  let cursorKarIdx = halfTithiIdx;
  let cursorKarEndJd = karEndJd;
  for (let kStep = 0; kStep < 2 && cursorKarEndJd < nextSunriseJdEt; kStep++) {
    const nextIdx = (cursorKarIdx + 1) % 60;
    const nextEndJd = findAngleCrossingJdET({
      startJdET: cursorKarEndJd + 0.002,
      targetDeg: normalizeDeg((nextIdx + 1) * 6),
      direction: 1,
      evalAngle: evalElongation,
      approxDegPerDay: relSpeed,
    });
    const ksUtc = jdEtToUtcDate(cursorKarEndJd);
    const keUtc = jdEtToUtcDate(nextEndJd);
    const km = getKaranaMeta(nextIdx);
    karanaSpans.push({
      index: nextIdx,
      nameHi: km.hi,
      nameEn: km.en,
      startLocal: fmtEndDisplay(ksUtc, tz, dateIso),
      endLocal: fmtEndDisplay(keUtc, tz, dateIso),
      startIso: ksUtc.toISOString(),
      endIso: keUtc.toISOString(),
    });
    cursorKarIdx = nextIdx;
    cursorKarEndJd = nextEndJd;
  }

  const nextKaranaSpan = karanaSpans[1];
  const bhadraSpan = karanaSpans.find((sp) => getKaranaMeta(sp.index).isBhadra);
  const moonRashiIdx = Math.floor(moonLon / 30);
  const bhadraVaas = getBhadraVaas(moonRashiIdx);
  const bhadra: BhadraInfo = bhadraSpan
    ? {
        active: true,
        vaasHi: bhadraVaas.vaasHi,
        vaasEn: bhadraVaas.vaasEn,
        startLocal: bhadraSpan.startLocal,
        endLocal: bhadraSpan.endLocal,
        auspiciousToAvoid: bhadraVaas.auspiciousToAvoid,
        noteHi: `${bhadraVaas.noteHi} समय: ${bhadraSpan.startLocal} से ${bhadraSpan.endLocal}`,
        noteEn: `${bhadraVaas.noteEn} Window: ${bhadraSpan.startLocal} – ${bhadraSpan.endLocal}`,
      }
    : {
        active: false,
        vaasHi: 'भद्रा नहीं',
        vaasEn: 'No Bhadra',
        auspiciousToAvoid: false,
        noteHi: 'आज विष्टि (भद्रा) करण सक्रिय नहीं है।',
        noteEn: 'Vishti (Bhadra) Karana is not active in today’s Panchang window.',
      };

  // 5. PANCHAK & GANDA MOOLA
  const localWeekdayFmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(noonLocalUtc);
  const weekdayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const dayIdx = weekdayMap[localWeekdayFmt] ?? sunriseUtc.getUTCDay();
  const vara = VARA_NAMES[dayIdx];

  const isPanchakAtSr = moonLon >= 300; // Kumbha (300..330) & Meena (330..360) = Dhanishta 3rd pada..Revati
  const isPanchakInDay = isPanchakAtSr || (moonLon >= 286 && nextSrState.moonSign >= 10);
  let panchak: PanchakInfo;
  if (isPanchakInDay) {
    const pStartJd = isPanchakAtSr
      ? findAngleCrossingJdET({
          startJdET: sunriseJdEt,
          targetDeg: 300,
          direction: -1,
          evalAngle: evalMoon,
          approxDegPerDay: moonSpeed,
        })
      : findAngleCrossingJdET({
          startJdET: sunriseJdEt,
          targetDeg: 300,
          direction: 1,
          evalAngle: evalMoon,
          approxDegPerDay: moonSpeed,
        });
    const pEndJd = findAngleCrossingJdET({
      startJdET: Math.max(sunriseJdEt, pStartJd) + 0.01,
      targetDeg: 0,
      direction: 1,
      evalAngle: evalMoon,
      approxDegPerDay: moonSpeed,
    });
    const pStartUtc = jdEtToUtcDate(pStartJd);
    const pEndUtc = jdEtToUtcDate(pEndJd);
    const pType = getPanchakTypeByWeekday(
      weekdayMap[new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(pStartUtc)] ?? dayIdx
    );
    panchak = {
      active: true,
      typeHi: pType.typeHi,
      typeEn: pType.typeEn,
      startLocal: `${fmtLocalDateIso(pStartUtc, tz)} ${fmtLocalTime(pStartUtc, tz)}`,
      endLocal: `${fmtLocalDateIso(pEndUtc, tz)} ${fmtLocalTime(pEndUtc, tz)}`,
      noteHi: pType.noteHi,
      noteEn: pType.noteEn,
    };
  } else {
    panchak = {
      active: false,
      typeHi: 'पंचक नहीं',
      typeEn: 'No Panchak',
      noteHi: 'चंद्रमा कुंभ/मीन (धनिष्ठा तृतीय चरण से रेवती) के बाहर हैं — पंचक दोष नहीं।',
      noteEn: 'Moon is outside Aquarius/Pisces Panchak zone.',
    };
  }

  const gandaMoolaSet = new Set([0, 8, 9, 17, 18, 26]);
  const isGandaMoola = gandaMoolaSet.has(nakIdx);
  const gandaMoola: GandaMoolaInfo = {
    active: isGandaMoola,
    nakshatraHi: nakMeta.nameHi,
    nakshatraEn: nakNameEn,
    noteHi: isGandaMoola
      ? `${nakMeta.nameHi} गण्डमूल नक्षत्र है (समाप्ति: ${nakshatraEndTimeLocal})। नवजात शिशु जन्म होने पर 27वें दिन नक्षत्र शांति पूजन परंपरा मान्य है।`
      : 'आज गण्डमूल नक्षत्र सक्रिय नहीं है।',
    noteEn: isGandaMoola
      ? `${nakNameEn} is a Ganda Moola Nakshatra (until ${nakshatraEndTimeLocal}); traditional 27th-day Shanti is observed for births.`
      : 'Ganda Moola Nakshatra is not active.',
  };

  // 6. LUNAR MONTHS, ADHIK/KSHAYA MAAS, SAMVATSARA, AYANA, RITU, SANKRANTI
  const sunSignToday = Math.floor(sunLon / 30);
  const prevNmJdET = findPrevNewMoonJdET(sunriseJdEt);
  const nextNmJdET = findNextNewMoonJdET(sunriseJdEt + 0.01);
  const prevNmSunSign = Math.floor(getSunMoonSiderealAtJdET(prevNmJdET).sunLon / 30);
  const nextNmSunSign = Math.floor(getSunMoonSiderealAtJdET(nextNmJdET).sunLon / 30);

  const isAdhikMaas = prevNmSunSign === nextNmSunSign;
  const isKshayaMaas = (nextNmSunSign - prevNmSunSign + 12) % 12 === 2;
  const amantaIdx = (prevNmSunSign + 1) % 12;
  // In Adhik Maas, Purnimanta Krishna Paksha retains the same Adhik month name as the Shukla Paksha
  const purnimantaIdx = pakshaIsShukla || isAdhikMaas ? amantaIdx : (amantaIdx + 1) % 12;

  const [gregYear, gregMonth] = dateIso.split('-').map(Number);
  const isBeforeChaitraShukla =
    gregMonth <= 4 && (purnimantaIdx >= 9 || (purnimantaIdx === 0 && !pakshaIsShukla));
  const vikramSamvat = isBeforeChaitraShukla ? gregYear + 56 : gregYear + 57;
  const shakaSamvat = vikramSamvat - 135;

  const samvIdx = ((shakaSamvat + 11) % 60 + 60) % 60;
  const samv = SAMVATSARA_LIST[samvIdx];

  // Sidereal Solar Month & Sankranti check
  const prevIngressJdET = findSolarIngressJdET(sunriseJdEt - (sunLon % 30) / 0.9856, sunSignToday);
  const nextSign = (sunSignToday + 1) % 12;
  const nextIngressJdET = findSolarIngressJdET(sunriseJdEt + (30 - (sunLon % 30)) / 0.9856, nextSign);
  const prevIngressUtc = jdEtToUtcDate(prevIngressJdET);
  const nextIngressUtc = jdEtToUtcDate(nextIngressJdET);

  const hasIngressToday =
    fmtLocalDateIso(nextIngressUtc, tz) === dateIso || fmtLocalDateIso(prevIngressUtc, tz) === dateIso;
  const activeIngressUtc = fmtLocalDateIso(nextIngressUtc, tz) === dateIso ? nextIngressUtc : prevIngressUtc;
  const activeIngressSign =
    fmtLocalDateIso(nextIngressUtc, tz) === dateIso ? nextSign : sunSignToday;

  const srMs = sunriseUtc.getTime();
  const ssMs = sunsetUtc.getTime();
  const nextSrMs = nextSunriseUtc.getTime();

  let sankrantiInfo: SankrantiDailyInfo | null = null;
  if (hasIngressToday) {
    const ingMs = activeIngressUtc.getTime();
    const punyaStart = Math.max(srMs, ingMs - 8 * 3600000);
    const punyaEnd = Math.min(ssMs, ingMs + 8 * 3600000);
    const mahaStart = Math.max(srMs, ingMs - 24 * 60000);
    const mahaEnd = Math.min(ssMs, ingMs + 24 * 60000);
    sankrantiInfo = {
      hasSankrantiToday: true,
      rashiHi: RASHIS[activeIngressSign].nameHi,
      rashiEn: RASHIS[activeIngressSign].nameEn,
      exactTimeLocal: fmtLocalTime(activeIngressUtc, tz),
      exactUtcIso: activeIngressUtc.toISOString(),
      punyaKaal: punyaStart < punyaEnd ? fmtWindow(punyaStart, punyaEnd, tz) : fmtLocalTime(activeIngressUtc, tz),
      mahaPunyaKaal: mahaStart < mahaEnd ? fmtWindow(mahaStart, mahaEnd, tz) : fmtLocalTime(activeIngressUtc, tz),
      isKharmas: activeIngressSign === 8 || activeIngressSign === 11,
    };
  }

  // Solar day calculation
  const ingLocalMid = localDateTimeToUTC(fmtLocalDateIso(prevIngressUtc, tz), '00:00:00', tz).getTime();
  const todayLocalMid = localDateTimeToUTC(dateIso, '00:00:00', tz).getTime();
  const solarDay = Math.max(1, Math.round((todayLocalMid - ingLocalMid) / 86400000) + 1);

  // Ayana & Ritu
  const isSiderealUttarayana = [9, 10, 11, 0, 1, 2].includes(sunSignToday);
  const ayanaHi = isSiderealUttarayana ? 'उत्तरायण' : 'दक्षिणायन';
  const ayanaEn = isSiderealUttarayana ? 'Uttarayana' : 'Dakshinayana';
  const rituIdx = Math.floor(amantaIdx / 2) % 6;
  const ritu = RITUS[rituIdx];

  // 7. DAY & NIGHT MUHURATS / KAAL WINDOWS
  const dayDurationMs = Math.max(3600000, ssMs - srMs);
  const nightDurationMs = Math.max(3600000, nextSrMs - ssMs);
  const dayDuration = fmtDuration(dayDurationMs);
  const nightDuration = fmtDuration(nightDurationMs);

  const dayMuhurtaMs = dayDurationMs / 15;
  const nightMuhurtaMs = nightDurationMs / 15;
  const segMs = dayDurationMs / 8;

  const slotWindow = (slot1Based: number) =>
    fmtWindow(srMs + (slot1Based - 1) * segMs, srMs + slot1Based * segMs, tz);

  const brahmaMuhurta = fmtWindow(srMs - 2 * nightMuhurtaMs, srMs - nightMuhurtaMs, tz);
  const pratahSandhya = fmtWindow(srMs - nightMuhurtaMs, srMs + 12 * 60000, tz);
  const madhyahnaKaal = fmtWindow(srMs + 6 * dayMuhurtaMs, srMs + 9 * dayMuhurtaMs, tz);
  const pradoshKaal = fmtWindow(ssMs, ssMs + 3 * nightMuhurtaMs, tz);
  const nightMidMs = (ssMs + nextSrMs) / 2;
  const nishitaKaal = fmtWindow(nightMidMs - nightMuhurtaMs / 2, nightMidMs + nightMuhurtaMs / 2, tz);
  const abhijitStartMs = srMs + 7 * dayMuhurtaMs;
  const abhijitEndMs = srMs + 8 * dayMuhurtaMs;
  const abhijitMuhurat =
    dayIdx === 3
      ? `कोई नहीं (बुधवार वर्जित — सामान्य मध्याह्न ${fmtWindow(abhijitStartMs, abhijitEndMs, tz)})`
      : fmtWindow(abhijitStartMs, abhijitEndMs, tz);
  const durMuhurta = vara.durSlots.map((slot) =>
    fmtWindow(srMs + (slot - 1) * dayMuhurtaMs, srMs + slot * dayMuhurtaMs, tz)
  );

  const dayChoghadiya = buildChoghadiyaList(srMs, ssMs, DAY_CHOGHADIYA_CYCLE, DAY_START_IDX[dayIdx], tz);
  const nightChoghadiya = buildChoghadiyaList(ssMs, nextSrMs, NIGHT_CHOGHADIYA_CYCLE, NIGHT_START_IDX[dayIdx], tz);

  // 8. OBSERVANCE-AWARE VRATS & FESTIVALS
  const prevSnap = buildDaySnapshot(addDaysIso(dateIso, -1), params.city, geopos);
  const todaySnap = buildDaySnapshot(dateIso, params.city, geopos);
  const nextSnap = buildDaySnapshot(addDaysIso(dateIso, 1), params.city, geopos);

  const { festivals, isEkadashiToday } = getObservanceEvaluations({
    today: todaySnap,
    prev: prevSnap,
    next: nextSnap,
    purnimantaIdx,
    amantaIdx,
    dayOfWeek: dayIdx,
    isAdhikMaas,
    tradition,
    observance,
    sankrantiInfo,
    bhadraEndsBeforePradosh: Boolean(bhadra.active && bhadraVaas.auspiciousToAvoid),
  });

  const regionalCalendar = buildRegionalCalendarInfo({
    tradition,
    dateIso,
    purnimantaIdx,
    amantaIdx,
    sunSignToday,
    solarDay,
    vikramSamvat,
    shakaSamvat,
    isAdhikMaas,
    pakshaIsShukla,
    tithiNumber,
  });

  const planetaryEvents = detectPlanetaryEvents(sunriseJdEt);

  const ayanLabel = `${AYANAMSA_LABELS[ayanamsa].hi} · Swiss Ephemeris [${mode}]`;
  const ayanFmt = formatDegMinSec(ayanDeg);

  return {
    dateIso,
    locationNameHi: params.city.nameHi,
    locationNameEn: params.city.nameEn,
    latitude: params.city.latitude,
    longitude: params.city.longitude,
    timezone: tz,
    weekdayIndex: dayIdx,
    varaHi: vara.hi,
    varaEn: vara.en,
    pakshaHi,
    pakshaEn,
    tithiNumber,
    tithiNameHi: TITHIS_HI[tithiIdx],
    tithiNameEn: TITHIS_EN[tithiIdx],
    tithiPercentElapsed,
    tithiStartTimeLocal,
    tithiEndTimeLocal,
    tithiSpans,
    nakshatraNameHi: nakMeta.nameHi,
    nakshatraNameEn: nakNameEn,
    nakshatraLordHi: nakMeta.lordHi,
    nakshatraPada: nakPada,
    nakshatraPadaEndTimeLocal,
    nakshatraStartTimeLocal,
    nakshatraEndTimeLocal,
    nakshatraSpans,
    yogaNameHi: NITYA_YOGAS_HI[yogaIdx],
    yogaNameEn: NITYA_YOGAS_EN[yogaIdx],
    yogaEndTimeLocal,
    yogaSpans,
    karanaNameHi: karana.hi,
    karanaNameEn: karana.en,
    karanaEndTimeLocal,
    nextKaranaNameHi: nextKaranaSpan?.nameHi,
    nextKaranaNameEn: nextKaranaSpan?.nameEn,
    nextKaranaEndTimeLocal: nextKaranaSpan?.endLocal,
    karanaSpans,
    sunriseLocal: fmtLocalTime(sunriseUtc, tz),
    sunsetLocal: fmtLocalTime(sunsetUtc, tz),
    moonriseLocal,
    moonsetLocal,
    dayDuration,
    nightDuration,
    brahmaMuhurta,
    pratahSandhya,
    madhyahnaKaal,
    pradoshKaal,
    nishitaKaal,
    rahuKaal: slotWindow(vara.rahuSlot),
    gulikaKaal: slotWindow(vara.gulikaSlot),
    yamagandaKaal: slotWindow(vara.yamaSlot),
    abhijitMuhurat,
    durMuhurta,
    varjyam,
    amritKaal,
    sunRashiHi: RASHIS[sunSignToday].nameHi,
    sunRashiEn: RASHIS[sunSignToday].nameEn,
    moonRashiHi: RASHIS[moonRashiIdx].nameHi,
    moonRashiEn: RASHIS[moonRashiIdx].nameEn,
    hinduMonthHi: `${isAdhikMaas ? 'अधिक ' : ''}${HINDU_MONTHS[purnimantaIdx].hi}`,
    hinduMonthEn: `${isAdhikMaas ? 'Adhik ' : ''}${HINDU_MONTHS[purnimantaIdx].en}`,
    amantaMonthHi: `${isAdhikMaas ? 'अधिक ' : ''}${HINDU_MONTHS[amantaIdx].hi}`,
    amantaMonthEn: `${isAdhikMaas ? 'Adhik ' : ''}${HINDU_MONTHS[amantaIdx].en}`,
    purnimantaMonthHi: `${isAdhikMaas ? 'अधिक ' : ''}${HINDU_MONTHS[purnimantaIdx].hi}`,
    purnimantaMonthEn: `${isAdhikMaas ? 'Adhik ' : ''}${HINDU_MONTHS[purnimantaIdx].en}`,
    isAdhikMaas,
    isKshayaMaas,
    vikramSamvat,
    shakaSamvat,
    samvatsaraHi: samv.hi,
    samvatsaraEn: samv.en,
    ayanaHi,
    ayanaEn,
    rituHi: ritu.hi,
    rituEn: ritu.en,
    solarMonthHi: TAMIL_MONTHS_BY_SUN_SIGN[sunSignToday].hi,
    solarMonthEn: RASHIS[sunSignToday].nameEn,
    solarDay,
    regionalCalendar,
    sankrantiInfo,
    panchak,
    bhadra,
    gandaMoola,
    tithiAnomalyNoteHi,
    tithiAnomalyNoteEn,
    skippedTithiNamesHi: skippedTithiNamesHi.length > 0 ? skippedTithiNamesHi : undefined,
    planetaryEvents,
    ayanamsaName: ayanLabel,
    ayanamsaFormatted: ayanFmt,
    conventionNoteHi: `दृक् गणित · ${TRADITION_META[tradition].hi} · ${observance === 'vaishnava' ? 'वैष्णव नियम' : 'स्मार्त नियम'} · ${AYANAMSA_LABELS[ayanamsa].hi} (${ayanFmt})`,
    conventionNoteEn: `Drik Ganita · ${TRADITION_META[tradition].en} · ${observance === 'vaishnava' ? 'Vaishnava' : 'Smarta'} · ${AYANAMSA_LABELS[ayanamsa].en} (${ayanFmt})`,
    calculationSource: `Swiss Ephemeris v${sweph.version()} (${mode})`,
    ephemerisMode: mode,
    lastCalculatedIso: new Date().toISOString(),
    observanceConvention: observance,
    calendarTradition: tradition,
    isPurnima: tithiIdx === 14,
    isAmavasya: tithiIdx === 29,
    isEkadashi: isEkadashiToday,
    festivals,
    dayChoghadiya,
    nightChoghadiya,
  };
}

export function calculateMonthlyPanchangFull(params: {
  year: number;
  month: number; // 1..12
  city: CityOption;
  ayanamsa?: AyanamsaCode;
  tradition?: CalendarTradition;
  observance?: ObservanceConvention;
}): PanchangMonthSummary {
  const { mode } = ensureSwissEphConfig();
  const { year, month, city } = params;
  const ayanamsa = params.ayanamsa ?? 'LAHIRI';
  const tradition = params.tradition ?? 'north_purnimanta';
  const observance = params.observance ?? 'smarta';

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const days: PanchangReport[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dateIso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    days.push(
      calculateDailyPanchangWithSwissEph({
        dateIso,
        city,
        ayanamsa,
        tradition,
        observance,
      })
    );
  }

  const sample = days[0];
  return {
    year,
    month,
    locationNameHi: city.nameHi,
    locationNameEn: city.nameEn,
    timezone: city.timezone || 'Asia/Kolkata',
    ayanamsaName: sample?.ayanamsaName || `${AYANAMSA_LABELS[ayanamsa].hi} · Swiss Ephemeris`,
    conventionNoteHi: sample?.conventionNoteHi || `दृक् गणित · ${AYANAMSA_LABELS[ayanamsa].hi}`,
    conventionNoteEn: sample?.conventionNoteEn || `Drik Ganita · ${AYANAMSA_LABELS[ayanamsa].en}`,
    tradition,
    observance,
    calculationSource: `Swiss Ephemeris v${sweph.version()} (${mode})`,
    ephemerisMode: mode,
    lastCalculatedIso: new Date().toISOString(),
    days,
  };
}

const CIVIL_MONTHS_HI = [
  'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
  'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर',
];
const CIVIL_MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function calculateYearlyCalendarWithSwissEph(params: {
  year: number;
  mode: 'civil' | 'hindu';
  city: CityOption;
  ayanamsa?: AyanamsaCode;
  tradition?: CalendarTradition;
  observance?: ObservanceConvention;
}): YearlyCalendarData {
  const { mode: ephMode } = ensureSwissEphConfig();
  const ayanamsa = params.ayanamsa ?? 'LAHIRI';
  const tradition = params.tradition ?? 'north_purnimanta';
  const observance = params.observance ?? 'smarta';

  // For 'hindu' mode (Chaitra..Phalguna), scan March of `year` through March of `year + 1`
  const allDays: PanchangReport[] = [];
  if (params.mode === 'civil') {
    for (let m = 1; m <= 12; m++) {
      const mSum = calculateMonthlyPanchangFull({
        year: params.year,
        month: m,
        city: params.city,
        ayanamsa,
        tradition,
        observance,
      });
      allDays.push(...mSum.days);
    }
  } else {
    for (let m = 3; m <= 12; m++) {
      const mSum = calculateMonthlyPanchangFull({
        year: params.year,
        month: m,
        city: params.city,
        ayanamsa,
        tradition,
        observance,
      });
      allDays.push(...mSum.days);
    }
    for (let m = 1; m <= 4; m++) {
      const mSum = calculateMonthlyPanchangFull({
        year: params.year + 1,
        month: m,
        city: params.city,
        ayanamsa,
        tradition,
        observance,
      });
      allDays.push(...mSum.days);
    }
  }

  const months: YearlyCalendarMonthSummary[] = [];
  const events: YearlyCalendarEventEntry[] = [];

  if (params.mode === 'civil') {
    for (let m = 1; m <= 12; m++) {
      const prefix = `${params.year}-${String(m).padStart(2, '0')}`;
      const mDays = allDays.filter((d) => d.dateIso.startsWith(prefix));
      months.push(summarizeYearBucket(m, `${CIVIL_MONTHS_HI[m - 1]} ${params.year}`, `${CIVIL_MONTHS_EN[m - 1]} ${params.year}`, mDays));
    }
  } else {
    // Group chronologically by Hindu month boundaries (Chaitra Shukla .. Phalguna)
    // Allow tithiNumber <= 2 in case Pratipada is a Kshaya tithi between two sunrises (e.g. March 2026)
    const startIdx = allDays.findIndex(
      (d) =>
        (d.purnimantaMonthEn === 'Chaitra' || d.amantaMonthEn === 'Chaitra') &&
        d.pakshaEn === 'Shukla Paksha' &&
        d.tithiNumber <= 2
    );
    const trimmed = startIdx >= 0 ? allDays.slice(startIdx) : allDays;
    const buckets: { labelHi: string; labelEn: string; days: PanchangReport[] }[] = [];
    for (const day of trimmed) {
      const labelHi =
        tradition === 'north_purnimanta' || tradition === 'odia'
          ? day.hinduMonthHi || 'मास'
          : day.regionalCalendar?.monthNameHi || day.amantaMonthHi || 'मास';
      const labelEn =
        tradition === 'north_purnimanta' || tradition === 'odia'
          ? day.hinduMonthEn || 'Month'
          : day.regionalCalendar?.monthNameEn || day.amantaMonthEn || 'Month';

      const lastBucket = buckets[buckets.length - 1];
      if (!lastBucket || lastBucket.labelEn !== labelEn) {
        if (buckets.length >= 13) break;
        buckets.push({ labelHi, labelEn, days: [day] });
      } else {
        lastBucket.days.push(day);
      }
    }
    buckets.forEach((b, idx) => {
      months.push(summarizeYearBucket(idx + 1, b.labelHi, b.labelEn, b.days));
    });
  }

  const seenDayBucket = params.mode === 'civil' ? allDays : months.flatMap((m) => m.days);
  for (const day of seenDayBucket) {
    for (const fest of day.festivals || []) {
      events.push({
        dateIso: day.dateIso,
        varaHi: day.varaHi,
        varaEn: day.varaEn,
        hinduMonthHi: day.hinduMonthHi || '',
        hinduMonthEn: day.hinduMonthEn || '',
        tithiNameHi: day.tithiNameHi,
        tithiNameEn: day.tithiNameEn,
        pakshaHi: day.pakshaHi,
        nakshatraNameHi: day.nakshatraNameHi,
        sunriseLocal: day.sunriseLocal,
        festival: fest,
      });
    }
  }

  const vsValues = Array.from(new Set(seenDayBucket.map((d) => d.vikramSamvat).filter((v): v is number => Boolean(v))));
  const ssValues = Array.from(new Set(seenDayBucket.map((d) => d.shakaSamvat).filter((v): v is number => Boolean(v))));
  const sample = seenDayBucket[0];

  return {
    year: params.year,
    mode: params.mode,
    tradition,
    observance,
    ayanamsaName: sample?.ayanamsaName || AYANAMSA_LABELS[ayanamsa].hi,
    locationNameHi: params.city.nameHi,
    locationNameEn: params.city.nameEn,
    timezone: params.city.timezone || 'Asia/Kolkata',
    vikramSamvatRange: vsValues.length > 1 ? `${vsValues[0]}–${vsValues[vsValues.length - 1]}` : `${vsValues[0] || params.year + 57}`,
    shakaSamvatRange: ssValues.length > 1 ? `${ssValues[0]}–${ssValues[ssValues.length - 1]}` : `${ssValues[0] || params.year - 78}`,
    calculationSource: `Swiss Ephemeris v${sweph.version()} (${ephMode})`,
    ephemerisMode: ephMode,
    lastCalculatedIso: new Date().toISOString(),
    months,
    events,
  };
}

function summarizeYearBucket(
  monthIndex: number,
  labelHi: string,
  labelEn: string,
  days: PanchangReport[]
): YearlyCalendarMonthSummary {
  const purnimaDates = days.filter((d) => d.isPurnima).map((d) => d.dateIso);
  const amavasyaDates = days.filter((d) => d.isAmavasya).map((d) => d.dateIso);
  const ekadashiDates = days.filter((d) => d.isEkadashi).map((d) => d.dateIso);
  const festivalCount = days.reduce((sum, d) => sum + (d.festivals?.length || 0), 0);
  return {
    monthIndex,
    labelHi,
    labelEn,
    totalDays: days.length,
    purnimaDates,
    amavasyaDates,
    ekadashiDates,
    festivalCount,
    days,
  };
}
