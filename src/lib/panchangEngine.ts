import * as Astronomy from 'astronomy-engine';
import {
  formatDegMinSec,
  getLahiriAyanamsaDeg,
  localDateTimeToUTC,
  NAKSHATRAS,
  normalizeDeg,
  RASHIS,
} from './vedicEngine.ts';
import type {
  ChoghadiyaSlot,
  CityOption,
  PanchangFestivalItem,
  PanchangMonthSummary,
  PanchangReport,
} from '../types/kundli.ts';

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

const HINDU_MONTHS = [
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

const VARA_NAMES = [
  { hi: 'रविवार', en: 'Sunday', rahuSlot: 8, yamaSlot: 5, gulikaSlot: 7 },
  { hi: 'सोमवार', en: 'Monday', rahuSlot: 2, yamaSlot: 4, gulikaSlot: 6 },
  { hi: 'मंगलवार', en: 'Tuesday', rahuSlot: 7, yamaSlot: 3, gulikaSlot: 5 },
  { hi: 'बुधवार', en: 'Wednesday', rahuSlot: 5, yamaSlot: 2, gulikaSlot: 4 },
  { hi: 'गुरुवार', en: 'Thursday', rahuSlot: 6, yamaSlot: 1, gulikaSlot: 3 },
  { hi: 'शुक्रवार', en: 'Friday', rahuSlot: 4, yamaSlot: 7, gulikaSlot: 2 },
  { hi: 'शनिवार', en: 'Saturday', rahuSlot: 3, yamaSlot: 6, gulikaSlot: 1 },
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
  'udveg',
  'char',
  'labh',
  'amrit',
  'kaal',
  'shubh',
  'rog',
];
// Sun=0->udveg(0), Mon=1->amrit(3), Tue=2->rog(6), Wed=3->labh(2), Thu=4->shubh(5), Fri=5->char(1), Sat=6->kaal(4)
const DAY_START_IDX = [0, 3, 6, 2, 5, 1, 4];

const NIGHT_CHOGHADIYA_CYCLE: ChoghadiyaSlot['nature'][] = [
  'shubh',
  'amrit',
  'char',
  'rog',
  'kaal',
  'labh',
  'udveg',
];
// Sun=0->shubh(0), Mon=1->char(2), Tue=2->kaal(4), Wed=3->udveg(6), Thu=4->amrit(1), Fri=5->rog(3), Sat=6->labh(5)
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

function getKarana(halfTithiIndex: number): { hi: string; en: string } {
  if (halfTithiIndex === 0) return { hi: 'किंस्तुघ्न', en: 'Kimstughna' };
  if (halfTithiIndex === 57) return { hi: 'शकुनि', en: 'Shakuni' };
  if (halfTithiIndex === 58) return { hi: 'चतुष्पाद', en: 'Chatushpada' };
  if (halfTithiIndex === 59) return { hi: 'नाग', en: 'Naga' };
  return MOVABLE_KARANAS[(halfTithiIndex - 1) % 7];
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

function fmtWindow(startMs: number, endMs: number, timezone: string): string {
  return `${fmtLocalTime(new Date(startMs), timezone)} – ${fmtLocalTime(new Date(endMs), timezone)}`;
}

function addDaysIso(dateIso: string, delta: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function findAngleCrossingLocal(
  startMs: number,
  targetDeg: number,
  getValueDeg: (ms: number) => number,
  degPerHourApprox: number,
  timezone: string,
  baseDateIso: string
): string {
  const startVal = getValueDeg(startMs);
  let remaining = normalizeDeg(targetDeg - startVal);
  if (remaining < 0.02) remaining = 0.02;

  let guessMs = startMs + (remaining / degPerHourApprox) * 3600000;
  for (let i = 0; i < 4; i++) {
    const val = getValueDeg(guessMs);
    let err = targetDeg - val;
    if (err > 180) err -= 360;
    if (err < -180) err += 360;
    if (Math.abs(err) < 0.01) break;
    guessMs += (err / degPerHourApprox) * 3600000;
  }

  const endDate = new Date(guessMs);
  const endDateIso = fmtLocalDateIso(endDate, timezone);
  const tStr = fmtLocalTime(endDate, timezone);
  if (endDateIso === baseDateIso) return tStr;
  const [, m, d] = endDateIso.split('-');
  return `${tStr} (${d}/${m})`;
}

function buildChoghadiyaList(
  startMs: number,
  endMs: number,
  cycle: ChoghadiyaSlot['nature'][],
  startIdx: number,
  timezone: string
): ChoghadiyaSlot[] {
  const segMs = (endMs - startMs) / 8;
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

function buildFestivalsAndVrats(params: {
  purnimantaIdx: number;
  amantaIdx: number;
  tithiIdx: number; // 0..29
  pakshaIsShukla: boolean;
  tithiNumber: number; // 1..15
  sunSignToday: number;
  sunSignYesterday: number;
  dayOfWeek: number;
  isAdhikMaas: boolean;
}): PanchangFestivalItem[] {
  const {
    purnimantaIdx,
    amantaIdx,
    tithiIdx,
    pakshaIsShukla,
    tithiNumber,
    sunSignToday,
    sunSignYesterday,
    dayOfWeek,
    isAdhikMaas,
  } = params;

  const items: PanchangFestivalItem[] = [];

  if (tithiIdx === 14) {
    items.push({
      id: 'purnima',
      nameHi: `${HINDU_MONTHS[purnimantaIdx].hi} पूर्णिमा`,
      nameEn: `${HINDU_MONTHS[purnimantaIdx].en} Purnima`,
      type: 'purnima',
      descriptionHi: 'सत्यनारायण व्रत, पवित्र स्नान, दान एवं चंद्र दर्शन का विशेष पुण्य दिवस।',
      descriptionEn: 'Full Moon day ideal for Satyanarayan Vrat, charity and meditation.',
    });
  }

  if (tithiIdx === 29) {
    items.push({
      id: 'amavasya',
      nameHi: `${HINDU_MONTHS[purnimantaIdx].hi} अमावस्या`,
      nameEn: `${HINDU_MONTHS[purnimantaIdx].en} Amavasya`,
      type: 'amavasya',
      descriptionHi: 'पितृ तर्पण, दान-पुण्य व आत्मचिंतन का प्रमुख दिन।',
      descriptionEn: 'New Moon day dedicated to ancestral remembrance (Pitru Tarpan) and charity.',
    });
  }

  if (tithiNumber === 11 && !isAdhikMaas) {
    const key = `${amantaIdx}-${pakshaIsShukla ? 'S' : 'K'}`;
    const ekName = EKADASHI_NAMES[key] || {
      hi: `${HINDU_MONTHS[purnimantaIdx].hi} एकादशी`,
      en: `${HINDU_MONTHS[purnimantaIdx].en} Ekadashi`,
    };
    items.push({
      id: `ekadashi-${key}`,
      nameHi: ekName.hi,
      nameEn: ekName.en,
      type: 'ekadashi',
      descriptionHi: 'भगवान विष्णु की आराधना एवं एकादशी उपवास का पावन व्रत।',
      descriptionEn: 'Sacred Ekadashi fasting day dedicated to Lord Vishnu.',
    });
  }

  if (tithiNumber === 13) {
    const pradoshPrefix =
      dayOfWeek === 1 ? 'सोम प्रदोष' : dayOfWeek === 2 ? 'भौम प्रदोष' : dayOfWeek === 6 ? 'शनि प्रदोष' : 'प्रदोष व्रत';
    items.push({
      id: 'pradosh',
      nameHi: pradoshPrefix,
      nameEn: 'Pradosh Vrat',
      type: 'vrat',
      descriptionHi: 'सूर्यास्त के समय प्रदोष काल में भगवान शिव पूजन का शुभ व्रत।',
      descriptionEn: 'Twilight Shiva worship fast on Trayodashi.',
    });
  }

  if (tithiNumber === 4) {
    items.push({
      id: pakshaIsShukla ? 'vinayaka-chaturthi' : 'sankashti-chaturthi',
      nameHi: pakshaIsShukla ? 'विनायक चतुर्थी' : 'संकष्टी चतुर्थी',
      nameEn: pakshaIsShukla ? 'Vinayaka Chaturthi' : 'Sankashti Chaturthi',
      type: 'vrat',
      descriptionHi: 'भगवान श्री गणेश की उपासना एवं विघ्न निवारण व्रत।',
      descriptionEn: 'Auspicious Chaturthi dedicated to Lord Ganesha.',
    });
  }

  if (!pakshaIsShukla && tithiNumber === 14) {
    items.push({
      id: 'masik-shivaratri',
      nameHi: amantaIdx === 10 ? 'महाशिवरात्रि (Maha Shivaratri)' : 'मासिक शिवरात्रि',
      nameEn: amantaIdx === 10 ? 'Maha Shivaratri' : 'Masik Shivaratri',
      type: amantaIdx === 10 ? 'festival' : 'vrat',
      descriptionHi: 'भगवान शिव एवं माता पार्वती की रात्रि आराधना का महापर्व।',
      descriptionEn: 'Sacred night of Shiva worship and meditation.',
    });
  }

  // Solar Sankranti check (Sun entering a new sidereal Rashi)
  if (sunSignToday !== sunSignYesterday) {
    const rashi = RASHIS[sunSignToday];
    const isMakar = sunSignToday === 9;
    items.push({
      id: `sankranti-${sunSignToday}`,
      nameHi: isMakar ? 'मकर संक्रांति / उत्तरायण पर्व' : `${rashi.nameHi} संक्रांति`,
      nameEn: isMakar ? 'Makar Sankranti' : `${rashi.nameEn} Sankranti`,
      type: 'sankranti',
      descriptionHi: isMakar
        ? 'सूर्य का मकर राशि में प्रवेश — दान, तिल-गुड़ व पवित्र स्नान का महापर्व।'
        : `सूर्य का ${rashi.nameHi} राशि में संक्रमण (संक्रांति पुण्यकाल)।`,
      descriptionEn: `Sidereal Solar ingress into ${rashi.nameEn}.`,
    });
  }

  // Major Annual Festivals anchored strictly by Amanta/Purnimanta month + Paksha + Tithi
  if (!isAdhikMaas) {
    const addFest = (id: string, nameHi: string, nameEn: string, descriptionHi: string, descriptionEn: string) =>
      items.push({ id, nameHi, nameEn, type: 'festival', descriptionHi, descriptionEn });

    if (amantaIdx === 0 && pakshaIsShukla) {
      if (tithiNumber === 1)
        addFest('chaitra-navratri', 'चैत्र नवरात्रि प्रारंभ / गुड़ी पड़वा', 'Chaitra Navratri / Ugadi', 'हिन्दू नववर्ष (विक्रम संवत) व वासंतिक नवरात्रि प्रारंभ।', 'Hindu Lunar New Year & start of Chaitra Navratri.');
      if (tithiNumber === 9)
        addFest('ram-navami', 'श्री राम नवमी', 'Shri Ram Navami', 'मर्यादा पुरुषोत्तम भगवान श्री राम का प्राकट्योत्सव।', 'Celebration of Lord Rama birth.');
      if (tithiNumber === 15)
        addFest('hanuman-jayanti', 'हनुमान जयंती', 'Hanuman Jayanti', 'संकटमोचन श्री हनुमान जी का जन्मोत्सव।', 'Celebration of Lord Hanuman.');
    }
    if (amantaIdx === 1 && pakshaIsShukla) {
      if (tithiNumber === 3)
        addFest('akshaya-tritiya', 'अक्षय तृतीया (आखा तीज)', 'Akshaya Tritiya', 'स्वयंसिद्ध अबूझ मुहूर्त — शुभ कार्य, दान व स्वर्ण क्रय का श्रेष्ठ दिन।', 'Most auspicious Akshaya Tritiya Muhurat.');
      if (tithiNumber === 15)
        addFest('buddha-purnima', 'बुद्ध पूर्णिमा / वैशाख पूर्णिमा', 'Buddha Purnima', 'भगवान गौतम बुद्ध की जयंती एवं वैशाख स्नान पूर्णिमा।', 'Sacred Buddha Purnima.');
    }
    if (amantaIdx === 2) {
      if (tithiIdx === 29)
        addFest('vat-savitri', 'वट सावित्री व्रत / शनि जयंती', 'Vat Savitri / Shani Jayanti', 'अखंड सौभाग्य हेतु वट सावित्री पूजा एवं शनि देव जयंती।', 'Vat Savitri Vrat and Shani Jayanti.');
      if (pakshaIsShukla && tithiNumber === 10)
        addFest('ganga-dussehra', 'गंगा दशहरा', 'Ganga Dussehra', 'माँ गंगा के पृथ्वी पर अवतरण का पावन पर्व।', 'Sacred festival of River Ganga descent.');
    }
    if (amantaIdx === 3 && pakshaIsShukla) {
      if (tithiNumber === 2)
        addFest('rath-yatra', 'जगन्नाथ रथ यात्रा', 'Jagannath Ratha Yatra', 'पुण्य रथ यात्रा महोत्सव प्रारंभ।', 'Sacred Chariot Festival of Lord Jagannath.');
      if (tithiNumber === 15)
        addFest('guru-purnima', 'गुरु पूर्णिमा / व्यास पूर्णिमा', 'Guru Purnima', 'आदिगुरु महर्षि वेदव्यास जयंती व गुरु वंदना पर्व।', 'Festival honoring spiritual teachers and Vedavyasa.');
    }
    if (amantaIdx === 4 && pakshaIsShukla) {
      if (tithiNumber === 5)
        addFest('nag-panchami', 'नाग पंचमी', 'Nag Panchami', 'नाग देवता व शिव उपासना का पारंपरिक पर्व।', 'Traditional Nag Panchami worship.');
      if (tithiNumber === 15)
        addFest('raksha-bandhan', 'रक्षाबंधन (श्रावणी पूर्णिमा)', 'Raksha Bandhan', 'भाई-बहन के पावन स्नेह व रक्षासूत्र का पर्व।', 'Festival of sibling bond and protection.');
    }
    if (amantaIdx === 5) {
      if (!pakshaIsShukla && tithiNumber === 8)
        addFest('janmashtami', 'श्री कृष्ण जन्माष्टमी', 'Krishna Janmashtami', 'योगेश्वर भगवान श्री कृष्ण का पावन जन्मोत्सव।', 'Birth celebration of Lord Shri Krishna.');
      if (pakshaIsShukla && tithiNumber === 3)
        addFest('hartalika-teej', 'हरतालिका तीज', 'Hartalika Teej', 'माता पार्वती व शिव आराधना का सौभाग्य व्रत।', 'Auspicious Teej Vrat.');
      if (pakshaIsShukla && tithiNumber === 4)
        addFest('ganesh-chaturthi', 'श्री गणेश चतुर्थी', 'Ganesh Chaturthi', 'विघ्नहर्ता श्री गणेश स्थापना व गणेशोत्सव प्रारंभ।', 'Birth festival of Lord Ganesha.');
      if (pakshaIsShukla && tithiNumber === 14)
        addFest('anant-chaturdashi', 'अनंत चतुर्दशी', 'Anant Chaturdashi', 'भगवान अनंत विष्णु पूजा एवं गणेश विसर्जन पर्व।', 'Anant Chaturdashi celebration.');
    }
    if (amantaIdx === 6) {
      if (tithiIdx === 29)
        addFest('mahalaya-amavasya', 'सर्वपितृ अमावस्या (महालया)', 'Sarva Pitru Amavasya', 'पितृ पक्ष का समापन एवं सर्वपितृ तर्पण दिवस।', 'Final day of Pitru Paksha.');
      if (pakshaIsShukla && tithiNumber === 1)
        addFest('sharad-navratri', 'शारदीय नवरात्रि घटस्थापना', 'Sharad Navratri Begins', 'माँ दुर्गा आराधना के नौ दिवसीय शारदीय नवरात्रि का प्रारंभ।', 'Start of 9-day Sharad Navratri festival.');
      if (pakshaIsShukla && tithiNumber === 8)
        addFest('maha-ashtami', 'दुर्गा महाष्टमी', 'Durga Maha Ashtami', 'महागौरी पूजन व कन्या पूजा पर्व।', 'Sacred Maha Ashtami during Navratri.');
      if (pakshaIsShukla && tithiNumber === 10)
        addFest('dussehra', 'विजयादशमी (दशहरा)', 'Vijayadashami (Dussehra)', 'असत्य पर सत्य की विजय का महापर्व।', 'Victory of Dharma and Lord Rama.');
      if (pakshaIsShukla && tithiNumber === 15)
        addFest('sharad-purnima', 'शरद पूर्णिमा (कोजागरी)', 'Sharad Purnima', 'सोलह कलाओं से युक्त चंद्रमा की अमृत वर्षा रात्रि।', 'Kojagari Sharad Purnima full moon.');
    }
    if (amantaIdx === 7) {
      if (!pakshaIsShukla && tithiNumber === 4)
        addFest('karwa-chauth', 'करवा चौथ', 'Karwa Chauth', 'अखंड सौभाग्य व चंद्र अर्घ्य का पावन व्रत।', 'Traditional marital well-being fast.');
      if (!pakshaIsShukla && tithiNumber === 13)
        addFest('dhanteras', 'धनतेरस (धन्वंतरि जयंती)', 'Dhanteras', 'दीपोत्सव प्रारंभ, आयुर्वेद व समृद्धि पूजा।', 'Start of Diwali festivities and prosperity.');
      if (!pakshaIsShukla && tithiNumber === 14)
        addFest('narak-chaturdashi', 'नरक चतुर्दशी (छोटी दिवाली)', 'Choti Diwali', 'रूप चतुर्दशी एवं दीपदान पर्व।', 'Narak Chaturdashi / Choti Diwali.');
      if (tithiIdx === 29)
        addFest('diwali', 'दीपावली (लक्ष्मी पूजन)', 'Diwali (Lakshmi Puja)', 'महालक्ष्मी, श्री गणेश व कुबेर पूजन का प्रकाश महापर्व।', 'Festival of Lights & Goddess Lakshmi Puja.');
      if (pakshaIsShukla && tithiNumber === 1)
        addFest('govardhan-puja', 'गोवर्धन पूजा / अन्नकूट', 'Govardhan Puja', 'गिरिराज गोवर्धन व प्रकृति सम्मान पर्व।', 'Govardhan Puja celebration.');
      if (pakshaIsShukla && tithiNumber === 2)
        addFest('bhai-dooj', 'भाई दूज (यम द्वितीया)', 'Bhai Dooj', 'भाई-बहन के स्नेह व दीर्घायु मंगलकामना का पर्व।', 'Bhai Dooj celebration.');
      if (pakshaIsShukla && tithiNumber === 6)
        addFest('chhath-puja', 'सूर्य षष्ठी / छठ महापर्व', 'Chhath Puja', 'भगवान सूर्यदेव व छठी मैया का संध्या अर्घ्य महापर्व।', 'Chhath Puja Sun worship.');
      if (pakshaIsShukla && tithiNumber === 15)
        addFest('dev-diwali', 'कार्तिक पूर्णिमा / देव दीपावली', 'Kartik Purnima / Dev Diwali', 'काशी देव दीपावली एवं त्रिपुरारी पूर्णिमा।', 'Sacred Dev Diwali & Kartik Purnima.');
    }
    if (amantaIdx === 10) {
      if (!pakshaIsShukla && tithiNumber === 4)
        addFest('sakat-chauth', 'सकट चौथ (तिलकुट चतुर्थी)', 'Sakat Chauth', 'संतान व परिवार मंगल हेतु श्री गणेश संकट चौथ व्रत।', 'Sakat Chauth Ganapati Vrat.');
      if (pakshaIsShukla && tithiNumber === 5)
        addFest('vasant-panchami', 'वसंत पंचमी (सरस्वती पूजा)', 'Vasant Panchami', 'विद्या, कला व ज्ञान की अधिष्ठात्री माँ सरस्वती पूजा पर्व।', 'Goddess Saraswati Puja & Spring festival.');
      if (pakshaIsShukla && tithiNumber === 7)
        addFest('ratha-saptami', 'रथ सप्तमी (सूर्य जयंती)', 'Ratha Saptami', 'भगवान सूर्यदेव के रथ संचरण व स्वास्थ्य प्रार्थना का दिन।', 'Ratha Saptami Surya Jayanti.');
    }
    if (amantaIdx === 11 && pakshaIsShukla && tithiNumber === 15) {
      addFest('holika-dahan', 'होलिका दहन / फाल्गुन पूर्णिमा', 'Holika Dahan', 'बुराई के नाश व होलिका पूजन की पूर्णिमा; अगले दिन रंगोत्सव होली।', 'Holika Dahan bonfire night.');
    }
    if (amantaIdx === 0 && !pakshaIsShukla && tithiNumber === 1) {
      addFest('holi-dhulandi', 'रंगोत्सव होली (धुलेंडी)', 'Holi (Rangwali Holi)', 'वसंत एवं रंगों के हर्षोल्लास का पावन पर्व।', 'Festival of Colors.');
    }
  }

  return items;
}

/**
 * Computes accurate Panchang using Sun/Moon astronomical longitudes + exact Sunrise/Sunset
 * and Moonrise/Moonset for the given date & city coordinates.
 */
export function calculatePanchang(params: {
  dateIso: string; // YYYY-MM-DD
  city: CityOption;
  sunSiderealLon?: number;
  moonSiderealLon?: number;
  yesterdaySunSiderealLon?: number;
  sunriseUtc?: Date;
  sunsetUtc?: Date;
  nextSunriseUtc?: Date;
  ayanamsaName?: string;
  ayanamsaFormatted?: string;
}): PanchangReport {
  const { dateIso, city } = params;
  const tz = city.timezone || 'Asia/Kolkata';

  const earlyLocalUtc = localDateTimeToUTC(dateIso, '00:05:00', tz);
  const sunriseSearchUtc = localDateTimeToUTC(dateIso, '04:00:00', tz);
  const noonLocalUtc = localDateTimeToUTC(dateIso, '12:00:00', tz);
  const observer = new Astronomy.Observer(city.latitude, city.longitude, 0);

  const sunriseDate =
    params.sunriseUtc ??
    Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, sunriseSearchUtc, 1)?.date ??
    localDateTimeToUTC(dateIso, '06:00:00', tz);

  const sunsetDate =
    params.sunsetUtc ??
    Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, sunriseDate, 1)?.date ??
    localDateTimeToUTC(dateIso, '18:00:00', tz);

  const nextDayIso = addDaysIso(dateIso, 1);
  const nextSunriseSearchUtc = localDateTimeToUTC(nextDayIso, '04:00:00', tz);
  const nextSunriseDate =
    params.nextSunriseUtc ??
    Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, nextSunriseSearchUtc, 1)?.date ??
    new Date(sunriseDate.getTime() + 86400000);

  // Moonrise & Moonset on this local calendar day
  const moonriseAstro = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, earlyLocalUtc, 1.05);
  const moonriseLocal =
    moonriseAstro && fmtLocalDateIso(moonriseAstro.date, tz) === dateIso
      ? fmtLocalTime(moonriseAstro.date, tz)
      : 'चंद्रोदय नहीं';

  const moonsetAstro = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, -1, earlyLocalUtc, 1.05);
  const moonsetLocal =
    moonsetAstro && fmtLocalDateIso(moonsetAstro.date, tz) === dateIso
      ? fmtLocalTime(moonsetAstro.date, tz)
      : 'चंद्रास्त नहीं';

  const astroRef = Astronomy.MakeTime(sunriseDate);
  const ayan = getLahiriAyanamsaDeg(astroRef);

  const sunLon =
    params.sunSiderealLon !== undefined
      ? normalizeDeg(params.sunSiderealLon)
      : normalizeDeg(Astronomy.SunPosition(astroRef).elon - ayan);

  const moonLon =
    params.moonSiderealLon !== undefined
      ? normalizeDeg(params.moonSiderealLon)
      : normalizeDeg(Astronomy.EclipticGeoMoon(astroRef).lon - ayan);

  // Yesterday's sunrise Sun longitude for Sankranti detection
  const yestRef = Astronomy.MakeTime(new Date(sunriseDate.getTime() - 86400000));
  const yestSunLon =
    params.yesterdaySunSiderealLon !== undefined
      ? normalizeDeg(params.yesterdaySunSiderealLon)
      : normalizeDeg(Astronomy.SunPosition(yestRef).elon - getLahiriAyanamsaDeg(yestRef));
  const sunSignToday = Math.floor(sunLon / 30);
  const sunSignYesterday = Math.floor(yestSunLon / 30);

  // Tithi = (Moon - Sun) / 12 deg
  const diff = normalizeDeg(moonLon - sunLon);
  const tithiIdx = Math.min(29, Math.floor(diff / 12)); // 0..29
  const tithiNumber = (tithiIdx % 15) + 1;
  const pakshaIsShukla = tithiIdx < 15;
  const tithiPercentElapsed = Math.round(((diff % 12) / 12) * 100);
  const pakshaHi = pakshaIsShukla ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष';
  const pakshaEn = pakshaIsShukla ? 'Shukla Paksha' : 'Krishna Paksha';

  // Exact Tithi & Nakshatra End Times
  const tithiEndTimeLocal = findAngleCrossingLocal(
    sunriseDate.getTime(),
    normalizeDeg((tithiIdx + 1) * 12),
    (ms) => {
      const t = Astronomy.MakeTime(new Date(ms));
      return normalizeDeg(Astronomy.EclipticGeoMoon(t).lon - Astronomy.SunPosition(t).elon);
    },
    12.1907 / 24,
    tz,
    dateIso
  );

  const nakSpan = 360 / 27;
  const nakIdx = Math.min(26, Math.floor(moonLon / nakSpan));
  const nakPada = Math.min(4, Math.floor((moonLon % nakSpan) / (nakSpan / 4)) + 1);
  const nakMeta = NAKSHATRAS[nakIdx];

  const nakshatraEndTimeLocal = findAngleCrossingLocal(
    sunriseDate.getTime(),
    normalizeDeg((nakIdx + 1) * nakSpan),
    (ms) => {
      const t = Astronomy.MakeTime(new Date(ms));
      return normalizeDeg(Astronomy.EclipticGeoMoon(t).lon - getLahiriAyanamsaDeg(t));
    },
    13.1763 / 24,
    tz,
    dateIso
  );

  // Nitya Yoga = (Sun + Moon) / (360/27)
  const sumLon = normalizeDeg(sunLon + moonLon);
  const yogaIdx = Math.min(26, Math.floor(sumLon / nakSpan));

  // Karana = half tithi (6 deg)
  const halfTithiIdx = Math.min(59, Math.floor(diff / 6));
  const karana = getKarana(halfTithiIdx);

  // Lunar Month (Purnimanta & Amanta) & Vikram Samvat
  const prevNewMoon = Astronomy.SearchMoonPhase(0, sunriseDate, -35);
  const nextNewMoon = Astronomy.SearchMoonPhase(0, new Date(sunriseDate.getTime() + 60000), 35);
  const prevNmSunSign = prevNewMoon
    ? Math.floor(
        normalizeDeg(Astronomy.SunPosition(prevNewMoon).elon - getLahiriAyanamsaDeg(prevNewMoon)) / 30
      )
    : sunSignToday;
  const nextNmSunSign = nextNewMoon
    ? Math.floor(
        normalizeDeg(Astronomy.SunPosition(nextNewMoon).elon - getLahiriAyanamsaDeg(nextNewMoon)) / 30
      )
    : (prevNmSunSign + 1) % 12;

  const isAdhikMaas = prevNmSunSign === nextNmSunSign;
  const amantaIdx = (prevNmSunSign + 1) % 12;
  const purnimantaIdx = pakshaIsShukla ? amantaIdx : (amantaIdx + 1) % 12;

  const [gregYear, gregMonth] = dateIso.split('-').map(Number);
  const isBeforeChaitraShukla =
    gregMonth <= 4 && (purnimantaIdx >= 9 || (purnimantaIdx === 0 && !pakshaIsShukla));
  const vikramSamvat = isBeforeChaitraShukla ? gregYear + 56 : gregYear + 57;
  const shakaSamvat = vikramSamvat - 135;

  // Weekday in local timezone
  const localWeekdayFmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(noonLocalUtc);
  const weekdayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const dayIdx = weekdayMap[localWeekdayFmt] ?? sunriseDate.getUTCDay();
  const vara = VARA_NAMES[dayIdx];

  // Dinamana 8 equal segments from Sunrise to Sunset
  const srMs = sunriseDate.getTime();
  const ssMs = sunsetDate.getTime();
  const nextSrMs = nextSunriseDate.getTime();
  const segMs = Math.max(1000 * 60 * 30, (ssMs - srMs) / 8);

  const slotWindow = (slot1Based: number) =>
    fmtWindow(srMs + (slot1Based - 1) * segMs, srMs + slot1Based * segMs, tz);

  const midDayMs = (srMs + ssMs) / 2;
  const muhuratHalfMs = (ssMs - srMs) / 30;

  const dayChoghadiya = buildChoghadiyaList(
    srMs,
    ssMs,
    DAY_CHOGHADIYA_CYCLE,
    DAY_START_IDX[dayIdx],
    tz
  );
  const nightChoghadiya = buildChoghadiyaList(
    ssMs,
    nextSrMs,
    NIGHT_CHOGHADIYA_CYCLE,
    NIGHT_START_IDX[dayIdx],
    tz
  );

  const festivals = buildFestivalsAndVrats({
    purnimantaIdx,
    amantaIdx,
    tithiIdx,
    pakshaIsShukla,
    tithiNumber,
    sunSignToday,
    sunSignYesterday,
    dayOfWeek: dayIdx,
    isAdhikMaas,
  });

  const ayanLabel = params.ayanamsaName || 'लाहिड़ी (चित्रपक्ष / Lahiri)';
  const ayanFmt = params.ayanamsaFormatted || formatDegMinSec(ayan);

  return {
    dateIso,
    locationNameHi: city.nameHi,
    timezone: tz,
    varaHi: vara.hi,
    varaEn: vara.en,
    pakshaHi,
    pakshaEn,
    tithiNumber,
    tithiNameHi: TITHIS_HI[tithiIdx],
    tithiNameEn: TITHIS_EN[tithiIdx],
    tithiPercentElapsed,
    tithiEndTimeLocal,
    nakshatraNameHi: nakMeta.nameHi,
    nakshatraLordHi: nakMeta.lordHi,
    nakshatraPada: nakPada,
    nakshatraEndTimeLocal,
    yogaNameHi: NITYA_YOGAS_HI[yogaIdx],
    yogaNameEn: NITYA_YOGAS_EN[yogaIdx],
    karanaNameHi: karana.hi,
    karanaNameEn: karana.en,
    sunriseLocal: fmtLocalTime(sunriseDate, tz),
    sunsetLocal: fmtLocalTime(sunsetDate, tz),
    moonriseLocal,
    moonsetLocal,
    rahuKaal: slotWindow(vara.rahuSlot),
    gulikaKaal: slotWindow(vara.gulikaSlot),
    yamagandaKaal: slotWindow(vara.yamaSlot),
    abhijitMuhurat: fmtWindow(midDayMs - muhuratHalfMs, midDayMs + muhuratHalfMs, tz),
    sunRashiHi: RASHIS[sunSignToday].nameHi,
    moonRashiHi: RASHIS[Math.floor(moonLon / 30)].nameHi,
    hinduMonthHi: `${isAdhikMaas ? 'अधिक ' : ''}${HINDU_MONTHS[purnimantaIdx].hi}`,
    hinduMonthEn: `${isAdhikMaas ? 'Adhik ' : ''}${HINDU_MONTHS[purnimantaIdx].en}`,
    amantaMonthHi: HINDU_MONTHS[amantaIdx].hi,
    amantaMonthEn: HINDU_MONTHS[amantaIdx].en,
    isAdhikMaas,
    vikramSamvat,
    shakaSamvat,
    ayanamsaName: ayanLabel,
    ayanamsaFormatted: ayanFmt,
    conventionNoteHi: `दृक् गणित · उदया तिथि (सूर्योदय आधारित) · पूर्णिमांत मास · ${ayanLabel} (${ayanFmt})`,
    conventionNoteEn: `Drik Ganita · Sunrise Udaya Tithi · Purnimanta Month · ${ayanLabel} (${ayanFmt})`,
    isPurnima: tithiIdx === 14,
    isAmavasya: tithiIdx === 29,
    isEkadashi: tithiNumber === 11 && !isAdhikMaas,
    festivals,
    dayChoghadiya,
    nightChoghadiya,
  };
}

export function calculateMonthlyPanchang(params: {
  year: number;
  month: number; // 1..12
  city: CityOption;
}): PanchangMonthSummary {
  const { year, month, city } = params;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const days: PanchangReport[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dateIso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    days.push(calculatePanchang({ dateIso, city }));
  }

  const sample = days[0];
  return {
    year,
    month,
    locationNameHi: city.nameHi,
    timezone: city.timezone || 'Asia/Kolkata',
    ayanamsaName: sample?.ayanamsaName || 'लाहिड़ी (चित्रपक्ष / Lahiri)',
    conventionNoteHi:
      sample?.conventionNoteHi ||
      'दृक् गणित · उदया तिथि (सूर्योदय आधारित) · पूर्णिमांत मास · लाहिड़ी अयनांश',
    conventionNoteEn:
      sample?.conventionNoteEn ||
      'Drik Ganita · Sunrise Udaya Tithi · Purnimanta Month · Lahiri Ayanamsa',
    days,
  };
}
