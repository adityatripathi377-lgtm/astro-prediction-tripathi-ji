import sweph from 'sweph';
import {
  calculateDailyPanchangWithSwissEph,
  ensureSwissEphConfig,
  getBodySiderealAtJdET,
  getSweSiderealMode,
  utcDateToJd,
} from './swissPanchangService.ts';
import { calculateKundliWithSwissEph } from './swissEphemerisEngine.ts';
import { localDateTimeToUTC, NAKSHATRAS, normalizeDeg, RASHIS } from './vedicEngine.ts';
import type {
  AyanamsaCode,
  BirthDetails,
  CityOption,
  KundliResult,
  MuhuratCategoryId,
  MuhuratCategorySpec,
  MuhuratDayResult,
  MuhuratFactorCheck,
  MuhuratLagnaWindow,
  MuhuratSearchResponse,
  PersonalizedMuhuratDetail,
} from '../types/kundli.ts';

export const MUHURAT_CATEGORIES: MuhuratCategorySpec[] = [
  {
    id: 'vivah',
    nameHi: 'विवाह मुहूर्त (Vivah)',
    nameEn: 'Marriage (Vivah)',
    shortDescHi: 'गुरु-शुक्र उदय, खरमास-वर्जन, शुभ नक्षत्र व लग्न शुद्धि सहित विवाह मुहूर्त।',
    shortDescEn: 'Marriage timing requiring Jupiter/Venus strength, no Kharmas, pure Tithi & Nakshatra.',
    classicalBasisHi: 'मुहूर्त चिंतामणि (विवाह प्रकरण) एवं धर्मसिंधु',
    classicalBasisEn: 'Muhurta Chintamani (Vivaha Prakarana) & Dharma Sindhu',
  },
  {
    id: 'griha_pravesh',
    nameHi: 'गृह प्रवेश मुहूर्त (Griha Pravesh)',
    nameEn: 'Griha Pravesh (Housewarming)',
    shortDescHi: 'स्थिर लग्न, पंचक व भद्रा रहित, गुरु-शुक्र बल एवं शुभ तिथि सहित गृह प्रवेश।',
    shortDescEn: 'Housewarming preferring Sthira Lagna, Panchak-free & Bhadra-free windows.',
    classicalBasisHi: 'वास्तुराजवल्लभ एवं मुहूर्त चिंतामणि',
    classicalBasisEn: 'Vastu Rajavallabha & Muhurta Chintamani',
  },
  {
    id: 'bhoomi_pujan',
    nameHi: 'भूमि पूजन / नींव मुहूर्त (Bhoomi Pujan)',
    nameEn: 'Bhoomi Pujan (Foundation)',
    shortDescHi: 'भूमि खनन व शिलान्यास हेतु स्थिर नक्षत्र, भद्रा व पंचक शुद्धि।',
    shortDescEn: 'Foundation laying with fixed Nakshatras and Panchak/Bhadra clearance.',
    classicalBasisHi: 'विश्वकर्मा प्रकाश एवं मुहूर्त गणपति',
    classicalBasisEn: 'Vishwakarma Prakasha & Muhurta Ganapati',
  },
  {
    id: 'vastu_puja',
    nameHi: 'वास्तु पूजा मुहूर्त (Vastu Puja)',
    nameEn: 'Vastu Puja',
    shortDescHi: 'वास्तु शांति, गृह शुद्धि व वास्तु दोष निवारण पूजन मुहूर्त।',
    shortDescEn: 'Vastu Shanti and spatial harmony ritual timings.',
    classicalBasisHi: 'बृहत् संहिता (वास्तुविद्या) एवं धर्मसिंधु',
    classicalBasisEn: 'Brihat Samhita & Dharma Sindhu',
  },
  {
    id: 'vehicle_purchase',
    nameHi: 'वाहन क्रय मुहूर्त (Vehicle Purchase)',
    nameEn: 'Vehicle Purchase',
    shortDescHi: 'चर व क्षिप्र नक्षत्र, शुभ वार एवं राहुकाल रहित वाहन क्रय समय।',
    shortDescEn: 'Movable/swift Nakshatras & weekday purity for vehicle acquisition.',
    classicalBasisHi: 'मुहूर्त चिंतामणि (यात्रा व वाहन)',
    classicalBasisEn: 'Muhurta Chintamani (Vahana & Yatra)',
  },
  {
    id: 'business_opening',
    nameHi: 'व्यापार / उद्योग प्रारंभ (Business Opening)',
    nameEn: 'Business Opening',
    shortDescHi: 'लघु, ध्रुव व चर नक्षत्र एवं बुध-गुरु बल आधारित व्यवसाय प्रारंभ।',
    shortDescEn: 'Auspicious launch windows for new enterprises and commercial partnerships.',
    classicalBasisHi: 'मुहूर्त पारिजात एवं ज्योतिष रत्नमाला',
    classicalBasisEn: 'Muhurta Parijata & Jyotisha Ratnamala',
  },
  {
    id: 'shop_office_opening',
    nameHi: 'दुकान / कार्यालय उद्घाटन (Shop & Office)',
    nameEn: 'Shop & Office Opening',
    shortDescHi: 'प्रतिष्ठान, शोरूम व ऑफिस शुभारंभ हेतु लाभ-अमृत व लग्न शुद्धि।',
    shortDescEn: 'Showroom, shop & office inauguration Muhurat with Labh/Amrit windows.',
    classicalBasisHi: 'मुहूर्त चिंतामणि (व्यापार प्रकरण)',
    classicalBasisEn: 'Muhurta Chintamani (Commercial Inauguration)',
  },
  {
    id: 'property_purchase',
    nameHi: 'संपत्ति / भूमि क्रय (Property Purchase)',
    nameEn: 'Property / Real Estate Purchase',
    shortDescHi: 'मकान, प्लॉट व अचल संपत्ति पंजीयन हेतु पारंपरिक भूमि नक्षत्र शुद्धि।',
    shortDescEn: 'Land, home, and real-estate registry dates with traditional property Nakshatras.',
    classicalBasisHi: 'मुहूर्त कल्पद्रुम (संपत्ति व क्रय)',
    classicalBasisEn: 'Muhurta Kalpadruma (Property Acquisition)',
  },
  {
    id: 'namkaran',
    nameHi: 'नामकरण संस्कार (Namkaran)',
    nameEn: 'Namkaran (Naming Ceremony)',
    shortDescHi: 'शिशु नामकरण हेतु गण्डमूल-शांति, मृदु व क्षिप्र नक्षत्र एवं तिथि शुद्धि।',
    shortDescEn: 'Naming ceremony with soft/auspicious Nakshatras & weekday check.',
    classicalBasisHi: 'गृह्यसूत्र एवं संस्कार प्रकाश',
    classicalBasisEn: 'Grihya Sutra & Samskara Prakasha',
  },
  {
    id: 'annaprashan',
    nameHi: 'अन्नप्राशन संस्कार (Annaprashan)',
    nameEn: 'Annaprashan (First Solid Food)',
    shortDescHi: 'शिशु के प्रथम अन्न ग्रहण हेतु सौम्य वार व शुभ नक्षत्र मुहूर्त।',
    shortDescEn: 'Baby’s first solid food ritual aligned with gentle Nakshatras.',
    classicalBasisHi: 'धर्मसिंधु एवं संस्कार रत्नमाला',
    classicalBasisEn: 'Dharma Sindhu & Samskara Ratnamala',
  },
  {
    id: 'mundan',
    nameHi: 'मुंडन / चूड़ाकर्म (Mundan)',
    nameEn: 'Mundan (Chudakarma)',
    shortDescHi: 'गुरु-शुक्र उदय, खरमास वर्जन एवं मृदु/क्षिप्र नक्षत्र युक्त मुंडन मुहूर्त।',
    shortDescEn: 'Tonsure ceremony avoiding Guru/Shukra Asta, Kharmas & Tuesdays.',
    classicalBasisHi: 'निर्णयसिंधु (चूड़ाकर्म प्रकरण)',
    classicalBasisEn: 'Nirnaya Sindhu (Chudakarma)',
  },
  {
    id: 'upanayan',
    nameHi: 'उपनयन / यज्ञोपवीत (Upanayan)',
    nameEn: 'Upanayan (Sacred Thread)',
    shortDescHi: 'उत्तरायण बल, गुरु-शुक्र शुद्धि व शुक्ल पक्ष आधारित उपनयन मुहूर्त।',
    shortDescEn: 'Sacred thread ritual prioritizing Shukla Paksha & Guru/Shukra clarity.',
    classicalBasisHi: 'मुहूर्त चिंतामणि (संस्कार प्रकरण)',
    classicalBasisEn: 'Muhurta Chintamani (Upanayan)',
  },
  {
    id: 'vidyarambh',
    nameHi: 'विद्यारंभ / अक्षराभ्यास (Vidyarambh)',
    nameEn: 'Vidyarambh (Education Start)',
    shortDescHi: 'अध्ययन, गुरुकुल या नवीन विद्या प्रारंभ हेतु बुध-गुरु शुभ संयोग।',
    shortDescEn: 'Initiation of formal learning with Mercury/Jupiter-aligned Nakshatras.',
    classicalBasisHi: 'सरस्वती रहस्य एवं संस्कार विधि',
    classicalBasisEn: 'Classical Vidyarambha Muhurta Vidhi',
  },
  {
    id: 'travel',
    nameHi: 'शुभ यात्रा मुहूर्त (Travel / Yatra)',
    nameEn: 'Travel & Yatra',
    shortDescHi: 'चर नक्षत्र, भद्रा निषेध व दिशाशूल संकेत सहित यात्रा मुहूर्त।',
    shortDescEn: 'Journey departure timings checking movable Nakshatras & Bhadra.',
    classicalBasisHi: 'नारद संहिता (यात्रा प्रकरण)',
    classicalBasisEn: 'Narada Samhita (Yatra Prakarana)',
  },
  {
    id: 'yagya_havan',
    nameHi: 'यज्ञ, हवन व अनुष्ठान (Yagya & Havan)',
    nameEn: 'Yagya & Havan',
    shortDescHi: 'वैदिक हवन, रुद्राभिषेक व शांति अनुष्ठान हेतु शुद्ध तिथि-नक्षत्र योग।',
    shortDescEn: 'Sacred fire ritual and Vedic recitation timings.',
    classicalBasisHi: 'कर्मकांड भास्कर एवं धर्मसिंधु',
    classicalBasisEn: 'Karmakanda Bhaskara & Dharma Sindhu',
  },
  {
    id: 'deity_installation',
    nameHi: 'मूर्ति / देव प्राण-प्रतिष्ठा (Pran Pratishtha)',
    nameEn: 'Deity Installation (Pran Pratishtha)',
    shortDescHi: 'स्थिर लग्न, गुरु-शुक्र उदय, ध्रुव नक्षत्र व शुक्ल पक्ष युक्त प्रतिष्ठा मुहूर्त।',
    shortDescEn: 'Temple/home deity consecration requiring strict Sthira Lagna & Shukla Paksha.',
    classicalBasisHi: 'प्रतिष्ठा महोदधि एवं मुहूर्त चिंतामणि',
    classicalBasisEn: 'Pratishtha Mahodadhi & Muhurta Chintamani',
  },
  {
    id: 'new_project_launch',
    nameHi: 'नया प्रोजेक्ट / सॉफ्टवेयर लॉन्च (Project Launch)',
    nameEn: 'New Project Launch',
    shortDescHi: 'नए उत्पाद, स्टार्टअप, अनुबंध या तकनीकी कार्य प्रारंभ का शुभ समय।',
    shortDescEn: 'Launch dates for projects, products, agreements, and ventures.',
    classicalBasisHi: 'आधुनिक व्यापार व कार्यसिद्धि मुहूर्त सिद्धांत',
    classicalBasisEn: 'Applied Karyasiddhi Muhurta Principles',
  },
  {
    id: 'general_puja',
    nameHi: 'सामान्य पूजा व संकल्प (General Puja)',
    nameEn: 'General Puja & Worship',
    shortDescHi: 'दैनिक सत्यनारायण कथा, गृह पूजा व अभिजीत-अमृत चौघड़िया मुहूर्त।',
    shortDescEn: 'Everyday devotional pujas, Satyanarayan Katha & sankalpa timings.',
    classicalBasisHi: 'धर्मसिंधु एवं दैनिक पंचांग नियम',
    classicalBasisEn: 'Dharma Sindhu & Daily Panchang Rules',
  },
];

