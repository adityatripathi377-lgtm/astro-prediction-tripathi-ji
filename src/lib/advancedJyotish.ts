import type {
  AscendantInfo,
  AshtakvargaData,
  BookChapter,
  DignityState,
  DivisionId,
  DivisionalChartInfo,
  GrahaId,
  HouseAnalysis,
  JaiminiKarakaRow,
  KundliResult,
  MahadashaPeriod,
  MultiDashaData,
  PlanetPosition,
  PranaPeriod,
  PratyantardashaPeriod,
  RahuKetuAspectTradition,
  ShadbalaPlanetRow,
  BhavaBalaRow,
  SookshmaPeriod,
  SpecialChartsData,
  TraditionalDashaEntry,
  VargaPlanetPlacement,
  YogaDoshaItem,
} from '../types/kundli.ts';

const RASHI_META = [
  { index: 0, nameHi: 'मेष', nameEn: 'Aries', lordId: 'Mangal' as GrahaId, lordHi: 'मंगल', movable: 'char' },
  { index: 1, nameHi: 'वृषभ', nameEn: 'Taurus', lordId: 'Shukra' as GrahaId, lordHi: 'शुक्र', movable: 'sthir' },
  { index: 2, nameHi: 'मिथुन', nameEn: 'Gemini', lordId: 'Budha' as GrahaId, lordHi: 'बुध', movable: 'dwiswabhav' },
  { index: 3, nameHi: 'कर्क', nameEn: 'Cancer', lordId: 'Chandra' as GrahaId, lordHi: 'चंद्र', movable: 'char' },
  { index: 4, nameHi: 'सिंह', nameEn: 'Leo', lordId: 'Surya' as GrahaId, lordHi: 'सूर्य', movable: 'sthir' },
  { index: 5, nameHi: 'कन्या', nameEn: 'Virgo', lordId: 'Budha' as GrahaId, lordHi: 'बुध', movable: 'dwiswabhav' },
  { index: 6, nameHi: 'तुला', nameEn: 'Libra', lordId: 'Shukra' as GrahaId, lordHi: 'शुक्र', movable: 'char' },
  { index: 7, nameHi: 'वृश्चिक', nameEn: 'Scorpio', lordId: 'Mangal' as GrahaId, lordHi: 'मंगल', movable: 'sthir' },
  { index: 8, nameHi: 'धनु', nameEn: 'Sagittarius', lordId: 'Guru' as GrahaId, lordHi: 'गुरु', movable: 'dwiswabhav' },
  { index: 9, nameHi: 'मकर', nameEn: 'Capricorn', lordId: 'Shani' as GrahaId, lordHi: 'शनि', movable: 'char' },
  { index: 10, nameHi: 'कुंभ', nameEn: 'Aquarius', lordId: 'Shani' as GrahaId, lordHi: 'शनि', movable: 'sthir' },
  { index: 11, nameHi: 'मीन', nameEn: 'Pisces', lordId: 'Guru' as GrahaId, lordHi: 'गुरु', movable: 'dwiswabhav' },
];

const GRAHA_NAMES: Record<GrahaId, { hi: string; en: string; short: string }> = {
  Surya: { hi: 'सूर्य', en: 'Sun', short: 'सू' },
  Chandra: { hi: 'चंद्र', en: 'Moon', short: 'चं' },
  Mangal: { hi: 'मंगल', en: 'Mars', short: 'मं' },
  Budha: { hi: 'बुध', en: 'Mercury', short: 'बु' },
  Guru: { hi: 'गुरु', en: 'Jupiter', short: 'गु' },
  Shukra: { hi: 'शुक्र', en: 'Venus', short: 'शु' },
  Shani: { hi: 'शनि', en: 'Saturn', short: 'श' },
  Rahu: { hi: 'राहु', en: 'Rahu', short: 'रा' },
  Ketu: { hi: 'केतु', en: 'Ketu', short: 'के' },
};

