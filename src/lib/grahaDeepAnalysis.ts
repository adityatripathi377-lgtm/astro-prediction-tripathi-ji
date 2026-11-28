import type {
  AntardashaPeriod,
  DivisionalChartInfo,
  DivisionId,
  GrahaId,
  HouseAnalysis,
  KundliResult,
  MahadashaPeriod,
  PlanetaryAvasthas,
  PlanetPosition,
  ShadbalaPlanetRow,
} from '../types/kundli.ts';
import { DIGNITY_EN_MAP, formatDegMinSec, NAKSHATRAS, RASHIS } from './vedicEngine.ts';

export interface GrahaDeepProfile {
  planet: PlanetPosition;
  vargaContext?: {
    chart: DivisionalChartInfo;
    placement: NonNullable<DivisionalChartInfo['placements']>[number];
    vargaRoleHi: string;
    vargaRoleEn: string;
  } | null;
  shadbala: ShadbalaPlanetRow | null;
  dispositor: PlanetPosition | null;
  overview: {
    karakatvasHi: string[];
    karakatvasEn: string[];
    summaryHi: string;
    summaryEn: string;
    keyHighlightsHi: string[];
    keyHighlightsEn: string[];
  };
  position: {
    rashiHi: string;
    rashiEn: string;
    degreeFormatted: string;
    nakshatraHi: string;
    nakshatraEn: string;
    pada: number;
    nakshatraLordHi: string;
    nakshatraLordEn: string;
    nakshatraDeityHi: string;
    nakshatraDeityEn: string;
    d1House: number;
    chalitHouse: number;
    chalitShifted: boolean;
    d9RashiHi: string;
    d9RashiEn: string;
    d9House: number;
    rashiLordHi: string;
    rashiLordEn: string;
    dispositorNoteHi: string;
    dispositorNoteEn: string;
    motionNoteHi: string;
    motionNoteEn: string;
  };
  strength: {
    dignityHi: string;
    dignityEn: string;
    isMoolTrikona: boolean;
    avasthas: PlanetaryAvasthas | null;
    shadbalaRow: ShadbalaPlanetRow | null;
    strengthMeaningHi: string;
    strengthMeaningEn: string;
    ishtaKashtaNoteHi: string;
    ishtaKashtaNoteEn: string;
  };
  aspects: {
    aspectsToDetails: {
      houseNumber: number;
      bhavaNameHi: string;
      bhavaNameEn: string;
      occupants: PlanetPosition[];
    }[];
    aspectsFromPlanets: {
      planet: PlanetPosition;
      isBenefic: boolean;
      isMutual: boolean;
    }[];
    mutualAspects: PlanetPosition[];
    rahuKetuRuleNoteHi: string;
    rahuKetuRuleNoteEn: string;
    summaryHi: string;
    summaryEn: string;
  };
  conjunctions: {
    items: {
      other: PlanetPosition;
      orbDeg: number;
      orbFormatted: string;
      isTight: boolean;
      effectHi: string;
      effectEn: string;
    }[];
    summaryHi: string;
    summaryEn: string;
  };
  houseEffects: {
    placedHouse: HouseAnalysis | null;
    lordshipHouses: HouseAnalysis[];
    placementAnalysisHi: string;
    placementAnalysisEn: string;
    lordshipAnalysisHi: string;
    lordshipAnalysisEn: string;
    signFlavorHi: string;
    signFlavorEn: string;
  };
  dashaEffects: {
    ownMahadasha: MahadashaPeriod | null;
    statusHi: string;
    statusEn: string;
    remainingHi: string;
    remainingEn: string;
    isActiveMd: boolean;
    isActiveAd: boolean;
    dashaReadingHi: string;
    dashaReadingEn: string;
  };
  detailedInterpretation: {
    domains: {
      id: string;
      titleHi: string;
      titleEn: string;
      factBasisHi: string;
      factBasisEn: string;
      interpretationHi: string;
      interpretationEn: string;
    }[];
  };
}

interface GrahaBaseMeta {
  karakatvasHi: string[];
  karakatvasEn: string[];
  roleHi: string;
  roleEn: string;
  careerTagHi: string;
  careerTagEn: string;
  healthTagHi: string;
  healthTagEn: string;
  spiritTagHi: string;
  spiritTagEn: string;
}

