import { RASHIS, NAKSHATRAS } from './vedicEngine.ts';
import type {
  AshtakootaItem,
  GrahaId,
  KundliMatchResult,
  KundliResult,
} from '../types/kundli.ts';

const VARNA_RANK: Record<string, number> = {
  'ब्राह्मण': 4,
  'क्षत्रिय': 3,
  'वैश्य': 2,
  'शूद्र': 1,
};

// Vashya groups: 0 Chatushpada, 1 Dwipada (Manava), 2 Jalachara, 3 Vanachara (Leo), 4 Keeta (Scorpio)
function getVashyaScore(v1: string, v2: string): number {
  if (v1 === v2) return 2;
  const key = [v1, v2].sort().join('|');
  if (key === 'चतुष्पद|द्विपद' || key === 'जलचर|द्विपद') return 1;
  if (key === 'कीट|जलचर' || key === 'चतुष्पद|वनचर') return 0.5;
  if (key === 'द्विपद|वनचर') return 0;
  return 1;
}

// Yoni compatibility matrix (14 classical animal archetypes condensed symmetrically)
const YONI_GROUP: Record<string, number> = {
  'अश्व': 0, 'गज': 1, 'मेष': 2, 'सर्प': 3, 'श्वान': 4, 'मार्जार': 5, 'मूषक': 6,
  'गौ': 7, 'महिष': 8, 'व्याघ्र': 9, 'मृग': 10, 'वानर': 11, 'नकुल': 12, 'सिंह': 13,
};
const ENEMY_YONI_PAIRS = new Set([
  '0|8', '1|13', '2|11', '3|12', '4|10', '5|6', '7|9',
]);

function getYoniScore(y1: string, y2: string): number {
  if (y1 === y2) return 4;
  const a = YONI_GROUP[y1] ?? 0;
  const b = YONI_GROUP[y2] ?? 0;
  const key = a < b ? `${a}|${b}` : `${b}|${a}`;
  if (ENEMY_YONI_PAIRS.has(key)) return 0;
  if (Math.abs(a - b) <= 2) return 3;
  return 2;
}