interface CategoryRuleConfig {
  goodTithis: number[]; // 1..15
  avoidAmavasya: boolean;
  avoidPurnima?: boolean;
  preferShukla: boolean;
  goodVaras: number[]; // 0=Sun..6=Sat
  goodNaks: number[]; // 0..26
  requireGuruShukraUdaya: boolean;
  avoidKharmas: boolean;
  avoidAdhikMaas: boolean;
  avoidPanchak: boolean;
  avoidBhadraPrithvi: boolean;
  preferSthiraLagna?: boolean;
  preferCharaLagna?: boolean;
}

const DHURVA_NAKS = [3, 11, 20, 25]; // Rohini, U.Phalguni, U.Ashadha, U.Bhadrapada
const KSHIPRA_NAKS = [0, 7, 12, 21]; // Ashwini, Pushya, Hasta, Abhijit/Shravana
const MRIDU_NAKS = [4, 13, 16, 26]; // Mrigashira, Chitra, Anuradha, Revati
const CHARA_NAKS = [6, 14, 21, 22, 23]; // Punarvasu, Swati, Shravana, Dhanishta, Shatabhisha

const CATEGORY_RULES: Record<MuhuratCategoryId, CategoryRuleConfig> = {
  vivah: {
    goodTithis: [2, 3, 5, 7, 10, 11, 12, 13],
    avoidAmavasya: true,
    preferShukla: false,
    goodVaras: [0, 1, 3, 4, 5],
    goodNaks: [3, 4, 9, 11, 12, 14, 16, 18, 20, 21, 25, 26],
    requireGuruShukraUdaya: true,
    avoidKharmas: true,
    avoidAdhikMaas: true,
    avoidPanchak: true,
    avoidBhadraPrithvi: true,
  },
  griha_pravesh: {
    goodTithis: [2, 3, 5, 7, 10, 11, 12, 13],
    avoidAmavasya: true,
    preferShukla: true,
    goodVaras: [1, 3, 4, 5, 6],
    goodNaks: [3, 4, 11, 13, 16, 20, 22, 25, 26, 7],
    requireGuruShukraUdaya: true,
    avoidKharmas: true,
    avoidAdhikMaas: true,
    avoidPanchak: true,
    avoidBhadraPrithvi: true,
    preferSthiraLagna: true,
  },
  bhoomi_pujan: {
    goodTithis: [1, 2, 3, 5, 7, 10, 11, 12, 13],
    avoidAmavasya: true,
    preferShukla: true,
    goodVaras: [1, 3, 4, 5, 6],
    goodNaks: [...DHURVA_NAKS, 4, 7, 12, 13, 14, 16, 26],
    requireGuruShukraUdaya: true,
    avoidKharmas: true,
    avoidAdhikMaas: true,
    avoidPanchak: true,
    avoidBhadraPrithvi: true,
    preferSthiraLagna: true,
  },
  vastu_puja: {
    goodTithis: [2, 3, 5, 7, 10, 11, 12, 13, 15],
    avoidAmavasya: true,
    preferShukla: true,
    goodVaras: [1, 3, 4, 5],
    goodNaks: [0, 3, 4, 7, 11, 12, 13, 14, 16, 20, 21, 25, 26],
    requireGuruShukraUdaya: false,
    avoidKharmas: true,
    avoidAdhikMaas: false,
    avoidPanchak: true,
    avoidBhadraPrithvi: true,
    preferSthiraLagna: true,
  },
  vehicle_purchase: {
    goodTithis: [1, 2, 3, 5, 6, 7, 10, 11, 12, 13, 15],
    avoidAmavasya: true,
    preferShukla: false,
    goodVaras: [0, 1, 3, 4, 5],
    goodNaks: [...KSHIPRA_NAKS, ...CHARA_NAKS, 4, 13, 26],
    requireGuruShukraUdaya: false,
    avoidKharmas: false,
    avoidAdhikMaas: false,
    avoidPanchak: false,
    avoidBhadraPrithvi: true,
    preferCharaLagna: true,
  },
  business_opening: {
    goodTithis: [1, 2, 3, 5, 7, 10, 11, 12, 13, 15],
    avoidAmavasya: true,
    preferShukla: true,
    goodVaras: [0, 1, 3, 4, 5],
    goodNaks: [...DHURVA_NAKS, ...KSHIPRA_NAKS, 4, 13, 14, 16, 26],
    requireGuruShukraUdaya: false,
    avoidKharmas: true,
    avoidAdhikMaas: false,
    avoidPanchak: false,
    avoidBhadraPrithvi: true,
  },
  shop_office_opening: {
    goodTithis: [2, 3, 5, 6, 7, 10, 11, 12, 13],
    avoidAmavasya: true,
    preferShukla: true,
    goodVaras: [1, 3, 4, 5],
    goodNaks: [0, 3, 7, 11, 12, 13, 14, 16, 20, 21, 25, 26],
    requireGuruShukraUdaya: false,
    avoidKharmas: true,
    avoidAdhikMaas: false,
    avoidPanchak: false,
    avoidBhadraPrithvi: true,
  },
  property_purchase: {
    goodTithis: [1, 2, 3, 5, 7, 10, 11, 12, 13],
    avoidAmavasya: true,
    preferShukla: false,
    goodVaras: [3, 4, 5, 6],
    goodNaks: [4, 6, 8, 9, 10, 15, 16, 18, 19, 24, 26],
    requireGuruShukraUdaya: false,
    avoidKharmas: true,
    avoidAdhikMaas: false,
    avoidPanchak: false,
    avoidBhadraPrithvi: true,
    preferSthiraLagna: true,
  },
  namkaran: {
    goodTithis: [1, 2, 3, 5, 6, 7, 10, 11, 12, 13, 15],
    avoidAmavasya: true,
    preferShukla: true,
    goodVaras: [1, 3, 4, 5],
    goodNaks: [0, 3, 4, 6, 7, 11, 12, 14, 16, 20, 21, 22, 23, 25, 26],
    requireGuruShukraUdaya: false,
    avoidKharmas: false,
    avoidAdhikMaas: false,
    avoidPanchak: false,
    avoidBhadraPrithvi: true,
  },
  annaprashan: {
    goodTithis: [2, 3, 5, 7, 10, 11, 12, 13],
    avoidAmavasya: true,
    preferShukla: true,
    goodVaras: [1, 3, 4, 5],
    goodNaks: [0, 3, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26],
    requireGuruShukraUdaya: false,
    avoidKharmas: true,
    avoidAdhikMaas: true,
    avoidPanchak: false,
    avoidBhadraPrithvi: true,
  },
  mundan: {
    goodTithis: [2, 3, 5, 7, 10, 11, 13],
    avoidAmavasya: true,
    avoidPurnima: true,
    preferShukla: true,
    goodVaras: [1, 3, 4, 5],
    goodNaks: [0, 4, 6, 7, 12, 13, 14, 21, 22, 23, 26],
    requireGuruShukraUdaya: true,
    avoidKharmas: true,
    avoidAdhikMaas: true,
    avoidPanchak: false,
    avoidBhadraPrithvi: true,
  },
  upanayan: {
    goodTithis: [2, 3, 5, 7, 10, 11, 12],
    avoidAmavasya: true,
    avoidPurnima: true,
    preferShukla: true,
    goodVaras: [0, 1, 3, 4, 5],
    goodNaks: [0, 6, 7, 12, 13, 14, 16, 21, 22, 26],
    requireGuruShukraUdaya: true,
    avoidKharmas: true,
    avoidAdhikMaas: true,
    avoidPanchak: true,
    avoidBhadraPrithvi: true,
  },
  vidyarambh: {
    goodTithis: [2, 3, 5, 6, 7, 10, 11, 12, 13],
    avoidAmavasya: true,
    preferShukla: true,
    goodVaras: [0, 1, 3, 4, 5],
    goodNaks: [0, 3, 6, 7, 12, 13, 14, 21, 22, 26],
    requireGuruShukraUdaya: false,
    avoidKharmas: false,
    avoidAdhikMaas: false,
    avoidPanchak: false,
    avoidBhadraPrithvi: true,
  },
  travel: {
    goodTithis: [2, 3, 5, 6, 7, 10, 11, 12, 13],
    avoidAmavasya: true,
    preferShukla: false,
    goodVaras: [0, 1, 3, 4, 5],
    goodNaks: [0, 4, 6, 7, 12, 16, 21, 22, 26],
    requireGuruShukraUdaya: false,
    avoidKharmas: false,
    avoidAdhikMaas: false,
    avoidPanchak: true,
    avoidBhadraPrithvi: true,
    preferCharaLagna: true,
  },
  yagya_havan: {
    goodTithis: [1, 2, 3, 5, 7, 10, 11, 12, 13, 15],
    avoidAmavasya: true,
    preferShukla: true,
    goodVaras: [0, 1, 3, 4, 5],
    goodNaks: [0, 3, 7, 11, 12, 14, 16, 20, 21, 25, 26],
    requireGuruShukraUdaya: false,
    avoidKharmas: false,
    avoidAdhikMaas: false,
    avoidPanchak: false,
    avoidBhadraPrithvi: true,
  },
  deity_installation: {
    goodTithis: [2, 3, 5, 7, 10, 11, 12, 13],
    avoidAmavasya: true,
    preferShukla: true,
    goodVaras: [0, 1, 3, 4, 5],
    goodNaks: [...DHURVA_NAKS, ...MRIDU_NAKS, 0, 7, 12, 21],
    requireGuruShukraUdaya: true,
    avoidKharmas: true,
    avoidAdhikMaas: true,
    avoidPanchak: true,
    avoidBhadraPrithvi: true,
    preferSthiraLagna: true,
  },
  new_project_launch: {
    goodTithis: [1, 2, 3, 5, 6, 7, 10, 11, 12, 13, 15],
    avoidAmavasya: true,
    preferShukla: true,
    goodVaras: [0, 1, 3, 4, 5],
    goodNaks: [...DHURVA_NAKS, ...KSHIPRA_NAKS, 13, 14, 16, 22, 26],
    requireGuruShukraUdaya: false,
    avoidKharmas: false,
    avoidAdhikMaas: false,
    avoidPanchak: false,
    avoidBhadraPrithvi: true,
  },
  general_puja: {
    goodTithis: [1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15],
    avoidAmavasya: false,
    preferShukla: false,
    goodVaras: [0, 1, 2, 3, 4, 5, 6],
    goodNaks: Array.from({ length: 27 }, (_, i) => i),
    requireGuruShukraUdaya: false,
    avoidKharmas: false,
    avoidAdhikMaas: false,
    avoidPanchak: false,
    avoidBhadraPrithvi: false,
  },
};