const GRAHA_KNOWLEDGE: Record<GrahaId, GrahaBaseMeta> = {
  Surya: {
    karakatvasHi: ['आत्मा व आत्मविश्वास', 'पिता व पूर्वज', 'प्रशासन व नेतृत्व', 'नेत्र व प्राण-ऊर्जा'],
    karakatvasEn: ['Soul & Self-Confidence', 'Father & Lineage', 'Authority & Leadership', 'Vitality & Eyesight'],
    roleHi: 'नवग्रहों के राजा सूर्य आत्मबल, सम्मान, सरकारी/प्रशासनिक कार्य और जीवन की केंद्रीय दिशा के कारक हैं।',
    roleEn: 'King of the planets, the Sun signifies core vitality, authority, father, integrity, and public stature.',
    careerTagHi: 'नेतृत्व, प्रशासन, राजनीति, चिकित्सा, प्रबंधन व स्वतंत्र निर्णय वाले पद',
    careerTagEn: 'Leadership, administration, governance, medicine, and executive responsibility',
    healthTagHi: 'हृदय, नेत्र, हड्डियाँ, पित्त प्रकृति और जीवन शक्ति',
    healthTagEn: 'Heart, eyesight, bone vitality, pitta balance, and core immunity',
    spiritTagHi: 'सूर्य उपासना, सत्यनिष्ठा, अहं-विसर्जन और आंतरिक तेज',
    spiritTagEn: 'Solar discipline, truthfulness, selfless leadership, and Gayatri awareness',
  },
  Chandra: {
    karakatvasHi: ['मन व भावनाएँ', 'माता व गृह-सुख', 'जनसंपर्क व लोकप्रियता', 'जल व मानसिक शांति'],
    karakatvasEn: ['Mind & Emotions', 'Mother & Domestic Peace', 'Public Empathy', 'Fluids & Restorative Sleep'],
    roleHi: 'चंद्रमा मन, संवेदनशीलता, स्मृति, माता और भावनात्मक संतुलन के प्रमुख कारक हैं।',
    roleEn: 'The Moon governs emotional intelligence, mind, mother, nourishment, adaptability, and public connection.',
    careerTagHi: 'जनसंपर्क, शिक्षण, परामर्श, आतिथ्य, कला, स्वास्थ्य सेवा व यात्रा',
    careerTagEn: 'Counseling, hospitality, teaching, healthcare, creative arts, and public roles',
    healthTagHi: 'मानसिक शांति, नींद, कफ संतुलन, रक्त व पाचन लय',
    healthTagEn: 'Mental calm, sleep cycles, fluid balance, and emotional resilience',
    spiritTagHi: 'ध्यान, भक्ति, करुणा और मन की स्थिरता',
    spiritTagEn: 'Meditation, devotion, compassion, and lunar equanimity',
  },
  Mangal: {
    karakatvasHi: ['साहस व पराक्रम', 'भूमि व अचल संपत्ति', 'छोटे भाई-बहन', 'तर्क व तकनीकी ऊर्जा'],
    karakatvasEn: ['Courage & Drive', 'Real Estate & Land', 'Younger Siblings', 'Engineering & Decisiveness'],
    roleHi: 'मंगल ग्रह ऊर्जा, निडरता, भूमि-संपत्ति, क्रियान्वयन शक्ति और सुरक्षा भावना के कारक हैं।',
    roleEn: 'Mars represents willpower, execution speed, real estate, engineering precision, and protective courage.',
    careerTagHi: 'इंजीनियरिंग, रक्षा, खेल, रियल एस्टेट, सर्जरी, निर्माण व उद्यम',
    careerTagEn: 'Engineering, defense, surgery, real estate, operations, and entrepreneurship',
    healthTagHi: 'रक्तचाप, मांसपेशी बल, ऊर्जा स्तर व चोट-सजगता',
    healthTagEn: 'Blood vitality, muscular stamina, inflammation balance, and injury mindfulness',
    spiritTagHi: 'अनुशासित कर्मयोग, क्रोध पर संयम व हनुमान भक्ति',
    spiritTagEn: 'Disciplined karma-yoga, channelled passion, and protective strength',
  },
  Budha: {
    karakatvasHi: ['बुद्धि व तर्कशक्ति', 'वाणी व लेखन', 'व्यापार व गणित', 'कौशल व संवाद'],
    karakatvasEn: ['Intellect & Logic', 'Speech & Writing', 'Commerce & Finance', 'Communication & Tech'],
    roleHi: 'बुध ग्रह विश्लेषण क्षमता, संवाद कौशल, वाणिज्य, सॉफ्टवेयर/लेखन और त्वरित सीखने की शक्ति के कारक हैं।',
    roleEn: 'Mercury rules analytical intelligence, commerce, speech, data systems, writing, and adaptability.',
    careerTagHi: 'वित्त, लेखा, सॉफ्टवेयर, व्यापार, मीडिया, कानून, शिक्षण व विश्लेषण',
    careerTagEn: 'Finance, software, analytics, commerce, media, law, and advisory consulting',
    healthTagHi: 'तंत्रिका तंत्र, त्वचा, वाणी और तनाव प्रबंधन',
    healthTagEn: 'Nervous system, skin health, speech clarity, and cognitive recovery',
    spiritTagHi: 'विवेक, स्वाध्याय और शांत तार्किक स्पष्टता',
    spiritTagEn: 'Discernment (Viveka), scriptural study, and calm mental clarity',
  },
  Guru: {
    karakatvasHi: ['ज्ञान व विवेक', 'सौभाग्य व धर्म', 'संतान व गुरुजन', 'विस्तार व धन-समृद्धि'],
    karakatvasEn: ['Wisdom & Judgment', 'Fortune & Dharma', 'Children & Mentors', 'Prosperity & Growth'],
    roleHi: 'देवगुरु बृहस्पति ज्ञान, नैतिकता, संतान, आर्थिक विस्तार, उच्च शिक्षा और ईश्वरीय कृपा के सर्वोच्च कारक हैं।',
    roleEn: 'Jupiter is the prime benefic of wisdom, ethics, children, higher learning, wealth expansion, and grace.',
    careerTagHi: 'शिक्षण, परामर्श, बैंकिंग/वित्त, विधि, प्रबंधन व आध्यात्मिक नेतृत्व',
    careerTagEn: 'Education, legal/financial advisory, executive mentoring, and institutional growth',
    healthTagHi: 'यकृत (लिवर), चयापचय (मेटाबॉलिज्म) व सकारात्मक जीवन दृष्टि',
    healthTagEn: 'Metabolic balance, liver wellness, and optimistic physical recovery',
    spiritTagHi: 'वेदाध्ययन, गुरु सेवा, दान व उच्च नैतिक आचरण',
    spiritTagEn: 'Dharma, gratitude, charitable generosity, and higher philosophical study',
  },
  Shukra: {
    karakatvasHi: ['प्रेम व विवाह', 'कला व सौंदर्य', 'सुख-सुविधा व वाहन', 'संपत्ति व सामंजस्य'],
    karakatvasEn: ['Love & Marriage', 'Arts & Aesthetics', 'Comforts & Vehicles', 'Refined Prosperity'],
    roleHi: 'शुक्र दांपत्य सुख, प्रेम, कलात्मक रचनात्मकता, वाहन, ऐश्वर्य और संबंधों में मधुरता के कारक हैं।',
    roleEn: 'Venus signifies harmony, romance, marriage, design, luxury comforts, diplomacy, and material grace.',
    careerTagHi: 'डिज़ाइन, मीडिया, विलासिता उत्पाद, वित्त, वास्तुकला, आतिथ्य व परामर्श',
    careerTagEn: 'Design, media, luxury/fashion, architecture, wealth management, and diplomacy',
    healthTagHi: 'हॉर्मोन संतुलन, किडनी व प्रजनन स्वास्थ्य तथा त्वचा तेज',
    healthTagEn: 'Endocrine balance, kidney/reproductive vitality, and restorative pleasure',
    spiritTagHi: 'भक्ति, कृतज्ञता, सौंदर्य में दिव्यता व निष्काम प्रेम',
    spiritTagEn: 'Devotional grace, gratitude, artistic harmony, and balanced attachment',
  },
  Shani: {
    karakatvasHi: ['कर्म व अनुशासन', 'दीर्घायु व धैर्य', 'सेवा व न्याय', 'स्थायी संरचना'],
    karakatvasEn: ['Karma & Discipline', 'Longevity & Endurance', 'Service & Justice', 'Lasting Structures'],
    roleHi: 'शनिदेव कर्मफल, कठोर परिश्रम, समय पालन, न्याय और धीमी पर अत्यंत स्थायी सफलता के कारक हैं।',
    roleEn: 'Saturn governs karma, endurance, institutional longevity, justice, humility, and enduring mastery.',
    careerTagHi: 'अभियांत्रिकी, कानून, प्रशासन, निर्माण, उद्योग, शोध व दीर्घकालिक प्रबंधन',
    careerTagEn: 'Infrastructure, law, heavy tech, operations, research, and long-term governance',
    healthTagHi: 'जोड़ों, हड्डियों, स्नायु व थकान के प्रति नियमित व्यायाम',
    healthTagEn: 'Joints, bones, chronic resilience, and disciplined posture/rest',
    spiritTagHi: 'सेवा भाव, वैराग्य, सत्य कर्म व निस्वार्थ कर्तव्य',
    spiritTagEn: 'Selfless service, patience, detachment, and unwavering duty',
  },
  Rahu: {
    karakatvasHi: ['नवीन आकांक्षा व महत्वाकांक्षा', 'तकनीक व विदेश संपर्क', 'अप्रत्याशित अवसर', 'शोध व अपरंपरागत सोच'],
    karakatvasEn: ['Ambition & Innovation', 'Foreign Links & Tech', 'Breakthroughs', 'Unconventional Vision'],
    roleHi: 'राहु आधुनिक तकनीक, विदेश संबंध, गहन महत्वाकांक्षा, तेज़ विस्तार और लीक से हटकर सोच के कारक हैं।',
    roleEn: 'Rahu amplifies ambition, foreign breakthroughs, modern technology, disruptive vision, and rapid shifts.',
    careerTagHi: 'टेक्नोलॉजी, डिजिटल मीडिया, विदेश व्यापार, एविएशन, एआई व रिसर्च',
    careerTagEn: 'Technology, global trade, digital media, aviation, deep research, and innovation',
    healthTagHi: 'तनाव, अनियमित नींद व अज्ञात एलर्जी के प्रति सजगता',
    healthTagEn: 'Stress regulation, sleep hygiene, and avoiding overstimulation',
    spiritTagHi: 'माया से विवेक, ग्राउंडिंग और लालसा पर नियंत्रण',
    spiritTagEn: 'Mental grounding, discernment beyond illusion, and focused ambition',
  },
  Ketu: {
    karakatvasHi: ['मोक्ष व आध्यात्मिक अंतर्दृष्टि', 'सूक्ष्म विश्लेषण व शोध', 'वैराग्य व पूर्वजन्म संस्कार', 'तकनीकी बारीकी'],
    karakatvasEn: ['Liberation & Intuition', 'Micro-Analysis & Occult', 'Detachment & Past Karma', 'Precision'],
    roleHi: 'केतु आध्यात्मिक गहराई, अंतर्ज्ञान, सूक्ष्म शोध, चिकित्सा और सांसारिक बंधनों से ऊपर उठने की क्षमता देते हैं।',
    roleEn: 'Ketu imparts spiritual insight, razor-sharp intuition, root-cause research, and inner detachment.',
    careerTagHi: 'रिसर्च, कोडिंग/डीबगिंग, चिकित्सा, ज्योतिष, आध्यात्मिक शिक्षण व जांच',
    careerTagEn: 'Deep research, healing, software architecture, auditing, astrology, and spirituality',
    healthTagHi: 'संक्रमण सजगता, शांत श्वास व मानसिक विश्राम',
    healthTagEn: 'Breathwork, nervous calm, and gentle holistic recovery',
    spiritTagHi: 'ध्यान, मोक्ष साधना, कुलदेवता स्मरण व आंतरिक मौन',
    spiritTagEn: 'Meditation, inner stillness, spiritual insight, and past-life integration',
  },
};