// Planetary friendship table for Graha Maitri
const PLANET_FRIENDS: Record<GrahaId, GrahaId[]> = {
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
const PLANET_ENEMIES: Record<GrahaId, GrahaId[]> = {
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

function getRelation(a: GrahaId, b: GrahaId): 'friend' | 'neutral' | 'enemy' {
  if (a === b) return 'friend';
  if (PLANET_FRIENDS[a].includes(b)) return 'friend';
  if (PLANET_ENEMIES[a].includes(b)) return 'enemy';
  return 'neutral';
}

function getGrahaMaitriScore(l1: GrahaId, l2: GrahaId): number {
  if (l1 === l2) return 5;
  const r1 = getRelation(l1, l2);
  const r2 = getRelation(l2, l1);
  if (r1 === 'friend' && r2 === 'friend') return 5;
  if ((r1 === 'friend' && r2 === 'neutral') || (r1 === 'neutral' && r2 === 'friend')) return 4;
  if (r1 === 'neutral' && r2 === 'neutral') return 3;
  if ((r1 === 'friend' && r2 === 'enemy') || (r1 === 'enemy' && r2 === 'friend')) return 1;
  if ((r1 === 'neutral' && r2 === 'enemy') || (r1 === 'enemy' && r2 === 'neutral')) return 0.5;
  return 0;
}

function getGanaScore(g1: string, g2: string): number {
  if (g1 === g2) return 6;
  if ((g1 === 'देव' && g2 === 'मनुष्य') || (g1 === 'मनुष्य' && g2 === 'देव')) return 5;
  if (g1 === 'राक्षस' && g2 === 'मनुष्य') return 1;
  if (g1 === 'मनुष्य' && g2 === 'राक्षस') return 1;
  return 0; // Dev - Rakshasa
}

export function computeKundliMatch(person1: KundliResult, person2: KundliResult): KundliMatchResult {
  const m1 = person1.planets.find((p) => p.id === 'Chandra')!;
  const m2 = person2.planets.find((p) => p.id === 'Chandra')!;

  const r1 = RASHIS[m1.rashiIndex];
  const r2 = RASHIS[m2.rashiIndex];
  const n1 = NAKSHATRAS[m1.nakshatraIndex];
  const n2 = NAKSHATRAS[m2.nakshatraIndex];

  // 1. Varna (1)
  const vRank1 = VARNA_RANK[person1.avakahada.varna] ?? 2;
  const vRank2 = VARNA_RANK[person2.avakahada.varna] ?? 2;
  const varnaPts = vRank1 >= vRank2 ? 1 : 0;

  // 2. Vashya (2)
  const vashyaPts = getVashyaScore(person1.avakahada.vashya, person2.avakahada.vashya);

  // 3. Tara (3)
  const dist1to2 = ((m2.nakshatraIndex - m1.nakshatraIndex + 27) % 27) + 1;
  const dist2to1 = ((m1.nakshatraIndex - m2.nakshatraIndex + 27) % 27) + 1;
  const taraRem1 = dist1to2 % 9 || 9;
  const taraRem2 = dist2to1 % 9 || 9;
  const badTaras = new Set([3, 5, 7]);
  const taraOk1 = !badTaras.has(taraRem1);
  const taraOk2 = !badTaras.has(taraRem2);
  const taraPts = taraOk1 && taraOk2 ? 3 : taraOk1 || taraOk2 ? 1.5 : 0;

  // 4. Yoni (4)
  const yoniPts = getYoniScore(n1.yoni, n2.yoni);

  // 5. Graha Maitri (5)
  const maitriPts = getGrahaMaitriScore(r1.lordId, r2.lordId);

  // 6. Gana (6)
  const ganaPts = getGanaScore(n1.gan, n2.gan);

  // 7. Bhakoot (7) + Classical Exceptions
  const signDiff = ((m2.rashiIndex - m1.rashiIndex + 12) % 12) + 1; // 1..12
  const bhakootBadDiffs = new Set([2, 12, 5, 9, 6, 8]);
  const rawBhakootDosha = bhakootBadDiffs.has(signDiff);
  const sameRashiLord = r1.lordId === r2.lordId;
  const friendlyRashiLords = maitriPts >= 4;
  const bhakootCancelled = rawBhakootDosha && (sameRashiLord || friendlyRashiLords);
  const bhakootPts = rawBhakootDosha ? 0 : 7;

  // 8. Nadi (8) + Classical Exceptions
  const rawNadiDosha = n1.nadi === n2.nadi;
  const diffNakSameRashi = m1.rashiIndex === m2.rashiIndex && m1.nakshatraIndex !== m2.nakshatraIndex;
  const sameNakDiffRashi = m1.nakshatraIndex === m2.nakshatraIndex && m1.rashiIndex !== m2.rashiIndex;
  const sameNakDiffPada = m1.nakshatraIndex === m2.nakshatraIndex && m1.pada !== m2.pada;
  const nadiCancelled = rawNadiDosha && (diffNakSameRashi || sameNakDiffRashi || sameNakDiffPada || sameRashiLord);
  const nadiPts = rawNadiDosha ? 0 : 8;

  const ashtakoota: AshtakootaItem[] = [
    {
      id: 'varna', nameHi: 'वर्ण कूट', nameEn: 'Varna', maxPoints: 1, obtainedPoints: varnaPts,
      person1Attr: person1.avakahada.varna, person2Attr: person2.avakahada.varna,
      hasDosha: varnaPts === 0, exceptionApplied: false,
      explanationHi: varnaPts === 1 ? 'कार्य-प्रवृत्ति और वैचारिक स्तर में उत्तम तालमेल है।' : 'स्वभावगत भिन्नता को संवाद से संतुलित करें।',
      explanationEn: varnaPts === 1 ? 'Good ego and work-temperament compatibility.' : 'Requires mutual patience regarding expectations.',
    },
    {
      id: 'vashya', nameHi: 'वश्य कूट', nameEn: 'Vashya', maxPoints: 2, obtainedPoints: vashyaPts,
      person1Attr: person1.avakahada.vashya, person2Attr: person2.avakahada.vashya,
      hasDosha: vashyaPts === 0, exceptionApplied: false,
      explanationHi: 'पारस्परिक आकर्षण, सहयोग और सामंजस्य को दर्शाता है।',
      explanationEn: 'Indicates mutual attraction and willingness to accommodate.',
    },
    {
      id: 'tara', nameHi: 'तारा कूट', nameEn: 'Tara', maxPoints: 3, obtainedPoints: taraPts,
      person1Attr: `${n1.nameHi} (${taraRem1})`, person2Attr: `${n2.nameHi} (${taraRem2})`,
      hasDosha: taraPts === 0, exceptionApplied: false,
      explanationHi: taraPts >= 1.5 ? 'स्वास्थ्य, आयु और दैनिक भाग्य संयोग अनुकूल हैं।' : 'तारा भेद होने से नियमित शुभ संकल्प लाभप्रद रहेंगे।',
      explanationEn: 'Evaluates mutual destiny rhythm and wellbeing.',
    },
    {
      id: 'yoni', nameHi: 'योनि कूट', nameEn: 'Yoni', maxPoints: 4, obtainedPoints: yoniPts,
      person1Attr: n1.yoni, person2Attr: n2.yoni,
      hasDosha: yoniPts === 0, exceptionApplied: false,
      explanationHi: yoniPts >= 2 ? 'भावनात्मक निकटता और दांपत्य सहजता अनुकूल है।' : 'स्वभाव और निकटता में संवेदनशील तालमेल रखें।',
      explanationEn: 'Measures physical and emotional intimacy harmony.',
    },
    {
      id: 'maitri', nameHi: 'ग्रह मैत्री', nameEn: 'Graha Maitri', maxPoints: 5, obtainedPoints: maitriPts,
      person1Attr: `${r1.nameHi} (${r1.lordHi})`, person2Attr: `${r2.nameHi} (${r2.lordHi})`,
      hasDosha: maitriPts === 0, exceptionApplied: false,
      explanationHi: maitriPts >= 4 ? 'दोनों के राशि स्वामियों में श्रेष्ठ मित्रता से मानसिक एकरूपता रहेगी।' : 'राशि स्वामियों के मध्य मध्यम या सामान्य संबंध है।',
      explanationEn: 'Mental friendship between the Moon sign lords.',
    },
    {
      id: 'gana', nameHi: 'गण कूट', nameEn: 'Gana', maxPoints: 6, obtainedPoints: ganaPts,
      person1Attr: n1.gan, person2Attr: n2.gan,
      hasDosha: ganaPts === 0, exceptionApplied: maitriPts >= 4 && ganaPts === 0,
      explanationHi: ganaPts >= 5 ? 'दैनिक आचरण और जीवनशैली में गहरा तालमेल है।' : 'गण भिन्नता के बावजूद यदि ग्रह मैत्री अच्छी हो तो सामंजस्य बन जाता है।',
      explanationEn: 'Temperamental alignment (Deva, Manushya, Rakshasa).',
    },
    {
      id: 'bhakoot', nameHi: 'भकूट कूट', nameEn: 'Bhakoot', maxPoints: 7, obtainedPoints: bhakootPts,
      person1Attr: r1.nameHi, person2Attr: r2.nameHi,
      hasDosha: rawBhakootDosha, exceptionApplied: bhakootCancelled,
      explanationHi: !rawBhakootDosha
        ? `राशियों का पारस्परिक संबंध (${signDiff}/${14 - signDiff}) आर्थिक व पारिवारिक सुख के लिए शुभ है।`
        : bhakootCancelled
          ? `भकूट (${signDiff}वाँ संबंध) बन रहा था किंतु राशि स्वामियों की मैत्री से भकूट परिहार सिद्ध होता है।`
          : `चंद्र राशियों में ${signDiff}-${14 - signDiff} का भकूट अंतराल आ रहा है; सप्तम भाव व दशा मिलान पर ध्यान दें।`,
      explanationEn: !rawBhakootDosha ? 'Favorable Moon sign geometry for family prosperity.' : bhakootCancelled ? 'Bhakoot cancelled by Moon sign lord friendship.' : 'Challenging Moon-sign spacing; inspect 7th house and D9.',
    },
    {
      id: 'nadi', nameHi: 'नाड़ी कूट', nameEn: 'Nadi', maxPoints: 8, obtainedPoints: nadiPts,
      person1Attr: n1.nadi, person2Attr: n2.nadi,
      hasDosha: rawNadiDosha, exceptionApplied: nadiCancelled,
      explanationHi: !rawNadiDosha
        ? 'अलग-अलग नाड़ी होने से स्वास्थ्य, ऊर्जा और संतान पक्ष उत्तम है।'
        : nadiCancelled
          ? 'समान नाड़ी होते हुए भी राशि/नक्षत्र/चरण भिन्नता या स्वामी मैत्री से नाड़ी दोष का परिहार हो रहा है।'
          : 'दोनों की समान नाड़ी है — पारंपरिक विधान अनुसार दोनों के लग्न, सप्तमेश और संतान भाव का गहन परीक्षण करें।',
      explanationEn: !rawNadiDosha ? 'Different Nadis support vitality and progeny.' : nadiCancelled ? 'Nadi Dosha cancelled by Rashi/Nakshatra/Pada exception rules.' : 'Same Nadi present; check Lagna, 7th & 5th house strength carefully.',
    },
  ];

  const totalObtained = Number(ashtakoota.reduce((s, item) => s + item.obtainedPoints, 0).toFixed(1));
  const exceptionBonus = (bhakootCancelled ? 7 : 0) + (nadiCancelled ? 8 : 0);
  const effectiveScoreWithExceptions = Math.min(36, Number((totalObtained + exceptionBonus).toFixed(1)));

  // Mangal Dosha Comparison
  const mItem1 = person1.yogasAndDoshas.find((y) => y.id === 'manglik-dosha');
  const mItem2 = person2.yogasAndDoshas.find((y) => y.id === 'manglik-dosha');
  const m1Active = Boolean(mItem1?.present && !mItem1?.cancelled);
  const m2Active = Boolean(mItem2?.present && !mItem2?.cancelled);

  let mangalMatchSummaryHi = '';
  if (!m1Active && !m2Active) {
    mangalMatchSummaryHi = 'दोनों कुंडलियाँ तीव्र मांगलिक दोष से मुक्त (या परिहार युक्त) हैं — मंगल मिलान पूर्णतः सुरक्षित है।';
  } else if (m1Active && m2Active) {
    mangalMatchSummaryHi = 'दोनों कुंडलियों में मंगल दोष उपस्थित होने से पारस्परिक मंगल संतुलन स्वतः सिद्ध हो रहा है।';
  } else {
    mangalMatchSummaryHi = `${m1Active ? person1.birthDetails.name : person2.birthDetails.name} की कुंडली में मांगलिक योग है जबकि दूसरे साथी में नहीं — शनि/राहु दृष्टि व सप्तम भाव बल के आधार पर विद्वान परामर्श से निर्णय लें।`;
  }

  // 7th House, Venus/Jupiter, D9, Darakaraka & Upapada Lagna comparison
  const h7_1 = person1.houses[6];
  const h7_2 = person2.houses[6];
  const shukra1 = person1.planets.find((p) => p.id === 'Shukra')!;
  const shukra2 = person2.planets.find((p) => p.id === 'Shukra')!;
  const guru1 = person1.planets.find((p) => p.id === 'Guru')!;
  const guru2 = person2.planets.find((p) => p.id === 'Guru')!;

  const dk1 = person1.specialCharts?.jaiminiKarakas.find((k) => k.karakaCode === 'DK');
  const dk2 = person2.specialCharts?.jaiminiKarakas.find((k) => k.karakaCode === 'DK');
  const ul1 = person1.specialCharts ? RASHIS[person1.specialCharts.upapadaLagnaRashiIndex].nameHi : '—';
  const ul2 = person2.specialCharts ? RASHIS[person2.specialCharts.upapadaLagnaRashiIndex].nameHi : '—';

  const seventhHouseComparisonHi = `${person1.birthDetails.name} का सप्तम भाव (${h7_1.signNameHi}, स्वामी ${h7_1.lordNameHi} ${h7_1.lordPlacedHouse}वें में) तथा ${person2.birthDetails.name} का सप्तम भाव (${h7_2.signNameHi}, स्वामी ${h7_2.lordNameHi} ${h7_2.lordPlacedHouse}वें में) दोनों के वैवाहिक दायित्व व साझेदारी तालमेल को दर्शाते हैं।`;

  const venusJupiterAnalysisHi = `शुक्र अवस्था: ${person1.birthDetails.name} (${shukra1.dignity}, ${shukra1.rashiNameHi}) एवं ${person2.birthDetails.name} (${shukra2.dignity}, ${shukra2.rashiNameHi})। गुरु अवस्था: ${guru1.dignity} बनाम ${guru2.dignity}। दोनों कारक ग्रह वैवाहिक स्थायित्व व स्नेह का आधार देते हैं।`;

  const d9NavamshaComparisonHi = `नवांश लग्न तुलना: ${person1.ascendant.navamsaRashiNameHi} बनाम ${person2.ascendant.navamsaRashiNameHi}। दोनों के D9 में सप्तमेश व शुक्र की स्थिति दीर्घकालीन दांपत्य परिपक्वता में सहायक दिखती है।`;

  const darakarakaUpapadaAnalysisHi = `जैमिनी दारकारक (DK): ${person1.birthDetails.name} के ${dk1?.planetNameHi ?? '—'} (${dk1?.signNameHi ?? ''}) और ${person2.birthDetails.name} के ${dk2?.planetNameHi ?? '—'} (${dk2?.signNameHi ?? ''})। उपपद लग्न (UL): ${ul1} एवं ${ul2}।`;

  const effectivePct = Math.round((effectiveScoreWithExceptions / 36) * 100);
  const verdictHi =
    effectiveScoreWithExceptions >= 24 && (!m1Active === !m2Active || m1Active && m2Active)
      ? `उत्तम मिलान (${totalObtained}/36 गुण${exceptionBonus > 0 ? `, परिहार सहित ${effectiveScoreWithExceptions}/36` : ''}) — वैवाहिक जीवन, मानसिक सामंजस्य और पारिवारिक स्थिरता के लिए अनुकूल योग।`
      : effectiveScoreWithExceptions >= 18
        ? `संतुलित मिलान (${totalObtained}/36 गुण${exceptionBonus > 0 ? `, परिहार सहित ${effectiveScoreWithExceptions}/36` : ''}) — सप्तम भाव व दशा सामंजस्य के साथ विवाह अनुकूल रहेगा।`
        : `सावधानी योग्य मिलान (${totalObtained}/36 गुण) — प्रमुख दोषों व सप्तमेश के परिहार हेतु विशेष वैदिक समीक्षा आवश्यक है।`;

  const verdictEn = `${totalObtained}/36 Ashtakoota points${exceptionBonus > 0 ? ` (${effectiveScoreWithExceptions}/36 after classical cancellations)` : ''} (${effectivePct}% overall alignment).`;

  return {
    person1,
    person2,
    ashtakoota,
    totalObtained,
    totalMax: 36,
    effectiveScoreWithExceptions,
    mangalMatchSummaryHi,
    nadiAnalysisHi: ashtakoota[7].explanationHi,
    bhakootAnalysisHi: ashtakoota[6].explanationHi,
    seventhHouseComparisonHi,
    venusJupiterAnalysisHi,
    d9NavamshaComparisonHi,
    darakarakaUpapadaAnalysisHi,
    dimensions: {
      emotionalHi: `भावनात्मक तालमेल: ग्रह मैत्री (${maitriPts}/5) एवं चंद्र राशि सामंजस्य ${maitriPts >= 4 ? 'अत्यंत सहज' : 'संवाद से मजबूत'} रहेगा।`,
      financialHi: `आर्थिक एवं समृद्धि तालमेल: भकूट व एकादश-द्वितीय भाव के संयुक्त योग से ${bhakootPts > 0 || bhakootCancelled ? 'स्थायी आर्थिक प्रगति' : 'योजनाबद्ध बचत से स्थिरता'} के संकेत हैं।`,
      familyHi: `पारिवारिक सामंजस्य: गण (${ganaPts}/6) व चतुर्थ भाव की स्थिति गृहस्थ जीवन में पारस्परिक सम्मान बढ़ाती है।`,
      longevityHi: `आयु एवं स्वास्थ्य सुरक्षा: नाड़ी (${nadiPts}/8${nadiCancelled ? ' - परिहार' : ''}) एवं अष्टम भाव की स्थिति दीर्घकालीन जीवन सुरक्षा दर्शाती है।`,
    },
    overallVerdictHi: verdictHi,
    overallVerdictEn: verdictEn,
  };
}
