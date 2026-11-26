import { RASHIS } from './vedicEngine';
import type {
  AvoidGemstoneInfo,
  DoshaRemedyItem,
  GemstoneRecommendation,
  GrahaId,
  KundliResult,
  MantraSadhanaItem,
  PlanetPosition,
  RemediesReport,
} from '../types/kundli';

interface PlanetGemMeta {
  planetNameHi: string;
  gemstoneNameHi: string;
  gemstoneNameEn: string;
  substituteHi: string;
  metalHi: string;
  fingerHi: string;
  weightRattiHi: string;
  dayAndTimeHi: string;
  purificationMantraHi: string;
  deityHi: string;
  sanskritMantraHi: string;
  beejMantraHi: string;
  donationItemHi: string;
  dayHi: string;
}

const GRAHA_REMEDY_META: Record<GrahaId, PlanetGemMeta> = {
  Surya: {
    planetNameHi: 'सूर्य',
    gemstoneNameHi: 'माणिक्य',
    gemstoneNameEn: 'Ruby',
    substituteHi: 'तामड़ा (Red Garnet) या लाल हकीक',
    metalHi: 'सोना या ताँबा',
    fingerHi: 'अनामिका (Ring Finger)',
    weightRattiHi: '5 से 6.25 रत्ती (लगभग 5 कैरेट)',
    dayAndTimeHi: 'रविवार, प्रातः सूर्योदय के 1 घंटे के भीतर',
    purificationMantraHi: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
    deityHi: 'भगवान सूर्य नारायण एवं श्री राम',
    sanskritMantraHi: 'ॐ घृणि सूर्याय नमः',
    beejMantraHi: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
    donationItemHi: 'गेहूँ, गुड़, लाल वस्त्र या ताँबे का पात्र',
    dayHi: 'रविवार',
  },
  Chandra: {
    planetNameHi: 'चंद्र',
    gemstoneNameHi: 'मोती',
    gemstoneNameEn: 'Natural Pearl',
    substituteHi: 'चंद्रकांत मणि (Moonstone)',
    metalHi: 'चाँदी',
    fingerHi: 'कनिष्ठा (Little Finger)',
    weightRattiHi: '6 से 8 रत्ती',
    dayAndTimeHi: 'शुक्ल पक्ष का सोमवार, प्रातः या सायंकाल',
    purificationMantraHi: 'ॐ श्रां श्रीं श्रौं सः चंद्रमसे नमः',
    deityHi: 'भगवान शिव एवं माता पार्वती',
    sanskritMantraHi: 'ॐ सों सोमाय नमः',
    beejMantraHi: 'ॐ श्रां श्रीं श्रौं सः चंद्राय नमः',
    donationItemHi: 'चावल, दूध, मिश्री या सफेद वस्त्र',
    dayHi: 'सोमवार',
  },
  Mangal: {
    planetNameHi: 'मंगल',
    gemstoneNameHi: 'लाल मूंगा',
    gemstoneNameEn: 'Red Coral',
    substituteHi: 'लाल हकीक या ताम्र रत्न',
    metalHi: 'सोना या ताँबा',
    fingerHi: 'अनामिका (Ring Finger)',
    weightRattiHi: '6 से 8 रत्ती',
    dayAndTimeHi: 'मंगलवार, प्रातः सूर्योदय से 1–2 घंटे के भीतर',
    purificationMantraHi: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
    deityHi: 'श्री हनुमान जी एवं भगवान कार्तिकेय',
    sanskritMantraHi: 'ॐ अं अंगारकाय नमः',
    beejMantraHi: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
    donationItemHi: 'लाल मसूर की दाल, गुड़ या लाल फल',
    dayHi: 'मंगलवार',
  },
  Budha: {
    planetNameHi: 'बुध',
    gemstoneNameHi: 'पन्ना',
    gemstoneNameEn: 'Emerald',
    substituteHi: 'पेरिडॉट (Peridot) या हरा मरगज',
    metalHi: 'सोना या चाँदी',
    fingerHi: 'कनिष्ठा (Little Finger)',
    weightRattiHi: '5 से 6.5 रत्ती',
    dayAndTimeHi: 'बुधवार, प्रातःकाल (8 से 10 बजे के मध्य)',
    purificationMantraHi: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः',
    deityHi: 'श्री गणेश जी एवं भगवान विष्णु',
    sanskritMantraHi: 'ॐ बुं बुधाय नमः',
    beejMantraHi: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः',
    donationItemHi: 'हरी मूंग दाल, पालक (गौशाला में) या हरे वस्त्र',
    dayHi: 'बुधवार',
  },
  Guru: {
    planetNameHi: 'गुरु',
    gemstoneNameHi: 'पीला पुखराज',
    gemstoneNameEn: 'Yellow Sapphire',
    substituteHi: 'सुनहला (Citrine) या पीला हकीक',
    metalHi: 'सोना (या पंचधातु)',
    fingerHi: 'तर्जनी (Index Finger)',
    weightRattiHi: '5 से 6.5 रत्ती',
    dayAndTimeHi: 'बृहस्पतिवार, प्रातः सूर्योदय के बाद',
    purificationMantraHi: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
    deityHi: 'भगवान श्री विष्णु एवं बृहस्पति देव',
    sanskritMantraHi: 'ॐ बृं बृहस्पतये नमः',
    beejMantraHi: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
    donationItemHi: 'चने की दाल, हल्दी, केसर या पीले फल',
    dayHi: 'बृहस्पतिवार (गुरुवार)',
  },
  Shukra: {
    planetNameHi: 'शुक्र',
    gemstoneNameHi: 'हीरा / ओपल',
    gemstoneNameEn: 'Diamond / White Opal',
    substituteHi: 'सफेद स्फटिक या जर्कन (Zircon)',
    metalHi: 'चाँदी या प्लैटिनम',
    fingerHi: 'मध्यमा या अनामिका',
    weightRattiHi: 'ओपल 6–8 रत्ती / हीरा 0.50–1 कैरेट',
    dayAndTimeHi: 'शुक्रवार, प्रातःकाल सूर्योदय के पश्चात्',
    purificationMantraHi: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः',
    deityHi: 'माता महालक्ष्मी एवं माता दुर्गा',
    sanskritMantraHi: 'ॐ शुं शुक्राय नमः',
    beejMantraHi: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः',
    donationItemHi: 'सफेद मिठाई, खीर, चावल या इत्र',
    dayHi: 'शुक्रवार',
  },
  Shani: {
    planetNameHi: 'शनि',
    gemstoneNameHi: 'नीलम',
    gemstoneNameEn: 'Blue Sapphire',
    substituteHi: 'कटेला (Amethyst) या लाजवर्त',
    metalHi: 'चाँदी या पंचधातु',
    fingerHi: 'मध्यमा (Middle Finger)',
    weightRattiHi: '5 से 6 रत्ती (केवल 3 दिन के परीक्षण के बाद)',
    dayAndTimeHi: 'शनिवार, सायंकाल सूर्यास्त के समय',
    purificationMantraHi: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
    deityHi: 'भगवान शिव, श्री हनुमान जी एवं शनि देव',
    sanskritMantraHi: 'ॐ शं शनैश्चराय नमः',
    beejMantraHi: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
    donationItemHi: 'सरसों का तेल, काले तिल, उड़द या कंबल',
    dayHi: 'शनिवार',
  },
  Rahu: {
    planetNameHi: 'राहु',
    gemstoneNameHi: 'गोमेद',
    gemstoneNameEn: 'Hessonite Garnet',
    substituteHi: 'तुरमली या अकीक',
    metalHi: 'चाँदी या अष्टधातु',
    fingerHi: 'मध्यमा (Middle Finger)',
    weightRattiHi: 'विशेष ज्योतिषीय परामर्श के बाद ही विचार करें',
    dayAndTimeHi: 'शनिवार, सायंकाल',
    purificationMantraHi: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः',
    deityHi: 'माता दुर्गा एवं भगवान कालभैरव',
    sanskritMantraHi: 'ॐ रां राहवे नमः',
    beejMantraHi: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः',
    donationItemHi: 'सात अनाज (सतनाजा), नारियल या नीले/काले वस्त्र',
    dayHi: 'शनिवार या बुधवार सायं',
  },
  Ketu: {
    planetNameHi: 'केतु',
    gemstoneNameHi: 'लहसुनिया',
    gemstoneNameEn: "Cat's Eye",
    substituteHi: 'टाइगर आई (Tiger Eye)',
    metalHi: 'चाँदी या पंचधातु',
    fingerHi: 'कनिष्ठा या मध्यमा',
    weightRattiHi: 'विशेष ज्योतिषीय परामर्श के बाद ही विचार करें',
    dayAndTimeHi: 'मंगलवार या गुरुवार सायंकाल',
    purificationMantraHi: 'ॐ स्रां स्रीं स्रौं सः केतवे नमः',
    deityHi: 'श्री गणेश जी एवं भगवान शिव',
    sanskritMantraHi: 'ॐ कें केतवे नमः',
    beejMantraHi: 'ॐ स्रां स्रीं स्रौं सः केतवे नमः',
    donationItemHi: 'कंबल, तिल, कुत्ते को रोटी या कम्बल दान',
    dayHi: 'मंगलवार या शनिवार',
  },
};

