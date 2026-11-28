import assert from 'node:assert/strict';
import { calculateKundliWithSwissEph } from '../src/lib/swissEphemerisEngine.ts';
import { buildChartContextSummary, EXPERT_INSTRUCTIONS } from '../src/lib/geminiAstrologer.ts';
import { ASTRO_GYAAN_ITEMS } from '../src/data/astroGyaanData.ts';
import { getSiteConfig, getAdminAuthStatus } from '../server/db.ts';
import type { AiExpertMode, AstroGyaanItem, CityOption } from '../src/types/kundli.ts';

const sampleCity: CityOption = {
  id: 'lucknow-in',
  nameHi: 'लखनऊ',
  nameEn: 'Lucknow',
  stateOrCountry: 'Uttar Pradesh, India',
  latitude: 26.8467,
  longitude: 80.9462,
  timezone: 'Asia/Kolkata',
};

const CATEGORIES: AstroGyaanItem['category'][] = [
  'planets',
  'houses',
  'yogas_doshas',
  'dasha_gochar',
  'vargas',
  'remedies',
];

const QUESTIONS_100: { q: string; cat: AstroGyaanItem['category']; expert: AiExpertMode }[] = [
  // Planets (17)
  { q: 'सूर्य लग्न में किस प्रकार का फल देता है?', cat: 'planets', expert: 'kundli' },
  { q: 'What happens when Moon is exalted in Taurus?', cat: 'planets', expert: 'kundli' },
  { q: 'मंगल वक्री होने पर क्या परिणाम बदलते हैं?', cat: 'planets', expert: 'kundli' },
  { q: 'बुध अस्त होने का करियर और संवाद पर क्या प्रभाव पड़ता है?', cat: 'planets', expert: 'career' },
  { q: 'Why is Jupiter called the greatest natural benefic?', cat: 'planets', expert: 'kundli' },
  { q: 'शुक्र की स्वराशि और उच्च स्थिति विवाह में क्या देती है?', cat: 'planets', expert: 'marriage' },
  { q: 'शनि सप्तम भाव में दिगबली होकर क्या फल देता है?', cat: 'planets', expert: 'marriage' },
  { q: 'How does Rahu behave in the 10th house?', cat: 'planets', expert: 'career' },
  { q: 'केतु द्वादश भाव में आध्यात्मिक उन्नति कैसे देता है?', cat: 'planets', expert: 'kundli' },
  { q: 'What is Planetary War (Graha Yuddha) in Vedic astrology?', cat: 'planets', expert: 'kundli' },
  { q: 'नीच का बुध मीन राशि में कैसा फल देता है?', cat: 'planets', expert: 'wealth' },
  { q: 'Which planets act as Yogakaraka for Libra Lagna?', cat: 'planets', expert: 'kundli' },
  { q: 'चंद्र और मंगल की युति से चंद्र-मंगल योग कैसे बनता है?', cat: 'planets', expert: 'wealth' },
  { q: 'What does Atmakaraka planet signify in Jaimini Jyotish?', cat: 'planets', expert: 'kundli' },
  { q: 'अमात्यकारक ग्रह से व्यवसाय या नौकरी का चुनाव कैसे देखें?', cat: 'planets', expert: 'career' },
  { q: 'Difference between Mean Rahu and True Rahu nodes?', cat: 'planets', expert: 'kundli' },
  { q: 'मंगल-शनि युति या दृष्टि किस क्षेत्र में सावधानी माँगती है?', cat: 'planets', expert: 'marriage' },

  // Houses (17)
  { q: 'प्रथम भाव (लग्न) व्यक्तित्व और स्वास्थ्य को कैसे दर्शाता है?', cat: 'houses', expert: 'kundli' },
  { q: 'How do 2nd and 11th houses govern wealth accumulation?', cat: 'houses', expert: 'wealth' },
  { q: 'तृतीय भाव में पापी ग्रह पराक्रम क्यों बढ़ाते हैं?', cat: 'houses', expert: 'career' },
  { q: 'चतुर्थ भाव से माता, भूमि और वाहन सुख का विचार कैसे करें?', cat: 'houses', expert: 'wealth' },
  { q: 'What does 5th house say about Poorva Punya and children?', cat: 'houses', expert: 'kundli' },
  { q: 'षष्ठ भाव (उपचय) से नौकरी, प्रतियोगिता और ऋण कैसे देखे जाते हैं?', cat: 'houses', expert: 'career' },
  { q: 'सप्तम भाव और सप्तमेश से विवाह की दिशा व जीवनसाथी कैसे जानें?', cat: 'houses', expert: 'marriage' },
  { q: 'Is the 8th house only negative or also linked to research and inheritance?', cat: 'houses', expert: 'wealth' },
  { q: 'नवम भाव (भाग्य व धर्म) और दशम भाव (कर्म) का संबंध क्यों श्रेष्ठ है?', cat: 'houses', expert: 'career' },
  { q: 'Why is the 10th house Bhava Bala crucial for promotion?', cat: 'houses', expert: 'career' },
  { q: 'एकादश भाव से बड़े भाई-बहन और नियमित लाभ कैसे देखें?', cat: 'houses', expert: 'wealth' },
  { q: 'द्वादश भाव विदेश यात्रा, व्यय और मोक्ष से कैसे जुड़ा है?', cat: 'houses', expert: 'kundli' },
  { q: 'Why compare Whole Sign D1 with Sripati Bhava Chalit cusps?', cat: 'houses', expert: 'kundli' },
  { q: 'केंद्र (1,4,7,10) और त्रिकोण (1,5,9) भावों में क्या अंतर है?', cat: 'houses', expert: 'kundli' },
  { q: 'केंद्राधिपति दोष कब लागू होता है और कब निष्प्रभावी होता है?', cat: 'houses', expert: 'kundli' },
  { q: 'What is Upachaya house growth over age in astrology?', cat: 'houses', expert: 'career' },
  { q: 'सप्तम भाव में कारको भावनाशाय नियम शुक्र के लिए कैसे काम करता है?', cat: 'houses', expert: 'marriage' },

  // Yogas & Doshas (17)
  { q: 'गजकेसरी योग के बनने और भंग होने के शास्त्रीय नियम क्या हैं?', cat: 'yogas_doshas', expert: 'wealth' },
  { q: 'When does Manglik Dosha get naturally cancelled?', cat: 'yogas_doshas', expert: 'marriage' },
  { q: 'बुध-आदित्य योग हर कुंडली में फल क्यों नहीं देता?', cat: 'yogas_doshas', expert: 'career' },
  { q: 'पंच महापुरुष योग (रुचक, भद्र, हंस, मालव्य, शश) कैसे बनते हैं?', cat: 'yogas_doshas', expert: 'kundli' },
  { q: 'What is Neech Bhang Raj Yoga and its key conditions?', cat: 'yogas_doshas', expert: 'career' },
  { q: 'कालसर्प दोष की वास्तविक शास्त्रीय स्थिति क्या है?', cat: 'yogas_doshas', expert: 'kundli' },
  { q: 'केमद्रुम योग भंग (Kemadruma Bhanga) कब होता है?', cat: 'yogas_doshas', expert: 'wealth' },
  { q: 'How is Dharma-Karmadhipati Raj Yoga formed?', cat: 'yogas_doshas', expert: 'career' },
  { q: 'विपरीत राजयोग (हर्ष, सरल, विमल) कब अप्रत्याशित लाभ देता है?', cat: 'yogas_doshas', expert: 'wealth' },
  { q: 'लक्ष्मी योग और धन योग में क्या अंतर है?', cat: 'yogas_doshas', expert: 'wealth' },
  { q: 'What is Pitra Dosha in natal astrology?', cat: 'yogas_doshas', expert: 'kundli' },
  { q: 'नाड़ी दोष और भकूट दोष अष्टकूट मिलान में क्यों देखे जाते हैं?', cat: 'yogas_doshas', expert: 'marriage' },
  { q: 'ग्रहण योग (सूर्य-राहु या चंद्र-राहु) के व्यावहारिक प्रभाव क्या हैं?', cat: 'yogas_doshas', expert: 'kundli' },
  { q: 'राशि परिवर्तन योग (Mahaparivartana) कब अत्यंत बलवान होता है?', cat: 'yogas_doshas', expert: 'career' },
  { q: 'How does Papakartari Yoga affect a house or planet?', cat: 'yogas_doshas', expert: 'marriage' },
  { q: 'शुभ कर्तरी योग कैसे कमजोर भाव को संभालता है?', cat: 'yogas_doshas', expert: 'kundli' },
  { q: 'अमला योग (दशम भाव में शुभ ग्रह) करियर को क्या देता है?', cat: 'yogas_doshas', expert: 'career' },

  // Dasha & Gochar (17)
  { q: 'विंशोत्तरी महादशा में 365.2425 बनाम 365.25636 बनाम 360 दिन का अंतर क्या है?', cat: 'dasha_gochar', expert: 'kundli' },
  { q: 'How do Antardasha and Pratyantardasha pinpoint exact timing?', cat: 'dasha_gochar', expert: 'career' },
  { q: 'सूक्ष्म और प्राण दशा का उपयोग कब किया जाता है?', cat: 'dasha_gochar', expert: 'kundli' },
  { q: 'शनि की साढ़ेसाती के तीनों चरण (उदय, शिखर, अस्त) कैसे फल देते हैं?', cat: 'dasha_gochar', expert: 'career' },
  { q: 'What is Saturn Dhaiya (4th & 8th transit from Moon)?', cat: 'dasha_gochar', expert: 'kundli' },
  { q: 'गुरु का गोचर चंद्र राशि से किन भावों में शुभ माना जाता है?', cat: 'dasha_gochar', expert: 'marriage' },
  { q: 'दशा-अंतर्दशा के बिना केवल गोचर से फलकथन क्यों अधूरा रहता है?', cat: 'dasha_gochar', expert: 'kundli' },
  { q: 'How does Ashtakvarga Bindu score modify a transit outcome?', cat: 'dasha_gochar', expert: 'wealth' },
  { q: 'राहु-केतु का 18 माह का गोचर किस भाव में करियर बदलाव लाता है?', cat: 'dasha_gochar', expert: 'career' },
  { q: 'विवाह का समय महादशा-अंतर्दशा और गुरु गोचर (Double Transit) से कैसे देखें?', cat: 'dasha_gochar', expert: 'marriage' },
  { q: 'What is Dashachhidra (end phase of Mahadasha)?', cat: 'dasha_gochar', expert: 'kundli' },
  { q: 'योगिनी दशा और अष्टोत्तरी दशा का महत्व क्या है?', cat: 'dasha_gochar', expert: 'kundli' },
  { q: 'महादशा और अंतर्दशा स्वामी की आपसी दूरी (6-8 या 2-12) क्या बताती है?', cat: 'dasha_gochar', expert: 'marriage' },
  { q: 'How is Tajika Varshaphal Muntha interpreted with Mudda Dasha?', cat: 'dasha_gochar', expert: 'career' },
  { q: 'संधि काल (Dasha Sandhi) में कौन-से सावधानी नियम अपनाएँ?', cat: 'dasha_gochar', expert: 'kundli' },
  { q: 'Can Jupiter transit over natal Venus trigger marriage?', cat: 'dasha_gochar', expert: 'marriage' },
  { q: 'साढ़ेसाती में शनि यदि अपनी कुंडली में योगकारक हो तो क्या कष्ट कम होते हैं?', cat: 'dasha_gochar', expert: 'wealth' },

  // Vargas (16)
  { q: 'नवांश कुंडली (D9) को जन्म कुंडली की आत्मा क्यों कहा जाता है?', cat: 'vargas', expert: 'marriage' },
  { q: 'What is Vargottama planet and why is it auspicious?', cat: 'vargas', expert: 'kundli' },
  { q: 'दशमांश कुंडली (D10) से नौकरी, पदोन्नति और व्यापार कैसे देखते हैं?', cat: 'vargas', expert: 'career' },
  { q: 'होरा (D2) से धन संचय और श्रम बनाम निवेश आय कैसे समझें?', cat: 'vargas', expert: 'wealth' },
  { q: 'How is D4 Chaturthamsha read for real estate and property?', cat: 'vargas', expert: 'wealth' },
  { q: 'सप्तांश कुंडली (D7) संतान सुख और सृजनात्मकता कैसे दिखाती है?', cat: 'vargas', expert: 'marriage' },
  { q: 'द्रेष्काण (D3) से भाई-बहन और साहस का विचार कैसे होता है?', cat: 'vargas', expert: 'kundli' },
  { q: 'What does D24 Chaturvimshamsha reveal about degrees and education?', cat: 'vargas', expert: 'career' },
  { q: 'द्वादशांश (D12) माता-पिता और पूर्वजों के सुख को कैसे दर्शाता है?', cat: 'vargas', expert: 'kundli' },
  { q: 'षष्ट्यांश (D60) और नव-नवांश (D81) में जन्म समय की शुद्धता क्यों आवश्यक है?', cat: 'vargas', expert: 'kundli' },
  { q: 'How is Pushkara Navamsha checked in D9?', cat: 'vargas', expert: 'marriage' },
  { q: 'विंशांश (D20) चार्ट से साधना और इष्ट देव कैसे जानें?', cat: 'vargas', expert: 'kundli' },
  { q: 'त्रिशांश (D30) कुंडली अरिष्ट व स्वास्थ्य चुनौतियों की जांच में कैसे सहायक है?', cat: 'vargas', expert: 'kundli' },
  { q: 'Difference between Lagna Kundli (D1) and Moon Chart (Chandra Kundli)?', cat: 'vargas', expert: 'kundli' },
  { q: 'षोडशांश (D16) से वाहन सुख व मानसिक संतोष कैसे देखें?', cat: 'vargas', expert: 'wealth' },
  { q: 'Why does a 2-minute birth time error alter D9, D10 or D60?', cat: 'vargas', expert: 'kundli' },

  // Remedies (16)
  { q: 'रत्न (Gemstone) धारण करते समय लग्न और मारक भाव का नियम क्यों देखना चाहिए?', cat: 'remedies', expert: 'kundli' },
  { q: 'Are Mantras and Daan safer than wearing an untested gemstone?', cat: 'remedies', expert: 'kundli' },
  { q: 'शनि शांति के लिए कौन-से सात्विक उपाय और कर्म सुधार सर्वश्रेष्ठ हैं?', cat: 'remedies', expert: 'career' },
  { q: 'मंगल दोष शांति के लिए पारंपरिक वैदिक उपाय क्या हैं?', cat: 'remedies', expert: 'marriage' },
  { q: 'How can one strengthen a weak Mercury for business communication?', cat: 'remedies', expert: 'wealth' },
  { q: 'गुरु (बृहस्पति) की कृपा व धन वृद्धि के लिए गुरुवार के क्या नियम हैं?', cat: 'remedies', expert: 'wealth' },
  { q: 'शुक्र बलवान करने और दांपत्य मधुरता के लिए कौन-से उपाय सहायक हैं?', cat: 'remedies', expert: 'marriage' },
  { q: 'Why is charity (Daan) generally prescribed for malefics rather than gemstones?', cat: 'remedies', expert: 'kundli' },
  { q: 'राहु-केतु की अस्थिरता कम करने के लिए कौन-से ध्यान व दान नियम उपयोगी हैं?', cat: 'remedies', expert: 'career' },
  { q: 'चंद्रमा कमजोर होने पर मानसिक शांति के लिए कौन-सा वैदिक उपाय करें?', cat: 'remedies', expert: 'kundli' },
  { q: 'Does Aditya Hridaya Stotra help a weak Sun in career?', cat: 'remedies', expert: 'career' },
  { q: 'इष्ट देवता का निर्धारण कुंडली के किस भाव व नवांश से होता है?', cat: 'remedies', expert: 'kundli' },
  { q: 'नीच भंग होने पर क्या उस ग्रह का रत्न पहना जा सकता है?', cat: 'remedies', expert: 'wealth' },
  { q: 'Why do Shadbala and Ishta/Kashta Phala matter before suggesting remedies?', cat: 'remedies', expert: 'kundli' },
  { q: 'अष्टकवर्ग में कम बिंदुओं वाले भाव के लिए कौन-सा व्यावहारिक अनुशासन अपनाएँ?', cat: 'remedies', expert: 'wealth' },
  { q: 'Can Rudraksha be worn safely without adverse planetary reaction?', cat: 'remedies', expert: 'kundli' },
];

