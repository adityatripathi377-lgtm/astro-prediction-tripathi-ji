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
export type DashaYearConvention = '365.2425' | '365.25636' | '360';
export type RahuKetuAspectTradition = 'parashari_5_7_9' | 'seventh_only';

export interface CalculationSettings {
  ayanamsa: AyanamsaCode;
  nodeType: NodeType;
  houseSystem: HouseSystemCode;
  dashaYearConvention?: DashaYearConvention;
  rahuKetuAspects?: RahuKetuAspectTradition;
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
  gender?: 'पुरुष' | 'स्त्री';
  maritalStatus?: 'अविवाहित' | 'विवाहित' | 'अन्य';
  profession?: string;
  notes?: string;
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

export interface PlanetaryAvasthas {
  baladiHi: string;
  baladiEn: string;
  baladiStrengthPct: number;
  jagradadiHi: string;
  jagradadiEn: string;
  deeptadiHi: string;
  deeptadiEn: string;
  noteHi: string;
  noteEn: string;
}

export interface PlanetPosition {
  id: GrahaId;
  nameHi: string;
  shortHi: string;
  nameEn: string;
  longitude: number; // 0-360 sidereal
  rashiIndex: number; // 0-11 (0 = Mesha, 11 = Meena)
  rashiNameHi: string;
  rashiNameEn?: string;
  rashiLordId?: GrahaId;
  rashiLordHi: string;
  rashiLordEn?: string;
  degreeInSign: number; // 0-30
  degreeFormatted: string; // e.g. 14°23'41"
  nakshatraIndex: number; // 0-26
  nakshatraNameHi: string;
  nakshatraNameEn?: string;
  nakshatraLordId?: GrahaId;
  nakshatraLordHi: string;
  nakshatraLordEn?: string;
  pada: number; // 1-4
  house: number; // 1-12 in D1
  bhavaChalitHouse: number; // 1-12 in Bhava Chalit
  navamsaRashiIndex: number; // 0-11 in D9
  navamsaRashiNameHi: string;
  navamsaRashiNameEn?: string;
  navamsaHouse: number; // 1-12 in D9
  isRetrograde: boolean;
  isCombust: boolean;
  isMoolTrikona?: boolean;
  dignity: DignityState;
  dignityEn?: string;
  nature: 'शुभ' | 'पाप' | 'मिश्रित';
  functionalNature: 'योगकारक' | 'कारक / शुभ' | 'सम' | 'मारक / संघर्षप्रद';
  functionalNatureEn?: string;
  lordshipHouses: number[];
  aspectsToHouses: number[];
  aspectsFromPlanets?: GrahaId[];
  mutualAspectsWith?: GrahaId[];
  conjunctions: string[];
  conjunctionIds?: GrahaId[];
  speedDegPerDay: number;
  avasthas?: PlanetaryAvasthas;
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
  bhavaNameEn?: string;
  lifeAreasHi?: string[];
  lifeAreasEn?: string[];
  signIndex: number;
  signNameHi: string;
  signNameEn?: string;
  cuspLongitude: number;
  lordId: GrahaId;
  lordNameHi: string;
  lordNameEn?: string;
  lordPlacedHouse: number;
  lordPlacedSignHi?: string;
  lordPlacedSignEn?: string;
  occupants: PlanetPosition[];
  aspectsFrom: string[];
  aspectsFromEn?: string[];
  beneficInfluencesHi?: string[];
  beneficInfluencesEn?: string[];
  maleficInfluencesHi?: string[];
  maleficInfluencesEn?: string[];
  summaryHi: string;
  summaryEn?: string;
  strengthLabel: 'प्रबल' | 'संतुलित' | 'प्रयास साध्य';
  strengthLabelEn?: 'Strong' | 'Balanced' | 'Needs Effort';
}

export interface DashaSubPeriod {
  lordId: string;
  lordNameHi: string;
  lordNameEn: string;
  startDate: string;
  endDate: string;
  startMs?: number;
  endMs?: number;
  durationDays: number;
  isCurrent: boolean;
}

export interface PranaPeriod extends DashaSubPeriod {}

export interface SookshmaPeriod extends DashaSubPeriod {
  pranas?: PranaPeriod[];
}

export interface PratyantardashaPeriod extends DashaSubPeriod {
  sookshmaStartPreview?: string;
  sookshmas?: SookshmaPeriod[];
}

export interface AntardashaPeriod {
  lordId: GrahaId;
  lordNameHi: string;
  startDate: string; // ISO YYYY-MM-DD
  endDate: string; // ISO YYYY-MM-DD
  startMs?: number;
  endMs?: number;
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
  startMs?: number;
  endMs?: number;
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
  statusType?: 'full' | 'partial' | 'cancelled' | 'absent';
  statusLabelHi: string;
  statusLabelEn?: string;
  severityOrStrengthHi: string;
  severityOrStrengthEn?: string;
  explanationHi: string;
  explanationEn?: string;
  remedyOrGuidanceHi: string;
  remedyOrGuidanceEn?: string;
  involvedPlanets?: string[];
  involvedHouses?: number[];
  conditionsHi?: string;
  conditionsEn?: string;
  exceptionsOrCancellationsHi?: string;
  exceptionsOrCancellationsEn?: string;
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
  rashiNameEn?: string;
  houseNumber: number;
  isRetrograde: boolean;
  isCombust: boolean;
  dignityInVarga: DignityState;
  dignityInVargaEn?: string;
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
  lagnaRashiNameEn?: string;
  lagnaLordHi: string;
  lagnaLordEn?: string;
  placements: VargaPlanetPlacement[];
  interpretationHi: string;
  interpretationEn: string;
  strengthsHi: string[];
  strengthsEn?: string[];
  challengesHi: string[];
  challengesEn?: string[];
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

export type DstStatus = 'standard' | 'dst' | 'ambiguous' | 'nonexistent';

export interface SensitivityShiftRow {
  offsetMinutes: number; // e.g. -5, 0, +1, +5, +10, +15
  localTimeFormatted: string;
  lagnaRashiNameHi: string;
  lagnaDegreeFormatted: string;
  navamsaRashiNameHi: string;
  moonNakshatraNameHi: string;
  moonPada: number;
  changedFromBase: boolean;
}

export interface CalculationAuditInfo {
  ephemerisMode: 'SWIEPH' | 'MOSEPH';
  ephePathConfigured: string;
  swissEphVersion: string;
  utcTimestampIso: string;
  timezone: string;
  timezoneOffsetMinutes: number;
  timezoneOffsetLabel: string;
  dstStatus: DstStatus;
  julianDayUT: number;
  julianDayTT: number;
  deltaTSeconds: number;
  ayanamsaDeg: number;
  dashaYearDays: number;
  nodeType: NodeType;
  houseSystem: HouseSystemCode;
  rahuKetuAspects?: RahuKetuAspectTradition;
  sensitivityTable: SensitivityShiftRow[];
}

export interface KundliResult {
  birthDetails: BirthDetails;
  calculationSettings: CalculationSettings;
  engineName: string;
  utcTimestampIso: string;
  julianDay: number;
  julianDayTT?: number;
  ephemerisPrecision?: 'SWIEPH' | 'MOSEPH';
  dstStatus?: DstStatus;
  timezoneOffsetMinutes?: number;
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
  calculationAudit?: CalculationAuditInfo;
}

export type CalendarTradition =
  | 'north_purnimanta'
  | 'gujarati'
  | 'marathi'
  | 'bengali'
  | 'tamil'
  | 'telugu'
  | 'kannada'
  | 'malayalam'
  | 'odia';

export type ObservanceConvention = 'smarta' | 'vaishnava';

export interface PanchangElementSpan {
  index: number;
  nameHi: string;
  nameEn: string;
  startLocal: string;
  endLocal: string;
  startIso: string;
  endIso: string;
  extraHi?: string;
  extraEn?: string;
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
  category?:
    | 'ekadashi'
    | 'pradosh'
    | 'shivaratri'
    | 'chaturthi'
    | 'purnima'
    | 'amavasya'
    | 'navratri'
    | 'major_festival'
    | 'sankranti'
    | 'regional';
  ruleType?:
    | 'udaya_tithi'
    | 'nishita'
    | 'pradosh'
    | 'madhyahna'
    | 'chandrodaya'
    | 'sunset'
    | 'sankranti'
    | 'arunodaya'
    | 'special';
  reasonHi?: string;
  reasonEn?: string;
  smartaDateIso?: string;
  vaishnavaDateIso?: string;
  regionalTraditions?: string[];
  paranaWindowHi?: string;
  paranaWindowEn?: string;
}

export interface PanchakInfo {
  active: boolean;
  typeHi: string;
  typeEn: string;
  startLocal?: string;
  endLocal?: string;
  noteHi: string;
  noteEn: string;
}

export interface BhadraInfo {
  active: boolean;
  vaasHi: string;
  vaasEn: string;
  startLocal?: string;
  endLocal?: string;
  auspiciousToAvoid: boolean;
  noteHi: string;
  noteEn: string;
}

export interface GandaMoolaInfo {
  active: boolean;
  nakshatraHi: string;
  nakshatraEn: string;
  noteHi: string;
  noteEn: string;
}

export interface RegionalCalendarInfo {
  tradition: CalendarTradition;
  traditionLabelHi: string;
  traditionLabelEn: string;
  yearNumber: number;
  yearLabelHi: string;
  yearLabelEn: string;
  monthNameHi: string;
  monthNameEn: string;
  dayNumber?: number;
  calendarBasis: 'lunar_purnimanta' | 'lunar_amanta' | 'solar';
  comparisonNoteHi: string;
  comparisonNoteEn: string;
}

export interface SankrantiDailyInfo {
  hasSankrantiToday: boolean;
  rashiHi: string;
  rashiEn: string;
  exactTimeLocal: string;
  exactUtcIso: string;
  punyaKaal: string;
  mahaPunyaKaal: string;
  isKharmas: boolean;
}

export interface PlanetaryEventNote {
  labelHi: string;
  labelEn: string;
  detailHi: string;
  detailEn: string;
  isAuspiciousRestriction?: boolean;
}

export interface PanchangReport {
  dateIso: string;
  locationNameHi: string;
  locationNameEn?: string;
  latitude?: number;
  longitude?: number;
  timezone: string;
  weekdayIndex?: number;
  varaHi: string;
  varaEn: string;
  pakshaHi: string;
  pakshaEn?: string;
  tithiNumber: number;
  tithiNameHi: string;
  tithiNameEn: string;
  tithiPercentElapsed: number;
  tithiStartTimeLocal?: string;
  tithiEndTimeLocal?: string;
  tithiSpans?: PanchangElementSpan[];
  nakshatraNameHi: string;
  nakshatraNameEn?: string;
  nakshatraLordHi: string;
  nakshatraPada: number;
  nakshatraPadaEndTimeLocal?: string;
  nakshatraStartTimeLocal?: string;
  nakshatraEndTimeLocal?: string;
  nakshatraSpans?: PanchangElementSpan[];
  yogaNameHi: string;
  yogaNameEn: string;
  yogaEndTimeLocal?: string;
  yogaSpans?: PanchangElementSpan[];
  karanaNameHi: string;
  karanaNameEn: string;
  karanaEndTimeLocal?: string;
  nextKaranaNameHi?: string;
  nextKaranaNameEn?: string;
  nextKaranaEndTimeLocal?: string;
  karanaSpans?: PanchangElementSpan[];
  sunriseLocal: string;
  sunsetLocal: string;
  moonriseLocal?: string;
  moonsetLocal?: string;
  dayDuration?: string;
  nightDuration?: string;
  brahmaMuhurta?: string;
  pratahSandhya?: string;
  madhyahnaKaal?: string;
  pradoshKaal?: string;
  nishitaKaal?: string;
  rahuKaal: string;
  gulikaKaal: string;
  yamagandaKaal: string;
  abhijitMuhurat: string;
  durMuhurta?: string[];
  varjyam?: string;
  amritKaal?: string;
  sunRashiHi: string;
  sunRashiEn?: string;
  moonRashiHi: string;
  moonRashiEn?: string;
  hinduMonthHi?: string;
  hinduMonthEn?: string;
  amantaMonthHi?: string;
  amantaMonthEn?: string;
  purnimantaMonthHi?: string;
  purnimantaMonthEn?: string;
  isAdhikMaas?: boolean;
  isKshayaMaas?: boolean;
  vikramSamvat?: number;
  shakaSamvat?: number;
  samvatsaraHi?: string;
  samvatsaraEn?: string;
  ayanaHi?: string;
  ayanaEn?: string;
  rituHi?: string;
  rituEn?: string;
  solarMonthHi?: string;
  solarMonthEn?: string;
  solarDay?: number;
  regionalCalendar?: RegionalCalendarInfo;
  sankrantiInfo?: SankrantiDailyInfo | null;
  panchak?: PanchakInfo;
  bhadra?: BhadraInfo;
  gandaMoola?: GandaMoolaInfo;
  tithiAnomalyNoteHi?: string;
  tithiAnomalyNoteEn?: string;
  skippedTithiNamesHi?: string[];
  planetaryEvents?: PlanetaryEventNote[];
  ayanamsaName?: string;
  ayanamsaFormatted?: string;
  conventionNoteHi?: string;
  conventionNoteEn?: string;
  calculationSource?: string;
  ephemerisMode?: 'SWIEPH' | 'MOSEPH';
  lastCalculatedIso?: string;
  observanceConvention?: ObservanceConvention;
  calendarTradition?: CalendarTradition;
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
  locationNameEn?: string;
  timezone: string;
  ayanamsaName: string;
  conventionNoteHi: string;
  conventionNoteEn: string;
  tradition?: CalendarTradition;
  observance?: ObservanceConvention;
  calculationSource?: string;
  ephemerisMode?: 'SWIEPH' | 'MOSEPH';
  lastCalculatedIso?: string;
  days: PanchangReport[];
}

export interface YearlyCalendarEventEntry {
  dateIso: string;
  varaHi: string;
  varaEn: string;
  hinduMonthHi: string;
  hinduMonthEn: string;
  tithiNameHi: string;
  tithiNameEn: string;
  pakshaHi: string;
  nakshatraNameHi: string;
  sunriseLocal: string;
  festival: PanchangFestivalItem;
}

export interface YearlyCalendarMonthSummary {
  monthIndex: number; // 1..12
  labelHi: string;
  labelEn: string;
  totalDays: number;
  purnimaDates: string[];
  amavasyaDates: string[];
  ekadashiDates: string[];
  festivalCount: number;
  days: PanchangReport[];
}

export interface YearlyCalendarData {
  year: number;
  mode: 'civil' | 'hindu';
  tradition: CalendarTradition;
  observance: ObservanceConvention;
  ayanamsaName: string;
  locationNameHi: string;
  locationNameEn: string;
  timezone: string;
  vikramSamvatRange: string;
  shakaSamvatRange: string;
  calculationSource: string;
  ephemerisMode: 'SWIEPH' | 'MOSEPH';
  lastCalculatedIso: string;
  months: YearlyCalendarMonthSummary[];
  events: YearlyCalendarEventEntry[];
}

export type MuhuratCategoryId =
  | 'vivah'
  | 'griha_pravesh'
  | 'bhoomi_pujan'
  | 'vastu_puja'
  | 'vehicle_purchase'
  | 'business_opening'
  | 'shop_office_opening'
  | 'property_purchase'
  | 'namkaran'
  | 'annaprashan'
  | 'mundan'
  | 'upanayan'
  | 'vidyarambh'
  | 'travel'
  | 'yagya_havan'
  | 'deity_installation'
  | 'new_project_launch'
  | 'general_puja';

export interface MuhuratCategorySpec {
  id: MuhuratCategoryId;
  nameHi: string;
  nameEn: string;
  shortDescHi: string;
  shortDescEn: string;
  classicalBasisHi: string;
  classicalBasisEn: string;
}

export interface MuhuratFactorCheck {
  id: string;
  labelHi: string;
  labelEn: string;
  passed: boolean;
  severity: 'pass' | 'caution' | 'blocker';
  detailHi: string;
  detailEn: string;
}

export interface MuhuratLagnaWindow {
  lagnaRashiHi: string;
  lagnaRashiEn: string;
  startLocal: string;
  endLocal: string;
  score: number;
  noteHi: string;
  noteEn: string;
}

export interface PersonalizedMuhuratDetail {
  janmaRashiHi: string;
  janmaRashiEn: string;
  janmaNakshatraHi: string;
  janmaNakshatraIndex: number;
  transitMoonRashiHi: string;
  houseFromJanmaMoon: number;
  chandraBalaPassed: boolean;
  chandraBalaNoteHi: string;
  chandraBalaNoteEn: string;
  taraNumber: number; // 1..9
  taraNameHi: string;
  taraNameEn: string;
  taraBalaPassed: boolean;
  taraBalaNoteHi: string;
  taraBalaNoteEn: string;
  natalDashaSupportHi: string;
  natalDashaSupportEn: string;
  personalizedScore: number;
  personalizedVerdictHi: string;
  personalizedVerdictEn: string;
}

export interface MuhuratDayResult {
  dateIso: string;
  varaHi: string;
  varaEn: string;
  tithiNameHi: string;
  tithiNameEn: string;
  pakshaHi: string;
  nakshatraNameHi: string;
  nakshatraNameEn: string;
  yogaNameHi: string;
  karanaNameHi: string;
  hinduMonthHi: string;
  sunriseLocal: string;
  sunsetLocal: string;
  bestWindowLocal: string;
  avoidWindows: string[];
  lagnaWindows: MuhuratLagnaWindow[];
  generalScore: number; // 0..100
  isGenerallyAuspicious: boolean;
  verdictHi: string;
  verdictEn: string;
  factors: MuhuratFactorCheck[];
  doshaFlagsHi: string[];
  doshaFlagsEn: string[];
  personalized?: PersonalizedMuhuratDetail | null;
}

export interface MuhuratSearchResponse {
  category: MuhuratCategorySpec;
  startDateIso: string;
  endDateIso: string;
  locationNameHi: string;
  locationNameEn: string;
  timezone: string;
  ayanamsaName: string;
  calculationSource: string;
  ephemerisMode: 'SWIEPH' | 'MOSEPH';
  lastCalculatedIso: string;
  hasPersonalized: boolean;
  disclaimerHi: string;
  disclaimerEn: string;
  planetaryCombustionSummary: {
    guruAstaDays: number;
    shukraAstaDays: number;
    kharmasDays: number;
    adhikMaasDays: number;
    summaryHi: string;
    summaryEn: string;
  };
  auspiciousCount: number;
  days: MuhuratDayResult[];
}

export interface PanchangVerificationCheck {
  id: string;
  category: 'ephemeris' | 'continuity' | 'location_dst' | 'calendar_edge' | 'festivals';
  titleHi: string;
  titleEn: string;
  passed: boolean;
  expectedHi: string;
  observedHi: string;
  deltaNote: string;
}

export interface PanchangVerificationReport {
  generatedAtIso: string;
  swissEphVersion: string;
  ephemerisMode: 'SWIEPH' | 'MOSEPH';
  ephePathConfigured: string;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  checks: PanchangVerificationCheck[];
}

export interface GeminiGroundingCitation {
  title: string;
  uri: string;
}

export interface GeminiGroundingResponse {
  query: string;
  explanation: string;
  computedSummary: string;
  citations: GeminiGroundingCitation[];
  modelUsed: string;
  searchQueries: string[];
  disclaimer: string;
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

export type AiExpertMode =
  | 'kundli'
  | 'marriage'
  | 'career'
  | 'wealth'
  | 'business'
  | 'education'
  | 'foreign'
  | 'health'
  | 'children'
  | 'spirituality'
  | 'strengths'
  | 'dasha'
  | 'future';

export type AiQuestionCategory =
  | 'career'
  | 'marriage'
  | 'wealth'
  | 'business'
  | 'education'
  | 'foreign'
  | 'health'
  | 'children'
  | 'spirituality'
  | 'strengths'
  | 'dasha'
  | 'future'
  | 'general';

export interface Ai10PartAnalysis {
  directAnswer: string; // 1. Direct answer / सीधा समाधान
  planetaryPlacements: string; // 2. Relevant planetary placements / मुख्य ग्रह स्थिति
  housesAndLords: string; // 3. Relevant houses & lords / संबंधित भाव व भावेश
  dashaAndTransits: string; // 4. Dasha & transit analysis / दशा व गोचर प्रभाव
  divisionalCharts: string; // 5. Divisional chart references (D9/D10/D2/D24/D7/D20/etc.) / वर्ग चार्ट प्रमाण
  classicalReasoning: string; // 6. Classical Jyotish reasoning (BPHS/Phaladeepika) / शास्त्रीय ग्रंथ संदर्भ
  favourablePeriods: string; // 7. Likely favourable periods / अनुकूल समय
  challengesAndCautions: string; // 8. Possible challenges / सावधानियाँ व चुनौतियाँ
  remediesAndSadhanas: string; // 9. Traditional remedies / प्रामाणिक उपाय व साधना
  confidenceAndLimitations: string; // 10. Confidence & limitations / व्याख्या की सीमाएँ व मर्यादा
}

export interface AstroChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  expertMode?: AiExpertMode;
  category?: AiQuestionCategory;
  tenPartAnalysis?: Ai10PartAnalysis;
  followUps?: string[];
  isSaved?: boolean;
  kundliName?: string;
}

export interface SavedAiAnswer {
  id: string;
  user_email?: string;
  kundli_id?: string;
  kundli_name?: string;
  question: string;
  answer: string;
  category?: string;
  notes?: string;
  created_at: string;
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

export interface AstroGyaanItem {
  id: string;
  category:
    | 'planets'
    | 'houses'
    | 'yogas_doshas'
    | 'dasha_gochar'
    | 'vargas'
    | 'remedies';
  questionHi: string;
  questionEn: string;
  answerHi: string;
  answerEn: string;
  scripturalRefHi: string;
  scripturalRefEn: string;
  tags: string[];
  isCustomAdmin?: boolean;
}

export interface SiteFeatureToggles {
  astroGyaan: boolean;
  aiVaani: boolean;
  kundliMatching: boolean;
  panchangCalendar: boolean;
  liveTransits: boolean;
}

export interface SiteConfig {
  configVersion: number;
  siteTitle: string;
  taglineHi: string;
  taglineEn: string;
  logoUrl: string;
  accentColor: string;
  announcementHi: string;
  announcementEn: string;
  maintenanceMode?: boolean;
  allowRegistration?: boolean;
  aiQuotaPerDay?: number;
  featureToggles: SiteFeatureToggles;
  customFaqs: AstroGyaanItem[];
  updatedAt: string;
}

export interface FullReportBundle {
  kundli: KundliResult;
  birthPanchang: PanchangReport | null;
  todayPanchang: PanchangReport | null;
  transits: TransitReport | null;
  varshaphal: VarshaphalReport | null;
  generatedAtIso: string;
}

export type FullReportLanguage = 'hi' | 'en';

export type ReportPageBlock =
  | {
      kind: 'facts_grid';
      title: string;
      items: { label: string; value: string; note?: string }[];
    }
  | {
      kind: 'interpretation';
      title: string;
      body: string;
      highlights?: string[];
      caution?: string;
    }
  | {
      kind: 'table';
      title: string;
      columns: string[];
      rows: string[][];
      footnote?: string;
    }
  | {
      kind: 'chart_pair';
      left: {
        title: string;
        subtitle?: string;
        division: DivisionId | 'CHALIT';
        lagnaRashiIndex: number;
      };
      right: {
        title: string;
        subtitle?: string;
        division: DivisionId | 'CHALIT';
        lagnaRashiIndex: number;
      };
    }
  | {
      kind: 'varga_single';
      varga: DivisionalChartInfo;
    }
  | {
      kind: 'sudarshan';
      title: string;
      lagnaRashiIndex: number;
      moonRashiIndex: number;
      sunRashiIndex: number;
    }
  | {
      kind: 'bullets';
      title: string;
      items: { heading?: string; text: string }[];
    }
  | {
      kind: 'toc';
      title: string;
      entries: {
        moduleNumber: number;
        title: string;
        startPage: number;
        pageCount: number;
      }[];
    }
  | {
      kind: 'unavailable_notice';
      title: string;
      reason: string;
    };

export interface ReportPageModel {
  pageNumber: number;
  moduleNumber: number;
  moduleKey: string;
  moduleTitle: string;
  pageTitle: string;
  subtitle?: string;
  classicalSource: string;
  isCover?: boolean;
  blocks: ReportPageBlock[];
}

export interface FullReportTocItem {
  moduleNumber: number;
  moduleKey: string;
  title: string;
  startPage: number;
  pageCount: number;
}

export interface FullReportDocument {
  title: string;
  subtitle: string;
  language: FullReportLanguage;
  totalPages: number;
  generatedAtIso: string;
  toc: FullReportTocItem[];
  pages: ReportPageModel[];
}

export type PramanaStatus = 'verified' | 'caution' | 'conditional' | 'sensitive';

export interface PramanaAuditModule {
  id:
    | 'lagna_time'
    | 'graha_shadbala'
    | 'shodashvarg'
    | 'dasha_gochar'
    | 'yogas_doshas'
    | 'gemstone_remedies'
    | 'panchang_muhurat'
    | 'kundli_milan';
  titleHi: string;
  titleEn: string;
  status: PramanaStatus;
  accuracyPercent: number;
  mathematicalProof: string[];
  classicalEvidence: string;
  findingSummary: string;
  hallucinationGuard: string;
}

export interface PramanaAuditReport {
  overallAccuracyScore: number;
  ephemerisEngine: string;
  ayanamsaUsed: string;
  birthTimeStabilityLabel: string;
  sensitivityAlerts: string[];
  recommendedSafeStones: string[];
  avoidStones: string[];
  modules: PramanaAuditModule[];
  aiExecutiveVerdict: string | null;
  aiStatusError?: string | null;
  citations: GeminiGroundingCitation[];
  searchQueries: string[];
  toolsExecuted: string[];
  modelUsed?: string;
  generatedAtIso: string;
}

export interface PramanaClaimVerification {
  claim: string;
  verdict: 'VERIFIED_TRUE' | 'CONDITIONALLY_TRUE' | 'NOT_SUPPORTED' | 'CAUTION_REQUIRED';
  verdictLabel: string;
  confidenceScore: number;
  executiveAnswer: string;
  astronomicalProofs: string[];
  scripturalCitations: { text: string; reference: string }[];
  mythVsReality: string;
  safeRecommendation: string;
  toolsExecuted: string[];
  citations: GeminiGroundingCitation[];
  searchQueries: string[];
  modelUsed: string;
}