const HOUSE_SHORT_EN: Record<number, string> = {
  1: 'Self, Health & Personality',
  2: 'Wealth, Speech & Family',
  3: 'Courage, Effort & Siblings',
  4: 'Home, Mother & Comforts',
  5: 'Intellect, Progeny & Romance',
  6: 'Competition, Health & Service',
  7: 'Marriage & Partnerships',
  8: 'Transformation & Research',
  9: 'Fortune, Dharma & Mentors',
  10: 'Career, Rank & Authority',
  11: 'Income, Gains & Networks',
  12: 'Expenses, Foreign & Spirituality',
};

export function formatRemainingDuration(endMs: number, nowMs: number, isEn: boolean): string {
  const diffMs = endMs - nowMs;
  if (diffMs <= 0) {
    return isEn ? 'Completed' : 'पूर्ण हो चुकी';
  }
  const totalDays = Math.floor(diffMs / 86400000);
  const years = Math.floor(totalDays / 365);
  const remAfterYears = totalDays % 365;
  const months = Math.floor(remAfterYears / 30);
  const days = remAfterYears % 30;
  if (isEn) {
    const parts: string[] = [];
    if (years > 0) parts.push(`${years} yr${years > 1 ? 's' : ''}`);
    if (months > 0) parts.push(`${months} mo${months > 1 ? 's' : ''}`);
    if (days > 0 || parts.length === 0) parts.push(`${days} day${days !== 1 ? 's' : ''}`);
    return parts.join(' ');
  }
  const partsHi: string[] = [];
  if (years > 0) partsHi.push(`${years} वर्ष`);
  if (months > 0) partsHi.push(`${months} माह`);
  if (days > 0 || partsHi.length === 0) partsHi.push(`${days} दिन`);
  return partsHi.join(' ');
}

function getAngularOrb(lonA: number, lonB: number): number {
  let diff = Math.abs(lonA - lonB);
  if (diff > 180) diff = 360 - diff;
  return diff;
}

function describeConjunctionPair(a: PlanetPosition, b: PlanetPosition, orbDeg: number): { hi: string; en: string } {
  const pair = [a.id, b.id].sort().join('+');
  const orbNoteHi = orbDeg < 3 ? 'यह अत्यंत सघन (<3°) युति है, जिससे दोनों ग्रहों की ऊर्जा एक-दूसरे में गहराई से घुल जाती है।' : orbDeg < 10 ? 'यह मध्यम-सघन (<10°) युति है।' : 'यह राशि युति है (अंश दूरी अधिक होने से दोनों स्वतंत्र रूप से भी कार्य करते हैं)।';
  const orbNoteEn = orbDeg < 3 ? 'This is a tight (<3°) orb, tightly blending both planetary energies.' : orbDeg < 10 ? 'This is a clear mid-range (<10°) conjunction.' : 'This is a sign-level conjunction with wider angular separation.';

  const knownHi: Record<string, string> = {
    'Budha+Surya': 'बुधादित्य योग: प्रखर बुद्धि, प्रशासनिक कौशल और स्पष्ट संवाद का संयोग।',
    'Chandra+Mangal': 'चंद्र-मंगल योग: भावनात्मक ऊर्जा को कर्म व धन-उद्यम में बदलने की क्षमता।',
    'Chandra+Guru': 'गजकेसरी (युति): मन व विवेक का शुभ संगम — ज्ञान, संवेदनशीलता और सम्मान में वृद्धि।',
    'Guru+Rahu': 'गुरु-चांडाल युति: अपरंपरागत सोच व शोध क्षमता देता है; नैतिक मार्गदर्शन उपयोगी रहता है।',
    'Rahu+Shani': 'शनि-राहु युति: कठिन परिश्रम और तीव्र महत्वाकांक्षा का संयोग; धैर्य से बड़े परिणाम।',
    'Budha+Shukra': 'बुध-शुक्र युति: कलात्मक बुद्धि, मधुर वाणी, व्यापार व मीडिया में आकर्षण।',
    'Guru+Surya': 'गुरु-सूर्य युति: उच्च सिद्धांत, नेतृत्व, सम्मान और मार्गदर्शन की क्षमता।',
    'Mangal+Shani': 'मंगल-शनि युति: तीव्र ऊर्जा और अनुशासन का द्वंद्व — सही दिशा मिलने पर असाधारण तकनीकी शक्ति।',
    'Chandra+Shukra': 'चंद्र-शुक्र युति: सौंदर्यबोध, भावनात्मक कोमलता, कला और पारिवारिक स्नेह।',
  };
  const knownEn: Record<string, string> = {
    'Budha+Surya': 'Budhaditya Yoga: sharp intellect, executive communication, and analytical command.',
    'Chandra+Mangal': 'Chandra-Mangal Yoga: emotional drive channeled into enterprise and self-earned gains.',
    'Chandra+Guru': 'Gajakesari Conjunction: harmony between mind and wisdom supporting counsel and goodwill.',
    'Guru+Rahu': 'Guru-Chandal Conjunction: unconventional thinking and research depth; benefits from ethical anchoring.',
    'Rahu+Shani': 'Shani-Rahu Conjunction: intense ambition meets endurance; patience yields major breakthroughs.',
    'Budha+Shukra': 'Mercury-Venus Conjunction: refined communication, artistic intellect, and commercial grace.',
    'Guru+Surya': 'Sun-Jupiter Conjunction: principled leadership, mentorship, and dignified authority.',
    'Mangal+Shani': 'Mars-Saturn Conjunction: friction between speed and restraint that excels in precision engineering when disciplined.',
    'Chandra+Shukra': 'Moon-Venus Conjunction: emotional warmth, aesthetic sensitivity, and relationship charm.',
  };

  return {
    hi: `${knownHi[pair] || `${a.nameHi} और ${b.nameHi} एक ही राशि में हैं।`} ${orbNoteHi}`,
    en: `${knownEn[pair] || `${a.nameEn} and ${b.nameEn} share the same sign.`} ${orbNoteEn}`,
  };
}

