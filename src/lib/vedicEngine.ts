import * as Astronomy from 'astronomy-engine';
import type {
  AntardashaPeriod,
  AscendantInfo,
  AshtakvargaData,
  AvakahadaDetails,
  AyanamsaCode,
  BhinnashtakvargaRow,
  BirthDetails,
  CalculationAuditInfo,
  CalculationSettings,
  DashaYearConvention,
  DignityState,
  DstStatus,
  GrahaId,
  HouseAnalysis,
  KundliResult,
  LifeAreaAnalysis,
  MahadashaPeriod,
  PlanetaryAvasthas,
  PlanetPosition,
  RahuKetuAspectTradition,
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

// 27 Nakshatras with Vedic attributes, English names & Pada syllables
export const NAKSHATRAS = [
  { nameHi: 'अश्विनी', nameEn: 'Ashwini', lordId: 'Ketu' as GrahaId, lordHi: 'केतु', lordEn: 'Ketu', deityHi: 'अश्विनी कुमार', deityEn: 'Ashwini Kumaras', gan: 'देव', nadi: 'आदि', yoni: 'अश्व', letters: ['चू', 'चे', 'चो', 'ला'] },
  { nameHi: 'भरणी', nameEn: 'Bharani', lordId: 'Shukra' as GrahaId, lordHi: 'शुक्र', lordEn: 'Venus', deityHi: 'यम', deityEn: 'Yama', gan: 'मनुष्य', nadi: 'मध्य', yoni: 'गज', letters: ['ली', 'लू', 'ले', 'लो'] },
  { nameHi: 'कृत्तिका', nameEn: 'Krittika', lordId: 'Surya' as GrahaId, lordHi: 'सूर्य', lordEn: 'Sun', deityHi: 'अग्नि', deityEn: 'Agni', gan: 'राक्षस', nadi: 'अंत्य', yoni: 'मेष', letters: ['अ', 'ई', 'उ', 'ए'] },
  { nameHi: 'रोहिणी', nameEn: 'Rohini', lordId: 'Chandra' as GrahaId, lordHi: 'चंद्र', lordEn: 'Moon', deityHi: 'ब्रह्मा / प्रजापति', deityEn: 'Brahma / Prajapati', gan: 'मनुष्य', nadi: 'अंत्य', yoni: 'सर्प', letters: ['ओ', 'वा', 'वी', 'वू'] },
  { nameHi: 'मृगशिरा', nameEn: 'Mrigashira', lordId: 'Mangal' as GrahaId, lordHi: 'मंगल', lordEn: 'Mars', deityHi: 'सोम (चंद्र)', deityEn: 'Soma', gan: 'देव', nadi: 'मध्य', yoni: 'सर्प', letters: ['वे', 'वो', 'का', 'की'] },
  { nameHi: 'आर्द्रा', nameEn: 'Ardra', lordId: 'Rahu' as GrahaId, lordHi: 'राहु', lordEn: 'Rahu', deityHi: 'रुद्र', deityEn: 'Rudra', gan: 'मनुष्य', nadi: 'आदि', yoni: 'श्वान', letters: ['कू', 'घ', 'ङ', 'छ'] },
  { nameHi: 'पुनर्वसु', nameEn: 'Punarvasu', lordId: 'Guru' as GrahaId, lordHi: 'गुरु', lordEn: 'Jupiter', deityHi: 'अदिति', deityEn: 'Aditi', gan: 'देव', nadi: 'आदि', yoni: 'मार्जार', letters: ['के', 'को', 'हा', 'ही'] },
  { nameHi: 'पुष्य', nameEn: 'Pushya', lordId: 'Shani' as GrahaId, lordHi: 'शनि', lordEn: 'Saturn', deityHi: 'बृहस्पति', deityEn: 'Brihaspati', gan: 'देव', nadi: 'मध्य', yoni: 'मेष', letters: ['हू', 'हे', 'हो', 'डा'] },
  { nameHi: 'आश्लेषा', nameEn: 'Ashlesha', lordId: 'Budha' as GrahaId, lordHi: 'बुध', lordEn: 'Mercury', deityHi: 'नाग / सर्प', deityEn: 'Nagas (Serpents)', gan: 'राक्षस', nadi: 'अंत्य', yoni: 'मार्जार', letters: ['डी', 'डू', 'डे', 'डो'] },
  { nameHi: 'मघा', nameEn: 'Magha', lordId: 'Ketu' as GrahaId, lordHi: 'केतु', lordEn: 'Ketu', deityHi: 'पितृगण', deityEn: 'Pitris (Ancestors)', gan: 'राक्षस', nadi: 'अंत्य', yoni: 'मूषक', letters: ['मा', 'मी', 'मू', 'मे'] },
  { nameHi: 'पूर्वा फाल्गुनी', nameEn: 'Purva Phalguni', lordId: 'Shukra' as GrahaId, lordHi: 'शुक्र', lordEn: 'Venus', deityHi: 'भग', deityEn: 'Bhaga', gan: 'मनुष्य', nadi: 'मध्य', yoni: 'मूषक', letters: ['मो', 'टा', 'टी', 'टू'] },
  { nameHi: 'उत्तरा फाल्गुनी', nameEn: 'Uttara Phalguni', lordId: 'Surya' as GrahaId, lordHi: 'सूर्य', lordEn: 'Sun', deityHi: 'अर्यमा', deityEn: 'Aryaman', gan: 'मनुष्य', nadi: 'आदि', yoni: 'गौ', letters: ['टे', 'टो', 'पा', 'पी'] },
  { nameHi: 'हस्त', nameEn: 'Hasta', lordId: 'Chandra' as GrahaId, lordHi: 'चंद्र', lordEn: 'Moon', deityHi: 'सविता (सूर्य)', deityEn: 'Savitar', gan: 'देव', nadi: 'आदि', yoni: 'महिष', letters: ['पू', 'ष', 'ण', 'ठ'] },
  { nameHi: 'चित्रा', nameEn: 'Chitra', lordId: 'Mangal' as GrahaId, lordHi: 'मंगल', lordEn: 'Mars', deityHi: 'त्वष्टा / विश्वकर्मा', deityEn: 'Tvashtar / Vishwakarma', gan: 'राक्षस', nadi: 'मध्य', yoni: 'व्याघ्र', letters: ['पे', 'पो', 'रा', 'री'] },
  { nameHi: 'स्वाति', nameEn: 'Swati', lordId: 'Rahu' as GrahaId, lordHi: 'राहु', lordEn: 'Rahu', deityHi: 'वायु', deityEn: 'Vayu', gan: 'देव', nadi: 'अंत्य', yoni: 'महिष', letters: ['रू', 'रे', 'रो', 'ता'] },
  { nameHi: 'विशाखा', nameEn: 'Vishakha', lordId: 'Guru' as GrahaId, lordHi: 'गुरु', lordEn: 'Jupiter', deityHi: 'इंद्राग्नि', deityEn: 'Indragni', gan: 'राक्षस', nadi: 'अंत्य', yoni: 'व्याघ्र', letters: ['ती', 'तू', 'ते', 'तो'] },
  { nameHi: 'अनुराधा', nameEn: 'Anuradha', lordId: 'Shani' as GrahaId, lordHi: 'शनि', lordEn: 'Saturn', deityHi: 'मित्र', deityEn: 'Mitra', gan: 'देव', nadi: 'मध्य', yoni: 'मृग', letters: ['ना', 'नी', 'नू', 'ने'] },
  { nameHi: 'ज्येष्ठा', nameEn: 'Jyeshtha', lordId: 'Budha' as GrahaId, lordHi: 'बुध', lordEn: 'Mercury', deityHi: 'इंद्र', deityEn: 'Indra', gan: 'राक्षस', nadi: 'आदि', yoni: 'मृग', letters: ['नो', 'या', 'यी', 'यू'] },
  { nameHi: 'मूल', nameEn: 'Mula', lordId: 'Ketu' as GrahaId, lordHi: 'केतु', lordEn: 'Ketu', deityHi: 'निरृति', deityEn: 'Nirriti', gan: 'राक्षस', nadi: 'आदि', yoni: 'श्वान', letters: ['ये', 'यो', 'भा', 'भी'] },
  { nameHi: 'पूर्वाषाढ़ा', nameEn: 'Purva Ashadha', lordId: 'Shukra' as GrahaId, lordHi: 'शुक्र', lordEn: 'Venus', deityHi: 'आपः (जल)', deityEn: 'Apas', gan: 'मनुष्य', nadi: 'मध्य', yoni: 'वानर', letters: ['भू', 'धा', 'फा', 'ढा'] },
  { nameHi: 'उत्तराषाढ़ा', nameEn: 'Uttara Ashadha', lordId: 'Surya' as GrahaId, lordHi: 'सूर्य', lordEn: 'Sun', deityHi: 'विश्वेदेवा', deityEn: 'Vishvedevas', gan: 'मनुष्य', nadi: 'अंत्य', yoni: 'नकुल', letters: ['भे', 'भो', 'जा', 'जी'] },
  { nameHi: 'श्रवण', nameEn: 'Shravana', lordId: 'Chandra' as GrahaId, lordHi: 'चंद्र', lordEn: 'Moon', deityHi: 'विष्णु', deityEn: 'Vishnu', gan: 'देव', nadi: 'अंत्य', yoni: 'वानर', letters: ['खी', 'खू', 'खे', 'खो'] },
  { nameHi: 'धनिष्ठा', nameEn: 'Dhanishta', lordId: 'Mangal' as GrahaId, lordHi: 'मंगल', lordEn: 'Mars', deityHi: 'अष्ट वसु', deityEn: 'Ashta Vasus', gan: 'राक्षस', nadi: 'मध्य', yoni: 'सिंह', letters: ['गा', 'गी', 'गू', 'गे'] },
  { nameHi: 'शतभिषा', nameEn: 'Shatabhisha', lordId: 'Rahu' as GrahaId, lordHi: 'राहु', lordEn: 'Rahu', deityHi: 'वरुण', deityEn: 'Varuna', gan: 'राक्षस', nadi: 'आदि', yoni: 'अश्व', letters: ['गो', 'सा', 'सी', 'सू'] },
  { nameHi: 'पूर्वा भाद्रपद', nameEn: 'Purva Bhadrapada', lordId: 'Guru' as GrahaId, lordHi: 'गुरु', lordEn: 'Jupiter', deityHi: 'अज एकपाद', deityEn: 'Aja Ekapada', gan: 'मनुष्य', nadi: 'आदि', yoni: 'सिंह', letters: ['से', 'सो', 'दा', 'दी'] },
  { nameHi: 'उत्तरा भाद्रपद', nameEn: 'Uttara Bhadrapada', lordId: 'Shani' as GrahaId, lordHi: 'शनि', lordEn: 'Saturn', deityHi: 'अहिर्बुध्न्य', deityEn: 'Ahir Budhnya', gan: 'मनुष्य', nadi: 'मध्य', yoni: 'गौ', letters: ['दू', 'थ', 'झ', 'ञ'] },
  { nameHi: 'रेवती', nameEn: 'Revati', lordId: 'Budha' as GrahaId, lordHi: 'बुध', lordEn: 'Mercury', deityHi: 'पूषा', deityEn: 'Pushan', gan: 'देव', nadi: 'अंत्य', yoni: 'गज', letters: ['दे', 'दो', 'चा', 'ची'] },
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

const BHAVA_TITLES_EN: Record<number, string> = {
  1: '1st House (Lagna / Self & Vitality)',
  2: '2nd House (Wealth, Speech & Family)',
  3: '3rd House (Courage, Effort & Siblings)',
  4: '4th House (Home, Mother & Comforts)',
  5: '5th House (Intellect, Progeny & Creativity)',
  6: '6th House (Competition, Health & Service)',
  7: '7th House (Marriage & Partnerships)',
  8: '8th House (Longevity, Research & Transformation)',
  9: '9th House (Fortune, Dharma & Higher Learning)',
  10: '10th House (Career, Karma & Authority)',
  11: '11th House (Gains, Income & Networks)',
  12: '12th House (Expenses, Foreign & Liberation)',
};

const BHAVA_LIFE_AREAS: Record<number, { hi: string[]; en: string[] }> = {
  1: { hi: ['व्यक्तित्व', 'शारीरिक स्वास्थ्य', 'आत्मविश्वास', 'जीवन दिशा'], en: ['Personality', 'Physical Vitality', 'Self-Confidence', 'Life Direction'] },
  2: { hi: ['संचित धन', 'वाणी', 'कुटुंब', 'भोजन व संस्कार'], en: ['Accumulated Wealth', 'Speech', 'Early Family', 'Values & Savings'] },
  3: { hi: ['साहस एवं पराक्रम', 'छोटे भाई-बहन', 'संवाद व लेखन', 'छोटी यात्राएँ'], en: ['Courage & Initiative', 'Younger Siblings', 'Communication', 'Short Journeys'] },
  4: { hi: ['माता', 'मन की शांति', 'भूमि-भवन', 'वाहन सुख'], en: ['Mother', 'Emotional Peace', 'Property & Home', 'Vehicles'] },
  5: { hi: ['बुद्धि एवं शिक्षा', 'संतान', 'प्रेम संबंध', 'रचनात्मकता व पूर्वपुण्य'], en: ['Intellect & Learning', 'Children', 'Romance', 'Creativity & Merit'] },
  6: { hi: ['रोग प्रतिरोधक क्षमता', 'ऋण एवं शत्रु', 'प्रतिस्पर्धा', 'सेवा कार्य'], en: ['Health Resilience', 'Debts & Rivals', 'Competitive Exams', 'Daily Service'] },
  7: { hi: ['विवाह', 'जीवनसाथी', 'व्यावसायिक साझेदारी', 'जनसंपर्क'], en: ['Marriage', 'Life Partner', 'Business Partnerships', 'Public Dealings'] },
  8: { hi: ['दीर्घायु', 'गूढ़ शोध', 'अचानक बदलाव', 'संयुक्त संपत्ति/बीमा'], en: ['Longevity', 'Occult & Research', 'Sudden Transformations', 'Shared Assets'] },
  9: { hi: ['भाग्य', 'धर्म व गुरु', 'पिता', 'उच्च शिक्षा व लंबी यात्रा'], en: ['Fortune & Luck', 'Dharma & Mentors', 'Father', 'Higher Education & Travel'] },
  10: { hi: ['करियर एवं कर्म', 'पद-प्रतिष्ठा', 'नेतृत्व', 'सामाजिक सम्मान'], en: ['Career & Karma', 'Authority & Rank', 'Leadership', 'Social Standing'] },
  11: { hi: ['नियमित आय व लाभ', 'बड़े भाई-बहन', 'मित्र नेटवर्क', 'इच्छापूर्ति'], en: ['Income & Gains', 'Elder Siblings', 'Social Networks', 'Aspirations'] },
  12: { hi: ['व्यय व निवेश', 'विदेश संपर्क', 'निद्रा व विश्राम', 'आध्यात्मिक मोक्ष'], en: ['Expenses & Investments', 'Foreign Links', 'Rest & Sleep', 'Spirituality & Liberation'] },
};

export const DIGNITY_EN_MAP: Record<DignityState, string> = {
  'उच्च': 'Exalted',
  'मूलत्रिकोण': 'Mool Trikona',
  'स्वराशि': 'Own Sign',
  'मित्र राशि': 'Friendly Sign',
  'सम राशि': 'Neutral Sign',
  'शत्रु राशि': 'Enemy Sign',
  'नीच': 'Debilitated',
};

const FUNCTIONAL_NATURE_EN_MAP: Record<PlanetPosition['functionalNature'], string> = {
  'योगकारक': 'Yogakaraka',
  'कारक / शुभ': 'Functional Benefic',
  'सम': 'Neutral',
  'मारक / संघर्षप्रद': 'Maraka / Challenging',
};

// Classical Parashari Mool Trikona degrees (0-indexed rashi, inclusive min deg, exclusive max deg)
const MOOL_TRIKONA_SPECS: Partial<Record<GrahaId, { sign: number; minDeg: number; maxDeg: number }>> = {
  Surya: { sign: 4, minDeg: 0, maxDeg: 20 },      // Leo 0-20
  Chandra: { sign: 1, minDeg: 3, maxDeg: 30 },    // Taurus 3-30 (0-3 is Exaltation)
  Mangal: { sign: 0, minDeg: 0, maxDeg: 12 },     // Aries 0-12
  Budha: { sign: 5, minDeg: 15, maxDeg: 20 },     // Virgo 15-20 (0-15 is Exaltation, 20-30 Own)
  Guru: { sign: 8, minDeg: 0, maxDeg: 10 },       // Sagittarius 0-10
  Shukra: { sign: 6, minDeg: 0, maxDeg: 15 },     // Libra 0-15
  Shani: { sign: 10, minDeg: 0, maxDeg: 20 },     // Aquarius 0-20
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

export function resolveDashaDaysPerYear(convention?: DashaYearConvention): number {
  if (convention === '365.25636') return 365.25636;
  if (convention === '360') return 360;
  return 365.2425;
}

export function resolveLocalDateTimeUTC(
  dateStr: string,
  timeStr: string,
  ianaTimezone: string
): {
  birthUtc: Date;
  offsetMinutes: number;
  offsetLabel: string;
  dstStatus: DstStatus;
} {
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

  const getOffsetAtUtc = (utcMs: number): number => {
    const parts = formatter.formatToParts(new Date(utcMs));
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
    return Math.round((renderedAsUtc - utcMs) / 60000);
  };

  for (let i = 0; i < 4; i++) {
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

  const birthUtc = new Date(guess);
  const offsetMinutes = getOffsetAtUtc(guess);

  // Determine DST vs Standard vs Ambiguous vs Non-existent wall clock time
  const roundTripParts = formatter.formatToParts(birthUtc);
  const rMap: Record<string, number> = {};
  for (const p of roundTripParts) {
    if (p.type !== 'literal') rMap[p.type] = Number(p.value);
  }
  const rH = rMap.hour === 24 ? 0 : rMap.hour;
  const roundTripAsUtc = Date.UTC(rMap.year, rMap.month - 1, rMap.day, rH, rMap.minute, rMap.second);

  const renderAsUtc = (utcMs: number): number => {
    const parts = formatter.formatToParts(new Date(utcMs));
    const map: Record<string, number> = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = Number(p.value);
    }
    const h = map.hour === 24 ? 0 : map.hour;
    return Date.UTC(map.year, map.month - 1, map.day, h, map.minute, map.second);
  };

  let dstStatus: DstStatus = 'standard';
  if (Math.abs(roundTripAsUtc - targetAsUtc) >= 60000) {
    dstStatus = 'nonexistent';
  } else {
    // A local wall-clock time is ambiguous (fall-back fold) iff a distinct UTC instant
    // (shifted by ±60m or ±30m DST step) produces the exact same wall-clock date/time.
    const isFold = [3600000, -3600000, 1800000, -1800000].some(
      (deltaMs) => Math.abs(renderAsUtc(guess + deltaMs) - targetAsUtc) < 60000
    );
    if (isFold) {
      dstStatus = 'ambiguous';
    } else {
      // Compare against January & July of the same year in the same timezone
      const janOff = getOffsetAtUtc(Date.UTC(year, 0, 15, 12, 0, 0));
      const julOff = getOffsetAtUtc(Date.UTC(year, 6, 15, 12, 0, 0));
      const stdOff = Math.min(janOff, julOff);
      if (offsetMinutes > stdOff) {
        dstStatus = 'dst';
      }
    }
  }

  const sign = offsetMinutes >= 0 ? '+' : '-';
  const absMin = Math.abs(offsetMinutes);
  const hh = String(Math.floor(absMin / 60)).padStart(2, '0');
  const mm = String(absMin % 60).padStart(2, '0');
  const offsetLabel = `UTC${sign}${hh}:${mm}`;

  return { birthUtc, offsetMinutes, offsetLabel, dstStatus };
}

/**
 * Converts local wall-clock birth date/time in an IANA timezone to exact UTC Date.
 */
export function localDateTimeToUTC(
  dateStr: string,
  timeStr: string,
  ianaTimezone: string
): Date {
  return resolveLocalDateTimeUTC(dateStr, timeStr, ianaTimezone).birthUtc;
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

export function evaluateDignity(
  id: GrahaId,
  rashiIndex: number,
  degInSign?: number
): { dignity: DignityState; isMoolTrikona: boolean } {
  const mt = MOOL_TRIKONA_SPECS[id];
  if (mt && mt.sign === rashiIndex && typeof degInSign === 'number') {
    if (degInSign >= mt.minDeg && degInSign < mt.maxDeg) {
      return { dignity: 'मूलत्रिकोण', isMoolTrikona: true };
    }
    // Check if inside own/exaltation segment outside Mool Trikona arc
    if (EXALTATION_SIGN[id] === rashiIndex) {
      return { dignity: 'उच्च', isMoolTrikona: false };
    }
    if (OWN_SIGNS[id].includes(rashiIndex)) {
      return { dignity: 'स्वराशि', isMoolTrikona: false };
    }
  }
  if (EXALTATION_SIGN[id] === rashiIndex) return { dignity: 'उच्च', isMoolTrikona: false };
  if (DEBILITATION_SIGN[id] === rashiIndex) return { dignity: 'नीच', isMoolTrikona: false };
  if (OWN_SIGNS[id].includes(rashiIndex)) return { dignity: 'स्वराशि', isMoolTrikona: false };

  const signLord = RASHIS[rashiIndex].lordId;
  if (FRIENDS[id].includes(signLord)) return { dignity: 'मित्र राशि', isMoolTrikona: false };
  if (ENEMIES[id].includes(signLord)) return { dignity: 'शत्रु राशि', isMoolTrikona: false };
  return { dignity: 'सम राशि', isMoolTrikona: false };
}

function getDignity(id: GrahaId, rashiIndex: number, degInSign?: number): DignityState {
  return evaluateDignity(id, rashiIndex, degInSign).dignity;
}

function computePlanetaryAvasthas(params: {
  id: GrahaId;
  rashiIndex: number;
  degInSign: number;
  dignity: DignityState;
  isCombust: boolean;
  isRetrograde: boolean;
  maleficTouchCount: number;
}): PlanetaryAvasthas {
  const { rashiIndex, degInSign, dignity, isCombust, isRetrograde, maleficTouchCount } = params;
  const isOdd = rashiIndex % 2 === 0; // Aries(0) is odd sign
  const slice = Math.min(4, Math.floor(degInSign / 6)); // 0..4
  const orderedIdx = isOdd ? slice : 4 - slice;

  const baladiTable: { hi: string; en: string; pct: number }[] = [
    { hi: 'बाल अवस्था', en: 'Bala (Infant)', pct: 25 },
    { hi: 'कुमार अवस्था', en: 'Kumara (Adolescent)', pct: 50 },
    { hi: 'युवा अवस्था', en: 'Yuva (Youthful Peak)', pct: 100 },
    { hi: 'वृद्ध अवस्था', en: 'Vriddha (Aged)', pct: 35 },
    { hi: 'मृत अवस्था', en: 'Mrita (Dormant)', pct: 15 },
  ];
  const baladi = baladiTable[orderedIdx];

  let jagradadiHi = 'स्वप्न (मध्यम जागरूक)';
  let jagradadiEn = 'Swapna (Dreaming / Moderate)';
  if (['उच्च', 'मूलत्रिकोण', 'स्वराशि'].includes(dignity)) {
    jagradadiHi = 'जाग्रत (पूर्ण सक्रिय)';
    jagradadiEn = 'Jagrat (Awake / Full Results)';
  } else if (['नीच', 'शत्रु राशि'].includes(dignity)) {
    jagradadiHi = 'सुषुप्त (सुस्त / विलंबकारी)';
    jagradadiEn = 'Sushupta (Sleeping / Delayed)';
  }

  let deeptadiHi = 'शांत (संतुलित)';
  let deeptadiEn = 'Shanta (Peaceful)';
  if (dignity === 'उच्च') {
    deeptadiHi = 'दीप्त (तेजस्वी)';
    deeptadiEn = 'Deepta (Radiant)';
  } else if (isCombust) {
    deeptadiHi = 'विकला / अस्त (सूर्य समीप क्षीण)';
    deeptadiEn = 'Vikala / Combust';
  } else if (dignity === 'मूलत्रिकोण' || dignity === 'स्वराशि') {
    deeptadiHi = 'स्वस्थ (प्रसन्न व स्थिर)';
    deeptadiEn = 'Swastha (Comfortable & Steady)';
  } else if (dignity === 'मित्र राशि') {
    deeptadiHi = 'मुदित (मित्र क्षेत्र में प्रसन्न)';
    deeptadiEn = 'Mudita (Delighted)';
  } else if (dignity === 'नीच') {
    deeptadiHi = maleficTouchCount > 0 ? 'दीन / खल (संघर्षशील)' : 'दीन (निर्बल)';
    deeptadiEn = maleficTouchCount > 0 ? 'Deena / Khala (Strained)' : 'Deena (Distressed)';
  } else if (dignity === 'शत्रु राशि') {
    deeptadiHi = maleficTouchCount > 0 ? 'पीड़ित (पाप प्रभाव सहित)' : 'दुखित (शत्रु क्षेत्र)';
    deeptadiEn = maleficTouchCount > 0 ? 'Peedita (Afflicted)' : 'Dukhita (Troubled)';
  } else if (isRetrograde) {
    deeptadiHi = 'शक्त / वक्री (उच्च चेष्टा)';
    deeptadiEn = 'Shakta (Retrograde Empowered)';
  }

  const noteHi = `${baladi.hi} (${baladi.pct}% अभिव्यक्ति क्षमता), ${jagradadiHi} तथा ${deeptadiHi} अवस्था इस ग्रह के फल देने की गति व स्पष्टता निर्धारित करती है।`;
  const noteEn = `${baladi.en} (${baladi.pct}% delivery), ${jagradadiEn}, and ${deeptadiEn} govern how strongly and smoothly this planet manifests its results.`;

  return {
    baladiHi: baladi.hi,
    baladiEn: baladi.en,
    baladiStrengthPct: baladi.pct,
    jagradadiHi,
    jagradadiEn,
    deeptadiHi,
    deeptadiEn,
    noteHi,
    noteEn,
  };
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

export function getAspectedHouses(
  planetId: GrahaId,
  fromHouse: number,
  rahuKetuAspects: RahuKetuAspectTradition = 'parashari_5_7_9'
): number[] {
  const wrap = (h: number) => ((h - 1) % 12) + 1;
  const targets = [wrap(fromHouse + 6)]; // 7th aspect common to all
  if (planetId === 'Mangal') {
    targets.push(wrap(fromHouse + 3), wrap(fromHouse + 7)); // 4th & 8th
  } else if (planetId === 'Guru') {
    targets.push(wrap(fromHouse + 4), wrap(fromHouse + 8)); // 5th & 9th
  } else if ((planetId === 'Rahu' || planetId === 'Ketu') && rahuKetuAspects === 'parashari_5_7_9') {
    targets.push(wrap(fromHouse + 4), wrap(fromHouse + 8)); // 5th & 9th Parashari school
  } else if (planetId === 'Shani') {
    targets.push(wrap(fromHouse + 2), wrap(fromHouse + 9)); // 3rd & 10th
  }
  return targets;
}

function buildHouseAnalyses(
  lagnaRashiIndex: number,
  planets: PlanetPosition[],
  bhavaCusps?: number[],
  rahuKetuAspects: RahuKetuAspectTradition = 'parashari_5_7_9'
): HouseAnalysis[] {
  const planetById = new Map(planets.map((p) => [p.id, p]));
  const analyses: HouseAnalysis[] = [];

  for (let h = 1; h <= 12; h++) {
    const signIndex = (lagnaRashiIndex + h - 1) % 12;
    const rashi = RASHIS[signIndex];
    const lordPlanet = planetById.get(rashi.lordId)!;
    const lordPlacedRashi = RASHIS[lordPlanet.rashiIndex];
    const occupants = planets.filter((p) => p.house === h);
    const cuspLongitude =
      bhavaCusps && bhavaCusps.length === 12
        ? normalizeDeg(bhavaCusps[h - 1])
        : signIndex * 30;

    // Find aspects falling on this house
    const aspectingPlanets: PlanetPosition[] = [];
    for (const p of planets) {
      if (p.house === h) continue;
      const aspected = getAspectedHouses(p.id, p.house, rahuKetuAspects);
      if (aspected.includes(h)) {
        aspectingPlanets.push(p);
      }
    }
    const aspectsFrom = aspectingPlanets.map((p) => p.nameHi);
    const aspectsFromEn = aspectingPlanets.map((p) => p.nameEn);

    const isNaturalBenefic = (id: GrahaId) => ['Guru', 'Shukra', 'Chandra', 'Budha'].includes(id);
    const beneficOccupants = occupants.filter((p) => isNaturalBenefic(p.id));
    const maleficOccupants = occupants.filter((p) => !isNaturalBenefic(p.id));

    const beneficInfluencesHi: string[] = [
      ...beneficOccupants.map((p) => `${p.nameHi} की शुभ स्थिति (${p.dignity})`),
      ...aspectingPlanets.filter((p) => isNaturalBenefic(p.id)).map((p) => `${p.nameHi} की शुभ दृष्टि (${p.house}वें भाव से)`),
    ];
    const beneficInfluencesEn: string[] = [
      ...beneficOccupants.map((p) => `${p.nameEn} placed in ${p.dignityEn ?? p.dignity}`),
      ...aspectingPlanets.filter((p) => isNaturalBenefic(p.id)).map((p) => `Benefic aspect from ${p.nameEn} (H${p.house})`),
    ];
    const maleficInfluencesHi: string[] = [
      ...maleficOccupants.map((p) => `${p.nameHi} की उपस्थिति (${p.dignity})`),
      ...aspectingPlanets.filter((p) => !isNaturalBenefic(p.id)).map((p) => `${p.nameHi} की दृष्टि (${p.house}वें भाव से)`),
    ];
    const maleficInfluencesEn: string[] = [
      ...maleficOccupants.map((p) => `${p.nameEn} occupant (${p.dignityEn ?? p.dignity})`),
      ...aspectingPlanets.filter((p) => !isNaturalBenefic(p.id)).map((p) => `Malefic aspect from ${p.nameEn} (H${p.house})`),
    ];

    const isLordStrong =
      ['उच्च', 'मूलत्रिकोण', 'स्वराशि', 'मित्र राशि'].includes(lordPlanet.dignity) &&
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
    const strengthLabelEn: HouseAnalysis['strengthLabelEn'] =
      strengthLabel === 'प्रबल' ? 'Strong' : strengthLabel === 'संतुलित' ? 'Balanced' : 'Needs Effort';

    const occNames = occupants.map((o) => `${o.nameHi} (${o.dignity})`).join(', ');
    const occNamesEn = occupants.map((o) => `${o.nameEn} (${o.dignityEn ?? DIGNITY_EN_MAP[o.dignity]})`).join(', ');
    const aspectText =
      aspectsFrom.length > 0
        ? `इस भाव पर ${aspectsFrom.join(', ')} की दृष्टि पड़ रही है। `
        : '';
    const aspectTextEn =
      aspectsFromEn.length > 0
        ? `Aspected by ${aspectsFromEn.join(', ')}. `
        : '';

    const lordLocationText = `इस भाव में ${rashi.nameHi} राशि है, जिसके स्वामी ${rashi.lordHi} कुंडली के ${lordPlanet.house}वें भाव (${lordPlanet.rashiNameHi} राशि, ${lordPlanet.dignity}) में स्थित हैं। `;
    const lordLocationTextEn = `This house holds ${rashi.nameEn}, ruled by ${lordPlanet.nameEn} placed in the ${lordPlanet.house}th house (${lordPlacedRashi.nameEn}, ${lordPlanet.dignityEn ?? DIGNITY_EN_MAP[lordPlanet.dignity]}). `;

    const lordImpactHi =
      [1, 4, 5, 7, 9, 10, 11].includes(lordPlanet.house)
        ? `भावेश का ${lordPlanet.house}वें शुभ स्थान में जाना इस भाव के फलों को सहारा और स्थिरता प्रदान करता है। `
        : [6, 8, 12].includes(lordPlanet.house)
        ? `भावेश के त्रिक भाव (${lordPlanet.house}वें) में जाने से इस भाव के परिणाम परिश्रम और धैर्य के बाद परिपक्व होते हैं। `
        : `भावेश की ${lordPlanet.house}वें भाव में स्थिति इस क्षेत्र के फलों को सीधे उस भाव के विषयों से जोड़ती है। `;

    const lordImpactEn =
      [1, 4, 5, 7, 9, 10, 11].includes(lordPlanet.house)
        ? `Because the house lord occupies supportive house ${lordPlanet.house}, outcomes of this bhava receive natural momentum and stability. `
        : [6, 8, 12].includes(lordPlanet.house)
        ? `With the lord placed in dusthana house ${lordPlanet.house}, results ripen after sustained effort, adaptation, and experience. `
        : `Placing the lord in house ${lordPlanet.house} links this house's affairs directly with ${BHAVA_LIFE_AREAS[lordPlanet.house].en[0].toLowerCase()}. `;

    const occText =
      occupants.length > 0
        ? `यहाँ ${occNames} विराजमान हैं। `
        : `इस भाव में कोई ग्रह स्थित नहीं है, अतः इस भाव का फल मुख्यतः भावेश ${rashi.lordHi} और दृष्टियों से तय होगा। `;
    const occTextEn =
      occupants.length > 0
        ? `Occupied by ${occNamesEn}. `
        : `Empty house — outcomes depend primarily on lord ${lordPlanet.nameEn} and incoming aspects. `;

    const domainNuance = getHouseMeaningHindi(h, lordPlanet.house, occupants, aspectsFrom);
    const domainNuanceEn = getHouseMeaningEnglish(h, lordPlanet.house, occupants, aspectsFromEn);

    analyses.push({
      houseNumber: h,
      bhavaNameHi: BHAVA_TITLES[h],
      bhavaNameEn: BHAVA_TITLES_EN[h],
      lifeAreasHi: BHAVA_LIFE_AREAS[h].hi,
      lifeAreasEn: BHAVA_LIFE_AREAS[h].en,
      signIndex,
      signNameHi: rashi.nameHi,
      signNameEn: rashi.nameEn,
      cuspLongitude: Number(cuspLongitude.toFixed(4)),
      lordId: rashi.lordId,
      lordNameHi: rashi.lordHi,
      lordNameEn: lordPlanet.nameEn,
      lordPlacedHouse: lordPlanet.house,
      lordPlacedSignHi: lordPlacedRashi.nameHi,
      lordPlacedSignEn: lordPlacedRashi.nameEn,
      occupants,
      aspectsFrom,
      aspectsFromEn,
      beneficInfluencesHi,
      beneficInfluencesEn,
      maleficInfluencesHi,
      maleficInfluencesEn,
      summaryHi: `${lordLocationText}${lordImpactHi}${occText}${aspectText}${domainNuance}`,
      summaryEn: `${lordLocationTextEn}${lordImpactEn}${occTextEn}${aspectTextEn}${domainNuanceEn}`,
      strengthLabel,
      strengthLabelEn,
    });
  }

  return analyses;
}

function getHouseMeaningEnglish(
  house: number,
  lordHouse: number,
  occupants: PlanetPosition[],
  aspectsEn: string[]
): string {
  const hasJupiter = occupants.some((p) => p.id === 'Guru') || aspectsEn.includes('Jupiter');
  const hasSaturn = occupants.some((p) => p.id === 'Shani') || aspectsEn.includes('Saturn');

  switch (house) {
    case 1:
      return `Represents physique, temperament, and life direction. ${hasJupiter ? "Jupiter's influence adds wisdom, dignity, and resilience." : 'Self-clarity and steady vitality guide your path.'}`;
    case 2:
      return `Governs savings, speech, and family heritage. ${[2, 5, 9, 11].includes(lordHouse) ? 'A supportive dhana-lord position aids financial accumulation.' : 'Measured speech and disciplined saving strengthen material security.'}`;
    case 3:
      return `Indicates courage, communication, and siblings. ${occupants.some((p) => p.id === 'Mangal' || p.id === 'Surya') ? 'Energetic planets here boost enterprise and initiative.' : 'Consistent communication and persistence unlock steady breakthroughs.'}`;
    case 4:
      return `Reflects mother, inner peace, home, and vehicles. ${[1, 4, 7, 9, 10].includes(lordHouse) ? 'Favorable 4th-lord placement supports real estate and domestic harmony.' : 'Patient planning gradually builds lasting property and emotional calm.'}`;
    case 5:
      return `Governs intellect, children, creativity, and poorva punya. ${hasJupiter ? 'Jupiter connects wisdom, good counsel, and progeny blessings.' : 'Structured study and creative focus drive long-term merit.'}`;
    case 6:
      return `Relates to competition, service, debts, and health routines. ${hasSaturn || occupants.some((p) => p.id === 'Mangal') ? 'Disciplined effort helps overcome rivals and obstacles.' : 'Balanced routine and preventive wellness keep work and health smooth.'}`;
    case 7:
      return `Represents marriage, spouse, and public/business partnerships. ${hasJupiter ? "Jupiter's touch encourages maturity, fairness, and stability in union." : 'Open dialogue and mutual respect sustain harmonious partnerships.'}`;
    case 8:
      return `Signifies longevity, deep research, transformation, and shared assets. ${[1, 5, 9].includes(lordHouse) ? 'Strong alignment with investigative, technical, or spiritual depth.' : 'Prudent financial risk management prevents unnecessary turbulence.'}`;
    case 9:
      return `Governs fortune, dharma, mentors, father, and higher education. ${[1, 4, 5, 9, 10, 11].includes(lordHouse) ? 'Fortune lord placement attracts timely guidance and higher opportunities.' : 'Integrity, respect for elders, and persistent dharma elevate luck.'}`;
    case 10:
      return `Core house of career, karma, authority, and public reputation. ${[1, 4, 5, 9, 10, 11].includes(lordHouse) ? 'Supports professional elevation, responsibility, and recognition.' : 'Consistent skill-building and patience establish lasting authority.'}`;
    case 11:
      return `Denotes gains, income streams, elder siblings, and social networks. ${occupants.length > 0 || [1, 2, 5, 9, 10, 11].includes(lordHouse) ? 'Supports diverse revenue channels and helpful alliances.' : 'Strategic long-term networking compounds financial returns.'}`;
    default:
      return `Governs expenditures, foreign connections, sleep, and spiritual detachment. ${hasJupiter ? 'Encourages purposeful charity, travel, or spiritual study.' : 'Mindful budgeting and restorative rest maintain balance.'}`;
  }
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

export function calculateVimshottariDasha(
  moonSiderealLon: number,
  birthUtc: Date,
  now: Date,
  daysPerYear = 365.2425
): {
  mahadashas: MahadashaPeriod[];
  currentMahadasha: MahadashaPeriod | null;
  currentAntardasha: AntardashaPeriod | null;
} {
  const nakshatraSpan = 360 / 27; // 13.333333... deg
  const nakIdx = Math.min(26, Math.floor(moonSiderealLon / nakshatraSpan));
  const posInNak = moonSiderealLon - nakIdx * nakshatraSpan;
  const fractionRemaining = 1 - posInNak / nakshatraSpan;

  const startLordId = NAKSHATRAS[nakIdx].lordId;
  const startOrderIdx = VIMSHOTTARI_ORDER.findIndex((x) => x.id === startLordId);

  const mahadashas: MahadashaPeriod[] = [];
  let cursorDate = new Date(birthUtc.getTime());
  let currentMahadasha: MahadashaPeriod | null = null;
  let currentAntardasha: AntardashaPeriod | null = null;

  for (let i = 0; i < 9; i++) {
    const seq = VIMSHOTTARI_ORDER[(startOrderIdx + i) % 9];
    const effectiveYears = i === 0 ? seq.years * fractionRemaining : seq.years;
    const mStart = new Date(cursorDate.getTime());
    const mEnd = addDaysToIso(mStart, effectiveYears * daysPerYear);
    const isMCurrent = now >= mStart && now < mEnd;

    const fullMStart =
      i === 0
        ? addDaysToIso(mEnd, -(seq.years * daysPerYear))
        : mStart;

    const antardashas: AntardashaPeriod[] = [];
    let adCursor = new Date(fullMStart.getTime());
    const mdStartOrderIdx = VIMSHOTTARI_ORDER.findIndex((x) => x.id === seq.id);

    for (let j = 0; j < 9; j++) {
      const adSeq = VIMSHOTTARI_ORDER[(mdStartOrderIdx + j) % 9];
      const adYears = (seq.years * adSeq.years) / 120.0;
      const adStart = new Date(adCursor.getTime());
      const adEnd = j === 8 ? mEnd : addDaysToIso(adStart, adYears * daysPerYear);
      adCursor = adEnd;

      if (adEnd <= birthUtc) continue;

      const clampedStart = adStart < birthUtc ? birthUtc : adStart;
      const isAdCurrent = now >= clampedStart && now < adEnd;

      const adObj: AntardashaPeriod = {
        lordId: adSeq.id,
        lordNameHi: GRAHA_META[adSeq.id].nameHi,
        startDate: formatDateIso(clampedStart),
        endDate: formatDateIso(adEnd),
        startMs: clampedStart.getTime(),
        endMs: adEnd.getTime(),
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
      startMs: mStart.getTime(),
      endMs: mEnd.getTime(),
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
  planets: PlanetPosition[],
  rahuKetuAspects: RahuKetuAspectTradition = 'parashari_5_7_9'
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
  let cancelReasonEn = '';
  if (isMangalLagna) {
    if (['उच्च', 'मूलत्रिकोण', 'स्वराशि'].includes(mangal.dignity)) {
      manglikCancelled = true;
      cancelReason = `मंगल अपनी ${mangal.dignity} (${mangal.rashiNameHi}) में होने से दोष का प्रभाव काफी शांत हो जाता है।`;
      cancelReasonEn = `Mars in ${DIGNITY_EN_MAP[mangal.dignity]} (${RASHIS[mangal.rashiIndex].nameEn}) significantly mitigates Kuja Dosha.`;
    } else if (
      guru.house === mangal.house ||
      getAspectedHouses('Guru', guru.house, rahuKetuAspects).includes(mangal.house)
    ) {
      manglikCancelled = true;
      cancelReason = 'मंगल पर देवगुरु बृहस्पति की शुभ दृष्टि या युति होने से मांगलिक दोष का परिहार हो रहा है।';
      cancelReasonEn = "Jupiter's aspect or conjunction on Mars provides classical Manglik cancellation.";
    }
  }

  items.push({
    id: 'manglik-dosha',
    titleHi: 'मांगलिक दोष (मंगल दोष)',
    titleEn: 'Mangal Dosha (Kuja Dosha)',
    category: 'दोष',
    present: isMangalLagna,
    cancelled: isMangalLagna && manglikCancelled,
    statusType: !isMangalLagna ? 'absent' : manglikCancelled ? 'cancelled' : 'full',
    statusLabelHi: isMangalLagna
      ? manglikCancelled
        ? 'आंशिक / परिहार युक्त मांगलिक'
        : 'मांगलिक दोष उपस्थित'
      : 'मांगलिक दोष नहीं है',
    statusLabelEn: isMangalLagna
      ? manglikCancelled
        ? 'Partial / Cancelled'
        : 'Present'
      : 'Absent',
    severityOrStrengthHi: isMangalLagna
      ? manglikCancelled
        ? 'सौम्य प्रभाव'
        : 'प्रभावी'
      : 'दोष मुक्त',
    severityOrStrengthEn: isMangalLagna ? (manglikCancelled ? 'Mild / Mitigated' : 'Active') : 'Free of Dosha',
    explanationHi: isMangalLagna
      ? `कुंडली में मंगल ${mangal.house}वें भाव (${mangal.rashiNameHi} राशि) में स्थित हैं${
          isMangalChandra ? ` तथा चंद्र कुंडली से भी ${moonHouseFromMoon}वें भाव में हैं` : ''
        }। वैदिक ज्योतिष में 1, 2, 4, 7, 8 या 12वें भाव में मंगल होने से मांगलिक योग बनता है। ${cancelReason}`
      : `मंगल कुंडली के ${mangal.house}वें भाव में स्थित हैं (1, 2, 4, 7, 8, 12 में नहीं), इसलिए लग्न से मांगलिक दोष नहीं बनता है।${
          isMangalChandra ? ` (नोट: चंद्र कुंडली से मंगल ${moonHouseFromMoon}वें भाव में हैं, जिसका प्रभाव अत्यंत सामान्य रहता है।)` : ''
        }`,
    explanationEn: isMangalLagna
      ? `Mars sits in house ${mangal.house} (${RASHIS[mangal.rashiIndex].nameEn}) from Lagna${isMangalChandra ? ` and house ${moonHouseFromMoon} from Moon` : ''}, forming Kuja Dosha. ${cancelReasonEn}`
      : `Mars occupies house ${mangal.house}, outside the classic Manglik houses (1, 2, 4, 7, 8, 12), so Lagna Manglik Dosha is absent.`,
    remedyOrGuidanceHi: isMangalLagna
      ? 'विवाह से पूर्व कुंडली मिलान अवश्य कराएँ। मंगलवार को हनुमान चालीसा का पाठ व क्रोध पर संयम शुभ फल देता है।'
      : 'मंगल ग्रह से संबंधित किसी विशेष दोष निवारण की आवश्यकता नहीं है।',
    remedyOrGuidanceEn: isMangalLagna
      ? 'Match both partner charts carefully before marriage; patience and Tuesday Hanuman Chalisa recitation bring harmony.'
      : 'No special Mars pacification remedy is required.',
    involvedPlanets: ['Mangal', ...(manglikCancelled && guru ? ['Guru'] : [])],
    involvedHouses: [mangal.house],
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
    titleEn: hasKaalSarp ? `Kaal Sarp Yoga (Rahu in H${rahu.house})` : 'Kaal Sarp Yoga',
    category: 'दोष',
    present: hasKaalSarp,
    statusType: hasKaalSarp ? 'full' : 'absent',
    statusLabelHi: hasKaalSarp ? `${ksName} उपस्थित` : 'कालसर्प योग नहीं है',
    statusLabelEn: hasKaalSarp ? 'Present' : 'Absent',
    severityOrStrengthHi: hasKaalSarp ? 'प्रभावी' : 'दोष मुक्त',
    severityOrStrengthEn: hasKaalSarp ? 'Active' : 'Free of Dosha',
    explanationHi: hasKaalSarp
      ? `कुंडली में सभी सातों ग्रह (सूर्य से शनि तक) राहु (${rahu.house}वाँ भाव) और केतु (${ketu.house}वाँ भाव) के मध्य एक ही अक्ष पर आ गए हैं। राहु ${rahu.house}वें भाव में होने से यह "${ksName}" कहलाता है।`
      : `सूर्य से शनि के मध्य के सभी ग्रह राहु-केतु अक्ष के एक ही तरफ सीमित नहीं हैं, इसलिए आपकी कुंडली में कालसर्प योग नहीं बन रहा है।`,
    explanationEn: hasKaalSarp
      ? `All seven classical planets fall on one side of the Rahu (H${rahu.house}) – Ketu (H${ketu.house}) axis, forming ${ksName}.`
      : 'Planets span both sides of the Rahu–Ketu nodal axis, so Kaal Sarp Yoga is not formed.',
    remedyOrGuidanceHi: hasKaalSarp
      ? 'जीवन में धैर्य और निरंतरता बनाए रखें। शिव आराधना, महामृत्युंजय मंत्र जाप तथा राहु-केतु शांति इस योग के संघर्ष को कम कर सकारात्मक परिणाम देती है।'
      : 'राहु-केतु के इस योग की कोई बाधा आपकी कुंडली में नहीं है।',
    remedyOrGuidanceEn: hasKaalSarp
      ? 'Consistency, Lord Shiva worship, and Mahamrityunjaya chanting balance intense nodal cycles.'
      : 'No Kaal Sarp nodal restriction affects this chart.',
    involvedPlanets: ['Rahu', 'Ketu'],
    involvedHouses: [rahu.house, ketu.house],
  });

  // 3. Gajakesari Yog (Guru in Kendra 1,4,7,10 from Chandra)
  const guruFromMoon = ((guru.rashiIndex - chandra.rashiIndex + 12) % 12) + 1;
  const hasGajakesari = [1, 4, 7, 10].includes(guruFromMoon);
  const gajakesariWeak =
    hasGajakesari &&
    (guru.dignity === 'नीच' || guru.isCombust || [6, 8, 12].includes(guru.house));
  items.push({
    id: 'gajakesari-yog',
    titleHi: 'गजकेसरी राजयोग',
    titleEn: 'Gajakesari Raj Yoga',
    category: 'राजयोग',
    present: hasGajakesari,
    statusType: !hasGajakesari ? 'absent' : gajakesariWeak ? 'partial' : 'full',
    statusLabelHi: hasGajakesari
      ? gajakesariWeak
        ? 'आंशिक गजकेसरी योग उपस्थित'
        : 'शुभ गजकेसरी योग उपस्थित'
      : 'अनुपस्थित',
    statusLabelEn: hasGajakesari ? (gajakesariWeak ? 'Partial' : 'Full Raj Yoga') : 'Absent',
    severityOrStrengthHi: hasGajakesari
      ? gajakesariWeak
        ? 'मध्यम (गुरु नीच/अस्त/त्रिक भाव)'
        : ['उच्च', 'मूलत्रिकोण', 'स्वराशि', 'मित्र राशि'].includes(guru.dignity)
          ? 'अत्यंत प्रबल'
          : 'शुभ'
      : 'सामान्य',
    severityOrStrengthEn: hasGajakesari
      ? gajakesariWeak
        ? 'Moderate (Attenuated)'
        : ['उच्च', 'मूलत्रिकोण', 'स्वराशि', 'मित्र राशि'].includes(guru.dignity)
          ? 'Very Strong'
          : 'Favorable'
      : 'Not Formed',
    explanationHi: hasGajakesari
      ? `देवगुरु बृहस्पति चंद्रमा से केंद्र (${guruFromMoon}वें भाव) में स्थित हैं। यह अत्यंत शुभ राजयोग माना जाता है जो व्यक्ति को बुद्धि, मान-सम्मान, नेतृत्व गुण और आर्थिक समृद्धि प्रदान करता है।${gajakesariWeak ? ' (नोट: गुरु की नीच/अस्त या त्रिक भाव स्थिति के कारण फल धीरे-धीरे प्राप्त होता है।)' : ''}`
      : `चंद्रमा से गुरु ${guruFromMoon}वें भाव में हैं (केंद्र 1, 4, 7, 10 में नहीं), अतः यह विशिष्ट योग नहीं बन रहा है।`,
    explanationEn: hasGajakesari
      ? `Jupiter occupies a Kendra (${guruFromMoon}th sign) from the Moon, forming Gajakesari Yoga for wisdom, leadership, and respect.${gajakesariWeak ? ' Strength is moderated due to Jupiter placement or combustion.' : ''}`
      : `Jupiter is ${guruFromMoon}th from the Moon (outside 1, 4, 7, 10 angles), so Gajakesari Yoga is absent.`,
    remedyOrGuidanceHi: hasGajakesari
      ? 'ज्ञान, शिक्षा, सलाहकार या प्रबंधन से जुड़े कार्यों में यह योग आपको विशेष ऊँचाई दिला सकता है।'
      : 'बृहस्पतिवार को गुरुजनों का सम्मान व ज्ञान अर्जन से गुरु का शुभ बल बढ़ता है।',
    remedyOrGuidanceEn: hasGajakesari
      ? 'Education, advisory roles, finance, and ethical leadership amplify this yoga.'
      : 'Honoring teachers and Thursday charity strengthen Jupiter naturally.',
    involvedPlanets: ['Guru', 'Chandra'],
    involvedHouses: Array.from(new Set([guru.house, chandra.house])),
    conditionsHi: 'चंद्रमा से गुरु केंद्र (1, 4, 7 या 10वें) भाव में हों।',
    conditionsEn: 'Jupiter placed in a Kendra (1, 4, 7, or 10) from the natal Moon.',
  });

  // 4. Budhaditya Yog (Surya + Budha in same sign)
  const hasBudhaditya = surya.rashiIndex === budha.rashiIndex;
  items.push({
    id: 'budhaditya-yog',
    titleHi: 'बुधादित्य योग',
    titleEn: 'Budhaditya Yoga',
    category: 'शुभ योग',
    present: hasBudhaditya,
    statusType: !hasBudhaditya ? 'absent' : budha.isCombust ? 'partial' : 'full',
    statusLabelHi: hasBudhaditya
      ? budha.isCombust
        ? 'आंशिक (बुध अस्त अवस्था)'
        : 'प्रबल बुधादित्य योग उपस्थित'
      : 'अनुपस्थित',
    statusLabelEn: hasBudhaditya ? (budha.isCombust ? 'Partial (Combust Mercury)' : 'Strong / Full') : 'Absent',
    severityOrStrengthHi: hasBudhaditya ? (budha.isCombust ? 'मध्यम' : 'प्रबल') : 'सामान्य',
    severityOrStrengthEn: hasBudhaditya ? (budha.isCombust ? 'Moderate' : 'Strong') : 'Not Formed',
    explanationHi: hasBudhaditya
      ? `सूर्य और बुध एक साथ ${surya.rashiNameHi} राशि (${surya.house}वें भाव) में स्थित हैं। यह योग प्रखर बुद्धि, संवाद कौशल, विश्लेषण क्षमता और प्रशासनिक सफलता का सूचक है।`
      : `सूर्य (${surya.rashiNameHi}) और बुध (${budha.rashiNameHi}) अलग-अलग राशियों में हैं।`,
    explanationEn: hasBudhaditya
      ? `Sun and Mercury conjoin in ${RASHIS[surya.rashiIndex].nameEn} (house ${surya.house}), conferring analytical sharpness, communication skill, and administrative intelligence.${budha.isCombust ? ' Mercury is combust, slightly muting external expression until nurtured.' : ''}`
      : `Sun (${RASHIS[surya.rashiIndex].nameEn}) and Mercury (${RASHIS[budha.rashiIndex].nameEn}) occupy different signs.`,
    remedyOrGuidanceHi: hasBudhaditya
      ? 'बौद्धिक कार्यों, लेखन, व्यापार, तकनीक या प्रशासन में आप शीघ्र निर्णय लेकर आगे बढ़ सकते हैं।'
      : 'सूर्य और बुध दोनों के अपने-अपने भावों में अलग शुभ प्रभाव मिलेंगे।',
    remedyOrGuidanceEn: hasBudhaditya
      ? 'Analytical roles, administration, writing, and business strategy benefit directly.'
      : 'Sun and Mercury deliver results independently through their respective houses.',
    involvedPlanets: ['Surya', 'Budha'],
    involvedHouses: Array.from(new Set([surya.house, budha.house])),
    conditionsHi: 'सूर्य और बुध एक ही राशि में हों तथा बुध अस्त न हो तो पूर्ण फल मिलता है।',
    conditionsEn: 'Sun and Mercury in the same sign; strongest when Mercury is outside combustion.',
  });

  // 5. Pancha Mahapurusha Yoga
  const mahapurushaList: {
    name: string;
    nameEn: string;
    planet: PlanetPosition;
  }[] = [
    { name: 'रुचक राजयोग (मंगल)', nameEn: 'Ruchaka (Mars)', planet: mangal },
    { name: 'भद्र राजयोग (बुध)', nameEn: 'Bhadra (Mercury)', planet: budha },
    { name: 'हंस राजयोग (गुरु)', nameEn: 'Hamsa (Jupiter)', planet: guru },
    { name: 'मालव्य राजयोग (शुक्र)', nameEn: 'Malavya (Venus)', planet: shukra },
    { name: 'शश राजयोग (शनि)', nameEn: 'Shasha (Saturn)', planet: shani },
  ];

  const activeMahapurusha = mahapurushaList.filter(
    (m) =>
      [1, 4, 7, 10].includes(m.planet.house) &&
      ['उच्च', 'मूलत्रिकोण', 'स्वराशि'].includes(m.planet.dignity)
  );

  items.push({
    id: 'pancha-mahapurusha',
    titleHi:
      activeMahapurusha.length > 0
        ? `पंच महापुरुष योग: ${activeMahapurusha.map((x) => x.name).join(', ')}`
        : 'पंच महापुरुष राजयोग',
    titleEn:
      activeMahapurusha.length > 0
        ? `Panch Mahapurusha Yoga: ${activeMahapurusha.map((x) => x.nameEn).join(', ')}`
        : 'Panch Mahapurusha Raj Yoga',
    category: 'राजयोग',
    present: activeMahapurusha.length > 0,
    statusType: activeMahapurusha.length > 0 ? 'full' : 'absent',
    statusLabelHi:
      activeMahapurusha.length > 0 ? 'विशिष्ट राजयोग उपस्थित' : 'अनुपस्थित',
    statusLabelEn: activeMahapurusha.length > 0 ? 'Present (Classical)' : 'Absent',
    severityOrStrengthHi: activeMahapurusha.length > 0 ? 'अत्यंत श्रेष्ठ' : 'सामान्य',
    severityOrStrengthEn: activeMahapurusha.length > 0 ? 'Exceptional' : 'Not Formed',
    explanationHi:
      activeMahapurusha.length > 0
        ? `${activeMahapurusha
            .map((x) => `${x.planet.nameHi} (${x.planet.house}वें भाव में ${x.planet.dignity})`)
            .join(' तथा ')} केंद्र भाव में स्थित हैं। वैदिक शास्त्रों में इसे उच्च सफलता, प्रतिष्ठा और दीर्घकालीन सुख देने वाला दुर्लभ राजयोग माना गया है।`
        : 'मंगल, बुध, गुरु, शुक्र या शनि में से कोई भी ग्रह एक साथ केंद्र भाव (1, 4, 7, 10) और अपनी स्व/मूलत्रिकोण/उच्च राशि में नहीं है।',
    explanationEn:
      activeMahapurusha.length > 0
        ? `${activeMahapurusha.map((x) => `${x.planet.nameEn} (${DIGNITY_EN_MAP[x.planet.dignity]} in house ${x.planet.house})`).join(' and ')} form this rare classical Raj Yoga granting stature, capability, and lasting prosperity.`
        : 'None of Mars, Mercury, Jupiter, Venus, or Saturn occupy a Kendra (1, 4, 7, 10) in exaltation, Mool Trikona, or own sign.',
    remedyOrGuidanceHi:
      activeMahapurusha.length > 0
        ? 'इस ग्रह की महादशा या अंतर्दशा में जीवन में बड़े सकारात्मक परिवर्तन व पदोन्नति के योग बनते हैं।'
        : 'अन्य केंद्र-त्रिकोण संबंधों से राजयोग व सफलता प्राप्त होती है।',
    remedyOrGuidanceEn:
      activeMahapurusha.length > 0
        ? 'Major elevations often manifest during the Mahadasha or Antardasha of the Yoga-forming planet.'
        : 'Other Kendra-Trikona linkages provide career and status growth.',
    involvedPlanets: activeMahapurusha.map((x) => x.planet.id),
    involvedHouses: Array.from(new Set(activeMahapurusha.map((x) => x.planet.house))),
  });

  // 6. Kendra-Trikona Rajyog (Lord of Kendra & Lord of Trikona conjunct, mutual aspect or exchange)
  const getLordOfHouse = (h: number) => {
    const signIdx = (lagnaRashiIndex + h - 1) % 12;
    return getP(RASHIS[signIdx].lordId);
  };
  const kendraLords = [1, 4, 7, 10].map((h) => ({ h, p: getLordOfHouse(h) }));
  const trikonaLords = [1, 5, 9].map((h) => ({ h, p: getLordOfHouse(h) }));
  const ktPairs: string[] = [];
  const ktPairsEn: string[] = [];
  const ktPlanets = new Set<string>();
  const ktHouses = new Set<number>();

  for (const k of kendraLords) {
    for (const t of trikonaLords) {
      if (k.p.id === t.p.id) continue;
      if (k.p.house === t.p.house) {
        ktPairs.push(`${k.h}वें व ${t.h}वें भाव के स्वामी (${k.p.nameHi} + ${t.p.nameHi}) की ${k.p.house}वें भाव में युति`);
        ktPairsEn.push(`Lords of H${k.h} & H${t.h} (${k.p.nameEn} + ${t.p.nameEn}) conjunct in H${k.p.house}`);
        ktPlanets.add(k.p.id);
        ktPlanets.add(t.p.id);
        ktHouses.add(k.p.house);
      } else if (
        getAspectedHouses(k.p.id, k.p.house, rahuKetuAspects).includes(t.p.house) &&
        getAspectedHouses(t.p.id, t.p.house, rahuKetuAspects).includes(k.p.house)
      ) {
        ktPairs.push(`${k.h}वें व ${t.h}वें भाव के स्वामी (${k.p.nameHi} ↔ ${t.p.nameHi}) का परस्पर दृष्टि संबंध`);
        ktPairsEn.push(`Lords of H${k.h} & H${t.h} (${k.p.nameEn} ↔ ${t.p.nameEn}) in mutual aspect`);
        ktPlanets.add(k.p.id);
        ktPlanets.add(t.p.id);
        ktHouses.add(k.p.house);
        ktHouses.add(t.p.house);
      }
    }
  }
  const uniqueKt = Array.from(new Set(ktPairs));
  const uniqueKtEn = Array.from(new Set(ktPairsEn));
  items.push({
    id: 'kendra-trikona-rajyog',
    titleHi: 'केंद्र-त्रिकोण राजयोग',
    titleEn: 'Kendra-Trikona Raj Yoga',
    category: 'राजयोग',
    present: uniqueKt.length > 0,
    statusType: uniqueKt.length > 0 ? 'full' : 'absent',
    statusLabelHi: uniqueKt.length > 0 ? 'राजयोग उपस्थित' : 'अनुपस्थित',
    statusLabelEn: uniqueKt.length > 0 ? 'Present' : 'Absent',
    severityOrStrengthHi: uniqueKt.length > 0 ? 'शुभ राजयोग' : 'सामान्य',
    severityOrStrengthEn: uniqueKt.length > 0 ? 'Strong Raj Yoga' : 'Not Formed',
    explanationHi:
      uniqueKt.length > 0
        ? `आपकी कुंडली में ${uniqueKt.slice(0, 2).join(' तथा ')} बन रही है। केंद्र (विष्णु स्थान) और त्रिकोण (लक्ष्मी स्थान) के स्वामियों का संबंध कार्यसिद्धि और समृद्धि लाता है।`
        : 'केंद्र और त्रिकोण भावों के स्वामियों की सीधी युति या समसप्तक दृष्टि नहीं बन रही है।',
    explanationEn:
      uniqueKt.length > 0
        ? `Formed by ${uniqueKtEn.slice(0, 2).join(' and ')}, uniting angular authority with trinal fortune.`
        : 'No direct conjunction or mutual aspect between distinct Kendra and Trikona lords.',
    remedyOrGuidanceHi:
      uniqueKt.length > 0
        ? 'इन दोनों ग्रहों की दशा-अंतर्दशा में करियर और आर्थिक उन्नति के श्रेष्ठ अवसर प्राप्त होते हैं।'
        : 'भावेशों की अपनी स्थिति और नवांश बल के अनुसार शुभ फल मिलते हैं।',
    remedyOrGuidanceEn:
      uniqueKt.length > 0
        ? 'Dashas linking these two lords open major leadership and prosperity windows.'
        : 'Individual house lords still yield results according to dignity and Navamsha.',
    involvedPlanets: Array.from(ktPlanets),
    involvedHouses: Array.from(ktHouses),
  });

  // 7. Dhan Yoga (Wealth Combination: 2nd, 5th, 9th, 11th, 1st lords connected)
  const wealthLords = [
    { h: 2, p: getLordOfHouse(2) },
    { h: 5, p: getLordOfHouse(5) },
    { h: 9, p: getLordOfHouse(9) },
    { h: 11, p: getLordOfHouse(11) },
    { h: 1, p: getLordOfHouse(1) },
  ];
  const dhanLinksHi: string[] = [];
  const dhanLinksEn: string[] = [];
  const dhanPlanets = new Set<string>();
  const dhanHouses = new Set<number>();

  for (let i = 0; i < wealthLords.length; i++) {
    for (let j = i + 1; j < wealthLords.length; j++) {
      const a = wealthLords[i];
      const b = wealthLords[j];
      if (a.p.id === b.p.id) continue;
      if (a.h === 1 && ![2, 11].includes(b.h)) continue;
      if (a.p.house === b.p.house) {
        dhanLinksHi.push(`${a.h}वें व ${b.h}वें भाव के स्वामी (${a.p.nameHi} + ${b.p.nameHi}) की ${a.p.house}वें भाव में युति`);
        dhanLinksEn.push(`H${a.h} & H${b.h} lords (${a.p.nameEn} + ${b.p.nameEn}) conjunct in H${a.p.house}`);
        dhanPlanets.add(a.p.id);
        dhanPlanets.add(b.p.id);
        dhanHouses.add(a.p.house);
      } else if (a.p.house === b.h && b.p.house === a.h) {
        dhanLinksHi.push(`${a.h}वें व ${b.h}वें स्वामी (${a.p.nameHi} ↔ ${b.p.nameHi}) का स्थान परिवर्तन`);
        dhanLinksEn.push(`Mutual exchange between H${a.h} & H${b.h} lords (${a.p.nameEn} ↔ ${b.p.nameEn})`);
        dhanPlanets.add(a.p.id);
        dhanPlanets.add(b.p.id);
        dhanHouses.add(a.h);
        dhanHouses.add(b.h);
      }
    }
  }
  const hasDhanYoga = dhanLinksHi.length > 0;
  items.push({
    id: 'dhan-yoga',
    titleHi: 'धन योग (संपत्ति एवं आय संयोग)',
    titleEn: 'Dhan Yoga (Wealth Combination)',
    category: 'शुभ योग',
    present: hasDhanYoga,
    statusType: hasDhanYoga ? 'full' : 'absent',
    statusLabelHi: hasDhanYoga ? 'धन योग उपस्थित' : 'आंशिक / स्वतंत्र धन बल',
    statusLabelEn: hasDhanYoga ? 'Present' : 'Absent (Independent)',
    severityOrStrengthHi: dhanLinksHi.length >= 2 ? 'अत्यंत समृद्ध' : hasDhanYoga ? 'शुभ धन योग' : 'सामान्य',
    severityOrStrengthEn: dhanLinksHi.length >= 2 ? 'Strong Wealth Alignment' : hasDhanYoga ? 'Active' : 'Moderate',
    explanationHi: hasDhanYoga
      ? `${dhanLinksHi.slice(0, 2).join(' तथा ')} बन रहा है। 2, 5, 9 व 11वें भाव के स्वामियों का संबंध संचित धन, निवेश और निरंतर आय को बल देता है।`
      : `धन (2), पंचम (5), भाग्य (9) व लाभ (11) भाव के स्वामियों की सीधी युति या परिवर्तन नहीं है; आर्थिक स्थिति इन स्वामियों के व्यक्तिगत बल से चलेगी।`,
    explanationEn: hasDhanYoga
      ? `Formed by ${dhanLinksEn.slice(0, 2).join(' and ')}. Linking wealth (2, 11) and trinal (5, 9) lords strengthens long-term financial accumulation.`
      : 'No direct conjunction or exchange among 2nd, 5th, 9th, and 11th lords; wealth relies on individual lord strengths and Dasha timing.',
    remedyOrGuidanceHi: hasDhanYoga
      ? 'अनुशासित बचत, दीर्घकालिक निवेश और संबंधित ग्रहों की दशा में वित्तीय विस्तार से श्रेष्ठ लाभ मिलेगा।'
      : 'धनेश और लाभेश के अनुकूल समय तथा योजनाबद्ध निवेश से आर्थिक स्थिरता बढ़ती है।',
    remedyOrGuidanceEn: hasDhanYoga
      ? 'Long-term investing and strategic expansion during these lords’ Dashas multiply wealth.'
      : 'Disciplined saving and alignment with 2nd/11th lord Dashas steadily build prosperity.',
    involvedPlanets: Array.from(dhanPlanets),
    involvedHouses: Array.from(dhanHouses),
  });

  // 8. Chandra-Mangal Yoga (Chandra + Mangal conjunct or mutual 7th aspect)
  const hasChandraMangalConj = chandra.rashiIndex === mangal.rashiIndex;
  const hasChandraMangalAspect = Math.abs(chandra.house - mangal.house) === 6;
  const hasChandraMangal = hasChandraMangalConj || hasChandraMangalAspect;
  items.push({
    id: 'chandra-mangal-yog',
    titleHi: 'चंद्र-मंगल लक्ष्मी योग',
    titleEn: 'Chandra-Mangal Yoga',
    category: 'शुभ योग',
    present: hasChandraMangal,
    statusType: hasChandraMangalConj ? 'full' : hasChandraMangalAspect ? 'partial' : 'absent',
    statusLabelHi: hasChandraMangalConj
      ? 'पूर्ण धन योग उपस्थित'
      : hasChandraMangalAspect
        ? 'समसप्तक चंद्र-मंगल योग'
        : 'अनुपस्थित',
    statusLabelEn: hasChandraMangalConj ? 'Present (Conjunction)' : hasChandraMangalAspect ? 'Partial (Mutual Aspect)' : 'Absent',
    severityOrStrengthHi: hasChandraMangal ? 'सक्रिय' : 'सामान्य',
    severityOrStrengthEn: hasChandraMangal ? 'Active' : 'Not Formed',
    explanationHi: hasChandraMangalConj
      ? `चंद्रमा और मंगल ${chandra.house}वें भाव (${chandra.rashiNameHi}) में एक साथ स्थित हैं। यह योग व्यापारिक सूझबूझ, साहस और स्वयं के प्रयासों से धन अर्जन की क्षमता देता है।`
      : hasChandraMangalAspect
        ? `चंद्रमा (${chandra.house}वाँ) और मंगल (${mangal.house}वाँ) परस्पर समसप्तक दृष्टि में हैं, जो उद्यमशीलता और आर्थिक सक्रियता बढ़ाता है।`
        : `चंद्रमा और मंगल में न तो युति है और न ही परस्पर समसप्तक दृष्टि संबंध।`,
    explanationEn: hasChandraMangalConj
      ? `Moon and Mars conjoin in house ${chandra.house} (${RASHIS[chandra.rashiIndex].nameEn}), supporting enterprise, decisiveness, and self-earned wealth.`
      : hasChandraMangalAspect
        ? `Moon (H${chandra.house}) and Mars (H${mangal.house}) exchange a mutual 7th aspect, energizing financial drive.`
        : 'Moon and Mars neither conjoin nor share a mutual 7th opposition.',
    remedyOrGuidanceHi: hasChandraMangal
      ? 'भावनाओं में बहकर जल्दबाज़ी में वित्तीय निर्णय लेने से बचें तो यह योग अत्यधिक लाभकारी रहेगा।'
      : 'नियमित वित्तीय अनुशासन से चंद्र और मंगल दोनों अपने-अपने भावों में शुभ परिणाम देते हैं।',
    remedyOrGuidanceEn: hasChandraMangal
      ? 'Avoid impulsive emotional spending; disciplined execution turns drive into sustained gains.'
      : 'Moon and Mars act through their individual house placements.',
    involvedPlanets: hasChandraMangal ? ['Chandra', 'Mangal'] : [],
    involvedHouses: hasChandraMangal ? Array.from(new Set([chandra.house, mangal.house])) : [],
  });

  // 9. Guru Chandal (awareness if present)
  const hasGuruChandal = guru.rashiIndex === rahu.rashiIndex || guru.rashiIndex === ketu.rashiIndex;
  if (hasGuruChandal) {
    items.push({
      id: 'guru-chandal-yog',
      titleHi: 'गुरु-चांडाल योग',
      titleEn: 'Guru-Chandal Yoga',
      category: 'अन्य योग',
      present: true,
      statusType: 'full',
      statusLabelHi: 'युति उपस्थित (सावधानी योग्य)',
      statusLabelEn: 'Present (Conjunction)',
      severityOrStrengthHi: 'मिश्रित',
      severityOrStrengthEn: 'Mixed / Unconventional',
      explanationHi: `गुरु और ${guru.rashiIndex === rahu.rashiIndex ? 'राहु' : 'केतु'} एक ही राशि (${guru.rashiNameHi}, ${guru.house}वाँ भाव) में स्थित हैं। यह व्यक्ति को अपरंपरागत सोच व शोध क्षमता देता है, किंतु कभी-कभी निर्णय में भ्रम या बड़े-बुजुर्गों से वैचारिक मतभेद दे सकता है।`,
      explanationEn: `Jupiter conjoins ${guru.rashiIndex === rahu.rashiIndex ? 'Rahu' : 'Ketu'} in ${RASHIS[guru.rashiIndex].nameEn} (house ${guru.house}), encouraging unconventional thought and research while requiring ethical discernment.`,
      remedyOrGuidanceHi: 'किसी अनुभवी गुरु या मार्गदर्शक की सलाह लेकर महत्वपूर्ण निर्णय लेना और नैतिक मूल्यों पर टिके रहना अत्यंत लाभदायक है।',
      remedyOrGuidanceEn: 'Seek wise mentorship before major commitments and stay anchored in ethical clarity.',
      involvedPlanets: ['Guru', guru.rashiIndex === rahu.rashiIndex ? 'Rahu' : 'Ketu'],
      involvedHouses: [guru.house],
    });
  }

  // 10. Vipreet Rajyog (6/8/12 lords in 6/8/12 with cancellation check against weak/combust/Lagna-conjunct)
  const lagnaLord = getLordOfHouse(1);
  const dusthanaLords = [6, 8, 12]
    .map((h) => ({ h, p: getLordOfHouse(h) }))
    .filter((x) => [6, 8, 12].includes(x.p.house));
  const strongVipreet = dusthanaLords.filter(
    (x) => x.p.dignity !== 'नीच' && !x.p.isCombust && x.p.id !== lagnaLord.id
  );
  const hasVipreetRaw = dusthanaLords.length > 0;
  const vipreetCancelled = hasVipreetRaw && strongVipreet.length === 0;

  items.push({
    id: 'vipreet-rajyog',
    titleHi: 'विपरीत राजयोग (हर्ष/सरल/विमल)',
    titleEn: 'Vipreet Raj Yoga (Harsha / Sarala / Vimala)',
    category: 'राजयोग',
    present: hasVipreetRaw,
    cancelled: vipreetCancelled,
    statusType: !hasVipreetRaw ? 'absent' : vipreetCancelled ? 'cancelled' : 'full',
    statusLabelHi: !hasVipreetRaw
      ? 'अनुपस्थित'
      : vipreetCancelled
        ? 'आंशिक / क्षीण विपरीत राजयोग'
        : 'विपरीत राजयोग उपस्थित',
    statusLabelEn: !hasVipreetRaw ? 'Absent' : vipreetCancelled ? 'Weak / Attenuated' : 'Present',
    severityOrStrengthHi: !hasVipreetRaw ? 'सामान्य' : vipreetCancelled ? 'संघर्ष के साथ मध्यम' : 'चुनौती के बाद सफलता',
    severityOrStrengthEn: !hasVipreetRaw ? 'Not Formed' : vipreetCancelled ? 'Moderate' : 'Rise After Adversity',
    explanationHi: hasVipreetRaw
      ? `${dusthanaLords
          .map((d) => `${d.h}वें भाव के स्वामी ${d.p.nameHi} (${d.p.house}वें भाव में, ${d.p.dignity})`)
          .join(', ')} स्थित हैं। यह योग शुरुआती संघर्ष के बाद अचानक बड़ी सफलता और विपरीत परिस्थितियों से उबरने की अद्भुत शक्ति देता है।`
      : '6, 8 या 12वें भाव के कोई भी स्वामी त्रिक भावों (6, 8, 12) में स्थित नहीं हैं।',
    explanationEn: hasVipreetRaw
      ? `Dusthana lord(s) ${dusthanaLords.map((d) => `${d.p.nameEn} (H${d.h} lord in H${d.p.house})`).join(', ')} create Vipreet Raj Yoga, turning crises or competition into breakthroughs.`
      : 'No 6th, 8th, or 12th house lord occupies houses 6, 8, or 12.',
    remedyOrGuidanceHi: hasVipreetRaw
      ? 'कठिन समय में धैर्य न खोएँ; आपकी कुंडली में बाधाओं को अवसर में बदलने की क्षमता विद्यमान है।'
      : 'भावेशों की अपनी स्थिति के अनुसार नियमित और संतुलित परिणाम प्राप्त होते हैं।',
    remedyOrGuidanceEn: hasVipreetRaw
      ? 'Persistence during turbulent phases converts competitive hurdles into unexpected advancement.'
      : 'Steady karma remains the key driver without extreme reversals.',
    involvedPlanets: dusthanaLords.map((d) => d.p.id),
    involvedHouses: Array.from(new Set(dusthanaLords.map((d) => d.p.house))),
  });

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
  declinationDeg?: number;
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
  julianDayTT?: number;
  ephemerisPrecision?: 'SWIEPH' | 'MOSEPH';
  dstStatus?: DstStatus;
  timezoneOffsetMinutes?: number;
  calculationAudit?: CalculationAuditInfo;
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
    julianDayTT,
    ephemerisPrecision,
    dstStatus,
    timezoneOffsetMinutes,
    calculationAudit,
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
    dashaYearConvention: '365.2425',
    rahuKetuAspects: 'parashari_5_7_9',
  };
  const rahuKetuAspects: RahuKetuAspectTradition =
    effectiveSettings.rahuKetuAspects ?? 'parashari_5_7_9';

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
    const { dignity, isMoolTrikona } = evaluateDignity(id, rashiIndex, degInSign);
    const functionalNature = getFunctionalNature(id, lordshipHouses);

    return {
      id,
      nameHi: meta.nameHi,
      shortHi: meta.shortHi,
      nameEn: meta.nameEn,
      longitude: lon,
      rashiIndex,
      rashiNameHi: rashiMeta.nameHi,
      rashiNameEn: rashiMeta.nameEn,
      rashiLordId: rashiMeta.lordId,
      rashiLordHi: rashiMeta.lordHi,
      rashiLordEn: GRAHA_META[rashiMeta.lordId].nameEn,
      degreeInSign: degInSign,
      degreeFormatted: formatDegMinSec(degInSign),
      nakshatraIndex: nakIdx,
      nakshatraNameHi: nakMeta.nameHi,
      nakshatraNameEn: nakMeta.nameEn,
      nakshatraLordId: nakMeta.lordId,
      nakshatraLordHi: nakMeta.lordHi,
      nakshatraLordEn: nakMeta.lordEn,
      pada,
      house,
      bhavaChalitHouse,
      navamsaRashiIndex,
      navamsaRashiNameHi: RASHIS[navamsaRashiIndex].nameHi,
      navamsaRashiNameEn: RASHIS[navamsaRashiIndex].nameEn,
      navamsaHouse,
      isRetrograde,
      isCombust,
      isMoolTrikona,
      dignity,
      dignityEn: DIGNITY_EN_MAP[dignity],
      nature: meta.nature,
      functionalNature,
      functionalNatureEn: FUNCTIONAL_NATURE_EN_MAP[functionalNature],
      lordshipHouses,
      aspectsToHouses: getAspectedHouses(id, house, rahuKetuAspects),
      conjunctions: [],
      conjunctionIds: [],
      aspectsFromPlanets: [],
      mutualAspectsWith: [],
      speedDegPerDay: Number(speed.toFixed(4)),
    };
  });

  const isNaturalMalefic = (id: GrahaId) => ['Surya', 'Mangal', 'Shani', 'Rahu', 'Ketu'].includes(id);

  const planets: PlanetPosition[] = basePlanets.map((p) => {
    const conjunctOthers = basePlanets.filter(
      (other) => other.id !== p.id && other.rashiIndex === p.rashiIndex
    );
    const aspectsFromPlanets = basePlanets
      .filter((other) => other.id !== p.id && other.aspectsToHouses.includes(p.house))
      .map((other) => other.id);
    const mutualAspectsWith = basePlanets
      .filter(
        (other) =>
          other.id !== p.id &&
          p.aspectsToHouses.includes(other.house) &&
          other.aspectsToHouses.includes(p.house)
      )
      .map((other) => other.id);
    const maleficTouchCount =
      conjunctOthers.filter((o) => isNaturalMalefic(o.id)).length +
      aspectsFromPlanets.filter((aid) => isNaturalMalefic(aid)).length;

    return {
      ...p,
      conjunctions: conjunctOthers.map((other) => other.nameHi),
      conjunctionIds: conjunctOthers.map((other) => other.id),
      aspectsFromPlanets,
      mutualAspectsWith,
      avasthas: computePlanetaryAvasthas({
        id: p.id,
        rashiIndex: p.rashiIndex,
        degInSign: p.degreeInSign,
        dignity: p.dignity,
        isCombust: p.isCombust,
        isRetrograde: p.isRetrograde,
        maleficTouchCount,
      }),
    };
  });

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
  const daysPerYear = resolveDashaDaysPerYear(effectiveSettings.dashaYearConvention);
  const houses = buildHouseAnalyses(ascRashiIndex, planets, bhavaCusps, rahuKetuAspects);
  const ashtakvarga = calculateAshtakvarga(ascRashiIndex, planets);
  const { mahadashas: rawMahadashas, currentMahadasha: rawCurrentMd, currentAntardasha: rawCurrentAd } =
    calculateVimshottariDasha(moon.longitude, birthUtc, now, daysPerYear);
  const mahadashas = attachPratyantardasha(rawMahadashas, now, daysPerYear);
  const currentMahadasha = rawCurrentMd
    ? mahadashas.find((m) => m.startDate === rawCurrentMd.startDate && m.lordId === rawCurrentMd.lordId) ?? rawCurrentMd
    : null;
  const currentAntardasha =
    currentMahadasha?.antardashas.find((a) => a.isCurrent) ?? rawCurrentAd;

  const baseYogas = analyzeYogasAndDoshas(ascRashiIndex, planets, rahuKetuAspects);
  const yogasAndDoshas = computeExpandedYogasAndDoshas(baseYogas, ascendant, planets, houses);
  const lifeAreas = buildLifeAreasAnalysis(
    ascendant,
    planets,
    houses,
    yogasAndDoshas
  );

  const declinationsById: Partial<Record<GrahaId, number>> = {};
  for (const rb of rawBodies) {
    if (typeof rb.declinationDeg === 'number') {
      declinationsById[rb.id] = rb.declinationDeg;
    }
  }

  const divisionalCharts = computeAllDivisionalCharts(ascendant, planets);
  const specialCharts = computeSpecialCharts(ascendant, planets, houses, {
    declinationsById,
    rahuKetuAspects,
  });
  const multiDasha = computeMultiDashas(ascendant, planets, birthUtc, now);

  const baseResult: KundliResult = {
    birthDetails: { ...details, settings: effectiveSettings },
    calculationSettings: effectiveSettings,
    engineName,
    utcTimestampIso: birthUtc.toISOString(),
    julianDay: Number(julianDayUT.toFixed(6)),
    julianDayTT: julianDayTT !== undefined ? Number(julianDayTT.toFixed(6)) : undefined,
    ephemerisPrecision,
    dstStatus,
    timezoneOffsetMinutes,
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
    calculationAudit,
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