const TARA_NAMES = [
  { num: 1, hi: 'जन्म तारा', en: 'Janma Tara', good: false },
  { num: 2, hi: 'संपत तारा', en: 'Sampat Tara', good: true },
  { num: 3, hi: 'विपत तारा', en: 'Vipat Tara', good: false },
  { num: 4, hi: 'क्षेम तारा', en: 'Kshema Tara', good: true },
  { num: 5, hi: 'प्रत्यरि तारा', en: 'Pratyari Tara', good: false },
  { num: 6, hi: 'साधक तारा', en: 'Sadhaka Tara', good: true },
  { num: 7, hi: 'नैधन (वध) तारा', en: 'Naidhana (Vadha) Tara', good: false },
  { num: 8, hi: 'मित्र तारा', en: 'Mitra Tara', good: true },
  { num: 9, hi: 'अति-मित्र तारा', en: 'Ati-Mitra Tara', good: true },
];

const STHIRA_RASHIS = new Set([1, 4, 7, 10]); // Taurus, Leo, Scorpio, Aquarius
const CHARA_RASHIS = new Set([0, 3, 6, 9]); // Aries, Cancer, Libra, Capricorn

function fmtLocalTimeShort(ms: number, timezone: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(ms));
}

function computeDaytimeLagnaWindows(params: {
  dateIso: string;
  city: CityOption;
  rule: CategoryRuleConfig;
  janmaMoonRashiIdx?: number;
}): MuhuratLagnaWindow[] {
  const { dateIso, city, rule, janmaMoonRashiIdx } = params;
  const tz = city.timezone || 'Asia/Kolkata';
  const startUtc = localDateTimeToUTC(dateIso, '06:00:00', tz);
  const endUtc = localDateTimeToUTC(dateIso, '18:30:00', tz);
  const stepMs = 30 * 60000;

  const segments: { rashiIdx: number; startMs: number; endMs: number }[] = [];
  for (let ms = startUtc.getTime(); ms < endUtc.getTime(); ms += stepMs) {
    const { jdUT } = utcDateToJd(new Date(ms));
    const hRes = sweph.houses_ex(
      jdUT,
      sweph.constants.SEFLG_SIDEREAL,
      city.latitude,
      city.longitude,
      'W'
    );
    const ascLon = normalizeDeg(hRes.data.points[0]);
    const rashiIdx = Math.floor(ascLon / 30);
    const last = segments[segments.length - 1];
    if (!last || last.rashiIdx !== rashiIdx) {
      segments.push({ rashiIdx, startMs: ms, endMs: ms + stepMs });
    } else {
      last.endMs = ms + stepMs;
    }
  }

  return segments
    .map((seg) => {
      const rashi = RASHIS[seg.rashiIdx];
      let score = 65;
      let noteHi = 'सामान्य शुद्ध लग्न';
      let noteEn = 'Standard auspicious Lagna';

      if (rule.preferSthiraLagna && STHIRA_RASHIS.has(seg.rashiIdx)) {
        score = 92;
        noteHi = 'स्थिर लग्न (गृह प्रवेश / प्रतिष्ठा / भूमि हेतु श्रेष्ठ)';
        noteEn = 'Sthira (Fixed) Lagna — ideal for stability & consecration';
      } else if (rule.preferCharaLagna && CHARA_RASHIS.has(seg.rashiIdx)) {
        score = 90;
        noteHi = 'चर लग्न (यात्रा व वाहन हेतु श्रेष्ठ)';
        noteEn = 'Chara (Movable) Lagna — ideal for vehicles & travel';
      } else if ([1, 2, 5, 6, 8, 11].includes(seg.rashiIdx)) {
        score = 82;
        noteHi = 'सौम्य ग्रह स्वामी लग्न (शुभ)';
        noteEn = 'Benefic-ruled Lagna';
      }

      if (janmaMoonRashiIdx !== undefined) {
        const houseFromMoon = ((seg.rashiIdx - janmaMoonRashiIdx + 12) % 12) + 1;
        if (houseFromMoon === 8) {
          score -= 35;
          noteHi = 'जन्म राशि से अष्टम लग्न (लग्न शुद्धि हेतु टालें)';
          noteEn = '8th Lagna from Natal Moon (avoid for personal rituals)';
        }
      }

      return {
        lagnaRashiHi: rashi.nameHi,
        lagnaRashiEn: rashi.nameEn,
        startLocal: fmtLocalTimeShort(seg.startMs, tz),
        endLocal: fmtLocalTimeShort(seg.endMs, tz),
        score,
        noteHi,
        noteEn,
      };
    })
    .filter((w) => w.score >= 70)
    .slice(0, 4);
}