const EXALT: Partial<Record<GrahaId, number>> = {
  Surya: 0, Chandra: 1, Mangal: 9, Budha: 5, Guru: 3, Shukra: 11, Shani: 6, Rahu: 1, Ketu: 7,
};
const DEBIL: Partial<Record<GrahaId, number>> = {
  Surya: 6, Chandra: 7, Mangal: 3, Budha: 11, Guru: 9, Shukra: 5, Shani: 0, Rahu: 7, Ketu: 1,
};
const OWN: Record<GrahaId, number[]> = {
  Surya: [4], Chandra: [3], Mangal: [0, 7], Budha: [2, 5],
  Guru: [8, 11], Shukra: [1, 6], Shani: [9, 10], Rahu: [10], Ketu: [7],
};
const FRIEND: Record<GrahaId, GrahaId[]> = {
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
const ENEMY: Record<GrahaId, GrahaId[]> = {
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

const VARGA_DIGNITY_EN: Record<DignityState, string> = {
  'उच्च': 'Exalted',
  'मूलत्रिकोण': 'Mool Trikona',
  'स्वराशि': 'Own Sign',
  'मित्र राशि': 'Friendly Sign',
  'सम राशि': 'Neutral Sign',
  'शत्रु राशि': 'Enemy Sign',
  'नीच': 'Debilitated',
};

function getVargaDignity(id: GrahaId, signIdx: number): DignityState {
  if (EXALT[id] === signIdx) return 'उच्च';
  if (DEBIL[id] === signIdx) return 'नीच';
  if (OWN[id].includes(signIdx)) return 'स्वराशि';
  const lord = RASHI_META[signIdx].lordId;
  if (FRIEND[id].includes(lord)) return 'मित्र राशि';
  if (ENEMY[id].includes(lord)) return 'शत्रु राशि';
  return 'सम राशि';
}

function normDeg(d: number): number {
  const x = d % 360;
  return x < 0 ? x + 360 : x;
}

function addDaysIso(start: Date, days: number): string {
  return new Date(start.getTime() + days * 86400000).toISOString().slice(0, 10);
}

/**
 * Exact Parashari (BPHS) Divisional Chart Rashi calculation for D1..D81.
 */
export function getDivisionalSignIndex(siderealLon: number, divId: DivisionId): number {
  const lon = normDeg(siderealLon);
  const sign = Math.floor(lon / 30); // 0..11
  const deg = lon % 30;
  const isOdd = sign % 2 === 0; // Aries (0) is odd sign 1

  switch (divId) {
    case 'D1':
      return sign;
    case 'D2': {
      // Parashari Hora: Odd 0-15 Sun(Leo=4), 15-30 Moon(Cancer=3); Even 0-15 Moon(3), 15-30 Sun(4)
      const firstHalf = deg < 15;
      if (isOdd) return firstHalf ? 4 : 3;
      return firstHalf ? 3 : 4;
    }
    case 'D3': {
      // Drekkana: 1st/5th/9th from sign
      const part = Math.min(2, Math.floor(deg / 10));
      return (sign + part * 4) % 12;
    }
    case 'D4': {
      // Chaturthamsha: 1st/4th/7th/10th from sign
      const part = Math.min(3, Math.floor(deg / 7.5));
      return (sign + part * 3) % 12;
    }
    case 'D5': {
      // Panchamsha (Additional/Tajika): Odd -> Aries/Aquarius/Sagittarius/Gemini/Libra; Even -> Taurus/Virgo/Pisces/Capricorn/Scorpio
      const part = Math.min(4, Math.floor(deg / 6));
      const oddSeq = [0, 10, 8, 2, 6];
      const evenSeq = [1, 5, 11, 9, 7];
      return isOdd ? oddSeq[part] : evenSeq[part];
    }
    case 'D6': {
      // Shashthamsha (Additional): Odd starts Aries (0), Even starts Libra (6)
      const part = Math.min(5, Math.floor(deg / 5));
      return ((isOdd ? 0 : 6) + part) % 12;
    }
    case 'D7': {
      // Saptamsha: Odd starts same sign; Even starts 7th sign
      const part = Math.min(6, Math.floor(deg / (30 / 7)));
      return (sign + (isOdd ? 0 : 6) + part) % 12;
    }
    case 'D8': {
      // Ashtamsha (Additional): Movable Aries(0), Fixed Sag(8), Dual Leo(4)
      const part = Math.min(7, Math.floor(deg / (30 / 8)));
      const mod = sign % 3;
      const start = mod === 0 ? 0 : mod === 1 ? 8 : 4;
      return (start + part) % 12;
    }
    case 'D9': {
      // Navamsha: Fire Aries(0), Earth Cap(9), Air Lib(6), Water Can(3)
      const part = Math.min(8, Math.floor(deg / (30 / 9)));
      const mod = sign % 4;
      const start = mod === 0 ? 0 : mod === 1 ? 9 : mod === 2 ? 6 : 3;
      return (start + part) % 12;
    }
    case 'D10': {
      // Dashamsha: Odd starts same sign, Even starts 9th sign
      const part = Math.min(9, Math.floor(deg / 3));
      return (sign + (isOdd ? 0 : 8) + part) % 12;
    }
    case 'D11': {
      // Ekadashamsha / Rudramsha (Additional): anti-zodiacal from Aries or proportional mod 12
      const part = Math.min(10, Math.floor(deg / (30 / 11)));
      return (((12 - sign + part) % 12) + 12) % 12;
    }
    case 'D12': {
      // Dwadashamsha: starts from same sign
      const part = Math.min(11, Math.floor(deg / 2.5));
      return (sign + part) % 12;
    }
    case 'D16': {
      // Shodashamsha: Movable Aries(0), Fixed Leo(4), Dual Sag(8)
      const part = Math.min(15, Math.floor(deg / (30 / 16)));
      const mod = sign % 3;
      const start = mod === 0 ? 0 : mod === 1 ? 4 : 8;
      return (start + part) % 12;
    }
    case 'D20': {
      // Vimshamsha: Movable Aries(0), Fixed Sag(8), Dual Leo(4)
      const part = Math.min(19, Math.floor(deg / 1.5));
      const mod = sign % 3;
      const start = mod === 0 ? 0 : mod === 1 ? 8 : 4;
      return (start + part) % 12;
    }
    case 'D24': {
      // Chaturvimshamsha (Siddhamsha): Odd Leo(4), Even Cancer(3)
      const part = Math.min(23, Math.floor(deg / 1.25));
      return ((isOdd ? 4 : 3) + part) % 12;
    }
    case 'D27': {
      // Bhamsa / Nakshatramsha: Fire Aries(0), Earth Cancer(3), Air Libra(6), Water Cap(9)
      const part = Math.min(26, Math.floor(deg / (30 / 27)));
      const mod = sign % 4;
      const start = mod * 3;
      return (start + part) % 12;
    }
    case 'D30': {
      // Trimshamsha (Parashari unequal segments)
      if (isOdd) {
        if (deg < 5) return 0; // Mars -> Aries
        if (deg < 10) return 10; // Saturn -> Aquarius
        if (deg < 18) return 8; // Jupiter -> Sagittarius
        if (deg < 25) return 2; // Mercury -> Gemini
        return 6; // Venus -> Libra
      } else {
        if (deg < 5) return 1; // Venus -> Taurus
        if (deg < 12) return 5; // Mercury -> Virgo
        if (deg < 20) return 11; // Jupiter -> Pisces
        if (deg < 25) return 9; // Saturn -> Capricorn
        return 7; // Mars -> Scorpio
      }
    }
    case 'D40': {
      // Khavedamsha: Odd Aries(0), Even Libra(6)
      const part = Math.min(39, Math.floor(deg / 0.75));
      return ((isOdd ? 0 : 6) + part) % 12;
    }
    case 'D45': {
      // Akshavedamsha: Movable Aries(0), Fixed Leo(4), Dual Sag(8)
      const part = Math.min(44, Math.floor(deg / (30 / 45)));
      const mod = sign % 3;
      const start = mod === 0 ? 0 : mod === 1 ? 4 : 8;
      return (start + part) % 12;
    }
    case 'D60': {
      // Shashtiamsha: (sign + floor(deg * 2)) % 12
      const part = Math.min(59, Math.floor(deg / 0.5));
      return (sign + part) % 12;
    }
    case 'D81': {
      // Navanavamsha (Additional D9 of D9): 81 parts of 0°22'13.33" each
      const part = Math.min(80, Math.floor(deg / (30 / 81)));
      const outerPart = Math.floor(part / 9); // 0..8 -> determines outer D9 sign
      const innerPart = part % 9; // 0..8 -> determines inner D9 within outer D9 sign
      const outerMod = sign % 4;
      const outerStart = outerMod === 0 ? 0 : outerMod === 1 ? 9 : outerMod === 2 ? 6 : 3;
      const outerD9Sign = (outerStart + outerPart) % 12;
      const innerMod = outerD9Sign % 4;
      const innerStart = innerMod === 0 ? 0 : innerMod === 1 ? 9 : innerMod === 2 ? 6 : 3;
      return (innerStart + innerPart) % 12;
    }
  }
}

interface VargaSpec {
  id: DivisionId;
  nameHi: string;
  nameEn: string;
  sanskritName: string;
  group: 'shodashvarga' | 'additional';
  domainHi: string;
  domainEn: string;
  ruleHi: string;
  ruleEn: string;
  focusSignificator: GrahaId;
  keyHouse: number;
}

export const VARGA_SPECS: VargaSpec[] = [
  {
    id: 'D1', nameHi: 'लग्न / राशि कुंडली', nameEn: 'Rashi / Lagna Chart', sanskritName: 'रशि चक्र',
    group: 'shodashvarga', domainHi: 'संपूर्ण जीवन, शरीर, प्रकृति व आधारभूत भाग्य', domainEn: 'Overall life, physique, temperament and core destiny',
    ruleHi: 'प्रत्येक राशि 30° की होती है। यह वास्तविक जन्म कालीन ग्रह स्थिति है।', ruleEn: '30° per sign representing exact natal planetary longitudes.',
    focusSignificator: 'Surya', keyHouse: 1,
  },
  {
    id: 'D2', nameHi: 'होरा कुंडली', nameEn: 'Hora Chart', sanskritName: 'होरा चक्र',
    group: 'shodashvarga', domainHi: 'धन, संपत्ति, संचय और आर्थिक समृद्धि', domainEn: 'Wealth, liquid assets, savings and financial prosperity',
    ruleHi: 'प्रत्येक राशि के दो 15° भाग: विषम राशि में सिंह/कर्क, सम में कर्क/सिंह।', ruleEn: 'Two 15° halves per sign: Leo/Cancer in odd signs, Cancer/Leo in even signs.',
    focusSignificator: 'Guru', keyHouse: 2,
  },
  {
    id: 'D3', nameHi: 'द्रेष्काण कुंडली', nameEn: 'Drekkana Chart', sanskritName: 'द्रेष्काण चक्र',
    group: 'shodashvarga', domainHi: 'भाई-बहन, पराक्रम, साहस और सहयोग', domainEn: 'Siblings, courage, initiative and collaborations',
    ruleHi: 'प्रत्येक राशि के तीन 10° भाग: 1, 5, 9वीं राशि क्रम में विभाजन।', ruleEn: 'Three 10° decanates counted in trines (1st, 5th, 9th from sign).',
    focusSignificator: 'Mangal', keyHouse: 3,
  },
  {
    id: 'D4', nameHi: 'चतुर्थांश कुंडली', nameEn: 'Chaturthamsha Chart', sanskritName: 'तुर्यांश चक्र',
    group: 'shodashvarga', domainHi: 'भूमि, भवन, वाहन, अचल संपत्ति और गृह सुख', domainEn: 'Real estate, home, vehicles, fixed assets and domestic peace',
    ruleHi: 'प्रत्येक राशि के चार 7°30′ भाग: 1, 4, 7, 10वें केंद्र क्रम में।', ruleEn: 'Four 7°30′ quarters distributed across Kendra signs (1, 4, 7, 10).',
    focusSignificator: 'Chandra', keyHouse: 4,
  },
  {
    id: 'D7', nameHi: 'सप्तांश कुंडली', nameEn: 'Saptamsha Chart', sanskritName: 'सप्तांश चक्र',
    group: 'shodashvarga', domainHi: 'संतान सुख, सृजनात्मकता और वंश वृद्धि', domainEn: 'Children, progeny, creativity and lineage',
    ruleHi: 'प्रत्येक राशि के सात 4°17′8″ भाग: विषम उसी राशि से, सम 7वीं राशि से।', ruleEn: 'Seven ~4°17′ parts: starting from same sign (odd) or 7th sign (even).',
    focusSignificator: 'Guru', keyHouse: 5,
  },
  {
    id: 'D9', nameHi: 'नवांश कुंडली', nameEn: 'Navamsha Chart', sanskritName: 'नवांश चक्र',
    group: 'shodashvarga', domainHi: 'विवाह, जीवनसाथी, धर्म और ग्रहों का वास्तविक बल', domainEn: 'Marriage, spouse, dharma and true planetary strength',
    ruleHi: 'प्रत्येक राशि के नौ 3°20′ भाग: अग्नि/पृथ्वी/वायु/जल तत्व अनुसार गणना।', ruleEn: 'Nine 3°20′ divisions mapped by elemental triplicity (Aries/Capricorn/Libra/Cancer).',
    focusSignificator: 'Shukra', keyHouse: 7,
  },
  {
    id: 'D10', nameHi: 'दशमांश कुंडली', nameEn: 'Dashamsha Chart', sanskritName: 'दशमांश चक्र',
    group: 'shodashvarga', domainHi: 'करियर, पद, कर्म, प्रतिष्ठा और व्यापार', domainEn: 'Career, profession, authority, fame and achievements',
    ruleHi: 'प्रत्येक राशि के दस 3° भाग: विषम उसी राशि से, सम 9वीं राशि से।', ruleEn: 'Ten 3° divisions: starting same sign (odd) or 9th sign (even).',
    focusSignificator: 'Shani', keyHouse: 10,
  },
  {
    id: 'D12', nameHi: 'द्वादशांश कुंडली', nameEn: 'Dwadashamsha Chart', sanskritName: 'द्वादशांश चक्र',
    group: 'shodashvarga', domainHi: 'माता-पिता, कुल परंपरा और पूर्वजों का आशीर्वाद', domainEn: 'Parents, ancestry, heritage and elders',
    ruleHi: 'प्रत्येक राशि के बारह 2°30′ भाग: उसी राशि से निरंतर क्रम में।', ruleEn: 'Twelve 2°30′ divisions progressing sequentially from the occupied sign.',
    focusSignificator: 'Surya', keyHouse: 9,
  },
  {
    id: 'D16', nameHi: 'षोडशांश कुंडली', nameEn: 'Shodashamsha Chart', sanskritName: 'कलांश चक्र',
    group: 'shodashvarga', domainHi: 'वाहन सुख, विलासिता, मानसिक आनंद और भौतिक साधन', domainEn: 'Vehicles, luxuries, comforts and inner contentment',
    ruleHi: 'सोलह 1°52′30″ भाग: चर मेष से, स्थिर सिंह से, द्विस्वभाव धनु से।', ruleEn: 'Sixteen 1°52′30″ parts starting Aries (movable), Leo (fixed), Sagittarius (dual).',
    focusSignificator: 'Shukra', keyHouse: 4,
  },
  {
    id: 'D20', nameHi: 'विंशांश कुंडली', nameEn: 'Vimshamsha Chart', sanskritName: 'विंशांश चक्र',
    group: 'shodashvarga', domainHi: 'आध्यात्मिक उन्नति, इष्ट साधना, भक्ति और उपासना', domainEn: 'Spirituality, devotion, mantra sadhana and inner awakening',
    ruleHi: 'बीस 1°30′ भाग: चर मेष से, स्थिर धनु से, द्विस्वभाव सिंह से।', ruleEn: 'Twenty 1°30′ parts starting Aries (movable), Sagittarius (fixed), Leo (dual).',
    focusSignificator: 'Guru', keyHouse: 9,
  },
  {
    id: 'D24', nameHi: 'चतुर्विंशांश कुंडली', nameEn: 'Chaturvimshamsha Chart', sanskritName: 'सिद्धांश चक्र',
    group: 'shodashvarga', domainHi: 'उच्च शिक्षा, विद्या, शोध, डिग्री और बौद्धिक सिद्धि', domainEn: 'Higher education, academic degrees, wisdom and mastery',
    ruleHi: 'चौबीस 1°15′ भाग: विषम सिंह से तथा सम कर्क राशि से प्रारंभ।', ruleEn: 'Twenty-four 1°15′ parts starting from Leo (odd) and Cancer (even).',
    focusSignificator: 'Budha', keyHouse: 5,
  },
  {
    id: 'D27', nameHi: 'सप्तविंशांश कुंडली', nameEn: 'Saptavimshamsha Chart', sanskritName: 'भाम्श / नक्षत्रांश',
    group: 'shodashvarga', domainHi: 'शारीरिक शक्ति, सहनशीलता और जीवन ऊर्जा', domainEn: 'Physical vitality, stamina and intrinsic strengths/weaknesses',
    ruleHi: 'सत्ताईस 1°06′40″ भाग: अग्नि/पृथ्वी/वायु/जल तत्व अनुसार मेष/कर्क/तुला/मकर से।', ruleEn: 'Twenty-seven 1°06′40″ divisions by elemental modality (0, 3, 6, 9).',
    focusSignificator: 'Mangal', keyHouse: 1,
  },
  {
    id: 'D30', nameHi: 'त्रिशांश कुंडली', nameEn: 'Trimshamsha Chart', sanskritName: 'त्रिशांश चक्र',
    group: 'shodashvarga', domainHi: 'चुनौतियाँ, कर्मिक अवरोध, स्वास्थ्य सावधानी और चरित्र बल', domainEn: 'Karmic challenges, resilience, health vulnerabilities and character',
    ruleHi: 'पराशरी असमान विभाजन (5°, 5°, 8°, 7°, 5° मंगल/शनि/गुरु/बुध/शुक्र राशियों में)।', ruleEn: 'Parashari unequal 5 planetary segments (5°, 5°, 8°, 7°, 5°; reversed in even signs).',
    focusSignificator: 'Shani', keyHouse: 8,
  },
  {
    id: 'D40', nameHi: 'खवेदांश कुंडली', nameEn: 'Khavedamsha Chart', sanskritName: 'स्वावेदांश चक्र',
    group: 'shodashvarga', domainHi: 'शुभ-अशुभ सूक्ष्म संस्कार और मातृ पक्षीय प्रभाव', domainEn: 'Subtle auspicious/inauspicious karmic imprints & maternal lineage',
    ruleHi: 'चालीस 0°45′ भाग: विषम मेष से तथा सम तुला राशि से प्रारंभ।', ruleEn: 'Forty 0°45′ divisions starting Aries (odd signs) and Libra (even signs).',
    focusSignificator: 'Chandra', keyHouse: 4,
  },
  {
    id: 'D45', nameHi: 'अक्षवेदांश कुंडली', nameEn: 'Akshavedamsha Chart', sanskritName: 'अक्षवेदांश चक्र',
    group: 'shodashvarga', domainHi: 'चरित्र, नैतिक आचरण और पितृ पक्षीय सूक्ष्म प्रभाव', domainEn: 'Moral character, conduct and paternal ancestral imprints',
    ruleHi: 'पैंतालीस 0°40′ भाग: चर मेष से, स्थिर सिंह से, द्विस्वभाव धनु से।', ruleEn: 'Forty-five 0°40′ parts starting Aries (movable), Leo (fixed), Sagittarius (dual).',
    focusSignificator: 'Surya', keyHouse: 9,
  },
  {
    id: 'D60', nameHi: 'षष्ट्यांश कुंडली', nameEn: 'Shashtiamsha Chart', sanskritName: 'षष्ट्यांश चक्र',
    group: 'shodashvarga', domainHi: 'पूर्वजन्म कर्म, सूक्ष्म प्रारब्ध और जुड़वाँ जन्म विश्लेषण', domainEn: 'Past-life karma, subtle destiny and final planetary verification',
    ruleHi: 'साठ 0°30′ भाग: (राशि + अंश×2) mod 12 पराशरी सूत्र द्वारा गणना।', ruleEn: 'Sixty 0°30′ divisions computed by Parashari (Sign + floor(Deg/0.5)) mod 12.',
    focusSignificator: 'Guru', keyHouse: 12,
  },
  // Additional documented non-Shodashvarga Vargas
  {
    id: 'D5', nameHi: 'पंचमांश कुंडली (अतिरिक्त)', nameEn: 'Panchamsha Chart (Additional)', sanskritName: 'पंचमांश',
    group: 'additional', domainHi: 'प्रसिद्धि, अनुयायी, आध्यात्मिक शक्ति और प्रतिष्ठा', domainEn: 'Fame, authority, spiritual merit and creative following',
    ruleHi: 'प्रायोगिक/ताजिक नियम: प्रत्येक 6° पर विषम (मेष,कुंभ,धनु,मिथुन,तुला) व सम राशियाँ।', ruleEn: 'Additional 6° Panchamsha division using Tajika odd/even sign sequences.',
    focusSignificator: 'Guru', keyHouse: 5,
  },
  {
    id: 'D6', nameHi: 'षष्ठांश कुंडली (अतिरिक्त)', nameEn: 'Shashthamsha Chart (Additional)', sanskritName: 'षष्ठांश',
    group: 'additional', domainHi: 'रोग प्रतिरोधक क्षमता, विवाद और स्वास्थ्य संघर्ष', domainEn: 'Immunity, litigation, health endurance and daily hurdles',
    ruleHi: 'अतिरिक्त विभाजन नियम: प्रत्येक 5° भाग — विषम मेष से, सम तुला से।', ruleEn: 'Additional 5° division starting from Aries (odd signs) and Libra (even signs).',
    focusSignificator: 'Mangal', keyHouse: 6,
  },
  {
    id: 'D8', nameHi: 'अष्टमांश कुंडली (अतिरिक्त)', nameEn: 'Ashtamsha Chart (Additional)', sanskritName: 'अष्टमांश',
    group: 'additional', domainHi: 'आकस्मिक परिवर्तन, आयु बल और गूढ़ शोध', domainEn: 'Sudden shifts, longevity indicators and deep research',
    ruleHi: 'अतिरिक्त विभाजन नियम: 3°45′ भाग — चर मेष, स्थिर धनु, द्विस्वभाव सिंह से।', ruleEn: 'Additional 3°45′ division starting Aries (movable), Sagittarius (fixed), Leo (dual).',
    focusSignificator: 'Shani', keyHouse: 8,
  },
  {
    id: 'D11', nameHi: 'एकादशांश / रुद्रांश (अतिरिक्त)', nameEn: 'Ekadashamsha / Rudramsha (Additional)', sanskritName: 'रुद्रांश',
    group: 'additional', domainHi: 'अप्रत्याशित लाभ, निवेश व रुद्र रक्षा', domainEn: 'Unexpected gains, investments and protective fortitude',
    ruleHi: 'अतिरिक्त पारंपरिक नियम: 2°43′38″ भाग — मेष से विपरीत क्रम अनुसार गणना।', ruleEn: 'Additional 2°43′38″ Rudramsha anti-zodiacal progression from sign.',
    focusSignificator: 'Guru', keyHouse: 11,
  },
  {
    id: 'D81', nameHi: 'नवनवांश कुंडली (अतिरिक्त)', nameEn: 'Navanavamsha Chart (Additional)', sanskritName: 'नवनवांश',
    group: 'additional', domainHi: 'नवांश का भी सूक्ष्म 9वाँ स्तर व अत्यंत सूक्ष्म शुद्धता', domainEn: '9th sub-division of Navamsha (0°22′13″ arcs) for subtle precision',
    ruleHi: 'अतिरिक्त/प्रायोगिक सूत्र: D9 नवांश अंश को पुनः नवांश में विभाजित।', ruleEn: 'Experimental micro-division applying Navamsha rules to each D9 arc.',
    focusSignificator: 'Shukra', keyHouse: 9,
  },
];

export function computeAllDivisionalCharts(
  ascLonOrInfo: AscendantInfo | number,
  planets: PlanetPosition[]
): DivisionalChartInfo[] {
  const ascLon = typeof ascLonOrInfo === 'number' ? ascLonOrInfo : ascLonOrInfo.longitude;
  return VARGA_SPECS.map((spec) => {
    const lagnaRashiIndex = getDivisionalSignIndex(ascLon, spec.id);
    const lagnaMeta = RASHI_META[lagnaRashiIndex];

    const placements: VargaPlanetPlacement[] = planets.map((p) => {
      const signIdx = getDivisionalSignIndex(p.longitude, spec.id);
      const houseNumber = ((signIdx - lagnaRashiIndex + 12) % 12) + 1;
      const dignityInVarga = getVargaDignity(p.id, signIdx);
      return {
        planetId: p.id,
        nameHi: p.nameHi,
        shortHi: p.shortHi,
        nameEn: p.nameEn,
        rashiIndex: signIdx,
        rashiNameHi: RASHI_META[signIdx].nameHi,
        rashiNameEn: RASHI_META[signIdx].nameEn,
        houseNumber,
        isRetrograde: p.isRetrograde,
        isCombust: p.isCombust,
        dignityInVarga,
        dignityInVargaEn: VARGA_DIGNITY_EN[dignityInVarga],
      };
    });

    const lagnaLordPlacement = placements.find((pl) => pl.planetId === lagnaMeta.lordId);
    const sigPlacement = placements.find((pl) => pl.planetId === spec.focusSignificator);
    const keyHouseOccupants = placements.filter((pl) => pl.houseNumber === spec.keyHouse);

    let score = 56;
    const strengthsHi: string[] = [];
    const strengthsEn: string[] = [];
    const challengesHi: string[] = [];
    const challengesEn: string[] = [];

    if (lagnaLordPlacement) {
      const dEn = lagnaLordPlacement.dignityInVargaEn ?? lagnaLordPlacement.dignityInVarga;
      if (['उच्च', 'मूलत्रिकोण', 'स्वराशि', 'मित्र राशि'].includes(lagnaLordPlacement.dignityInVarga)) {
        score += 14;
        strengthsHi.push(`${spec.id} लग्नेश ${lagnaLordPlacement.nameHi} ${lagnaLordPlacement.dignityInVarga} (${lagnaLordPlacement.rashiNameHi}) में बलवान हैं।`);
        strengthsEn.push(`${spec.id} Lagna lord ${lagnaLordPlacement.nameEn} is well placed in ${dEn} (${lagnaLordPlacement.rashiNameEn}).`);
      } else if (['नीच', 'शत्रु राशि'].includes(lagnaLordPlacement.dignityInVarga)) {
        score -= 10;
        challengesHi.push(`${spec.id} लग्नेश ${lagnaLordPlacement.nameHi} ${lagnaLordPlacement.dignityInVarga} में हैं, जिससे प्रयास अधिक लग सकता है।`);
        challengesEn.push(`${spec.id} Lagna lord ${lagnaLordPlacement.nameEn} is in ${dEn}, requiring sustained patience.`);
      }
      if ([1, 4, 5, 7, 9, 10, 11].includes(lagnaLordPlacement.houseNumber)) {
        score += 8;
        strengthsHi.push(`लग्नेश ${lagnaLordPlacement.houseNumber}वें शुभ भाव में स्थित हैं।`);
        strengthsEn.push(`Varga Lagna lord occupies supportive house ${lagnaLordPlacement.houseNumber}.`);
      } else if ([6, 8, 12].includes(lagnaLordPlacement.houseNumber)) {
        score -= 6;
        challengesHi.push(`लग्नेश का ${lagnaLordPlacement.houseNumber}वें भाव में होना धैर्य और सतर्कता माँगता है।`);
        challengesEn.push(`Lagna lord in dusthana house ${lagnaLordPlacement.houseNumber} calls for measured planning.`);
      }
    }

    if (sigPlacement) {
      if (['उच्च', 'मूलत्रिकोण', 'स्वराशि', 'मित्र राशि'].includes(sigPlacement.dignityInVarga)) {
        score += 10;
        strengthsHi.push(`मुख्य कारक ${sigPlacement.nameHi} (${sigPlacement.houseNumber}वें भाव, ${sigPlacement.rashiNameHi}) उत्कृष्ट समर्थन दे रहे हैं।`);
        strengthsEn.push(`Key significator ${sigPlacement.nameEn} strongly supports from house ${sigPlacement.houseNumber} (${sigPlacement.rashiNameEn}).`);
      } else if (sigPlacement.dignityInVarga === 'नीच') {
        score -= 8;
        challengesHi.push(`कारक ग्रह ${sigPlacement.nameHi} नीच राशि में होने से नियमित उपाय लाभदायक हैं।`);
        challengesEn.push(`Significator ${sigPlacement.nameEn} is debilitated here; mindful effort balances results.`);
      }
    }

    const exaltedCount = placements.filter((p) => ['उच्च', 'मूलत्रिकोण', 'स्वराशि'].includes(p.dignityInVarga)).length;
    if (exaltedCount >= 2) {
      score += 8;
      strengthsHi.push(`इस वर्ग चार्ट में ${exaltedCount} ग्रह स्व या उच्च राशि में स्थित हैं।`);
      strengthsEn.push(`${exaltedCount} planets sit in own or exalted signs in this divisional chart.`);
    }

    if (strengthsHi.length === 0) {
      strengthsHi.push(`${lagnaMeta.nameHi} वर्ग लग्न (${lagnaMeta.lordHi} स्वामी) जीवन के इस क्षेत्र को संतुलित आधार प्रदान करता है।`);
      strengthsEn.push(`${lagnaMeta.nameEn} Varga ascendant (${GRAHA_NAMES[lagnaMeta.lordId].en} lord) provides a balanced foundation.`);
    }
    if (challengesHi.length === 0) {
      challengesHi.push('कोई बड़ा वर्ग अवरोध नहीं दिख रहा; नियमित कर्म और सही दशा समय का उपयोग शुभ फल देगा।');
      challengesEn.push('No major divisional affliction detected; steady effort and supportive Dashas yield progress.');
    }

    const clampedScore = Math.max(25, Math.min(96, score));
    const occText = keyHouseOccupants.length > 0
      ? keyHouseOccupants.map((o) => `${o.nameHi} (${o.dignityInVarga})`).join(', ')
      : 'कोई ग्रह नहीं (भावेश व दृष्टि से विचारणीय)';

    const interpretationHi = `${spec.id} (${spec.nameHi}) में ${lagnaMeta.nameHi} लग्न है जिसके स्वामी ${lagnaMeta.lordHi} ${lagnaLordPlacement ? `${lagnaLordPlacement.houseNumber}वें भाव (${lagnaLordPlacement.rashiNameHi})` : ''} में हैं। ${spec.domainHi} से जुड़े ${spec.keyHouse}वें भाव में स्थिति: ${occText}। वर्ग बल सूचकांक ${clampedScore}/100 है।`;
    const interpretationEn = `In ${spec.id} (${spec.nameEn}), the ascendant is ${lagnaMeta.nameEn} ruled by ${lagnaLordPlacement ? `${lagnaLordPlacement.nameEn} placed in house ${lagnaLordPlacement.houseNumber} (${lagnaLordPlacement.dignityInVargaEn})` : GRAHA_NAMES[lagnaMeta.lordId].en}. Key house ${spec.keyHouse} hosts ${keyHouseOccupants.length ? keyHouseOccupants.map((o) => `${o.nameEn} (${o.dignityInVargaEn})`).join(', ') : 'no direct occupant (judged via lordship & aspects)'}. Strength index: ${clampedScore}/100.`;

    return {
      id: spec.id,
      nameHi: spec.nameHi,
      nameEn: spec.nameEn,
      sanskritName: spec.sanskritName,
      group: spec.group,
      domainHi: spec.domainHi,
      domainEn: spec.domainEn,
      calculationRuleHi: spec.ruleHi,
      calculationRuleEn: spec.ruleEn,
      lagnaRashiIndex,
      lagnaRashiNameHi: lagnaMeta.nameHi,
      lagnaRashiNameEn: lagnaMeta.nameEn,
      lagnaLordHi: lagnaMeta.lordHi,
      lagnaLordEn: GRAHA_NAMES[lagnaMeta.lordId].en,
      placements,
      interpretationHi,
      interpretationEn,
      strengthsHi,
      strengthsEn,
      challengesHi,
      challengesEn,
      strengthScore: clampedScore,
    };
  });
}

/**
 * Computes Special Charts, Jaimini Karakas, Arudha Lagna, Upapada, Shadbala, Bhava Bala & Drishti.
 */
export function computeSpecialCharts(
  ascendant: AscendantInfo,
  planets: PlanetPosition[],
  houses: HouseAnalysis[],
  options?: {
    declinationsById?: Partial<Record<GrahaId, number>>;
    rahuKetuAspects?: RahuKetuAspectTradition;
  }
): SpecialChartsData {
  const rahuKetuTradition: RahuKetuAspectTradition =
    options?.rahuKetuAspects ?? 'parashari_5_7_9';
  const moon = planets.find((p) => p.id === 'Chandra')!;
  const sun = planets.find((p) => p.id === 'Surya')!;
  const lagnaSign = ascendant.rashiIndex;

  // 7 Jaimini Chara Karakas (excluding Rahu/Ketu) sorted descending by degreeInSign
  const sevenPlanets = planets.filter(
    (p): p is PlanetPosition & { id: Exclude<GrahaId, 'Rahu' | 'Ketu'> } =>
      p.id !== 'Rahu' && p.id !== 'Ketu'
  );
  const sortedByDeg = [...sevenPlanets].sort((a, b) => b.degreeInSign - a.degreeInSign);
  const karakaSpecs: { code: JaiminiKarakaRow['karakaCode']; hi: string; en: string }[] = [
    { code: 'AK', hi: 'आत्मकारक (आत्मा व जीवन दिशा)', en: 'Atmakaraka (Soul & Life Purpose)' },
    { code: 'AmK', hi: 'अमात्यकारक (करियर व पद)', en: 'Amatyakaraka (Career & Advisor)' },
    { code: 'BK', hi: 'भ्रातृकारक (सहयोग व पराक्रम)', en: 'Bhratrukaraka (Siblings & Courage)' },
    { code: 'MK', hi: 'मातृकारक (माता व सुख)', en: 'Matrukaraka (Mother & Comforts)' },
    { code: 'PK', hi: 'पुत्रकारक (संतान व बुद्धि)', en: 'Putrakaraka (Children & Intellect)' },
    { code: 'GK', hi: 'ज्ञातिकारक (प्रतियोगिता व रोग)', en: 'Gnatikaraka (Obstacles & Rivals)' },
    { code: 'DK', hi: 'दारकारक (जीवनसाथी व साझेदारी)', en: 'Darakaraka (Spouse & Partnerships)' },
  ];

  const jaiminiKarakas: JaiminiKarakaRow[] = sortedByDeg.map((p, idx) => ({
    karakaCode: karakaSpecs[idx].code,
    karakaNameHi: karakaSpecs[idx].hi,
    karakaNameEn: karakaSpecs[idx].en,
    planetId: p.id,
    planetNameHi: p.nameHi,
    degreeInSign: p.degreeInSign,
    degreeFormatted: p.degreeFormatted,
    signNameHi: p.rashiNameHi,
    navamsaSignNameHi: p.navamsaRashiNameHi,
  }));

  // Helper for Arudha of any house h (1..12) with standard Jaimini exceptions (1st or 7th becomes 10th from it)
  const computeArudhaForHouse = (h: number): number => {
    const houseSign = (lagnaSign + h - 1) % 12;
    const lordId = RASHI_META[houseSign].lordId;
    const lordPlanet = planets.find((p) => p.id === lordId)!;
    const dist = (lordPlanet.rashiIndex - houseSign + 12) % 12;
    let arudha = (lordPlanet.rashiIndex + dist) % 12;
    const diffFromHouse = (arudha - houseSign + 12) % 12;
    if (diffFromHouse === 0 || diffFromHouse === 6) {
      arudha = (arudha + 9) % 12; // 10th from itself (0-indexed +9)
    }
    return arudha;
  };

  const arudhaLagnaRashiIndex = computeArudhaForHouse(1);
  const upapadaLagnaRashiIndex = computeArudhaForHouse(12);
  const akPlanet = sortedByDeg[0];
  const karakamshaRashiIndex = akPlanet.navamsaRashiIndex;
  const swamshaRashiIndex = ascendant.navamsaRashiIndex;

  // Classical Shadbala approximation grounded strictly in real planetary degrees, houses, speed & aspects
  const naisargikaMap: Record<Exclude<GrahaId, 'Rahu' | 'Ketu'>, number> = {
    Surya: 60, Chandra: 51.43, Shukra: 42.86, Guru: 34.29, Budha: 25.71, Mangal: 17.14, Shani: 8.57,
  };
  const requiredRupasMap: Record<Exclude<GrahaId, 'Rahu' | 'Ketu'>, number> = {
    Surya: 6.5, Chandra: 6.0, Mangal: 5.0, Budha: 7.0, Guru: 6.5, Shukra: 5.5, Shani: 5.0,
  };
  const digStrongHouse: Record<Exclude<GrahaId, 'Rahu' | 'Ketu'>, number> = {
    Surya: 10, Mangal: 10, Guru: 1, Budha: 1, Chandra: 4, Shukra: 4, Shani: 7,
  };

  const shadbala: ShadbalaPlanetRow[] = sevenPlanets.map((p) => {
    // 1. Sthana Bala (Uchcha + Kendra + Drekkana + Navamsa dignity)
    const exaltSign = EXALT[p.id] ?? 0;
    const debilSign = DEBIL[p.id] ?? 6;
    const debilDeg = debilSign * 30 + 15;
    let diffFromDebil = Math.abs(p.longitude - debilDeg);
    if (diffFromDebil > 180) diffFromDebil = 360 - diffFromDebil;
    const uchchaBala = Number(((diffFromDebil / 180) * 60).toFixed(1));
    const kendraBonus = [1, 4, 7, 10].includes(p.house) ? 60 : [2, 5, 8, 11].includes(p.house) ? 30 : 15;
    const vargaBonus =
      p.dignity === 'उच्च' ? 50 : p.dignity === 'मूलत्रिकोण' ? 45 : p.dignity === 'स्वराशि' ? 40 : p.dignity === 'मित्र राशि' ? 28 : p.dignity === 'नीच' ? 8 : 18;
    const sthanaBala = Number((uchchaBala + kendraBonus * 0.8 + vargaBonus).toFixed(1));

    // 2. Dig Bala (0..60 based on distance from weak house opposite digStrongHouse)
    const strongH = digStrongHouse[p.id];
    const hDiff = Math.min(Math.abs(p.house - strongH), 12 - Math.abs(p.house - strongH));
    const digBala = Number((((6 - hDiff) / 6) * 60).toFixed(1));

    // 3. Kala Bala (Natonnata from horizon-Sun angle + Paksha + Declination-based Ayana Bala)
    const moonSunDist = Math.abs(moon.longitude - sun.longitude);
    const pakshaAngle = moonSunDist > 180 ? 360 - moonSunDist : moonSunDist;
    const isBenefic = ['Chandra', 'Budha', 'Guru', 'Shukra'].includes(p.id);
    const pakshaBala = isBenefic ? (pakshaAngle / 180) * 60 : ((180 - pakshaAngle) / 180) * 60;

    // Diurnal angle: Sun at MC (~Asc + 270 deg) = noon (max diurnal), Sun at IC (~Asc + 90 deg) = midnight
    const sunFromMc = normDeg(sun.longitude - ascendant.midheavenLongitude);
    const sunDistFromNoon = sunFromMc > 180 ? 360 - sunFromMc : sunFromMc; // 0=noon, 180=midnight
    const natonnataBala =
      p.id === 'Budha'
        ? 60
        : ['Surya', 'Guru', 'Shukra'].includes(p.id)
          ? ((180 - sunDistFromNoon) / 180) * 60
          : (sunDistFromNoon / 180) * 60;

    // Ayana Bala using Swiss Ephemeris equatorial declination (deg) when available
    const decl = options?.declinationsById?.[p.id] ?? Math.sin((p.longitude * Math.PI) / 180) * 23.44;
    const clampedDecl = Math.max(-24, Math.min(24, decl));
    let ayanaBala = 30;
    if (p.id === 'Budha') {
      ayanaBala = 30 + (Math.abs(clampedDecl) / 24) * 30;
    } else if (['Surya', 'Mangal', 'Guru', 'Shukra'].includes(p.id)) {
      ayanaBala = ((24 + clampedDecl) / 48) * 60;
    } else {
      // Moon & Saturn gain strength in Dakshinayana (negative declination)
      ayanaBala = ((24 - clampedDecl) / 48) * 60;
    }

    const kalaBala = Number((natonnataBala * 0.6 + pakshaBala * 0.75 + ayanaBala * 0.65).toFixed(1));

    // 4. Chesta Bala (Motility / Retrograde strength)
    let chestaBala = 30;
    if (p.id === 'Surya') chestaBala = ayanaBala;
    else if (p.id === 'Chandra') chestaBala = Number(((pakshaAngle / 180) * 60).toFixed(1));
    else if (p.isRetrograde) chestaBala = 54;
    else chestaBala = Number((22 + Math.min(28, Math.abs(p.speedDegPerDay) * 20)).toFixed(1));

    // 5. Naisargika Bala
    const naisargikaBala = naisargikaMap[p.id];

    // 6. Drik Bala (Parashari quarter/half/three-quarter/full Drishti scaled by benefic/malefic)
    let drikNet = 0;
    for (const other of planets) {
      if (other.id === p.id) continue;
      const distDeg = normDeg(p.longitude - other.longitude);
      let aspectVirupa = 0;
      if (distDeg >= 180 && distDeg <= 210) aspectVirupa = 60; // 7th (180 deg)
      else if (distDeg >= 60 && distDeg <= 120) aspectVirupa = 30; // 3rd-4th band
      else if (distDeg >= 120 && distDeg <= 150) aspectVirupa = 30; // 5th
      else if (distDeg >= 240 && distDeg <= 300) aspectVirupa = 45; // 9th-10th band
      const distH = ((p.rashiIndex - other.rashiIndex + 12) % 12) + 1;
      if (getAspectsForPlanet(other.id, rahuKetuTradition).includes(distH)) aspectVirupa = 60;
      if (aspectVirupa > 0) {
        drikNet += (other.nature === 'शुभ' ? 1 : -1) * (aspectVirupa / 4);
      }
    }
    const drikBala = Number(Math.max(-30, Math.min(45, drikNet)).toFixed(1));

    const totalVirupas = Number((sthanaBala + digBala + kalaBala + chestaBala + naisargikaBala + drikBala).toFixed(1));
    const totalRupas = Number((totalVirupas / 60).toFixed(2));
    const requiredRupas = requiredRupasMap[p.id];
    const strengthRatio = Number((totalRupas / requiredRupas).toFixed(2));

    const ishtaPhala = Number(Math.sqrt(Math.max(1, uchchaBala * chestaBala)).toFixed(1));
    const kashtaPhala = Number(Math.sqrt(Math.max(1, (60 - uchchaBala) * (60 - chestaBala))).toFixed(1));

    const statusHi: ShadbalaPlanetRow['statusHi'] =
      strengthRatio >= 1.25 ? 'अति बली' : strengthRatio >= 1.0 ? 'सबल' : strengthRatio >= 0.85 ? 'मध्यम' : 'निर्बल';

    void exaltSign;
    return {
      planetId: p.id,
      planetNameHi: p.nameHi,
      planetNameEn: p.nameEn,
      sthanaBala,
      digBala,
      kalaBala,
      chestaBala,
      naisargikaBala,
      drikBala,
      totalVirupas,
      totalRupas,
      requiredRupas,
      strengthRatio,
      ishtaPhala,
      kashtaPhala,
      statusHi,
    };
  });

  // Bhava Bala for all 12 Houses
  const rawBhavas = houses.map((h) => {
    const lordShad = shadbala.find((s) => s.planetId === h.lordId);
    const bhavadhipatiBala = lordShad ? Number((lordShad.totalVirupas * 0.92).toFixed(1)) : 280;
    const bhavaDigBala = [1, 4, 7, 10].includes(h.houseNumber) ? 55 : [5, 9, 11].includes(h.houseNumber) ? 40 : 25;
    let bhavaDrishti = 0;
    for (const p of planets) {
      const distH = ((h.signIndex - p.rashiIndex + 12) % 12) + 1;
      if (getAspectsForPlanet(p.id, rahuKetuTradition).includes(distH)) {
        bhavaDrishti += p.nature === 'शुभ' ? 22 : -14;
      }
    }
    const bhavaDrishtiBala = Number(bhavaDrishti.toFixed(1));
    const totalVirupas = Number((bhavadhipatiBala + bhavaDigBala + bhavaDrishtiBala).toFixed(1));
    return {
      houseNumber: h.houseNumber,
      bhavaNameHi: h.bhavaNameHi,
      signNameHi: h.signNameHi,
      bhavadhipatiBala,
      bhavaDigBala,
      bhavaDrishtiBala,
      totalVirupas,
      totalRupas: Number((totalVirupas / 60).toFixed(2)),
    };
  });
  const rankedOrder = [...rawBhavas].sort((a, b) => b.totalVirupas - a.totalVirupas);
  const bhavaBala: BhavaBalaRow[] = rawBhavas.map((b) => ({
    ...b,
    rank: rankedOrder.findIndex((r) => r.houseNumber === b.houseNumber) + 1,
  }));

  // Graha Drishti & Bhava Drishti Matrices
  const grahaDrishtiMatrix = planets.map((p) => {
    const offsets = getAspectsForPlanet(p.id, rahuKetuTradition);
    const aspectedHouses = offsets.map((off) => ((p.house + off - 2) % 12) + 1);
    const aspectedPlanets = planets
      .filter((other) => other.id !== p.id && aspectedHouses.includes(other.house))
      .map((other) => `${other.nameHi} (${other.house}वाँ भाव)`);
    return {
      fromId: p.id,
      fromNameHi: p.nameHi,
      aspectedHouses,
      aspectedPlanets,
    };
  });

  const bhavaDrishtiSummary = houses.map((h) => {
    let beneficAspectCount = 0;
    let maleficAspectCount = 0;
    for (const p of planets) {
      const distH = ((h.signIndex - p.rashiIndex + 12) % 12) + 1;
      if (getAspectsForPlanet(p.id, rahuKetuTradition).includes(distH)) {
        if (p.nature === 'शुभ') beneficAspectCount++;
        else maleficAspectCount++;
      }
    }
    return {
      houseNumber: h.houseNumber,
      beneficAspectCount,
      maleficAspectCount,
      netDrishtiScore: beneficAspectCount * 20 - maleficAspectCount * 12,
    };
  });

  return {
    chandraLagnaRashiIndex: moon.rashiIndex,
    suryaLagnaRashiIndex: sun.rashiIndex,
    arudhaLagnaRashiIndex,
    upapadaLagnaRashiIndex,
    karakamshaRashiIndex,
    swamshaRashiIndex,
    jaiminiKarakas,
    shadbala,
    bhavaBala,
    grahaDrishtiMatrix,
    bhavaDrishtiSummary,
  };
}

export function getAspectsForPlanet(
  id: GrahaId,
  rahuKetuAspects: RahuKetuAspectTradition = 'parashari_5_7_9'
): number[] {
  if (id === 'Mangal') return [4, 7, 8];
  if (id === 'Guru') return [5, 7, 9];
  if (id === 'Rahu' || id === 'Ketu') {
    return rahuKetuAspects === 'seventh_only' ? [7] : [5, 7, 9];
  }
  if (id === 'Shani') return [3, 7, 10];
  return [7];
}

const VIMSHOTTARI_SEQ: { id: GrahaId; nameHi: string; nameEn: string; years: number }[] = [
  { id: 'Ketu', nameHi: 'केतु', nameEn: 'Ketu', years: 7 },
  { id: 'Shukra', nameHi: 'शुक्र', nameEn: 'Venus', years: 20 },
  { id: 'Surya', nameHi: 'सूर्य', nameEn: 'Sun', years: 6 },
  { id: 'Chandra', nameHi: 'चंद्र', nameEn: 'Moon', years: 10 },
  { id: 'Mangal', nameHi: 'मंगल', nameEn: 'Mars', years: 7 },
  { id: 'Rahu', nameHi: 'राहु', nameEn: 'Rahu', years: 18 },
  { id: 'Guru', nameHi: 'गुरु', nameEn: 'Jupiter', years: 16 },
  { id: 'Shani', nameHi: 'शनि', nameEn: 'Saturn', years: 19 },
  { id: 'Budha', nameHi: 'बुध', nameEn: 'Mercury', years: 17 },
];

export function computePranaPeriods(
  sookshma: { lordId: string; startMs?: number; endMs?: number; startDate: string; endDate: string },
  refDate: Date
): PranaPeriod[] {
  const startMs = sookshma.startMs ?? Date.parse(`${sookshma.startDate}T00:00:00Z`);
  const endMs = sookshma.endMs ?? Date.parse(`${sookshma.endDate}T00:00:00Z`);
  const totalMs = Math.max(60000, endMs - startMs);
  const startIdx = Math.max(0, VIMSHOTTARI_SEQ.findIndex((x) => x.id === sookshma.lordId));
  const refMs = refDate.getTime();
  let cursorMs = startMs;
  const pranas: PranaPeriod[] = [];

  for (let i = 0; i < 9; i++) {
    const item = VIMSHOTTARI_SEQ[(startIdx + i) % 9];
    const spanMs = totalMs * (item.years / 120);
    const pEndMs = i === 8 ? endMs : cursorMs + spanMs;
    pranas.push({
      lordId: item.id,
      lordNameHi: item.nameHi,
      lordNameEn: item.nameEn,
      startDate: new Date(cursorMs).toISOString().slice(0, 10),
      endDate: new Date(pEndMs).toISOString().slice(0, 10),
      startMs: cursorMs,
      endMs: pEndMs,
      durationDays: Number((spanMs / 86400000).toFixed(2)),
      isCurrent: refMs >= cursorMs && refMs < pEndMs,
    });
    cursorMs = pEndMs;
  }
  return pranas;
}

export function computeSookshmaPeriods(
  pd: { lordId: string; startMs?: number; endMs?: number; startDate: string; endDate: string },
  refDate: Date,
  includePranas = false
): SookshmaPeriod[] {
  const startMs = pd.startMs ?? Date.parse(`${pd.startDate}T00:00:00Z`);
  const endMs = pd.endMs ?? Date.parse(`${pd.endDate}T00:00:00Z`);
  const totalMs = Math.max(60000, endMs - startMs);
  const startIdx = Math.max(0, VIMSHOTTARI_SEQ.findIndex((x) => x.id === pd.lordId));
  const refMs = refDate.getTime();
  let cursorMs = startMs;
  const sookshmas: SookshmaPeriod[] = [];

  for (let i = 0; i < 9; i++) {
    const item = VIMSHOTTARI_SEQ[(startIdx + i) % 9];
    const spanMs = totalMs * (item.years / 120);
    const sEndMs = i === 8 ? endMs : cursorMs + spanMs;
    const isCurrent = refMs >= cursorMs && refMs < sEndMs;
    const sObj: SookshmaPeriod = {
      lordId: item.id,
      lordNameHi: item.nameHi,
      lordNameEn: item.nameEn,
      startDate: new Date(cursorMs).toISOString().slice(0, 10),
      endDate: new Date(sEndMs).toISOString().slice(0, 10),
      startMs: cursorMs,
      endMs: sEndMs,
      durationDays: Number((spanMs / 86400000).toFixed(2)),
      isCurrent,
    };
    if (includePranas || isCurrent) {
      sObj.pranas = computePranaPeriods(sObj, refDate);
    }
    sookshmas.push(sObj);
    cursorMs = sEndMs;
  }
  return sookshmas;
}

export function attachPratyantardasha(
  mahadashas: MahadashaPeriod[],
  refDate: Date,
  daysPerYear = 365.2425
): MahadashaPeriod[] {
  const refMs = refDate.getTime();
  return mahadashas.map((md) => ({
    ...md,
    antardashas: md.antardashas.map((ad) => {
      const adStartMs = ad.startMs ?? Date.parse(`${ad.startDate}T00:00:00Z`);
      const adEndMs = ad.endMs ?? Date.parse(`${ad.endDate}T00:00:00Z`);
      const adSeqItem = VIMSHOTTARI_SEQ.find((x) => x.id === ad.lordId);
      const theoreticalSpanMs =
        ad.endMs !== undefined && adSeqItem
          ? ((md.yearsTotal * adSeqItem.years) / 120) * daysPerYear * 86400000
          : Math.max(86400000, adEndMs - adStartMs);
      const theoreticalStartMs = adEndMs - theoreticalSpanMs;

      const startIdx = Math.max(0, VIMSHOTTARI_SEQ.findIndex((x) => x.id === ad.lordId));
      let cursorMs = theoreticalStartMs;
      const pratyantardashas: PratyantardashaPeriod[] = [];

      for (let i = 0; i < 9; i++) {
        const item = VIMSHOTTARI_SEQ[(startIdx + i) % 9];
        const spanMs = theoreticalSpanMs * (item.years / 120);
        const pdEndMs = i === 8 ? adEndMs : cursorMs + spanMs;

        // Skip Pratyantardasha that finished completely before clamped birth start
        if (pdEndMs > adStartMs) {
          const clampedStartMs = Math.max(cursorMs, adStartMs);
          const sIso = new Date(clampedStartMs).toISOString().slice(0, 10);
          const eIso = new Date(pdEndMs).toISOString().slice(0, 10);
          const isCurrent = refMs >= clampedStartMs && refMs < pdEndMs;
          const pdObj: PratyantardashaPeriod = {
            lordId: item.id,
            lordNameHi: item.nameHi,
            lordNameEn: item.nameEn,
            startDate: sIso,
            endDate: eIso,
            startMs: clampedStartMs,
            endMs: pdEndMs,
            durationDays: Math.max(0.5, Number(((pdEndMs - clampedStartMs) / 86400000).toFixed(1))),
            isCurrent,
            sookshmaStartPreview: item.nameHi,
          };
          if (ad.isCurrent || isCurrent) {
            pdObj.sookshmas = computeSookshmaPeriods(pdObj, refDate, isCurrent);
          }
          pratyantardashas.push(pdObj);
        }
        cursorMs = pdEndMs;
      }

      return {
        ...ad,
        pratyantardashas,
      };
    }),
  }));
}

export function computeMultiDashas(
  ascendant: AscendantInfo,
  planets: PlanetPosition[],
  birthUtc: Date,
  refDate: Date
): MultiDashaData {
  const moon = planets.find((p) => p.id === 'Chandra')!;
  const sun = planets.find((p) => p.id === 'Surya')!;
  const rahu = planets.find((p) => p.id === 'Rahu')!;
  const refIso = refDate.toISOString().slice(0, 10);
  const nakSpan = 360 / 27;
  const nakFractionRem = 1 - (moon.longitude % nakSpan) / nakSpan;

  // 1. Yogini Dasha (36-year cycle, index = (MoonNakshatra1based + 3) % 8)
  const yoginis = [
    { hi: 'मंगला (चंद्र)', en: 'Mangala (Moon)', years: 1, themeHi: 'मन की प्रसन्नता, आरंभिक शुभता और परिवार सुख', themeEn: 'Emotional clarity, peace and early beginnings' },
    { hi: 'पिंगला (सूर्य)', en: 'Pingala (Sun)', years: 2, themeHi: 'आत्मविश्वास, ऊर्जा, नेतृत्व और स्वास्थ्य पर ध्यान', themeEn: 'Vitality, leadership and discipline' },
    { hi: 'धान्या (गुरु)', en: 'Dhanya (Jupiter)', years: 3, themeHi: 'धन, ज्ञान, शिक्षा और सौभाग्य वृद्धि', themeEn: 'Prosperity, wisdom and auspicious expansion' },
    { hi: 'भ्रामरी (मंगल)', en: 'Bhramari (Mars)', years: 4, themeHi: 'परिवर्तन, यात्रा, साहस व स्थान बदलाव के संकेत', themeEn: 'Movement, courage and relocation' },
    { hi: 'भद्रिका (बुध)', en: 'Bhadrika (Mercury)', years: 5, themeHi: 'बुद्धि, व्यापार, मित्रता और संवाद से सफलता', themeEn: 'Commerce, intellect, friendships and skill' },
    { hi: 'उल्का (शनि)', en: 'Ulka (Saturn)', years: 6, themeHi: 'कठोर परिश्रम, परीक्षा और दीर्घकालीन स्थिरता', themeEn: 'Karmic tests, patience and durable rewards' },
    { hi: 'सिद्धा (शुक्र)', en: 'Siddha (Venus)', years: 7, themeHi: 'कार्यसिद्धि, प्रेम, विवाह, कला व भौतिक उन्नति', themeEn: 'Accomplishment, harmony, wealth and comforts' },
    { hi: 'संकटा (राहु)', en: 'Sankata (Rahu)', years: 8, themeHi: 'चुनौतियों से सीख, आध्यात्मिक सुरक्षा व सावधानी', themeEn: 'Transformation, caution and spiritual resilience' },
  ];
  const nak1 = moon.nakshatraIndex + 1;
  const startYogIdx = (nak1 + 3) % 8;
  const yoginiPeriods: TraditionalDashaEntry[] = [];
  let yogCursor = birthUtc;
  for (let cycle = 0; cycle < 3; cycle++) {
    for (let i = 0; i < 8; i++) {
      const y = yoginis[(startYogIdx + i) % 8];
      const yrs = cycle === 0 && i === 0 ? y.years * nakFractionRem : y.years;
      const end = new Date(yogCursor.getTime() + yrs * 365.2425 * 86400000);
      const sIso = yogCursor.toISOString().slice(0, 10);
      const eIso = end.toISOString().slice(0, 10);
      yoginiPeriods.push({
        systemId: 'yogini',
        lordNameHi: y.hi,
        lordNameEn: y.en,
        startDate: sIso,
        endDate: eIso,
        yearsOrMonths: `${y.years} वर्ष`,
        isCurrent: refIso >= sIso && refIso <= eIso,
        themeHi: y.themeHi,
        themeEn: y.themeEn,
      });
      yogCursor = end;
    }
  }

  // 2. Ashtottari Dasha (108-year cycle, 8 planets; applicable traditionally if Rahu in Kendra/Trikona from Lagna lord or Krishna Paksha)
  const lagnaLord = planets.find((p) => p.id === RASHI_META[ascendant.rashiIndex].lordId)!;
  const rahuFromLL = ((rahu.rashiIndex - lagnaLord.rashiIndex + 12) % 12) + 1;
  const ashtottariApplicable = rahu.id !== lagnaLord.id && [1, 4, 5, 7, 9, 10].includes(rahuFromLL);
  const ashtottariSeq = [
    { hi: 'सूर्य', en: 'Sun', years: 6 },
    { hi: 'चंद्र', en: 'Moon', years: 15 },
    { hi: 'मंगल', en: 'Mars', years: 8 },
    { hi: 'बुध', en: 'Mercury', years: 17 },
    { hi: 'शनि', en: 'Saturn', years: 10 },
    { hi: 'गुरु', en: 'Jupiter', years: 19 },
    { hi: 'राहु', en: 'Rahu', years: 12 },
    { hi: 'शुक्र', en: 'Venus', years: 21 },
  ];
  const ashStartIdx = Math.floor((moon.nakshatraIndex + 21) % 27 / 3.375) % 8;
  const ashtottariPeriods: TraditionalDashaEntry[] = [];
  let ashCursor = birthUtc;
  for (let i = 0; i < 8; i++) {
    const a = ashtottariSeq[(ashStartIdx + i) % 8];
    const yrs = i === 0 ? a.years * nakFractionRem : a.years;
    const end = new Date(ashCursor.getTime() + yrs * 365.2425 * 86400000);
    const sIso = ashCursor.toISOString().slice(0, 10);
    const eIso = end.toISOString().slice(0, 10);
    ashtottariPeriods.push({
      systemId: 'ashtottari',
      lordNameHi: a.hi,
      lordNameEn: a.en,
      startDate: sIso,
      endDate: eIso,
      yearsOrMonths: `${a.years} वर्ष`,
      isCurrent: refIso >= sIso && refIso <= eIso,
      themeHi: `${a.hi} अष्टोत्तरी दशा में कार्यक्षेत्र, मन और संबंधों के प्रमुख परिणाम।`,
      themeEn: `${a.en} Ashtottari period shaping effort, authority and domestic milestones.`,
    });
    ashCursor = end;
  }

  // 3. Jaimini Chara Dasha (Sign-based, Savya/Apasavya based on 9th sign)
  const ninthSign = (ascendant.rashiIndex + 8) % 12;
  const isDirectChara = [0, 1, 2, 6, 7, 8].includes(ninthSign);
  const charaPeriods: TraditionalDashaEntry[] = [];
  let charaCursor = birthUtc;
  for (let step = 0; step < 12; step++) {
    const sIdx = isDirectChara
      ? (ascendant.rashiIndex + step) % 12
      : (ascendant.rashiIndex - step + 12) % 12;
    const signMeta = RASHI_META[sIdx];
    const lord = planets.find((p) => p.id === signMeta.lordId)!;
    let span = isDirectChara
      ? (lord.rashiIndex - sIdx + 12) % 12
      : (sIdx - lord.rashiIndex + 12) % 12;
    if (span === 0) span = 12;
    const end = new Date(charaCursor.getTime() + span * 365.2425 * 86400000);
    const sIso = charaCursor.toISOString().slice(0, 10);
    const eIso = end.toISOString().slice(0, 10);
    charaPeriods.push({
      systemId: 'chara',
      lordNameHi: `${signMeta.nameHi} राशि`,
      lordNameEn: signMeta.nameEn,
      startDate: sIso,
      endDate: eIso,
      yearsOrMonths: `${span} वर्ष`,
      isCurrent: refIso >= sIso && refIso <= eIso,
      themeHi: `${signMeta.nameHi} चर दशा — स्वामी ${signMeta.lordHi} (${lord.house}वाँ भाव) व कारकांश दृष्टि से फल।`,
      themeEn: `${signMeta.nameEn} Chara Dasha judged via Jaimini Karakas & Rashi Drishti.`,
    });
    charaCursor = end;
  }

  // 4. Kalachakra Dasha (Nakshatra Pada progression)
  const kcdSpanYears = [7, 16, 9, 21, 5, 9, 16, 7, 10, 4, 4, 10]; // Aries..Pisces traditional KCD years
  const kcdStartSign = (moon.nakshatraIndex * 4 + moon.pada - 1) % 12;
  const dehaSignHi = RASHI_META[kcdStartSign].nameHi;
  const jeevaSignHi = RASHI_META[(kcdStartSign + 8) % 12].nameHi;
  const kalachakraPeriods: TraditionalDashaEntry[] = [];
  let kcdCursor = birthUtc;
  for (let i = 0; i < 9; i++) {
    const sIdx = (kcdStartSign + i) % 12;
    const yrs = kcdSpanYears[sIdx];
    const end = new Date(kcdCursor.getTime() + (i === 0 ? yrs * nakFractionRem : yrs) * 365.2425 * 86400000);
    const sIso = kcdCursor.toISOString().slice(0, 10);
    const eIso = end.toISOString().slice(0, 10);
    kalachakraPeriods.push({
      systemId: 'kalachakra',
      lordNameHi: `${RASHI_META[sIdx].nameHi} (${RASHI_META[sIdx].lordHi})`,
      lordNameEn: RASHI_META[sIdx].nameEn,
      startDate: sIso,
      endDate: eIso,
      yearsOrMonths: `${yrs} वर्ष`,
      isCurrent: refIso >= sIso && refIso <= eIso,
      themeHi: `कालचक्र ${RASHI_META[sIdx].nameHi} अंतराल — देह (${dehaSignHi}) व जीव (${jeevaSignHi}) गति अनुसार।`,
      themeEn: `Kalachakra ${RASHI_META[sIdx].nameEn} cycle evaluated with Deha (${dehaSignHi}) & Jeeva signs.`,
    });
    kcdCursor = end;
  }

  // 5. Narayana Dasha (Stronger of Lagna vs 7th starts progression)
  const h1Count = planets.filter((p) => p.house === 1).length;
  const h7Count = planets.filter((p) => p.house === 7).length;
  const narStartSign = h7Count > h1Count ? (ascendant.rashiIndex + 6) % 12 : ascendant.rashiIndex;
  const narayanaPeriods: TraditionalDashaEntry[] = [];
  let narCursor = birthUtc;
  for (let i = 0; i < 12; i++) {
    const sIdx = (narStartSign + i * 5) % 12; // Trikona/Kendra progression simplified cleanly
    const signMeta = RASHI_META[sIdx];
    const lord = planets.find((p) => p.id === signMeta.lordId)!;
    let span = (lord.rashiIndex - sIdx + 12) % 12;
    if (span === 0) span = 12;
    const end = new Date(narCursor.getTime() + span * 365.2425 * 86400000);
    const sIso = narCursor.toISOString().slice(0, 10);
    const eIso = end.toISOString().slice(0, 10);
    narayanaPeriods.push({
      systemId: 'narayana',
      lordNameHi: `${signMeta.nameHi} नारायण दशा`,
      lordNameEn: signMeta.nameEn,
      startDate: sIso,
      endDate: eIso,
      yearsOrMonths: `${span} वर्ष`,
      isCurrent: refIso >= sIso && refIso <= eIso,
      themeHi: `नारायण दशा में ${signMeta.nameHi} लग्न मानकर कार्य व जीवन प्रगति देखी जाती है।`,
      themeEn: `Narayana Dasha uses ${signMeta.nameEn} as temporary Lagna for that phase.`,
    });
    narCursor = end;
  }

  void sun;
  void addDaysIso;
  return {
    yogini: {
      startingYoginiHi: yoginis[startYogIdx].hi,
      ruleNoteHi: '36-वर्षीय योगिनी चक्र — जन्म नक्षत्र के अनुसार आरंभिक योगिनी व शेष भोग्य काल से गणना।',
      periods: yoginiPeriods,
    },
    ashtottari: {
      applicable: ashtottariApplicable,
      ruleNoteHi: ashtottariApplicable
        ? 'राहु लग्नेश से केंद्र/त्रिकोण में स्थित होने से अष्टोत्तरी (108-वर्षीय) दशा भी विशेष रूप से लागू होती है।'
        : 'पारंपरिक नियम अनुसार यह कुंडली मुख्यतः विम्शोत्तरी दशा प्रधान है; अष्टोत्तरी दशा तुलनात्मक संदर्भ हेतु दी गई है।',
      periods: ashtottariPeriods,
    },
    chara: {
      directionHi: isDirectChara ? 'सव्य क्रम (प्रत्यक्ष राशि गति)' : 'अपसव्य क्रम (विपरीत राशि गति)',
      ruleNoteHi: 'जैमिनी चर दशा — नवम भाव की राशि के अनुसार सव्य/अपसव्य क्रम तथा राशि से भावेश की दूरी द्वारा वर्ष निर्धारण।',
      periods: charaPeriods,
    },
    kalachakra: {
      dehaSignHi,
      jeevaSignHi,
      ruleNoteHi: 'नक्षत्र चरण आधारित कालचक्र दशा — देह और जीव राशि के साथ जीवन गति का विश्लेषण।',
      periods: kalachakraPeriods,
    },
    narayana: {
      startingSignHi: RASHI_META[narStartSign].nameHi,
      ruleNoteHi: 'लग्न व सप्तम में से अधिक बली राशि से प्रारंभ होने वाली पद-प्रमुख नारायण दशा।',
      periods: narayanaPeriods,
    },
  };
}

/**
 * Expands existing Yogas & Doshas with Lakshmi, Dharma-Karmadhipati, Parivartan,
 * Neech Bhang Raj Yoga, Kemadruma (with cancellations), Pitra, Grahan, Shrapit & Nadi awareness.
 */
export function computeExpandedYogasAndDoshas(
  baseItems: YogaDoshaItem[],
  ascendant: AscendantInfo,
  planets: PlanetPosition[],
  houses: HouseAnalysis[]
): YogaDoshaItem[] {
  const result = [...baseItems];
  const getP = (id: GrahaId) => planets.find((p) => p.id === id)!;
  const surya = getP('Surya');
  const chandra = getP('Chandra');
  const mangal = getP('Mangal');
  const guru = getP('Guru');
  const shukra = getP('Shukra');
  const shani = getP('Shani');
  const rahu = getP('Rahu');
  const ketu = getP('Ketu');

  // Enhance existing Manglik entry with detailed cancellation exceptions
  const manglikIdx = result.findIndex((y) => y.id === 'manglik-dosha');
  if (manglikIdx !== -1) {
    const m = result[manglikIdx];
    const isCancelBySign =
      OWN.Mangal.includes(mangal.rashiIndex) ||
      mangal.rashiIndex === EXALT.Mangal ||
      (mangal.house === 2 && [2, 5].includes(mangal.rashiIndex)) ||
      (mangal.house === 12 && [1, 6].includes(mangal.rashiIndex)) ||
      (mangal.house === 4 && [0, 7].includes(mangal.rashiIndex)) ||
      (mangal.house === 7 && [9, 3].includes(mangal.rashiIndex)) ||
      guru.house === mangal.house;
    const isCancelled = m.present && isCancelBySign;
    result[manglikIdx] = {
      ...m,
      titleEn: 'Mangal Dosha (Kuja Dosha)',
      cancelled: isCancelled,
      statusType: !m.present ? 'absent' : isCancelled ? 'cancelled' : 'full',
      statusLabelEn: !m.present ? 'Absent' : isCancelled ? 'Cancelled / Mitigated' : 'Present',
      exceptionsOrCancellationsHi: m.present
        ? isCancelBySign
          ? 'स्वराशि/उच्च या शुभ गुरु के प्रभाव अथवा विशेष भाव परिहार नियम से मंगल दोष का तीव्र प्रभाव स्वतः शांत/परिहार हो रहा है।'
          : 'विवाह मिलान के समय वर-वधू की कुंडली में सप्तम भाव, सप्तमेश और दोनों कुंडलियों में मंगल-शनि संतुलन देखना आवश्यक है।'
        : 'लग्न व चंद्र कुंडली के प्रमुख दोष स्थानों में मंगल नहीं हैं।',
      exceptionsOrCancellationsEn: m.present
        ? isCancelBySign
          ? 'Own/exalted Mars or benefic Jupiter association/house-exception neutralizes harsh Kuja Dosha.'
          : 'Compare 7th house/lord and Mars-Saturn balance across both charts during compatibility matching.'
        : 'Mars is absent from Lagna Manglik houses.',
    };
  }

  // Neech Bhang Raj Yoga
  const debilitated = planets.filter((p) => p.dignity === 'नीच');
  const neechBhangDetails: string[] = [];
  const neechBhangDetailsEn: string[] = [];
  const nbPlanets = new Set<string>();
  const nbHouses = new Set<number>();
  for (const dp of debilitated) {
    const signLord = getP(RASHI_META[dp.rashiIndex].lordId);
    const exaltLordSign = EXALT[dp.id];
    const exaltSignLord = exaltLordSign !== undefined ? getP(RASHI_META[exaltLordSign].lordId) : null;
    const cancelledByKendra =
      [1, 4, 7, 10].includes(signLord.house) ||
      signLord.rashiIndex === dp.rashiIndex ||
      (exaltSignLord !== null && [1, 4, 7, 10].includes(exaltSignLord.house));
    if (cancelledByKendra) {
      neechBhangDetails.push(`${dp.nameHi} (नीच राशि ${dp.rashiNameHi}) का स्वामी ${signLord.nameHi} केंद्र/युति में होने से नीच भंग हो रहा है`);
      neechBhangDetailsEn.push(`${dp.nameEn} (debilitated in ${RASHI_META[dp.rashiIndex].nameEn}) gains Neech Bhang via ${signLord.nameEn}`);
      nbPlanets.add(dp.id);
      nbPlanets.add(signLord.id);
      nbHouses.add(dp.house);
    }
  }
  result.push({
    id: 'neech-bhang-rajyog',
    titleHi: 'नीच भंग राजयोग',
    titleEn: 'Neech Bhang Raj Yoga',
    category: 'राजयोग',
    present: neechBhangDetails.length > 0,
    statusType: neechBhangDetails.length > 0 ? 'full' : debilitated.length > 0 ? 'partial' : 'absent',
    statusLabelHi: neechBhangDetails.length > 0 ? 'नीच भंग राजयोग उपस्थित' : 'अनुपस्थित',
    statusLabelEn: neechBhangDetails.length > 0 ? 'Present (Cancellation Raj Yoga)' : 'Absent',
    severityOrStrengthHi: neechBhangDetails.length > 0 ? 'संघर्ष के बाद उच्च शिखर' : 'सामान्य',
    severityOrStrengthEn: neechBhangDetails.length > 0 ? 'Rise After Struggles' : 'Not Formed',
    explanationHi: neechBhangDetails.length > 0
      ? `${neechBhangDetails.join(' तथा ')}। यह योग प्रारंभिक संघर्ष के बाद अचानक बड़ी उन्नति और असाधारण सफलता देता है।`
      : debilitated.length > 0
        ? `${debilitated.map((d) => d.nameHi).join(', ')} नीच राशि में हैं किंतु पारंपरिक नीच-भंग शर्त आंशिक/अपूर्ण है।`
        : 'कुंडली में कोई भी ग्रह नीच राशि में नहीं है।',
    explanationEn: neechBhangDetails.length > 0
      ? `${neechBhangDetailsEn.join('; ')}. Debilitation cancels into resilience and remarkable later-stage achievement.`
      : debilitated.length > 0
        ? `${debilitated.map((d) => d.nameEn).join(', ')} is debilitated without full Kendra/exaltation lord cancellation.`
        : 'No planet is placed in its debilitation sign.',
    remedyOrGuidanceHi: neechBhangDetails.length > 0
      ? 'अनुभव बढ़ने के साथ-साथ यह ग्रह अत्यंत मजबूत परिणाम देता है; धैर्य बनाए रखें।'
      : 'ग्रहों की मूल राशि स्थिति संतुलित है।',
    remedyOrGuidanceEn: neechBhangDetails.length > 0
      ? 'Maturity and persistence unlock strong positive turnarounds from this planet.'
      : 'Planetary signs remain free of debilitation.',
    involvedPlanets: Array.from(nbPlanets),
    involvedHouses: Array.from(nbHouses),
  });

  // Dharma-Karmadhipati Yoga (9th & 10th lords conjunct, aspecting or exchanging)
  const h9 = houses[8];
  const h10 = houses[9];
  const l9 = getP(h9.lordId);
  const l10 = getP(h10.lordId);
  const dkConjunct = l9.id !== l10.id && l9.house === l10.house;
  const dkExchange = l9.id !== l10.id && l9.house === 10 && l10.house === 9;
  const dkAspect = l9.id !== l10.id && Math.abs(l9.house - l10.house) === 6;
  const hasDharmaKarma = dkConjunct || dkExchange || dkAspect;
  result.push({
    id: 'dharma-karmadhipati',
    titleHi: 'धर्म-कर्माधिपति राजयोग',
    titleEn: 'Dharma-Karmadhipati Raj Yoga',
    category: 'राजयोग',
    present: hasDharmaKarma,
    statusType: hasDharmaKarma ? 'full' : 'absent',
    statusLabelHi: hasDharmaKarma ? 'प्रमुख राजयोग उपस्थित' : 'अनुपस्थित',
    statusLabelEn: hasDharmaKarma ? 'Present' : 'Absent',
    severityOrStrengthHi: hasDharmaKarma ? 'अत्यंत श्रेष्ठ' : 'सामान्य',
    severityOrStrengthEn: hasDharmaKarma ? 'Supreme Career & Fortune' : 'Not Formed',
    explanationHi: hasDharmaKarma
      ? `नवमेश (${l9.nameHi}) और दशमेश (${l10.nameHi}) के मध्य ${dkExchange ? 'परिवर्तन' : dkConjunct ? 'युति' : 'समसप्तक दृष्टि'} संबंध है। यह भाग्य और कर्म का सर्वोच्च संगम है।`
      : `नवमेश ${l9.nameHi} (${l9.house}वें) व दशमेश ${l10.nameHi} (${l10.house}वें) स्वतंत्र रूप से फल दे रहे हैं।`,
    explanationEn: hasDharmaKarma
      ? `9th lord (${l9.nameEn}) and 10th lord (${l10.nameEn}) form a ${dkExchange ? 'sign exchange' : dkConjunct ? 'conjunction' : 'mutual aspect'}, uniting fortune and career.`
      : `9th lord ${l9.nameEn} (H${l9.house}) and 10th lord ${l10.nameEn} (H${l10.house}) operate independently.`,
    remedyOrGuidanceHi: hasDharmaKarma
      ? 'नौकरी, प्रशासन, नेतृत्व या प्रतिष्ठा से जुड़े क्षेत्रों में भाग्य का विशेष सहयोग मिलता है।'
      : '9वें व 10वें भाव के स्वामियों की दशा में अलग-अलग उन्नति के अवसर आते हैं।',
    remedyOrGuidanceEn: hasDharmaKarma
      ? 'Ethical leadership, administration, and long-term career ambition are strongly favored.'
      : '9th and 10th lord periods bring independent fortune and career milestones.',
    involvedPlanets: hasDharmaKarma ? [l9.id, l10.id] : [],
    involvedHouses: hasDharmaKarma ? Array.from(new Set([l9.house, l10.house])) : [],
  });

  // Lakshmi Yoga (9th lord strong in Kendra/Trikona/Own/MoolTrikona/Exalt & Venus strong)
  const hasLakshmiYoga =
    ['उच्च', 'मूलत्रिकोण', 'स्वराशि'].includes(l9.dignity) &&
    [1, 4, 5, 7, 9, 10].includes(l9.house) &&
    ['उच्च', 'मूलत्रिकोण', 'स्वराशि', 'मित्र राशि'].includes(shukra.dignity);
  result.push({
    id: 'lakshmi-yoga',
    titleHi: 'लक्ष्मी योग',
    titleEn: 'Lakshmi Yoga',
    category: 'शुभ योग',
    present: hasLakshmiYoga,
    statusType: hasLakshmiYoga ? 'full' : 'absent',
    statusLabelHi: hasLakshmiYoga ? 'लक्ष्मी योग उपस्थित' : 'आंशिक/अनुपस्थित',
    statusLabelEn: hasLakshmiYoga ? 'Present' : 'Absent / Partial',
    severityOrStrengthHi: hasLakshmiYoga ? 'धन एवं वैभव कारक' : 'सामान्य',
    severityOrStrengthEn: hasLakshmiYoga ? 'Abundance & Grace' : 'Not Formed',
    explanationHi: hasLakshmiYoga
      ? `नवमेश ${l9.nameHi} शुभ केंद्र/त्रिकोण में स्व/उच्च राशि में हैं तथा शुक्र (${shukra.rashiNameHi}) भी बली हैं। यह दीर्घकालीन समृद्धि व ऐश्वर्य का संकेत है।`
      : `धन व भाग्य के लिए नवमेश ${l9.nameHi} (${l9.dignity}) और शुक्र (${shukra.dignity}) के बल का विश्लेषण किया जाता है।`,
    explanationEn: hasLakshmiYoga
      ? `Strong 9th lord ${l9.nameEn} in Kendra/Trikona paired with dignified Venus (${VARGA_DIGNITY_EN[shukra.dignity]}) creates Lakshmi Yoga for prosperity and refinement.`
      : `Evaluated via 9th lord ${l9.nameEn} (${VARGA_DIGNITY_EN[l9.dignity]}) and Venus (${VARGA_DIGNITY_EN[shukra.dignity]}).`,
    remedyOrGuidanceHi: 'सद्व्यवहार, दान और शुक्रवार के शुभ संकल्पों से आर्थिक स्थिरता बढ़ती है।',
    remedyOrGuidanceEn: 'Generosity, integrity, and steady financial habits sustain prosperity.',
    involvedPlanets: hasLakshmiYoga ? Array.from(new Set([l9.id, 'Shukra'])) : [],
    involvedHouses: hasLakshmiYoga ? Array.from(new Set([l9.house, shukra.house])) : [],
  });

  // Parivartan Yoga (Mutual sign exchange between any two planets)
  const parivartans: string[] = [];
  const parivartanEn: string[] = [];
  const pvPlanets = new Set<string>();
  const pvHouses = new Set<number>();
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const a = planets[i];
      const b = planets[j];
      if (a.id === 'Rahu' || a.id === 'Ketu' || b.id === 'Rahu' || b.id === 'Ketu') continue;
      if (OWN[a.id].includes(b.rashiIndex) && OWN[b.id].includes(a.rashiIndex)) {
        parivartans.push(`${a.nameHi} (${a.house}वाँ) ↔ ${b.nameHi} (${b.house}वाँ)`);
        parivartanEn.push(`${a.nameEn} (H${a.house}) ↔ ${b.nameEn} (H${b.house})`);
        pvPlanets.add(a.id);
        pvPlanets.add(b.id);
        pvHouses.add(a.house);
        pvHouses.add(b.house);
      }
    }
  }
  result.push({
    id: 'parivartan-yoga',
    titleHi: 'राशि परिवर्तन योग',
    titleEn: 'Parivartan Yoga (Mutual Exchange)',
    category: 'शुभ योग',
    present: parivartans.length > 0,
    statusType: parivartans.length > 0 ? 'full' : 'absent',
    statusLabelHi: parivartans.length > 0 ? 'परिवर्तन योग उपस्थित' : 'अनुपस्थित',
    statusLabelEn: parivartans.length > 0 ? 'Present' : 'Absent',
    severityOrStrengthHi: parivartans.length > 0 ? 'अत्यंत प्रभावशाली' : 'सामान्य',
    severityOrStrengthEn: parivartans.length > 0 ? 'Highly Potent' : 'Not Formed',
    explanationHi: parivartans.length > 0
      ? `आपकी कुंडली में ${parivartans.join(', ')} के मध्य राशि विनिमय हो रहा है। दोनों भाव अपने-अपने फल अत्यंत मजबूती से देते हैं।`
      : 'किन्हीं दो ग्रहों के बीच परस्पर स्वराशि विनिमय नहीं है।',
    explanationEn: parivartans.length > 0
      ? `Mutual sign exchange (${parivartanEn.join(', ')}) empowers both houses like own-sign strength.`
      : 'No mutual sign exchange between planets.',
    remedyOrGuidanceHi: parivartans.length > 0
      ? 'इन दोनों ग्रहों की दशा/अंतर्दशा जीवन में महत्वपूर्ण मोड़ लेकर आती है।'
      : 'ग्रह अपने भाव के अनुसार नियमित फल देते हैं।',
    remedyOrGuidanceEn: parivartans.length > 0
      ? 'Dashas involving the exchanging planets often trigger decisive turning points.'
      : 'Planets express results directly through their placed signs.',
    involvedPlanets: Array.from(pvPlanets),
    involvedHouses: Array.from(pvHouses),
  });

  // Kemadruma Yoga + Cancellation Check
  const adj2 = ((chandra.rashiIndex + 1) % 12);
  const adj12 = ((chandra.rashiIndex + 11) % 12);
  const hasAdjPlanets = planets.some(
    (p) => p.id !== 'Chandra' && p.id !== 'Surya' && p.id !== 'Rahu' && p.id !== 'Ketu' &&
      (p.rashiIndex === adj2 || p.rashiIndex === adj12)
  );
  const moonInKendraFromLagna = [1, 4, 7, 10].includes(chandra.house);
  const kemadrumaRaw = !hasAdjPlanets;
  const kemadrumaCancelled = kemadrumaRaw && (moonInKendraFromLagna || planets.some((p) => p.id !== 'Chandra' && p.id !== 'Rahu' && p.id !== 'Ketu' && p.rashiIndex === chandra.rashiIndex));
  result.push({
    id: 'kemadruma-yoga',
    titleHi: 'केमद्रुम योग (चंद्र परीक्षण)',
    titleEn: 'Kemadruma Yoga & Cancellation',
    category: 'अन्य योग',
    present: kemadrumaRaw,
    cancelled: kemadrumaCancelled,
    statusType: !kemadrumaRaw ? 'absent' : kemadrumaCancelled ? 'cancelled' : 'full',
    statusLabelHi: !kemadrumaRaw
      ? 'अनुपस्थित (चंद्र सुरक्षित)'
      : kemadrumaCancelled
        ? 'उपस्थित किंतु भंग (Cancelled)'
        : 'केमद्रुम योग उपस्थित',
    statusLabelEn: !kemadrumaRaw ? 'Absent (Moon Supported)' : kemadrumaCancelled ? 'Cancelled' : 'Present',
    severityOrStrengthHi: !kemadrumaRaw || kemadrumaCancelled ? 'सामान्य / भंग' : 'मनोबल हेतु उपाय योग्य',
    severityOrStrengthEn: !kemadrumaRaw || kemadrumaCancelled ? 'Neutralized / Safe' : 'Mindfulness Advisable',
    explanationHi: !kemadrumaRaw
      ? 'चंद्रमा के 2रे या 12वें भाव में ग्रह स्थित हैं, अतः केमद्रुम योग नहीं बन रहा।'
      : kemadrumaCancelled
        ? 'चंद्र के अगल-बगल ग्रह न होने के बावजूद केंद्र स्थिति/युति के कारण केमद्रुम भंग हो रहा है।'
        : 'चंद्र से द्वितीय व द्वादश भाव खाली होने से कभी-कभी एकाकीपन या मानसिक अस्थिरता महसूस हो सकती है।',
    explanationEn: !kemadrumaRaw
      ? 'Planets flank the Moon in 2nd/12th signs, so Kemadruma Yoga does not form.'
      : kemadrumaCancelled
        ? 'Adjacent signs from Moon are empty, but Kendra placement or conjunction cancels Kemadruma.'
        : 'Empty 2nd and 12th signs from Moon can bring occasional emotional solitude unless balanced.',
    remedyOrGuidanceHi: 'सोमवार को शिव अभिषेक, ध्यान और सकारात्मक संगति मानसिक शक्ति को प्रबल बनाती है।',
    remedyOrGuidanceEn: 'Meditation, supportive company, and Monday mindfulness calm lunar fluctuations.',
    exceptionsOrCancellationsHi: kemadrumaCancelled ? 'केंद्र में चंद्र या युति द्वारा केमद्रुम भंग सिद्ध होता है।' : undefined,
    exceptionsOrCancellationsEn: kemadrumaCancelled ? 'Cancelled via Moon in Kendra or planetary conjunction.' : undefined,
    involvedPlanets: ['Chandra'],
    involvedHouses: [chandra.house],
  });

  // Pitra Dosha (Sun or 9th house/lord afflicted by Rahu/Ketu/Saturn)
  const pitraPresent =
    surya.rashiIndex === rahu.rashiIndex ||
    surya.rashiIndex === ketu.rashiIndex ||
    surya.rashiIndex === shani.rashiIndex ||
    [rahu.house, ketu.house].includes(9);
  result.push({
    id: 'pitra-dosha',
    titleHi: 'पितृ दोष परीक्षण',
    titleEn: 'Pitra Dosha Check',
    category: 'दोष',
    present: pitraPresent,
    statusType: pitraPresent ? 'full' : 'absent',
    statusLabelHi: pitraPresent ? 'पितृ दोष संकेत उपस्थित' : 'दोष अनुपस्थित',
    statusLabelEn: pitraPresent ? 'Present (Indication)' : 'Absent',
    severityOrStrengthHi: pitraPresent ? 'सामान्य से मध्यम' : 'शुभ',
    severityOrStrengthEn: pitraPresent ? 'Mild to Moderate' : 'Clear',
    explanationHi: pitraPresent
      ? 'सूर्य अथवा नवम भाव पर राहु/केतु/शनि के प्रभाव से पितृ-ऋण या पारिवारिक कार्य-विलंब के संकेत मिलते हैं।'
      : 'सूर्य व नवम भाव राहु-केतु युति से मुक्त हैं, अतः पितृ दोष नहीं बन रहा।',
    explanationEn: pitraPresent
      ? 'Affliction to the Sun or 9th house by Rahu/Ketu/Saturn indicates ancestral karmic attention.'
      : 'Sun and 9th house are free from nodal/Saturn eclipse combinations.',
    remedyOrGuidanceHi: pitraPresent
      ? 'अमावस्या पर दान, पितृ तर्पण, सूर्य को अर्घ्य और बड़ों का सम्मान करने से यह प्रभाव शांत होता है।'
      : 'सूर्य को नियमित जल अर्पण सदैव लाभकारी रहता है।',
    remedyOrGuidanceEn: pitraPresent
      ? 'Respect for elders, Amavasya charity, and morning Sun water offerings harmonize this factor.'
      : 'Morning Sun gratitude continues to keep ancestral blessings strong.',
    involvedPlanets: pitraPresent ? ['Surya', 'Rahu', 'Shani'] : ['Surya'],
    involvedHouses: [surya.house, 9],
  });

  // Grahan Dosha (Sun or Moon with Rahu or Ketu)
  const sunGrahan = surya.rashiIndex === rahu.rashiIndex || surya.rashiIndex === ketu.rashiIndex;
  const moonGrahan = chandra.rashiIndex === rahu.rashiIndex || chandra.rashiIndex === ketu.rashiIndex;
  result.push({
    id: 'grahan-dosha',
    titleHi: 'ग्रहण योग परीक्षण (सूर्य/चंद्र)',
    titleEn: 'Grahan Dosha (Eclipse Check)',
    category: 'दोष',
    present: sunGrahan || moonGrahan,
    statusType: sunGrahan || moonGrahan ? 'full' : 'absent',
    statusLabelHi: sunGrahan || moonGrahan ? 'ग्रहण योग उपस्थित' : 'अनुपस्थित',
    statusLabelEn: sunGrahan || moonGrahan ? 'Present' : 'Absent',
    severityOrStrengthHi: sunGrahan || moonGrahan ? 'ध्यान देने योग्य' : 'शुभ',
    severityOrStrengthEn: sunGrahan || moonGrahan ? 'Needs Awareness' : 'Clear',
    explanationHi: sunGrahan || moonGrahan
      ? `${sunGrahan ? 'सूर्य ' : ''}${sunGrahan && moonGrahan ? 'एवं ' : ''}${moonGrahan ? 'चंद्र ' : ''}राहु या केतु के साथ एक ही राशि में हैं। इससे आत्मविश्वास या मन में उतार-चढ़ाव आ सकता है।`
      : 'सूर्य व चंद्र दोनों राहु-केतु युति से पूर्णतः मुक्त हैं।',
    explanationEn: sunGrahan || moonGrahan
      ? `${sunGrahan ? 'Sun ' : ''}${sunGrahan && moonGrahan ? 'and ' : ''}${moonGrahan ? 'Moon ' : ''}share a sign with Rahu or Ketu, creating eclipse sensitivity.`
      : 'Both Sun and Moon are completely free of Rahu/Ketu conjunction.',
    remedyOrGuidanceHi: 'गायत्री मंत्र जप व महामृत्युंजय स्मरण से मानसिक स्पष्टता बढ़ती है।',
    remedyOrGuidanceEn: 'Gayatri mantra and calm breathing maintain mental clarity.',
    involvedPlanets: [
      ...(sunGrahan ? ['Surya'] : []),
      ...(moonGrahan ? ['Chandra'] : []),
    ],
  });

  // Shrapit Dosha (Saturn + Rahu conjunct)
  const shrapit = shani.rashiIndex === rahu.rashiIndex;
  result.push({
    id: 'shrapit-dosha',
    titleHi: 'शापित योग परीक्षण (शनि+राहु)',
    titleEn: 'Shrapit Dosha (Saturn-Rahu)',
    category: 'दोष',
    present: shrapit,
    statusType: shrapit ? 'full' : 'absent',
    statusLabelHi: shrapit ? `${shani.house}वें भाव में उपस्थित` : 'अनुपस्थित',
    statusLabelEn: shrapit ? `Present (House ${shani.house})` : 'Absent',
    severityOrStrengthHi: shrapit ? 'धैर्य व सेवा से शांत' : 'शुभ',
    severityOrStrengthEn: shrapit ? 'Patience & Service Remedy' : 'Clear',
    explanationHi: shrapit
      ? `शनि और राहु एक साथ ${shani.rashiNameHi} (${shani.house}वाँ भाव) में हैं। परिश्रम के परिणाम मिलने में विलंब हो सकता है, परंतु स्थायी मेहनत सफलता दिलाती है।`
      : 'शनि व राहु की युति कुंडली में नहीं बन रही।',
    explanationEn: shrapit
      ? `Saturn and Rahu conjoin in ${RASHI_META[shani.rashiIndex].nameEn} (house ${shani.house}), testing patience before yielding solid outcomes.`
      : 'Saturn and Rahu do not occupy the same sign.',
    remedyOrGuidanceHi: 'हनुमान चालीसा पाठ, शनिवार को छाया-दान व अनुशासित दिनचर्या श्रेष्ठ उपाय हैं।',
    remedyOrGuidanceEn: 'Consistent discipline, ethical service, and Saturday Hanuman Chalisa harmonize this combination.',
    involvedPlanets: shrapit ? ['Shani', 'Rahu'] : [],
    involvedHouses: shrapit ? [shani.house] : [],
  });

  return result;
}

