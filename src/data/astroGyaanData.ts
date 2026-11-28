import type { AstroGyaanItem } from '../types/kundli.ts';

export const ASTRO_GYAAN_ITEMS: AstroGyaanItem[] = [
  {
    id: 'gyaan-lagna-moon-sun',
    category: 'houses',
    questionHi: 'लग्न राशि, चंद्र राशि और सूर्य राशि में मुख्य अंतर क्या है?',
    questionEn: 'What is the difference between Lagna (Ascendant), Moon sign, and Sun sign?',
    answerHi:
      'वैदिक ज्योतिष में लग्न (प्रथम भाव) जन्म के समय पूर्वी क्षितिज पर उदय होने वाली राशि है—यह आपका शरीर, स्वभाव और संपूर्ण भाव-संरचना तय करता है। चंद्र राशि मन, भावनाओं, दशा की शुरुआत (जन्म नक्षत्र) और गोचर के सूक्ष्म परिणामों को दर्शाती है। सूर्य राशि आत्मा, तेज, पद-प्रतिष्ठा और मासिक संक्रांति चक्र का आधार है।',
    answerEn:
      'In Vedic astrology, Lagna (Ascendant) sets the 12-house framework and physical/life trajectory. Moon sign (Chandra Rashi) governs the mind, Nakshatra starting balance for Vimshottari Dasha, and Gochar results. Sun sign represents soul vitality, authority, and the solar Sankranti cycle.',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र (BPHS), अध्याय 7 व 11',
    scripturalRefEn: 'Brihat Parashara Hora Shastra (BPHS), Ch. 7 & 11',
    tags: ['lagna', 'rashi', 'moon', 'sun', 'basics'],
  },
  {
    id: 'gyaan-ayanamsa',
    category: 'planets',
    questionHi: 'सायण (Western) और निरयण (Vedic Lahiri) अयनांश में ~24° का अंतर क्यों होता है?',
    questionEn: 'Why is there a ~24° difference between Tropical (Western) and Sidereal (Lahiri) charts?',
    answerHi:
      'पृथ्वी की धुरी के अयन चलन (Precession of Equinoxes) के कारण हर ~72 वर्षों में विषुव बिंदु लगभग 1° पीछे खिसकता है। वैदिक ज्योतिष स्थिर तारों (चित्रा 180°) के सापेक्ष निरयण चक्र का उपयोग करता है। वर्तमान में लाहिड़ी (Chitra Paksha) अयनांश लगभग 24°13′ है, इसलिए राशियों व नक्षत्रों की सटीक गणना हेतु Swiss Ephemeris लाहिड़ी अयनांश आवश्यक है।',
    answerEn:
      'Due to the axial precession of Earth (~50.29″ per year), the vernal equinox shifts backward against fixed stars. Vedic Jyotish uses the sidereal zodiac anchored to Chitra (Spica at 180°), which currently differs from the tropical zodiac by ~24°13′ (Lahiri Ayanamsa).',
    scripturalRefHi: 'सूर्य सिद्धांत एवं भारतीय पंचांग सुधार समिति (Lahiri Chitra Paksha)',
    scripturalRefEn: 'Surya Siddhanta & Lahiri Chitra Paksha Convention',
    tags: ['ayanamsa', 'lahiri', 'sidereal', 'swiss ephemeris'],
  },
  {
    id: 'gyaan-bhava-chalit',
    category: 'houses',
    questionHi: 'राशि कुंडली (D1) और भाव चलित (Bhava Chalit) दोनों देखना क्यों जरूरी है?',
    questionEn: 'Why should both Rashi (D1) and Bhava Chalit (Sripati) charts be examined?',
    answerHi:
      'राशि कुंडली (Whole Sign) से ग्रह की राशिगत मर्यादा, दृष्टि और स्वामित्व देखा जाता है। परंतु यदि जन्म के समय लग्न राशि के आरंभ या अंत में हो, तो मध्य-संधि (Sripati cusps) के अनुसार कोई ग्रह अगले या पिछले भाव के फल दे सकता है। इसलिए बृहत् पाराशर होरा शास्त्र व श्रीपति पद्धति दोनों का समन्वय सटीक फलकथन देता है।',
    answerEn:
      'The Rashi chart shows sign lordship, dignity, and aspects cleanly, whereas Sripati Bhava Chalit divides house sandhis around the exact ascendant degree and Midheaven (MC). A planet near a sign boundary can express results in an adjacent Bhava Chalit house while keeping its Rashi sign strength.',
    scripturalRefHi: 'श्रीपति पद्धति व बृहत् पाराशर होरा शास्त्र (भाव स्पष्ट)',
    scripturalRefEn: 'Sripati Paddhati & BPHS (Bhava Sphuta)',
    tags: ['bhava chalit', 'sripati', 'houses', 'cusp'],
  },
  {
    id: 'gyaan-retrograde',
    category: 'planets',
    questionHi: 'वक्री (Retrograde) ग्रह हमेशा अशुभ होते हैं या बलवान?',
    questionEn: 'Are retrograde (Vakri) planets always negative or actually strong?',
    answerHi:
      'वक्री अवस्था पृथ्वी से देखने पर ग्रह की विपरीत प्रतीत होने वाली गति है (सूर्य व चंद्र कभी वक्री नहीं होते, राहु-केतु सदैव वक्री रहते हैं)। पराशर व उत्तरकालामृत के अनुसार वक्री ग्रह चेष्टाबल से संपन्न होते हैं—शुभ ग्रह वक्री होकर अधिक गहन व पुष्ट फल देते हैं, जबकि पाप ग्रह वक्री होने पर कार्य में विलंब या पुनर्विचार के बाद मजबूत परिणाम देते हैं।',
    answerEn:
      'Retrograde motion boosts a planet’s Chesta Bala (motional strength). Classical texts like Uttara Kalamrita note that Vakri benefics become extra potent, while Vakri malefics produce results after persistence, re-evaluation, or unconventional effort rather than simple negation.',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र (चेष्टाबल) व उत्तरकालामृत',
    scripturalRefEn: 'BPHS (Chesta Bala) & Uttara Kalamrita',
    tags: ['vakri', 'retrograde', 'chesta bala', 'shadbala'],
  },
  {
    id: 'gyaan-combust',
    category: 'planets',
    questionHi: 'ग्रह का अस्त (Combust / Asta) होना क्या होता है और इसके अपवाद क्या हैं?',
    questionEn: 'What does planetary combustion (Asta) mean and what are its exceptions?',
    answerHi:
      'जब कोई तारा-ग्रह (मंगल, बुध, गुरु, शुक्र, शनि) सूर्य के अत्यधिक निकट (जैसे बुध 14°, शुक्र 10°, गुरु 11°, शनि 15°, मंगल 17°) आ जाता है तो बाह्य प्रकाश से उसकी चमक दब जाती है। तथापि यदि अस्त ग्रह स्वराशि, उच्च, या नवांश में बली हो, अथवा बुध आदित्य योग बना रहा हो, तो उसके आंतरिक गुण नष्ट नहीं होते—बस बाह्य अभिव्यक्ति में विनम्रता व समय लगता है।',
    answerEn:
      'A planet within Surya Siddhanta’s orb of the Sun becomes Asta (combust), muting outward expression of its significations. However, if the combust planet is in own/exalted sign or strong in D9, its core promise remains protected—it works quietly behind the scenes.',
    scripturalRefHi: 'सूर्य सिद्धांत व फलदीपिका (अस्त अध्याय)',
    scripturalRefEn: 'Surya Siddhanta & Phaladeepika',
    tags: ['combust', 'asta', 'sun', 'budh aditya'],
  },
  {
    id: 'gyaan-yogakaraka',
    category: 'planets',
    questionHi: 'योगकारक (Yogakaraka) और मारक (Maraka) ग्रह कैसे निर्धारित होते हैं?',
    questionEn: 'How are Yogakaraka and Maraka planets determined for a Lagna?',
    answerHi:
      'जब कोई एक ही ग्रह केंद्र (1, 4, 7, 10) और त्रिकोण (1, 5, 9) दोनों भावों का स्वामी बन जाए, तो वह सर्वोत्तम योगकारक बन जाता है—जैसे वृषभ व तुला लग्न के लिए शनि, कर्क व सिंह लग्न के लिए मंगल, और मकर व कुंभ लग्न के लिए शुक्र। वहीं 2री और 7वीं भाव के स्वामी (मारक स्थान) आयु व स्वास्थ्य परिवर्तन की दशाओं में संवेदनशील भूमिका निभाते हैं।',
    answerEn:
      'A planet owning both a Kendra (1, 4, 7, 10) and a Trikona (5, 9) becomes a premier Yogakaraka (e.g., Saturn for Taurus/Libra, Mars for Cancer/Leo, Venus for Capricorn/Aquarius). Lords of the 2nd and 7th houses act as Marakas and indicate health vigilance during their Dashas.',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र (अध्याय 34 — योगकारक व मारक)',
    scripturalRefEn: 'BPHS Ch. 34 (Functional Benefics & Marakas)',
    tags: ['yogakaraka', 'maraka', 'kendra', 'trikona'],
  },
  {
    id: 'gyaan-manglik',
    category: 'yogas_doshas',
    questionHi: 'मांगलिक (कुज) दोष कब बनता है और इसके वास्तविक शास्त्रीय भंग (परिहार) क्या हैं?',
    questionEn: 'When does Manglik Dosha occur and what are its authentic classical cancellations?',
    answerHi:
      'लग्न, चंद्र या शुक्र से 1, 2 (मिथुन/कन्या अपवाद), 4, 7, 8 या 12वें भाव में मंगल होने पर कुज दोष माना जाता है। किंतु यदि मंगल स्वराशि (मेष/वृश्चिक), उच्च (मकर), गुरु/शुक्र की शुभ दृष्टि में हो, दोनों पत्रिकाओं में मांगलिक योग संतुलित हो, या 28–30 वर्ष की परिपक्वता के बाद मंगल केंद्र में हो, तो दोष स्वतः शांत या परिहृत हो जाता है।',
    answerEn:
      'Mars in houses 1, 2, 4, 7, 8, or 12 from Lagna/Moon/Venus forms Kuja Dosha. Classical texts list clear cancellations: Mars in Aries/Scorpio/Capricorn, strong Jupiter/Venus aspect on Mars or the 7th house, matching Dosha in partner chart, or maturity of Mars after age 28.',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र व मुहूर्त चिंतामणि (विवाह प्रकरण)',
    scripturalRefEn: 'BPHS & Muhurta Chintamani (Vivaha Prakarana)',
    tags: ['manglik', 'kuja dosha', 'marriage', 'cancellation'],
  },
  {
    id: 'gyaan-kaalsarp',
    category: 'yogas_doshas',
    questionHi: 'क्या कालसर्प योग वास्तव में प्राचीन ग्रंथों में वर्णित है या आधुनिक व्याख्या है?',
    questionEn: 'Is Kaal Sarp Yoga described in ancient BPHS or is it a later synthesis?',
    answerHi:
      'बृहत् पाराशर होरा शास्त्र में "कालसर्प योग" नाम का पृथक् अध्याय नहीं मिलता; प्राचीन ग्रंथों में इसे राहु-केतु अक्ष (सर्प योग / नाभस आकृति योग) के रूप में देखा गया है। यदि सभी सात ग्रह राहु-केतु के मध्य हों तब भी गुरु, लग्नेश या चंद्र के केंद्र में बली होने से यह व्यक्ति को असाधारण संघर्ष के बाद उच्च सफलता भी देता है—इससे भयभीत होने की आवश्यकता नहीं है।',
    answerEn:
      'Ancient classics like BPHS do not list "Kaal Sarp Dosha" by name; they analyze Rahu-Ketu nodal enclosure alongside Nabhasa and Raja Yogas. Even when all 7 planets lie on one side of the Rahu-Ketu axis, strong benefics or Lagna lord turn intense focus into remarkable rise.',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र (नाभस योग) व सारावली',
    scripturalRefEn: 'BPHS (Nabhasa Yogas) & Saravali',
    tags: ['kaal sarp', 'rahu', 'ketu', 'myth vs fact'],
  },
  {
    id: 'gyaan-neechabhanga',
    category: 'yogas_doshas',
    questionHi: 'नीचभंग राजयोग (Neechabhanga Rajayoga) कैसे बनता है और क्या फल देता है?',
    questionEn: 'How does Neechabhanga Rajayoga cancel debilitation and lift a chart?',
    answerHi:
      'यदि कोई नीच ग्रह हो, तो उसका राशि स्वामी या उस राशि में उच्च होने वाला ग्रह लग्न अथवा चंद्र से केंद्र (1, 4, 7, 10) में स्थित हो, या नीच ग्रह पर उसके नीच-राशि स्वामी की दृष्टि हो, अथवा वह ग्रह नवांश (D9) में उच्च का हो—तो नीचता भंग होकर राजयोग बन जाता है। ऐसा व्यक्ति प्रारंभिक चुनौतियों को पार कर असाधारण उपलब्धि प्राप्त करता है।',
    answerEn:
      'Debilitation is cancelled when the dispositor of the debilitated planet or the planet exalted in that sign sits in a Kendra from Lagna or Moon, or when the debilitated planet gains exaltation in D9 Navamsa. It turns early obstacles into resilient success.',
    scripturalRefHi: 'फलदीपिका (अध्याय 7) व मानसागरी',
    scripturalRefEn: 'Phaladeepika Ch. 7 & Mansagari',
    tags: ['neechabhanga', 'rajayoga', 'debilitation', 'd9'],
  },
  {
    id: 'gyaan-panchmahapurusha',
    category: 'yogas_doshas',
    questionHi: 'पंचमहापुरुष योग (रूचक, भद्र, हंस, मालव्य, शश) कब पूर्ण फलित होते हैं?',
    questionEn: 'When do the Pancha Mahapurusha Yogas give full results?',
    answerHi:
      'मंगल (रूचक), बुध (भद्र), गुरु (हंस), शुक्र (मालव्य) और शनि (शश)—इनमें से कोई ग्रह अपनी स्वराशि, मूलत्रिकोण या उच्च राशि में होकर लग्न से केंद्र (1, 4, 7, 10) में हो, तब पंचमहापुरुष योग बनता है। पूर्ण फल के लिए ग्रह अस्त न हो, षड्बल में सबल हो, और उसकी महादशा/अंतर्दशा जीवन के सक्रिय वर्षों में आए।',
    answerEn:
      'Formed when Mars (Ruchaka), Mercury (Bhadra), Jupiter (Hamsa), Venus (Malavya), or Saturn (Shasha) occupies own/exalted sign in a Kendra (1, 4, 7, 10) from Lagna. Full fruition requires the planet to be uncombust, strong in Shadbala, and activated by Dasha.',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र व बृहज्जातक (अध्याय 14)',
    scripturalRefEn: 'BPHS & Brihat Jataka Ch. 14',
    tags: ['mahapurusha', 'hamsa', 'malavya', 'ruchaka', 'shasha'],
  },
  {
    id: 'gyaan-kemadruma',
    category: 'yogas_doshas',
    questionHi: 'केमद्रुम योग और उसका त्वरित भंग कैसे जाँचा जाता है?',
    questionEn: 'How is Kemadruma Yoga diagnosed and cancelled?',
    answerHi:
      'चंद्रमा से द्वितीय और द्वादश दोनों भावों में कोई ग्रह (राहु-केतु को छोड़कर) न हो तो केमद्रुम योग कहा जाता है। परंतु यदि लग्न या चंद्रमा से केंद्र में कोई ग्रह बैठा हो, या चंद्र पर शुभ गुरु की दृष्टि हो, या चंद्र नवांश में बली हो—तो केमद्रुम भंग होकर "कल्पद्रुम/शुभ चंद्र" योग में बदल जाता है।',
    answerEn:
      'Kemadruma occurs when both the 2nd and 12th houses from the Moon have no planets (excluding nodes). However, any planet in a Kendra from Lagna or Moon, or Jupiter’s aspect on Moon, cancels it completely—turning solitude into self-made resilience.',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र व सारावली (चंद्र योग)',
    scripturalRefEn: 'BPHS & Saravali (Chandra Yogas)',
    tags: ['kemadruma', 'moon', 'cancellation'],
  },
  {
    id: 'gyaan-vimshottari-5level',
    category: 'dasha_gochar',
    questionHi: 'विम्शोत्तरी दशा के 5 स्तर (महादशा से प्राण दशा तक) और वर्ष मान (365.2425 vs 360) क्या हैं?',
    questionEn: 'What are the 5 levels of Vimshottari Dasha and year-length conventions (365.2425 vs 360)?',
    answerHi:
      'जन्म के समय चंद्र नक्षत्र की शेष अंश-कला से 120 वर्षीय विम्शोत्तरी महादशा प्रारंभ होती है, जो आगे अंतर्दशा → प्रत्यंतर्दशा → सूक्ष्म → प्राण दशा तक सूक्ष्म घटनाओं (दिनों व घंटों) का संकेत देती है। आधुनिक पंचांग सौर वर्ष (365.2425 दिन) या नाक्षत्र वर्ष (365.25636 दिन) का उपयोग करते हैं, जबकि कुछ पारंपरिक आचार्यों में सावन 360 दिन का भी प्रयोग होता है—दोनों सेटिंग्स आप अपनी आवश्यकतानुसार बदल सकते हैं।',
    answerEn:
      'Vimshottari spans 120 years across 5 nested layers (Mahadasha → Antardasha → Pratyantardasha → Sookshma → Prana). Calendar dates depend slightly on whether 1 year equals Solar Gregorian (365.2425 days), Sidereal (365.25636 days), or Savana (360 days).',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र (अध्याय 46 — दशाफल)',
    scripturalRefEn: 'BPHS Ch. 46 (Vimshottari Dasha System)',
    tags: ['vimshottari', 'dasha', 'prana', '365.2425', '360'],
  },
  {
    id: 'gyaan-sadesati-dhaiya',
    category: 'dasha_gochar',
    questionHi: 'शनि की साढ़ेसाती और ढैय्या का सही फल दशा व अष्टकवर्ग से कैसे देखें?',
    questionEn: 'How should Saturn’s Sade Sati and Dhaiya be evaluated with Dasha and Ashtakvarga?',
    answerHi:
      'जब गोचर शनि जन्म चंद्र से 12वें, 1ले और 2रे भाव में आता है तो ~7.5 वर्ष की साढ़ेसाती होती है; 4थे या 8वें में आने पर ढैय्या होती है। किंतु यह केवल तभी कष्टप्रद होती है जब जन्म कुंडली में चंद्र/शनि निर्बल हों, अष्टकवर्ग में उस राशि के बिंदु 25 से कम हों और प्रतिकूल दशा चल रही हो। यदि शनि योगकारक हो या सर्वाष्टकवर्ग बिंदु 30+ हों, तो साढ़ेसाती पदोन्नति, अनुशासन व स्थायी संपत्ति भी देती है।',
    answerEn:
      'Sade Sati occurs as Saturn transits the 12th, 1st, and 2nd signs from natal Moon; Dhaiya is the 4th or 8th transit. Rather than blanket fear, BPHS and Ashtakvarga check Saturn’s BAV (4+ bindus) and SAV (28+ bindus) alongside active Dasha—strong scores often bring career stability and authority.',
    scripturalRefHi: 'फलदीपिका (गोचर अध्याय) व अष्टकवर्ग सिद्धांत',
    scripturalRefEn: 'Phaladeepika (Gochar) & Ashtakvarga Principles',
    tags: ['sade sati', 'dhaiya', 'shani', 'ashtakvarga', 'gochar'],
  },
  {
    id: 'gyaan-d9-navamsa',
    category: 'vargas',
    questionHi: 'नवांश (D9) को कुंडली की आत्मा क्यों कहा गया है—विशेषकर विवाह और बल के लिए?',
    questionEn: 'Why is Navamsa (D9) called the soul of the chart for marriage and planetary strength?',
    answerHi:
      'लग्न कुंडली (D1) बीज या वृक्ष है, तो नवांश (D9) उसका फल है। यदि कोई ग्रह D1 में उच्च का दिखे पर D9 में नीच या शत्रु राशि में चला जाए, तो उसका फल कमजोर पड़ जाता है; इसके विपरीत D9 में स्वराशि, वर्गोत्तम या उच्च का ग्रह सामान्य दिखने वाली कुंडली को भी श्रेष्ठ बना देता है। विवाह, जीवनसाथी का स्वभाव और उत्तरार्ध जीवन का बल D9 के बिना अधूरा है।',
    answerEn:
      'If D1 Rashi is the tree, D9 Navamsa (1/9th of a sign = 3°20′) is its fruit. A planet Vargottama (same sign in D1 and D9) or dignified in D9 consistently delivers strong results, whereas marriage quality and spouse harmony depend primarily on the D9 Ascendant, 7th house, and Venus/Jupiter in D9.',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र (अध्याय 6 — षोडशवर्ग)',
    scripturalRefEn: 'BPHS Ch. 6 (Shodashvarga) & Jataka Parijata',
    tags: ['navamsa', 'd9', 'vargottama', 'marriage', 'vargas'],
  },
  {
    id: 'gyaan-d10-d60',
    category: 'vargas',
    questionHi: 'करियर के लिए दशमांश (D10) और सूक्ष्म कर्म के लिए षष्ट्यंश (D60) का क्या महत्व है?',
    questionEn: 'How are Dashamsha (D10) for career and Shashtiamsha (D60) for fine karma interpreted?',
    answerHi:
      'दशमांश (D10) एक राशि के 10 भाग (प्रत्येक 3°) करके बनाया जाता है—यह पद, व्यवसाय, प्रशासनिक सम्मान और कार्यक्षेत्र की दिशा स्पष्ट करता है। षष्ट्यंश (D60) 0°30′ (30 कला) की सूक्ष्म इकाई है जिसे पाराशर ने 16 वर्गों में सर्वाधिक 5 विश्वोपक बल दिए हैं; यह जुड़वाँ जन्मों (twins) में भी सूक्ष्म अंतर और पूर्वजन्म संस्कार को दिखाता है।',
    answerEn:
      'Dashamsha (D10, 3° segments) isolates professional elevation, status, and career domain. Shashtiamsha (D60, 0°30′ segments) carries the highest Vimsopaka weightage in BPHS, distinguishing even twin births and illuminating deep karmic strength.',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र (अध्याय 6 व 7 — वर्ग बल)',
    scripturalRefEn: 'BPHS Ch. 6 & 7 (Varga Weightage)',
    tags: ['d10', 'dashamsha', 'd60', 'career', 'twins'],
  },
  {
    id: 'gyaan-shadbala-ashtakvarga',
    category: 'vargas',
    questionHi: 'षड्बल (Shadbala) और अष्टकवर्ग (Ashtakvarga) के बिंदु व्यावहारिक जीवन में कैसे पढ़े जाते हैं?',
    questionEn: 'How do Shadbala Rupas and Ashtakvarga Bindus translate to real-life results?',
    answerHi:
      'षड्बल छह स्रोतों (स्थान, दिग्, काल, चेष्टा, नैसर्गिक, दृग्बल) से ग्रह की वास्तविक ऊर्जा को रूपा (Rupas) में मापता है—यदि अनुपात ≥ 1.00 हो तो ग्रह अपनी दशा देने में पूर्ण सक्षम होता है। वहीं सर्वाष्टकवर्ग के कुल 337 बिंदु 12 भावों में बँटते हैं: किसी भाव में 28 से अधिक बिंदु हों तो वह भाव (जैसे 10वाँ करियर या 11वाँ लाभ) स्वतः समृद्ध फल देता है।',
    answerEn:
      'Shadbala measures planetary power across six dimensions in Rupas (ratio ≥ 1.0 indicates adequate strength to deliver Dasha promises). Sarvashtakvarga distributes 337 total bindus across 12 signs: houses with 28+ bindus perform smoothly even during moderate transits.',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र (षड्बल व अष्टकवर्ग अध्याय)',
    scripturalRefEn: 'BPHS (Shadbala & Ashtakvarga)',
    tags: ['shadbala', 'ashtakvarga', '337', 'rupas', 'bindus'],
  },
  {
    id: 'gyaan-gemstone-rules',
    category: 'remedies',
    questionHi: 'रत्न (Gemstone) धारण करने का सही शास्त्रीय नियम क्या है—राशि देखकर या लग्न व कारकत्व देखकर?',
    questionEn: 'What is the safe Vedic rule for wearing gemstones—Moon sign or Lagna Yogakaraka?',
    answerHi:
      'शास्त्रों के अनुसार रत्न कभी केवल चंद्र राशि या किसी अशुभ (6, 8, 12) भाव के स्वामी के लिए नहीं पहनना चाहिए। रत्न सदैव लग्नेश, पंचमेश या नवमेश (त्रिकोण व योगकारक शुभ ग्रह) की ऊर्जा बढ़ाने के लिए पहना जाता है—वह भी तब जब वह ग्रह कुंडली में शुभ होकर अंश या बल में कमजोर हो। मारक व त्रिक भावों के स्वामियों के लिए रत्न के बजाय मंत्र व दान श्रेष्ठ उपाय हैं।',
    answerEn:
      'Gemstones amplify a planet’s rays indiscriminately, so classical Jyotish restricts them to functional benefics (1st, 5th, or 9th lords, or Yogakarakas) that are well-placed yet low in strength. For 6th/8th/12th lords or Marakas, Mantra Japa and charitable Daan are far safer and effective.',
    scripturalRefHi: 'रत्नपरीक्षा व बृहत् पाराशर होरा शास्त्र (शांति उपाय)',
    scripturalRefEn: 'Ratna Pariksha & BPHS Remedial Principles',
    tags: ['gemstone', 'ratna', 'remedies', 'mantra'],
  },
  {
    id: 'gyaan-mantra-daan',
    category: 'remedies',
    questionHi: 'मंत्र जप, दान और सात्विक आचरण का ग्रह दोष शांति में क्या वैज्ञानिक व शास्त्रीय आधार है?',
    questionEn: 'Why do classical texts prioritize Mantra, Daan, and ethical conduct over expensive rituals?',
    answerHi:
      'पाराशर ने सभी शांति अध्यायों में मन और कर्म के शुद्धिकरण को प्रथम स्थान दिया है। मंत्र ध्वनि-कंपन से मानसिक एकाग्रता व संकल्‍प शक्ति बढ़ाता है, जबकि ग्रह-संबंधित दान (जैसे शनि के लिए जरूरतमंदों की सेवा, गुरु के लिए विद्या-दान) अहंकार को कम कर कर्म-संतुलन स्थापित करता है। सच्चा उपाय सरल, सात्विक और निरंतर होना चाहिए, खर्चीला या भयभीत करने वाला नहीं।',
    answerEn:
      'Parashara places mental discipline, Satvik conduct, Mantra resonance, and compassionate charity (Daan) above costly ceremonies. Mantras focus intention and nervous balance, while selfless Daan directly addresses the karmic imbalance signified by a challenged house or planet.',
    scripturalRefHi: 'बृहत् पाराशर होरा शास्त्र (शांति अध्याय) व गरुड़ पुराण',
    scripturalRefEn: 'BPHS (Shanti Adhyaya) & Classical Remedial Tradition',
    tags: ['mantra', 'daan', 'remedies', 'ethics'],
  },
];
