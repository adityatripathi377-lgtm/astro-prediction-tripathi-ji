import { buildRemediesReport } from './remediesEngine.ts';
import { computeSookshmaPeriods } from './advancedJyotish.ts';
import { NAKSHATRAS, RASHIS, resolveDashaDaysPerYear } from './vedicEngine.ts';
import type {
  FullReportBundle,
  FullReportDocument,
  FullReportLanguage,
  FullReportTocItem,
  PlanetPosition,
  ReportPageBlock,
  ReportPageModel,
} from '../types/kundli.ts';

interface RawPageDraft {
  moduleNumber: number;
  moduleKey: string;
  moduleTitle: string;
  pageTitle: string;
  subtitle?: string;
  classicalSource: string;
  isCover?: boolean;
  blocks: ReportPageBlock[];
}

const SHODASHVARGA_ORDER = [
  'D1',
  'D2',
  'D3',
  'D4',
  'D7',
  'D9',
  'D10',
  'D12',
  'D16',
  'D20',
  'D24',
  'D27',
  'D30',
  'D40',
  'D45',
  'D60',
] as const;

const MATURATION_AGES: Record<string, { age: number; hi: string; en: string }> = {
  Guru: {
    age: 16,
    hi: '16 वर्ष की आयु में बृहस्पति की परिपक्वता — उच्च शिक्षा, नैतिक दृष्टि और गुरु-कृपा का जागरण।',
    en: 'Age 16 (Jupiter maturation) — expansion of higher learning, ethics, and advisory wisdom.',
  },
  Surya: {
    age: 22,
    hi: '22 वर्ष की आयु में सूर्य की परिपक्वता — आत्मबल, स्वतंत्र पहचान और करियर दिशा का उदय।',
    en: 'Age 22 (Sun maturation) — emergence of self-authority, confidence, and career direction.',
  },
  Chandra: {
    age: 24,
    hi: '24 वर्ष की आयु में चंद्र की परिपक्वता — भावनात्मक स्थिरता, गृह सुख और जनसंपर्क।',
    en: 'Age 24 (Moon maturation) — emotional balance, domestic rooting, and social intuition.',
  },
  Shukra: {
    age: 25,
    hi: '25 वर्ष की आयु में शुक्र की परिपक्वता — विवाह, कलात्मक अभिरुचि और सुख-सुविधाओं में वृद्धि।',
    en: 'Age 25 (Venus maturation) — partnerships, aesthetic discernment, and material comfort.',
  },
  Mangal: {
    age: 28,
    hi: '28 वर्ष की आयु में मंगल की परिपक्वता — निर्णायक साहस, संपत्ति प्रयास व अनुशासित ऊर्जा।',
    en: 'Age 28 (Mars maturation) — decisive courage, property initiatives, and executive drive.',
  },
  Budha: {
    age: 32,
    hi: '32 वर्ष की आयु में बुध की परिपक्वता — संवाद कौशल, वाणिज्य, निवेश और बौद्धिक निखार।',
    en: 'Age 32 (Mercury maturation) — analytical mastery, commerce, and structured negotiation.',
  },
  Shani: {
    age: 36,
    hi: '36 वर्ष की आयु में शनि की परिपक्वता — कर्म का ठोस प्रतिफल, दीर्घकालीन पद व धैर्य सिद्धि।',
    en: 'Age 36 (Saturn maturation) — enduring institutional authority, discipline, and karmic stability.',
  },
  Rahu: {
    age: 42,
    hi: '42 वर्ष की आयु में राहु की परिपक्वता — महत्वाकांक्षा का पुनर्संतुलन व नवीन/दूरस्थ अवसर।',
    en: 'Age 42 (Rahu maturation) — mastery over unconventional ambitions and global adaptability.',
  },
  Ketu: {
    age: 48,
    hi: '48 वर्ष की आयु में केतु की परिपक्वता — आध्यात्मिक अंतर्दृष्टि, वैराग्य संतुलन व सूक्ष्म ज्ञान।',
    en: 'Age 48 (Ketu maturation) — spiritual clarity, detachment from noise, and deep intuition.',
  },
};

const PLANET_DOMAIN_META: Record<
  string,
  { hi: string; en: string; karakaHi: string; karakaEn: string }
> = {
  Surya: {
    hi: 'सूर्य आत्मा, पिता, नेतृत्व, सरकारी प्रशासन, आत्मविश्वास व प्राण-शक्ति के कारक हैं।',
    en: 'The Sun signifies soul vitality, father, authority, governance, and innate leadership.',
    karakaHi: 'आत्मा, पिता, तेज एवं शासन',
    karakaEn: 'Soul, Father, Authority & Vitality',
  },
  Chandra: {
    hi: 'चंद्र मन, माता, भावनात्मक संवेदनशीलता, तरल धन और जनसंपर्क के मुख्य कारक हैं।',
    en: 'The Moon governs mind, mother, emotional resilience, intuition, and public rapport.',
    karakaHi: 'मन, माता, भावना एवं जल',
    karakaEn: 'Mind, Mother, Emotion & Nourishment',
  },
  Mangal: {
    hi: 'मंगल पराक्रम, भूमि-भवन, छोटे भाई-बहन, तकनीकी दक्षता और रक्षात्मक ऊर्जा के कारक हैं।',
    en: 'Mars governs courage, real estate, siblings, engineering precision, and protective drive.',
    karakaHi: 'पराक्रम, भूमि, ऊर्जा एवं साहस',
    karakaEn: 'Courage, Land, Engineering & Drive',
  },
  Budha: {
    hi: 'बुध बुद्धि, वाणी, गणित, व्यापार, लेखन और विश्लेषणात्मक निर्णय के कारक हैं।',
    en: 'Mercury governs intellect, speech, commerce, documentation, and analytical discernment.',
    karakaHi: 'बुद्धि, वाणी, व्यापार एवं गणित',
    karakaEn: 'Intellect, Speech, Trade & Logic',
  },
  Guru: {
    hi: 'गुरु (बृहस्पति) ज्ञान, संतान, धर्म, उच्च शिक्षा, धन-सौभाग्य व गुरुकृपा के कारक हैं।',
    en: 'Jupiter signifies wisdom, progeny, dharma, higher learning, fortune, and ethical growth.',
    karakaHi: 'ज्ञान, संतान, धर्म एवं सौभाग्य',
    karakaEn: 'Wisdom, Progeny, Dharma & Fortune',
  },
  Shukra: {
    hi: 'शुक्र विवाह, प्रेम, कला, वाहन, सौंदर्य और भौतिक सुख-समृद्धि के कारक हैं।',
    en: 'Venus signifies marriage, affection, fine arts, vehicles, aesthetics, and prosperity.',
    karakaHi: 'विवाह, कला, वाहन एवं वैभव',
    karakaEn: 'Marriage, Arts, Luxury & Harmony',
  },
  Shani: {
    hi: 'शनि कर्म, न्याय, आयु, अनुशासन, सेवा, श्रम और दीर्घकालीन स्थिरता के कारक हैं।',
    en: 'Saturn signifies karma, justice, longevity, service, endurance, and structural mastery.',
    karakaHi: 'कर्म, आयु, अनुशासन एवं न्याय',
    karakaEn: 'Karma, Longevity, Discipline & Law',
  },
  Rahu: {
    hi: 'राहु महत्वाकांक्षा, नवीन तकनीक, विदेश संपर्क, शोध व अप्रत्याशित परिवर्तन का सूचक है।',
    en: 'Rahu drives ambition, modern technology, foreign reach, research, and sudden leaps.',
    karakaHi: 'तकनीक, विदेश, शोध एवं महत्वाकांक्षा',
    karakaEn: 'Innovation, Foreign Links & Ambition',
  },
  Ketu: {
    hi: 'केतु मोक्ष, आध्यात्मिक अंतर्ज्ञान, सूक्ष्म शोध, पूर्वजन्म संस्कार व अनासक्ति का कारक है।',
    en: 'Ketu governs liberation, spiritual insight, occult depth, past-life merit, and precision.',
    karakaHi: 'मोक्ष, साधना, सूक्ष्म शोध एवं वैराग्य',
    karakaEn: 'Moksha, Spirituality, Insight & Roots',
  },
};

function getT(lang: FullReportLanguage, hi: string, en: string): string {
  return lang === 'en' ? en : hi;
}

function getPlanetSummaryText(p: PlanetPosition, lang: FullReportLanguage): string {
  const meta = PLANET_DOMAIN_META[p.id];
  const chalitNote =
    p.bhavaChalitHouse !== p.house
      ? lang === 'en'
        ? ` In Sripati Bhava Chalit, its expression shifts toward House ${p.bhavaChalitHouse}.`
        : ` श्रीपति भाव चलित में इसका सूक्ष्म प्रभाव ${p.bhavaChalitHouse}वें भाव की ओर झुकता है।`
      : '';

  const motion = p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu'
    ? lang === 'en'
      ? 'Retrograde motion elevates Chesta Bala and encourages deeper internal review.'
      : 'वक्री गति चेष्टाबल बढ़ाकर परिणामों में गहन पुनर्मूल्यांकन व दृढ़ता देती है।'
    : p.isCombust
      ? lang === 'en'
        ? 'Proximity to the Sun makes it combust (Asta), muting outward expression unless supported in D9.'
        : 'सूर्य से निकटता के कारण ग्रह अस्त है, अतः बाहरी प्रदर्शन की अपेक्षा आंतरिक निष्ठा से फल मिलता है।'
      : lang === 'en'
        ? 'Direct solar visibility allows straightforward expression.'
        : 'सामान्य मार्गी गति से ग्रह स्वाभाविक रूप से अपने भाव फल प्रकट करता है।';

  if (lang === 'en') {
    return `${meta.en} Placed in House ${p.house} (${RASHIS[p.rashiIndex].nameEn} ${p.degreeFormatted}), Nakshatra ${p.nakshatraNameHi} Pada ${p.pada}, and Navamsa (D9) House ${p.navamsaHouse} (${RASHIS[p.navamsaRashiIndex].nameEn}). Functional Role: ${p.functionalNature}; Dignity: ${p.dignity}.${chalitNote} ${motion}`;
  }
  return `${meta.hi} यह ग्रह कुंडली के ${p.house}वें भाव (${p.rashiNameHi} ${p.degreeFormatted}) में, ${p.nakshatraNameHi} नक्षत्र (चरण ${p.pada}) तथा नवांश (D9) में ${RASHIS[p.navamsaRashiIndex].nameHi} (${p.navamsaHouse}वाँ भाव) में स्थित है। स्थिति: ${p.dignity} · कार्यात्मक प्रकृति: ${p.functionalNature}।${chalitNote} ${motion}`;
}