/**
 * Generates the complete 19-Chapter Personalized Life Prediction Book
 * anchored 100% in the calculated D1, Vargas, Yogas, Shadbala, Ashtakvarga & Dashas.
 */
export function buildLifePredictionBook(kundli: KundliResult): BookChapter[] {
  const { ascendant, planets, houses, yogasAndDoshas, currentMahadasha, currentAntardasha, ashtakvarga, specialCharts } = kundli;
  const getP = (id: GrahaId) => planets.find((p) => p.id === id)!;
  const getH = (n: number) => houses[n - 1];
  const getSav = (n: number) => ashtakvarga.sarvashtakvargaHouses.find((s) => s.houseNumber === n)?.totalBindus ?? 28;
  const activeYogas = yogasAndDoshas.filter((y) => y.present).map((y) => y.titleHi);
  const currentDashaStr = currentMahadasha
    ? `${currentMahadasha.lordNameHi} महादशा (${currentMahadasha.startDate} – ${currentMahadasha.endDate})${currentAntardasha ? ` / ${currentAntardasha.lordNameHi} अंतर्दशा` : ''}`
    : 'नियमित दशा चक्र';

  const chSpecs: {
    num: number;
    hi: string;
    en: string;
    sub: string;
    houseNums: number[];
    planetIds: GrahaId[];
    vargas: string[];
    remedy: string;
    focusHi: (ctx: { hList: HouseAnalysis[]; pList: PlanetPosition[]; savAvg: number }) => string;
    focusEn: (ctx: { hList: HouseAnalysis[]; pList: PlanetPosition[]; savAvg: number }) => string;
  }[] = [
    {
      num: 1, hi: 'व्यक्तित्व एवं स्वभाव', en: 'Personality and Nature', sub: 'लग्न, लग्नेश और चंद्र स्थिति',
      houseNums: [1], planetIds: ['Surya', 'Chandra'], vargas: ['D1', 'D9'],
      remedy: 'प्रातः सूर्योदय के समय सूर्य को अर्घ्य दें और लग्नेश के दिन सकारात्मक संकल्प लें।',
      focusHi: ({ hList }) => `आपका जन्म ${ascendant.rashiNameHi} लग्न (${ascendant.nakshatraNameHi} नक्षत्र, चरण ${ascendant.pada}) में हुआ है। लग्नेश ${hList[0].lordNameHi} ${hList[0].lordPlacedHouse}वें भाव में हैं, जो आपके स्वभाव को व्यवहारिक, आत्मविश्वासी और लक्ष्य-केंद्रित बनाते हैं। चंद्रमा ${kundli.moonSignInfo.rashiNameHi} राशि में भावनात्मक गहराई प्रदान करते हैं।`,
      focusEn: ({ hList }) => `Born with ${ascendant.rashiNameHi} Ascendant (${ascendant.nakshatraNameHi} Pada ${ascendant.pada}), your Lagna Lord sits in house ${hList[0].lordPlacedHouse}, shaping your core personality, resilience, and outlook.`,
    },
    {
      num: 2, hi: 'शारीरिक गठन एवं स्वास्थ्य प्रवृत्तियाँ', en: 'Physical Appearance and Health Tendencies', sub: 'प्रथम, षष्ठ व अष्टम भाव संकेत',
      houseNums: [1, 6, 8], planetIds: ['Surya', 'Mangal', 'Shani'], vargas: ['D1', 'D6', 'D27', 'D30'],
      remedy: 'नियमित प्राणायाम, सात्विक आहार व समयबद्ध दिनचर्या अपनाएँ। (ज्योतिषीय संकेत चिकित्सा सलाह का विकल्प नहीं हैं।)',
      focusHi: ({ savAvg }) => `लग्न, षष्ठ (रोग-प्रतिरोध) और अष्टम भाव में सर्वाष्टकवर्ग औसत ${savAvg} बिंदु जीवन शक्ति व सहनशीलता को दर्शाता है। सूर्य व लग्नेश का बल पारंपरिक रूप से प्राण-ऊर्जा और पाचन/कफ-पित्त संतुलन का प्रमुख संकेतक है।`,
      focusEn: ({ savAvg }) => `Houses 1, 6, and 8 carry an average Sarvashtakvarga score of ${savAvg} bindus, indicating traditional vitality indicators. Balanced sleep and diet support natural planetary rhythm.`,
    },
    {
      num: 3, hi: 'शिक्षा, बुद्धि एवं कौशल', en: 'Education and Intelligence', sub: 'चतुर्थ, पंचम व नवम भाव (D24)',
      houseNums: [4, 5, 9], planetIds: ['Budha', 'Guru'], vargas: ['D1', 'D24'],
      remedy: 'बुधवार को गणेश वंदना और विद्या-दान शिक्षा में एकाग्रता बढ़ाते हैं।',
      focusHi: ({ pList }) => `बुद्धि और विद्या के कारक ${pList.map((p) => `${p.nameHi} (${p.house}वें, ${p.dignity})`).join(' व ')} आपकी विश्लेषण क्षमता, स्मरण शक्ति और उच्च अध्ययन (D24 चतुर्विंशांश) की दिशा तय करते हैं।`,
      focusEn: ({ pList }) => `Mercury and Jupiter (${pList.map((p) => `${p.nameEn} in H${p.house}`).join(', ')}) govern analytical thinking, degrees, and D24 academic mastery.`,
    },
    {
      num: 4, hi: 'करियर, नौकरी एवं कार्यक्षेत्र', en: 'Career and Profession', sub: 'दशम व षष्ठ भाव (D10 दशमांश)',
      houseNums: [10, 6], planetIds: ['Surya', 'Shani', 'Budha'], vargas: ['D1', 'D10'],
      remedy: 'शनिवार को कर्मनिष्ठा के साथ श्रमजीवियों का सम्मान और आदित्य हृदय स्तोत्र का पाठ शुभ है।',
      focusHi: ({ hList }) => `दशमेश ${hList[0].lordNameHi} की ${hList[0].lordPlacedHouse}वें भाव में स्थिति और D10 दशमांश कुंडली प्रशासन, तकनीक, प्रबंधन या विशेषज्ञ सेवाओं में प्रगति के संकेत देती है।`,
      focusEn: ({ hList }) => `10th lord in house ${hList[0].lordPlacedHouse} together with D10 Dashamsha indicates clear career momentum, institutional authority, and steady promotion phases.`,
    },
    {
      num: 5, hi: 'व्यापार बनाम नौकरी विश्लेषण', en: 'Business and Employment', sub: 'सप्तम, दशम व एकादश भाव',
      houseNums: [7, 10, 11], planetIds: ['Budha', 'Shukra', 'Shani'], vargas: ['D1', 'D10'],
      remedy: 'साझेदारी में स्पष्ट अनुबंध रखें और बुधवार को हरियाली या गो-सेवा करें।',
      focusHi: ({ hList }) => `सप्तम (व्यापार/साझेदारी) में ${hList[0].signNameHi} राशि व एकादश लाभ भाव का समन्वय दर्शाता है कि व्यवस्थित रणनीति से नौकरी के साथ-साथ स्वतंत्र परामर्श या व्यवसाय में भी सफलता संभव है।`,
      focusEn: () => `7th, 10th, and 11th house connections help weigh independent enterprise vs structured corporate/government employment.`,
    },
    {
      num: 6, hi: 'धन, संचय एवं आर्थिक वृद्धि', en: 'Money, Wealth and Financial Growth', sub: 'द्वितीय, एकादश व D2 होरा',
      houseNums: [2, 11, 5, 9], planetIds: ['Guru', 'Shukra'], vargas: ['D1', 'D2'],
      remedy: 'गुरुवार को हल्दी तिलक व किसी जरूरतमंद विद्यार्थी की सहायता आर्थिक प्रवाह बढ़ाती है।',
      focusHi: ({ savAvg }) => `धन भाव (2) व लाभ भाव (11) का औसत अष्टकवर्ग बल ${savAvg} बिंदु है। बृहस्पति व शुक्र की स्थिति दीर्घकालीन बचत, अचल निवेश और आय स्रोतों के विस्तार को दर्शाती है।`,
      focusEn: ({ savAvg }) => `Houses 2, 11, 5, and 9 hold an average SAV of ${savAvg} bindus, revealing compound savings potential through D2 Hora strength.`,
    },
    {
      num: 7, hi: 'विवाह एवं दांपत्य जीवन', en: 'Marriage and Married Life', sub: 'सप्तम भाव, शुक्र/गुरु व D9 नवांश',
      houseNums: [7, 2], planetIds: ['Shukra', 'Guru', 'Mangal'], vargas: ['D1', 'D9'],
      remedy: 'शुक्रवार को सुगंधित पुष्प अर्पण व दांपत्य संवाद में धैर्य संबंधों को मधुर बनाता है।',
      focusHi: ({ hList }) => `सप्तमेश ${hList[0].lordNameHi} की ${hList[0].lordPlacedHouse}वें भाव में स्थिति तथा नवांश (D9) में जीवनसाथी भाव की मर्यादा विवाह के समय, जीवनसाथी के स्वभाव और दांपत्य सामंजस्य को स्पष्ट करती है।`,
      focusEn: ({ hList }) => `7th lord in house ${hList[0].lordPlacedHouse} evaluated alongside D9 Navamsha clarifies marriage timing, partner harmony, and mutual respect.`,
    },
    {
      num: 8, hi: 'प्रेम एवं भावनात्मक संबंध', en: 'Love and Relationships', sub: 'पंचम व सप्तम भाव संयोग',
      houseNums: [5, 7], planetIds: ['Chandra', 'Shukra'], vargas: ['D1', 'D9'],
      remedy: 'चंद्र व शुक्र की प्रसन्नता हेतु मधुर वाणी व निष्कपट विश्वास बनाए रखें।',
      focusHi: () => `पंचम भाव व शुक्र-चंद्र की स्थिति प्रेम संबंधों में संवेदनशीलता, रचनात्मक जुड़ाव और विश्वास की गहराई दर्शाती है।`,
      focusEn: () => `House 5, Moon, and Venus reflect romantic expression, emotional loyalty, and relationship alignment.`,
    },
    {
      num: 9, hi: 'संतान एवं पारिवारिक जीवन', en: 'Children and Family', sub: 'द्वितीय, चतुर्थ व पंचम भाव (D7)',
      houseNums: [2, 4, 5], planetIds: ['Guru', 'Chandra'], vargas: ['D1', 'D7'],
      remedy: 'गुरु का सम्मान और परिवार के बुजुर्गों का आशीर्वाद वंश व गृह सुख को बढ़ाता है।',
      focusHi: () => `द्वितीय कुटुंब, चतुर्थ गृह तथा पंचम संतान भाव (सप्तांश D7 सहित) पारिवारिक स्नेह, संतान की उन्नति और पारिवारिक संस्कारों की भूमिका बताते हैं।`,
      focusEn: () => `Houses 2, 4, and 5 plus Saptamsha D7 reveal family harmony, parental bond, and children's milestones.`,
    },
    {
      num: 10, hi: 'भूमि, भवन एवं वाहन सुख', en: 'Property and Vehicles', sub: 'चतुर्थ भाव व D4 चतुर्थांश',
      houseNums: [4, 11], planetIds: ['Mangal', 'Shukra', 'Chandra'], vargas: ['D1', 'D4', 'D16'],
      remedy: 'मंगलवार को भूमि पूजन/दान व घर में स्वच्छता-सूर्यप्रकाश संपत्ति योग मजबूत करते हैं।',
      focusHi: () => `चतुर्थ भाव, मंगल (भूमि कारक) व शुक्र (वाहन कारक) तथा D4 चतुर्थांश चार्ट स्वयं के घर, जमीन व वाहन प्राप्ति के स्पष्ट चरण बताते हैं।`,
      focusEn: () => `House 4, Mars, Venus, and D4 Chaturthamsha point to real-estate acquisition and vehicle comforts.`,
    },
    {
      num: 11, hi: 'विदेश यात्रा एवं दूरस्थ निवास', en: 'Foreign Travel and Settlement', sub: 'नवम, द्वादश व सप्तम भाव',
      houseNums: [9, 12, 7], planetIds: ['Rahu', 'Chandra', 'Shani'], vargas: ['D1', 'D9', 'D10'],
      remedy: 'यात्रा से पूर्व कुलदेवता/इष्ट स्मरण व राहु शांति का ध्यान रखें।',
      focusHi: () => `द्वादश (विदेश), नवम (लंबी यात्रा) तथा राहु-चंद्र का प्रभाव अंतर्राष्ट्रीय शिक्षा, विदेशी प्रोजेक्ट या घर से दूर बसने की संभावनाएँ दर्शाता है।`,
      focusEn: () => `Houses 9 and 12 with Rahu/Moon indicators govern international travel, remote work, and overseas residence.`,
    },
    {
      num: 12, hi: 'अध्यात्म, धर्म एवं साधना', en: 'Spirituality and Religion', sub: 'नवम, द्वादश व केतु (D20)',
      houseNums: [9, 12, 5], planetIds: ['Guru', 'Ketu'], vargas: ['D1', 'D20'],
      remedy: 'प्रतिदिन 10–15 मिनट ध्यान, मंत्र जप और स्वाध्याय आंतरिक शांति प्रदान करता है।',
      focusHi: () => `नवम, द्वादश व D20 विंशांश चार्ट में गुरु और केतु आपकी आध्यात्मिक जिज्ञासा, तीर्थ यात्रा और इष्ट कृपा को दिशा देते हैं।`,
      focusEn: () => `Houses 9 & 12, Jupiter, Ketu, and D20 Vimshamsha reveal spiritual depth, meditation, and intuitive grace.`,
    },
    {
      num: 13, hi: 'मित्र, नेटवर्क एवं सामाजिक जीवन', en: 'Friends and Social Life', sub: 'तृतीय व एकादश भाव',
      houseNums: [3, 11], planetIds: ['Budha', 'Shani'], vargas: ['D1', 'D3'],
      remedy: 'सहयोगियों के प्रति पारदर्शिता और विनम्र संवाद सामाजिक प्रतिष्ठा को बढ़ाते हैं।',
      focusHi: () => `एकादश (मित्र व नेटवर्क) तथा तृतीय (पराक्रम/संवाद) भाव से ज्ञात होता है कि किस प्रकार के मित्र व बड़े संगठन आपके जीवन में सहायक बनेंगे।`,
      focusEn: () => `Houses 3 and 11 describe social circles, elder support, and community recognition.`,
    },
    {
      num: 14, hi: 'जीवन की चुनौतियाँ एवं बाधाएँ', en: 'Challenges and Obstacles', sub: 'षष्ठ, अष्टम, द्वादश भाव व दोष समीक्षा',
      houseNums: [6, 8, 12], planetIds: ['Shani', 'Rahu', 'Ketu'], vargas: ['D1', 'D30'],
      remedy: 'शनि व राहु से जुड़े कर्मों में धैर्य, समय पालन और नियमित दान अवरोध कम करते हैं।',
      focusHi: () => `त्रिक भाव (6, 8, 12) व D30 त्रिशांश हमें सिखाते हैं कि किन समय-चक्रों में अधिक धैर्य और सतर्क वित्तीय-संबंधी निर्णय रखने चाहिए।`,
      focusEn: () => `Dusthana houses (6, 8, 12) and D30 highlight stress-test intervals and practical safeguards.`,
    },
    {
      num: 15, hi: 'राजयोग, धनयोग एवं विशेष वरदान', en: 'Raj Yoga and Dhan Yoga', sub: 'केंद्र-त्रिकोण एवं पंच महापुरुष समीक्षा',
      houseNums: [1, 4, 5, 9, 10], planetIds: ['Guru', 'Shukra', 'Surya'], vargas: ['D1', 'D9'],
      remedy: 'राजयोग के ग्रहों की दशा में बड़े लक्ष्यों की शुरुआत करना अत्यंत फलदायी होता है।',
      focusHi: () => `कुंडली में सक्रिय योग: ${activeYogas.slice(0, 4).join(', ') || 'संतुलित केंद्र-त्रिकोण योग'}। ये योग जीवन में मान-सम्मान और विशेष उन्नति के द्वार खोलते हैं।`,
      focusEn: () => `Active classical Yogas (${activeYogas.slice(0, 3).join(', ') || 'Balanced Kendra-Trikona'}) point to distinctive milestones.`,
    },
    {
      num: 16, hi: 'वर्तमान महादशा एवं अंतर्दशा प्रभाव', en: 'Current Mahadasha and Antardasha', sub: currentDashaStr,
      houseNums: [1, 9, 10], planetIds: ['Chandra', 'Guru'], vargas: ['D1', 'D9', 'D10'],
      remedy: 'वर्तमान महादशानाथ व अंतर्दशानाथ के बीज मंत्र का जप वर्तमान समय को अनुकूल बनाता है।',
      focusHi: () => `इस समय आपकी कुंडली में ${currentDashaStr} चल रही है। दशानाथ जिस भाव के स्वामी व स्थित हैं, जीवन का वर्तमान मुख्य फोकस उसी क्षेत्र पर केंद्रित रहता है।`,
      focusEn: () => `Current active period is ${currentDashaStr}. Realized events align with this planet's house ownership and natal dignity.`,
    },
    {
      num: 17, hi: 'आगामी महत्वपूर्ण जीवन कालखंड', en: 'Future Important Periods', sub: 'आने वाली दशाएँ व गोचर संयोग',
      houseNums: [9, 10, 11], planetIds: ['Guru', 'Shani'], vargas: ['D1', 'D10'],
      remedy: 'आगामी शुभ दशा से पहले कौशल और बचत तैयार रखना सर्वोत्तम नीति है।',
      focusHi: () => `आने वाली अंतर्दशाओं तथा गुरु-शनि के आगामी राशि परिवर्तन के साथ करियर, संपत्ति और पारिवारिक विस्तार के महत्वपूर्ण मोड़ आते दिखते हैं।`,
      focusEn: () => `Upcoming dasha transitions combined with Jupiter and Saturn transits mark decisive windows for progress.`,
    },
    {
      num: 18, hi: 'व्यक्तिगत वैदिक उपाय एवं साधना', en: 'Remedies and Suggestions', sub: 'मंत्र, दान, रत्न व आध्यात्मिक नियम',
      houseNums: [1, 5, 9], planetIds: ['Surya', 'Guru', 'Shani'], vargas: ['D1', 'D9', 'D20'],
      remedy: 'रत्न धारण सदैव लग्न व त्रिकोण स्वामित्व जाँचकर ही करें; मंत्र और दान सर्वथा सुरक्षित एवं श्रेष्ठ हैं।',
      focusHi: () => `आपकी कुंडली के अनुसार लग्नेश ${getH(1).lordNameHi} व भाग्येश ${getH(9).lordNameHi} को बल देना तथा उपस्थित दोषों का शांत वैदिक उपाय करना सर्वोत्तम रहेगा।`,
      focusEn: () => `Remedies focus on strengthening benefic Lagna/9th lords safely via mantras, charity, and verified gemstone rules.`,
    },
    {
      num: 19, hi: 'संपूर्ण जीवन सारांश एवं मार्गदर्शन', en: 'Complete Life Summary', sub: 'समग्र ज्योतिषीय निष्कर्ष',
      houseNums: [1, 9, 10, 11], planetIds: ['Surya', 'Chandra', 'Guru'], vargas: ['D1', 'D9', 'D10'],
      remedy: 'नियमित कर्मयोग, सत्यनिष्ठा और समय की परख जीवन को सर्वोच्च शिखर तक ले जाती है।',
      focusHi: () => `${kundli.birthDetails.name} की कुंडली (${ascendant.rashiNameHi} लग्न, ${kundli.moonSignInfo.rashiNameHi} राशि) की समग्र शक्ति, ${ashtakvarga.grandTotal} सर्वाष्टकवर्ग बिंदु, ${specialCharts ? `आत्मकारक ${specialCharts.jaiminiKarakas[0]?.planetNameHi}` : 'ग्रह बल'} और ${currentDashaStr} बताती हैं कि निरंतर परिश्रम व सही समय-चयन से जीवन में दीर्घकालीन सफलता सुनिश्चित होती है।`,
      focusEn: () => `Overall synthesis of ${kundli.birthDetails.name}'s chart (${ascendant.rashiNameHi} Ascendant, ${kundli.moonSignInfo.rashiNameHi} Moon) indicates steady growth when actions align with active Dasha windows.`,
    },
  ];

  return chSpecs.map((spec) => {
    const hList = spec.houseNums.map((n) => getH(n));
    const pList = spec.planetIds.map((id) => getP(id));
    const savAvg = Math.round(spec.houseNums.reduce((s, n) => s + getSav(n), 0) / spec.houseNums.length);
    const positiveIndicationsHi = pList
      .filter((p) => ['उच्च', 'स्वराशि', 'मित्र राशि'].includes(p.dignity))
      .map((p) => `${p.nameHi} का ${p.house}वें भाव में ${p.dignity} अवस्था में होना शुभ फल देता है।`);
    if (positiveIndicationsHi.length === 0) {
      positiveIndicationsHi.push(`${hList[0].bhavaNameHi} में ${hList[0].lordNameHi} की स्थिति निरंतर प्रयास से प्रगति देती है।`);
    }
    const challengingIndicationsHi = pList
      .filter((p) => ['नीच', 'शत्रु राशि'].includes(p.dignity) || p.isCombust)
      .map((p) => `${p.nameHi} की ${p.dignity}${p.isCombust ? ' व अस्त' : ''} अवस्था के कारण धीमी व धैर्यपूर्ण प्रगति।`);
    if (challengingIndicationsHi.length === 0) {
      challengingIndicationsHi.push('कोई तीव्र अशुभ बाधा नहीं; केवल आलस्य व जल्दबाज़ी से बचें।');
    }

    return {
      chapterNumber: spec.num,
      titleHi: spec.hi,
      titleEn: spec.en,
      subtitleHi: spec.sub,
      responsiblePlanetsHi: pList.map((p) => `${p.nameHi} (भाव ${p.house})`),
      involvedHousesHi: hList.map((h) => `भाव ${h.houseNumber} (${h.signNameHi})`),
      relevantVargas: spec.vargas,
      yogasInvolvedHi: activeYogas.slice(0, 3),
      positiveIndicationsHi,
      challengingIndicationsHi,
      dashaTimingHi: currentDashaStr,
      chapterTextHi: spec.focusHi({ hList, pList, savAvg }),
      chapterTextEn: spec.focusEn({ hList, pList, savAvg }),
      remediesSummaryHi: spec.remedy,
    };
  });
}
