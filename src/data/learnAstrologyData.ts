export interface LearnEntry {
  id: string;
  category:
    | 'rashis'
    | 'houses'
    | 'planets'
    | 'nakshatras'
    | 'vargas'
    | 'yogas'
    | 'systems'
    | 'reading';
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  bodyHi: string;
  bodyEn: string;
  keyPointsHi: string[];
  keyPointsEn: string[];
}

export const LEARN_CATEGORY_LABELS: {
  id: LearnEntry['category'] | 'all';
  hi: string;
  en: string;
}[] = [
  { id: 'all', hi: 'सभी विषय', en: 'All Topics' },
  { id: 'reading', hi: 'कुंडली पढ़ने की विधि', en: 'Chart Reading Guide' },
  { id: 'rashis', hi: '12 राशियाँ', en: '12 Rashis' },
  { id: 'houses', hi: '12 भाव (Houses)', en: '12 Houses' },
  { id: 'planets', hi: '9 ग्रह', en: '9 Planets' },
  { id: 'nakshatras', hi: '27 नक्षत्र', en: '27 Nakshatras' },
  { id: 'vargas', hi: '16 शोडषवर्ग', en: '16 Divisional Charts' },
  { id: 'yogas', hi: '27 योग एवं प्रमुख योग', en: '27 Yogas & Planetary Yogas' },
  { id: 'systems', hi: 'दशा, अष्टकवर्ग, षड्बल व दृष्टि', en: 'Dasha, Ashtakvarga & Shadbala' },
];

export const GLOSSARY_TOOLTIPS: Record<string, { hi: string; en: string }> = {
  lagna: {
    hi: 'जन्म के समय पूर्वी क्षितिज पर उदित होने वाली राशि ही लग्न (प्रथम भाव) कहलाती है — यह पूरे जीवन की आधारशिला है।',
    en: 'Ascendant (Lagna) is the rising zodiac sign on the eastern horizon at birth, anchoring the 1st house.',
  },
  ayanamsa: {
    hi: 'सायन (Western) और निरयण (Vedic) राशि चक्र के बीच का कोणीय अंतर अयनांश कहलाता है (भारत में लाहिड़ी मानक है)।',
    en: 'Precessional offset separating Tropical and Sidereal zodiacs. Lahiri (Chitra Paksha) is standard in India.',
  },
  navamsha: {
    hi: 'D9 नवांश प्रत्येक राशि का नवाँ भाग (3°20′) है जो विवाह, धर्म और ग्रहों के वास्तविक आंतरिक बल को दर्शाता है।',
    en: 'Navamsha (D9) divides each 30° sign into 9 parts of 3°20′, revealing marriage harmony and inner planetary strength.',
  },
  shadbala: {
    hi: 'छह प्रकार के ग्रह बल — स्थान, दिग्, काल, चेष्टा, नैसर्गिक व दृक् बल का कुल मापन।',
    en: 'Six-fold classical planetary strength combining positional, directional, temporal, motional, natural & aspectual power.',
  },
  ashtakvarga: {
    hi: 'प्रत्येक भाव में 8 कारकों से प्राप्त शुभ बिंदु (कुल 337 बिंदु); 28+ बिंदु वाला भाव अत्यंत प्रबल माना जाता है।',
    en: 'Point-based strength grid (total 337 bindus); houses/signs with 28+ SAV points deliver strong results.',
  },
  vargottama: {
    hi: 'जब कोई ग्रह लग्न (D1) और नवांश (D9) दोनों में एक ही राशि में स्थित हो, तो वह वर्गोत्तम होकर अत्यंत शुभ बल देता है।',
    en: 'A planet occupying the exact same zodiac sign in both D1 and D9 becomes Vargottama and exceptionally strong.',
  },
};