export function getKundliSpecificDashaReading(
  kundli: KundliResult,
  md: MahadashaPeriod,
  ad?: AntardashaPeriod | null
): {
  titleHi: string;
  titleEn: string;
  basisHi: string;
  basisEn: string;
  readingHi: string;
  readingEn: string;
  focusAreasHi: string[];
  focusAreasEn: string[];
} {
  const mdPlanet = kundli.planets.find((p) => p.id === md.lordId)!;
  const adPlanet = ad ? kundli.planets.find((p) => p.id === ad.lordId) ?? null : null;
  const mdShad = kundli.specialCharts?.shadbala.find((s) => s.planetId === mdPlanet.id) ?? null;
  const mdDignityEn = mdPlanet.dignityEn ?? DIGNITY_EN_MAP[mdPlanet.dignity];
  const mdHousesStr = mdPlanet.lordshipHouses.length > 0 ? mdPlanet.lordshipHouses.join(', ') : '—';

  const isMdStrong =
    ['उच्च', 'मूलत्रिकोण', 'स्वराशि', 'मित्र राशि'].includes(mdPlanet.dignity) ||
    (mdShad !== null && mdShad.strengthRatio >= 1.0);

  let relHi = '';
  let relEn = '';
  if (adPlanet && adPlanet.id !== mdPlanet.id) {
    const dist = ((adPlanet.rashiIndex - mdPlanet.rashiIndex + 12) % 12) + 1;
    if ([1, 5, 9, 4, 7, 10, 3, 11].includes(dist)) {
      relHi = `महादशानाथ ${mdPlanet.nameHi} से अंतर्दशानाथ ${adPlanet.nameHi} ${dist}वें भाव में होने से दोनों के मध्य सहज तालमेल और कार्य-प्रगति का संबंध बन रहा है।`;
      relEn = `Antardasha lord ${adPlanet.nameEn} stands ${dist}th from Mahadasha lord ${mdPlanet.nameEn}, creating constructive momentum between both planetary themes.`;
    } else {
      relHi = `महादशानाथ ${mdPlanet.nameHi} से अंतर्दशानाथ ${adPlanet.nameHi} ${dist}वें भाव (${dist === 6 || dist === 8 ? 'षडाष्टक' : 'द्विर्द्वादश'} अक्ष) में हैं, जो परिवर्तन, पुनर्मूल्यांकन और धैर्यपूर्ण निर्णय की माँग करता है।`;
      relEn = `Antardasha lord ${adPlanet.nameEn} sits ${dist}th from Mahadasha lord ${mdPlanet.nameEn} (an adjustment axis), favoring careful pacing and deliberate decisions.`;
    }
  } else if (adPlanet) {
    relHi = `${mdPlanet.nameHi} की स्व-अंतर्दशा (प्रथम अंतर) महादशा के मूल विषयों की स्पष्ट आधारशिला रखती है।`;
    relEn = `Opening sub-period of ${mdPlanet.nameEn} sets the core agenda for the entire Mahadasha.`;
  }

  const focusHi = Array.from(
    new Set([
      `${mdPlanet.house}वाँ भाव (${HOUSE_SHORT_EN[mdPlanet.house]})`,
      ...mdPlanet.lordshipHouses.map((h) => `${h}वें भाव का स्वामित्व`),
      ...(adPlanet ? [`${adPlanet.house}वाँ भाव (${adPlanet.nameHi} अंतर्दशा)`] : []),
    ])
  );
  const focusEn = Array.from(
    new Set([
      `House ${mdPlanet.house} (${HOUSE_SHORT_EN[mdPlanet.house]})`,
      ...mdPlanet.lordshipHouses.map((h) => `Lordship of H${h}`),
      ...(adPlanet ? [`House ${adPlanet.house} (${adPlanet.nameEn} AD)`] : []),
    ])
  );

  const mdStatusNoteHi = isMdStrong
    ? `कुंडली में ${mdPlanet.nameHi} ${mdPlanet.dignity} अवस्था${mdShad ? ` (षड्बल अनुपात ${mdShad.strengthRatio}x)` : ''} में होने से यह दशा ठोस परिणाम व पहचान दिलाने में सक्षम है।`
    : `कुंडली में ${mdPlanet.nameHi} ${mdPlanet.dignity}${mdPlanet.isCombust ? ' व अस्त' : ''} अवस्था में हैं, अतः निरंतर परिश्रम व संतुलित योजना से परिणाम परिपक्व होंगे।`;

  const mdStatusNoteEn = isMdStrong
    ? `${mdPlanet.nameEn} carries supportive strength (${mdDignityEn}${mdShad ? `, Shadbala ${mdShad.strengthRatio}x` : ''}), enabling tangible progress.`
    : `${mdPlanet.nameEn} sits in ${mdDignityEn}${mdPlanet.isCombust ? ' (combust)' : ''}, so steady execution and patience bring mature results.`;

  const readingHi = `${mdPlanet.nameHi} आपकी कुंडली के ${mdPlanet.house}वें भाव (${mdPlanet.rashiNameHi}) में स्थित हैं${mdPlanet.lordshipHouses.length ? ` और भाव ${mdHousesStr} के स्वामी हैं` : ''} (${mdPlanet.functionalNature})। ${mdStatusNoteHi} ${relHi}`;
  const readingEn = `${mdPlanet.nameEn} occupies House ${mdPlanet.house} (${RASHIS[mdPlanet.rashiIndex].nameEn})${mdPlanet.lordshipHouses.length ? ` and rules House(s) ${mdHousesStr}` : ''} (${mdPlanet.functionalNatureEn ?? mdPlanet.functionalNature}). ${mdStatusNoteEn} ${relEn}`;

  return {
    titleHi: adPlanet
      ? `${mdPlanet.nameHi} महादशा · ${adPlanet.nameHi} अंतर्दशा फल`
      : `${mdPlanet.nameHi} महादशा विश्लेषण`,
    titleEn: adPlanet
      ? `${mdPlanet.nameEn} Mahadasha · ${adPlanet.nameEn} Antardasha Analysis`
      : `${mdPlanet.nameEn} Mahadasha Analysis`,
    basisHi: `दशानाथ: ${mdPlanet.nameHi} (भाव ${mdPlanet.house}, ${mdPlanet.rashiNameHi}, ${mdPlanet.dignity}${mdShad ? `, ${mdShad.totalRupas} रूप` : ''})`,
    basisEn: `Lord: ${mdPlanet.nameEn} (H${mdPlanet.house}, ${RASHIS[mdPlanet.rashiIndex].nameEn}, ${mdDignityEn}${mdShad ? `, ${mdShad.totalRupas} Rupas` : ''})`,
    readingHi,
    readingEn,
    focusAreasHi: focusHi,
    focusAreasEn: focusEn,
  };
}