function addDaysIso(dateIso: string, delta: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

export function searchMuhuratsWithSwissEph(params: {
  categoryId: MuhuratCategoryId;
  startDateIso: string;
  endDateIso: string;
  city: CityOption;
  ayanamsa?: AyanamsaCode;
  birthDetails?: BirthDetails | null;
}): MuhuratSearchResponse {
  const { mode } = ensureSwissEphConfig();
  const ayanamsa = params.ayanamsa ?? 'LAHIRI';
  sweph.set_sid_mode(getSweSiderealMode(ayanamsa), 0, 0);

  const spec =
    MUHURAT_CATEGORIES.find((c) => c.id === params.categoryId) || MUHURAT_CATEGORIES[0];
  const rule = CATEGORY_RULES[spec.id] || CATEGORY_RULES.general_puja;

  let kundli: KundliResult | null = null;
  if (params.birthDetails) {
    kundli = calculateKundliWithSwissEph(params.birthDetails);
  }

  const janmaRashiIdx = kundli?.moonSignInfo.rashiIndex;
  const janmaMoonNakIdx = kundli
    ? kundli.planets.find((p) => p.id === 'Chandra')?.nakshatraIndex
    : undefined;

  const days: MuhuratDayResult[] = [];
  let cursor = params.startDateIso;
  let guruAstaDays = 0;
  let shukraAstaDays = 0;
  let kharmasDays = 0;
  let adhikMaasDays = 0;

  for (let i = 0; i < 60; i++) {
    if (cursor > params.endDateIso) break;

    const panchang = calculateDailyPanchangWithSwissEph({
      dateIso: cursor,
      city: params.city,
      ayanamsa,
    });

    const noonUtc = localDateTimeToUTC(cursor, '12:00:00', params.city.timezone || 'Asia/Kolkata');
    const { jdET } = utcDateToJd(noonUtc);
    const sun = getBodySiderealAtJdET(jdET, sweph.constants.SE_SUN);
    const guru = getBodySiderealAtJdET(jdET, sweph.constants.SE_JUPITER);
    const shukra = getBodySiderealAtJdET(jdET, sweph.constants.SE_VENUS);

    const wrapDiff = (a: number, b: number) => {
      let d = Math.abs(normalizeDeg(a) - normalizeDeg(b));
      if (d > 180) d = 360 - d;
      return d;
    };

    const isGuruAsta = wrapDiff(guru.lon, sun.lon) <= 11;
    const isShukraAsta = wrapDiff(shukra.lon, sun.lon) <= (shukra.speed < 0 ? 8 : 10);
    const sunSignIdx = Math.floor(sun.lon / 30);
    const isKharmas = sunSignIdx === 8 || sunSignIdx === 11;
    const isAdhik = Boolean(panchang.isAdhikMaas);

    if (isGuruAsta) guruAstaDays++;
    if (isShukraAsta) shukraAstaDays++;
    if (isKharmas) kharmasDays++;
    if (isAdhik) adhikMaasDays++;

    const nakIdx = panchang.nakshatraSpans?.[0]?.index ?? 0;
    const tithiIdx = panchang.tithiSpans?.[0]?.index ?? 0;
    const tithiNum = panchang.tithiNumber;
    const isAmavasya = tithiIdx === 29;
    const isPurnima = tithiIdx === 14;
    const isShukla = tithiIdx < 15;
    const weekday = panchang.weekdayIndex ?? 0;

    const factors: MuhuratFactorCheck[] = [];
    const doshaFlagsHi: string[] = [];
    const doshaFlagsEn: string[] = [];
    let score = 100;

    // 1. Guru & Shukra Asta
    if (rule.requireGuruShukraUdaya) {
      const passed = !isGuruAsta && !isShukraAsta;
      if (!passed) {
        score -= 45;
        if (isGuruAsta) {
          doshaFlagsHi.push('गुरु अस्त');
          doshaFlagsEn.push('Jupiter Combust');
        }
        if (isShukraAsta) {
          doshaFlagsHi.push('शुक्र अस्त');
          doshaFlagsEn.push('Venus Combust');
        }
      }
      factors.push({
        id: 'guru_shukra',
        labelHi: 'गुरु एवं शुक्र उदय शुद्धि',
        labelEn: 'Jupiter & Venus Visibility',
        passed,
        severity: passed ? 'pass' : 'blocker',
        detailHi: passed
          ? 'गुरु व शुक्र दोनों उदित हैं (कोई तारा अस्त दोष नहीं)।'
          : `${isGuruAsta ? 'गुरु अस्त ' : ''}${isShukraAsta ? 'शुक्र अस्त ' : ''}होने से यह मांगलिक कार्य वर्जित है।`,
        detailEn: passed
          ? 'Both Jupiter and Venus are uncombust and visible.'
          : 'Restricted due to Guru/Shukra Asta (combustion).',
      });
    }

    // 2. Kharmas / Solar Sankranti check
    const hasSankranti = Boolean(panchang.sankrantiInfo?.hasSankrantiToday);
    if (rule.avoidKharmas) {
      const passed = !isKharmas && !hasSankranti;
      if (!passed) {
        score -= isKharmas ? 40 : 18;
        if (isKharmas) {
          doshaFlagsHi.push('खरमास सक्रिय');
          doshaFlagsEn.push('Kharmas Active');
        }
        if (hasSankranti) {
          doshaFlagsHi.push('सूर्य संक्रांति दिन');
          doshaFlagsEn.push('Surya Sankranti Day');
        }
      }
      factors.push({
        id: 'kharmas',
        labelHi: 'सूर्य संक्रांति / खरमास नियम',
        labelEn: 'Solar Sankranti / Kharmas Check',
        passed,
        severity: isKharmas ? 'blocker' : hasSankranti ? 'caution' : 'pass',
        detailHi: isKharmas
          ? 'सूर्य धनु या मीन में होने से खरमास सक्रिय है (इस संस्कार हेतु वर्जित)।'
          : hasSankranti
            ? 'आज संक्रांति प्रवेश दिवस होने से मुख्य संस्कार टालना उचित है।'
            : 'सूर्य संक्रांति व खरमास से मुक्त शुभ काल।',
        detailEn: isKharmas
          ? 'Sun in Sagittarius/Pisces triggers Kharmas prohibition.'
          : hasSankranti
            ? 'Solar ingress day — avoid major auspicious starts.'
            : 'Free from Kharmas and Sankranti boundary.',
      });
    }

    // 3. Adhik Maas check
    if (rule.avoidAdhikMaas) {
      const passed = !isAdhik;
      if (!passed) {
        score -= 40;
        doshaFlagsHi.push('अधिक मास');
        doshaFlagsEn.push('Adhik Maas');
      }
      factors.push({
        id: 'adhik_maas',
        labelHi: 'अधिक मास / मलमास नियम',
        labelEn: 'Adhik Maas Eligibility',
        passed,
        severity: passed ? 'pass' : 'blocker',
        detailHi: passed
          ? 'शुद्ध चंद्र मास है (अधिक मास नहीं)।'
          : 'अधिक मास में विवाह, गृहप्रवेश व संस्कार कार्य वर्जित रहते हैं।',
        detailEn: passed
          ? 'Standard pure lunar month.'
          : 'Adhik Maas — major ceremonies are traditionally avoided.',
      });
    }

    // 4. Tithi Shuddhi
    const tithiBaseOk =
      rule.goodTithis.includes(tithiNum) &&
      !(rule.avoidAmavasya && isAmavasya) &&
      !(rule.avoidPurnima && isPurnima);
    const shuklaBonusOk = !rule.preferShukla || isShukla;
    const tithiPassed = tithiBaseOk && (shuklaBonusOk || spec.id === 'general_puja');
    if (!tithiBaseOk) {
      score -= isAmavasya ? 35 : 22;
      doshaFlagsHi.push(`तिथि अशुद्धि (${panchang.tithiNameHi})`);
      doshaFlagsEn.push(`Tithi Restriction (${panchang.tithiNameEn})`);
    } else if (!shuklaBonusOk) {
      score -= 10;
    }
    factors.push({
      id: 'tithi',
      labelHi: 'तिथि शुद्धि',
      labelEn: 'Tithi Purity',
      passed: tithiPassed,
      severity: !tithiBaseOk ? 'blocker' : !shuklaBonusOk ? 'caution' : 'pass',
      detailHi: `${panchang.pakshaHi} ${panchang.tithiNameHi} — ${
        tithiPassed
          ? 'इस कार्य हेतु शास्त्रसम्मत शुभ तिथि।'
          : !tithiBaseOk
            ? 'रिक्ता/अशुभ तिथि के कारण उपयुक्त नहीं।'
            : 'कृष्ण पक्ष होने से मध्यम (शुक्ल पक्ष अधिक श्रेष्ठ)।'
      }`,
      detailEn: `${panchang.pakshaEn || ''} ${panchang.tithiNameEn} — ${
        tithiPassed ? 'Favorable Tithi.' : !tithiBaseOk ? 'Unsuitable Tithi for this category.' : 'Moderate (Shukla Paksha preferred).'
      }`,
    });

    // 5. Nakshatra Shuddhi
    const nakPassed = rule.goodNaks.includes(nakIdx);
    if (!nakPassed) {
      score -= 24;
      doshaFlagsHi.push(`नक्षत्र (${panchang.nakshatraNameHi})`);
      doshaFlagsEn.push(`Nakshatra (${panchang.nakshatraNameEn || ''})`);
    }
    factors.push({
      id: 'nakshatra',
      labelHi: 'नक्षत्र शुद्धि',
      labelEn: 'Nakshatra Compatibility',
      passed: nakPassed,
      severity: nakPassed ? 'pass' : 'blocker',
      detailHi: `${panchang.nakshatraNameHi} नक्षत्र — ${
        nakPassed ? 'इस मुहूर्त श्रेणी के लिए श्रेष्ठ नक्षत्र।' : 'इस कार्य के मानक नक्षत्र वर्ग में नहीं।'
      }`,
      detailEn: `${panchang.nakshatraNameEn || panchang.nakshatraNameHi} — ${
        nakPassed ? 'Recommended Nakshatra for this ceremony.' : 'Not in preferred Nakshatra list.'
      }`,
    });

    // 6. Vara Shuddhi
    const varaPassed = rule.goodVaras.includes(weekday);
    if (!varaPassed) {
      score -= 12;
      doshaFlagsHi.push(`वार (${panchang.varaHi})`);
      doshaFlagsEn.push(`Weekday (${panchang.varaEn})`);
    }
    factors.push({
      id: 'vara',
      labelHi: 'वार शुद्धि',
      labelEn: 'Weekday (Vara) Rule',
      passed: varaPassed,
      severity: varaPassed ? 'pass' : 'caution',
      detailHi: `${panchang.varaHi} — ${varaPassed ? 'अनुकूल वार।' : 'कम अनुकूल वार (सौम्य वार श्रेष्ठ)।'}`,
      detailEn: `${panchang.varaEn} — ${varaPassed ? 'Auspicious weekday.' : 'Less preferred weekday for this ritual.'}`,
    });

    // 7. Panchak & Bhadra check
    const panchakBlocked = rule.avoidPanchak && Boolean(panchang.panchak?.active);
    const bhadraBlocked = rule.avoidBhadraPrithvi && Boolean(panchang.bhadra?.auspiciousToAvoid);
    if (panchakBlocked) {
      score -= 25;
      doshaFlagsHi.push(panchang.panchak?.typeHi || 'पंचक');
      doshaFlagsEn.push(panchang.panchak?.typeEn || 'Panchak');
    }
    if (bhadraBlocked) {
      score -= 18;
      doshaFlagsHi.push('पृथ्वी लोक भद्रा');
      doshaFlagsEn.push('Prithvi Bhadra');
    }
    factors.push({
      id: 'panchak_bhadra',
      labelHi: 'पंचक व भद्रा शुद्धि',
      labelEn: 'Panchak & Bhadra Check',
      passed: !panchakBlocked && !bhadraBlocked,
      severity: panchakBlocked ? 'blocker' : bhadraBlocked ? 'caution' : 'pass',
      detailHi:
        !panchakBlocked && !bhadraBlocked
          ? 'पंचक एवं मृत्युलोक भद्रा दोष से मुक्त।'
          : `${panchakBlocked ? `${panchang.panchak?.typeHi} सक्रिय। ` : ''}${
              bhadraBlocked ? `भद्रा (${panchang.bhadra?.startLocal} – ${panchang.bhadra?.endLocal}) टालें।` : ''
            }`,
      detailEn:
        !panchakBlocked && !bhadraBlocked
          ? 'Clear of Panchak and Prithvi Bhadra restrictions.'
          : `${panchakBlocked ? 'Panchak active. ' : ''}${
              bhadraBlocked ? `Avoid Prithvi Bhadra (${panchang.bhadra?.startLocal}–${panchang.bhadra?.endLocal}).` : ''
            }`,
    });

    // 8. Lagna Shuddhi windows
    const lagnaWindows = computeDaytimeLagnaWindows({
      dateIso: cursor,
      city: params.city,
      rule,
      janmaMoonRashiIdx: janmaRashiIdx,
    });

    // 9. Personalized Tara Bala & Chandra Bala (Module 6)
    let personalized: PersonalizedMuhuratDetail | null = null;
    if (kundli && janmaRashiIdx !== undefined && janmaMoonNakIdx !== undefined) {
      const transitMoonRashiIdx = Math.floor(
        getBodySiderealAtJdET(jdET, sweph.constants.SE_MOON).lon / 30
      );
      const houseFromJanmaMoon = ((transitMoonRashiIdx - janmaRashiIdx + 12) % 12) + 1;
      const chandraGoodHouses = [1, 2, 3, 5, 6, 7, 9, 10, 11];
      const chandraBalaPassed = chandraGoodHouses.includes(houseFromJanmaMoon);
      const chandraIs8th = houseFromJanmaMoon === 8;

      const taraIdx0 = ((nakIdx - janmaMoonNakIdx + 27) % 27) % 9;
      const taraMeta = TARA_NAMES[taraIdx0];
      const taraBalaPassed = taraMeta.good;

      let pScore = score;
      if (!chandraBalaPassed) pScore -= chandraIs8th ? 30 : 18;
      if (!taraBalaPassed) pScore -= 22;
      pScore = Math.max(0, Math.min(100, pScore));

      const mdName = kundli.currentMahadasha?.lordNameHi || 'प्रमुख';
      const adName = kundli.currentAntardasha?.lordNameHi || 'सहायक';

      personalized = {
        janmaRashiHi: kundli.moonSignInfo.rashiNameHi,
        janmaRashiEn: RASHIS[janmaRashiIdx].nameEn,
        janmaNakshatraHi: kundli.moonSignInfo.nakshatraNameHi,
        janmaNakshatraIndex: janmaMoonNakIdx,
        transitMoonRashiHi: panchang.moonRashiHi,
        houseFromJanmaMoon,
        chandraBalaPassed,
        chandraBalaNoteHi: chandraBalaPassed
          ? `गोचर चंद्र जन्म राशि से ${houseFromJanmaMoon}वें भाव में — चंद्रबल शुभ।`
          : `गोचर चंद्र जन्म राशि से ${houseFromJanmaMoon}वें भाव में (${chandraIs8th ? 'अष्टम चंद्र — घातक' : 'कमजोर चंद्रबल'})।`,
        chandraBalaNoteEn: chandraBalaPassed
          ? `Transit Moon in ${houseFromJanmaMoon}th from Natal Moon — Chandra Bala supportive.`
          : `Transit Moon in ${houseFromJanmaMoon}th from Natal Moon — weak Chandra Bala.`,
        taraNumber: taraMeta.num,
        taraNameHi: taraMeta.hi,
        taraNameEn: taraMeta.en,
        taraBalaPassed,
        taraBalaNoteHi: taraBalaPassed
          ? `${taraMeta.hi} (${taraMeta.num}/9) — अत्यंत अनुकूल ताराबल।`
          : `${taraMeta.hi} (${taraMeta.num}/9) — व्यक्तिगत ताराबल प्रतिकूल।`,
        taraBalaNoteEn: taraBalaPassed
          ? `${taraMeta.en} (${taraMeta.num}/9) — Favorable Tara Bala.`
          : `${taraMeta.en} (${taraMeta.num}/9) — Unfavorable Tara Bala.`,
        natalDashaSupportHi: `सक्रिय विम्शोत्तरी दशा: ${mdName} / ${adName} — कर्म एवं संकल्प में धैर्यपूर्ण समन्वय रखें।`,
        natalDashaSupportEn: `Active Vimshottari Dasha: ${mdName} / ${adName} — align initiation with steady preparation.`,
        personalizedScore: pScore,
        personalizedVerdictHi:
          pScore >= 72 && chandraBalaPassed && taraBalaPassed
            ? 'व्यक्तिगत कुंडली व सामान्य पंचांग दोनों से अति-शुभ'
            : pScore >= 55
              ? 'मध्यम अनुकूल (राहुकाल व भद्रा छोड़कर विचारणीय)'
              : 'व्यक्तिगत चंद्र/ताराबल या सामान्य दोष के कारण उपयुक्त नहीं',
        personalizedVerdictEn:
          pScore >= 72 && chandraBalaPassed && taraBalaPassed
            ? 'Highly Suitable (General + Personal Kundli Aligned)'
            : pScore >= 55
              ? 'Moderately Suitable (Avoid Rahu Kaal / Doshas)'
              : 'Not Recommended for Personal Chart',
      };
    }

    const clampedGeneral = Math.max(0, Math.min(100, score));
    const hasBlocker = factors.some((f) => f.severity === 'blocker');
    const isGenerallyAuspicious = !hasBlocker && clampedGeneral >= 70;

    const avoidWindows = [
      `राहुकाल: ${panchang.rahuKaal}`,
      ...(panchang.bhadra?.active ? [`भद्रा: ${panchang.bhadra.startLocal}–${panchang.bhadra.endLocal}`] : []),
      ...(panchang.varjyam ? [`वर्ज्यम्: ${panchang.varjyam}`] : []),
    ];

    const bestWindowLocal =
      lagnaWindows[0]
        ? `${lagnaWindows[0].startLocal} – ${lagnaWindows[0].endLocal} (${lagnaWindows[0].lagnaRashiHi} लग्न) · अभिजीत: ${panchang.abhijitMuhurat}`
        : `अमृत/अभिजीत: ${panchang.abhijitMuhurat}`;

    days.push({
      dateIso: cursor,
      varaHi: panchang.varaHi,
      varaEn: panchang.varaEn,
      tithiNameHi: panchang.tithiNameHi,
      tithiNameEn: panchang.tithiNameEn,
      pakshaHi: panchang.pakshaHi,
      nakshatraNameHi: panchang.nakshatraNameHi,
      nakshatraNameEn: panchang.nakshatraNameEn || panchang.nakshatraNameHi,
      yogaNameHi: panchang.yogaNameHi,
      karanaNameHi: panchang.karanaNameHi,
      hinduMonthHi: panchang.hinduMonthHi || '',
      sunriseLocal: panchang.sunriseLocal,
      sunsetLocal: panchang.sunsetLocal,
      bestWindowLocal,
      avoidWindows,
      lagnaWindows,
      generalScore: clampedGeneral,
      isGenerallyAuspicious,
      verdictHi: isGenerallyAuspicious
        ? 'उत्तम शुभ मुहूर्त'
        : clampedGeneral >= 55
          ? 'मध्यम / विशेष परिहार सहित'
          : 'वर्जित / अनुपयुक्त दिवस',
      verdictEn: isGenerallyAuspicious
        ? 'Auspicious Muhurat'
        : clampedGeneral >= 55
          ? 'Moderate / Conditional'
          : 'Avoid / Inauspicious',
      factors,
      doshaFlagsHi,
      doshaFlagsEn,
      personalized,
    });

    cursor = addDaysIso(cursor, 1);
  }

  const auspiciousCount = days.filter((d) =>
    kundli ? (d.personalized?.personalizedScore ?? 0) >= 68 && d.isGenerallyAuspicious : d.isGenerallyAuspicious
  ).length;

  return {
    category: spec,
    startDateIso: params.startDateIso,
    endDateIso: params.endDateIso,
    locationNameHi: params.city.nameHi,
    locationNameEn: params.city.nameEn,
    timezone: params.city.timezone || 'Asia/Kolkata',
    ayanamsaName: days[0]?.dateIso ? `Lahiri / ${ayanamsa} · Swiss Ephemeris` : ayanamsa,
    calculationSource: `Swiss Ephemeris v${sweph.version()} (${mode})`,
    ephemerisMode: mode,
    lastCalculatedIso: new Date().toISOString(),
    hasPersonalized: Boolean(kundli),
    disclaimerHi:
      'महत्वपूर्ण सूचना: पंचांग एवं मुहूर्त गणनाएँ पारंपरिक वैदिक ज्योतिष व खगोलीय नियमों पर आधारित मार्गदर्शन हैं। ये किसी कार्य की 100% गारंटी नहीं देतीं; व्यवहारिक तैयारी, विवेक व परिस्थिति का ध्यान अवश्य रखें।',
    disclaimerEn:
      'Important Notice: Panchang and Personalized Muhurat results follow classical Jyotish rules as traditional guidance and do not guarantee specific life outcomes.',
    planetaryCombustionSummary: {
      guruAstaDays,
      shukraAstaDays,
      kharmasDays,
      adhikMaasDays,
      summaryHi: `खोज अवधि (${days.length} दिन): गुरु अस्त ${guruAstaDays} दिन, शुक्र अस्त ${shukraAstaDays} दिन, खरमास ${kharmasDays} दिन, अधिक मास ${adhikMaasDays} दिन।`,
      summaryEn: `Range (${days.length} days): Guru Asta ${guruAstaDays}d, Shukra Asta ${shukraAstaDays}d, Kharmas ${kharmasDays}d, Adhik Maas ${adhikMaasDays}d.`,
    },
    auspiciousCount,
    days,
  };
}