function getNatalBindusForPlanet(kundli: KundliResult, planet: PlanetPosition): number | null {
  const row = kundli.ashtakvarga.bhinnashtakvarga.find((b) => b.planetId === planet.id);
  if (!row) return null;
  return row.bindusByRashi[planet.rashiIndex] ?? null;
}

function getHouseLordsMap(lagnaRashiIndex: number): Map<GrahaId, number[]> {
  const map = new Map<GrahaId, number[]>();
  for (let h = 1; h <= 12; h++) {
    const rashi = RASHIS[(lagnaRashiIndex + h - 1) % 12];
    const existing = map.get(rashi.lordId) || [];
    existing.push(h);
    map.set(rashi.lordId, existing);
  }
  return map;
}

export function buildRemediesReport(kundli: KundliResult): RemediesReport {
  const { ascendant, planets, yogasAndDoshas, currentMahadasha, currentAntardasha } = kundli;
  const planetById = new Map(planets.map((p) => [p.id, p]));
  const houseLordsMap = getHouseLordsMap(ascendant.rashiIndex);

  const doshaRemedies: DoshaRemedyItem[] = [];

  const manglikItem = yogasAndDoshas.find((y) => y.id === 'manglik-dosha');
  const mangal = planetById.get('Mangal')!;
  const kaalsarpItem = yogasAndDoshas.find((y) => y.id === 'kaalsarp-yog');
  const guruChandalItem = yogasAndDoshas.find((y) => y.id === 'guru-chandal-yog');

  const surya = planetById.get('Surya')!;
  const chandra = planetById.get('Chandra')!;
  const rahu = planetById.get('Rahu')!;
  const ketu = planetById.get('Ketu')!;
  const shani = planetById.get('Shani')!;

  // 1. Manglik Dosha Remedies
  if (manglikItem?.present) {
    const isCancelled = manglikItem.statusLabelHi.includes('परिहार');
    doshaRemedies.push({
      id: 'remedy-manglik',
      titleHi: 'मांगलिक दोष शांति उपाय',
      conditionLabelHi: isCancelled ? 'परिहार युक्त / सौम्य मांगलिक' : 'सक्रिय मांगलिक दोष',
      severityHi: isCancelled ? 'सहायक उपाय' : 'प्रमुख उपाय',
      reasonHi: manglikItem.explanationHi,
      vedicRemediesHi: isCancelled
        ? [
            'प्रत्येक मंगलवार स्नान के बाद श्री हनुमान चालीसा का 1 पाठ करें।',
            'क्रोध, जल्दबाज़ी और वाणी की कठोरता पर नियंत्रण रखें — यही मंगल का सबसे श्रेष्ठ उपाय है।',
            'विवाह के समय गुण मिलान के साथ वर-वधू की लग्न व नवांश स्थिति का मिलान अवश्य कराएँ।',
          ]
        : [
            'प्रत्येक मंगलवार को श्री हनुमान चालीसा या सुंदरकांड का पाठ करें और चमेली के तेल का दीपक जलाएँ।',
            'मंगलवार को लाल मसूर की दाल, गुड़ या ताँबे से बनी वस्तु का दान किसी ज़रूरतमंद को करें।',
            'विवाह से पूर्व योग्य आचार्य के मार्गदर्शन में विधिवत मंगल शांति / भात पूजन कराना और सम-मांगलिक मिलान देखना अत्यंत शुभ रहता है।',
            'नित्य "ॐ क्रां क्रीं क्रौं सः भौमाय नमः" या "ॐ अं अंगारकाय नमः" की 1 माला (108 बार) जपें।',
          ],
      practicalGuidanceHi:
        'सामान्यतः आयु के 28वें वर्ष के पश्चात् मंगल का उग्र प्रभाव स्वाभाविक रूप से संतुलित होने लगता है। रिश्तों में धैर्य और परस्पर सम्मान बनाए रखें।',
      recommendedDayHi: 'मंगलवार',
      donationItemHi: 'लाल मसूर, गुड़, लाल चंदन',
    });
  } else {
    doshaRemedies.push({
      id: 'remedy-manglik-free',
      titleHi: 'मंगल स्थिति एवं संतुलन',
      conditionLabelHi: 'मांगलिक दोष से मुक्त',
      severityHi: 'संतुलित स्थिति',
      reasonHi: `मंगल ${mangal.house}वें भाव (${mangal.rashiNameHi}) में स्थित हैं, अतः लग्न से मांगलिक दोष नहीं बनता है।`,
      vedicRemediesHi: [
        'ऊर्जा और आत्मविश्वास बनाए रखने हेतु मंगलवार को हनुमान चालीसा का पाठ लाभकारी है।',
        'किसी विशेष मंगल दोष निवारण या पूजन की आवश्यकता नहीं है।',
      ],
      practicalGuidanceHi: 'सकारात्मक शारीरिक व्यायाम व खेलकूद से मंगल की ऊर्जा रचनात्मक दिशा में लगती है।',
      recommendedDayHi: 'मंगलवार (वैकल्पिक)',
      donationItemHi: 'गुड़ व चना (स्वैच्छिक)',
    });
  }

  // 2. Kaal Sarp Yog Remedies
  if (kaalsarpItem?.present) {
    doshaRemedies.push({
      id: 'remedy-kaalsarp',
      titleHi: `${kaalsarpItem.titleHi} निवारण`,
      conditionLabelHi: 'कालसर्प योग उपस्थित',
      severityHi: 'प्रमुख उपाय',
      reasonHi: kaalsarpItem.explanationHi,
      vedicRemediesHi: [
        'प्रतिदिन प्रातः "ॐ नमः शिवाय" या महामृत्युंजय मंत्र का कम से कम 108 बार जप करें।',
        'सोमवार के दिन शिवलिंग पर कच्चा दूध व शुद्ध जल अर्पित करें।',
        'नागपंचमी या श्रावण मास में योग्य वैदिक विधि से राहु-केतु शांति पूजन करवाना मानसिक स्थिरता देता है।',
        'घर के पूजा स्थल में स्वच्छता रखें और पक्षियों को सात प्रकार का अनाज डालें।',
      ],
      practicalGuidanceHi:
        'कालसर्प योग व्यक्ति को अत्यंत परिश्रमी और शोधपरक बनाता है; केवल अनावश्यक भय से बचें और नियमित दिनचर्या रखें।',
      recommendedDayHi: 'सोमवार एवं शनिवार',
      donationItemHi: 'सतनाजा (सात अनाज), कच्चा दूध, नारियल',
    });
  }

  // 3. Guru-Chandal / Grahan / Vish Yoga checks
  if (guruChandalItem?.present) {
    doshaRemedies.push({
      id: 'remedy-guru-chandal',
      titleHi: 'गुरु-चांडाल योग शांति',
      conditionLabelHi: 'गुरु + राहु/केतु युति',
      severityHi: 'प्रमुख उपाय',
      reasonHi: guruChandalItem.explanationHi,
      vedicRemediesHi: [
        'गुरुवार को मस्तक पर हल्दी या केसर का तिलक लगाएँ और विष्णु सहस्रनाम का पाठ करें।',
        'गुरुवार के दिन पीली चने की दाल, केले या धार्मिक पुस्तक का दान करें।',
        'नित्य "ॐ बृं बृहस्पतये नमः" मंत्र का 108 बार जप करें।',
      ],
      practicalGuidanceHi:
        'बड़े जीवन निर्णयों से पहले माता-पिता या किसी अनुभवी गुरु की सलाह अवश्य लें; शॉर्टकट रास्तों से दूर रहें।',
      recommendedDayHi: 'बृहस्पतिवार',
      donationItemHi: 'चने की दाल, हल्दी, पीले फल',
    });
  }

  // Grahan Yoga (Sun or Moon with Rahu/Ketu)
  const sunGrahan = surya.rashiIndex === rahu.rashiIndex || surya.rashiIndex === ketu.rashiIndex;
  const moonGrahan = chandra.rashiIndex === rahu.rashiIndex || chandra.rashiIndex === ketu.rashiIndex;
  if (sunGrahan || moonGrahan) {
    doshaRemedies.push({
      id: 'remedy-grahan',
      titleHi: sunGrahan && moonGrahan ? 'सूर्य व चंद्र ग्रहण योग उपाय' : sunGrahan ? 'सूर्य ग्रहण योग शांति' : 'चंद्र ग्रहण योग शांति',
      conditionLabelHi: sunGrahan ? `सूर्य-${surya.rashiIndex === rahu.rashiIndex ? 'राहु' : 'केतु'} युति (${surya.house}वाँ भाव)` : `चंद्र-${chandra.rashiIndex === rahu.rashiIndex ? 'राहु' : 'केतु'} युति (${chandra.house}वाँ भाव)`,
      severityHi: 'प्रमुख उपाय',
      reasonHi: `${sunGrahan ? `सूर्य ${surya.house}वें भाव में ${surya.rashiIndex === rahu.rashiIndex ? 'राहु' : 'केतु'} के साथ` : ''}${sunGrahan && moonGrahan ? ' तथा ' : ''}${moonGrahan ? `चंद्रमा ${chandra.house}वें भाव में ${chandra.rashiIndex === rahu.rashiIndex ? 'राहु' : 'केतु'} के साथ` : ''} स्थित हैं। इससे कभी-कभी आत्मविश्वास में उतार-चढ़ाव या अनावश्यक मानसिक चिंता हो सकती है।`,
      vedicRemediesHi: [
        sunGrahan
          ? 'प्रातः तांबे के लोटे से सूर्य देव को जल (अर्घ्य) अर्पित करें और आदित्य हृदय स्तोत्र का पाठ करें।'
          : 'सोमवार को भगवान शिव का जलाभिषेक करें और "ॐ नमः शिवाय" का जप करें।',
        'अमावस्या या शनिवार के दिन सूखा नारियल या काले तिल का दान करें।',
        'माता-पिता का सम्मान करें और प्रतिदिन 10 मिनट प्राणायाम (अनुलोम-विलोम) करें।',
      ],
      practicalGuidanceHi: 'निर्णय लेते समय अति-चिंतन से बचें और नींद पूरी लें।',
      recommendedDayHi: sunGrahan ? 'रविवार' : 'सोमवार',
      donationItemHi: sunGrahan ? 'गेहूँ, गुड़, नारियल' : 'चावल, दूध, नारियल',
    });
  }

  // Vish Yoga (Chandra + Shani) or Saturn Sade Sati/affliction check
  if (chandra.rashiIndex === shani.rashiIndex) {
    doshaRemedies.push({
      id: 'remedy-vish-yog',
      titleHi: 'चंद्र-शनि युति (मनःशांति उपाय)',
      conditionLabelHi: `${chandra.house}वें भाव में चंद्र-शनि युति`,
      severityHi: 'सहायक उपाय',
      reasonHi: `चंद्रमा और शनि दोनों ${chandra.rashiNameHi} राशि (${chandra.house}वें भाव) में साथ हैं, जिसे ज्योतिष में मन की संवेदनशीलता और गहन चिंतन बढ़ाने वाला संयोग माना जाता है।`,
      vedicRemediesHi: [
        'सोमवार व शनिवार को भगवान शिव को जल चढ़ाएँ और महामृत्युंजय मंत्र का पाठ करें।',
        'संध्या समय पीपल के वृक्ष के पास सरसों के तेल का दीपक जलाएँ (वृक्ष को छुए बिना)।',
        'जरूरतमंद बुजुर्गों या श्रमिकों की सहायता करें।',
      ],
      practicalGuidanceHi: 'नकारात्मक विचारों से दूर रहने के लिए ध्यान, संगीत और सकारात्मक संगति अपनाएँ।',
      recommendedDayHi: 'सोमवार एवं शनिवार',
      donationItemHi: 'काला तिल, दूध, चावल',
    });
  }

  // 4. Weak, Debilitated, Combust or Low-Bindu Planets
  const classical7: PlanetPosition[] = planets.filter(
    (p) => p.id !== 'Rahu' && p.id !== 'Ketu'
  );
  for (const p of classical7) {
    const natalBindu = getNatalBindusForPlanet(kundli, p);
    const isDebilitated = p.dignity === 'नीच';
    const isLowBinduDusthana =
      [6, 8, 12].includes(p.house) && natalBindu !== null && natalBindu <= 3;

    if (isDebilitated || p.isCombust || isLowBinduDusthana) {
      const meta = GRAHA_REMEDY_META[p.id];
      const reasons: string[] = [];
      if (isDebilitated) reasons.push(`नीच राशि (${p.rashiNameHi}) में स्थित`);
      if (p.isCombust) reasons.push('सूर्य के समीप अस्त अवस्था में');
      if (natalBindu !== null && natalBindu <= 3) {
        reasons.push(`भिन्नाष्टकवर्ग में केवल ${natalBindu}/8 बिंदु`);
      }

      doshaRemedies.push({
        id: `remedy-planet-${p.id}`,
        titleHi: `${p.nameHi} ग्रह बल वर्धन उपाय`,
        conditionLabelHi: reasons.join(' · '),
        severityHi: isDebilitated ? 'प्रमुख उपाय' : 'सहायक उपाय',
        reasonHi: `आपकी कुंडली के ${p.house}वें भाव में ${p.nameHi} ${reasons.join(', ')} हैं। ${p.nameHi} का शुभ बल बढ़ाने के लिए दान व मंत्र साधना सहायक रहेगी।`,
        vedicRemediesHi: [
          `${meta.dayHi} के दिन "${meta.sanskritMantraHi}" का 108 बार जप करें।`,
          `${meta.deityHi} की नियमित आराधना करें।`,
          `${meta.dayHi} को ${meta.donationItemHi} का श्रद्धापूर्वक दान करें।`,
        ],
        practicalGuidanceHi: p.isCombust
          ? `${p.nameHi} अस्त होने के कारण बिना ज्योतिषीय परामर्श के रत्न धारण करने की बजाय मंत्र और दान उपाय अधिक सुरक्षित व प्रभावी होते हैं।`
          : `${meta.dayHi} को अपने व्यवहार में धैर्य और सात्विकता अपनाने से ${p.nameHi} के शुभ फल सक्रिय होते हैं।`,
        recommendedDayHi: meta.dayHi,
        donationItemHi: meta.donationItemHi,
      });
    }
  }

  // Fallback balanced summary if chart has zero major afflictions
  if (doshaRemedies.length === 1 && doshaRemedies[0].id === 'remedy-manglik-free') {
    doshaRemedies.push({
      id: 'remedy-general-strength',
      titleHi: 'नवग्रह संतुलन एवं भाग्योदय उपाय',
      conditionLabelHi: 'कुंडली बड़े दोषों से मुक्त',
      severityHi: 'संतुलित स्थिति',
      reasonHi:
        'आपकी कुंडली में मांगलिक, कालसर्प, ग्रहण या नीच ग्रह जैसी कोई बड़ी पीड़ा नहीं पाई गई है। वर्तमान दशा व लग्नेश की शुभता बनाए रखना ही सर्वोत्तम है।',
      vedicRemediesHi: [
        'प्रातः सूर्य देव को जल अर्पित करें और अपने इष्ट देव का स्मरण करें।',
        'गाय को सप्ताह में कम से कम एक बार हरा चारा या गुड़-रोटी खिलाएँ।',
      ],
      practicalGuidanceHi: 'सकारात्मक कर्म, अनुशासन और सत्यनिष्ठा आपकी कुंडली के शुभ योगों को और प्रबल करेंगे।',
      recommendedDayHi: 'प्रतिदिन प्रातः',
      donationItemHi: 'गौ-सेवा एवं अन्न दान',
    });
  }

  // ==========================================================
  // 2. RATNA VIGYAN (Gemstone Recommendations — 1st, 5th, 9th Trikona Lords)
  // ==========================================================
  const trikonaHouses: { house: number; roleTitleHi: string; priorityHi: GemstoneRecommendation['priorityHi'] }[] = [
    { house: 1, roleTitleHi: 'जीवन रत्न (लग्नेश — स्वास्थ्य व आत्मबल)', priorityHi: 'प्राथमिक रत्न' },
    { house: 9, roleTitleHi: 'भाग्य रत्न (नवमेश — भाग्योदय व धर्म)', priorityHi: 'भाग्य/विद्या सहायक' },
    { house: 5, roleTitleHi: 'पुण्य व विद्या रत्न (पंचमेश — बुद्धि व संतान)', priorityHi: 'भाग्य/विद्या सहायक' },
  ];

  const gemstones: GemstoneRecommendation[] = [];
  const seenGemPlanets = new Set<GrahaId>();

  for (const t of trikonaHouses) {
    const signIdx = (ascendant.rashiIndex + t.house - 1) % 12;
    const lordId = RASHIS[signIdx].lordId;
    if (seenGemPlanets.has(lordId)) continue;
    seenGemPlanets.add(lordId);

    const p = planetById.get(lordId)!;
    const meta = GRAHA_REMEDY_META[lordId];
    const ruledHouses = houseLordsMap.get(lordId) || [t.house];
    const natalBindu = getNatalBindusForPlanet(kundli, p);

    // Determine whether planet needs caution (if in 6/8/12 or Shani/Mangal or also ruling 8th/6th)
    const isDusthanaPlaced = [6, 8, 12].includes(p.house);
    const isDebilitated = p.dignity === 'नीच';
    const needsTrialNote =
      lordId === 'Shani' || isDusthanaPlaced || isDebilitated;

    let priority: GemstoneRecommendation['priorityHi'] = t.priorityHi;
    if (needsTrialNote) {
      priority = 'विशेष परामर्श सहित';
    }

    const statusParts = [
      `${p.house}वाँ भाव`,
      `${p.rashiNameHi} राशि`,
      p.dignity,
    ];
    if (p.isCombust) statusParts.push('अस्त');
    if (p.isRetrograde) statusParts.push('वक्री');
    if (natalBindu !== null) statusParts.push(`${natalBindu}/8 बिंदु`);

    let whyText = `${ascendant.rashiNameHi} लग्न में ${p.nameHi} ${ruledHouses.map((h) => `${h}वें`).join(' व ')} भाव के स्वामी हैं। `;
    if (isDebilitated || isDusthanaPlaced) {
      whyText += `चूँकि ${p.nameHi} अभी ${p.house}वें भाव (${p.dignity}) में हैं, इसलिए रत्न धारण करने से पहले उपरत्न (${meta.substituteHi}) या 3 दिन का परीक्षण करना उत्तम रहेगा।`;
    } else if (p.isCombust) {
      whyText += `${p.nameHi} शुभ त्रिकोण के स्वामी होकर अस्त अवस्था में हैं, अतः ${meta.gemstoneNameHi} इन्हें बल प्रदान कर अच्छे फल बढ़ाने में सहायक हो सकता है।`;
    } else {
      whyText += `${p.nameHi} लग्न के परम मित्र त्रिकोणेश हैं; ${meta.gemstoneNameHi} धारण करने से स्वास्थ्य, आत्मविश्वास, निर्णय क्षमता और भाग्योदय में वृद्धि होती है।`;
    }

    gemstones.push({
      planetId: lordId,
      planetNameHi: meta.planetNameHi,
      roleTitleHi: t.roleTitleHi,
      gemstoneNameHi: meta.gemstoneNameHi,
      gemstoneNameEn: meta.gemstoneNameEn,
      substituteHi: meta.substituteHi,
      priorityHi: priority,
      planetStatusHi: statusParts.join(' · '),
      whyRecommendedHi: whyText,
      metalHi: meta.metalHi,
      fingerHi: meta.fingerHi,
      weightRattiHi: meta.weightRattiHi,
      dayAndTimeHi: meta.dayAndTimeHi,
      purificationMantraHi: meta.purificationMantraHi,
    });
  }

  // Avoid Gemstones: Planets ruling 6, 8, 12 who are NOT Trikona (1, 5, 9) lords
  const avoidGemstones: AvoidGemstoneInfo[] = [];
  const avoidChecked = new Set<GrahaId>();
  for (const h of [6, 8, 12]) {
    const signIdx = (ascendant.rashiIndex + h - 1) % 12;
    const lordId = RASHIS[signIdx].lordId;
    if (seenGemPlanets.has(lordId) || avoidChecked.has(lordId)) continue;
    avoidChecked.add(lordId);

    const ruledHouses = houseLordsMap.get(lordId) || [h];
    // If also a Kendra Yogakaraka (like 4th or 10th with no 6/8/12? No, it already rules h in [6,8,12]), keep clear warning
    const meta = GRAHA_REMEDY_META[lordId];
    avoidGemstones.push({
      planetNameHi: meta.planetNameHi,
      gemstoneNameHi: `${meta.gemstoneNameHi} (${meta.gemstoneNameEn})`,
      houseRoleHi: `${ruledHouses.map((x) => `${x}वें`).join(' व ')} भाव के स्वामी`,
      reasonHi: `${ascendant.rashiNameHi} लग्न के लिए ${meta.planetNameHi} त्रिक भाव (${h}वें भाव) के स्वामी होने से कारक नहीं हैं; इनका रत्न पहनने से बचें और इसके स्थान पर दान/मंत्र उपाय करें।`,
    });
  }

  // Always add Rahu/Ketu advisory in avoid list
  avoidGemstones.push({
    planetNameHi: 'राहु / केतु',
    gemstoneNameHi: 'गोमेद व लहसुनिया',
    houseRoleHi: 'छाया ग्रह',
    reasonHi:
      'गोमेद और लहसुनिया अत्यंत तीव्र प्रभाव वाले रत्न हैं। इन्हें बिना प्रत्यक्ष कुंडली विश्लेषण व अनुभवी ज्योतिषी की सलाह के कभी धारण न करें।',
  });

  // ==========================================================
  // 3. MANTRA SADHANA (Lagna/Ishta, Current Mahadasha, Antardasha, Dosha Mantra)
  // ==========================================================
  const fifthSignIdx = (ascendant.rashiIndex + 4) % 12;
  const fifthLordId = RASHIS[fifthSignIdx].lordId;
  const lagnaLordId = RASHIS[ascendant.rashiIndex].lordId;
  const lagnaMeta = GRAHA_REMEDY_META[lagnaLordId];
  const fifthMeta = GRAHA_REMEDY_META[fifthLordId];

  const ishtaDevataHi = `${fifthMeta.deityHi} (पंचमेश ${fifthMeta.planetNameHi} आधारित) एवं ${lagnaMeta.deityHi}`;

  const mantras: MantraSadhanaItem[] = [];
  const addedMantraPlanets = new Set<string>();

  // A. Lagna / Ishta Devata Mantra
  addedMantraPlanets.add(`lagna-${lagnaLordId}`);
  mantras.push({
    id: 'mantra-lagna',
    titleHi: `लग्नेश व जीवन बल मंत्र (${lagnaMeta.planetNameHi})`,
    contextLabelHi: `${ascendant.rashiNameHi} लग्न का मुख्य मंत्र`,
    deityHi: lagnaMeta.deityHi,
    sanskritMantraHi: lagnaMeta.sanskritMantraHi,
    beejMantraHi: lagnaMeta.beejMantraHi,
    japaCountHi: '108 बार (1 माला) नित्य',
    bestDayAndTimeHi: `${lagnaMeta.dayHi} · प्रातः स्नान के बाद`,
    benefitHi: 'शारीरिक स्वास्थ्य, आत्मविश्वास, निर्णय स्पष्टता और जीवन के सभी क्षेत्रों में स्थिरता हेतु।',
  });

  // B. Fifth Lord / Ishta Mantra (if different from Lagna lord)
  if (fifthLordId !== lagnaLordId) {
    mantras.push({
      id: 'mantra-ishta',
      titleHi: `इष्ट देव एवं बुद्धि-भाग्य मंत्र (${fifthMeta.planetNameHi})`,
      contextLabelHi: `पंचमेश (${RASHIS[fifthSignIdx].nameHi} राशि) साधना`,
      deityHi: fifthMeta.deityHi,
      sanskritMantraHi: fifthMeta.sanskritMantraHi,
      beejMantraHi: fifthMeta.beejMantraHi,
      japaCountHi: '108 बार (1 माला)',
      bestDayAndTimeHi: `${fifthMeta.dayHi} · प्रातःकाल`,
      benefitHi: 'सद्बुद्धि, शिक्षा, संतान सुख, रचनात्मकता और पूर्व पुण्य के जागरण हेतु।',
    });
  }

  // C. Current Mahadasha Lord Mantra
  if (currentMahadasha) {
    const mdMeta = GRAHA_REMEDY_META[currentMahadasha.lordId];
    mantras.push({
      id: 'mantra-mahadasha',
      titleHi: `वर्तमान महादशा मंत्र (${mdMeta.planetNameHi})`,
      contextLabelHi: `${currentMahadasha.startDate} से ${currentMahadasha.endDate} तक सक्रिय`,
      deityHi: mdMeta.deityHi,
      sanskritMantraHi: mdMeta.sanskritMantraHi,
      beejMantraHi: mdMeta.beejMantraHi,
      japaCountHi: '108 बार (1 माला)',
      bestDayAndTimeHi: `${mdMeta.dayHi} · प्रातः या सायं`,
      benefitHi: `चल रही ${mdMeta.planetNameHi} महादशा के अशुभ प्रभाव को शांत कर अधिकतम शुभ फल प्राप्त करने हेतु।`,
    });
  }

  // D. Current Antardasha Lord Mantra (if different from Mahadasha)
  if (currentAntardasha && currentAntardasha.lordId !== currentMahadasha?.lordId) {
    const adMeta = GRAHA_REMEDY_META[currentAntardasha.lordId];
    mantras.push({
      id: 'mantra-antardasha',
      titleHi: `वर्तमान अंतर्दशा मंत्र (${adMeta.planetNameHi})`,
      contextLabelHi: `${currentAntardasha.startDate} से ${currentAntardasha.endDate} तक सक्रिय`,
      deityHi: adMeta.deityHi,
      sanskritMantraHi: adMeta.sanskritMantraHi,
      beejMantraHi: adMeta.beejMantraHi,
      japaCountHi: '108 बार या 27 बार नित्य',
      bestDayAndTimeHi: `${adMeta.dayHi}`,
      benefitHi: `वर्तमान ${adMeta.planetNameHi} अंतर्दशा के कार्यों में विघ्न दूर करने और अवसरों का लाभ उठाने हेतु।`,
    });
  }

  // E. Special Dosha Mantra (Manglik or Kaal Sarp)
  if (manglikItem?.present && lagnaLordId !== 'Mangal') {
    mantras.push({
      id: 'mantra-manglik',
      titleHi: 'मांगलिक दोष शांति एवं हनुमान साधना मंत्र',
      contextLabelHi: `मंगल ${mangal.house}वें भाव निवारण`,
      deityHi: 'श्री हनुमान जी एवं मंगल देव',
      sanskritMantraHi: 'ॐ अं अंगारकाय नमः',
      beejMantraHi: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
      japaCountHi: '108 बार (तथा 1 बार हनुमान चालीसा)',
      bestDayAndTimeHi: 'मंगलवार · प्रातः या सायं',
      benefitHi: 'दांपत्य जीवन में मधुरता, क्रोध नियंत्रण और मांगलिक दोष के परिहार हेतु।',
    });
  }

  if (kaalsarpItem?.present) {
    mantras.push({
      id: 'mantra-kaalsarp',
      titleHi: 'कालसर्प योग शांति महामृत्युंजय मंत्र',
      contextLabelHi: kaalsarpItem.titleHi,
      deityHi: 'भगवान शिव (महादेव)',
      sanskritMantraHi: 'ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्। उर्वारुकमिव बन्धनान्मृत्योर्मुक्षीय माऽमृतात्॥',
      beejMantraHi: 'ॐ नमः शिवाय',
      japaCountHi: '11 या 108 बार नित्य',
      bestDayAndTimeHi: 'सोमवार · प्रातः शिव स्मरण के साथ',
      benefitHi: 'राहु-केतु जनित संघर्षों में कमी, मानसिक शांति और रक्षा कवच हेतु।',
    });
  }

  const primaryGem = gemstones[0];
  const lagnaGemstoneSummaryHi = `${ascendant.rashiNameHi} लग्न के लिए लग्नेश ${primaryGem.planetNameHi} का रत्न "${primaryGem.gemstoneNameHi}" (${primaryGem.gemstoneNameEn}) मुख्य जीवन रत्न है। इसके अतिरिक्त पंचमेश और नवमेश (त्रिकोण स्वामी) के रत्न भी शुभ माने जाते हैं।`;

  return {
    ishtaDevataHi,
    lagnaGemstoneSummaryHi,
    doshaRemedies,
    gemstones,
    avoidGemstones,
    mantras,
  };
}