export const LEARN_ASTROLOGY_ENTRIES: LearnEntry[] = [
  {
    id: 'guide-how-to-read',
    category: 'reading',
    titleHi: 'कुंडली पढ़ने की 5-चरणीय प्रामाणिक विधि',
    titleEn: 'How to Read a Vedic Kundli (5-Step Method)',
    subtitleHi: 'शुरुआती विद्यार्थियों से लेकर ज्योतिषियों के लिए क्रमबद्ध गाइड',
    subtitleEn: 'Step-by-step framework from Beginner to Pro',
    bodyHi: 'किसी भी कुंडली का सटीक विश्लेषण करने के लिए सबसे पहले 1. लग्न व लग्नेश का बल देखें, 2. चंद्र राशि व नक्षत्र से मन और वर्तमान विम्शोत्तरी दशा समझें, 3. संबंधित भाव (जैसे करियर हेतु 10वाँ, विवाह हेतु 7वाँ) और उसके भावेश की स्थिति जाँचें, 4. नवांश (D9) व दशमांश (D10) में ग्रह की मर्यादा देखें, और 5. अंत में दशा + गोचर (गुरु-शनि) से समय का निर्धारण करें।',
    bodyEn: 'Evaluate a chart in 5 clear steps: (1) Lagna & Lagna Lord strength, (2) Moon sign, Nakshatra & active Mahadasha/Antardasha, (3) Target House & its Lord (e.g., 10th for career, 7th for marriage), (4) Cross-check in D9/D10 divisional charts & Shadbala, and (5) Time events via active Dasha intersecting Jupiter/Saturn Gochar transits.',
    keyPointsHi: ['लग्नेश केंद्र/त्रिकोण में हो तो जीवन में स्थिरता आती है', 'बिना D9 देखे केवल D1 से विवाह निर्णय न करें', 'दशा फल तभी सक्रिय होता है जब गोचर भी सहमति दे'],
    keyPointsEn: ['Lagna Lord in Kendra/Trikona anchors overall resilience', 'Always verify D1 promises in D9 Navamsha & relevant Vargas', 'Dasha unlocks potential; Gochar (transits) triggers the exact timing'],
  },
  {
    id: 'guide-aspects-lordship',
    category: 'systems',
    titleHi: 'ग्रह दृष्टि (Aspects) और भाव स्वामित्व (Lordship)',
    titleEn: 'Planetary Aspects (Drishti) & House Lordship',
    subtitleHi: '7वीं पूर्ण दृष्टि एवं विशेष दृष्टियाँ (मंगल, गुरु, शनि)',
    subtitleEn: '7th universal aspect + special Mars, Jupiter & Saturn aspects',
    bodyHi: 'प्रत्येक ग्रह अपने स्थान से 7वें भाव पर पूर्ण दृष्टि डालता है। इसके अतिरिक्त मंगल 4थे और 8वें, देवगुरु बृहस्पति (तथा राहु-केतु) 5वें और 9वें, एवं शनिदेव 3रे और 10वें भाव पर विशेष पूर्ण दृष्टि रखते हैं। लग्न के अनुसार केंद्र (1,4,7,10) व त्रिकोण (1,5,9) के स्वामी योगकारक/शुभ बनते हैं।',
    bodyEn: 'All planets cast a full 7th aspect. Special aspects belong to Mars (4th & 8th), Jupiter/Rahu/Ketu (5th & 9th), and Saturn (3rd & 10th). A planet owning both a Kendra and a Trikona (without ruling 6/8/12) becomes Yogakaraka for that Lagna.',
    keyPointsHi: ['गुरु की दृष्टि अमृत के समान दोष शांत करती है', 'त्रिकोण (1,5,9) के स्वामी सदा शुभ माने जाते हैं', 'केंद्र-त्रिकोण संबंध प्रबल राजयोग बनाता है'],
    keyPointsEn: ['Jupiter’s aspect protects and elevates the house it touches', 'Trikona lords (1,5,9) are fundamentally auspicious', 'Kendra + Trikona connection creates Parashari Raj Yoga'],
  },
  {
    id: 'sys-dashas',
    category: 'systems',
    titleHi: 'विम्शोत्तरी, योगिनी, चर एवं अष्टोत्तरी दशा तंत्र',
    titleEn: 'Dasha Systems Explained (Vimshottari, Yogini, Chara)',
    subtitleHi: '120 वर्षीय चंद्र-नक्षत्र चक्र से लेकर जैमिनी राशि दशा तक',
    subtitleEn: 'From 120-year Lunar cycles to Jaimini sign progression',
    bodyHi: 'विम्शोत्तरी दशा (120 वर्ष) जन्मकालीन चंद्रमा के नक्षत्र से प्रारंभ होती है और 5 स्तरों (महादशा → अंतर्दशा → प्रत्यंतर → सूक्ष्म → प्राण) में सूक्ष्म समय बताती है। योगिनी (36 वर्ष), अष्टोत्तरी (108 वर्ष), तथा जैमिनी चर व नारायण दशा घटनाओं की पुष्टि करने वाले पूरक तंत्र हैं।',
    bodyEn: 'Vimshottari Dasha spans 120 years anchored to Moon’s natal Nakshatra, drilling down through 5 levels (MD → AD → PD → Sookshma → Prana). Yogini (36y), Ashtottari (108y), Chara, Kalachakra, and Narayana Dashas provide multi-system confirmation.',
    keyPointsHi: ['दशानाथ यदि उच्च/स्वराशि या योगकारक हो तो श्रेष्ठ फल', 'प्रत्यंतर व सूक्ष्म दशा से माह-सप्ताह का निर्णय होता है', 'राशि दशाओं में कारकांश व उपपद देखा जाता है'],
    keyPointsEn: ['Dignity & house rulership of the Dasha lord define event quality', 'Pratyantardasha & Sookshma narrow events down to weeks/days', 'Jaimini Chara/Narayana evaluate events from the active Rashi'],
  },
  {
    id: 'sys-ashtakvarga-shadbala',
    category: 'systems',
    titleHi: 'अष्टकवर्ग (337 बिंदु) और षड्बल (6-आयामी बल)',
    titleEn: 'Ashtakvarga & Shadbala Quantitative Strength',
    subtitleHi: 'गणितीय ज्योतिष द्वारा भाव व ग्रह बल का सटीक मापन',
    subtitleEn: 'Mathematical scoring of Houses and Planets',
    bodyHi: 'अष्टकवर्ग में 7 ग्रह व लग्न मिलकर प्रत्येक राशि में शुभ बिंदु (0 से 8) प्रदान करते हैं जिनका कुल योग 337 होता है। सर्वाष्टकवर्ग (SAV) में 28 से अधिक बिंदु वाला भाव समृद्ध फल देता है। षड्बल में स्थान, दिग्, काल, चेष्टा, नैसर्गिक और दृक् बल (विरुपा/रूपा में) ग्रह की कार्यक्षमता सिद्ध करते हैं।',
    bodyEn: 'Ashtakvarga sums benefic bindus contributed by 7 planets + Lagna into a 337-point matrix; signs with 28+ SAV points thrive during transits. Shadbala measures six mathematical forces in Virupas and Rupas against required classical thresholds.',
    keyPointsHi: ['30+ SAV बिंदु वाले भाव जीवन में सहज सफलता देते हैं', 'शनि/गुरु गोचर में संबंधित भिन्नाष्टकवर्ग में 4+ बिंदु शुभ हैं', 'षड्बल में निर्बल ग्रह उपाय या दशा सहायता मांगता है'],
    keyPointsEn: ['30+ SAV bindus yield robust house results', 'Transits through signs with 4+ BAV bindus deliver favorable outcomes', 'Planets meeting 100%+ required Rupas fulfill their promises reliably'],
  },
  {
    id: 'rashis-all-12',
    category: 'rashis',
    titleHi: '12 वैदिक राशियाँ (मेष से मीन तक संपूर्ण परिचय)',
    titleEn: 'The 12 Rashis (Zodiac Signs, Elements & Lords)',
    subtitleHi: 'तत्व, स्वभाव (चर/स्थिर/द्विस्वभाव) और राशि स्वामी',
    subtitleEn: 'Elements, Modalities, and Planetary Rulership',
    bodyHi: 'राशि चक्र के 360° को 30°-30° की 12 राशियों में बाँटा गया है: 1. मेष (मंगल, अग्नि, चर), 2. वृषभ (शुक्र, पृथ्वी, स्थिर), 3. मिथुन (बुध, वायु, द्विस्वभाव), 4. कर्क (चंद्र, जल, चर), 5. सिंह (सूर्य, अग्नि, स्थिर), 6. कन्या (बुध, पृथ्वी, द्विस्वभाव), 7. तुला (शुक्र, वायु, चर), 8. वृश्चिक (मंगल, जल, स्थिर), 9. धनु (गुरु, अग्नि, द्विस्वभाव), 10. मकर (शनि, पृथ्वी, चर), 11. कुंभ (शनि, वायु, स्थिर), 12. मीन (गुरु, जल, द्विस्वभाव)।',
    bodyEn: 'The 360° sidereal zodiac divides into 12 signs of 30°: Aries (Mars/Fire), Taurus (Venus/Earth), Gemini (Mercury/Air), Cancer (Moon/Water), Leo (Sun/Fire), Virgo (Mercury/Earth), Libra (Venus/Air), Scorpio (Mars/Water), Sagittarius (Jupiter/Fire), Capricorn (Saturn/Earth), Aquarius (Saturn/Air), Pisces (Jupiter/Water).',
    keyPointsHi: ['अग्नि राशियाँ (1,5,9) नेतृत्व व उत्साह देती हैं', 'पृथ्वी राशियाँ (2,6,10) व्यवहारिकता व स्थायित्व लाती हैं', 'वायु (3,7,11) संवाद व जल (4,8,12) संवेदनशीलता के प्रतीक हैं'],
    keyPointsEn: ['Fire signs (1,5,9): initiative & inspiration', 'Earth signs (2,6,10): practicality & material persistence', 'Air (3,7,11): intellect & networking; Water (4,8,12): emotion & intuition'],
  },
  {
    id: 'houses-all-12',
    category: 'houses',
    titleHi: 'कुंडली के 12 भाव (तनु से व्यय भाव तक)',
    titleEn: 'The 12 Bhavas (Houses of Vedic Kundli)',
    subtitleHi: 'केंद्र, त्रिकोण, उपचय, मारक और त्रिक भावों का अर्थ',
    subtitleEn: 'Kendra, Trikona, Upachaya, Maraka & Dusthana classifications',
    bodyHi: '1. लग्न (व्यक्तित्व, देह), 2. धन-कुटुंब-वाणी, 3. पराक्रम-सहोदर-कौशल, 4. सुख-माता-घर-वाहन, 5. संतान-बुद्धि-प्रेम, 6. रोग-ऋण-शत्रु-प्रतियोगिता, 7. विवाह-साझेदारी, 8. आयु-गूढ़ ज्ञान-परिवर्तन, 9. भाग्य-धर्म-उच्च शिक्षा, 10. कर्म-करियर-प्रतिष्ठा, 11. आय-लाभ-मित्र, 12. व्यय-विदेश-मोक्ष।',
    bodyEn: '1st Self/Body, 2nd Wealth/Speech/Family, 3rd Courage/Siblings, 4th Home/Mother/Vehicles, 5th Intellect/Children/Romance, 6th Service/Health/Competition, 7th Marriage/Business, 8th Transformation/Longevity, 9th Fortune/Dharma, 10th Career/Status, 11th Gains/Network, 12th Expenses/Foreign/Moksha.',
    keyPointsHi: ['केंद्र (1,4,7,10) जीवन के स्तंभ हैं', 'त्रिकोण (1,5,9) सौभाग्य व पूर्व-पुण्य स्थान हैं', 'उपचय (3,6,10,11) समय के साथ निरंतर वृद्धि देते हैं'],
    keyPointsEn: ['Kendra (1,4,7,10): structural pillars of life', 'Trikona (1,5,9): grace, wisdom and fortune', 'Upachaya (3,6,10,11): grow stronger with age and effort'],
  },
  {
    id: 'planets-all-9',
    category: 'planets',
    titleHi: 'नवग्रह परिचय — सूर्य से केतु तक कारकत्व व उच्च-नीच राशियाँ',
    titleEn: 'The 9 Grahas (Significations, Exaltation & Debilitation)',
    subtitleHi: 'प्रत्येक ग्रह की उच्च, नीच और स्वराशि तालिका',
    subtitleEn: 'Core planetary traits and classical dignities',
    bodyHi: 'सूर्य (आत्मा, पिता, प्रशासन — उच्च मेष, नीच तुला), चंद्र (मन, माता — उच्च वृषभ, नीच वृश्चिक), मंगल (ऊर्जा, भूमि — उच्च मकर, नीच कर्क), बुध (बुद्धि, व्यापार — उच्च कन्या, नीच मीन), गुरु (ज्ञान, संतान, धन — उच्च कर्क, नीच मकर), शुक्र (विवाह, कला, वाहन — उच्च मीन, नीच कन्या), शनि (कर्म, न्याय, आयु — उच्च तुला, नीच मेष), राहु (विस्तार, तकनीक, विदेश), केतु (मोक्ष, शोध, अंतर्ज्ञान)।',
    bodyEn: 'Sun (Soul/Authority — Exalt Aries), Moon (Mind/Emotions — Exalt Taurus), Mars (Courage/Land — Exalt Capricorn), Mercury (Intellect/Commerce — Exalt Virgo), Jupiter (Wisdom/Fortune — Exalt Cancer), Venus (Love/Luxury — Exalt Pisces), Saturn (Discipline/Longevity — Exalt Libra), Rahu (Amplification/Foreign/Tech), Ketu (Detachment/Research/Moksha).',
    keyPointsHi: ['वक्री (Retrograde) ग्रह में चेष्टा बल अधिक होता है', 'सूर्य के अत्यंत समीप ग्रह अस्त (Combust) कहलाता है', 'अंश-बल (0-30°) से बाल, युवा व वृद्ध अवस्था बनती है'],
    keyPointsEn: ['Retrograde planets hold high Cheshta Bala (internal intensity)', 'Planets very close to the Sun become Combust', 'Degree 12°-18° in odd signs yields full Yuva (youthful) strength'],
  },
  {
    id: 'nakshatras-27',
    category: 'nakshatras',
    titleHi: '27 नक्षत्र (अश्विनी से रेवती तक — स्वामी, गण, नाड़ी)',
    titleEn: 'All 27 Nakshatras (Lords, Gana & Nadi)',
    subtitleHi: 'प्रत्येक नक्षत्र 13°20′ और 4 चरणों (3°20′ प्रत्येक) में विभाजित',
    subtitleEn: 'Lunar Mansions & Vimshottari Lordship Cycle',
    bodyHi: 'राशि चक्र के 27 नक्षत्र 9 ग्रहों के क्रम में (केतु, शुक्र, सूर्य, चंद्र, मंगल, राहु, गुरु, शनि, बुध) तीन बार दोहराए जाते हैं: अश्विनी-मघा-मूल (केतु), भरणी-पू.फाल्गुनी-पूर्वाषाढ़ा (शुक्र), कृत्तिका-उ.फाल्गुनी-उत्तराषाढ़ा (सूर्य), रोहिणी-हस्त-श्रवण (चंद्र), मृगशिरा-चित्रा-धनिष्ठा (मंगल), आर्द्रा-स्वाति-शतभिषा (राहु), पुनर्वसु-विशाखा-पू.भाद्रपद (गुरु), पुष्य-अनुराधा-उ.भाद्रपद (शनि), आश्लेषा-ज्येष्ठा-रेवती (बुध)।',
    bodyEn: 'The 27 Nakshatras repeat the 9-planet Ketu-to-Mercury cycle thrice: Ashwini/Magha/Moola (Ketu), Bharani/P.Phalguni/P.Ashadha (Venus), Krittika/U.Phalguni/U.Ashadha (Sun), Rohini/Hasta/Shravana (Moon), Mrigashira/Chitra/Dhanishta (Mars), Ardra/Swati/Shatabhisha (Rahu), Punarvasu/Vishakha/P.Bhadrapada (Jupiter), Pushya/Anuradha/U.Bhadrapada (Saturn), Ashlesha/Jyeshtha/Revati (Mercury).',
    keyPointsHi: ['प्रत्येक नक्षत्र के 4 चरण (Pada) सीधे नवांश से जुड़ते हैं', 'मिलान में नक्षत्र से ही नाड़ी, गण, योनि और तारा निकलती है', 'नक्षत्र स्वामी ही जातक की प्रथम विम्शोत्तरी महादशा तय करता है'],
    keyPointsEn: ['Each Nakshatra has 4 Padas mapping directly to D9 Navamsha', 'Ashtakoota matching derives Nadi, Gana, Yoni & Tara from Moon Nakshatra', 'Birth Nakshatra lord sets the opening Vimshottari Mahadasha'],
  },
  {
    id: 'vargas-16',
    category: 'vargas',
    titleHi: '16 पारंपरिक शोडषवर्ग चार्ट एवं उनका विशेष फलक्षेत्र',
    titleEn: 'The 16 Classical Shodashvarga Divisional Charts',
    subtitleHi: 'पराशर मुनि द्वारा निर्दिष्ट D1 से D60 तक सूक्ष्म विश्लेषण',
    subtitleEn: 'Brihat Parashara Hora Shastra Divisional Hierarchy',
    bodyHi: 'D1 राशि (संपूर्ण जीवन), D2 होरा (धन-संपत्ति), D3 द्रेष्काण (साहस व सहोदर), D4 चतुर्थांश (घर, भूमि व वाहन सुख), D7 सप्तांश (संतान एवं सृजन), D9 नवांश (विवाह, धर्म व आंतरिक बल), D10 दशमांश (करियर, पद व यश), D12 द्वादशांश (माता-पिता व वंश), D16 षोडशांश (वाहन व भौतिक सुख), D20 विंशांश (भक्ति व साधना), D24 चतुर्विंशांश (उच्च शिक्षा), D27 भांश (शारीरिक शक्ति), D30 त्रिशांश (चुनौतियाँ व सावधानी), D40 खवेदांश (मातृकुल शुभता), D45 अक्षवेदांश (पितृकुल व चरित्र), D60 षष्ट्यांश (समग्र पूर्वकर्म सार)।',
    bodyEn: 'D1 Rashi (Life foundation), D2 Hora (Wealth), D3 Drekkana (Siblings/Courage), D4 Chaturthamsha (Assets/Property), D7 Saptamsha (Children), D9 Navamsha (Marriage/Dharma), D10 Dashamsha (Profession), D12 Dwadashamsha (Parents), D16 Shodashamsha (Vehicles/Luxuries), D20 Vimshamsha (Spirituality), D24 Siddhamsha (Education), D27 Bhamsa (Vitality), D30 Trimshamsha (Challenges), D40 Khavedamsha (Maternal karma), D45 Akshavedamsha (Paternal karma), D60 Shashtiamsha (Root karmic balance).',
    keyPointsHi: ['Shadvarga (D1,D2,D3,D9,D12,D30) आधारभूत वर्गीकरण है', 'Dashavarga व Shodashvarga उच्चस्तरीय सूक्ष्म परीक्षण देते हैं', 'अतिरिक्त D5, D6, D8, D11, D81 प्रायोगिक/अतिरिक्त श्रेणी में रखे गए हैं'],
    keyPointsEn: ['D1 + D9 + D10 form the essential core for daily predictions', 'High Shodashvarga dignity produces enduring real-life results', 'Additional D5, D6, D8, D11, D81 charts are documented separately'],
  },
  {
    id: 'yogas-panchanga-planetary',
    category: 'yogas',
    titleHi: '27 पंचांग योग तथा प्रमुख कुंडली राजयोग एवं दोष',
    titleEn: '27 Nitya Yogas & Key Kundli Rajyogas / Doshas',
    subtitleHi: 'विष्कंभ से वैधृति तक 27 योग व कुंडली के प्रमुख योग',
    subtitleEn: 'Panchanga Sun-Moon Nitya Yogas and Natal Yogas',
    bodyHi: 'पंचांग के 27 नित्य योग (विष्कंभ, प्रीति, आयुष्मान, सौभाग्य, शोभन, अतिगंड, सुकर्मा, धृति, शूल, गंड, वृद्धि, ध्रुव, व्याघात, हर्षण, वज्र, सिद्धि, व्यतीपात, वरीयान, परिघ, शिव, सिद्ध, साध्य, शुभ, शुक्ल, ब्रह्म, ऐंद्र, वैधृति) सूर्य व चंद्रमा के देशांतर योग से बनते हैं। कुंडली में गजकेसरी, बुधादित्य, पंच महापुरुष (रुचक, भद्र, हंस, मालव्य, शश), धर्म-कर्माधिपति, लक्ष्मी, विपरीत व नीचभंग राजयोग तथा मांगलिक/कालसर्प/पितृ दोष मुख्य हैं।',
    bodyEn: 'Panchanga 27 Nitya Yogas (Vishkambha through Vaidhriti) arise from the combined Sun+Moon longitude in 13°20′ steps. Natal charts feature Gajakesari, Budhaditya, Pancha Mahapurusha, Dharma-Karmadhipati, Lakshmi, Vipreet & Neech Bhang Raj Yogas alongside Dosha cancellation checks.',
    keyPointsHi: ['हर दोष का शास्त्रों में परिहार (Cancellation) नियम भी वर्णित है', 'योग तभी फल देते हैं जब ग्रह दशा में सक्रिय हों', 'पंचांग के 27 योग जन्मकालीन मन की सहज प्रवृत्ति दिखाते हैं'],
    keyPointsEn: ['Every classical Dosha has documented cancellation exceptions', 'Rajyogas deliver peak results during the involved planets’ Dasha', 'Panchanga Nitya Yogas reflect innate natal temperament'],
  },
];