export function buildGrahaDeepProfile(
  kundli: KundliResult,
  planetId: GrahaId,
  vargaId?: DivisionId
): GrahaDeepProfile {
  const planet = kundli.planets.find((p) => p.id === planetId) ?? kundli.planets[0];
  const knowledge = GRAHA_KNOWLEDGE[planet.id];
  const rashiMeta = RASHIS[planet.rashiIndex];
  const nakMeta = NAKSHATRAS[planet.nakshatraIndex] ?? NAKSHATRAS[0];
  const dispositor = kundli.planets.find((p) => p.id === rashiMeta.lordId) ?? null;
  const shadbala = kundli.specialCharts?.shadbala.find((s) => s.planetId === planet.id) ?? null;
  const nowMs = Date.now();

  let vargaContext: GrahaDeepProfile['vargaContext'] = null;
  if (vargaId && kundli.divisionalCharts) {
    const chart = kundli.divisionalCharts.find((c) => c.id === vargaId);
    const placement = chart?.placements.find((pl) => pl.planetId === planet.id);
    if (chart && placement) {
      vargaContext = {
        chart,
        placement,
        vargaRoleHi: `${chart.id} (${chart.nameHi}) में ${planet.nameHi} ${placement.houseNumber}वें भाव (${placement.rashiNameHi}, ${placement.dignityInVarga}) में स्थित हैं।`,
        vargaRoleEn: `In ${chart.id} (${chart.nameEn}), ${planet.nameEn} occupies House ${placement.houseNumber} (${placement.rashiNameEn ?? RASHIS[placement.rashiIndex].nameEn}, ${placement.dignityInVargaEn ?? DIGNITY_EN_MAP[placement.dignityInVarga]}).`,
      };
    }
  }

  const dignityHi = planet.dignity;
  const dignityEn = planet.dignityEn ?? DIGNITY_EN_MAP[planet.dignity];
  const rashiEn = planet.rashiNameEn ?? rashiMeta.nameEn;
  const nakEn = planet.nakshatraNameEn ?? nakMeta.nameEn;
  const nakLordEn = planet.nakshatraLordEn ?? nakMeta.lordEn;
  const d9RashiEn = planet.navamsaRashiNameEn ?? RASHIS[planet.navamsaRashiIndex].nameEn;
  const rashiLordEn = planet.rashiLordEn ?? RASHIS[planet.rashiIndex].lordId;

  const chalitShifted = planet.bhavaChalitHouse !== planet.house;
  const dispositorNoteHi = dispositor
    ? `${rashiMeta.nameHi} राशि के स्वामी ${dispositor.nameHi} स्वयं कुंडली के ${dispositor.house}वें भाव (${dispositor.rashiNameHi}, ${dispositor.dignity}) में स्थित हैं, जो ${planet.nameHi} के फलों को आधार देते हैं।`
    : 'राशि स्वामी संतुलित हैं।';
  const dispositorNoteEn = dispositor
    ? `Sign lord ${dispositor.nameEn} is placed in House ${dispositor.house} (${RASHIS[dispositor.rashiIndex].nameEn}, ${dispositor.dignityEn ?? DIGNITY_EN_MAP[dispositor.dignity]}), shaping how ${planet.nameEn} manifests.`
    : 'Sign dispositor provides balanced support.';

  const motionPartsHi: string[] = [
    planet.isRetrograde
      ? `वक्री (Retrograde) गति: ${planet.speedDegPerDay}°/दिन — आंतरिक व पुनरावलोकन शक्ति प्रबल`
      : `मार्गी (Direct) गति: ${planet.speedDegPerDay}°/दिन`,
  ];
  if (planet.isCombust) motionPartsHi.push('सूर्य के समीप अस्त (Combust) अवस्था');
  if (planet.isMoolTrikona || planet.dignity === 'मूलत्रिकोण') motionPartsHi.push('मूलत्रिकोण (Mool Trikona) अंशों में');

  const motionPartsEn: string[] = [
    planet.isRetrograde
      ? `Retrograde (${planet.speedDegPerDay}°/day) — heightened chesta/internalized focus`
      : `Direct (${planet.speedDegPerDay}°/day)`,
  ];
  if (planet.isCombust) motionPartsEn.push('Combust near the Sun');
  if (planet.isMoolTrikona || planet.dignity === 'मूलत्रिकोण') motionPartsEn.push('Inside Mool Trikona degree arc');

  // Strength explanation
  let strengthMeaningHi = '';
  let strengthMeaningEn = '';
  if (shadbala) {
    strengthMeaningHi = `षड्बल कुल ${shadbala.totalVirupas} विरूप (${shadbala.totalRupas} रूप) है, जबकि शास्त्रीय न्यूनतम आवश्यकता ${shadbala.requiredRupas} रूप (अनुपात ${shadbala.strengthRatio}x — ${shadbala.statusHi}) है। ${
      shadbala.strengthRatio >= 1.15
        ? 'यह ग्रह जीवन के संबंधित क्षेत्रों में आत्मनिर्भर, स्पष्ट और ठोस परिणाम देने में सक्षम है।'
        : shadbala.strengthRatio >= 0.95
          ? 'यह ग्रह संतुलित बल रखता है और शुभ दशा/प्रयास में श्रेष्ठ परिणाम देता है।'
          : 'आवश्यक रूप से कम बल होने के कारण परिणाम मिलने में धैर्य व सहायक उपायों की भूमिका महत्वपूर्ण रहती है।'
    }`;
    strengthMeaningEn = `Total Shadbala is ${shadbala.totalVirupas} Virupas (${shadbala.totalRupas} Rupas vs ${shadbala.requiredRupas} Rupas required; ratio ${shadbala.strengthRatio}x). ${
      shadbala.strengthRatio >= 1.15
        ? 'Above-threshold strength enables confident, self-sustaining delivery in its house and lordships.'
        : shadbala.strengthRatio >= 0.95
          ? 'Balanced strength delivers reliably when activated by favorable Dashas or effort.'
          : 'Below-threshold Shadbala indicates results require steady cultivation, good timing, or supportive allies.'
    }`;
  } else {
    strengthMeaningHi = `छाया ग्रह (${planet.nameHi}) का पारंपरिक षड्बल नहीं गिना जाता; इनका वास्तविक बल राशि स्वामी (${dispositor?.nameHi ?? ''}), युति व दृष्टि प्रभाव से आँका जाता है।`;
    strengthMeaningEn = `As a Chhaya Graha (lunar node), ${planet.nameEn} is not scored in classical 7-planet Shadbala; strength derives from its dispositor (${dispositor?.nameEn ?? ''}), aspects, and house placement.`;
  }

  const ishtaKashtaNoteHi = shadbala
    ? `इष्ट फल ${shadbala.ishtaPhala} बनाम कष्ट फल ${shadbala.kashtaPhala} — ${
        shadbala.ishtaPhala >= shadbala.kashtaPhala
          ? 'शुभ व सहायक परिणाम देने की प्रवृत्ति अधिक है।'
          : 'अनुभव व धैर्य के बाद सकारात्मक परिणाम प्राप्त होते हैं।'
      }`
    : `${planet.nameHi} की अवस्था (${planet.avasthas?.deeptadiHi ?? ''}) इसके फल देने की शैली दर्शाती है।`;

  const ishtaKashtaNoteEn = shadbala
    ? `Ishta Phala (${shadbala.ishtaPhala}) vs Kashta Phala (${shadbala.kashtaPhala}) — ${
        shadbala.ishtaPhala >= shadbala.kashtaPhala
          ? 'inclines toward supportive, smooth expression.'
          : 'tests patience before yielding durable maturity.'
      }`
    : `Avastha (${planet.avasthas?.deeptadiEn ?? ''}) governs the tone of ${planet.nameEn}'s nodal results.`;

  // Aspects
  const aspectsToDetails = planet.aspectsToHouses.map((hNum) => {
    const houseObj = kundli.houses[hNum - 1];
    return {
      houseNumber: hNum,
      bhavaNameHi: houseObj?.bhavaNameHi ?? `भाव ${hNum}`,
      bhavaNameEn: houseObj?.bhavaNameEn ?? `House ${hNum}`,
      occupants: houseObj?.occupants ?? [],
    };
  });

  const isBeneficPlanet = (id: GrahaId) => ['Guru', 'Shukra', 'Chandra', 'Budha'].includes(id);
  const aspectsFromPlanets = (planet.aspectsFromPlanets ?? [])
    .map((pid) => kundli.planets.find((p) => p.id === pid))
    .filter((p): p is PlanetPosition => Boolean(p))
    .map((p) => ({
      planet: p,
      isBenefic: isBeneficPlanet(p.id),
      isMutual: (planet.mutualAspectsWith ?? []).includes(p.id),
    }));

  const mutualAspects = (planet.mutualAspectsWith ?? [])
    .map((pid) => kundli.planets.find((p) => p.id === pid))
    .filter((p): p is PlanetPosition => Boolean(p));

  const rkTradition = kundli.calculationSettings.rahuKetuAspects ?? 'parashari_5_7_9';
  const rahuKetuRuleNoteHi =
    rkTradition === 'seventh_only'
      ? 'दृष्टि नियम: राहु-केतु केवल 7वीं दृष्टि से देखे जा रहे हैं।'
      : 'दृष्टि नियम: पराशरी परंपरा अनुसार राहु-केतु 5वीं, 7वीं व 9वीं दृष्टि से देखे जा रहे हैं।';
  const rahuKetuRuleNoteEn =
    rkTradition === 'seventh_only'
      ? 'Aspect rule: Rahu & Ketu use 7th-only aspect.'
      : 'Aspect rule: Parashari 5th, 7th, and 9th aspects enabled for Rahu & Ketu.';

  // Conjunctions with exact orbs
  const conjunctionItems = (planet.conjunctionIds ?? [])
    .map((cid) => kundli.planets.find((p) => p.id === cid))
    .filter((p): p is PlanetPosition => Boolean(p))
    .map((other) => {
      const orbDeg = Number(getAngularOrb(planet.longitude, other.longitude).toFixed(2));
      const desc = describeConjunctionPair(planet, other, orbDeg);
      return {
        other,
        orbDeg,
        orbFormatted: formatDegMinSec(orbDeg),
        isTight: orbDeg <= 5,
        effectHi: desc.hi,
        effectEn: desc.en,
      };
    });

  // House effects
  const placedHouse = kundli.houses[planet.house - 1] ?? null;
  const lordshipHouses = planet.lordshipHouses
    .map((hNum) => kundli.houses[hNum - 1])
    .filter((h): h is HouseAnalysis => Boolean(h));

  const placementAnalysisHi = `${planet.nameHi} लग्न कुंडली के ${planet.house}वें भाव (${rashiMeta.nameHi} राशि, ${dignityHi}) में स्थित हैं${
    chalitShifted ? ` (चलित चक्र में यह ${planet.bhavaChalitHouse}वें भाव का फल भी स्पर्श करते हैं)` : ''
  }। इससे जीवन में ${placedHouse?.lifeAreasHi?.join(', ') ?? ''} से जुड़े अनुभव सीधे ${planet.nameHi} की प्रकृति से जुड़ते हैं।`;

  const placementAnalysisEn = `${planet.nameEn} occupies House ${planet.house} (${rashiEn}, ${dignityEn})${
    chalitShifted ? ` and shifts to House ${planet.bhavaChalitHouse} in Bhava Chalit` : ''
  }, directly infusing ${placedHouse?.lifeAreasEn?.join(', ') ?? HOUSE_SHORT_EN[planet.house]} with ${planet.nameEn}'s qualities.`;

  const lordshipAnalysisHi =
    lordshipHouses.length > 0
      ? `${planet.nameHi} कुंडली में भाव ${planet.lordshipHouses.join(' व ')} के स्वामी (${planet.functionalNature}) हैं। इन भावों के परिणाम स्वयं ${planet.house}वें भाव (${rashiMeta.nameHi}) के माध्यम से प्रकट होते हैं।`
      : `${planet.nameHi} छाया ग्रह होने से किसी स्वतंत्र राशि के मुख्य स्वामी नहीं हैं, अतः यह अपनी राशि (${rashiMeta.nameHi}) के स्वामी ${dispositor?.nameHi ?? ''} व युति ग्रहों के प्रतिनिधि बनकर फल देते हैं।`;

  const lordshipAnalysisEn =
    lordshipHouses.length > 0
      ? `${planet.nameEn} rules House(s) ${planet.lordshipHouses.join(' & ')} (${planet.functionalNatureEn ?? planet.functionalNature}), linking their life outcomes into House ${planet.house} (${rashiEn}).`
      : `As a lunar node, ${planet.nameEn} channels results through sign lord ${dispositor?.nameEn ?? ''} and its placed House ${planet.house}.`;

  // Dasha section
  const ownMahadasha = kundli.mahadashas.find((m) => m.lordId === planet.id) ?? null;
  const isActiveMd = kundli.currentMahadasha?.lordId === planet.id;
  const isActiveAd = kundli.currentAntardasha?.lordId === planet.id;
  const dashaInsight = ownMahadasha ? getKundliSpecificDashaReading(kundli, ownMahadasha, isActiveMd ? kundli.currentAntardasha : null) : null;

  let remainingHi = '—';
  let remainingEn = '—';
  let statusHi = 'आगामी / संभावित चक्र';
  let statusEn = 'Scheduled Period';
  if (ownMahadasha) {
    const endMs = ownMahadasha.endMs ?? Date.parse(`${ownMahadasha.endDate}T23:59:59Z`);
    const startMs = ownMahadasha.startMs ?? Date.parse(`${ownMahadasha.startDate}T00:00:00Z`);
    if (isActiveMd) {
      statusHi = 'वर्तमान सक्रिय महादशा';
      statusEn = 'Currently Active Mahadasha';
      remainingHi = formatRemainingDuration(endMs, nowMs, false);
      remainingEn = formatRemainingDuration(endMs, nowMs, true);
    } else if (nowMs > endMs) {
      statusHi = 'पूर्ण हो चुकी महादशा';
      statusEn = 'Completed Mahadasha';
      remainingHi = '0 दिन (पूर्ण)';
      remainingEn = 'Completed';
    } else if (nowMs < startMs) {
      statusHi = 'आगामी महादशा';
      statusEn = 'Upcoming Mahadasha';
      remainingHi = formatRemainingDuration(startMs, nowMs, false) + ' में प्रारंभ';
      remainingEn = 'Starts in ' + formatRemainingDuration(startMs, nowMs, true);
    }
  }

  // Detailed 8-Domain Interpretation (strictly derived from calculated facts)
  const domains: GrahaDeepProfile['detailedInterpretation']['domains'] = [
    {
      id: 'personality',
      titleHi: 'व्यक्तित्व एवं व्यवहार',
      titleEn: 'Personality & Behaviour',
      factBasisHi: `${planet.nameHi} · भाव ${planet.house} (${rashiMeta.nameHi}) · ${planet.avasthas?.baladiHi ?? ''}`,
      factBasisEn: `${planet.nameEn} · H${planet.house} (${rashiEn}) · ${planet.avasthas?.baladiEn ?? ''}`,
      interpretationHi: `${planet.nameHi} की ${dignityHi} स्थिति व ${nakMeta.nameHi} नक्षत्र प्रभाव आपके स्वभाव में ${knowledge.karakatvasHi[0]} के प्रति सजगता लाता है।`,
      interpretationEn: `${planet.nameEn} in ${dignityEn} and ${nakEn} Nakshatra colors your temperament around ${knowledge.karakatvasEn[0].toLowerCase()}.`,
    },
    {
      id: 'career',
      titleHi: 'करियर एवं आजीविका',
      titleEn: 'Career & Profession',
      factBasisHi: `दशमेश संबंध व स्वामित्व: भाव ${planet.lordshipHouses.join(', ') || planet.house}`,
      factBasisEn: `Career alignment · H${planet.house} & Lordship(s) ${planet.lordshipHouses.join(', ') || 'Node'}`,
      interpretationHi: `कार्यक्षेत्र में ${knowledge.careerTagHi} जैसे क्षेत्रों में ${planet.nameHi} विशेष भूमिका निभाते हैं${shadbala && shadbala.strengthRatio >= 1 ? ' और प्रबल बल के कारण नेतृत्व दिलाते हैं।' : ' और निरंतर अभ्यास से स्थिर पहचान बनाते हैं।'}`,
      interpretationEn: `Professionally, ${planet.nameEn} supports fields such as ${knowledge.careerTagEn.toLowerCase()}, ${shadbala && shadbala.strengthRatio >= 1 ? 'backing strong authority.' : 'rewarding steady mastery.'}`,
    },
    {
      id: 'education',
      titleHi: 'शिक्षा एवं बौद्धिक क्षमता',
      titleEn: 'Education & Intellect',
      factBasisHi: `${nakMeta.nameHi} नक्षत्र (चरण ${planet.pada}) · स्वामी ${nakMeta.lordHi}`,
      factBasisEn: `${nakEn} Nakshatra (Pada ${planet.pada}) · Lord ${nakLordEn}`,
      interpretationHi: `${nakMeta.nameHi} नक्षत्र व ${planet.house}वें भाव के माध्यम से सीखने की शैली विश्लेषणात्मक व व्यावहारिक रहती है।`,
      interpretationEn: `Through ${nakEn} and House ${planet.house}, learning flourishes with structured curiosity and practical application.`,
    },
    {
      id: 'wealth',
      titleHi: 'धन एवं आर्थिक स्थिति',
      titleEn: 'Wealth & Assets',
      factBasisHi: `स्थिति: भाव ${planet.house} · नवांश (D9): ${planet.navamsaRashiNameHi}`,
      factBasisEn: `D1 H${planet.house} · D9 ${d9RashiEn} (H${planet.navamsaHouse})`,
      interpretationHi: `${planet.isMoolTrikona || ['उच्च', 'मूलत्रिकोण', 'स्वराशि'].includes(dignityHi) ? 'मजबूत ग्रह स्थिति संचित धन और संपत्ति निर्माण में सहायक है।' : 'आर्थिक निर्णय सोच-समझकर व दीर्घकालिक दृष्टि से लेना सर्वोत्तम रहता है।'}`,
      interpretationEn: `${['उच्च', 'मूलत्रिकोण', 'स्वराशि'].includes(dignityHi) ? 'Strong planetary dignity provides solid support for sustainable wealth building.' : 'Measured planning and long-term compounding maximize financial security.'}`,
    },
    {
      id: 'marriage',
      titleHi: 'विवाह एवं संबंध',
      titleEn: 'Marriage & Relationships',
      factBasisHi: `नवांश (D9) में ${planet.navamsaRashiNameHi} (${planet.navamsaHouse}वाँ भाव)`,
      factBasisEn: `Navamsha (D9): ${d9RashiEn} in D9 H${planet.navamsaHouse}`,
      interpretationHi: `नवांश स्थिति बताती है कि संबंधों में संवाद, विश्वास और पारस्परिक सम्मान ${planet.nameHi} की दशा में प्रमुख विषय रहेंगे।`,
      interpretationEn: `Navamsha placement highlights mutual respect, dialogue, and shared values during ${planet.nameEn} periods.`,
    },
    {
      id: 'family',
      titleHi: 'परिवार एवं संतान',
      titleEn: 'Family & Children',
      factBasisHi: `राशि स्वामी ${rashiMeta.lordHi} (भाव ${dispositor?.house ?? '—'})`,
      factBasisEn: `Dispositor ${rashiLordEn} in H${dispositor?.house ?? '—'}`,
      interpretationHi: `पारिवारिक जिम्मेदारियों और बुजुर्गों के साथ तालमेल में ${planet.nameHi} धैर्य व स्नेह का संदेश देते हैं।`,
      interpretationEn: `Family dynamics benefit from patience, clarity, and honoring elders connected to House ${planet.house}.`,
    },
    {
      id: 'health',
      titleHi: 'स्वास्थ्य एवं जीवन ऊर्जा',
      titleEn: 'Health & Vitality',
      factBasisHi: `दृष्टि व युति संतुलन · ${planet.avasthas?.deeptadiHi ?? ''}`,
      factBasisEn: `Aspects & Conjunctions · ${planet.avasthas?.deeptadiEn ?? ''}`,
      interpretationHi: `पारंपरिक ज्योतिष में ${knowledge.healthTagHi} पर ध्यान देना तथा संतुलित दिनचर्या रखना उत्तम माना गया है। (यह चिकित्सा परामर्श का विकल्प नहीं है।)`,
      interpretationEn: `Traditional wellness indicators relate to ${knowledge.healthTagEn.toLowerCase()}. Maintain balanced habits (non-medical astrological insight).`,
    },
    {
      id: 'spirituality',
      titleHi: 'अध्यात्म एवं मानसिक शांति',
      titleEn: 'Spirituality & Mindset',
      factBasisHi: `अवस्था: ${planet.avasthas?.jagradadiHi ?? ''}`,
      factBasisEn: `State: ${planet.avasthas?.jagradadiEn ?? ''}`,
      interpretationHi: `${knowledge.spiritTagHi} अपनाने से ${planet.nameHi} की सकारात्मक ऊर्जा जीवन में स्पष्टता व शांति लाती है।`,
      interpretationEn: `Cultivating ${knowledge.spiritTagEn.toLowerCase()} harmonizes ${planet.nameEn}'s deepest potential.`,
    },
  ];

  const keyHighlightsHi = [
    `${rashiMeta.nameHi} राशि (${planet.degreeFormatted}) · ${planet.house}वाँ भाव`,
    `${nakMeta.nameHi} नक्षत्र (चरण ${planet.pada}) · स्वामी ${nakMeta.lordHi}`,
    `स्थिति: ${dignityHi}${planet.isRetrograde ? ' · वक्री' : ''}${planet.isCombust ? ' · अस्त' : ''}`,
    shadbala
      ? `षड्बल: ${shadbala.totalRupas} रूप (${shadbala.strengthRatio}x · ${shadbala.statusHi})`
      : `डिस्पॉज़िटर ${dispositor?.nameHi ?? ''} (${dispositor?.house ?? ''}वाँ भाव)`,
  ];

  const keyHighlightsEn = [
    `${rashiEn} (${planet.degreeFormatted}) · House ${planet.house}`,
    `${nakEn} Nakshatra (Pada ${planet.pada}) · Lord ${nakLordEn}`,
    `Dignity: ${dignityEn}${planet.isRetrograde ? ' · Retrograde' : ''}${planet.isCombust ? ' · Combust' : ''}`,
    shadbala
      ? `Shadbala: ${shadbala.totalRupas} Rupas (${shadbala.strengthRatio}x)`
      : `Dispositor: ${dispositor?.nameEn ?? ''} (H${dispositor?.house ?? ''})`,
  ];

  return {
    planet,
    vargaContext,
    shadbala,
    dispositor,
    overview: {
      karakatvasHi: knowledge.karakatvasHi,
      karakatvasEn: knowledge.karakatvasEn,
      summaryHi: `${knowledge.roleHi} इस कुंडली में ${planet.nameHi} ${planet.functionalNature} भूमिका निभाते हुए ${planet.house}वें भाव (${rashiMeta.nameHi}) में ${dignityHi} अवस्था में स्थित हैं।`,
      summaryEn: `${knowledge.roleEn} In this chart, ${planet.nameEn} serves as ${planet.functionalNatureEn ?? planet.functionalNature} from House ${planet.house} (${rashiEn}, ${dignityEn}).`,
      keyHighlightsHi,
      keyHighlightsEn,
    },
    position: {
      rashiHi: rashiMeta.nameHi,
      rashiEn,
      degreeFormatted: planet.degreeFormatted,
      nakshatraHi: nakMeta.nameHi,
      nakshatraEn: nakEn,
      pada: planet.pada,
      nakshatraLordHi: nakMeta.lordHi,
      nakshatraLordEn: nakLordEn,
      nakshatraDeityHi: nakMeta.deityHi,
      nakshatraDeityEn: nakMeta.deityEn,
      d1House: planet.house,
      chalitHouse: planet.bhavaChalitHouse,
      chalitShifted,
      d9RashiHi: planet.navamsaRashiNameHi,
      d9RashiEn,
      d9House: planet.navamsaHouse,
      rashiLordHi: rashiMeta.lordHi,
      rashiLordEn,
      dispositorNoteHi,
      dispositorNoteEn,
      motionNoteHi: motionPartsHi.join(' · '),
      motionNoteEn: motionPartsEn.join(' · '),
    },
    strength: {
      dignityHi,
      dignityEn,
      isMoolTrikona: Boolean(planet.isMoolTrikona || planet.dignity === 'मूलत्रिकोण'),
      avasthas: planet.avasthas ?? null,
      shadbalaRow: shadbala,
      strengthMeaningHi,
      strengthMeaningEn,
      ishtaKashtaNoteHi,
      ishtaKashtaNoteEn,
    },
    aspects: {
      aspectsToDetails,
      aspectsFromPlanets,
      mutualAspects,
      rahuKetuRuleNoteHi,
      rahuKetuRuleNoteEn,
      summaryHi: `${planet.nameHi} अपनी ${planet.house}वीं स्थिति से भाव ${planet.aspectsToHouses.join(', ')} पर पूर्ण दृष्टि डालते हैं।${
        aspectsFromPlanets.length > 0
          ? ` इस ग्रह पर ${aspectsFromPlanets.map((a) => a.planet.nameHi).join(', ')} की दृष्टि पड़ रही है।`
          : ' इस ग्रह पर किसी अन्य ग्रह की सीधी पूर्ण दृष्टि नहीं है।'
      }`,
      summaryEn: `${planet.nameEn} casts full aspect onto House(s) ${planet.aspectsToHouses.join(', ')}.${
        aspectsFromPlanets.length > 0
          ? ` It receives aspects from ${aspectsFromPlanets.map((a) => a.planet.nameEn).join(', ')}.`
          : ' No other planet casts a direct full aspect upon it.'
      }`,
    },
    conjunctions: {
      items: conjunctionItems,
      summaryHi:
        conjunctionItems.length > 0
          ? `${planet.nameHi} के साथ ${conjunctionItems.map((c) => `${c.other.nameHi} (${c.orbFormatted})`).join(', ')} युति में हैं।`
          : `${planet.nameHi} अपनी राशि (${rashiMeta.nameHi}) में अकेले विराजमान हैं (कोई ग्रह युति नहीं)।`,
      summaryEn:
        conjunctionItems.length > 0
          ? `${planet.nameEn} is conjunct ${conjunctionItems.map((c) => `${c.other.nameEn} (${c.orbFormatted})`).join(', ')}.`
          : `${planet.nameEn} occupies ${rashiEn} alone without any planetary conjunction.`,
    },
    houseEffects: {
      placedHouse,
      lordshipHouses,
      placementAnalysisHi,
      placementAnalysisEn,
      lordshipAnalysisHi,
      lordshipAnalysisEn,
      signFlavorHi: `${rashiMeta.nameHi} (${rashiMeta.tatva} तत्व, ${rashiMeta.nature} स्वभाव) राशि ${planet.nameHi} की अभिव्यक्ति को ${rashiMeta.tatva === 'अग्नि' ? 'तेजस्वी व निर्णायक' : rashiMeta.tatva === 'पृथ्वी' ? 'व्यावहारिक व स्थायी' : rashiMeta.tatva === 'वायु' ? 'बौद्धिक व संवादात्मक' : 'संवेदनशील व गहन'} बनाती है।`,
      signFlavorEn: `${rashiEn} (${rashiMeta.nameEn}) gives ${planet.nameEn} an elemental tone shaped by ${rashiMeta.tatva === 'अग्नि' ? 'dynamic fire' : rashiMeta.tatva === 'पृथ्वी' ? 'grounded earth' : rashiMeta.tatva === 'वायु' ? 'analytical air' : 'intuitive water'} energy.`,
    },
    dashaEffects: {
      ownMahadasha,
      statusHi,
      statusEn,
      remainingHi,
      remainingEn,
      isActiveMd,
      isActiveAd,
      dashaReadingHi: dashaInsight?.readingHi ?? `${planet.nameHi} की दशा-अंतर्दशा में भाव ${planet.house} से जुड़े विषय प्रमुख रहते हैं।`,
      dashaReadingEn: dashaInsight?.readingEn ?? `${planet.nameEn} periods activate House ${planet.house} themes.`,
    },
    detailedInterpretation: { domains },
  };
}