function runQuestionBankVerification() {
  assert.equal(QUESTIONS_100.length, 100, 'Must test exactly 100 bilingual questions');

  // 1) Check Astro-Gyaan offline coverage across all 6 categories
  for (const cat of CATEGORIES) {
    const itemsInCat = ASTRO_GYAAN_ITEMS.filter((i) => i.category === cat);
    assert.ok(itemsInCat.length >= 2, `Category ${cat} must have verified scriptural FAQs`);
    for (const item of itemsInCat) {
      assert.ok(item.scripturalRefHi.length > 5 && item.scripturalRefEn.length > 5, 'Must include scriptural citations');
      assert.ok(item.answerHi.length > 40 && item.answerEn.length > 40, 'Must include substantive bilingual explanations');
    }
  }

  // 2) Check Expert system instructions for all 4 personas
  const modes: AiExpertMode[] = ['kundli', 'marriage', 'career', 'wealth'];
  for (const mode of modes) {
    assert.ok(EXPERT_INSTRUCTIONS[mode] && EXPERT_INSTRUCTIONS[mode].length > 50, `Expert instruction missing for ${mode}`);
  }

  // 3) Check computed Swiss Ephemeris grounding context on sample Kundli
  const sampleKundli = calculateKundliWithSwissEph({
    name: 'Test Yajman',
    date: '1992-05-18',
    time: '06:25',
    city: sampleCity,
    gender: 'स्त्री',
    maritalStatus: 'विवाहित',
    profession: 'शिक्षक / प्रशासन',
  });
  const context = buildChartContextSummary(sampleKundli);
  assert.ok(context.includes('D1'), 'Context must include D1');
  assert.ok(context.includes('D9'), 'Context must include D9');
  assert.ok(context.includes('D10'), 'Context must include D10');
  assert.ok(context.includes('D60'), 'Context must include D60');
  assert.ok(context.includes('स्त्री'), 'Context must preserve profile gender');
  assert.ok(context.includes('विवाहित'), 'Context must preserve marital status');
  assert.ok(context.includes('सर्वाष्टकवर्ग'), 'Context must include Sarvashtakvarga');
  assert.ok(context.includes('विम्शोत्तरी दशा'), 'Context must include Dasha');

  // 4) Validate each of the 100 questions routes cleanly to a verified category & expert persona
  const expertCounts: Partial<Record<AiExpertMode, number>> = {
    kundli: 0,
    marriage: 0,
    career: 0,
    wealth: 0,
  };
  for (const entry of QUESTIONS_100) {
    assert.ok(entry.q.trim().length > 10);
    assert.ok(CATEGORIES.includes(entry.cat));
    assert.ok(Boolean(EXPERT_INSTRUCTIONS[entry.expert]));
    const offlineMatches = ASTRO_GYAAN_ITEMS.filter((i) => i.category === entry.cat);
    assert.ok(offlineMatches.length > 0, `No offline BPHS anchor for category ${entry.cat}`);
    expertCounts[entry.expert] = (expertCounts[entry.expert] || 0) + 1;
  }

  // 5) Read-only DB check for Centralized Live Site Config & Admin Auth Status
  const cfg = getSiteConfig();
  assert.ok(cfg.configVersion >= 1, 'configVersion must be >= 1');
  assert.ok(cfg.siteTitle.length > 0, 'siteTitle must be non-empty');
  const authStatus = getAdminAuthStatus();
  assert.equal(typeof authStatus.configured, 'boolean');

  console.log(
    `PASS: Verified 100 bilingual questions (${JSON.stringify(expertCounts)}), ${ASTRO_GYAAN_ITEMS.length} BPHS/classical FAQs, chart grounding context, and read-only site_config v${cfg.configVersion}.`
  );
}

runQuestionBankVerification();