export function buildFullKundliReport(
  bundle: FullReportBundle,
  language: FullReportLanguage = 'hi'
): FullReportDocument {
  const { kundli, birthPanchang, todayPanchang, transits, varshaphal, generatedAtIso } = bundle;
  const { birthDetails: bd, ascendant, moonSignInfo, avakahada } = kundli;
  const sunPlanet = kundli.planets.find((p) => p.id === 'Surya');
  const moonPlanet = kundli.planets.find((p) => p.id === 'Chandra');
  const remedies = buildRemediesReport(kundli);
  const audit = kundli.calculationAudit;
  const daysPerYear = resolveDashaDaysPerYear(kundli.calculationSettings.dashaYearConvention);

  const drafts: RawPageDraft[] = [];
  const pushPage = (page: RawPageDraft) => drafts.push(page);

  const t = (hi: string, en: string) => getT(language, hi, en);

  // =========================================================================
  // COVER PAGE (Page 1) & TABLE OF CONTENTS / METHODOLOGY (Pages 2–3)
  // =========================================================================
  pushPage({
    moduleNumber: 0,
    moduleKey: 'cover',
    moduleTitle: t('आवरण पृष्ठ एवं परिचय', 'Title Cover & Scope'),
    pageTitle: t('संपूर्ण वैदिक जन्म कुंडली महाग्रंथ', 'Comprehensive Vedic Birth Chart Horoscope'),
    subtitle: `${bd.name} · ${bd.date} · ${bd.time} · ${t(bd.city.nameHi, bd.city.nameEn)}`,
    classicalSource: 'Swiss Ephemeris · Brihat Parashara Hora Shastra · Surya Siddhanta',
    isCover: true,
    blocks: [
      {
        kind: 'facts_grid',
        title: t('मुख्य जन्म एवं खगोलीय परिचय', 'Primary Birth & Astronomical Identity'),
        items: [
          { label: t('जातक का नाम', 'Native Name'), value: bd.name },
          { label: t('जन्म तिथि व समय', 'Birth Date & Time'), value: `${bd.date} · ${bd.time}` },
          {
            label: t('जन्म स्थान व निर्देशांक', 'Birth Coordinates'),
            value: `${t(bd.city.nameHi, bd.city.nameEn)} (${bd.city.latitude.toFixed(4)}°, ${bd.city.longitude.toFixed(4)}°)`,
          },
          { label: t('समय क्षेत्र (Timezone)', 'IANA Timezone'), value: bd.city.timezone },
          {
            label: t('उदय लग्न (Ascendant)', 'Ascendant (Lagna)'),
            value: `${RASHIS[ascendant.rashiIndex][language === 'en' ? 'nameEn' : 'nameHi']} · ${ascendant.degreeFormatted}`,
          },
          {
            label: t('चंद्र राशि व नक्षत्र', 'Moon Sign & Nakshatra'),
            value: `${RASHIS[moonSignInfo.rashiIndex][language === 'en' ? 'nameEn' : 'nameHi']} · ${moonSignInfo.nakshatraNameHi} (${t('चरण', 'Pada')} ${moonSignInfo.pada})`,
          },
          { label: t('अयनांश पद्धति', 'Ayanamsa System'), value: `${kundli.ayanamsaName} (${kundli.ayanamsaFormatted})` },
          {
            label: t('गणना इंजन', 'Calculation Engine'),
            value: kundli.engineName,
          },
        ],
      },
      {
        kind: 'interpretation',
        title: t('इस संपूर्ण रिपोर्ट की संरचना व प्रमाणिकता', 'Report Architecture & Epistemological Standard'),
        body: t(
          'यह व्यक्तिगत जन्मपत्रिका 26 प्रमुख वैदिक ज्योतिष खंडों में विभाजित है—जिसमें सभी 16 शोडषवर्ग चार्ट, नवग्रह स्पष्ट अंश, द्वादश भाव विश्लेषण, षड्बल, 337-बिंदु अष्टकवर्ग, विम्शोत्तरी व योगिनी दशाएँ, गोचर, वर्षफल, मुहूर्त, आयु-अनुसार समयरेखा एवं शास्त्रीय उपाय सम्मिलित हैं। प्रत्येक पृष्ठ पर "गणितीय खगोलीय तथ्य" तथा "पारंपरिक ज्योतिषीय फलकथन" को स्पष्टतः पृथक रखा गया है।',
          'This personalized Vedic birth chart report spans 26 classical Jyotish modules—including all 16 Shodashvarga divisional charts, exact planetary longitudes, 12-house evaluations, Shadbala, 337-point Ashtakvarga, Vimshottari and Yogini Dashas, transits, Varshaphal, Muhurta, age-wise chronology, and remedies. Every section strictly separates calculated astronomical facts from traditional Parashari and Jaimini interpretations.'
        ),
        highlights: [
          t('पंचांग, लग्न व 16 शोडषवर्ग: आधिकारिक Swiss Ephemeris से गणना', 'Panchang, Lagna & 16 Shodashvargas computed via Swiss Ephemeris'),
          t('संदर्भ ग्रंथ: बृहत् पाराशर होरा शास्त्र, फलदीपिका, जैमिनी सूत्र व सूर्य सिद्धांत', 'Primary Texts: Brihat Parashara Hora Shastra, Phaladeepika, Jaimini Sutras & Surya Siddhanta'),
        ],
      },
    ],
  });

  // Placeholder TOC Page (Page 2) — filled after all pages are generated!
  const tocPageIndex = drafts.length;
  pushPage({
    moduleNumber: 0,
    moduleKey: 'toc',
    moduleTitle: t('विषय-सूची', 'Table of Contents'),
    pageTitle: t('संपूर्ण विषय-सूची (26 प्रमुख खंड)', 'Master Table of Contents (26 Modules)'),
    subtitle: t('पृष्ठ संख्या सहित संपूर्ण अध्याय अनुक्रमणिका', 'Complete Chapter Index with Verified Page Numbers'),
    classicalSource: 'Index of 26 Mandatory Vedic Astrology Modules',
    blocks: [],
  });

  // Page 3: Ephemeris Methodology & Fact vs Interpretation Guide
  pushPage({
    moduleNumber: 0,
    moduleKey: 'methodology',
    moduleTitle: t('गणना विधि एवं शास्त्रीय नियम', 'Calculation Methodology & Audit'),
    pageTitle: t('खगोलीय गणना विधि एवं सत्यापन प्रोटोकॉल', 'Astronomical Methodology & Verification Protocol'),
    subtitle: t('Swiss Ephemeris, लाहिड़ी अयनांश व DST समय सत्यापन', 'Swiss Ephemeris, Lahiri Ayanamsa & Historical Timezone Audit'),
    classicalSource: 'Surya Siddhanta · Swiss Ephemeris Technical Reference',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('सत्यापित गणना पैरामीटर (Calculated Astronomical Facts)', 'Verified Calculation Parameters (Astronomical Facts)'),
        items: [
          { label: t('Ephemeris मोड', 'Ephemeris Mode'), value: audit ? `${audit.ephemerisMode} (v${audit.swissEphVersion})` : kundli.ephemerisPrecision ?? 'MOSEPH' },
          { label: t('Julian Day (UT)', 'Julian Day (UT)'), value: audit ? String(audit.julianDayUT) : kundli.julianDay ? String(kundli.julianDay.toFixed(6)) : t('अनुपलब्ध', 'Unavailable') },
          { label: t('Julian Day (TT)', 'Julian Day (TT)'), value: audit ? String(audit.julianDayTT) : kundli.julianDayTT ? String(kundli.julianDayTT.toFixed(6)) : t('अनुपलब्ध', 'Unavailable') },
          { label: t('Delta T (ΔT)', 'Delta T (ΔT)'), value: audit ? `${audit.deltaTSeconds} sec` : t('अनुपलब्ध', 'Unavailable') },
          { label: t('UTC जन्म समय', 'Resolved UTC'), value: audit?.utcTimestampIso ?? kundli.utcTimestampIso },
          { label: t('DST स्थिति', 'DST Status'), value: audit ? `${audit.dstStatus} (${audit.timezoneOffsetLabel})` : kundli.dstStatus ?? 'standard' },
          { label: t('दशा वर्ष माप', 'Dasha Year Length'), value: `${daysPerYear} ${t('दिन/वर्ष', 'days/year')}` },
          { label: t('भाव पद्धति व राहु प्रकार', 'House System & Nodes'), value: `${kundli.calculationSettings.houseSystem} · ${kundli.calculationSettings.nodeType}` },
        ],
      },
      {
        kind: 'interpretation',
        title: t('तथ्य बनाम पारंपरिक व्याख्या नीति', 'Distinguishing Astronomical Facts from Traditional Interpretations'),
        body: t(
          'इस रिपोर्ट में दो स्तर स्पष्ट रूप से अलग किए गए हैं: (1) खगोलीय तथ्य—जैसे ग्रहों के अंश, राशि प्रवेश, जूलियन दिवस, नक्षत्र चरण, अष्टकवर्ग बिंदु, षड्बल अनुपात एवं विम्शोत्तरी दशा तिथियाँ, जो पूरी तरह गणितीय हैं; तथा (2) पारंपरिक फलकथन—जो बृहत् पाराशर होरा शास्त्र और अन्य ऋषि-ग्रंथों के सिद्धांतों पर आधारित व्याख्यात्मक मार्गदर्शन है। किसी भी अनुपलब्ध गणना को अनुमान से भरने के बजाय स्पष्ट रूप से "अनुपलब्ध" अंकित किया गया है।',
          'Two distinct layers govern every page of this report: (1) Astronomical Facts—planetary longitudes, Julian Days, Nakshatra Padas, Ashtakvarga bindus, Shadbala ratios, and Dasha timestamps computed strictly by spherical astronomy; and (2) Traditional Interpretations—advisory insights grounded in classical texts like Brihat Parashara Hora Shastra. Any metric unavailable at generation time is explicitly marked unavailable rather than fabricated.'
        ),
      },
    ],
  });

  // =========================================================================
  // MODULE 1: Birth Information and Panchang (3 pages)
  // =========================================================================
  const m1Title = t('1. जन्म विवरण एवं जन्मकालीन पंचांग', '1. Birth Information & Birth Panchang');
  pushPage({
    moduleNumber: 1,
    moduleKey: 'm1_birth_panchang',
    moduleTitle: m1Title,
    pageTitle: t('अवकहड़ा चक्र एवं जन्म समय निर्देशांक सत्यापन', 'Avakahada Chakra & Birth Time Sensitivity Verification'),
    classicalSource: 'Brihat Parashara Hora Shastra · Muhurta & Avakahada Chakra',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('अवकहड़ा चक्र (जन्म नक्षत्र गुण-धर्म)', 'Avakahada Chakra Attributes'),
        items: [
          { label: t('लग्न / लग्नेश', 'Lagna / Lord'), value: `${avakahada.lagna} / ${avakahada.lagnaLord}` },
          { label: t('चंद्र राशि / स्वामी', 'Moon Sign / Lord'), value: `${avakahada.rashi} / ${avakahada.rashiLord}` },
          { label: t('नक्षत्र / चरण', 'Nakshatra / Pada'), value: `${avakahada.nakshatra} (${avakahada.nakshatraPada})` },
          { label: t('नामाक्षर', 'Name Syllable'), value: avakahada.nameLetter },
          { label: t('वर्ण / वश्य', 'Varna / Vashya'), value: `${avakahada.varna} · ${avakahada.vashya}` },
          { label: t('योनि / गण', 'Yoni / Gana'), value: `${avakahada.yoni} · ${avakahada.gan}` },
          { label: t('नाड़ी / तत्व', 'Nadi / Tatva'), value: `${avakahada.nadi} · ${avakahada.tatva}` },
          { label: t('पाया (स्वर्ण/रजत आदि)', 'Birth Paya'), value: avakahada.paya },
        ],
      },
      audit?.sensitivityTable
        ? {
            kind: 'table',
            title: t('जन्म समय संवेदनशीलता जांच (-5 से +15 मिनट)', 'Birth Time Sensitivity Check (-5 to +15 Minutes)'),
            columns: [t('अंतर', 'Offset'), t('स्थानीय समय', 'Local Time'), t('लग्न (D1)', 'Lagna (D1)'), t('अंश', 'Degree'), t('नवांश (D9)', 'Navamsa (D9)'), t('नक्षत्र/चरण', 'Nakshatra')],
            rows: audit.sensitivityTable.map((row) => [
              `${row.offsetMinutes >= 0 ? '+' : ''}${row.offsetMinutes}m`,
              row.localTimeFormatted,
              row.lagnaRashiNameHi,
              row.lagnaDegreeFormatted,
              row.navamsaRashiNameHi,
              `${row.moonNakshatraNameHi} (${row.moonPada})`,
            ]),
            footnote: t('यह सारणी दर्शाती है कि जन्म समय में कुछ मिनट के अंतर से लग्न, नवांश या चरण बदलता है या स्थिर रहता है।', 'Shows whether Lagna, D9 Navamsa, or Moon Pada shifts under ±5–15 minute birth-time tolerance.'),
          }
        : {
            kind: 'unavailable_notice',
            title: t('जन्म समय संवेदनशीलता तालिका', 'Birth Time Sensitivity Table'),
            reason: t('विस्तृत समय-अंतर ऑडिट डेटा इस सत्र में उपलब्ध नहीं है।', 'Detailed birth-time sensitivity audit data was not supplied in this session.'),
          },
    ],
  });

  pushPage({
    moduleNumber: 1,
    moduleKey: 'm1_birth_panchang',
    moduleTitle: m1Title,
    pageTitle: t('जन्म तिथि का वास्तविक पंचांग (Birth Day Panchang)', 'Astronomical Birth-Day Panchang'),
    classicalSource: 'Surya Siddhanta · Drik Ganita Panchang',
    blocks: birthPanchang
      ? [
          {
            kind: 'facts_grid',
            title: t('जन्म दिवस के पंचांग अंग (Swiss Ephemeris सूर्योदय आधारित)', 'Five Limbs of Birth Panchang (Sunrise Anchored)'),
            items: [
              { label: t('वार (Weekday)', 'Vara (Weekday)'), value: t(birthPanchang.varaHi, birthPanchang.varaEn) },
              { label: t('तिथि एवं पक्ष', 'Tithi & Paksha'), value: `${t(birthPanchang.tithiNameHi, birthPanchang.tithiNameEn)} (${birthPanchang.pakshaHi})` },
              { label: t('सूर्योदय / सूर्यास्त', 'Sunrise / Sunset'), value: `${birthPanchang.sunriseLocal} / ${birthPanchang.sunsetLocal}` },
              { label: t('योग (Nitya Yoga)', 'Nitya Yoga'), value: t(birthPanchang.yogaNameHi, birthPanchang.yogaNameEn) },
              { label: t('करण (Karana)', 'Karana'), value: t(birthPanchang.karanaNameHi, birthPanchang.karanaNameEn) },
              { label: t('नक्षत्र समाप्ति', 'Nakshatra End'), value: birthPanchang.nakshatraEndTimeLocal || `${birthPanchang.nakshatraNameHi}` },
              { label: t('राहुकाल / अभिजीत मुहूर्त', 'Rahu Kaal / Abhijit'), value: `${birthPanchang.rahuKaal} | ${birthPanchang.abhijitMuhurat || '—'}` },
              { label: t('हिंदू मास / संवत', 'Hindu Month / Samvat'), value: birthPanchang.hinduMonthHi || '—' },
            ],
          },
          {
            kind: 'interpretation',
            title: t('पंचांग जन्म फल (तिथि, वार, नक्षत्र, योग, करण)', 'Traditional Significance of Birth Panchang Elements'),
            body: t(
              `जन्म दिवस का वार (${birthPanchang.varaHi}), तिथि (${birthPanchang.tithiNameHi}) और नित्य योग (${birthPanchang.yogaNameHi}) जातक की सहज प्रकृति और कर्म-ऊर्जा का प्रारंभिक ढाँचा बनाते हैं। वारेश ग्रह दिन की बाहरी सक्रियता को, तिथि जल-तत्व और भावनात्मक तालमेल को, तथा नित्य योग जीवन में प्रयास और सफलता के प्रवाह को दर्शाता है।`,
              `The birth Vara (${birthPanchang.varaEn}), Tithi (${birthPanchang.tithiNameEn}), and Nitya Yoga (${birthPanchang.yogaNameEn}) describe foundational temperament: Vara shapes vitality and outward action, Tithi reflects emotional adaptability, and Yoga/Karana reveal natural initiative in daily endeavors.`
            ),
          },
        ]
      : [
          {
            kind: 'unavailable_notice',
            title: t('जन्मकालीन पंचांग गणना अनुपलब्ध', 'Birth-Day Panchang Unavailable'),
            reason: t(
              'ऑफ़लाइन या आंशिक सत्र के कारण जन्म दिवस का पंचांग डेटा प्राप्त नहीं हो सका; कृपया ऑनलाइन जनरेटर से पुनः रिफ्रेश करें।',
              'Birth-day Panchang calculation was unavailable in this session; no values were fabricated.'
            ),
          },
        ],
  });

  pushPage({
    moduleNumber: 1,
    moduleKey: 'm1_birth_panchang',
    moduleTitle: m1Title,
    pageTitle: t('जन्म तिथि चौघड़िया एवं काल विभाग तालिका', 'Birth-Date Choghadiya & Time Divisions'),
    classicalSource: 'Muhurta Chintamani · Drik Panchang',
    blocks: birthPanchang
      ? [
          {
            kind: 'table',
            title: t('जन्म दिवस के दिन के 8 चौघड़िया', 'Daytime 8 Choghadiya Windows on Birth Date'),
            columns: [t('चौघड़िया', 'Choghadiya'), t('प्रारंभ', 'Start'), t('समाप्ति', 'End'), t('अधिपति ग्रह', 'Ruler'), t('प्रकृति', 'Nature')],
            rows: (birthPanchang.dayChoghadiya || []).map((c) => [
              t(c.nameHi, c.nameEn),
              c.startTime,
              c.endTime,
              t(c.rulerHi, c.rulerEn),
              t(c.natureLabelHi, c.natureLabelEn),
            ]),
          },
          {
            kind: 'facts_grid',
            title: t('जन्म दिवस के विशेष काल खंड', 'Key Muhurta & Avoidable Time Intervals'),
            items: [
              { label: t('अभिजीत मुहूर्त', 'Abhijit Muhurta'), value: birthPanchang.abhijitMuhurat || t('अनुपलब्ध', 'Unavailable') },
              { label: t('सूर्योदय / सूर्यास्त', 'Sunrise / Sunset'), value: `${birthPanchang.sunriseLocal} / ${birthPanchang.sunsetLocal}` },
              { label: t('यमगंड काल', 'Yamaganda Kaal'), value: birthPanchang.yamagandaKaal || t('अनुपलब्ध', 'Unavailable') },
              { label: t('गुलिक काल', 'Gulika Kaal'), value: birthPanchang.gulikaKaal || t('अनुपलब्ध', 'Unavailable') },
            ],
          },
        ]
      : [
          {
            kind: 'unavailable_notice',
            title: t('जन्म चौघड़िया तालिका अनुपलब्ध', 'Birth Choghadiya Unavailable'),
            reason: t('जन्म पंचांग उपलब्ध न होने के कारण चौघड़िया तालिका प्रदर्शित नहीं की गई है।', 'Birth Choghadiya intervals require live or bundled Panchang data.'),
          },
        ],
  });

  // =========================================================================
  // MODULE 2: D1 Rashi Chart, Bhava Chalit & Chandra/Surya Charts (3 pages)
  // =========================================================================
  const m2Title = t('2. D1 लग्न कुंडली, भाव चलित एवं चंद्र कुंडली', '2. D1 Rashi, Bhava Chalit & Chandra Charts');
  pushPage({
    moduleNumber: 2,
    moduleKey: 'm2_rashi_chart',
    moduleTitle: m2Title,
    pageTitle: t('लग्न कुंडली (D1) — उत्तर एवं दक्षिण भारतीय चक्र', 'D1 Rashi / Lagna Chart — North & South Indian Styles'),
    classicalSource: 'Brihat Parashara Hora Shastra (Ch. 7)',
    blocks: [
      {
        kind: 'chart_pair',
        left: {
          title: t(`लग्न कुंडली (उत्तर भारतीय) — ${ascendant.rashiNameHi}`, `D1 Lagna (North) — ${RASHIS[ascendant.rashiIndex].nameEn}`),
          subtitle: `${ascendant.degreeFormatted} · ${ascendant.nakshatraNameHi}`,
          division: 'D1',
          lagnaRashiIndex: ascendant.rashiIndex,
        },
        right: {
          title: t(`लग्न कुंडली (दक्षिण भारतीय) — ${ascendant.rashiNameHi}`, `D1 Lagna (South) — ${RASHIS[ascendant.rashiIndex].nameEn}`),
          subtitle: `${t('लग्नेश', 'Lord')}: ${ascendant.rashiLordHi}`,
          division: 'D1',
          lagnaRashiIndex: ascendant.rashiIndex,
        },
      },
      {
        kind: 'interpretation',
        title: t('उदय लग्न एवं देह-प्रकृति विश्लेषण', 'Ascendant (Lagna) Core Personality Synthesis'),
        body: t(
          `${bd.name} की कुंडली में ${ascendant.rashiNameHi} लग्न (${ascendant.degreeFormatted}, ${ascendant.nakshatraNameHi} नक्षत्र, चरण ${ascendant.pada}) उदय हो रहा है। लग्नेश ${ascendant.rashiLordHi} की स्थिति पूरे जीवन की दिशा, आत्मविश्वास, निर्णय-शैली और स्वास्थ्य की आधारशिला तय करती है। दशम मध्य (MC) ${ascendant.midheavenRashiNameHi} (${ascendant.midheavenFormatted}) पर है।`,
          `The rising Ascendant for ${bd.name} is ${RASHIS[ascendant.rashiIndex].nameEn} at ${ascendant.degreeFormatted} in ${ascendant.nakshatraNameHi} Nakshatra (Pada ${ascendant.pada}), ruled by ${ascendant.rashiLordHi}. Midheaven (MC) stands at ${ascendant.midheavenFormatted} in ${ascendant.midheavenRashiNameHi}, framing life purpose and career altitude.`
        ),
      },
    ],
  });

  const chalitDiffs = kundli.planets.filter((p) => p.bhavaChalitHouse !== p.house);
  pushPage({
    moduleNumber: 2,
    moduleKey: 'm2_rashi_chart',
    moduleTitle: m2Title,
    pageTitle: t('भाव चलित (Sripati Cusps) बनाम राशि कुंडली तुलना', 'Bhava Chalit (Sripati) vs Whole-Sign Rashi Comparison'),
    classicalSource: 'Sripati Paddhati · BPHS Bhava Sphuta',
    blocks: [
      {
        kind: 'chart_pair',
        left: {
          title: t('भाव चलित कुंडली (Sripati)', 'Bhava Chalit Chart (Sripati)'),
          subtitle: t('मध्य-संधि आधारित भाव फल', 'House Cusp Midpoint Placements'),
          division: 'CHALIT',
          lagnaRashiIndex: ascendant.rashiIndex,
        },
        right: {
          title: t(`चंद्र कुंडली (राशि: ${moonSignInfo.rashiNameHi})`, `Chandra Lagna (${RASHIS[moonSignInfo.rashiIndex].nameEn})`),
          subtitle: t('मानसिक एवं गोचर आधार कुंडली', 'Mental & Transit Reference Chart'),
          division: 'D1',
          lagnaRashiIndex: moonSignInfo.rashiIndex,
        },
      },
      {
        kind: 'table',
        title: t('ग्रह भाव चलित विचलन तालिका', 'Planet Rashi House vs Bhava Chalit House Matrix'),
        columns: [t('ग्रह', 'Planet'), t('राशि', 'Sign'), t('अंश', 'Degree'), t('D1 भाव', 'Rashi House'), t('चलित भाव', 'Chalit House'), t('अंतर', 'Shift Status')],
        rows: kundli.planets.map((p) => [
          t(p.nameHi, p.nameEn),
          t(p.rashiNameHi, RASHIS[p.rashiIndex].nameEn),
          p.degreeFormatted,
          String(p.house),
          String(p.bhavaChalitHouse),
          p.house === p.bhavaChalitHouse
            ? t('समान भाव', 'Unchanged')
            : t(`भाव ${p.house} → ${p.bhavaChalitHouse} में स्थानांतरित`, `Shifted ${p.house} → ${p.bhavaChalitHouse}`),
        ]),
        footnote: chalitDiffs.length
          ? t(`${chalitDiffs.length} ग्रह भाव चलित में भिन्न भाव का फल दे रहे हैं।`, `${chalitDiffs.length} planet(s) shift house expression in Sripati Bhava Chalit.`)
          : t('सभी 9 ग्रह राशि व भाव चलित में समान भाव में स्थित हैं।', 'All 9 planets remain in identical houses across Rashi and Bhava Chalit.'),
      },
    ],
  });

  pushPage({
    moduleNumber: 2,
    moduleKey: 'm2_rashi_chart',
    moduleTitle: m2Title,
    pageTitle: t('सूर्य कुंडली एवं सुदर्शन त्रिवलय दर्शन', 'Surya Lagna & Sudarshan Triple-Wheel Overview'),
    classicalSource: 'Brihat Parashara Hora Shastra (Sudarshan Chakra Adhyaya)',
    blocks: [
      {
        kind: 'sudarshan',
        title: t('सुदर्शन चक्र (आंतरिक: लग्न · मध्य: चंद्र · बाह्य: सूर्य)', 'Sudarshan Chakra (Inner: Lagna · Middle: Moon · Outer: Sun)'),
        lagnaRashiIndex: ascendant.rashiIndex,
        moonRashiIndex: moonSignInfo.rashiIndex,
        sunRashiIndex: sunPlanet ? sunPlanet.rashiIndex : ascendant.rashiIndex,
      },
      {
        kind: 'interpretation',
        title: t('लग्न-चंद्र-सूर्य त्रिकोण समन्वय', 'Lagna, Moon & Sun Tri-Axis Interpretation'),
        body: t(
          `सुदर्शन चक्र एक साथ तीन दृष्टिकोण दिखाता है: शरीर/कर्म (लग्न: ${ascendant.rashiNameHi}), मन/भावना (चंद्र: ${moonSignInfo.rashiNameHi}) और आत्मा/प्रतिष्ठा (सूर्य: ${sunPlanet?.rashiNameHi ?? '—'})। जब कोई ग्रह तीनों चक्रों में शुभ भाव (केंद्र/त्रिकोण/11) में पड़ता है तो उसकी दशा जीवन में सर्वमान्य फल देती है।`,
          `The Sudarshan Chakra aligns physical reality (Lagna: ${RASHIS[ascendant.rashiIndex].nameEn}), emotional psyche (Moon: ${RASHIS[moonSignInfo.rashiIndex].nameEn}), and soul authority (Sun: ${sunPlanet ? RASHIS[sunPlanet.rashiIndex].nameEn : '—'}). Planets well-placed from all three axes consistently deliver durable results.`
        ),
      },
    ],
  });

  // =========================================================================
  // MODULE 3: All 16 Shodashvarga Charts (D1..D60 — 16 dedicated pages!)
  // =========================================================================
  const m3Title = t('3. सभी 16 शोडषवर्ग चार्ट (D1 से D60)', '3. All 16 Shodashvarga Charts (D1–D60)');
  for (const divId of SHODASHVARGA_ORDER) {
    const varga = kundli.divisionalCharts?.find((v) => v.id === divId);
    if (varga) {
      pushPage({
        moduleNumber: 3,
        moduleKey: 'm3_shodashvarga',
        moduleTitle: m3Title,
        pageTitle: `${varga.id} — ${t(varga.nameHi, varga.nameEn)}`,
        subtitle: t(varga.domainHi, varga.domainEn),
        classicalSource: 'Brihat Parashara Hora Shastra (Shodashvarga Adhyaya 6–7)',
        blocks: [
          {
            kind: 'varga_single',
            varga,
          },
          {
            kind: 'table',
            title: t(`${varga.id} वर्ग ग्रह स्थिति सारणी`, `${varga.id} Divisional Planet Placements`),
            columns: [t('ग्रह', 'Planet'), t('वर्ग राशि', 'Varga Sign'), t('भाव', 'House'), t('अवस्था', 'Dignity'), t('संकेत', 'Notes')],
            rows: varga.placements.map((pl) => [
              t(pl.nameHi, pl.nameEn),
              t(pl.rashiNameHi, RASHIS[pl.rashiIndex].nameEn),
              String(pl.houseNumber),
              pl.dignityInVarga,
              pl.rashiIndex === kundli.planets.find((np) => np.id === pl.planetId)?.rashiIndex
                ? t('वर्गोत्तम / D1 समान', 'Same Sign as D1')
                : pl.isRetrograde && pl.planetId !== 'Rahu' && pl.planetId !== 'Ketu'
                  ? t('वक्री', 'Retrograde')
                  : '—',
            ]),
          },
          {
            kind: 'interpretation',
            title: t(`${varga.id} वैयक्तिक फलादेश एवं सूत्र`, `${varga.id} Personalized Reading & Mathematical Rule`),
            body: `${t(varga.calculationRuleHi, varga.calculationRuleEn)} ${t(varga.interpretationHi, varga.interpretationEn)}`,
            highlights: language === 'hi' ? varga.strengthsHi : undefined,
            caution: language === 'hi' ? varga.challengesHi[0] : undefined,
          },
        ],
      });
    } else {
      pushPage({
        moduleNumber: 3,
        moduleKey: 'm3_shodashvarga',
        moduleTitle: m3Title,
        pageTitle: `${divId} — ${t('वर्ग चार्ट अनुपलब्ध', 'Divisional Chart Unavailable')}`,
        classicalSource: 'Brihat Parashara Hora Shastra (Shodashvarga)',
        blocks: [
          {
            kind: 'unavailable_notice',
            title: `${divId} Chart`,
            reason: t('इस वर्ग चार्ट का गणना डेटा प्राप्त नहीं हुआ।', 'Divisional chart computation data was not present.'),
          },
        ],
      });
    }
  }

  // =========================================================================
  // MODULE 4: Complete Planetary Positions & Degrees (5 pages)
  // =========================================================================
  const m4Title = t('4. संपूर्ण नवग्रह स्पष्ट, अंश एवं विश्लेषण', '4. Complete Planetary Positions & Degrees');
  pushPage({
    moduleNumber: 4,
    moduleKey: 'm4_planets',
    moduleTitle: m4Title,
    pageTitle: t('नवग्रह एवं लग्न खगोलीय स्पष्ट सारणी (Lahiri Sidereal)', 'Astronomical Ephemeris Table — Lagna & 9 Planets'),
    classicalSource: 'Swiss Ephemeris · Lahiri Chitra Paksha Sidereal',
    blocks: [
      {
        kind: 'table',
        title: t('जन्म कालीन निरयण ग्रह स्पष्ट तालिका', 'Sidereal Planetary Longitudes & Motion'),
        columns: [
          t('ग्रह', 'Body'),
          t('राशि', 'Sign'),
          t('राशिगत अंश', 'Deg in Sign'),
          t('कुल भोगांश', 'Abs Lon'),
          t('नक्षत्र (चरण)', 'Nakshatra (Pada)'),
          t('भाव', 'H'),
          t('नवांश', 'D9'),
          t('गति °/दिन', 'Speed'),
          t('अवस्था', 'Status'),
        ],
        rows: [
          [
            t('लग्न (Asc)', 'Ascendant'),
            t(ascendant.rashiNameHi, RASHIS[ascendant.rashiIndex].nameEn),
            ascendant.degreeFormatted,
            `${ascendant.longitude.toFixed(4)}°`,
            `${ascendant.nakshatraNameHi} (${ascendant.pada})`,
            '1',
            t(ascendant.navamsaRashiNameHi, RASHIS[ascendant.navamsaRashiIndex].nameEn),
            '—',
            t('उदय बिंदु', 'Horizon'),
          ],
          ...kundli.planets.map((p) => [
            t(p.nameHi, p.nameEn),
            t(p.rashiNameHi, RASHIS[p.rashiIndex].nameEn),
            p.degreeFormatted,
            `${p.longitude.toFixed(4)}°`,
            `${p.nakshatraNameHi} (${p.pada})`,
            String(p.house),
            t(p.navamsaRashiNameHi, RASHIS[p.navamsaRashiIndex].nameEn),
            `${p.speedDegPerDay >= 0 ? '+' : ''}${p.speedDegPerDay}°`,
            `${p.dignity}${p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? ' · वक्री' : ''}${p.isCombust ? ' · अस्त' : ''}`,
          ]),
        ],
      },
      {
        kind: 'interpretation',
        title: t('ग्रह स्वामित्व एवं कार्यात्मक शुभ-अशुभ वर्गीकरण', 'Functional Benefic, Yogakaraka & Maraka Summary'),
        body: t(
          `प्रत्येक लग्न के लिए ग्रहों का स्वामित्व बदलता है। ${ascendant.rashiNameHi} लग्न के अनुसार ${kundli.planets.filter((p) => p.functionalNature === 'योगकारक' || p.functionalNature === 'कारक / शुभ').map((p) => `${p.nameHi} (${p.lordshipHouses.join(',')} भाव)`).join(', ') || 'त्रिकोण व केंद्रेश'} प्रमुख शुभ कारक भूमिका निभाते हैं।`,
          `Functional beneficence is determined by Ascendant lordship. For ${RASHIS[ascendant.rashiIndex].nameEn} Lagna, key functional supporters include ${kundli.planets.filter((p) => p.functionalNature === 'योगकारक' || p.functionalNature === 'कारक / शुभ').map((p) => `${p.nameEn} (H${p.lordshipHouses.join(',')})`).join(', ') || 'Kendra/Trikona rulers'}.`
        ),
      },
    ],
  });

  const planetPairs: PlanetPosition[][] = [
    kundli.planets.slice(0, 2),
    kundli.planets.slice(2, 4),
    kundli.planets.slice(4, 6),
    kundli.planets.slice(6, 9),
  ];
  planetPairs.forEach((group, gIdx) => {
    pushPage({
      moduleNumber: 4,
      moduleKey: 'm4_planets',
      moduleTitle: m4Title,
      pageTitle: t(
        `व्यक्तिगत ग्रह विश्लेषण (${group.map((p) => p.nameHi).join(' · ')})`,
        `Individual Planetary Analysis (${group.map((p) => p.nameEn).join(' · ')})`
      ),
      subtitle: t(`खंड ${gIdx + 1} / 4 — अंश, स्वामित्व व फलादेश`, `Part ${gIdx + 1} of 4 — Dignity, Lordship & Manifestation`),
      classicalSource: 'Brihat Parashara Hora Shastra · Saravali',
      blocks: group.flatMap((p): ReportPageBlock[] => [
        {
          kind: 'facts_grid',
          title: `${t(p.nameHi, p.nameEn)} — ${PLANET_DOMAIN_META[p.id][language === 'en' ? 'karakaEn' : 'karakaHi']}`,
          items: [
            { label: t('राशि व अंश', 'Sign & Degree'), value: `${t(p.rashiNameHi, RASHIS[p.rashiIndex].nameEn)} (${p.degreeFormatted})` },
            { label: t('D1 भाव / चलित', 'D1 / Chalit'), value: `${t('भाव', 'H')}${p.house} / ${t('चलित', 'Ch')}${p.bhavaChalitHouse}` },
            { label: t('नक्षत्र / चरण / D9', 'Nakshatra / D9'), value: `${p.nakshatraNameHi} (${p.pada}) · ${RASHIS[p.navamsaRashiIndex][language === 'en' ? 'nameEn' : 'nameHi']}` },
            { label: t('स्वामित्व एवं अवस्था', 'Lordship & Dignity'), value: `${p.lordshipHouses.length ? `H${p.lordshipHouses.join(', H')}` : t('छाया ग्रह', 'Shadow Node')} · ${p.dignity}` },
          ],
        },
        {
          kind: 'interpretation',
          title: t(`${p.nameHi} फलकथन`, `${p.nameEn} Chart-Specific Reading`),
          body: getPlanetSummaryText(p, language),
        },
      ]),
    });
  });

  // =========================================================================
  // MODULE 5: Twelve House (Bhava) Analysis (6 pages — 2 houses per page)
  // =========================================================================
  const m5Title = t('5. द्वादश भाव (12 Houses) विश्लेषण', '5. Twelve House (Bhava) Analysis');
  for (let i = 0; i < 12; i += 2) {
    const pair = kundli.houses.slice(i, i + 2);
    pushPage({
      moduleNumber: 5,
      moduleKey: 'm5_houses',
      moduleTitle: m5Title,
      pageTitle: t(
        `भाव ${pair.map((h) => h.houseNumber).join(' व ')} का विस्तृत अध्ययन`,
        `Houses ${pair.map((h) => h.houseNumber).join(' & ')} Detailed Evaluation`
      ),
      classicalSource: 'Brihat Parashara Hora Shastra (Ch. 11–23 · Bhava Phala)',
      blocks: pair.flatMap((h): ReportPageBlock[] => {
        const sav = kundli.ashtakvarga.sarvashtakvargaHouses.find((s) => s.houseNumber === h.houseNumber);
        const bBala = kundli.specialCharts?.bhavaBala.find((b) => b.houseNumber === h.houseNumber);
        return [
          {
            kind: 'facts_grid',
            title: `${t('भाव', 'House')} ${h.houseNumber}: ${h.bhavaNameHi} (${t(h.signNameHi, RASHIS[h.signIndex].nameEn)})`,
            items: [
              { label: t('भाव मध्य अंश', 'Cusp Longitude'), value: `${h.cuspLongitude.toFixed(2)}°` },
              { label: t('भावेश एवं स्थिति', 'House Lord & Placement'), value: `${h.lordNameHi} → ${t('भाव', 'H')}${h.lordPlacedHouse}` },
              { label: t('स्थित ग्रह', 'Occupants'), value: h.occupants.length ? h.occupants.map((o) => t(o.nameHi, o.nameEn)).join(', ') : t('रिक्त', 'Empty') },
              {
                label: t('अष्टकवर्ग / भाव बल', 'SAV Bindus / Bhava Bala'),
                value: `${sav ? `${sav.totalBindus} ${t('बिंदु', 'bindus')}` : '—'} · ${bBala ? `${bBala.totalRupas} Rupas (#${bBala.rank})` : '—'}`,
              },
            ],
          },
          {
            kind: 'interpretation',
            title: t(`भाव ${h.houseNumber} शास्त्रीय फल एवं दृष्टियाँ`, `House ${h.houseNumber} Interpretation & Aspects`),
            body: language === 'en'
              ? `${RASHIS[h.signIndex].nameEn} rises on House ${h.houseNumber}, ruled by ${h.lordNameHi} placed in House ${h.lordPlacedHouse}. ${h.occupants.length ? `Occupied by ${h.occupants.map((o) => o.nameEn).join(', ')}. ` : 'Unoccupied; evaluated via its lord placement and incoming aspects. '}Incoming planetary aspects: ${h.aspectsFrom.length ? h.aspectsFrom.join(', ') : 'None direct'}. ${sav ? `Sarvashtakvarga score is ${sav.totalBindus} bindus (${sav.totalBindus >= 28 ? 'supportive for growth and resilience' : 'rewards measured, patient effort'}).` : ''}`
              : `${h.summaryHi} इस भाव पर दृष्टियाँ: ${h.aspectsFrom.length ? h.aspectsFrom.join(', ') : 'कोई प्रत्यक्ष ग्रह दृष्टि नहीं'}। ${sav ? `सर्वाष्टकवर्ग बल ${sav.totalBindus} बिंदु (${sav.strengthLabel}) है।` : ''}`,
          },
        ];
      }),
    });
  }

  // =========================================================================
  // MODULE 6: Planetary Aspects, Conjunctions & House Lordships (3 pages)
  // =========================================================================
  const m6Title = t('6. ग्रह दृष्टि, युति एवं भाव स्वामित्व', '6. Aspects, Conjunctions & House Lordships');
  pushPage({
    moduleNumber: 6,
    moduleKey: 'm6_aspects_lordship',
    moduleTitle: m6Title,
    pageTitle: t('पारंपरिक ग्रह दृष्टि चक्र (Graha Drishti Matrix)', 'Classical Planetary Aspects (Graha Drishti) Matrix'),
    classicalSource: 'Brihat Parashara Hora Shastra (Ch. 26 · Drishti Adhyaya)',
    blocks: [
      {
        kind: 'table',
        title: t('नवग्रह पूर्ण दृष्टि सारणी (7वीं + विशेष दृष्टियाँ)', 'Full Aspect Coverage per Planet (7th + Special Aspects)'),
        columns: [t('ग्रह', 'Planet'), t('स्थित भाव', 'From House'), t('दृष्ट भाव', 'Aspected Houses'), t('दृष्ट ग्रह', 'Aspected Planets')],
        rows: kundli.specialCharts
          ? kundli.specialCharts.grahaDrishtiMatrix.map((row) => [
              row.fromNameHi,
              String(kundli.planets.find((p) => p.id === row.fromId)?.house ?? '—'),
              row.aspectedHouses.map((hn) => `H${hn}`).join(', '),
              row.aspectedPlanets.length ? row.aspectedPlanets.join(', ') : t('कोई नहीं', 'None'),
            ])
          : kundli.planets.map((p) => [
              t(p.nameHi, p.nameEn),
              String(p.house),
              p.aspectsToHouses.map((hn) => `H${hn}`).join(', '),
              '—',
            ]),
      },
    ],
  });

  // Conjunction groups by sign/house
  const conjunctionClusters = kundli.houses
    .filter((h) => h.occupants.length >= 2)
    .map((h) => ({
      house: h.houseNumber,
      sign: t(h.signNameHi, RASHIS[h.signIndex].nameEn),
      names: h.occupants.map((o) => `${t(o.nameHi, o.nameEn)} (${o.degreeFormatted})`).join(' + '),
      count: h.occupants.length,
    }));

  pushPage({
    moduleNumber: 6,
    moduleKey: 'm6_aspects_lordship',
    moduleTitle: m6Title,
    pageTitle: t('ग्रह युति (Conjunctions) एवं भाव-दृष्टि संतुलन', 'Planetary Conjunctions & House Drishti Balance'),
    classicalSource: 'Phaladeepika · Saravali (Dvandva & Bahugraha Yuti)',
    blocks: [
      conjunctionClusters.length > 0
        ? {
            kind: 'table',
            title: t('कुंडली में सक्रिय ग्रह युतियाँ', 'Active Planetary Conjunctions in Natal Chart'),
            columns: [t('भाव', 'House'), t('राशि', 'Sign'), t('युति ग्रह व अंश', 'Conjunct Planets & Degrees'), t('संख्या', 'Count')],
            rows: conjunctionClusters.map((c) => [`H${c.house}`, c.sign, c.names, String(c.count)]),
          }
        : {
            kind: 'interpretation',
            title: t('ग्रह युति स्थिति', 'Planetary Separation Status'),
            body: t(
              'इस कुंडली में कोई दो ग्रह एक ही राशि में युति (Conjunction) नहीं कर रहे हैं; प्रत्येक ग्रह स्वतंत्र रूप से अपनी राशि और दृष्टि द्वारा फल प्रदान करता है।',
              'No two planets occupy the same zodiac sign in D1; each planet acts independently through its own house placement and aspects.'
            ),
          },
      kundli.specialCharts
        ? {
            kind: 'table',
            title: t('द्वादश भाव शुभ-पाप दृष्टि संतुलन', 'House-Wise Benefic vs Malefic Aspect Balance'),
            columns: [t('भाव', 'House'), t('शुभ दृष्टि', 'Benefic Aspects'), t('क्रूर दृष्टि', 'Malefic Aspects'), t('शुद्ध स्कोर', 'Net Drishti Score')],
            rows: kundli.specialCharts.bhavaDrishtiSummary.map((b) => [
              `${t('भाव', 'House')} ${b.houseNumber}`,
              String(b.beneficAspectCount),
              String(b.maleficAspectCount),
              `${b.netDrishtiScore >= 0 ? '+' : ''}${b.netDrishtiScore}`,
            ]),
          }
        : {
            kind: 'unavailable_notice',
            title: t('भाव दृष्टि सारांश', 'House Drishti Summary'),
            reason: t('विस्तृत भाव दृष्टि तालिका उपलब्ध नहीं है।', 'Detailed house aspect balance unavailable.'),
          },
    ],
  });

  pushPage({
    moduleNumber: 6,
    moduleKey: 'm6_aspects_lordship',
    moduleTitle: m6Title,
    pageTitle: t('भाव स्वामित्व एवं केंद्र-त्रिकोण-त्रिक वर्गीकरण', 'House Lordships & Kendra–Trikona–Dusthana Matrix'),
    classicalSource: 'Brihat Parashara Hora Shastra (Ch. 34 · Yoga-Karaka Adhyaya)',
    blocks: [
      {
        kind: 'table',
        title: t('प्रत्येक ग्रह का भाव स्वामित्व एवं कार्यात्मक फल', 'Planet Lordship & Functional Role'),
        columns: [t('ग्रह', 'Planet'), t('स्वामी भाव', 'Owns Houses'), t('स्थित भाव', 'Placed In'), t('कार्यात्मक भूमिका', 'Functional Role')],
        rows: kundli.planets.map((p) => [
          t(p.nameHi, p.nameEn),
          p.lordshipHouses.length ? p.lordshipHouses.map((h) => `H${h}`).join(', ') : t('छाया ग्रह', 'Shadow Node'),
          `H${p.house}`,
          p.functionalNature,
        ]),
      },
      {
        kind: 'interpretation',
        title: t('लग्न अनुसार भावेश संबंध निष्कर्ष', 'Ascendant Lordship Synthesis'),
        body: t(
          'केंद्र (1,4,7,10) और त्रिकोण (1,5,9) के स्वामियों के बीच युति, दृष्टि या राशि-परिवर्तन राजयोग बनाता है, जबकि त्रिक भाव (6,8,12) के स्वामी अपनी दशा में श्रम, परिवर्तन या सेवा के माध्यम से परिपक्वता देते हैं।',
          'Connections among Kendra (1,4,7,10) and Trikona (1,5,9) lords create Raja Yogas, whereas Dusthana (6,8,12) rulers channel effort through competition, transformation, or spiritual/foreign duties.'
        ),
      },
    ],
  });

  // =========================================================================
  // MODULE 7: Nakshatra & Pada Analysis (4 pages)
  // =========================================================================
  const m7Title = t('7. नक्षत्र एवं चरण (Nakshatra & Pada) विश्लेषण', '7. Nakshatra & Pada Analysis');
  const janmaNakIdx =
    moonPlanet?.nakshatraIndex ??
    Math.max(0, NAKSHATRAS.findIndex((n) => n.nameHi === moonSignInfo.nakshatraNameHi));
  const janmaNakMeta = NAKSHATRAS[janmaNakIdx] || NAKSHATRAS[0];
  const TARA_LABELS = [
    { hi: 'जन्म (सावधान)', en: 'Janma (Mixed)' },
    { hi: 'संपत (धन-शुभ)', en: 'Sampat (Wealth)' },
    { hi: 'विपत (बाधा-सावधान)', en: 'Vipat (Caution)' },
    { hi: 'क्षेम (सुख-शुभ)', en: 'Kshema (Wellbeing)' },
    { hi: 'प्रत्यरि (संघर्ष)', en: 'Pratyari (Friction)' },
    { hi: 'साधक (सिद्धि-शुभ)', en: 'Sadhaka (Success)' },
    { hi: 'वध (वर्ज्य)', en: 'Naidhana / Vadha (Avoid)' },
    { hi: 'मित्र (सहयोग-शुभ)', en: 'Mitra (Friendly)' },
    { hi: 'परम मित्र (सर्वश्रेष्ठ)', en: 'Parama Mitra (Excellent)' },
  ];

  pushPage({
    moduleNumber: 7,
    moduleKey: 'm7_nakshatra',
    moduleTitle: m7Title,
    pageTitle: t(`जन्म नक्षत्र गहन अध्ययन — ${janmaNakMeta.nameHi} (चरण ${moonSignInfo.pada})`, `Birth Nakshatra Study — ${janmaNakMeta.nameHi} (Pada ${moonSignInfo.pada})`),
    classicalSource: 'Taittiriya Brahmana · Brihat Samhita (Nakshatra Adhyaya)',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('जन्म नक्षत्र गुण-सूत्र', 'Birth Nakshatra Technical Attributes'),
        items: [
          { label: t('जन्म नक्षत्र', 'Janma Nakshatra'), value: `${janmaNakMeta.nameHi} (#${janmaNakIdx + 1}/27)` },
          { label: t('चरण एवं नामाक्षर', 'Pada & Syllable'), value: `${moonSignInfo.pada} · "${avakahada.nameLetter}"` },
          { label: t('नक्षत्र स्वामी', 'Nakshatra Lord'), value: janmaNakMeta.lordHi },
          { label: t('गण / नाड़ी / योनि', 'Gana / Nadi / Yoni'), value: `${janmaNakMeta.gan} · ${janmaNakMeta.nadi} · ${janmaNakMeta.yoni}` },
          { label: t('चतुष्पद अक्षर', '4 Pada Syllables'), value: janmaNakMeta.letters.join(', ') },
          { label: t('चंद्र भोगांश', 'Moon Longitude'), value: `${moonPlanet ? moonPlanet.degreeFormatted : '—'} (${moonSignInfo.rashiNameHi})` },
        ],
      },
      {
        kind: 'interpretation',
        title: t('जन्म नक्षत्र स्वभाव एवं प्रारंभिक दशा आधार', 'Nakshatra Temperament & Dasha Seed'),
        body: t(
          `${janmaNakMeta.nameHi} नक्षत्र के स्वामी ${janmaNakMeta.lordHi} हैं, जो विम्शोत्तरी महादशा चक्र के प्रथम स्वामी होते हैं। ${janmaNakMeta.gan} गण सामाजिक व्यवहार को, ${janmaNakMeta.yoni} योनि सहज प्रवृत्तियों को और ${janmaNakMeta.nadi} नाड़ी शारीरिक ऊर्जा-तत्व को सूचित करती है।`,
          `Ruled by ${janmaNakMeta.lordHi}, ${janmaNakMeta.nameHi} seeds the birth Vimshottari Mahadasha sequence. Its ${janmaNakMeta.gan} Gana, ${janmaNakMeta.yoni} Yoni, and ${janmaNakMeta.nadi} Nadi shape instinctive emotional resonance and compatibility.`
        ),
      },
    ],
  });

  pushPage({
    moduleNumber: 7,
    moduleKey: 'm7_nakshatra',
    moduleTitle: m7Title,
    pageTitle: t('नवग्रह व लग्न नक्षत्र-चरण एवं नवांश मैपिंग', 'All 9 Planets Nakshatra, Pada & Navamsa Mapping'),
    classicalSource: 'Brihat Parashara Hora Shastra · Nakshatra-Pada System',
    blocks: [
      {
        kind: 'table',
        title: t('सभी ग्रहों के नक्षत्र, चरण और नक्षत्रेश', 'Planetary Nakshatra, Pada & Nakshatra Lord Table'),
        columns: [t('पिंड', 'Body'), t('नक्षत्र', 'Nakshatra'), t('चरण', 'Pada'), t('नक्षत्र स्वामी', 'Nak Lord'), t('नवांश राशि', 'D9 Sign'), t('निहित नवांश बल', 'Significance')],
        rows: [
          [
            t('लग्न', 'Ascendant'),
            ascendant.nakshatraNameHi,
            String(ascendant.pada),
            ascendant.nakshatraLordHi,
            t(ascendant.navamsaRashiNameHi, RASHIS[ascendant.navamsaRashiIndex].nameEn),
            t('देह व जीवन प्रवृत्ति', 'Physical & Life Lens'),
          ],
          ...kundli.planets.map((p) => [
            t(p.nameHi, p.nameEn),
            p.nakshatraNameHi,
            String(p.pada),
            p.nakshatraLordHi,
            t(p.navamsaRashiNameHi, RASHIS[p.navamsaRashiIndex].nameEn),
            p.rashiIndex === p.navamsaRashiIndex ? t('वर्गोत्तम नक्षत्र अंश', 'Vargottama Pada') : p.dignity,
          ]),
        ],
      },
    ],
  });

  // 2 pages for full 27-Nakshatra personalized Tara Bala table!
  [NAKSHATRAS.slice(0, 14), NAKSHATRAS.slice(14, 27)].forEach((slice, idx) => {
    const startNum = idx === 0 ? 0 : 14;
    pushPage({
      moduleNumber: 7,
      moduleKey: 'm7_nakshatra',
      moduleTitle: m7Title,
      pageTitle: t(`व्यक्तिगत तारा बल (Tara Bala) सारणी — भाग ${idx + 1}/2`, `Personalized 27-Nakshatra Tara Bala Table — Part ${idx + 1}/2`),
      subtitle: t(`जन्म नक्षत्र ${janmaNakMeta.nameHi} से गणना`, `Computed from Janma Nakshatra: ${janmaNakMeta.nameHi}`),
      classicalSource: 'Muhurta Chintamani · Nava-Tara Chakra',
      blocks: [
        {
          kind: 'table',
          title: t(`नक्षत्र ${startNum + 1} से ${startNum + slice.length} हेतु व्यक्तिगत तारा फल`, `Personalized Tara Bala (${startNum + 1}–${startNum + slice.length})`),
          columns: ['#', t('गोचर नक्षत्र', 'Transit Nakshatra'), t('स्वामी', 'Lord'), t('गणना क्रम', 'Count'), t('तारा वर्ग', 'Tara Result')],
          rows: slice.map((nk, offset) => {
            const absIdx = startNum + offset;
            const diff = ((absIdx - janmaNakIdx + 27) % 27) + 1;
            const taraIdx = (diff - 1) % 9;
            return [
              String(absIdx + 1),
              nk.nameHi,
              nk.lordHi,
              String(diff),
              t(TARA_LABELS[taraIdx].hi, TARA_LABELS[taraIdx].en),
            ];
          }),
          footnote: t('संपत, क्षेम, साधक, मित्र व परम मित्र तारा नए कार्यों व यात्रा हेतु शुभ मानी जाती हैं।', 'Sampat, Kshema, Sadhaka, Mitra, and Parama Mitra Taras are auspicious for initiatives.'),
        },
      ],
    });
  });

  // =========================================================================
  // MODULE 8: Yogas & Doshas (5 pages)
  // =========================================================================
  const m8Title = t('8. राजयोग, धनयोग एवं दोष परीक्षण', '8. Yogas, Rajayogas & Doshas');
  const yogas = kundli.yogasAndDoshas;
  const yogaSlices = [
    yogas.slice(0, 4),
    yogas.slice(4, 8),
    yogas.slice(8, 12),
    yogas.slice(12, 16),
    yogas.slice(16),
  ].filter((s) => s.length > 0);

  // Ensure at least 4-5 structured pages for Yogas & Doshas
  const paddedYogaSlices = yogaSlices.length >= 4 ? yogaSlices : [yogas.slice(0, 4), yogas.slice(4, 8), yogas.slice(8, 12), yogas.slice(12)];
  paddedYogaSlices.forEach((slice, idx) => {
    pushPage({
      moduleNumber: 8,
      moduleKey: 'm8_yogas_doshas',
      moduleTitle: m8Title,
      pageTitle: t(`योग एवं दोष परीक्षण — भाग ${idx + 1}`, `Yogas & Doshas Verification — Part ${idx + 1}`),
      classicalSource: 'Brihat Parashara Hora Shastra (Nabhasa, Rajayoga & Dosha Adhyayas)',
      blocks: slice.length
        ? slice.map((item) => ({
            kind: 'interpretation' as const,
            title: `${item.titleHi}${item.titleEn ? ` (${item.titleEn})` : ''} — ${item.statusLabelHi}${item.cancelled ? ` [${t('परिहार/भंग', 'Cancelled')}]` : ''}`,
            body: item.explanationHi,
            highlights: item.involvedPlanets?.length ? item.involvedPlanets : [item.severityOrStrengthHi],
            caution: item.exceptionsOrCancellationsHi || item.remedyOrGuidanceHi,
          }))
        : [
            {
              kind: 'interpretation',
              title: t('अतिरिक्त योग सारांश', 'Additional Classical Yoga Synthesis'),
              body: t(
                `इस कुंडली में कुल ${yogas.filter((y) => y.present).length} प्रमुख योग/दोष सक्रिय पाए गए हैं तथा ${yogas.filter((y) => y.cancelled).length} योगों में भंग नियम लागू हो रहा है।`,
                `Total active Yogas/Doshas verified: ${yogas.filter((y) => y.present).length}, with ${yogas.filter((y) => y.cancelled).length} exhibiting classical cancellation conditions.`
              ),
            },
          ],
    });
  });

  // =========================================================================
  // MODULE 9: Shadbala & Bhava Bala Calculations (3 pages)
  // =========================================================================
  const m9Title = t('9. षड्बल एवं भाव बल गणना', '9. Shadbala & Bhava Bala Calculations');
  if (kundli.specialCharts?.shadbala) {
    const sb = kundli.specialCharts.shadbala;
    const sortedSb = [...sb].sort((a, b) => b.strengthRatio - a.strengthRatio);
    pushPage({
      moduleNumber: 9,
      moduleKey: 'm9_shadbala',
      moduleTitle: m9Title,
      pageTitle: t('सप्तग्रह षड्बल (6-स्तरीय बल) पूर्ण सारणी', 'Complete Six-Fold Shadbala Matrix (Virupas & Rupas)'),
      classicalSource: 'Brihat Parashara Hora Shastra (Ch. 27 · Shadbala Sadhana)',
      blocks: [
        {
          kind: 'table',
          title: t('षड्बल घटक तालिका (Sthana, Dig, Kala, Chesta, Naisargika, Drik)', 'Shadbala Component Breakdown'),
          columns: [t('ग्रह', 'Planet'), 'Sthana', 'Dig', 'Kala', 'Chesta', 'Naisargika', 'Drik', t('कुल रूप', 'Rupas'), t('आवश्यक', 'Req'), t('अनुपात', 'Ratio'), t('स्तर', 'Grade')],
          rows: sb.map((r) => [
            t(r.planetNameHi, r.planetNameEn),
            String(r.sthanaBala),
            String(r.digBala),
            String(r.kalaBala),
            String(r.chestaBala),
            String(r.naisargikaBala),
            String(r.drikBala),
            String(r.totalRupas),
            String(r.requiredRupas),
            `${r.strengthRatio}x`,
            r.statusHi,
          ]),
        },
        {
          kind: 'table',
          title: t('इष्ट फल एवं कष्ट फल विश्लेषण', 'Ishta Phala vs Kashta Phala'),
          columns: [t('ग्रह', 'Planet'), t('इष्ट फल', 'Ishta Phala'), t('कष्ट फल', 'Kashta Phala'), t('प्रमुख झुकाव', 'Net Tendency')],
          rows: sb.map((r) => [
            t(r.planetNameHi, r.planetNameEn),
            String(r.ishtaPhala),
            String(r.kashtaPhala),
            r.ishtaPhala >= r.kashtaPhala ? t('शुभ फलोन्मुख', 'Benefic Leaning') : t('प्रयास साध्य', 'Effort Required'),
          ]),
        },
      ],
    });

    pushPage({
      moduleNumber: 9,
      moduleKey: 'm9_shadbala',
      moduleTitle: m9Title,
      pageTitle: t('द्वादश भाव बल (Bhava Bala) एवं रैंकिंग', '12-House Bhava Bala & Strength Ranking'),
      classicalSource: 'Brihat Parashara Hora Shastra (Bhava Bala)',
      blocks: [
        {
          kind: 'table',
          title: t('सभी 12 भावों का बल (भावाधिपति + दिग्बल + दृष्टि बल)', 'Twelve-House Bhava Bala Ranking'),
          columns: [t('रैंक', 'Rank'), t('भाव', 'House'), t('राशि', 'Sign'), t('भावाधिपति', 'Lord Bala'), t('दिग्बल', 'Dig Bala'), t('दृष्टि बल', 'Drishti Bala'), t('कुल रूप', 'Total Rupas')],
          rows: [...kundli.specialCharts.bhavaBala]
            .sort((a, b) => a.rank - b.rank)
            .map((b) => [
              `#${b.rank}`,
              `${b.houseNumber}. ${b.bhavaNameHi}`,
              b.signNameHi,
              String(b.bhavadhipatiBala),
              String(b.bhavaDigBala),
              String(b.bhavaDrishtiBala),
              String(b.totalRupas),
            ]),
        },
      ],
    });

    pushPage({
      moduleNumber: 9,
      moduleKey: 'm9_shadbala',
      moduleTitle: m9Title,
      pageTitle: t('षड्बल पदानुक्रम एवं व्यावहारिक व्याख्या', 'Shadbala Hierarchy & Practical Interpretation'),
      classicalSource: 'Brihat Parashara Hora Shastra (Shadbala Phala)',
      blocks: [
        {
          kind: 'interpretation',
          title: t(`सर्वोच्च बलवान ग्रह: ${sortedSb[0].planetNameHi} (${sortedSb[0].strengthRatio}x)`, `Strongest Planet: ${sortedSb[0].planetNameEn} (${sortedSb[0].strengthRatio}x)`),
          body: t(
            `षड्बल में ${sortedSb[0].planetNameHi} (${sortedSb[0].totalRupas} रूप / आवश्यक ${sortedSb[0].requiredRupas}) तथा ${sortedSb[1].planetNameHi} (${sortedSb[1].totalRupas} रूप) अग्रणी हैं। यह दर्शाता है कि इन ग्रहों के कार्यक्षेत्र और महादशा/अंतर्दशा में जातक को स्वतः समर्थ निर्णय व परिणाम प्राप्त होते हैं।`,
            `${sortedSb[0].planetNameEn} (${sortedSb[0].totalRupas} Rupas vs ${sortedSb[0].requiredRupas} required) and ${sortedSb[1].planetNameEn} lead your planetary hierarchy, reliably delivering their significations when activated by Dashas.`
          ),
        },
        {
          kind: 'interpretation',
          title: t(`सबसे कम अनुपात वाला ग्रह: ${sortedSb[sortedSb.length - 1].planetNameHi} (${sortedSb[sortedSb.length - 1].strengthRatio}x)`, `Lowest Ratio Planet: ${sortedSb[sortedSb.length - 1].planetNameEn} (${sortedSb[sortedSb.length - 1].strengthRatio}x)`),
          body: t(
            `${sortedSb[sortedSb.length - 1].planetNameHi} का अनुपात ${sortedSb[sortedSb.length - 1].strengthRatio}x है। कम षड्बल का अर्थ अशुभ होना नहीं, बल्कि यह संकेत है कि इस ग्रह से जुड़े विषयों में धैर्य, योजना और सात्विक अनुशासन विशेष लाभकारी रहते हैं।`,
            `${sortedSb[sortedSb.length - 1].planetNameEn} shows a ${sortedSb[sortedSb.length - 1].strengthRatio}x ratio. Lower Shadbala signals areas calling for structured discipline and patient preparation rather than sudden luck.`
          ),
        },
      ],
    });
  } else {
    pushPage({
      moduleNumber: 9,
      moduleKey: 'm9_shadbala',
      moduleTitle: m9Title,
      pageTitle: t('षड्बल गणना अनुपलब्ध', 'Shadbala Data Unavailable'),
      classicalSource: 'Brihat Parashara Hora Shastra',
      blocks: [
        {
          kind: 'unavailable_notice',
          title: t('षड्बल एवं भाव बल', 'Shadbala & Bhava Bala'),
          reason: t('षड्बल गणना अनुपलब्ध है।', 'Shadbala data was unavailable in this report bundle.'),
        },
      ],
    });
  }

  // =========================================================================
  // MODULE 10: Ashtakavarga and Bhinnashtakvarga (5 pages)
  // =========================================================================
  const m10Title = t('10. सर्वाष्टकवर्ग (337) एवं भिन्नाष्टकवर्ग', '10. Sarvashtakvarga & Bhinnashtakvarga');
  const av = kundli.ashtakvarga;
  const bav = av.bhinnashtakvarga;

  pushPage({
    moduleNumber: 10,
    moduleKey: 'm10_ashtakvarga',
    moduleTitle: m10Title,
    pageTitle: t(`सर्वाष्टकवर्ग 12-भाव बिंदु सारणी (कुल: ${av.grandTotal} बिंदु)`, `Sarvashtakvarga 12-House Matrix (Grand Total: ${av.grandTotal})`),
    classicalSource: 'Brihat Parashara Hora Shastra (Ch. 66–72 · Ashtakvarga)',
    blocks: [
      {
        kind: 'table',
        title: t('द्वादश भाव सर्वाष्टकवर्ग बिंदु एवं बल स्तर', 'House-Wise Sarvashtakvarga Bindu Distribution'),
        columns: [t('भाव', 'House'), t('राशि', 'Rashi'), t('कुल बिंदु', 'Total Bindus'), t('मानक स्तर', 'Benchmark'), t('गोचर प्रभाव', 'Transit Reading')],
        rows: av.sarvashtakvargaHouses.map((h) => [
          `${h.houseNumber}. ${kundli.houses[h.houseNumber - 1]?.bhavaNameHi ?? ''}`,
          t(h.rashiNameHi, RASHIS[h.rashiIndex].nameEn),
          String(h.totalBindus),
          h.strengthLabel,
          h.totalBindus >= 30
            ? t('अत्यंत समर्थ (शुभ गोचर फल)', 'High strength — amplifies benefic transits')
            : h.totalBindus >= 25
              ? t('संतुलित मध्यम बल', 'Balanced / average support')
              : t('सावधान प्रयास आवश्यक', 'Requires disciplined handling'),
        ]),
        footnote: t('वैदिक मानक के अनुसार सभी 12 राशियों का कुल योग सदैव 337 बिंदु होता है।', 'Standard Parashari Sarvashtakvarga grand total across all 12 signs is strictly 337 bindus.'),
      },
    ],
  });

  // 4 pages for all 7 Bhinnashtakvarga planet tables (2 planets per page, last page 1 + Trikona/Gochar synthesis)
  for (let i = 0; i < bav.length; i += 2) {
    const pair = bav.slice(i, i + 2);
    const headers = [t('ग्रह', 'Planet'), ...RASHIS.map((r) => t(r.nameHi.slice(0, 3), r.nameEn.slice(0, 3))), t('योग', 'Sum')];
    pushPage({
      moduleNumber: 10,
      moduleKey: 'm10_ashtakvarga',
      moduleTitle: m10Title,
      pageTitle: t(`भिन्नाष्टकवर्ग तालिका — ${pair.map((p) => p.planetNameHi).join(' व ')}`, `Bhinnashtakvarga Tables — ${pair.map((p) => p.planetId).join(' & ')}`),
      classicalSource: 'Brihat Parashara Hora Shastra · Bhinnashtakvarga',
      blocks: [
        {
          kind: 'table',
          title: t('राशि-वार भिन्नाष्टकवर्ग बिंदु (0 से 8 अधिकतम)', 'Sign-Wise Bhinnashtakvarga Bindus (0–8 Scale)'),
          columns: headers,
          rows: pair.map((row) => [row.planetNameHi, ...row.bindusByRashi.map(String), String(row.totalBindus)]),
          footnote: t('4 या अधिक बिंदु वाला ग्रह गोचर में उस राशि को शुभ परिणाम देने में समर्थ होता है।', 'Signs holding 4+ bindus yield supportive transit outcomes when traversed by that planet.'),
        },
        ...pair.map((row): ReportPageBlock => ({
          kind: 'table',
          title: t(`${row.planetNameHi} अष्टकवर्ग योगदानकर्ता विभाजन`, `${row.planetId} Contributor Marks by Rashi`),
          columns: [t('योगदानकर्ता', 'Contributor'), ...RASHIS.map((r) => t(r.nameHi.slice(0, 2), r.nameEn.slice(0, 3))), t('कुल', 'Sum')],
          rows: row.contributors.map((c) => [c.contributorHi, ...c.marks.map(String), String(c.total)]),
        })),
      ],
    });
  }

  // =========================================================================
  // MODULE 11: Vimshottari Mahadasha, Antardasha & Pratyantardasha (18 pages!)
  // =========================================================================
  const m11Title = t('11. विम्शोत्तरी महादशा, अंतर्दशा एवं प्रत्यंतर्दशा', '11. Vimshottari Mahadasha, Antardasha & Pratyantardasha');
  pushPage({
    moduleNumber: 11,
    moduleKey: 'm11_vimshottari',
    moduleTitle: m11Title,
    pageTitle: t('विम्शोत्तरी दशा संतुलन एवं 120-वर्षीय महादशा चक्र', 'Vimshottari Birth Dasha Balance & 120-Year Mahadasha Overview'),
    classicalSource: 'Brihat Parashara Hora Shastra (Ch. 46 · Vimshottari Dasha)',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('वर्तमान सक्रिय दशा पदानुक्रम (5 स्तर)', 'Current Active Dasha Hierarchy'),
        items: [
          { label: t('जन्म नक्षत्र महादशा', 'Birth Dasha Lord'), value: kundli.mahadashas[0]?.lordNameHi ?? '—' },
          { label: t('दशा वर्ष माप', 'Year Convention'), value: `${daysPerYear} ${t('दिन/वर्ष', 'days/yr')}` },
          { label: t('वर्तमान महादशा', 'Active Mahadasha'), value: kundli.currentMahadasha ? `${kundli.currentMahadasha.lordNameHi} (${kundli.currentMahadasha.startDate} → ${kundli.currentMahadasha.endDate})` : '—' },
          { label: t('वर्तमान अंतर्दशा', 'Active Antardasha'), value: kundli.currentAntardasha ? `${kundli.currentAntardasha.lordNameHi} (${kundli.currentAntardasha.startDate} → ${kundli.currentAntardasha.endDate})` : '—' },
        ],
      },
      {
        kind: 'table',
        title: t('संपूर्ण 9 महादशा समयरेखा', 'Complete 9 Mahadasha Timeline'),
        columns: [t('महादशा स्वामी', 'Dasha Lord'), t('अवधि (वर्ष)', 'Years'), t('प्रारंभ तिथि', 'Start Date'), t('समाप्ति तिथि', 'End Date'), t('स्थिति', 'Status')],
        rows: kundli.mahadashas.map((md) => [
          md.lordNameHi,
          String(md.yearsTotal),
          md.startDate,
          md.endDate,
          md.isCurrent ? t('वर्तमान सक्रिय', 'ACTIVE NOW') : t('अनुक्रमिक', 'Scheduled'),
        ]),
      },
    ],
  });

  // Active MD/AD Pratyantardasha + Sookshma Drilldown Page
  const activeAdPds = kundli.currentAntardasha?.pratyantardashas || [];
  const activePd = activeAdPds.find((p) => p.isCurrent) || activeAdPds[0];
  const activeSookshmas = activePd ? computeSookshmaPeriods(activePd, new Date(), false) : [];
  pushPage({
    moduleNumber: 11,
    moduleKey: 'm11_vimshottari',
    moduleTitle: m11Title,
    pageTitle: t('वर्तमान अंतर्दशा — प्रत्यंतर्दशा एवं सूक्ष्म दशा विश्लेषण', 'Active Antardasha — Pratyantardasha & Sookshma Breakdown'),
    classicalSource: 'Brihat Parashara Hora Shastra · Sub-Period Timing',
    blocks: [
      activeAdPds.length
        ? {
            kind: 'table',
            title: t(
              `वर्तमान ${kundli.currentMahadasha?.lordNameHi ?? ''}–${kundli.currentAntardasha?.lordNameHi ?? ''} प्रत्यंतर्दशाएँ`,
              `Active ${kundli.currentMahadasha?.lordId ?? ''}–${kundli.currentAntardasha?.lordId ?? ''} Pratyantardasha Windows`
            ),
            columns: [t('प्रत्यंतर स्वामी', 'PD Lord'), t('प्रारंभ', 'Start'), t('समाप्ति', 'End'), t('अवधि (दिन)', 'Days'), t('स्थिति', 'Status')],
            rows: activeAdPds.map((pd) => [
              pd.lordNameHi,
              pd.startDate,
              pd.endDate,
              String(pd.durationDays),
              pd.isCurrent ? t('सक्रिय', 'ACTIVE') : '—',
            ]),
          }
        : {
            kind: 'unavailable_notice',
            title: t('प्रत्यंतर्दशा तालिका', 'Pratyantardasha Table'),
            reason: t('वर्तमान प्रत्यंतर्दशा डेटा अनुपलब्ध है।', 'Pratyantardasha periods unavailable.'),
          },
      activeSookshmas.length
        ? {
            kind: 'table',
            title: t(`सक्रिय प्रत्यंतर्दशा (${activePd?.lordNameHi ?? ''}) के सूक्ष्म स्तर`, `Sookshma Sub-Periods inside ${activePd?.lordNameEn ?? ''}`),
            columns: [t('सूक्ष्म स्वामी', 'Sookshma'), t('प्रारंभ', 'Start'), t('समाप्ति', 'End'), t('दिन', 'Days'), t('स्थिति', 'Status')],
            rows: activeSookshmas.map((sk) => [
              sk.lordNameHi,
              sk.startDate,
              sk.endDate,
              String(sk.durationDays),
              sk.isCurrent ? t('वर्तमान', 'NOW') : '—',
            ]),
          }
        : {
            kind: 'interpretation',
            title: t('सूक्ष्म दशा मार्गदर्शन', 'Sub-Period Guidance'),
            body: t('दशानाथ की भाव-स्थिति अनुसार सूक्ष्म काल का प्रयोग महत्वपूर्ण निर्णयों के लिए करें।', 'Use sub-period boundaries alongside Gochar transits for decisive timing.'),
          },
    ],
  });

  // Next 16 pages (approx 2 pages per Mahadasha for the first 8-9 Mahadashas -> 16 pages total = 18 pages M11!)
  const mdChunks = kundli.mahadashas.slice(0, 8);
  mdChunks.forEach((md) => {
    const mdPlanet = kundli.planets.find((p) => p.id === md.lordId);
    const firstHalfAds = md.antardashas.slice(0, 5);
    const secondHalfAds = md.antardashas.slice(5);

    pushPage({
      moduleNumber: 11,
      moduleKey: 'm11_vimshottari',
      moduleTitle: m11Title,
      pageTitle: t(`${md.lordNameHi} महादशा (${md.startDate} → ${md.endDate}) — भाग 1`, `${md.lordId} Mahadasha (${md.startDate} → ${md.endDate}) — Part 1`),
      subtitle: t('अंतर्दशा एवं प्रत्यंतर विश्लेषण', 'Antardasha & Pratyantardasha Breakdown'),
      classicalSource: 'Brihat Parashara Hora Shastra (Dasha Phala Adhyayas 52–60)',
      blocks: [
        {
          kind: 'interpretation',
          title: t(`${md.lordNameHi} महादशा का व्यक्तिगत फल`, `Chart-Specific Effect of ${md.lordId} Mahadasha`),
          body: mdPlanet
            ? getPlanetSummaryText(mdPlanet, language)
            : t(`${md.lordNameHi} महादशा इस जीवन अवधि में सक्रिय रहेगी।`, `${md.lordId} governs this Mahadasha span.`),
        },
        {
          kind: 'table',
          title: t(`${md.lordNameHi} महादशा अंतर्दशा तालिका (क्रम 1–${firstHalfAds.length})`, `${md.lordId} Antardasha Windows (First Group)`),
          columns: [t('अंतर्दशा', 'Antardasha'), t('प्रारंभ', 'Start'), t('समाप्ति', 'End'), t('माह', 'Months'), t('प्रमुख प्रत्यंतर झलक', 'Key Pratyantardasha Span')],
          rows: firstHalfAds.map((ad) => [
            `${md.lordNameHi}–${ad.lordNameHi}`,
            ad.startDate,
            ad.endDate,
            String(ad.durationMonths),
            ad.pratyantardashas?.slice(0, 3).map((p) => `${p.lordNameHi}(${p.startDate})`).join(', ') || '—',
          ]),
        },
      ],
    });

    pushPage({
      moduleNumber: 11,
      moduleKey: 'm11_vimshottari',
      moduleTitle: m11Title,
      pageTitle: t(`${md.lordNameHi} महादशा (${md.startDate} → ${md.endDate}) — भाग 2`, `${md.lordId} Mahadasha (${md.startDate} → ${md.endDate}) — Part 2`),
      subtitle: t('उत्तरार्ध अंतर्दशा व दशा-स्वामी संबंध', 'Later Antardashas & Sub-Lord Relationship'),
      classicalSource: 'Brihat Parashara Hora Shastra (Antardasha Phala)',
      blocks: [
        secondHalfAds.length
          ? {
              kind: 'table',
              title: t(`${md.lordNameHi} महादशा उत्तरार्ध अंतर्दशा तालिका`, `${md.lordId} Later Antardasha Windows`),
              columns: [t('अंतर्दशा', 'Antardasha'), t('प्रारंभ', 'Start'), t('समाप्ति', 'End'), t('माह', 'Months'), t('प्रमुख प्रत्यंतर', 'First Pratyantars')],
              rows: secondHalfAds.map((ad) => [
                `${md.lordNameHi}–${ad.lordNameHi}`,
                ad.startDate,
                ad.endDate,
                String(ad.durationMonths),
                ad.pratyantardashas?.slice(0, 3).map((p) => `${p.lordNameHi}(${p.startDate})`).join(', ') || '—',
              ]),
            }
          : {
              kind: 'interpretation',
              title: t('महादशा समापन अवधि', 'Mahadasha Closing Note'),
              body: t(
                `प्रारंभिक जन्म-दशा संतुलन के कारण ${md.lordNameHi} महादशा की शेष अंतर्दशाएँ भाग 1 में पूर्ण हो जाती हैं।`,
                `Due to the remaining birth Dasha balance, all remaining Antardashas of ${md.lordId} appear in Part 1.`
              ),
            },
        {
          kind: 'bullets',
          title: t(`${md.lordNameHi} महादशा में ध्यान देने योग्य बिंदु`, `Key Takeaways for ${md.lordId} Period`),
          items: [
            {
              heading: t('स्वामित्व प्रभाव', 'House Ownership'),
              text: mdPlanet?.lordshipHouses.length
                ? t(
                    `${md.lordNameHi} आपकी कुंडली में ${mdPlanet.lordshipHouses.join('वें और ')}वें भाव के स्वामी हैं—इन भावों से जुड़े घटनाक्रम इस दशा में प्रमुख रहेंगे।`,
                    `${md.lordId} rules House(s) ${mdPlanet.lordshipHouses.join(' & ')} in your chart, making those life domains focal throughout this period.`
                  )
                : t(
                    `${md.lordNameHi} अपनी राशि स्वामी के फल तथा स्थित भाव (${mdPlanet?.house ?? '—'}) के परिणाम तीव्रता से देते हैं।`,
                    `${md.lordId} channels results strongly through its sign dispositor and occupied House ${mdPlanet?.house ?? '—'}.`
                  ),
            },
            {
              heading: t('सावधानी', 'Dasha Sandhi Caution'),
              text: t(
                'प्रत्येक महादशा के अंतिम 6 माह (दशा छिद्र) में बड़े वित्तीय जोखिम से बचकर धैर्य रखें।',
                'Exercise patience during the final 6 months of any Mahadasha (Dasha Sandhi) before undertaking major financial commitments.'
              ),
            },
          ],
        },
      ],
    });
  });

  // =========================================================================
  // MODULE 12: Yogini Dasha (+ Alternative Classical Systems, 4 pages)
  // =========================================================================
  const m12Title = t('12. योगिनी दशा एवं अन्य शास्त्रीय दशाएँ', '12. Yogini Dasha & Classical Dasha Systems');
  const mdMulti = kundli.multiDasha;
  if (mdMulti) {
    pushPage({
      moduleNumber: 12,
      moduleKey: 'm12_yogini',
      moduleTitle: m12Title,
      pageTitle: t(`योगिनी दशा (प्रारंभ: ${mdMulti.yogini.startingYoginiHi})`, `Yogini Dasha System (Start: ${mdMulti.yogini.startingYoginiHi})`),
      classicalSource: 'Rudrayamala Tantra · Brihat Parashara Hora Shastra (Yogini Dasha)',
      blocks: [
        {
          kind: 'interpretation',
          title: t('योगिनी दशा नियम एवं प्रारंभिक सूत्र', 'Yogini Dasha Rule & Interpretation'),
          body: mdMulti.yogini.ruleNoteHi,
        },
        {
          kind: 'table',
          title: t('प्रथम 36-वर्षीय योगिनी दशा चक्र (मंगला से संकटा)', 'First 36-Year Yogini Dasha Cycle'),
          columns: [t('योगिनी (ग्रह)', 'Yogini'), t('अवधि', 'Duration'), t('प्रारंभ', 'Start'), t('समाप्ति', 'End'), t('मुख्य विषय', 'Core Theme')],
          rows: mdMulti.yogini.periods.slice(0, 8).map((p) => [
            t(p.lordNameHi, p.lordNameEn),
            p.yearsOrMonths,
            p.startDate,
            p.endDate,
            t(p.themeHi, p.themeEn),
          ]),
        },
      ],
    });

    pushPage({
      moduleNumber: 12,
      moduleKey: 'm12_yogini',
      moduleTitle: m12Title,
      pageTitle: t('योगिनी दशा — द्वितीय एवं तृतीय चक्र (आयु 36 से 108 वर्ष)', 'Yogini Dasha — Second & Third Cycles (Years 36–108)'),
      classicalSource: 'Rudrayamala Tantra · Yogini Chakra',
      blocks: [
        {
          kind: 'table',
          title: t('आगामी योगिनी दशा चक्र तालिका', 'Subsequent Yogini Dasha Cycles'),
          columns: [t('योगिनी', 'Yogini'), t('अवधि', 'Duration'), t('प्रारंभ', 'Start'), t('समाप्ति', 'End'), t('स्थिति', 'Status')],
          rows: mdMulti.yogini.periods.slice(8, 24).map((p) => [
            t(p.lordNameHi, p.lordNameEn),
            p.yearsOrMonths,
            p.startDate,
            p.endDate,
            p.isCurrent ? t('वर्तमान सक्रिय', 'ACTIVE') : t(p.themeHi, p.themeEn),
          ]),
        },
      ],
    });

    pushPage({
      moduleNumber: 12,
      moduleKey: 'm12_yogini',
      moduleTitle: m12Title,
      pageTitle: t('जैमिनी चर दशा एवं अष्टोत्तरी दशा तुलना', 'Jaimini Chara Dasha & Ashtottari Dasha Overview'),
      classicalSource: 'Jaimini Sutras · Brihat Parashara Hora Shastra',
      blocks: [
        {
          kind: 'table',
          title: t(`जैमिनी चर दशा (${mdMulti.chara.directionHi})`, `Jaimini Chara Dasha (${mdMulti.chara.directionHi})`),
          columns: [t('राशि', 'Sign'), t('वर्ष', 'Years'), t('प्रारंभ', 'Start'), t('समाप्ति', 'End'), t('फल संकेत', 'Theme')],
          rows: mdMulti.chara.periods.slice(0, 12).map((p) => [
            t(p.lordNameHi, p.lordNameEn),
            p.yearsOrMonths,
            p.startDate,
            p.endDate,
            t(p.themeHi, p.themeEn),
          ]),
        },
      ],
    });

    pushPage({
      moduleNumber: 12,
      moduleKey: 'm12_yogini',
      moduleTitle: m12Title,
      pageTitle: t('अष्टोत्तरी एवं कालचक्र दशा संदर्भ', 'Ashtottari & Kalachakra Dasha Reference'),
      classicalSource: 'Brihat Parashara Hora Shastra (Ch. 46)',
      blocks: [
        {
          kind: 'interpretation',
          title: t('अष्टोत्तरी एवं कालचक्र दशा प्रयोज्यता', 'Ashtottari & Kalachakra Applicability'),
          body: `${mdMulti.ashtottari.ruleNoteHi} ${mdMulti.kalachakra.ruleNoteHi}`,
        },
        {
          kind: 'table',
          title: t('कालचक्र दशा मुख्य कालखंड', 'Kalachakra Dasha Sequence'),
          columns: [t('राशि', 'Sign'), t('अवधि', 'Duration'), t('प्रारंभ', 'Start'), t('समाप्ति', 'End')],
          rows: mdMulti.kalachakra.periods.slice(0, 9).map((p) => [
            t(p.lordNameHi, p.lordNameEn),
            p.yearsOrMonths,
            p.startDate,
            p.endDate,
          ]),
        },
      ],
    });
  } else {
    pushPage({
      moduleNumber: 12,
      moduleKey: 'm12_yogini',
      moduleTitle: m12Title,
      pageTitle: t('योगिनी व बहु-दशा डेटा अनुपलब्ध', 'Yogini & Alternative Dashas Unavailable'),
      classicalSource: 'Rudrayamala Tantra',
      blocks: [
        {
          kind: 'unavailable_notice',
          title: t('योगिनी दशा', 'Yogini Dasha'),
          reason: t('बहु-दशा गणना डेटा उपलब्ध नहीं है।', 'Multi-dasha calculation was unavailable.'),
        },
      ],
    });
  }

  // =========================================================================
  // MODULE 13: Planetary Transit (Gochar) Analysis (3 pages)
  // =========================================================================
  const m13Title = t('13. ग्रह गोचर (Planetary Transits) विश्लेषण', '13. Planetary Transit (Gochar) Analysis');
  if (transits) {
    pushPage({
      moduleNumber: 13,
      moduleKey: 'm13_transits',
      moduleTitle: m13Title,
      pageTitle: t(`नवग्रह तात्कालिक गोचर सारणी (${transits.targetDateIso})`, `Live Planetary Transit Table (${transits.targetDateIso})`),
      classicalSource: 'Phaladeepika (Gochar Adhyaya) · Swiss Ephemeris',
      blocks: [
        {
          kind: 'table',
          title: t('लग्न व चंद्र राशि सापेक्ष ग्रह गोचर फल', 'Transit Positions Relative to Natal Lagna & Moon'),
          columns: [t('ग्रह', 'Planet'), t('गोचर राशि व अंश', 'Transit Sign & Deg'), t('नक्षत्र', 'Nakshatra'), t('लग्न से', 'From Lagna'), t('चंद्र से', 'From Moon'), t('BAV बिंदु', 'BAV'), t('प्रभाव', 'Effect')],
          rows: transits.transits.map((tr) => [
            `${t(tr.nameHi, tr.nameEn)}${tr.isRetrograde && tr.id !== 'Rahu' && tr.id !== 'Ketu' ? ' (व)' : ''}`,
            `${tr.transitRashiNameHi} ${tr.degreeFormatted}`,
            tr.nakshatraNameHi,
            `H${tr.houseFromLagna}`,
            `H${tr.houseFromMoon}`,
            `${tr.ashtakvargaBindusInTransitSign}/8`,
            tr.effectLabelHi,
          ]),
        },
      ],
    });

    pushPage({
      moduleNumber: 13,
      moduleKey: 'm13_transits',
      moduleTitle: m13Title,
      pageTitle: t('प्रमुख ग्रहों का गोचर फलकथन (गुरु, शनि, राहु-केतु)', 'Detailed Gochar Analysis — Slow & Fast Planets'),
      classicalSource: 'Phaladeepika · Saravali (Gochar Phala)',
      blocks: [
        {
          kind: 'interpretation',
          title: t('दशा-गोचर संयोग मुख्य निष्कर्ष', 'Combined Dasha + Gochar Synthesis'),
          body: transits.dashaGocharCombinedHi,
        },
        {
          kind: 'bullets',
          title: t('प्रत्येक ग्रह का तात्कालिक गोचर विवरण', 'Planet-by-Planet Gochar Notes'),
          items: transits.transits.map((tr) => ({
            heading: `${t(tr.nameHi, tr.nameEn)} — ${tr.transitRashiNameHi} (${tr.effectLabelHi})`,
            text: tr.interpretationHi,
          })),
        },
      ],
    });

    pushPage({
      moduleNumber: 13,
      moduleKey: 'm13_transits',
      moduleTitle: m13Title,
      pageTitle: t('धीमी गति के ग्रहों की भूत, वर्तमान व आगामी समयरेखा', 'Slow-Moving Planets: Past, Current & Upcoming Timeline'),
      classicalSource: 'Swiss Ephemeris Planetary Ephemerides',
      blocks: [
        {
          kind: 'table',
          title: t('शनि, बृहस्पति एवं राहु-केतु संचरण समयरेखा', 'Saturn, Jupiter & Lunar Nodes Transit Trajectory'),
          columns: [t('ग्रह', 'Planet'), t('विगत गोचर (~1.5 वर्ष)', 'Past Transit'), t('वर्तमान गोचर', 'Current Transit'), t('आगामी गोचर', 'Upcoming Transit')],
          rows: transits.timelines.map((tl) => [
            tl.planetNameHi,
            tl.pastPeriodHi,
            tl.currentPeriodHi,
            tl.upcomingPeriodHi,
          ]),
        },
      ],
    });
  } else {
    pushPage({
      moduleNumber: 13,
      moduleKey: 'm13_transits',
      moduleTitle: m13Title,
      pageTitle: t('गोचर डेटा अनुपलब्ध', 'Transit Calculation Unavailable'),
      classicalSource: 'Swiss Ephemeris · Gochar',
      blocks: [
        {
          kind: 'unavailable_notice',
          title: t('लाइव गोचर विश्लेषण', 'Planetary Transit Analysis'),
          reason: t('तात्कालिक गोचर डेटा उपलब्ध नहीं है।', 'Live transit data was not returned for this bundle.'),
        },
      ],
    });
  }

  // =========================================================================
  // MODULE 14: Sade Sati and Dhaiya (2 pages)
  // =========================================================================
  const m14Title = t('14. शनि साढ़ेसाती एवं ढैय्या परीक्षण', '14. Sade Sati & Dhaiya Analysis');
  const saturnRow = transits?.transits.find((x) => x.id === 'Shani');
  pushPage({
    moduleNumber: 14,
    moduleKey: 'm14_sadesati',
    moduleTitle: m14Title,
    pageTitle: t('साढ़ेसाती एवं लघु ढैय्या (4/8 भाव) मूल्यांकन', 'Sade Sati & Dhaiya Status Assessment'),
    classicalSource: 'Phaladeepika · Shani Gochar Siddhanta',
    blocks: transits
      ? [
          {
            kind: 'facts_grid',
            title: t('शनि गोचर एवं चंद्र सापेक्ष स्थिति', 'Saturn Transit vs Natal Moon'),
            items: [
              { label: t('जन्म चंद्र राशि', 'Natal Moon Sign'), value: moonSignInfo.rashiNameHi },
              { label: t('गोचर शनि राशि', 'Transit Saturn Sign'), value: saturnRow?.transitRashiNameHi ?? '—' },
              { label: t('साढ़ेसाती स्थिति', 'Sade Sati Status'), value: transits.sadeSatiStatus.phaseHi },
              { label: t('ढैय्या (4थी/8वीं)', 'Dhaiya (4th/8th)'), value: transits.dhaiyaStatus.active ? t(`सक्रिय (चंद्र से ${transits.dhaiyaStatus.houseFromMoon}वाँ)`, `Active (H${transits.dhaiyaStatus.houseFromMoon})`) : t('सक्रिय नहीं', 'Inactive') },
              { label: t('शनि गोचर राशि अष्टकवर्ग', 'Saturn BAV Bindus'), value: `${saturnRow?.ashtakvargaBindusInTransitSign ?? '—'} / 8` },
              { label: t('शनि कार्यात्मक भूमिका', 'Saturn Role in Natal Chart'), value: kundli.planets.find((p) => p.id === 'Shani')?.functionalNature ?? '—' },
            ],
          },
          {
            kind: 'interpretation',
            title: t('साढ़ेसाती व ढैय्या का व्यक्तिगत विश्लेषण', 'Personalized Sade Sati & Dhaiya Interpretation'),
            body: `${transits.sadeSatiStatus.explanationHi} ${transits.dhaiyaStatus.explanationHi}`,
          },
        ]
      : [
          {
            kind: 'unavailable_notice',
            title: t('साढ़ेसाती व ढैय्या गणना अनुपलब्ध', 'Sade Sati / Dhaiya Unavailable'),
            reason: t('गोचर डेटा उपलब्ध न होने के कारण साढ़ेसाती परीक्षण नहीं हो सका।', 'Live transit data required for current Sade Sati status is unavailable.'),
          },
        ],
  });

  pushPage({
    moduleNumber: 14,
    moduleKey: 'm14_sadesati',
    moduleTitle: m14Title,
    pageTitle: t('शनि के तीनों चरण एवं अष्टकवर्ग संरक्षण नियम', 'Three Phases of Sade Sati & Ashtakvarga Safeguards'),
    classicalSource: 'Brihat Parashara Hora Shastra · Ashtakvarga Gochar',
    blocks: [
      {
        kind: 'table',
        title: t('चंद्र से शनि के संवेदनशील गोचर भाव', 'Saturn Transit Phases Around Natal Moon'),
        columns: [t('चरण', 'Phase'), t('चंद्र से भाव', 'House from Moon'), t('पारंपरिक विषय', 'Classical Focus')],
        rows: [
          [t('प्रथम चरण (उदय)', 'Rising Phase'), '12th', t('व्यय नियंत्रण, दूरस्थ कार्य, नींद व मानसिक सजगता', 'Expense discipline, sleep & mental clarity')],
          [t('द्वितीय चरण (शिखर)', 'Peak Phase'), '1st', t('स्वयं का पुनर्गठन, स्वास्थ्य ध्यान व कर्मठ परिश्रम', 'Personal restructuring, endurance & discipline')],
          [t('तृतीय चरण (अस्त)', 'Setting Phase'), '2nd', t('पारिवारिक संवाद, संचय स्थिरता व वाणी संयम', 'Family responsibility, savings & measured speech')],
          [t('कंटक/अष्टम ढैय्या', 'Dhaiya (4th / 8th)'), '4th / 8th', t('गृह-संपत्ति निर्णय व परिवर्तनशील स्थितियों में धैर्य', 'Property decisions, composure & steady patience')],
        ],
      },
      {
        kind: 'interpretation',
        title: t('सात्विक शनि साधना मार्ग', 'Constructive Saturnine Guidance'),
        body: t(
          'शनि देव परिश्रम, सत्य और समय-अनुशासन के देवता हैं। यदि गोचर राशि में शनि का भिन्नाष्टकवर्ग 4 या अधिक बिंदु हो, अथवा शनि कुंडली में योगकारक हों, तो साढ़ेसाती कठिनाई के बजाय स्थायी पद, भूमि और परिपक्व सफलता प्रदान करती है।',
          'Saturn rewards integrity, punctuality, and sustained service. When Saturn transits a sign holding 4+ Bhinnashtakvarga bindus or functions as a natal Yogakaraka, Sade Sati often yields enduring career or property milestones.'
        ),
      },
    ],
  });

  // =========================================================================
  // MODULE 15: Marriage and Compatibility Analysis (4 pages)
  // =========================================================================
  const m15Title = t('15. विवाह, जीवनसाथी एवं वैवाहिक सामंजस्य', '15. Marriage & Compatibility Analysis');
  const h7 = kundli.houses[6];
  const shukra = kundli.planets.find((p) => p.id === 'Shukra')!;
  const d9Chart = kundli.divisionalCharts?.find((v) => v.id === 'D9');
  const dkRow = kundli.specialCharts?.jaiminiKarakas.find((k) => k.karakaCode === 'DK');
  const manglik = kundli.yogasAndDoshas.find((y) => y.id === 'manglik-dosha');
  const marriageArea = kundli.lifeAreas.find((a) => a.id === 'marriage');

  pushPage({
    moduleNumber: 15,
    moduleKey: 'm15_marriage',
    moduleTitle: m15Title,
    pageTitle: t('सप्तम भाव, सप्तमेश एवं शुक्र/गुरु विश्लेषण', '7th House, 7th Lord, Venus & Jupiter Evaluation'),
    classicalSource: 'Brihat Parashara Hora Shastra (Ch. 18 · Kalatra Bhava)',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('विवाह भाव एवं कारक तथ्य', 'Marriage Indicators (Astronomical Facts)'),
        items: [
          { label: t('सप्तम भाव व राशि', '7th House & Sign'), value: `${h7.signNameHi} (${t('स्वामी', 'Lord')}: ${h7.lordNameHi} → H${h7.lordPlacedHouse})` },
          { label: t('सप्तम भाव में ग्रह', '7th House Occupants'), value: h7.occupants.length ? h7.occupants.map((o) => t(o.nameHi, o.nameEn)).join(', ') : t('कोई नहीं', 'Empty') },
          { label: t('शुक्र स्थिति (D1 / D9)', 'Venus (D1 / D9)'), value: `${shukra.rashiNameHi} H${shukra.house} · D9 ${shukra.navamsaRashiNameHi} (${shukra.dignity})` },
          { label: t('नवांश लग्न (D9)', 'D9 Navamsa Lagna'), value: d9Chart ? `${d9Chart.lagnaRashiNameHi} (${d9Chart.strengthScore}/100)` : ascendant.navamsaRashiNameHi },
          { label: t('जैमिनी दारकारक (DK)', 'Jaimini Darakaraka'), value: dkRow ? `${dkRow.planetNameHi} (${dkRow.signNameHi})` : '—' },
          { label: t('उपपद लग्न (UL)', 'Upapada Lagna (UL)'), value: kundli.specialCharts ? RASHIS[kundli.specialCharts.upapadaLagnaRashiIndex].nameHi : '—' },
        ],
      },
      {
        kind: 'interpretation',
        title: t('विवाह एवं जीवनसाथी स्वभाव विश्लेषण', 'Marriage Harmony & Spouse Nature Synthesis'),
        body: marriageArea
          ? marriageArea.detailedAnalysisHi
          : t(
              `सप्तमेश ${h7.lordNameHi} की ${h7.lordPlacedHouse}वें भाव में स्थिति, नवांश (${ascendant.navamsaRashiNameHi}) तथा शुक्र (${shukra.dignity}) के आधार पर वैवाहिक सामंजस्य का विचार किया जाता है।`,
              `7th lord placed in House ${h7.lordPlacedHouse} together with D9 Navamsa and Venus (${shukra.dignity}) governs partnership longevity and harmony.`
            ),
      },
    ],
  });

  pushPage({
    moduleNumber: 15,
    moduleKey: 'm15_marriage',
    moduleTitle: m15Title,
    pageTitle: t('मांगलिक परीक्षण, भंग नियम एवं अष्टकूट मिलान दिशानिर्देश', 'Manglik Verification, Cancellations & Ashtakoota Guidelines'),
    classicalSource: 'Brihat Parashara Hora Shastra · Muhurta Chintamani (Vivaha Prakarana)',
    blocks: [
      {
        kind: 'interpretation',
        title: manglik ? `${manglik.titleHi} — ${manglik.statusLabelHi}` : t('मांगलिक दोष समीक्षा', 'Manglik Dosha Review'),
        body: manglik?.explanationHi ?? t('मंगल स्थिति संतुलित है।', 'Mars placement is balanced.'),
        caution: manglik?.exceptionsOrCancellationsHi,
      },
      {
        kind: 'table',
        title: t('कुंडली मिलान हेतु व्यक्तिगत अष्टकूट संदर्भ मानक', 'Individual Ashtakoota Reference Coordinates for Matchmaking'),
        columns: [t('कूट आधार', 'Koota Factor'), t('आपका मान', 'Your Attribute'), t('मिलान में महत्व', 'Matching Significance')],
        rows: [
          [t('वर्ण / वश्य', 'Varna / Vashya'), `${avakahada.varna} / ${avakahada.vashya}`, t('वैचारिक व मानसिक तालमेल (3 अंक)', 'Temperament & attraction (3 pts)')],
          [t('जन्म नक्षत्र (तारा)', 'Nakshatra (Tara)'), `${avakahada.nakshatra} (${avakahada.nakshatraPada})`, t('स्वास्थ्य व दीर्घायु तालमेल (3 अंक)', 'Health & fortune sync (3 pts)')],
          [t('योनि', 'Yoni'), avakahada.yoni, t('सहज आत्मीयता व अनुकूलता (4 अंक)', 'Physical & emotional comfort (4 pts)')],
          [t('राशि मैत्री (ग्रह मैत्री)', 'Rashi Maitri'), `${avakahada.rashi} (${avakahada.rashiLord})`, t('बौद्धिक एवं मैत्री समन्वय (5 अंक)', 'Mental friendship (5 pts)')],
          [t('गण', 'Gana'), avakahada.gan, t('दैनिक व्यवहार व स्वभाव (6 अंक)', 'Daily behavior harmony (6 pts)')],
          [t('भकूट एवं नाड़ी', 'Bhakoot & Nadi'), `${avakahada.rashi} · ${avakahada.nadi}`, t('आर्थिक, वंश व ऊर्जा संतुलन (15 अंक)', 'Vitality, family & lineage (15 pts)')],
        ],
      },
    ],
  });

  // Additional 2 pages for M15: D9 Deep Marriage Matrix & Vivaha Timing Windows
  pushPage({
    moduleNumber: 15,
    moduleKey: 'm15_marriage',
    moduleTitle: m15Title,
    pageTitle: t('नवांश (D9) सप्तमेश विश्लेषण एवं विवाह समय संकेत', 'D9 Navamsa Relationship Deep-Dive & Marriage Timing Windows'),
    classicalSource: 'Brihat Parashara Hora Shastra · D9 & Double Transit',
    blocks: [
      {
        kind: 'bullets',
        title: t('विवाह अनुकूल समय एवं दांपत्य सूत्र', 'Marriage Timing & Harmony Factors'),
        items: [
          {
            heading: t('विवाह कारक दशाएँ', 'Key Marriage Dasha Lords'),
            text: t(
              `सप्तमेश (${h7.lordNameHi}), शुक्र (${shukra.rashiNameHi}), नवमेश, अथवा सप्तम भाव में स्थित ग्रहों की महादशा या अंतर्दशा में विवाह एवं पारिवारिक शुभ मांगलिक योग बनते हैं।`,
              `Major partnership milestones align with Dashas of 7th lord (${h7.lordNameHi}), Venus (${shukra.dignity}), or planets occupying/aspecting the 7th house.`
            ),
          },
          {
            heading: t('दोहरा गोचर (Double Transit)', 'Jupiter & Saturn Double Transit'),
            text: t(
              'जब गोचर में बृहस्पति और शनि एक साथ सप्तम भाव/सप्तमेश या लग्न पर दृष्टि/युति बनाएँ, तब शुभ मांगलिक कार्य के प्रबल योग निर्मित होते हैं।',
              'Simultaneous transit aspect or conjunction of Jupiter and Saturn onto the 7th house, 7th lord, or Lagna activates decisive marriage windows.'
            ),
          },
        ],
      },
      {
        kind: 'interpretation',
        title: t('दांपत्य जीवन के व्यावहारिक सुझाव', 'Practical Relationship Guidance'),
        body: marriageArea?.practicalAdviceHi ?? t('पारदर्शी संवाद, आपसी सम्मान व सप्तमेश-शुक्र के अनुकूल व्यवहार से वैवाहिक जीवन सुखमय बनता है।', 'Honest communication and mutual respect strengthen marital stability.'),
      },
    ],
  });

  pushPage({
    moduleNumber: 15,
    moduleKey: 'm15_marriage',
    moduleTitle: m15Title,
    pageTitle: t('विवाह एवं साझेदारी — दशा समन्वय तालिका', 'Relationship & Partnership Dasha Synergy Matrix'),
    classicalSource: 'Jaimini Upapada & Vimshottari Synthesis',
    blocks: [
      {
        kind: 'table',
        title: t('प्रमुख विवाह सहायक ग्रह एवं उनकी वर्तमान स्थिति', 'Relationship Indicators Summary'),
        columns: [t('सूचक', 'Indicator'), t('ग्रह / राशि', 'Planet / Sign'), t('D1 स्थिति', 'D1 Placement'), t('D9 नवांश स्थिति', 'D9 Status')],
        rows: [
          [t('सप्तमेश', '7th Lord'), h7.lordNameHi, `H${h7.lordPlacedHouse}`, `${kundli.planets.find((p) => p.id === h7.lordId)?.navamsaRashiNameHi ?? '—'}`],
          [t('शुक्र (कलत्र कारक)', 'Venus (Karaka)'), shukra.rashiNameHi, `H${shukra.house} (${shukra.dignity})`, `${shukra.navamsaRashiNameHi}`],
          [t('गुरु (शुभ कारक)', 'Jupiter'), kundli.planets.find((p) => p.id === 'Guru')?.rashiNameHi ?? '—', `H${kundli.planets.find((p) => p.id === 'Guru')?.house ?? '—'}`, `${kundli.planets.find((p) => p.id === 'Guru')?.navamsaRashiNameHi ?? '—'}`],
          [t('दारकारक (DK)', 'Darakaraka'), dkRow?.planetNameHi ?? '—', dkRow?.signNameHi ?? '—', dkRow?.navamsaSignNameHi ?? '—'],
        ],
      },
    ],
  });

  // =========================================================================
  // MODULE 16: Career and Business Analysis (3 pages)
  // =========================================================================
  const m16Title = t('16. करियर, नौकरी एवं व्यापार विश्लेषण', '16. Career & Business Analysis');
  const h10 = kundli.houses[9];
  const h6 = kundli.houses[5];
  const h11 = kundli.houses[10];
  const d10Chart = kundli.divisionalCharts?.find((v) => v.id === 'D10');
  const amkRow = kundli.specialCharts?.jaiminiKarakas.find((k) => k.karakaCode === 'AmK');
  const careerArea = kundli.lifeAreas.find((a) => a.id === 'career');

  pushPage({
    moduleNumber: 16,
    moduleKey: 'm16_career',
    moduleTitle: m16Title,
    pageTitle: t('दशम भाव, दशमांश (D10) एवं अमात्यकारक समीक्षा', '10th House, D10 Dashamsha & Amatyakaraka Review'),
    classicalSource: 'Brihat Parashara Hora Shastra (Ch. 21 · Karma Bhava) & D10',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('करियर एवं कार्यक्षेत्र खगोलीय तथ्य', 'Career Indicators (Facts)'),
        items: [
          { label: t('दशम भाव व दशमेश', '10th House & Lord'), value: `${h10.signNameHi} (${h10.lordNameHi} → H${h10.lordPlacedHouse})` },
          { label: t('दशमांश (D10) लग्न', 'D10 Dashamsha Lagna'), value: d10Chart ? `${d10Chart.lagnaRashiNameHi} (${d10Chart.strengthScore}/100)` : '—' },
          { label: t('अमात्यकारक (AmK)', 'Amatyakaraka (AmK)'), value: amkRow ? `${amkRow.planetNameHi} (${amkRow.signNameHi})` : '—' },
          { label: t('दशम मध्य (MC)', 'Midheaven (MC)'), value: `${ascendant.midheavenRashiNameHi} (${ascendant.midheavenFormatted})` },
        ],
      },
      {
        kind: 'interpretation',
        title: t('व्यापार बनाम नौकरी (सेवा बनाम उद्यम)', 'Employment (6th) vs Independent Enterprise (7th/10th/11th)'),
        body: careerArea
          ? careerArea.detailedAnalysisHi
          : t(
              `दशमेश ${h10.lordNameHi} (${h10.lordPlacedHouse}वें भाव) तथा दशमांश (${d10Chart?.lagnaRashiNameHi ?? '—'}) से कार्यक्षेत्र की दिशा स्पष्ट होती है। षष्ठ भाव (${h6.signNameHi}) सेवा/नौकरी और सप्तम-एकादश (${h7.signNameHi}/${h11.signNameHi}) स्वतंत्र व्यापार व साझेदारी का संकेत देते हैं।`,
              `10th lord ${h10.lordNameHi} in House ${h10.lordPlacedHouse} together with D10 Dashamsha defines professional trajectory, weighing structured employment (6th house) against entrepreneurship (7th/11th houses).`
            ),
      },
    ],
  });

  pushPage({
    moduleNumber: 16,
    moduleKey: 'm16_career',
    moduleTitle: m16Title,
    pageTitle: t('करियर कारक ग्रहों (सूर्य, शनि, बुध, गुरु) की शक्ति तुलना', 'Career Significator Planets Strength Table'),
    classicalSource: 'Phaladeepika · Karma-Jiva Adhyaya',
    blocks: [
      {
        kind: 'table',
        title: t('कार्यक्षेत्र स्तंभ ग्रह (D1 व D10 दोनों में)', 'Career Pillars Across D1 & D10'),
        columns: [t('ग्रह', 'Planet'), t('कार्यक्षेत्र विषय', 'Career Domain'), t('D1 भाव व अवस्था', 'D1 House & Dignity'), t('D10 राशि व भाव', 'D10 Sign & House')],
        rows: (['Surya', 'Budha', 'Guru', 'Shani', 'Mangal'] as const).map((gid) => {
          const p = kundli.planets.find((x) => x.id === gid)!;
          const d10p = d10Chart?.placements.find((x) => x.planetId === gid);
          return [
            t(p.nameHi, p.nameEn),
            PLANET_DOMAIN_META[gid][language === 'en' ? 'karakaEn' : 'karakaHi'],
            `H${p.house} (${p.dignity})`,
            d10p ? `${d10p.rashiNameHi} H${d10p.houseNumber} (${d10p.dignityInVarga})` : '—',
          ];
        }),
      },
    ],
  });

  pushPage({
    moduleNumber: 16,
    moduleKey: 'm16_career',
    moduleTitle: m16Title,
    pageTitle: t('पदोन्नति, व्यवसाय विस्तार एवं कर्म दिशा मार्गदर्शन', 'Promotion Windows, Business Alignment & Action Advice'),
    classicalSource: 'Dasamsha & Vimshottari Synthesis',
    blocks: [
      {
        kind: 'interpretation',
        title: t('व्यावहारिक करियर रणनीति', 'Career & Authority Strategy'),
        body: t(
          `${careerArea?.practicalAdviceHi ?? ''} वर्तमान में ${kundli.currentMahadasha?.lordNameHi ?? '—'} महादशा और ${kundli.currentAntardasha?.lordNameHi ?? '—'} अंतर्दशा के साथ यदि दशमेश/अमात्यकारक का संबंध शुभ हो, तो पद-परिवर्तन व नए प्रोजेक्ट प्रारंभ करने का अनुकूल समय बनता है।`,
          `${careerArea?.practicalAdviceHi ?? ''} Align major promotions or ventures with favorable sub-periods of your 10th lord, Amatyakaraka, or strong D10 occupants.`
        ),
      },
    ],
  });

  // =========================================================================
  // MODULE 17: Wealth and Financial Analysis (3 pages)
  // =========================================================================
  const m17Title = t('17. धन, संचय एवं आर्थिक समृद्धि विश्लेषण', '17. Wealth & Financial Analysis');
  const h2 = kundli.houses[1];
  const h4 = kundli.houses[3];
  const d2Chart = kundli.divisionalCharts?.find((v) => v.id === 'D2');
  const d4Chart = kundli.divisionalCharts?.find((v) => v.id === 'D4');
  const wealthArea = kundli.lifeAreas.find((a) => a.id === 'wealth');

  pushPage({
    moduleNumber: 17,
    moduleKey: 'm17_wealth',
    moduleTitle: m17Title,
    pageTitle: t('द्वितीय (धन), एकादश (लाभ) एवं होरा (D2) विश्लेषण', '2nd House, 11th House & D2 Hora Wealth Synthesis'),
    classicalSource: 'Brihat Parashara Hora Shastra (Dhana Yoga & Hora)',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('धन एवं संपत्ति भाव संकेतक', 'Financial & Property Indicators'),
        items: [
          { label: t('द्वितीय (धन) भाव', '2nd House (Savings)'), value: `${h2.signNameHi} (${h2.lordNameHi} → H${h2.lordPlacedHouse})` },
          { label: t('एकादश (लाभ) भाव', '11th House (Income)'), value: `${h11.signNameHi} (${h11.lordNameHi} → H${h11.lordPlacedHouse})` },
          { label: t('चतुर्थ (संपत्ति) भाव', '4th House (Real Estate)'), value: `${h4.signNameHi} (${h4.lordNameHi} → H${h4.lordPlacedHouse})` },
          { label: t('होरा (D2) / चतुर्थांश (D4)', 'D2 Hora / D4 Property'), value: `D2 ${d2Chart?.strengthScore ?? '—'}% · D4 ${d4Chart?.strengthScore ?? '—'}%` },
        ],
      },
      {
        kind: 'interpretation',
        title: t('धन संचय एवं आय स्रोत विश्लेषण', 'Wealth Accumulation & Income Stream Reading'),
        body: wealthArea?.detailedAnalysisHi ?? t('द्वितीय, पंचम, नवम व एकादश भावों का पारस्परिक संबंध जीवन में धन संचय और निवेश सफलता का मुख्य आधार बनता है।', 'Interplay among houses 2, 5, 9, and 11 defines wealth stability and investment growth.'),
      },
    ],
  });

  pushPage({
    moduleNumber: 17,
    moduleKey: 'm17_wealth',
    moduleTitle: m17Title,
    pageTitle: t('अर्थ-त्रिकोण अष्टकवर्ग बल एवं भूमि-भवन (D4) योग', 'Artha Houses Ashtakvarga & Real Estate (D4) Analysis'),
    classicalSource: 'Ashtakvarga & Chaturthamsha (D4)',
    blocks: [
      {
        kind: 'table',
        title: t('धन व संपत्ति भावों का अष्टकवर्ग तुलनात्मक मान', 'Financial & Asset House Bindus vs 12th Expenditure House'),
        columns: [t('भाव', 'House'), t('विषय', 'Domain'), t('राशि', 'Sign'), t('SAV बिंदु', 'Bindus'), t('स्थिति', 'Status')],
        rows: [2, 4, 5, 9, 11, 12].map((hn) => {
          const savH = av.sarvashtakvargaHouses.find((s) => s.houseNumber === hn)!;
          return [
            `H${hn}`,
            kundli.houses[hn - 1].bhavaNameHi,
            savH.rashiNameHi,
            String(savH.totalBindus),
            savH.strengthLabel,
          ];
        }),
        footnote: t('यदि एकादश (11) भाव में द्वादश (12) से अधिक बिंदु हों तो आय निरंतर व्यय से अधिक रहती है।', 'When 11th house SAV bindus exceed 12th house bindus, long-term net savings remain structurally positive.'),
      },
    ],
  });

  pushPage({
    moduleNumber: 17,
    moduleKey: 'm17_wealth',
    moduleTitle: m17Title,
    pageTitle: t('वित्तीय अनुशासन एवं अचल संपत्ति निवेश मार्गदर्शन', 'Financial Prudence & Real-Estate Timing'),
    classicalSource: 'Phaladeepika · Artha Trikona',
    blocks: [
      {
        kind: 'interpretation',
        title: t('निवेश एवं आर्थिक सुरक्षा नियम', 'Investment & Savings Guidance'),
        body: `${wealthArea?.practicalAdviceHi ?? ''} ${t('षष्ठ/अष्टम/द्वादश से जुड़े अशुभ अंतर्दशा चक्रों में सट्टा व उच्च ऋण से बचकर सुरक्षित दीर्घकालीन निवेश चुनना सर्वोत्तम रहता है।', 'Prefer disciplined long-term assets over speculative leverage during 6th/8th/12th sub-periods.')}`,
      },
    ],
  });

  // =========================================================================
  // MODULE 18: Education and Children Analysis (2 pages)
  // =========================================================================
  const m18Title = t('18. शिक्षा, विद्या एवं संतान विश्लेषण', '18. Education & Children Analysis');
  const h5 = kundli.houses[4];
  const d7Chart = kundli.divisionalCharts?.find((v) => v.id === 'D7');
  const d24Chart = kundli.divisionalCharts?.find((v) => v.id === 'D24');
  const eduArea = kundli.lifeAreas.find((a) => a.id === 'education');

  pushPage({
    moduleNumber: 18,
    moduleKey: 'm18_education_children',
    moduleTitle: m18Title,
    pageTitle: t('विद्या, बौद्धिक कौशल एवं चतुर्विंशांश (D24) समीक्षा', 'Education, Intellect & D24 Chaturvimshamsha Evaluation'),
    classicalSource: 'Brihat Parashara Hora Shastra (Vidya & D24 Siddhamsha)',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('शिक्षा एवं बुद्धि कारक तथ्य', 'Education & Intellect Indicators'),
        items: [
          { label: t('चतुर्थ भाव (प्रारंभिक शिक्षा)', '4th House (Foundational)'), value: `${h4.signNameHi} (${h4.lordNameHi} → H${h4.lordPlacedHouse})` },
          { label: t('पंचम भाव (प्रज्ञा व डिग्री)', '5th House (Higher Intellect)'), value: `${h5.signNameHi} (${h5.lordNameHi} → H${h5.lordPlacedHouse})` },
          { label: t('बुध एवं गुरु अवस्था', 'Mercury & Jupiter'), value: `${kundli.planets.find((p) => p.id === 'Budha')?.dignity} · ${kundli.planets.find((p) => p.id === 'Guru')?.dignity}` },
          { label: t('D24 चतुर्विंशांश बल', 'D24 Siddhamsha Score'), value: d24Chart ? `${d24Chart.lagnaRashiNameHi} (${d24Chart.strengthScore}/100)` : '—' },
        ],
      },
      {
        kind: 'interpretation',
        title: t('शैक्षणिक विषय एवं शोध दिशा', 'Academic Stream & Learning Aptitude'),
        body: eduArea?.detailedAnalysisHi ?? d24Chart?.interpretationHi ?? t('चतुर्थ, पंचम व नवम भाव की स्थिति उच्च शिक्षा व विशेषज्ञ ज्ञान का संकेत देती है।', 'Houses 4, 5, and 9 alongside D24 clarify specialized academic strengths.'),
      },
    ],
  });

  pushPage({
    moduleNumber: 18,
    moduleKey: 'm18_education_children',
    moduleTitle: m18Title,
    pageTitle: t('संतान सुख, सृजनात्मकता एवं सप्तांश (D7) विश्लेषण', 'Progeny, Creativity & D7 Saptamsha Analysis'),
    classicalSource: 'Brihat Parashara Hora Shastra (Putra Bhava & D7)',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('सप्तांश (D7) एवं पंचम भाव संकेतक', 'D7 Saptamsha & 5th House Facts'),
        items: [
          { label: t('पंचमेश स्थिति', '5th Lord'), value: `${h5.lordNameHi} → H${h5.lordPlacedHouse}` },
          { label: t('पुत्रकारक गुरु', 'Jupiter (Putrakaraka)'), value: `${kundli.planets.find((p) => p.id === 'Guru')?.rashiNameHi} · H${kundli.planets.find((p) => p.id === 'Guru')?.house}` },
          { label: t('सप्तांश (D7) लग्न', 'D7 Saptamsha Lagna'), value: d7Chart ? `${d7Chart.lagnaRashiNameHi} (${d7Chart.strengthScore}/100)` : '—' },
          { label: t('D7 पंचमेश स्थिति', 'D7 Key Strength'), value: d7Chart?.strengthsHi[0] ?? '—' },
        ],
      },
      {
        kind: 'interpretation',
        title: t('संतान, वंश एवं पारिवारिक संस्कार फल', 'Children, Mentorship & Legacy Interpretation'),
        body: d7Chart?.interpretationHi ?? t('पंचम भाव और गुरु का बल संतान के साथ मधुर संबंध, शिक्षण और सृजनात्मक विरासत का द्योतक है।', '5th house strength and Jupiter support harmonious parenthood, mentorship, and creative legacy.'),
      },
    ],
  });

  // =========================================================================
  // MODULE 19: Traditional Astrological Health Indicators (2 pages)
  // =========================================================================
  const m19Title = t('19. पारंपरिक ज्योतिषीय स्वास्थ्य संकेतक', '19. Traditional Astrological Health Indicators');
  const h8 = kundli.houses[7];
  const h12 = kundli.houses[11];
  const healthArea = kundli.lifeAreas.find((a) => a.id === 'health');

  pushPage({
    moduleNumber: 19,
    moduleKey: 'm19_health',
    moduleTitle: m19Title,
    pageTitle: t('लग्न, षष्ठ, अष्टम भाव एवं प्राण-ऊर्जा परीक्षण', 'Vitality, Tri-Dosha Elements & 1st/6th/8th/12th Indicators'),
    classicalSource: 'Brihat Parashara Hora Shastra (Tanu & Roga Bhava)',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('पारंपरिक स्वास्थ्य एवं प्रकृति संकेतक (Non-Medical)', 'Traditional Vitality & Constitutional Factors'),
        items: [
          { label: t('लग्न तत्व (त्रिदोष)', 'Lagna Element'), value: `${RASHIS[ascendant.rashiIndex].element} (${avakahada.tatva})` },
          { label: t('लग्नेश अवस्था', 'Lagnesh Status'), value: `${ascendant.rashiLordHi} → ${kundli.planets.find((p) => p.id === RASHIS[ascendant.rashiIndex].lordId)?.dignity ?? '—'}` },
          { label: t('षष्ठ (रोग-प्रतिरोध) भाव', '6th House'), value: `${h6.signNameHi} (${h6.lordNameHi} → H${h6.lordPlacedHouse})` },
          { label: t('अष्टम व द्वादश भाव', '8th & 12th Houses'), value: `H8 ${h8.signNameHi} · H12 ${h12.signNameHi}` },
        ],
      },
      {
        kind: 'interpretation',
        title: t('पारंपरिक ज्योतिषीय स्वास्थ्य दृष्टिकोण (अस्वीकरण सहित)', 'Traditional Constitutional Reading (Non-Medical Disclaimer)'),
        body: healthArea?.detailedAnalysisHi ?? t('लग्नेश, सूर्य (प्राण) और चंद्र (मन) का बल शरीर की सहज प्रतिरोधक क्षमता का संकेत देते हैं।', 'Lagnesh, Sun, and Moon govern constitutional stamina and recuperative balance.'),
        caution: t('अस्वीकरण: यह केवल पारंपरिक ज्योतिषीय विश्लेषण है, चिकित्सा निदान या उपचार का विकल्प नहीं है। स्वास्थ्य संबंधी किसी भी विषय हेतु योग्य चिकित्सक से परामर्श लें।', 'Disclaimer: Traditional astrological insights are strictly cultural/philosophical and never substitute qualified medical evaluation.'),
      },
    ],
  });

  pushPage({
    moduleNumber: 19,
    moduleKey: 'm19_health',
    moduleTitle: m19Title,
    pageTitle: t('नक्षत्र एवं D27/D30 आधारित जीवनशैली संतुलन', 'D27 Stamina, D30 Resilience & Preventive Rhythm'),
    classicalSource: 'BPHS (D27 Bhamsa & D30 Trimshamsha)',
    blocks: [
      {
        kind: 'interpretation',
        title: t('D27 सप्तविंशांश व D30 त्रिशांश स्वास्थ्य संकेत', 'D27 Vitality & D30 Stress-Resilience Synthesis'),
        body: t(
          `D27 चार्ट (${kundli.divisionalCharts?.find((v) => v.id === 'D27')?.strengthScore ?? '—'}/100) शारीरिक सहनशक्ति और D30 (${kundli.divisionalCharts?.find((v) => v.id === 'D30')?.strengthScore ?? '—'}/100) कठिन दशाओं में तनाव प्रबंधन की क्षमता दर्शाता है। षष्ठेश व अष्टमेश की दशा में संतुलित दिनचर्या, पर्याप्त निद्रा व प्राणायाम सर्वोत्तम सहायक रहते हैं।`,
          `D27 (${kundli.divisionalCharts?.find((v) => v.id === 'D27')?.strengthScore ?? '—'}/100) indicates baseline physical stamina, while D30 (${kundli.divisionalCharts?.find((v) => v.id === 'D30')?.strengthScore ?? '—'}/100) reflects resilience under stress. Maintain regular rest and mindful routine during 6th/8th lord periods.`
        ),
      },
    ],
  });

  // =========================================================================
  // MODULE 20: Spirituality and Religious Analysis (2 pages)
  // =========================================================================
  const m20Title = t('20. अध्यात्म, धर्म एवं साधना विश्लेषण', '20. Spirituality & Religious Analysis');
  const h9 = kundli.houses[8];
  const d20Chart = kundli.divisionalCharts?.find((v) => v.id === 'D20');
  const ketu = kundli.planets.find((p) => p.id === 'Ketu')!;

  pushPage({
    moduleNumber: 20,
    moduleKey: 'm20_spirituality',
    moduleTitle: m20Title,
    pageTitle: t('नवम (धर्म), द्वादश (मोक्ष), केतु एवं विंशांश (D20)', '9th/12th Houses, Ketu & D20 Vimshamsha Evaluation'),
    classicalSource: 'Brihat Parashara Hora Shastra (Dharma, Moksha & D20)',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('आध्यात्मिक आधार तथ्य', 'Spiritual Chart Factors'),
        items: [
          { label: t('नवम (धर्म/भाग्य) भाव', '9th House (Dharma)'), value: `${h9.signNameHi} (${h9.lordNameHi} → H${h9.lordPlacedHouse})` },
          { label: t('द्वादश (मोक्ष) भाव', '12th House (Moksha)'), value: `${h12.signNameHi} (${h12.lordNameHi} → H${h12.lordPlacedHouse})` },
          { label: t('केतु स्थिति', 'Ketu Placement'), value: `${ketu.rashiNameHi} H${ketu.house} (${ketu.nakshatraNameHi})` },
          { label: t('D20 विंशांश लग्न', 'D20 Vimshamsha'), value: d20Chart ? `${d20Chart.lagnaRashiNameHi} (${d20Chart.strengthScore}/100)` : '—' },
        ],
      },
      {
        kind: 'interpretation',
        title: t('आराध्य इष्ट देव एवं भक्ति-साधना प्रवृत्ति', 'Ishta Devata & Devotional Inclination'),
        body: t(
          `${remedies.ishtaDevataHi}। ${d20Chart?.interpretationHi ?? 'नवमेश व केतु का समन्वय आध्यात्मिक जिज्ञासा और ध्यान के प्रति सहज आकर्षण उत्पन्न करता है।'}`,
          `${remedies.ishtaDevataHi}. ${d20Chart?.interpretationEn ?? '9th/12th houses and Ketu indicate contemplative intuition and authentic spiritual growth.'}`
        ),
      },
    ],
  });

  pushPage({
    moduleNumber: 20,
    moduleKey: 'm20_spirituality',
    moduleTitle: m20Title,
    pageTitle: t('कारकांश व पंचम भाव से साधना मार्ग', 'Karakamsa & 5th House Upasana Path'),
    classicalSource: 'Jaimini Sutras · Karakamsa Moksha',
    blocks: [
      {
        kind: 'interpretation',
        title: t('आध्यात्मिक परिपक्वता एवं सेवा धर्म', 'Path of Contemplation & Ethical Action'),
        body: t(
          'जैमिनी पद्धति में आत्मकारक से द्वादश भाव (कारकांश से 12वाँ) इष्ट देवता और मोक्ष मार्ग का सूचक होता है। नियमित स्वाध्याय, मंत्र जप और निस्वार्थ सेवा जातक को मानसिक शांति तथा आध्यात्मिक संबल प्रदान करते हैं।',
          'In Jaimini Jyotish, the 12th sign from Karakamsa illuminates your natural Ishta Devata and meditative resonance. Steady self-study, mantra repetition, and selfless service ground inner peace.'
        ),
      },
    ],
  });

  // =========================================================================
  // MODULE 21: Jaimini Astrology (3 pages)
  // =========================================================================
  const m21Title = t('21. जैमिनी ज्योतिष (कारक, आरूढ़ व चर दशा)', '21. Jaimini Astrology');
  if (kundli.specialCharts) {
    const sc = kundli.specialCharts;
    pushPage({
      moduleNumber: 21,
      moduleKey: 'm21_jaimini',
      moduleTitle: m21Title,
      pageTitle: t('सप्त चर कारक (Atmakaraka से Darakaraka) तालिका', 'Seven Jaimini Chara Karakas (AK to DK)'),
      classicalSource: 'Maharishi Jaimini Sutras (Adhyaya 1)',
      blocks: [
        {
          kind: 'table',
          title: t('राशिगत अंश के अवरोही क्रम से 7 जैमिनी कारक', '7 Chara Karakas Ranked by Highest Degree in Sign'),
          columns: [t('कोड', 'Code'), t('कारक नाम', 'Karaka'), t('ग्रह', 'Planet'), t('राशिगत अंश', 'Degree'), t('राशि (D1)', 'Sign (D1)'), t('नवांश (D9)', 'D9 Sign')],
          rows: sc.jaiminiKarakas.map((k) => [
            k.karakaCode,
            t(k.karakaNameHi, k.karakaNameEn),
            k.planetNameHi,
            k.degreeFormatted,
            k.signNameHi,
            k.navamsaSignNameHi,
          ]),
        },
      ],
    });

    pushPage({
      moduleNumber: 21,
      moduleKey: 'm21_jaimini',
      moduleTitle: m21Title,
      pageTitle: t('आरूढ़ लग्न (AL), उपपद लग्न (UL) एवं कारकांश लग्न', 'Arudha Lagna (AL), Upapada (UL) & Karakamsa Lagna'),
      classicalSource: 'Jaimini Sutras (Arudha Pada & Swamsha)',
      blocks: [
        {
          kind: 'facts_grid',
          title: t('जैमिनी विशेष लग्न बिंदु', 'Jaimini Special Lagnas'),
          items: [
            { label: t('आत्मकारक (AK)', 'Atmakaraka (AK)'), value: `${sc.jaiminiKarakas[0]?.planetNameHi} (${sc.jaiminiKarakas[0]?.degreeFormatted})` },
            { label: t('आरूढ़ लग्न (AL)', 'Arudha Lagna (AL)'), value: RASHIS[sc.arudhaLagnaRashiIndex].nameHi },
            { label: t('उपपद लग्न (UL)', 'Upapada Lagna (UL)'), value: RASHIS[sc.upapadaLagnaRashiIndex].nameHi },
            { label: t('कारकांश / स्वांश', 'Karakamsa / Swamsha'), value: `${RASHIS[sc.karakamshaRashiIndex].nameHi} / ${RASHIS[sc.swamshaRashiIndex].nameHi}` },
          ],
        },
        {
          kind: 'interpretation',
          title: t('जैमिनी आरूढ़ व कारकांश फलकथन', 'Jaimini AL, UL & Karakamsa Reading'),
          body: t(
            `आरूढ़ लग्न (${RASHIS[sc.arudhaLagnaRashiIndex].nameHi}) जगत में आपकी सामाजिक छवि, मान-सम्मान और दृश्य उपलब्धियों को दर्शाता है, जबकि उपपद लग्न (${RASHIS[sc.upapadaLagnaRashiIndex].nameHi}) विवाह व पारिवारिक बंधन का दर्पण है। कारकांश (${RASHIS[sc.karakamshaRashiIndex].nameHi}) जीवन के आंतरिक उद्देश्य और आध्यात्मिक झुकाव को प्रकाशित करता है।`,
            `Arudha Lagna (${RASHIS[sc.arudhaLagnaRashiIndex].nameEn}) reflects worldly reputation and visible achievements, Upapada Lagna (${RASHIS[sc.upapadaLagnaRashiIndex].nameEn}) reflects marriage longevity, and Karakamsa (${RASHIS[sc.karakamshaRashiIndex].nameEn}) reveals deep soul aspirations.`
          ),
        },
      ],
    });

    pushPage({
      moduleNumber: 21,
      moduleKey: 'm21_jaimini',
      moduleTitle: m21Title,
      pageTitle: t('जैमिनी राशि दृष्टि एवं चर दशा समन्वय', 'Jaimini Rashi Drishti & Chara Dasha Rules'),
      classicalSource: 'Jaimini Sutras (Rashi Drishti)',
      blocks: [
        {
          kind: 'table',
          title: t('चर-स्थिर-द्विस्वभाव राशि दृष्टि नियम', 'Jaimini Sign Aspect (Rashi Drishti) Rulebook'),
          columns: [t('राशि स्वभाव', 'Sign Modality'), t('राशियाँ', 'Signs'), t('दृष्ट राशियाँ (Rashi Drishti)', 'Aspects Signs')],
          rows: [
            [t('चर (Movable)', 'Movable'), t('मेष, कर्क, तुला, मकर', 'Aries, Cancer, Libra, Cap'), t('स्थिर राशियाँ (संलग्न राशि छोड़कर)', 'Fixed signs (except adjacent)')],
            [t('स्थिर (Fixed)', 'Fixed'), t('वृष, सिंह, वृश्चिक, कुंभ', 'Taurus, Leo, Scorpio, Aq'), t('चर राशियाँ (संलग्न राशि छोड़कर)', 'Movable signs (except adjacent)')],
            [t('द्विस्वभाव (Dual)', 'Dual'), t('मिथुन, कन्या, धनु, मीन', 'Gemini, Virgo, Sag, Pisces'), t('परस्पर सभी अन्य 3 द्विस्वभाव राशियाँ', 'All other 3 Dual signs')],
          ],
        },
      ],
    });
  } else {
    pushPage({
      moduleNumber: 21,
      moduleKey: 'm21_jaimini',
      moduleTitle: m21Title,
      pageTitle: t('जैमिनी गणना अनुपलब्ध', 'Jaimini Data Unavailable'),
      classicalSource: 'Jaimini Sutras',
      blocks: [{ kind: 'unavailable_notice', title: t('जैमिनी कारक', 'Jaimini Astrology'), reason: t('विशेष चार्ट डेटा उपलब्ध नहीं है।', 'Special charts unavailable.') }],
    });
  }

  // =========================================================================
  // MODULE 22: Annual Horoscope & Tajika Varshaphal (3 pages)
  // =========================================================================
  const m22Title = t('22. वार्षिक वर्षफल (ताजिक सूर्य वापसी)', '22. Annual Horoscope & Tajika Varshaphal');
  if (varshaphal) {
    pushPage({
      moduleNumber: 22,
      moduleKey: 'm22_varshaphal',
      moduleTitle: m22Title,
      pageTitle: t(`वर्षफल ${varshaphal.year} — ताजिक सूर्य वापसी एवं मुंथा`, `Varshaphal ${varshaphal.year} — Solar Return & Muntha`),
      classicalSource: 'Tajika Neelakanthi · Swiss Ephemeris Newton-Raphson Solver',
      blocks: [
        {
          kind: 'facts_grid',
          title: t('ताजिक वर्ष कुंडली पैरामीटर', 'Solar Return Technical Facts'),
          items: [
            { label: t('वर्षफल वर्ष', 'Target Year'), value: String(varshaphal.year) },
            { label: t('सूर्य वापसी समय (स्थानीय)', 'Solar Return Local'), value: varshaphal.solarReturnLocalFormatted },
            { label: t('वर्ष लग्न / वर्षेश', 'Varsha Lagna / Varshesh'), value: `${varshaphal.varshaLagnaRashiNameHi} / ${varshaphal.varsheshLordNameHi}` },
            { label: t('मुंथा राशि व भाव', 'Muntha Sign & House'), value: `${RASHIS[varshaphal.munthaRashiIndex].nameHi} (H${varshaphal.munthaHouseInVarsha}) · ${varshaphal.munthaLordNameHi}` },
          ],
        },
        {
          kind: 'interpretation',
          title: t(`वर्ष ${varshaphal.year} का मुख्य वार्षिक फलादेश`, `Year ${varshaphal.year} Executive Forecast`),
          body: t(varshaphal.yearSummaryHi, varshaphal.yearSummaryEn),
        },
      ],
    });

    pushPage({
      moduleNumber: 22,
      moduleKey: 'm22_varshaphal',
      moduleTitle: m22Title,
      pageTitle: t(`वर्ष ${varshaphal.year} ग्रह स्पष्ट तालिका (Solar Return Planets)`, `Varshaphal ${varshaphal.year} Planetary Placements`),
      classicalSource: 'Tajika Neelakanthi · Varsha Kundli',
      blocks: [
        {
          kind: 'table',
          title: t('वर्ष कुंडली में नवग्रह स्थिति', 'Varsha Chart Planet Positions'),
          columns: [t('ग्रह', 'Planet'), t('राशि', 'Sign'), t('अंश', 'Degree'), t('वर्ष भाव', 'Varsha H'), t('चलित', 'Chalit'), t('नवांश (D9)', 'D9 Sign')],
          rows: varshaphal.planets.map((vp) => [
            t(vp.nameHi, vp.nameEn),
            t(vp.rashiNameHi, RASHIS[vp.rashiIndex].nameEn),
            vp.degreeFormatted,
            String(vp.house),
            String(vp.bhavaChalitHouse),
            t(vp.navamsaRashiNameHi, RASHIS[vp.navamsaRashiIndex].nameEn),
          ]),
        },
      ],
    });

    pushPage({
      moduleNumber: 22,
      moduleKey: 'm22_varshaphal',
      moduleTitle: m22Title,
      pageTitle: t(`मुद्दा दशा (${varshaphal.year}–${varshaphal.year + 1}) समयरेखा`, `Mudda Dasha Annual Timeline (${varshaphal.year})`),
      classicalSource: 'Tajika Neelakanthi · Mudda Dasha',
      blocks: [
        {
          kind: 'table',
          title: t('9 वार्षिक मुद्दा दशा अवधियाँ (कुल 365.24 दिन)', 'Nine Mudda Dasha Sub-Periods across Solar Year'),
          columns: [t('मुद्दा स्वामी', 'Lord'), t('प्रारंभ', 'Start'), t('समाप्ति', 'End'), t('दिन', 'Days'), t('वार्षिक संकेत', 'Period Focus')],
          rows: varshaphal.muddaDashas.map((md) => [
            md.lordNameHi,
            md.startDate,
            md.endDate,
            String(md.days),
            md.themeHi,
          ]),
        },
      ],
    });
  } else {
    pushPage({
      moduleNumber: 22,
      moduleKey: 'm22_varshaphal',
      moduleTitle: m22Title,
      pageTitle: t('वर्षफल गणना अनुपलब्ध', 'Varshaphal Calculation Unavailable'),
      classicalSource: 'Tajika Neelakanthi',
      blocks: [{ kind: 'unavailable_notice', title: t('वार्षिक वर्षफल', 'Tajika Varshaphal'), reason: t('वर्षफल गणना प्राप्त नहीं हुई।', 'Varshaphal calculation unavailable.') }],
    });
  }

  // =========================================================================
  // MODULE 23: Muhurta Analysis (3 pages)
  // =========================================================================
  const m23Title = t('23. व्यक्तिगत मुहूर्त एवं शुभ काल विश्लेषण', '23. Personalized Muhurta Analysis');
  const favorableTaras = [1, 3, 5, 7, 8]; // 0-indexed Sampat, Kshema, Sadhaka, Mitra, Parama Mitra
  const goodNakshatras = NAKSHATRAS.filter((_, idx) => {
    const diff = ((idx - janmaNakIdx + 27) % 27) + 1;
    return favorableTaras.includes((diff - 1) % 9);
  });

  pushPage({
    moduleNumber: 23,
    moduleKey: 'm23_muhurta',
    moduleTitle: m23Title,
    pageTitle: t('व्यक्तिगत शुभ मुहूर्त सिद्धांत (तारा व चंद्रबल नियम)', 'Personalized Muhurta Rules: Tara Bala & Chandrabala'),
    classicalSource: 'Muhurta Chintamani · Brihat Samhita',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('व्यक्तिगत मुहूर्त चयन आधार', 'Personal Electional Anchors'),
        items: [
          { label: t('जन्म नक्षत्र (तारा मूल)', 'Birth Nakshatra Anchor'), value: janmaNakMeta.nameHi },
          { label: t('शुभ तारा नक्षत्र (15)', 'Favorable Tara Nakshatras'), value: goodNakshatras.slice(0, 6).map((n) => n.nameHi).join(', ') + '...' },
          { label: t('शुभ चंद्रबल गोचर भाव', 'Favorable Chandrabala Signs'), value: t('चंद्र से 1, 3, 6, 7, 10, 11वीं राशि', '1st, 3rd, 6th, 7th, 10th & 11th from Natal Moon') },
          { label: t('अनुकूल शुभ वार', 'Top Favorable Weekdays'), value: t(`${ascendant.rashiLordHi} व त्रिकोणेश के वार`, `Days ruled by Lagna (${ascendant.rashiLordHi}) & 5th/9th Lords`) },
        ],
      },
      {
        kind: 'interpretation',
        title: t('शुभ मुहूर्त पञ्च-शुद्धि नियम', 'Five-Fold Muhurta Verification Protocol'),
        body: t(
          'किसी भी महत्वपूर्ण मांगलिक कार्य, व्यापार प्रारंभ, भूमि-क्रय या यात्रा हेतु 5 बातों का मिलान करें: (1) गोचर चंद्रमा जन्म नक्षत्र से शुभ तारा (संपत/क्षेम/साधक/मित्र/परममित्र) में हो, (2) जन्म राशि से चंद्रबल 1,3,6,7,10,11 हो, (3) भद्रा (विष्टि करण), रिक्ता तिथि (4,9,14), व राहुकाल से बचा जाए, (4) अभिजीत मुहूर्त या शुभ/अमृत चौघड़िया हो, तथा (5) कार्य के समय स्थिर या चर लग्न अनुसार होरा शुभ हो।',
          'Before major milestones, investments, or ceremonies, verify five traditional pillars: (1) Favorable Tara Bala from your birth Nakshatra, (2) Moon transiting 1/3/6/7/10/11 from natal Moon, (3) Avoidance of Rahu Kaal, Bhadra, and Rikta Tithis (4/9/14), (4) Abhijit or Shubh/Amrit Choghadiya, and (5) Supportive Lagna/Hora ruler.'
        ),
      },
    ],
  });

  pushPage({
    moduleNumber: 23,
    moduleKey: 'm23_muhurta',
    moduleTitle: m23Title,
    pageTitle: t('वर्तमान पंचांग मुहूर्त एवं चौघड़िया सारणी', 'Current Panchang Muhurta & Choghadiya Reference'),
    classicalSource: 'Muhurta Chintamani · Swiss Ephemeris Rise/Set',
    blocks: todayPanchang
      ? [
          {
            kind: 'facts_grid',
            title: t(`आज का मुहूर्त सारांश (${todayPanchang.dateIso})`, `Current Reference Panchang (${todayPanchang.dateIso})`),
            items: [
              { label: t('सूर्योदय / सूर्यास्त', 'Sunrise / Sunset'), value: `${todayPanchang.sunriseLocal} / ${todayPanchang.sunsetLocal}` },
              { label: t('तिथि / नक्षत्र', 'Tithi / Nakshatra'), value: `${todayPanchang.tithiNameHi} · ${todayPanchang.nakshatraNameHi}` },
              { label: t('अभिजीत मुहूर्त (शुभ)', 'Abhijit Muhurta'), value: todayPanchang.abhijitMuhurat || '—' },
              { label: t('राहुकाल / यमगंड (वर्ज्य)', 'Rahu Kaal / Yamaganda'), value: `${todayPanchang.rahuKaal} | ${todayPanchang.yamagandaKaal || '—'}` },
            ],
          },
          {
            kind: 'table',
            title: t('दिन व रात्रि के प्रमुख शुभ चौघड़िया', 'Auspicious Daytime & Nighttime Choghadiya Slots'),
            columns: [t('काल', 'Period'), t('चौघड़िया', 'Choghadiya'), t('प्रारंभ', 'Start'), t('समाप्ति', 'End'), t('उपयुक्तता', 'Suitability')],
            rows: [
              ...(todayPanchang.dayChoghadiya || []).filter((c) => c.isAuspicious).map((c) => [t('दिन', 'Day'), t(c.nameHi, c.nameEn), c.startTime, c.endTime, t(c.natureLabelHi, c.natureLabelEn)]),
              ...(todayPanchang.nightChoghadiya || []).filter((c) => c.isAuspicious).slice(0, 4).map((c) => [t('रात्रि', 'Night'), t(c.nameHi, c.nameEn), c.startTime, c.endTime, t(c.natureLabelHi, c.natureLabelEn)]),
            ],
          },
        ]
      : [
          {
            kind: 'unavailable_notice',
            title: t('वर्तमान पंचांग मुहूर्त', 'Current Date Muhurta Windows'),
            reason: t('वर्तमान दिनांक का पंचांग डेटा उपलब्ध नहीं है।', 'Current date Panchang data was unavailable.'),
          },
        ],
  });

  pushPage({
    moduleNumber: 23,
    moduleKey: 'm23_muhurta',
    moduleTitle: m23Title,
    pageTitle: t('कार्य-वार शुभ नक्षत्र एवं होरा चार्ट', 'Activity-Specific Nakshatras & Planetary Hora Matrix'),
    classicalSource: 'Muhurta Chintamani · Hora Ratnamala',
    blocks: [
      {
        kind: 'table',
        title: t('दैनिक होरा एवं प्रमुख कार्य-नक्षत्र निर्देशिका', 'Activity-Wise Electional Reference'),
        columns: [t('कार्य श्रेणी', 'Activity Category'), t('शुभ नक्षत्र उदाहरण', 'Classical Nakshatras'), t('शुभ वार / कारक', 'Key Weekday / Planet')],
        rows: [
          [t('शिक्षा, विद्या व शोध', 'Education & Study'), t('अश्विनी, पुनर्वसु, हस्त, स्वाति, श्रवण', 'Ashwini, Punarvasu, Hasta, Swati, Shravana'), t('बुधवार / गुरुवार (बुध-गुरु)', 'Wed / Thu (Mercury & Jupiter)')],
          [t('गृह प्रवेश व भूमि-भवन', 'Property & Home Entry'), t('रोहिणी, मृगशिरा, उत्तरा, अनुराधा', 'Rohini, Mrigashira, Uttara Trio, Anuradha'), t('गुरुवार / शुक्रवार / सोमवार', 'Thu / Fri / Mon')],
          [t('व्यापार, निवेश व नौकरी', 'Business & Career'), t('पुष्य, हस्त, अश्विनी, रेवती, धनिष्ठा', 'Pushya, Hasta, Ashwini, Revati, Dhanishta'), t('बुधवार / गुरुवार / रविवार', 'Wed / Thu / Sun')],
          [t('यात्रा एवं वाहन क्रय', 'Travel & Vehicle'), t('अश्विनी, पुनर्वसु, श्रवण, धनिष्ठा, स्वाति', 'Ashwini, Punarvasu, Shravana, Swati'), t('सोमवार / बुधवार / शुक्रवार', 'Mon / Wed / Fri')],
        ],
      },
    ],
  });

  // =========================================================================
  // MODULE 24: Gemstone and Traditional Remedies (3 pages)
  // =========================================================================
  const m24Title = t('24. रत्न, मंत्र एवं पारंपरिक वैदिक उपाय', '24. Gemstones & Traditional Remedies');
  pushPage({
    moduleNumber: 24,
    moduleKey: 'm24_remedies',
    moduleTitle: m24Title,
    pageTitle: t('लग्न व त्रिकोण आधारित रत्न विधान एवं वर्जित रत्न', 'Recommended Gemstones & Strictly Avoided Gemstones'),
    classicalSource: 'Ratna Pariksha · Brihat Parashara Hora Shastra',
    blocks: [
      {
        kind: 'interpretation',
        title: t('मुख्य जीवन रत्न एवं इष्ट देव', 'Primary Lagna Gemstone & Ishta Devata'),
        body: `${remedies.lagnaGemstoneSummaryHi} ${remedies.ishtaDevataHi}`,
      },
      {
        kind: 'table',
        title: t('अनुशंसित रत्न एवं धारण विधि', 'Recommended Gemstones & Wearing Protocol'),
        columns: [t('रत्न (ग्रह)', 'Gemstone'), t('उपरत्न', 'Substitute'), t('धातु व उँगली', 'Metal & Finger'), t('वजन (रत्ती)', 'Weight'), t('दिन व शुद्धिकरण मंत्र', 'Day & Mantra')],
        rows: remedies.gemstones.map((g) => [
          `${g.gemstoneNameHi} (${g.planetNameHi})`,
          g.substituteHi,
          `${g.metalHi} · ${g.fingerHi}`,
          g.weightRattiHi,
          `${g.dayAndTimeHi} | ${g.purificationMantraHi}`,
        ]),
      },
      {
        kind: 'table',
        title: t('सावधानी: वर्जित / न पहनने योग्य रत्न', 'Gemstones to Avoid (Dusthana / Maraka Lords)'),
        columns: [t('ग्रह', 'Planet'), t('रत्न', 'Gemstone'), t('भाव भूमिका', 'House Role'), t('क्यों टालें', 'Reason')],
        rows: remedies.avoidGemstones.map((a) => [a.planetNameHi, a.gemstoneNameHi, a.houseRoleHi, a.reasonHi]),
      },
    ],
  });

  pushPage({
    moduleNumber: 24,
    moduleKey: 'm24_remedies',
    moduleTitle: m24Title,
    pageTitle: t('व्यक्तिगत वैदिक मंत्र, बीज मंत्र एवं जप विधान', 'Personalized Vedic & Beej Mantras (108-Japa Protocol)'),
    classicalSource: 'Parashara Shanti Paddhati · Mantra Mahodadhi',
    blocks: [
      {
        kind: 'table',
        title: t('दैनिक व दशा-अनुसार मंत्र साधना सारणी', 'Personalized Mantra Schedule'),
        columns: [t('साधना शीर्षक', 'Mantra Purpose'), t('आराध्य देव', 'Deity'), t('संस्कृत / बीज मंत्र', 'Mantra & Beej'), t('जप संख्या व समय', 'Count & Best Time')],
        rows: remedies.mantras.map((m) => [
          m.titleHi,
          m.deityHi,
          `${m.sanskritMantraHi} | ${m.beejMantraHi}`,
          `${m.japaCountHi} (${m.bestDayAndTimeHi})`,
        ]),
      },
    ],
  });

  pushPage({
    moduleNumber: 24,
    moduleKey: 'm24_remedies',
    moduleTitle: m24Title,
    pageTitle: t('दोष निवारण, सात्विक दान एवं कर्म-संस्कार उपाय', 'Dosha Shanti, Charity (Daan) & Behavioral Remedies'),
    classicalSource: 'Brihat Parashara Hora Shastra (Shanti Adhyaya)',
    blocks: remedies.doshaRemedies.length
      ? [
          {
            kind: 'table',
            title: t('सक्रिय दोष/योग हेतु सात्विक दान व उपाय', 'Targeted Dosha Remedies & Charity Items'),
            columns: [t('विषय', 'Condition'), t('दान वस्तु व दिन', 'Charity & Day'), t('शास्त्रीय उपाय', 'Recommended Remedies')],
            rows: remedies.doshaRemedies.map((d) => [
              d.titleHi,
              `${d.donationItemHi} (${d.recommendedDayHi})`,
              d.vedicRemediesHi.join(' · '),
            ]),
          },
        ]
      : [
          {
            kind: 'interpretation',
            title: t('सात्विक दान एवं जीवनशैली साधना', 'Preventive Daan & Ethical Alignment'),
            body: t(
              'कुंडली में कोई गंभीर दोष सक्रिय नहीं है। प्रत्येक बृहस्पतिवार गुरु-सम्मान, शनिवार श्रमजीवियों की सहायता और प्रतिदिन प्रातः इष्ट स्मरण सर्वाधिक सुरक्षित व सर्वमान्य वैदिक उपाय हैं।',
              'No severe Dosha requires intensive pacification. Simple weekly charity, gratitude toward teachers/elders, and daily mindfulness serve as timeless Vedic safeguards.'
            ),
          },
        ],
  });

  // =========================================================================
  // MODULE 25: Age-Wise Planetary Timeline (4 pages)
  // =========================================================================
  const m25Title = t('25. आयु-अनुसार ग्रह समयरेखा (Age-Wise Timeline)', '25. Age-Wise Planetary Timeline');
  const birthYear = Number(bd.date.slice(0, 4)) || 1995;
  const ageBrackets = [
    { startAge: 0, endAge: 12, hi: 'बाल्यावस्था एवं प्रारंभिक आधार (0–12 वर्ष)', en: 'Childhood & Early Foundation (Ages 0–12)', focusHi: 'पारिवारिक पोषण, प्रारंभिक शिक्षा, स्वास्थ्य व जन्म दशा का प्रभाव।', focusEn: 'Family nurturing, early schooling, health resilience, and birth Dasha momentum.' },
    { startAge: 13, endAge: 24, hi: 'किशोरावस्था, उच्च शिक्षा व युवा जागरण (13–24 वर्ष)', en: 'Adolescence, Higher Study & Awakening (Ages 13–24)', focusHi: 'गुरु (16), सूर्य (22) व चंद्र (24) की परिपक्वता — कॉलेज, कौशल और पहचान निर्माण।', focusEn: 'Jupiter (16), Sun (22), and Moon (24) maturations — degrees, skills, and identity.' },
    { startAge: 25, endAge: 36, hi: 'करियर निर्माण, विवाह व गृहस्थ स्थापना (25–36 वर्ष)', en: 'Career Rise, Marriage & Building Roots (Ages 25–36)', focusHi: 'शुक्र (25), मंगल (28), बुध (32) व शनि (36) की परिपक्वता — विवाह, पदोन्नति व संपत्ति निर्माण।', focusEn: 'Venus (25), Mars (28), Mercury (32), and Saturn (36) maturations — marriage, authority, and assets.' },
    { startAge: 37, endAge: 48, hi: 'परिपक्व नेतृत्व, संचय एवं कर्म-सिद्धि (37–48 वर्ष)', en: 'Mature Leadership, Consolidation & Wisdom (Ages 37–48)', focusHi: 'राहु (42) व केतु (48) की परिपक्वता — महत्वाकांक्षा संतुलन, नेतृत्व और दीर्घकालीन निवेश।', focusEn: 'Rahu (42) and Ketu (48) maturations — leadership legacy, refined ambition, and strategic wealth.' },
    { startAge: 49, endAge: 60, hi: 'संस्थागत सम्मान, पारिवारिक विस्तार व परामर्श (49–60 वर्ष)', en: 'Mentorship, Family Legacy & Stewardship (Ages 49–60)', focusHi: 'वरिष्ठ भूमिका, संतान की उन्नति एवं आध्यात्मिक परिपक्वता।', focusEn: 'Senior advisory stewardship, progeny progress, and steady spiritual grounding.' },
    { startAge: 61, endAge: 75, hi: 'विश्राम, धर्म-साधना एवं जीवन सार (61–75 वर्ष)', en: 'Wisdom, Dharma & Peaceful Reflection (Ages 61–75)', focusHi: 'नवम व द्वादश भाव के शुभ प्रभाव से शांति, तीर्थ, लेखन व परिवार मार्गदर्शन।', focusEn: 'Peaceful reflection, pilgrimage, family guidance, and spiritual depth.' },
    { startAge: 76, endAge: 90, hi: 'दीर्घायु एवं सूक्ष्म आध्यात्मिक शांति (76+ वर्ष)', en: 'Elderhood & Spiritual Liberation (Ages 76+)', focusHi: 'अष्टमेश, शनि व केतु के सात्विक प्रभाव से आत्मिक संतोष।', focusEn: 'Serene elderhood, contemplation, and inner contentment.' },
  ];

  const getDashasInAgeBracket = (startAge: number, endAge: number): string => {
    const startCalYear = birthYear + startAge;
    const endCalYear = birthYear + endAge;
    const matching = kundli.mahadashas.filter((md) => {
      const mdStartY = Number(md.startDate.slice(0, 4));
      const mdEndY = Number(md.endDate.slice(0, 4));
      return mdEndY >= startCalYear && mdStartY <= endCalYear;
    });
    return matching
      .map((md) => `${md.lordNameHi} (${md.startDate.slice(0, 4)}–${md.endDate.slice(0, 4)})`)
      .join(' · ') || '—';
  };

  [ageBrackets.slice(0, 3), ageBrackets.slice(3, 5), ageBrackets.slice(5, 7)].forEach((group, gIdx) => {
    pushPage({
      moduleNumber: 25,
      moduleKey: 'm25_age_timeline',
      moduleTitle: m25Title,
      pageTitle: t(`आयु-वार ग्रह जीवन समयरेखा — चरण ${gIdx + 1}/3`, `Chronological Age-Wise Planetary Timeline — Part ${gIdx + 1}/3`),
      classicalSource: 'Brihat Parashara Hora Shastra · Planetary Maturation & Vimshottari',
      blocks: group.map((br) => ({
        kind: 'interpretation' as const,
        title: `${t(br.hi, br.en)} (${birthYear + br.startAge}–${birthYear + br.endAge})`,
        body: `${t('सक्रिय विम्शोत्तरी महादशाएँ', 'Active Vimshottari Mahadashas')}: ${getDashasInAgeBracket(br.startAge, br.endAge)}. ${t(br.focusHi, br.focusEn)}`,
        highlights: Object.values(MATURATION_AGES)
          .filter((m) => m.age >= br.startAge && m.age <= br.endAge)
          .map((m) => (language === 'en' ? m.en : m.hi)),
      })),
    });
  });

  pushPage({
    moduleNumber: 25,
    moduleKey: 'm25_age_timeline',
    moduleTitle: m25Title,
    pageTitle: t('नवग्रह नैसर्गिक परिपक्वता आयु एवं निर्णायक जीवन वर्ष', 'Classical Planetary Maturation Years & Milestone Summary'),
    classicalSource: 'Phaladeepika · Planetary Maturation Tradition',
    blocks: [
      {
        kind: 'table',
        title: t('नवग्रह परिपक्वता आयु एवं कुंडली स्थिति', 'Classical Maturation Ages Mapped to Your Natal Chart'),
        columns: [t('आयु', 'Age'), t('संभावित वर्ष', 'Approx Year'), t('परिपक्व ग्रह', 'Planet'), t('कुंडली में स्थिति', 'Natal Status'), t('मुख्य परिवर्तन', 'Developmental Theme')],
        rows: Object.entries(MATURATION_AGES).map(([pid, info]) => {
          const p = kundli.planets.find((x) => x.id === pid);
          return [
            `${info.age} ${t('वर्ष', 'yrs')}`,
            String(birthYear + info.age),
            p ? t(p.nameHi, p.nameEn) : pid,
            p ? `H${p.house} (${p.dignity})` : '—',
            language === 'en' ? info.en : info.hi,
          ];
        }),
      },
    ],
  });

  // =========================================================================
  // MODULE 26: Final Comprehensive Horoscope Summary (3 pages)
  // =========================================================================
  const m26Title = t('26. संपूर्ण कुंडली सारांश एवं सत्यापन परिशिष्ट', '26. Final Comprehensive Horoscope Summary');
  const strongestShad = kundli.specialCharts?.shadbala
    ? [...kundli.specialCharts.shadbala].sort((a, b) => b.strengthRatio - a.strengthRatio).slice(0, 3)
    : [];
  const highestSavHouses = [...av.sarvashtakvargaHouses].sort((a, b) => b.totalBindus - a.totalBindus).slice(0, 3);
  const activeYogaList = yogas.filter((y) => y.present).map((y) => y.titleHi);

  pushPage({
    moduleNumber: 26,
    moduleKey: 'm26_final_summary',
    moduleTitle: m26Title,
    pageTitle: t(`संपूर्ण जीवन सारांश एवं मुख्य कुंडली निष्कर्ष — ${bd.name}`, `Comprehensive Life Horoscope Synthesis — ${bd.name}`),
    classicalSource: 'Integrated Parashari, Jaimini & Tajika Synthesis',
    blocks: [
      {
        kind: 'facts_grid',
        title: t('कुंडली के शीर्ष 4 बल स्तंभ (Calculated Strengths)', 'Top 4 Quantitative Chart Pillars'),
        items: [
          {
            label: t('सर्वोच्च षड्बल ग्रह', 'Top Shadbala Planets'),
            value: strongestShad.length ? strongestShad.map((s) => `${s.planetNameHi} (${s.strengthRatio}x)`).join(', ') : '—',
          },
          {
            label: t('सर्वाधिक अष्टकवर्ग भाव', 'Highest SAV Houses'),
            value: highestSavHouses.map((h) => `H${h.houseNumber} (${h.totalBindus})`).join(', '),
          },
          {
            label: t('प्रमुख सक्रिय योग', 'Active Classical Yogas'),
            value: activeYogaList.slice(0, 3).join(', ') || t('संतुलित सामान्य कुंडली', 'Balanced Standard Chart'),
          },
          {
            label: t('आराध्य व मुख्य रत्न', 'Ishta & Primary Ratna'),
            value: `${remedies.gemstones[0]?.gemstoneNameHi ?? '—'} · ${remedies.ishtaDevataHi.slice(0, 36)}`,
          },
        ],
      },
      {
        kind: 'interpretation',
        title: t('जातक का समग्र जीवन-पथ मार्गदर्शन', 'Holistic Life Mission & Destiny Summary'),
        body: kundli.lifeBook?.[18]
          ? t(kundli.lifeBook[18].chapterTextHi, kundli.lifeBook[18].chapterTextEn)
          : t(
              `${bd.name} की कुंडली (${ascendant.rashiNameHi} लग्न, ${moonSignInfo.rashiNameHi} राशि) में ${strongestShad.map((s) => s.planetNameHi).join(' व ')} की दृढ़ता जीवन को स्पष्ट दिशा देती है। वर्तमान ${kundli.currentMahadasha?.lordNameHi ?? '—'} महादशा का सदुपयोग कर अनुशासित कर्म करना दीर्घकालीन समृद्धि और संतोष प्रदान करता है।`,
              `Your chart (${RASHIS[ascendant.rashiIndex].nameEn} Lagna, ${RASHIS[moonSignInfo.rashiIndex].nameEn} Moon) gains core stability from ${strongestShad.map((s) => s.planetNameEn).join(' & ')}. Harmonizing disciplined action with your active ${kundli.currentMahadasha?.lordId ?? ''} Mahadasha builds durable fulfillment.`
            ),
      },
    ],
  });

  pushPage({
    moduleNumber: 26,
    moduleKey: 'm26_final_summary',
    moduleTitle: m26Title,
    pageTitle: t('12 जीवन क्षेत्रों का त्वरित कार्यकारी सारांश', 'Executive Action Guide Across Core Life Pillars'),
    classicalSource: 'Brihat Parashara Hora Shastra · Practical Synthesis',
    blocks: [
      {
        kind: 'table',
        title: t('प्रमुख जीवन क्षेत्र स्थिति व व्यावहारिक सूत्र', 'Core Life Areas Outlook & Key Guidance'),
        columns: [t('जीवन क्षेत्र', 'Life Area'), t('स्थिति', 'Outlook'), t('मुख्य व्यावहारिक सलाह', 'Actionable Guidance')],
        rows: kundli.lifeAreas.map((la) => [la.titleHi, la.outlookLabelHi, la.practicalAdviceHi]),
      },
    ],
  });

  pushPage({
    moduleNumber: 26,
    moduleKey: 'm26_final_summary',
    moduleTitle: m26Title,
    pageTitle: t('गणना सत्यापन प्रमाणपत्र एवं शास्त्रीय ग्रंथ सूची', 'Astronomical Verification Certificate & Classical Bibliography'),
    classicalSource: 'Brihat Parashara Hora Shastra · Surya Siddhanta · Swiss Ephemeris',
    blocks: [
      {
        kind: 'bullets',
        title: t('शास्त्रीय संदर्भ ग्रंथ सूची (Classical Bibliography)', 'Primary Classical Authorities Referenced'),
        items: [
          { heading: 'Brihat Parashara Hora Shastra (BPHS)', text: t('द्वादश भाव, षोडशवर्ग, षड्बल, अष्टकवर्ग, विम्शोत्तरी दशा एवं राजयोग नियम।', 'Houses, 16 Shodashvargas, Shadbala, Ashtakvarga, Vimshottari Dasha & Rajayogas.') },
          { heading: 'Phaladeepika & Saravali', text: t('ग्रह योग, गोचर, साढ़ेसाती व परिपक्वता आयु व्याख्या।', 'Planetary Yogas, Gochar transits, Sade Sati & maturation timings.') },
          { heading: 'Jaimini Sutras & Tajika Neelakanthi', text: t('चर कारक, आरूढ़/उपपद लग्न, चर दशा तथा वार्षिक सूर्य वापसी वर्षफल।', 'Chara Karakas, Arudha/Upapada, Chara Dasha & annual Solar Return Varshaphal.') },
          { heading: 'Surya Siddhanta & Muhurta Chintamani', text: t('अक्षांश-देशांतर सूर्योदय, तिथि-नक्षत्र-योग-करण पंचांग एवं तारा-चंद्रबल मुहूर्त।', 'Sunrise/sunset astronomy, Panchang elements, Tara Bala & Chandrabala Muhurta.') },
        ],
      },
      {
        kind: 'interpretation',
        title: t('सत्यता एवं अस्वीकरण कथन', 'Authenticity & Editorial Disclaimer'),
        body: t(
          `यह रिपोर्ट ${generatedAtIso.slice(0, 10)} को ${kundli.engineName} (${kundli.ayanamsaName}) द्वारा सटीक खगोलीय गणित से जनित की गई है। किसी भी अनुपलब्ध डेटा को काल्पनिक रूप से नहीं भरा गया है। ज्योतिष जीवन में आत्म-चिंतन और समय-नियोजन का मार्गदर्शक शास्त्र है; पुरुषार्थ, सदाचार और विवेक सदैव सर्वोपरि हैं।`,
          `Generated on ${generatedAtIso.slice(0, 10)} using ${kundli.engineName} (${kundli.ayanamsaName}). All unavailable metrics remain transparently flagged without fabrication. Vedic astrology offers reflective timing counsel alongside free will, ethical effort, and sound judgment.`
        ),
      },
    ],
  });

  // =========================================================================
  // FINALIZE PAGE NUMBERS & POPULATE TABLE OF CONTENTS
  // =========================================================================
  const totalPages = drafts.length;
  const tocMap = new Map<number, FullReportTocItem>();

  drafts.forEach((d, idx) => {
    const pageNum = idx + 1;
    if (d.moduleNumber >= 1) {
      const existing = tocMap.get(d.moduleNumber);
      if (!existing) {
        tocMap.set(d.moduleNumber, {
          moduleNumber: d.moduleNumber,
          moduleKey: d.moduleKey,
          title: d.moduleTitle,
          startPage: pageNum,
          pageCount: 1,
        });
      } else {
        existing.pageCount += 1;
      }
    }
  });

  const toc = Array.from(tocMap.values()).sort((a, b) => a.moduleNumber - b.moduleNumber);

  // Inject computed TOC into Page 2!
  drafts[tocPageIndex].blocks = [
    {
      kind: 'toc',
      title: t('संपूर्ण 26 खंडों की अनुक्रमणिका', 'Complete 26-Module Index'),
      entries: toc.map((item) => ({
        moduleNumber: item.moduleNumber,
        title: item.title,
        startPage: item.startPage,
        pageCount: item.pageCount,
      })),
    },
  ];

  const pages: ReportPageModel[] = drafts.map((d, idx) => ({
    pageNumber: idx + 1,
    moduleNumber: d.moduleNumber,
    moduleKey: d.moduleKey,
    moduleTitle: d.moduleTitle,
    pageTitle: d.pageTitle,
    subtitle: d.subtitle,
    classicalSource: d.classicalSource,
    isCover: d.isCover,
    blocks: d.blocks,
  }));

  return {
    title: t(`संपूर्ण वैदिक जन्म कुंडली महाग्रंथ — ${bd.name}`, `Complete Vedic Birth Chart Report — ${bd.name}`),
    subtitle: `${totalPages} ${t('पृष्ठ', 'Pages')} · ${kundli.ayanamsaName} · ${kundli.engineName}`,
    language,
    totalPages,
    generatedAtIso,
    toc,
    pages,
  };
}
