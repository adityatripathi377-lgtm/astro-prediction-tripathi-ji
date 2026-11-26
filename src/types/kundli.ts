export type LanguageCode = 'hi' | 'en';
export type ExperienceMode = 'beginner' | 'pro';

export type AyanamsaCode =
  | 'LAHIRI'
  | 'KP'
  | 'RAMAN'
  | 'FAGAN_BRADLEY'
  | 'YUKTESHWAR'
  | 'TRUE_CITRA';

export type NodeType = 'MEAN' | 'TRUE';
export type HouseSystemCode = 'W' | 'E' | 'P' | 'C';

export interface CalculationSettings {
  ayanamsa: AyanamsaCode;
  nodeType: NodeType;
  houseSystem: HouseSystemCode;
}

export interface CityOption {
  id: string;
  nameHi: string;
  nameEn: string;
  stateOrCountry: string;
  country?: string;
  state?: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface BirthDetails {
  name: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm or HH:mm:ss (24-hour)
  city: CityOption;
  relation?: string; // Self, Spouse, Child, Parent, Client
  settings?: CalculationSettings;
}

export interface SavedKundliProfile {
  id: string;
  createdAt: string;
  relation?: string;
  birthDetails: BirthDetails;
}

export interface SavedReportRecord {
  id: string;
  profileId?: string;
  reportType: string;
  title: string;
  summary: string;
  createdAt: string;
  birthDetails?: BirthDetails;
}

export type GrahaId =
  | 'Surya'
  | 'Chandra'
  | 'Mangal'
  | 'Budha'
  | 'Guru'
  | 'Shukra'
  | 'Shani'
  | 'Rahu'
  | 'Ketu';

export type DignityState =
  | 'उच्च'
  | 'मूलत्रिकोण'
  | 'स्वराशि'
  | 'मित्र राशि'
  | 'सम राशि'
  | 'शत्रु राशि'
  | 'नीच';

export interface PlanetPosition {
  id: GrahaId;
  nameHi: string;
  shortHi: string;
  nameEn: string;
  longitude: number; // 0-360 sidereal
  rashiIndex: number; // 0-11 (0 = Mesha, 11 = Meena)
  rashiNameHi: string;
  rashiLordHi: string;
  degreeInSign: number; // 0-30
  degreeFormatted: string; // e.g. 14°23'41"
  nakshatraIndex: number; // 0-26
  nakshatraNameHi: string;
  nakshatraLordHi: string;
  pada: number; // 1-4
  house: number; // 1-12 in D1
  bhavaChalitHouse: number; // 1-12 in Bhava Chalit
  navamsaRashiIndex: number; // 0-11 in D9
  navamsaRashiNameHi: string;
  navamsaHouse: number; // 1-12 in D9
  isRetrograde: boolean;
  isCombust: boolean;
  dignity: DignityState;
  nature: 'शुभ' | 'पाप' | 'मिश्रित';
  functionalNature: 'योगकारक' | 'कारक / शुभ' | 'सम' | 'मारक / संघर्षप्रद';
  lordshipHouses: number[];
  aspectsToHouses: number[];
  conjunctions: string[];
  speedDegPerDay: number;
}

export interface AscendantInfo {
  longitude: number;
  rashiIndex: number;
  rashiNameHi: string;
  rashiLordHi: string;
  degreeInSign: number;
  degreeFormatted: string;
  nakshatraNameHi: string;
  nakshatraLordHi: string;
  pada: number;
  navamsaRashiIndex: number;
  navamsaRashiNameHi: string;
  midheavenLongitude: number;
  midheavenFormatted: string;
  midheavenRashiNameHi: string;
}

export interface AvakahadaDetails {
  lagna: string;
  lagnaLord: string;
  rashi: string;
  rashiLord: string;
  nakshatra: string;
  nakshatraPada: number;
  nakshatraLord: string;
  varna: string;
  vashya: string;
  yoni: string;
  gan: string;
  nadi: string;
  tatva: string;
  paya: string;
  nameLetter: string;
}

export interface HouseAnalysis {
  houseNumber: number;
  bhavaNameHi: string;
  signIndex: number;
  signNameHi: string;
  cuspLongitude: number;
  lordId: GrahaId;
  lordNameHi: string;
  lordPlacedHouse: number;
  occupants: PlanetPosition[];
  aspectsFrom: string[];
  summaryHi: string;
  strengthLabel: 'प्रबल' | 'संतुलित' | 'प्रयास साध्य';
}

export interface DashaSubPeriod {
  lordId: string;
  lordNameHi: string;
  lordNameEn: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  isCurrent: boolean;
}

export interface PratyantardashaPeriod extends DashaSubPeriod {
  sookshmaStartPreview?: string;
}

export interface AntardashaPeriod {
  lordId: GrahaId;
  lordNameHi: string;
  startDate: string; // ISO YYYY-MM-DD
  endDate: string; // ISO YYYY-MM-DD
  durationMonths: number;
  isCurrent: boolean;
  pratyantardashas?: PratyantardashaPeriod[];
}

export interface MahadashaPeriod {
  lordId: GrahaId;
  lordNameHi: string;
  yearsTotal: number;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  antardashas: AntardashaPeriod[];
}

export interface TraditionalDashaEntry {
  systemId: 'yogini' | 'ashtottari' | 'chara' | 'kalachakra' | 'narayana';
  lordNameHi: string;
  lordNameEn: string;
  startDate: string;
  endDate: string;
  yearsOrMonths: string;
  isCurrent: boolean;
  themeHi: string;
  themeEn: string;
  subPeriods?: {
    lordNameHi: string;
    lordNameEn: string;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
  }[];
}

export interface MultiDashaData {
  yogini: {
    startingYoginiHi: string;
    ruleNoteHi: string;
    periods: TraditionalDashaEntry[];
  };
  ashtottari: {
    applicable: boolean;
    ruleNoteHi: string;
    periods: TraditionalDashaEntry[];
  };
  chara: {
    directionHi: string;
    ruleNoteHi: string;
    periods: TraditionalDashaEntry[];
  };
  kalachakra: {
    dehaSignHi: string;
    jeevaSignHi: string;
    ruleNoteHi: string;
    periods: TraditionalDashaEntry[];
  };
  narayana: {
    startingSignHi: string;
    ruleNoteHi: string;
    periods: TraditionalDashaEntry[];
  };
}

export interface YogaDoshaItem {
  id: string;
  titleHi: string;
  titleEn?: string;
  category: 'दोष' | 'राजयोग' | 'शुभ योग' | 'अन्य योग';
  present: boolean;
  cancelled?: boolean;
  statusLabelHi: string;
  severityOrStrengthHi: string;
  explanationHi: string;
  remedyOrGuidanceHi: string;
  involvedPlanets?: string[];
  exceptionsOrCancellationsHi?: string;
}

export interface LifeAreaAnalysis {
  id: 'career' | 'marriage' | 'love' | 'wealth' | 'education' | 'family' | 'health';
  titleHi: string;
  subtitleHi: string;
  keyHouseLabelHi: string;
  outlookLabelHi: 'अत्यंत अनुकूल' | 'सकारात्मक' | 'संतुलित' | 'धैर्य आवश्यक';
  detailedAnalysisHi: string;
  keyStrengthsHi: string[];
  practicalAdviceHi: string;
}

export interface BhinnashtakvargaRow {
  planetId: Exclude<GrahaId, 'Rahu' | 'Ketu'>;
  planetNameHi: string;
  bindusByRashi: number[];
  totalBindus: number;
  contributors: {
    contributorHi: string;
    marks: number[];
    total: number;
  }[];
}

export interface SarvashtakvargaSign {
  rashiIndex: number;
  rashiNameHi: string;
  houseNumber: number;
  totalBindus: number;
  strengthLabel: 'उत्तम' | 'संतुलित' | 'सावधानी';
}

export interface AshtakvargaData {
  bhinnashtakvarga: BhinnashtakvargaRow[];
  sarvashtakvargaByRashi: number[]; // length 12, sum = 337
  sarvashtakvargaHouses: SarvashtakvargaSign[]; // ordered House 1..12
  grandTotal: number; // 337
}

export type DivisionId =
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4'
  | 'D5'
  | 'D6'
  | 'D7'
  | 'D8'
  | 'D9'
  | 'D10'
  | 'D11'
  | 'D12'
  | 'D16'
  | 'D20'
  | 'D24'
  | 'D27'
  | 'D30'
  | 'D40'
  | 'D45'
  | 'D60'
  | 'D81';

export interface VargaPlanetPlacement {
  planetId: GrahaId;
  nameHi: string;
  shortHi: string;
  nameEn: string;
  rashiIndex: number;
  rashiNameHi: string;
  houseNumber: number;
  isRetrograde: boolean;
  isCombust: boolean;
  dignityInVarga: DignityState;
}

export interface DivisionalChartInfo {
  id: DivisionId;
  nameHi: string;
  nameEn: string;
  sanskritName: string;
  group: 'shodashvarga' | 'additional';
  domainHi: string;
  domainEn: string;
  calculationRuleHi: string;
  calculationRuleEn: string;
  lagnaRashiIndex: number;
  lagnaRashiNameHi: string;
  lagnaLordHi: string;
  placements: VargaPlanetPlacement[];
  interpretationHi: string;
  interpretationEn: string;
  strengthsHi: string[];
  challengesHi: string[];
  strengthScore: number; // 0-100 computed from Varga dignity & Kendra/Trikona placement
}

export interface ShadbalaPlanetRow {
  planetId: Exclude<GrahaId, 'Rahu' | 'Ketu'>;
  planetNameHi: string;
  planetNameEn: string;
  sthanaBala: number;
  digBala: number;
  kalaBala: number;
  chestaBala: number;
  naisargikaBala: number;
  drikBala: number;
  totalVirupas: number;
  totalRupas: number;
  requiredRupas: number;
  strengthRatio: number;
  ishtaPhala: number;
  kashtaPhala: number;
  statusHi: 'अति बली' | 'सबल' | 'मध्यम' | 'निर्बल';
}

export interface BhavaBalaRow {
  houseNumber: number;
  bhavaNameHi: string;
  signNameHi: string;
  bhavadhipatiBala: number;
  bhavaDigBala: number;
  bhavaDrishtiBala: number;
  totalVirupas: number;
  totalRupas: number;
  rank: number;
}

export interface JaiminiKarakaRow {
  karakaCode: 'AK' | 'AmK' | 'BK' | 'MK' | 'PK' | 'GK' | 'DK';
  karakaNameHi: string;
  karakaNameEn: string;
  planetId: Exclude<GrahaId, 'Rahu' | 'Ketu'>;
  planetNameHi: string;
  degreeInSign: number;
  degreeFormatted: string;
  signNameHi: string;
  navamsaSignNameHi: string;
}

export interface SpecialChartsData {
  chandraLagnaRashiIndex: number;
  suryaLagnaRashiIndex: number;
  arudhaLagnaRashiIndex: number;
  upapadaLagnaRashiIndex: number;
  karakamshaRashiIndex: number;
  swamshaRashiIndex: number;
  jaiminiKarakas: JaiminiKarakaRow[];
  shadbala: ShadbalaPlanetRow[];
  bhavaBala: BhavaBalaRow[];
  grahaDrishtiMatrix: {
    fromId: GrahaId;
    fromNameHi: string;
    aspectedHouses: number[];
    aspectedPlanets: string[];
  }[];
  bhavaDrishtiSummary: {
    houseNumber: number;
    beneficAspectCount: number;
    maleficAspectCount: number;
    netDrishtiScore: number;
  }[];
}

export interface BookChapter {
  chapterNumber: number;
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  responsiblePlanetsHi: string[];
  involvedHousesHi: string[];
  relevantVargas: string[];
  yogasInvolvedHi: string[];
  positiveIndicationsHi: string[];
  challengingIndicationsHi: string[];
  dashaTimingHi: string;
  chapterTextHi: string;
  chapterTextEn: string;
  remediesSummaryHi: string;
}

export interface AiPredictionTopic {
  id: string;
  titleHi: string;
  timeframeHi: string;
  outlookHi: string;
  confidenceLabelHi?: string;
  predictionHi: string;
  astrologicalBasisHi: string;
  cautionHi?: string;
  actionableAdviceHi: string;
}

export interface AiPredictionResponse {
  summaryHi: string;
  currentDashaImpactHi: string;
  transitHighlightsHi?: string;
  topics: AiPredictionTopic[];
  customAnswerHi?: string;
}

export interface DoshaRemedyItem {
  id: string;
  titleHi: string;
  conditionLabelHi: string;
  severityHi: 'प्रमुख उपाय' | 'सहायक उपाय' | 'संतुलित स्थिति';
  reasonHi: string;
  vedicRemediesHi: string[];
  practicalGuidanceHi: string;
  recommendedDayHi: string;
  donationItemHi: string;
}

export interface GemstoneRecommendation {
  planetId: GrahaId;
  planetNameHi: string;
  roleTitleHi: string;
  gemstoneNameHi: string;
  gemstoneNameEn: string;
  substituteHi: string;
  priorityHi: 'प्राथमिक रत्न' | 'भाग्य/विद्या सहायक' | 'विशेष परामर्श सहित';
  planetStatusHi: string;
  whyRecommendedHi: string;
  metalHi: string;
  fingerHi: string;
  weightRattiHi: string;
  dayAndTimeHi: string;
  purificationMantraHi: string;
}

export interface AvoidGemstoneInfo {
  planetNameHi: string;
  gemstoneNameHi: string;
  houseRoleHi: string;
  reasonHi: string;
}

export interface MantraSadhanaItem {
  id: string;
  titleHi: string;
  contextLabelHi: string;
  deityHi: string;
  sanskritMantraHi: string;
  beejMantraHi: string;
  japaCountHi: string;
  bestDayAndTimeHi: string;
  benefitHi: string;
}

export interface RemediesReport {
  ishtaDevataHi: string;
  lagnaGemstoneSummaryHi: string;
  doshaRemedies: DoshaRemedyItem[];
  gemstones: GemstoneRecommendation[];
  avoidGemstones: AvoidGemstoneInfo[];
  mantras: MantraSadhanaItem[];
}

export interface AshtakootaItem {
  id: 'varna' | 'vashya' | 'tara' | 'yoni' | 'maitri' | 'gana' | 'bhakoot' | 'nadi';
  nameHi: string;
  nameEn: string;
  maxPoints: number;
  obtainedPoints: number;
  person1Attr: string;
  person2Attr: string;
  hasDosha: boolean;
  exceptionApplied: boolean;
  explanationHi: string;
  explanationEn: string;
}

export interface KundliMatchResult {
  person1: KundliResult;
  person2: KundliResult;
  ashtakoota: AshtakootaItem[];
  totalObtained: number;
  totalMax: number;
  effectiveScoreWithExceptions: number;
  mangalMatchSummaryHi: string;
  nadiAnalysisHi: string;
  bhakootAnalysisHi: string;
  seventhHouseComparisonHi: string;
  venusJupiterAnalysisHi: string;
  d9NavamshaComparisonHi: string;
  darakarakaUpapadaAnalysisHi: string;
  dimensions: {
    emotionalHi: string;
    financialHi: string;
    familyHi: string;
    longevityHi: string;
  };
  overallVerdictHi: string;
  overallVerdictEn: string;
}

export interface TransitPlanetRow {
  id: GrahaId;
  nameHi: string;
  nameEn: string;
  transitLongitude: number;
  degreeFormatted: string;
  transitRashiIndex: number;
  transitRashiNameHi: string;
  nakshatraNameHi: string;
  isRetrograde: boolean;
  houseFromLagna: number;
  houseFromMoon: number;
  ashtakvargaBindusInTransitSign: number;
  effectLabelHi: 'अति शुभ' | 'शुभ' | 'मध्यम' | 'सावधानी';
  interpretationHi: string;
}

export interface TransitReport {
  targetDateIso: string;
  ayanamsaFormatted: string;
  sadeSatiStatus: {
    active: boolean;
    phaseHi: string;
    explanationHi: string;
  };
  dhaiyaStatus: {
    active: boolean;
    houseFromMoon: number;
    explanationHi: string;
  };
  dashaGocharCombinedHi: string;
  transits: TransitPlanetRow[];
  timelines: {
    planetNameHi: string;
    pastPeriodHi: string;
    currentPeriodHi: string;
    upcomingPeriodHi: string;
  }[];
}

export interface VarshaphalReport {
  year: number;
  solarReturnUtcIso: string;
  solarReturnLocalFormatted: string;
  varshaLagnaRashiIndex: number;
  varshaLagnaRashiNameHi: string;
  munthaRashiIndex: number;
  munthaHouseInVarsha: number;
  munthaLordNameHi: string;
  varsheshLordNameHi: string;
  planets: PlanetPosition[];
  muddaDashas: {
    lordNameHi: string;
    startDate: string;
    endDate: string;
    days: number;
    themeHi: string;
  }[];
  yearSummaryHi: string;
  yearSummaryEn: string;
}

export interface KundliResult {
  birthDetails: BirthDetails;
  calculationSettings: CalculationSettings;
  engineName: string;
  utcTimestampIso: string;
  julianDay: number;
  ayanamsaName: string;
  ayanamsaFormatted: string;
  ascendant: AscendantInfo;
  moonSignInfo: {
    rashiIndex: number;
    rashiNameHi: string;
    rashiLordHi: string;
    nakshatraNameHi: string;
    pada: number;
  };
  avakahada: AvakahadaDetails;
  planets: PlanetPosition[];
  houses: HouseAnalysis[];
  ashtakvarga: AshtakvargaData;
  mahadashas: MahadashaPeriod[];
  currentMahadasha: MahadashaPeriod | null;
  currentAntardasha: AntardashaPeriod | null;
  yogasAndDoshas: YogaDoshaItem[];
  lifeAreas: LifeAreaAnalysis[];
  // Advanced upgraded fields (computed cleanly by Swiss Ephemeris + BPHS engine)
  divisionalCharts?: DivisionalChartInfo[];
  specialCharts?: SpecialChartsData;
  multiDasha?: MultiDashaData;
  lifeBook?: BookChapter[];
}

export interface ChoghadiyaSlot {
  nameHi: string;
  nameEn: string;
  nature: 'amrit' | 'shubh' | 'labh' | 'char' | 'udveg' | 'rog' | 'kaal';
  natureLabelHi: string;
  natureLabelEn: string;
  isAuspicious: boolean;
  startTime: string;
  endTime: string;
  rulerHi: string;
  rulerEn: string;
}

export interface PanchangFestivalItem {
  id: string;
  nameHi: string;
  nameEn: string;
  type: 'festival' | 'vrat' | 'purnima' | 'amavasya' | 'ekadashi' | 'sankranti';
  descriptionHi: string;
  descriptionEn: string;
}

export interface PanchangReport {
  dateIso: string;
  locationNameHi: string;
  timezone: string;
  varaHi: string;
  varaEn: string;
  pakshaHi: string;
  pakshaEn?: string;
  tithiNumber: number;
  tithiNameHi: string;
  tithiNameEn: string;
  tithiPercentElapsed: number;
  tithiEndTimeLocal?: string;
  nakshatraNameHi: string;
  nakshatraLordHi: string;
  nakshatraPada: number;
  nakshatraEndTimeLocal?: string;
  yogaNameHi: string;
  yogaNameEn: string;
  karanaNameHi: string;
  karanaNameEn: string;
  sunriseLocal: string;
  sunsetLocal: string;
  moonriseLocal?: string;
  moonsetLocal?: string;
  rahuKaal: string;
  gulikaKaal: string;
  yamagandaKaal: string;
  abhijitMuhurat: string;
  sunRashiHi: string;
  moonRashiHi: string;
  hinduMonthHi?: string;
  hinduMonthEn?: string;
  amantaMonthHi?: string;
  amantaMonthEn?: string;
  isAdhikMaas?: boolean;
  vikramSamvat?: number;
  shakaSamvat?: number;
  ayanamsaName?: string;
  ayanamsaFormatted?: string;
  conventionNoteHi?: string;
  conventionNoteEn?: string;
  isPurnima?: boolean;
  isAmavasya?: boolean;
  isEkadashi?: boolean;
  festivals?: PanchangFestivalItem[];
  dayChoghadiya?: ChoghadiyaSlot[];
  nightChoghadiya?: ChoghadiyaSlot[];
}

export interface PanchangMonthSummary {
  year: number;
  month: number; // 1..12
  locationNameHi: string;
  timezone: string;
  ayanamsaName: string;
  conventionNoteHi: string;
  conventionNoteEn: string;
  days: PanchangReport[];
}

export interface AppSettings {
  language: 'hi-IN' | 'en-IN';
  theme: 'royal' | 'dark' | 'light';
  voice: 'female' | 'male';
  speed: number;
  volume: number;
  autoSpeak: boolean;
  autoListen: boolean;
  notifications: boolean;
  dailyHoroscopeNotif: boolean;
  gocharNotif: boolean;
  dashaNotif: boolean;
  panchangNotif: boolean;
  personalized: boolean;
  saveChatHistory: boolean;
  answerStyle: 'short' | 'detailed' | 'technical';
  chartStyle: 'north' | 'south' | 'east';
  chartPaperTheme: 'parchment' | 'cosmic';
  ayanamsa: AyanamsaCode;
  animations: boolean;
  fontSize: 'normal' | 'large';
}

export interface AstroChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface MatchHistoryRecord {
  id: string;
  person1Name: string;
  person2Name: string;
  totalObtained: number;
  effectiveScore: number;
  createdAt: string;
  person1: BirthDetails;
  person2: BirthDetails;
}

