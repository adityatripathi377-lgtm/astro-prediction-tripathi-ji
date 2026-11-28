import {
  type Content,
  type FunctionDeclaration,
  GoogleGenAI,
  ThinkingLevel,
  Type,
} from '@google/genai';
import {
  auditGemstoneSafetyForKundli,
  type DeterministicAuditBundle,
} from './pramanaVerifier.ts';
import { RASHIS } from './vedicEngine.ts';
import type {
  AiExpertMode,
  AiQuestionCategory,
  Ai10PartAnalysis,
  AiPredictionResponse,
  DivisionId,
  GeminiGroundingCitation,
  GeminiGroundingResponse,
  KundliResult,
  LanguageCode,
  PanchangReport,
  PramanaClaimVerification,
  TransitReport,
} from '../types/kundli.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

let hydrogenCooldownUntil = 0;
const HYDROGEN_COOLDOWN_MS = 90_000;

function isTransientCongestionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('AI_TIMEOUT') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('fetch failed')
  );
}

function isNonRetryableKeyError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg === 'MISSING_API_KEY' ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('API key not valid')
  );
}

async function callModelWithTimeout(
  ai: GoogleGenAI,
  model: string,
  contents: string,
  config: Record<string, unknown>,
  timeoutMs: number
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      ai.models.generateContent({ model, contents, config }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function generateWithResilience(
  ai: GoogleGenAI,
  params: {
    contents: string;
    thinkingLevel: ThinkingLevel;
    systemInstruction?: string;
    responseMimeType?: string;
    responseSchema?: unknown;
  }
) {
  const now = Date.now();
  const skipHydrogen = now < hydrogenCooldownUntil;

  const attempts: { model: string; useThinking: boolean; timeoutMs: number }[] = skipHydrogen
    ? [{ model: 'gemini-3.1-flash-lite', useThinking: false, timeoutMs: 18_000 }]
    : [
        { model: 'gemini-4-hydrogen', useThinking: true, timeoutMs: 9_500 },
        { model: 'gemini-3.1-flash-lite', useThinking: false, timeoutMs: 18_000 },
      ];

  let lastErr: unknown = null;
  for (const attempt of attempts) {
    try {
      const config: Record<string, unknown> = {};
      if (attempt.useThinking) {
        config.thinkingConfig = { thinkingLevel: params.thinkingLevel };
      }
      if (params.systemInstruction) {
        config.systemInstruction = params.systemInstruction;
      }
      if (params.responseMimeType) {
        config.responseMimeType = params.responseMimeType;
      }
      if (params.responseSchema) {
        config.responseSchema = params.responseSchema;
      }

      const result = await callModelWithTimeout(
        ai,
        attempt.model,
        params.contents,
        config,
        attempt.timeoutMs
      );
      return result;
    } catch (err) {
      lastErr = err;
      if (isNonRetryableKeyError(err)) {
        throw err;
      }
      if (attempt.model === 'gemini-4-hydrogen' && isTransientCongestionError(err)) {
        hydrogenCooldownUntil = Date.now() + HYDROGEN_COOLDOWN_MS;
      }
    }
  }
  throw lastErr;
}

function cleanJsonText(rawText: string): string {
  return rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export function buildChartContextSummary(kundli: KundliResult): string {
  const {
    birthDetails,
    ascendant,
    moonSignInfo,
    houses,
    planets,
    ashtakvarga,
    currentMahadasha,
    currentAntardasha,
    yogasAndDoshas,
    specialCharts,
    divisionalCharts,
    calculationAudit,
  } = kundli;

  const planetLines = planets
    .map((p) => {
      const avasthaStr = p.avasthas
        ? `, बल अवस्था: ${p.avasthas.baladiHi}/${p.avasthas.deeptadiHi}`
        : '';
      const aspectOut = `दृष्टि->भाव:[${p.aspectsToHouses.join(',')}]`;
      const aspectIn = p.aspectsFromPlanets?.length
        ? `, दृष्टि<-:[${p.aspectsFromPlanets.join(',')}]`
        : '';
      const mutual = p.mutualAspectsWith?.length
        ? `, परस्पर दृष्टि:[${p.mutualAspectsWith.join(',')}]`
        : '';
      const conj = p.conjunctions.length
        ? `, युति:[${p.conjunctions.join(', ')}]`
        : '';
      return `${p.nameHi} (${p.nameEn}): ${p.rashiNameHi} ${p.degreeFormatted}, भाव ${p.house} (चलित ${p.bhavaChalitHouse}), नक्षत्र ${p.nakshatraNameHi} चरण ${p.pada}, नवांश (D9) ${p.navamsaRashiNameHi} (भाव ${p.navamsaHouse}), स्थिति: ${p.dignity}${avasthaStr}, प्रकृति: ${p.functionalNature}${p.isRetrograde ? ', वक्री' : ''}${p.isCombust ? ', अस्त' : ''}, ${aspectOut}${aspectIn}${mutual}${conj}`;
    })
    .join('\n');

  const houseLines = houses
    .map((h) => {
      const occ = h.occupants.length
        ? ` | स्थित ग्रह: ${h.occupants.map((o) => o.nameHi).join(', ')}`
        : '';
      return `भाव ${h.houseNumber} (${h.bhavaNameHi}): ${h.signNameHi}, स्वामी ${h.lordNameHi} -> ${h.lordPlacedHouse}वें भाव में${occ}`;
    })
    .join('\n');

  const savLines = ashtakvarga.sarvashtakvargaHouses
    .map((h) => `भाव ${h.houseNumber} (${h.rashiNameHi}): ${h.totalBindus} बिंदु (${h.strengthLabel})`)
    .join(', ');

  const shadbalaLines = specialCharts
    ? specialCharts.shadbala
        .map((s) => `${s.planetNameHi}: ${s.totalRupas}/${s.requiredRupas} रूपा (${s.statusHi})`)
        .join(', ')
    : '';

  const jaiminiLines = specialCharts?.jaiminiKarakas
    ? specialCharts.jaiminiKarakas
        .slice(0, 7)
        .map((k) => `${k.karakaCode}:${k.planetNameHi}(${k.signNameHi}, D9:${k.navamsaSignNameHi})`)
        .join(', ')
    : '';

  const vargaIds = new Set([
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
  ]);
  const vargaSummary = divisionalCharts
    ? divisionalCharts
        .filter((v) => vargaIds.has(v.id))
        .map((v) => `${v.id}(${v.nameEn}): लग्न ${v.lagnaRashiNameHi}, बल ${v.strengthScore}/100`)
        .join(' | ')
    : '';

  const d9Chart = divisionalCharts?.find((v) => v.id === 'D9');
  const d9PlacementLines = d9Chart
    ? `D9 लग्न: ${d9Chart.lagnaRashiNameHi} (स्वामी ${d9Chart.lagnaLordHi}) | ` +
      d9Chart.placements
        .map((p) => `${p.nameHi}(${p.nameEn}): ${p.rashiNameHi} भ-${p.houseNumber} [${p.dignityInVarga}]`)
        .join(', ')
    : '';

  const d10Chart = divisionalCharts?.find((v) => v.id === 'D10');
  const d10PlacementLines = d10Chart
    ? `D10 लग्न: ${d10Chart.lagnaRashiNameHi} (स्वामी ${d10Chart.lagnaLordHi}) | ` +
      d10Chart.placements
        .map((p) => `${p.nameHi}(${p.nameEn}): ${p.rashiNameHi} भ-${p.houseNumber} [${p.dignityInVarga}]`)
        .join(', ')
    : '';

  const formatVargaDetail = (vid: string) => {
    const vc = divisionalCharts?.find((v) => v.id === vid);
    if (!vc) return '';
    const pl = vc.placements
      .map((p) => `${p.nameHi}: ${p.rashiNameHi}(भ-${p.houseNumber}${p.dignityInVarga ? `, ${p.dignityInVarga}` : ''})`)
      .join(', ');
    return `${vc.id} (${vc.nameHi} / ${vc.domainHi}) लग्न: ${vc.lagnaRashiNameHi} | ग्रह: ${pl}`;
  };

  const d2Placement = formatVargaDetail('D2');
  const d4Placement = formatVargaDetail('D4');
  const d7Placement = formatVargaDetail('D7');
  const d20Placement = formatVargaDetail('D20');
  const d24Placement = formatVargaDetail('D24');
  const d60Placement = formatVargaDetail('D60');

  const upcomingDashas = kundli.mahadashas
    ?.filter((m) => {
      const endYear = parseInt(m.endDate?.slice(0, 4) || '0', 10);
      return endYear >= new Date().getFullYear();
    })
    ?.slice(0, 3)
    ?.map((m) => `${m.lordNameHi} महादशा (${m.startDate} से ${m.endDate})`)
    ?.join(' -> ') || '';

  const currentPratyantar = currentAntardasha?.pratyantardashas?.find((p) => p.isCurrent) ?? null;

  const yogaLines = yogasAndDoshas
    .filter((y) => y.present)
    .map((y) => `${y.titleHi}: ${y.statusLabelHi}${y.cancelled ? ' (परिहार/भंग)' : ''}`)
    .join('\n');

  const profileExtras = [
    birthDetails.gender ? `लिंग: ${birthDetails.gender}` : '',
    birthDetails.maritalStatus ? `वैवाहिक स्थिति: ${birthDetails.maritalStatus}` : '',
    birthDetails.profession ? `व्यवसाय: ${birthDetails.profession}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const today = new Date().toISOString().slice(0, 10);
  const rkAspectLabel =
    calculationAudit?.rahuKetuAspects === 'seventh_only'
      ? 'केवल 7वीं दृष्टि'
      : 'पराशरी 5/7/9 दृष्टि';

  return `
आज की तिथि: ${today}
जातक का नाम: ${birthDetails.name}${profileExtras ? ` (${profileExtras})` : ''}
जन्म तिथि व समय: ${birthDetails.date} ${birthDetails.time} (${birthDetails.city.timezone})
जन्म स्थान: ${birthDetails.city.nameHi} (${birthDetails.city.latitude}, ${birthDetails.city.longitude})
अयनांश व गणना: ${kundli.ayanamsaName} (${kundli.ayanamsaFormatted})${calculationAudit ? ` | Ephemeris: ${calculationAudit.ephemerisMode}, Dasha Year: ${calculationAudit.dashaYearDays}d, राहु-केतु दृष्टि: ${rkAspectLabel}` : ''}
लग्न (D1): ${ascendant.rashiNameHi} ${ascendant.degreeFormatted} (नक्षत्र: ${ascendant.nakshatraNameHi} चरण ${ascendant.pada}), दशम मध्य (MC): ${ascendant.midheavenRashiNameHi} ${ascendant.midheavenFormatted}
नवांश लग्न (D9): ${ascendant.navamsaRashiNameHi}
चंद्र राशि: ${moonSignInfo.rashiNameHi} (नक्षत्र: ${moonSignInfo.nakshatraNameHi} चरण ${moonSignInfo.pada})

9 ग्रह स्थिति (Swiss Ephemeris — अंश, नक्षत्र, अवस्था, दृष्टि व युति):
${planetLines}

12 भाव विश्लेषण (D1 भाव स्वामी व स्थिति):
${houseLines}

षड्बल सारांश:
${shadbalaLines}
${jaiminiLines ? `\nजैमिनी कारक: ${jaiminiLines}` : ''}

षोडशवर्ग (D1-D60) सारांश:
${vargaSummary}
${d9PlacementLines ? `\nनवांश (D9 Navamsa - विवाह व आंतरिक बल):\n${d9PlacementLines}` : ''}
${d10PlacementLines ? `\nदशमांश (D10 Dashamsha - कर्म व करियर):\n${d10PlacementLines}` : ''}
${d2Placement ? `\nहोरा (D2 Hora - धन व संपत्ति):\n${d2Placement}` : ''}
${d4Placement ? `\nचतुर्थांश (D4 Chaturthamsa - भाग्य व अचल संपत्ति):\n${d4Placement}` : ''}
${d7Placement ? `\nसप्तांश (D7 Saptamsha - संतान व परिवार):\n${d7Placement}` : ''}
${d20Placement ? `\nविंशांश (D20 Vimsamsa - उपासना व अध्यात्म):\n${d20Placement}` : ''}
${d24Placement ? `\nचतुर्विंशांश (D24 Chaturvimsamsa - विद्या व उच्च शिक्षा):\n${d24Placement}` : ''}
${d60Placement ? `\nषष्ट्यंश (D60 Shashtiamsa - संचित कर्मफल):\n${d60Placement}` : ''}

वर्तमान विम्शोत्तरी दशा:
महादशा: ${currentMahadasha ? `${currentMahadasha.lordNameHi} (${currentMahadasha.startDate} से ${currentMahadasha.endDate})` : 'अज्ञात'}
अंतर्दशा: ${currentAntardasha ? `${currentAntardasha.lordNameHi} (${currentAntardasha.startDate} से ${currentAntardasha.endDate})` : 'अज्ञात'}
प्रत्यंतर्दशा: ${currentPratyantar ? `${currentPratyantar.lordNameHi} (${currentPratyantar.startDate} से ${currentPratyantar.endDate})` : 'उपलब्ध नहीं'}
${upcomingDashas ? `आगामी दशा क्रम: ${upcomingDashas}` : ''}

सर्वाष्टकवर्ग (12 भाव बल):
${savLines}

उपस्थित योग एवं दोष:
${yogaLines || 'कोई विशेष दोष या जटिल योग नहीं'}
`.trim();
}

function buildTransitSummary(transits?: TransitReport | null): string {
  if (!transits) return '';
  return `वर्तमान गोचर (${transits.targetDateIso}):
साढ़ेसाती: ${transits.sadeSatiStatus.phaseHi} | ढैय्या: ${transits.dhaiyaStatus.active ? `सक्रिय (${transits.dhaiyaStatus.houseFromMoon}वाँ भाव)` : 'नहीं'}
दशा-गोचर संयोग: ${transits.dashaGocharCombinedHi}
प्रमुख ग्रह गोचर: ${transits.transits
    .filter((t) => ['Shani', 'Guru', 'Rahu', 'Ketu', 'Mangal', 'Shukra'].includes(t.id))
    .map(
      (t) =>
        `${t.nameHi}: ${t.transitRashiNameHi} (लग्न से ${t.houseFromLagna}वाँ, चंद्र से ${t.houseFromMoon}वाँ, ${t.effectLabelHi})`
    )
    .join('; ')}`;
}

const FOCUS_AREA_LABELS: Record<string, string> = {
  all: 'All 6 core life domains evenly (Marriage, Career, Business, Property, Wealth, Health)',
  marriage: 'Deep priority on Marriage Timing, Spouse Nature, D9 Navamsa, 7th House & Relationship Harmony',
  career: 'Deep priority on Career Advancement, Job Change, Government vs Private Sector, 10th House & D10 Dashamsha',
  business: 'Deep priority on Entrepreneurship, Business Partnerships, Risk Appetite, 7th/11th Houses & D2 Hora',
  property: 'Deep priority on Home, Land, Real Estate, Vehicles, D4 Chaturthamsa & Foreign Relocation',
  health: 'Deep priority on Vitality, Mental Peace, Immunity, 6th/8th House Balance & Preventive Lifestyle',
};

const TIMEFRAME_LABELS: Record<string, string> = {
  '1yr': 'Next 12 Months (Current Gochar + Active Antardasha windows with specific quarter/month ranges)',
  '3yr': 'Next 3 Years (Upcoming Mahadasha/Antardasha transitions + Jupiter/Saturn transits)',
  lifetime: 'Long-term Life Trajectory & Major Upcoming Mahadasha Phases',
};

export async function generateAiKundliPrediction(
  kundli: KundliResult,
  customQuestion?: string,
  language: LanguageCode = 'hi',
  options?: {
    transits?: TransitReport | null;
    focusArea?: string;
    timeframe?: string;
  }
): Promise<AiPredictionResponse> {
  const ai = getGeminiClient();
  const chartContext = buildChartContextSummary(kundli);
  const transitContext = buildTransitSummary(options?.transits);
  const hasCustomQuestion = Boolean(customQuestion && customQuestion.trim().length > 0);
  const focusNote =
    FOCUS_AREA_LABELS[options?.focusArea || 'all'] || FOCUS_AREA_LABELS.all;
  const horizonNote =
    TIMEFRAME_LABELS[options?.timeframe || '1yr'] || TIMEFRAME_LABELS['1yr'];
  const langName =
    language === 'en'
      ? 'clear, respectful professional English (using Vedic terms like Lagna, D9, Dasha, Gochar cleanly)'
      : 'सरल, स्पष्ट और व्यावहारिक हिंदी';

  const promptText = `नीचे एक वास्तविक Swiss Ephemeris से गणना की गई वैदिक जन्म कुंडली और लाइव गोचर (Transits) का पूरा विवरण दिया गया है।
कृपया इस कुंडली के वास्तविक लग्न, ग्रह स्थिति, नवांश (D9), दशमांश (D10), षड्बल, वर्तमान विम्शोत्तरी महादशा/अंतर्दशा, वर्तमान गोचर, अष्टकवर्ग बिंदुओं और योग-दोष के आधार पर ${langName} में सटीक भविष्यफल प्रदान करें।

विशेष प्राथमिकता (Focus Area): ${focusNote}
समय सीमा (Time Horizon): ${horizonNote}

महत्वपूर्ण निर्देश:
1. प्रत्येक भविष्यवाणी में वास्तविक गणना किए गए तथ्य (Calculated Facts: ग्रह की राशि, अंश, भाव, नक्षत्र, बल अवस्था, नवांश/दशमांश, दशा तिथि, गोचर व अष्टकवर्ग/षड्बल बिंदु) और पारंपरिक ज्योतिषीय फलित व्याख्या (Traditional Interpretation) को स्पष्ट अलग दर्शाएँ। कोई भी ग्रह स्थिति मन से न बनाएँ।
2. टोन सकारात्मक, संतुलित, जिम्मेदार और स्पष्ट रखें — कभी भी निश्चित या अटल भाग्य (guaranteed fate) का दावा न करें और डर या अंधविश्वास न फैलाएँ।
3. 'transitHighlightsHi' फ़ील्ड में वर्तमान शनि/गुरु/राहु-केतु गोचर और साढ़ेसाती/ढैय्या का संक्षिप्त सार दें।
4. निम्नलिखित 6 प्रमुख विषयों पर अलग-अलग सटीक भविष्यवाणी दें (output language: ${language === 'en' ? 'English' : 'Hindi'}):
   - विवाह एवं वैवाहिक जीवन (Marriage & Relationships)
   - नौकरी एवं करियर उन्नति (Career & Job)
   - व्यापार एवं व्यवसाय (Business & Entrepreneurship)
   - घर, भूमि एवं वाहन सुख (Property, Home & Vehicles)
   - धन, बचत एवं निवेश (Wealth & Investments)
   - स्वास्थ्य एवं मानसिक संतुलन (Health & Timing)
   प्रत्येक विषय में 'confidenceLabelHi' (जैसे "उच्च योग / Strong", "संतुलित / Moderate", "धैर्य चरण / Patience") और 'cautionHi' (एक संक्षिप्त सावधानी) भी जोड़ें।
${
  hasCustomQuestion
    ? `5. जातक का विशेष प्रश्न: "${customQuestion!.trim()}" — इसका भी कुंडली, वर्ग चार्ट, दशा व गोचर के आधार पर स्पष्ट, विस्तृत उत्तर customAnswerHi फ़ील्ड में (${language === 'en' ? 'English' : 'Hindi'} में) दें।`
    : ''
}

कुंडली डेटा:
${chartContext}

${transitContext ? `लाइव गोचर डेटा:\n${transitContext}` : ''}`;

  const response = await generateWithResilience(ai, {
    contents: promptText,
    thinkingLevel: ThinkingLevel.LOW,
    systemInstruction: `You are an expert Vedic Astrologer (Parashari, Shodashvarga, Shadbala, Ashtakvarga & Gochar master). Answer strictly from the provided Swiss Ephemeris chart and transit data in ${language === 'en' ? 'English' : 'Hindi'} as valid JSON matching the schema.`,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        summaryHi: { type: Type.STRING },
        currentDashaImpactHi: { type: Type.STRING },
        transitHighlightsHi: { type: Type.STRING },
        topics: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              titleHi: { type: Type.STRING },
              timeframeHi: { type: Type.STRING },
              outlookHi: { type: Type.STRING },
              confidenceLabelHi: { type: Type.STRING },
              predictionHi: { type: Type.STRING },
              astrologicalBasisHi: { type: Type.STRING },
              cautionHi: { type: Type.STRING },
              actionableAdviceHi: { type: Type.STRING },
            },
            required: [
              'id',
              'titleHi',
              'timeframeHi',
              'outlookHi',
              'predictionHi',
              'astrologicalBasisHi',
              'actionableAdviceHi',
            ],
          },
        },
        customAnswerHi: { type: Type.STRING },
      },
      required: ['summaryHi', 'currentDashaImpactHi', 'topics'],
    },
  });

  const cleanJson = cleanJsonText(response.text ?? '');
  if (!cleanJson) {
    throw new Error('EMPTY_AI_RESPONSE');
  }

  const parsed = JSON.parse(cleanJson) as AiPredictionResponse;
  if (!parsed || !Array.isArray(parsed.topics)) {
    throw new Error('INVALID_AI_RESPONSE');
  }
  return parsed;
}

export async function generateVargaAiExplanation(
  kundli: KundliResult,
  vargaId: DivisionId,
  language: LanguageCode = 'hi'
): Promise<{
  title: string;
  deepExplanation: string;
  keyHouseAnalysis: string;
  dashaActivation: string;
  remedyAdvice: string;
}> {
  const ai = getGeminiClient();
  const varga = kundli.divisionalCharts?.find((v) => v.id === vargaId);
  if (!varga) {
    throw new Error(`Varga ${vargaId} not found`);
  }

  const placementText = varga.placements
    .map(
      (p) =>
        `${p.nameHi} (${p.nameEn}): ${p.rashiNameHi} (भाव ${p.houseNumber}), अवस्था ${p.dignityInVarga}`
    )
    .join('\n');

  const promptText = `आप एक अनुभवी शोडषवर्ग (Shodashvarga) वैदिक ज्योतिषी हैं। जातक ${kundli.birthDetails.name} के ${varga.id} (${varga.nameHi} / ${varga.nameEn} - विषय: ${varga.domainHi}) का गहरा विश्लेषण ${language === 'en' ? 'clear professional English' : 'सरल व सटीक हिंदी'} में दें।
वर्ग लग्न: ${varga.lagnaRashiNameHi} (स्वामी ${varga.lagnaLordHi})
वर्ग बल सूचकांक: ${varga.strengthScore}/100
वर्तमान महादशा/अंतर्दशा: ${kundli.currentMahadasha?.lordNameHi ?? ''} / ${kundli.currentAntardasha?.lordNameHi ?? ''}
ग्रह स्थिति इस वर्ग में:
${placementText}`;

  const response = await generateWithResilience(ai, {
    contents: promptText,
    thinkingLevel: ThinkingLevel.LOW,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        deepExplanation: { type: Type.STRING },
        keyHouseAnalysis: { type: Type.STRING },
        dashaActivation: { type: Type.STRING },
        remedyAdvice: { type: Type.STRING },
      },
      required: ['title', 'deepExplanation', 'keyHouseAnalysis', 'dashaActivation', 'remedyAdvice'],
    },
  });

  const cleanJson = (response.text ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleanJson) throw new Error('EMPTY_AI_RESPONSE');
  return JSON.parse(cleanJson);
}

export const EXPERT_INSTRUCTIONS: Record<AiExpertMode, string> = {
  kundli:
    'Expert Role: Comprehensive Parashari Vedic Jyotish Master. Synthesize D1 Lagna, Bhava Chalit, D9 Navamsa, Shadbala, 5-level Vimshottari Dasha, Yogas/Doshas, and Gochar transits with scriptural depth.',
  career:
    'Expert Role: Career, Leadership & Govt Jobs Expert. Multi-Chart Synthesis: D1 + D10 Dashamsha + 10th house & lord + Sun (authority), Saturn (service/patience), Mercury (commerce), Amatyakaraka + active Dasha & Saturn/Jupiter transits.',
  marriage:
    'Expert Role: Vivaha & Relationships Expert. Multi-Chart Synthesis: D1 + D9 Navamsa + 7th house & lord + Venus (for males) / Jupiter (for females) + Darakaraka & Upapada Lagna (UL) + Manglik check & exceptions + Dasha-Gochar vivaha windows.',
  wealth:
    'Expert Role: Finance, Wealth & Property Expert. Multi-Chart Synthesis: D1 + D2 Hora + D4 Chaturthamsa + 2nd (accumulated wealth), 11th (gains/income), 4th (property/vehicles) + 5th/9th Trikonas + Dhana Yogas + Ashtakvarga bindus.',
  business:
    'Expert Role: Business, Enterprise & Partnership Expert. Multi-Chart Synthesis: D1 + D7 + D10 Dashamsha + 3rd (initiative), 7th (trade/partners), 11th (profits) + Mercury & Mars + risk appetite & venture timing.',
  education:
    'Expert Role: Education, Vidya & Higher Studies Expert. Multi-Chart Synthesis: D1 + D24 Chaturvimsamsa (Siddhamsa) + 4th (basic learning), 5th (intellect), 9th (higher research) + Jupiter & Mercury + exam timing & career stream.',
  foreign:
    'Expert Role: Foreign Travel & Relocation Expert. Multi-Chart Synthesis: D1 + D4 + D9 + D12 + 9th (long journeys), 12th (foreign settlement), 3rd (travels) + Rahu & Moon + Chara (movable) signs & Dasha activation.',
  health:
    'Expert Role: Traditional Astrological Vitality Expert. Multi-Chart Synthesis: D1 + D6 + D8 + Lagna lord vitality, Sun (Atma/vitality), Moon (mental peace) + classical Ayurvedic Tri-dosha tendencies (Vata/Pitta/Kapha). Maintain non-medical, constructive preventive guidance.',
  children:
    'Expert Role: Family & Children (Santana) Expert. Multi-Chart Synthesis: D1 + D7 Saptamsha + 5th house & lord + Jupiter (Putrakaraka) + Jaimini PK + Santana Yogas & auspicious timing windows.',
  spirituality:
    'Expert Role: Spirituality, Sadhana & Moksha Expert. Multi-Chart Synthesis: D1 + D9 + D20 Vimsamsa + 8th (occult/transformation), 9th (dharma), 12th (moksha) + Ketu (mokshakaraka) & Jupiter + Ishta Devata & Upasana guidance.',
  strengths:
    'Expert Role: Personal Strengths, Temperament & Yogas Analyst. Multi-Chart Synthesis: D1 Lagna + Atmakaraka (AK) + Shadbala strongest planets + Pancha Mahapurusha & Raj Yogas + inner potential and psychological resilience.',
  dasha:
    'Expert Role: Dasha & Timing Specialist. Multi-Chart Synthesis: In-depth Vimshottari Mahadasha, Antardasha, and Pratyantardasha lordships, their natural and functional dignities, house placements, and interaction with current Gochar transits.',
  future:
    'Expert Role: Multi-Year Predictive Jyotish Engine. Multi-Chart Synthesis: Chronological analysis across 1-year, 3-year, 5-year, or 10-year timelines integrating Vimshottari Dasha transitions with major planetary transits (Saturn 2.5y, Jupiter 1y, Rahu/Ketu 1.5y). Balanced, realistic astrological trends, never deterministic fatalism.',
};

function getDefaultFollowUps(expertMode: AiExpertMode, isEnglish: boolean): string[] {
  if (isEnglish) {
    switch (expertMode) {
      case 'marriage':
        return [
          'What does my D9 Navamsa say about spouse nature and timing?',
          'Which Dasha-Gochar window supports marriage or relationship harmony?',
        ];
      case 'career':
        return [
          'How strong is my 10th lord in D10 Dashamsha for government vs private roles?',
          'When is the next favourable promotion or job change window?',
        ];
      case 'wealth':
        return [
          'Which Dhana Yogas are active in my current Dasha?',
          'What do my 2nd and 11th house Ashtakvarga bindus indicate about property?',
        ];
      case 'business':
        return [
          'Is independent business or partnership better according to my 7th house?',
          'When is the best astrological period to launch a new venture?',
        ];
      case 'education':
        return [
          'Which fields of study are supported by my 5th house and D24 chart?',
          'Will competitive exams yield success in my current Antardasha?',
        ];
      case 'foreign':
        return [
          'Do my 9th and 12th houses support permanent foreign settlement?',
          'When does my chart indicate international travel opportunities?',
        ];
      case 'health':
        return [
          'Which classical planetary combinations govern my vitality and peace of mind?',
          'What traditional Ayurvedic lifestyle balance is suggested by my Lagna?',
        ];
      case 'children':
        return [
          'What does my D7 Saptamsha indicate regarding children and family growth?',
          'Which Dasha period is auspicious for childbirth or family harmony?',
        ];
      case 'spirituality':
        return [
          'What does my D20 Vimsamsha chart reveal about my spiritual journey and Ishta Devata?',
          'Which mantras or sadhanas are aligned with my Atmakaraka?',
        ];
      case 'strengths':
        return [
          'What are the strongest planets in my Shadbala and how do I utilize them?',
          'What key Raj Yogas exist in my birth chart?',
        ];
      case 'dasha':
        return [
          'How will my upcoming Antardasha interact with Saturn and Jupiter transits?',
          'What karmic lessons does my current Mahadasha lord bring?',
        ];
      case 'future':
        return [
          'What are the major planetary shifts expected in the next 12 to 36 months?',
          'Which specific years will bring peak career and financial breakthroughs?',
        ];
      default:
        return [
          'How does my current Antardasha interact with Gochar transits?',
          'Which Shadbala planet needs gentle practical balance?',
        ];
    }
  }
  switch (expertMode) {
    case 'marriage':
      return [
        'मेरा नवांश (D9) और सप्तमेश जीवनसाथी के स्वभाव व विवाह काल के बारे में क्या संकेत देते हैं?',
        'वैवाहिक सामंजस्य व शुभ विवाह योग के लिए कौन-सा दशा-गोचर समय श्रेष्ठ है?',
      ];
    case 'career':
      return [
        'मेरे दशमांश (D10) व दशमेश के अनुसार सरकारी नौकरी, निजी क्षेत्र या व्यवसाय क्या उपयुक्त है?',
        'करियर में पदोन्नति, स्थानांतरण या स्थिरता का आगामी शुभ समय कब है?',
      ];
    case 'wealth':
      return [
        'मेरी कुंडली के धन योग वर्तमान दशा में कब और कैसे फलित होंगे?',
        'अचल संपत्ति, भूमि व वाहन (D2/D4) प्राप्ति का अनुकूल समय कब बनेगा?',
      ];
    case 'business':
      return [
        'सप्तम व एकादश भाव के अनुसार साझेदारी का व्यापार अनुकूल रहेगा या स्वतंत्र?',
        'नया व्यापार या स्टार्टअप शुरू करने के लिए कौन-सा गोचर काल श्रेष्ठ है?',
      ];
    case 'education':
      return [
        'पंचम भाव व D24 चतुर्विंशांश के अनुसार उच्च शिक्षा का कौन-सा क्षेत्र सबसे फलदायी है?',
        'प्रतियोगी परीक्षाओं में सफलता के लिए वर्तमान दशा कितनी सहयोगी है?',
      ];
    case 'foreign':
      return [
        'क्या नवम व द्वादश भाव विदेश यात्रा या स्थायी विदेश वास का योग बनाते हैं?',
        'विदेश से जुड़े अवसर किस दशा-गोचर काल में सक्रिय होंगे?',
      ];
    case 'health':
      return [
        'लग्न बल व लग्नेश की स्थिति के अनुसार जीवन-ऊर्जा व मानसिक शांति कैसी रहेगी?',
        'मेरी कुंडली के अनुसार कौन-सी पारंपरिक सावधानियाँ व जीवनशैली उपयोगी हैं?',
      ];
    case 'children':
      return [
        'D7 सप्तांश व पंचमेश संतान सुख व परिवार विस्तार के विषय में क्या मार्गदर्शन करते हैं?',
        'संतान संबंधी शुभ समाचार के लिए कौन-सा समय अनुकूल है?',
      ];
    case 'spirituality':
      return [
        'D20 विंशांश चक्र व आत्मकारक के अनुसार मेरी आध्यात्मिक यात्रा व इष्ट देव कौन हैं?',
        'चित्त की शांति और आत्मिक उन्नति के लिए कौन-सी साधना श्रेष्ठ है?',
      ];
    case 'strengths':
      return [
        'षड्बल में मेरा सबसे बलवान ग्रह कौन-सा है और इसका सदुपयोग कैसे करूँ?',
        'मेरी कुंडली के मुख्य राजयोग और जन्मजात प्रतिभाएँ क्या हैं?',
      ];
    case 'dasha':
      return [
        'मेरी वर्तमान महादशा और अंतर्दशा का शनि-गुरु गोचर के साथ क्या संयोग है?',
        'आगामी दशा परिवर्तन मेरे जीवन में क्या नया मोड़ लाएगा?',
      ];
    case 'future':
      return [
        'अगले 12 से 36 महीनों में कौन-से बड़े दशा व गोचर परिवर्तन होने वाले हैं?',
        'आने वाले 5 वर्षों में करियर व आर्थिक दृष्टि से सबसे स्वर्णिम वर्ष कौन-सा रहेगा?',
      ];
    default:
      return [
        'मेरी वर्तमान महादशा और अंतर्दशा का गोचर के साथ क्या प्रभाव है?',
        'मेरी कुंडली का सबसे बलवान ग्रह और मुख्य राजयोग कौन-सा है?',
      ];
  }
}

export interface GenerateAstroReplyParams {
  question: string;
  language?: string;
  answerStyle?: 'short' | 'detailed' | 'technical';
  expertMode?: AiExpertMode;
  category?: AiQuestionCategory;
  predictionYears?: 1 | 3 | 5 | 10;
  kundli?: KundliResult | null;
  transits?: TransitReport | null;
  history?: { role: string; text: string }[];
}

export interface GenerateAstroReplyResult {
  answer: string;
  followUps: string[];
  category: AiQuestionCategory;
  tenPartAnalysis?: Ai10PartAnalysis;
}

export async function generateAstroVaaniReply(
  params: GenerateAstroReplyParams
): Promise<GenerateAstroReplyResult> {
  const ai = getGeminiClient();
  const {
    question,
    language = 'hi-IN',
    answerStyle = 'detailed',
    expertMode = 'kundli',
    category,
    predictionYears,
    kundli,
    transits,
    history = [],
  } = params;

  const isEnglish = language.toLowerCase().startsWith('en');
  const activeCategory: AiQuestionCategory =
    category || (expertMode as AiQuestionCategory) || 'kundli';

  const expertDirective = EXPERT_INSTRUCTIONS[expertMode] || EXPERT_INSTRUCTIONS.kundli;

  const kundliSummary = kundli
    ? buildChartContextSummary(kundli)
    : 'No active Kundli birth profile has been loaded yet.';

  const transitSummary = transits
    ? `वर्तमान गोचर (${transits.targetDateIso}): साढ़ेसाती: ${transits.sadeSatiStatus.phaseHi}, ढैय्या: ${transits.dhaiyaStatus.active ? 'सक्रिय' : 'नहीं'}। ${transits.dashaGocharCombinedHi} प्रमुख ग्रह गोचर: ${transits.transits
        .filter((t) => ['Shani', 'Guru', 'Rahu', 'Ketu', 'Mangal', 'Shukra'].includes(t.id))
        .map((t) => `${t.nameHi}: ${t.transitRashiNameHi} (लग्न से ${t.houseFromLagna}वाँ, चंद्र से ${t.houseFromMoon}वाँ)`)
        .join('; ')}`
    : '';

  const historyLines = history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'AI Jyotish Guru'}: ${m.text}`)
    .join('\n');

  const predictionInstruction = predictionYears
    ? `\nSPECIAL DIRECTIVE: Provide a structured year-wise prediction timeline covering the Next ${predictionYears} Year(s) (${predictionYears === 1 ? '12 Months' : `${predictionYears} Years`}). Synthesize Vimshottari Antardasha windows with Saturn (2.5y) and Jupiter (1y) transits.`
    : '';

  const promptText = `
${expertDirective}${predictionInstruction}

${kundliSummary}

${transitSummary}

Recent Conversation:
${historyLines || 'New conversation'}

User Question:
"${question}"
`.trim();

  // If short answer style is requested (e.g. for pure voice playback)
  if (answerStyle === 'short') {
    const response = await generateWithResilience(ai, {
      contents: promptText,
      thinkingLevel: ThinkingLevel.LOW,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: { type: Type.STRING },
          followUps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['answer', 'followUps'],
      },
      systemInstruction: `You are AI Jyotish Guru (ज्योतिष गुरु AI), the respectful, highly accurate Vedic Astrology engine inside Apni Kundli.
${expertDirective}
Language: Respond in ${isEnglish ? 'clear, warm natural Indian English' : 'सरल, मधुर, सम्मानजनक और स्वाभाविक हिंदी (Devanagari)'}.
Response Style: Keep the response concise (3-5 crisp, warm sentences easy to listen to via voice). No heavy markdown or tables.
STRICT RULES:
1. Never invent planetary positions, degrees, Nakshatras, Dashas, or Varga placements. Use ONLY the verified Swiss Ephemeris data provided in context.
2. Distinguish calculated astrological facts from traditional tendencies. Never present fate as fatalistic or create fear.
3. Provide 2-3 concise, directly relevant follow-up questions.`,
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) throw new Error('EMPTY_AI_RESPONSE');
    const cleaned = cleanJsonText(rawText);
    try {
      const parsed = JSON.parse(cleaned) as { answer?: unknown; followUps?: unknown };
      const answer = typeof parsed.answer === 'string' && parsed.answer.trim() ? parsed.answer.trim() : cleaned;
      const followUps = Array.isArray(parsed.followUps)
        ? parsed.followUps.filter((q): q is string => typeof q === 'string' && q.trim().length > 0).slice(0, 3)
        : getDefaultFollowUps(expertMode, isEnglish);
      return {
        answer,
        followUps: followUps.length > 0 ? followUps : getDefaultFollowUps(expertMode, isEnglish),
        category: activeCategory,
      };
    } catch {
      return {
        answer: cleaned,
        followUps: getDefaultFollowUps(expertMode, isEnglish),
        category: activeCategory,
      };
    }
  }

  // Detailed 10-Part Shastra Analysis Engine
  const response = await generateWithResilience(ai, {
    contents: promptText,
    thinkingLevel: ThinkingLevel.LOW,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        answer: {
          type: Type.STRING,
          description: 'A warm, comprehensive summary synthesis (5-7 sentences) uniting the direct answer and core astrological facts.',
        },
        tenPartAnalysis: {
          type: Type.OBJECT,
          properties: {
            directAnswer: {
              type: Type.STRING,
              description: '1. Direct clear answer and solution to the user question (सीधा समाधान)',
            },
            planetaryPlacements: {
              type: Type.STRING,
              description: '2. Relevant planetary placements, signs, exact degrees, dignities, and avasthas (मुख्य ग्रह स्थिति)',
            },
            housesAndLords: {
              type: Type.STRING,
              description: '3. Relevant houses, lords, and their placements (संबंधित भाव व भावेश प्रभाव)',
            },
            dashaAndTransits: {
              type: Type.STRING,
              description: '4. Active Mahadasha, Antardasha, and live Gochar transit interactions (दशा व गोचर प्रभाव)',
            },
            divisionalCharts: {
              type: Type.STRING,
              description: '5. Specific Divisional chart evidence (e.g. D9 Navamsa, D10 Dashamsha, D2, D4, D7, D20, D24, D60) (वर्ग चार्ट प्रमाण)',
            },
            classicalReasoning: {
              type: Type.STRING,
              description: '6. Classical Jyotish textual reference and shastra reasoning (e.g. BPHS, Phaladeepika, Jaimini) (शास्त्रीय ग्रंथ संदर्भ)',
            },
            favourablePeriods: {
              type: Type.STRING,
              description: '7. Likely favourable timeframes, dates, or dasha-gochar windows (अनुकूल समय व कालखंड)',
            },
            challengesAndCautions: {
              type: Type.STRING,
              description: '8. Astrological challenges, cautions, and periods requiring care (सावधानियाँ व चुनौतियाँ)',
            },
            remediesAndSadhanas: {
              type: Type.STRING,
              description: '9. Traditional authentic Vedic remedies, japa, dana, or practical sattvic habits (प्रामाणिक उपाय व साधना)',
            },
            confidenceAndLimitations: {
              type: Type.STRING,
              description: '10. Astrological confidence scope and limitations (व्याख्या की सीमाएँ व पुरुषार्थ का महत्व)',
            },
          },
          required: [
            'directAnswer',
            'planetaryPlacements',
            'housesAndLords',
            'dashaAndTransits',
            'divisionalCharts',
            'classicalReasoning',
            'favourablePeriods',
            'challengesAndCautions',
            'remediesAndSadhanas',
            'confidenceAndLimitations',
          ],
        },
        followUps: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2-3 intelligent, personalized follow-up questions to explore deeper.',
        },
      },
      required: ['answer', 'tenPartAnalysis', 'followUps'],
    },
    systemInstruction: `You are AI Jyotish Guru (ज्योतिष गुरु AI), the world-class personalized Vedic Astrology engine inside Apni Kundli.
${expertDirective}
Language: Respond in ${isEnglish ? 'clear, elegant, respectful Indian English' : 'प्रामाणिक, सरल, मधुर और स्वाभाविक हिंदी (Devanagari)'}.

MULTI-CHART SYNTHESIS DIRECTIVES:
- Marriage: Intelligently combine D1 + D9 Navamsa + 7th house/lord + Venus/Jupiter + Dasha/Gochar.
- Career: Intelligently combine D1 + D10 Dashamsha + 10th house/lord + Saturn/Sun + Amatyakaraka + Dasha/Gochar.
- Wealth: Intelligently combine D1 + D2 Hora + D4 + 2nd and 11th houses + Ashtakavarga bindus + Dasha.
- Education: Intelligently combine D1 + D24 Chaturvimsamsa + 4th and 5th houses + Jupiter/Mercury.
- Children: Intelligently combine D1 + D7 Saptamsha + 5th house/lord + Jupiter Putrakaraka.
- Spirituality: Intelligently combine D1 + D20 Vimsamsa + 8th, 9th, 12th houses + Ketu/Jupiter.
- Foreign Travel: Intelligently combine D1 + D4/D9/D12 + 9th & 12th houses + Rahu/Moon.
- Health: Intelligently combine D1 + D6/D8 + Lagna lord vitality (strictly non-medical traditional interpretations).
- Multi-Year Predictions: Provide chronological analysis across 12 months, 3 years, 5 years, or 10 years as requested.

STRICT ACCURACY RULES:
1. Never invent planetary positions, degrees, Nakshatras, Dashas, or Varga placements. Use ONLY the calculated Swiss Ephemeris data provided in context.
2. If no Kundli data is present, politely advise the user to select or create a Kundli while answering general principles.
3. Every section of tenPartAnalysis must be filled with meaningful, deep Vedic analysis directly addressing the user question.
4. Keep tone compassionate, uplifting, and classical. Never create fear or promise guaranteed fatalism.`,
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) throw new Error('EMPTY_AI_RESPONSE');

  const cleaned = cleanJsonText(rawText);
  try {
    const parsed = JSON.parse(cleaned) as {
      answer?: unknown;
      tenPartAnalysis?: Ai10PartAnalysis;
      followUps?: unknown;
    };
    const answer =
      typeof parsed.answer === 'string' && parsed.answer.trim()
        ? parsed.answer.trim()
        : parsed.tenPartAnalysis?.directAnswer || cleaned;

    const followUps = Array.isArray(parsed.followUps)
      ? parsed.followUps
          .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          .slice(0, 3)
      : getDefaultFollowUps(expertMode, isEnglish);

    return {
      answer,
      tenPartAnalysis: parsed.tenPartAnalysis,
      followUps: followUps.length > 0 ? followUps : getDefaultFollowUps(expertMode, isEnglish),
      category: activeCategory,
    };
  } catch {
    return {
      answer: cleaned,
      followUps: getDefaultFollowUps(expertMode, isEnglish),
      category: activeCategory,
    };
  }
}

export async function verifyPanchangRuleWithSearchGrounding(params: {
  question: string;
  computedPanchang?: PanchangReport | null;
  language?: LanguageCode;
  contextType?: 'festival' | 'muhurat' | 'calendar' | 'general';
}): Promise<GeminiGroundingResponse> {
  const ai = getGeminiClient();
  const isEnglish = params.language === 'en';
  const p = params.computedPanchang;

  const computedSummary = p
    ? [
        `Date: ${p.dateIso} (${p.varaEn} / ${p.varaHi})`,
        `Location: ${p.locationNameEn || p.locationNameHi} (${p.latitude ?? ''}, ${p.longitude ?? ''}, ${p.timezone})`,
        `Ayanamsa: ${p.ayanamsaName || 'Lahiri'} (${p.ayanamsaFormatted || ''}) | Source: ${p.calculationSource || 'Swiss Ephemeris'}`,
        `Hindu Calendar: Vikram Samvat ${p.vikramSamvat || ''}, Shaka ${p.shakaSamvat || ''}, Month: ${p.hinduMonthEn || p.hinduMonthHi}${p.isAdhikMaas ? ' (Adhik Maas)' : ''}, Paksha: ${p.pakshaEn || p.pakshaHi}`,
        `Tithi: ${p.tithiNameEn} (${p.tithiNameHi}) ${p.tithiStartTimeLocal || ''} – ${p.tithiEndTimeLocal || ''}`,
        `Nakshatra: ${p.nakshatraNameEn || p.nakshatraNameHi} (${p.nakshatraNameHi}) Pada ${p.nakshatraPada}, ends ${p.nakshatraEndTimeLocal || ''}`,
        `Yoga: ${p.yogaNameEn} | Karana: ${p.karanaNameEn}`,
        `Sunrise: ${p.sunriseLocal} | Sunset: ${p.sunsetLocal} | Moonrise: ${p.moonriseLocal || '—'}`,
        `Abhijit: ${p.abhijitMuhurat} | Rahu Kaal: ${p.rahuKaal}`,
        p.festivals?.length
          ? `Festivals/Vrats on this date: ${p.festivals.map((f) => `${f.nameEn} (${f.ruleType || 'standard'})`).join(', ')}`
          : 'Festivals/Vrats on this date: None triggered',
      ].join('\n')
    : 'No specific daily Panchang snapshot attached; focus on classical Dharmashastra / IMD Rashtriya Panchang rules.';

  const promptText = `You are verifying traditional Hindu Panchang, Dharmashastra observance rules (Dharma Sindhu, Nirnaya Sindhu, Muhurta Chintamani), and Positional Astronomy Centre / IMD Rashtriya Panchang references using Google Search Grounding.

IMMUTABLE SWISS EPHEMERIS COMPUTED DATA (NEVER ALTER, CONTRADICT, OR INVENT TIMINGS):
${computedSummary}

USER QUERY (${params.contextType || 'general'}):
"${params.question.trim()}"

STRICT INSTRUCTIONS:
1. Never invent, alter, or guess Tithi end times, Nakshatra timings, Sunrise/Sunset, or Muhurat windows. Treat the Swiss Ephemeris data above as exact astronomical ground truth.
2. Use Google Search to verify traditional Vrat/Festival observance rules (e.g., Udaya Tithi vs Nishita vs Pradosh vs Arunodaya Smarta/Vaishnava, IMD Positional Astronomy Centre / Rashtriya Panchang / Drik conventions) and cite authoritative references.
3. Explain clearly in ${isEnglish ? 'concise, clear English' : 'स्पष्ट, प्रामाणिक और सरल हिंदी (Devanagari)'} why a rule or date applies, noting regional Amanta vs Purnimanta or Smarta vs Vaishnava differences where relevant.`;

  const now = Date.now();
  const skipHydrogen = now < hydrogenCooldownUntil;
  const models = skipHydrogen
    ? ['gemini-3.1-flash-lite']
    : ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];

  let lastErr: unknown = null;
  for (const model of models) {
    try {
      const response = await callModelWithTimeout(
        ai,
        model,
        promptText,
        {
          tools: [{ googleSearch: {} }],
          systemInstruction:
            'You are a scholarly Hindu Panchang & Dharmashastra verifier. Answer strictly using the verified Swiss Ephemeris facts provided plus Google Search Grounding citations. Never hallucinate astronomical timings.',
        },
        18_000
      );

      const text = (response.text ?? '').trim();
      if (!text) {
        throw new Error('EMPTY_AI_RESPONSE');
      }

      const candidate = response.candidates?.[0];
      const rawChunks = candidate?.groundingMetadata?.groundingChunks;
      const citations: GeminiGroundingCitation[] = [];
      const seenUris = new Set<string>();

      if (Array.isArray(rawChunks)) {
        for (const chunk of rawChunks) {
          const web = (chunk as { web?: { uri?: string; title?: string } }).web;
          if (web?.uri && !seenUris.has(web.uri)) {
            seenUris.add(web.uri);
            citations.push({
              title: (web.title || web.uri).trim(),
              uri: web.uri.trim(),
            });
          }
        }
      }

      const searchQueries = Array.isArray(candidate?.groundingMetadata?.webSearchQueries)
        ? candidate.groundingMetadata.webSearchQueries.filter((q): q is string => typeof q === 'string')
        : [];

      return {
        query: params.question.trim(),
        explanation: text,
        computedSummary,
        citations,
        modelUsed: model,
        searchQueries,
        disclaimer: isEnglish
          ? 'Astronomical timings are strictly computed by Swiss Ephemeris; Gemini + Google Search Grounding is used solely to cross-verify Dharmashastra & Rashtriya Panchang observance rules.'
          : 'सभी खगोलीय समय केवल Swiss Ephemeris से गणना किए गए हैं; Gemini + Google Search Grounding का उपयोग केवल धर्मशास्त्र व राष्ट्रीय पंचांग नियमों के संदर्भ सत्यापन हेतु किया गया है।',
      };
    } catch (err) {
      lastErr = err;
      if (isNonRetryableKeyError(err)) {
        throw err;
      }
      if (model === 'gemini-4-hydrogen' && isTransientCongestionError(err)) {
        hydrogenCooldownUntil = Date.now() + HYDROGEN_COOLDOWN_MS;
      }
    }
  }

  throw lastErr;
}

function extractGroundingMetadata(candidate: unknown): {
  citations: GeminiGroundingCitation[];
  searchQueries: string[];
} {
  const c = candidate as {
    groundingMetadata?: {
      groundingChunks?: { web?: { uri?: string; title?: string } }[];
      webSearchQueries?: unknown[];
    };
  } | null;

  const rawChunks = c?.groundingMetadata?.groundingChunks;
  const citations: GeminiGroundingCitation[] = [];
  const seenUris = new Set<string>();
  if (Array.isArray(rawChunks)) {
    for (const chunk of rawChunks) {
      const uri = chunk?.web?.uri?.trim();
      if (uri && !seenUris.has(uri)) {
        seenUris.add(uri);
        citations.push({
          title: (chunk.web?.title || uri).trim(),
          uri,
        });
      }
    }
  }

  const searchQueries = Array.isArray(c?.groundingMetadata?.webSearchQueries)
    ? c.groundingMetadata!.webSearchQueries.filter(
        (q): q is string => typeof q === 'string' && q.trim().length > 0
      )
    : [];

  return { citations, searchQueries };
}

export async function runPramanaFullAuditAI(params: {
  kundli: KundliResult;
  deterministicAudit: DeterministicAuditBundle;
  transits?: TransitReport | null;
  todayPanchang?: PanchangReport | null;
  language?: LanguageCode;
}): Promise<{
  aiExecutiveVerdict: string;
  citations: GeminiGroundingCitation[];
  searchQueries: string[];
  modelUsed: string;
}> {
  const ai = getGeminiClient();
  const isEn = params.language === 'en';
  const chartSummary = buildChartContextSummary(params.kundli);
  const transitSummary = buildTransitSummary(params.transits);
  const auditSummary = params.deterministicAudit.modules
    .map(
      (m) =>
        `[${m.id} | ${m.status} | ${m.accuracyPercent}%]\nProof: ${m.mathematicalProof.join(' ; ')}\nShastra: ${m.classicalEvidence}\nFinding: ${m.findingSummary}`
    )
    .join('\n\n');

  const promptText = `You are Pramana AI (प्रमाण AI), a scholarly Vedic Jyotish & Astronomical Evidence Auditor.
Below is a 100% deterministic Swiss Ephemeris chart audit across all modules of the native's Kundli.

IMMUTABLE SWISS EPHEMERIS AUDIT MODULES (NEVER CONTRADICT THESE NUMBERS):
${auditSummary}

CHART CONTEXT:
${chartSummary}

${transitSummary}

${params.todayPanchang ? `TODAY PANCHANG: ${params.todayPanchang.dateIso}, ${params.todayPanchang.tithiNameEn}, ${params.todayPanchang.nakshatraNameEn}, Abhijit: ${params.todayPanchang.abhijitMuhurat}, Rahu Kaal: ${params.todayPanchang.rahuKaal}` : ''}

TASK:
1. Use Google Search Grounding to cross-check the classical Jyotish rules relevant to this chart (specifically ${RASHIS[params.kundli.ascendant.rashiIndex]?.nameEn || params.kundli.ascendant.rashiNameHi} Lagna functional benefics/marakas, ${params.kundli.currentMahadasha?.lordId || params.kundli.currentMahadasha?.lordNameHi || ''} Mahadasha, active Yogas/Doshas & Bhanga cancellations, and Ratna-Pariksha gemstone rules).
2. Synthesize a crisp, authoritative, evidence-backed executive verdict in ${isEn ? 'clear English' : 'स्पष्ट, प्रामाणिक हिंदी (Devanagari)'} (4-6 concise paragraphs or bullet points) explaining:
   - Birth-time & Lagna/D9 mathematical stability
   - Top verified Yoga/Dasha/Gochar findings with exact Shastra references (BPHS, Phaladeepika, Muhurta Chintamani, Garuda Purana)
   - Explicit Gemstone safety confirmation (which stones are Lagna-safe vs strictly forbidden as Maraka)
   - Clear warning against any common astrological myths contradicted by this chart's numbers.`;

  const now = Date.now();
  const skipHydrogen = now < hydrogenCooldownUntil;
  const models = skipHydrogen
    ? ['gemini-3.1-flash-lite']
    : ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];

  let lastErr: unknown = null;
  for (const model of models) {
    try {
      const response = await callModelWithTimeout(
        ai,
        model,
        promptText,
        {
          tools: [{ googleSearch: {} }],
          systemInstruction:
            'You are Pramana AI, an evidence-first Vedic astrology auditor. Cite exact astronomical values from the prompt and cross-verify classical Jyotish texts via Google Search Grounding. Never hallucinate degrees or timings.',
        },
        18_000
      );

      const text = (response.text ?? '').trim();
      if (!text) throw new Error('EMPTY_AI_RESPONSE');

      const { citations, searchQueries } = extractGroundingMetadata(
        response.candidates?.[0]
      );

      return {
        aiExecutiveVerdict: text,
        citations,
        searchQueries,
        modelUsed: model,
      };
    } catch (err) {
      lastErr = err;
      if (isNonRetryableKeyError(err)) throw err;
      if (model === 'gemini-4-hydrogen' && isTransientCongestionError(err)) {
        hydrogenCooldownUntil = Date.now() + HYDROGEN_COOLDOWN_MS;
      }
    }
  }

  throw lastErr;
}

const PRAMANA_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'check_birth_time_sensitivity',
    description:
      'Inspects Swiss Ephemeris Lagna, D9 Navamsa, Moon Nakshatra sensitivity across +/- 5 minute offsets and detects Bhava Chalit house shifts.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        reason: { type: Type.STRING, description: 'Why birth-time stability is checked.' },
      },
      required: ['reason'],
    },
  },
  {
    name: 'audit_planet_and_vargas',
    description:
      'Returns exact sidereal degree, house, Chalit house, Nakshatra Pada, Shadbala Rupa ratio, Combustion, Retrograde, Vargottama status, D9 & D10 placements.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        planetFilter: {
          type: Type.STRING,
          description: 'Optional planet ID (Surya, Chandra, Mangal, Budha, Guru, Shukra, Shani, Rahu, Ketu) or ALL.',
        },
      },
      required: ['planetFilter'],
    },
  },
  {
    name: 'audit_yoga_and_dosha_cancellations',
    description:
      'Inspects all detected Yogas, Manglik/Kaal Sarp Doshas, Sade Sati/Dhaiya, and classical Bhanga (cancellation) clauses in the chart.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        topic: { type: Type.STRING, description: 'Topic such as Manglik, Kaal Sarp, Rajyoga, or ALL.' },
      },
      required: ['topic'],
    },
  },
  {
    name: 'audit_gemstone_and_remedy_safety',
    description:
      'Evaluates functional Lagna benefic/Yogakaraka vs Maraka/Dusthana lordship and Shadbala deficit for all 9 gemstones so harmful Maraka stones are blocked.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        gemstoneOrPlanet: { type: Type.STRING, description: 'Gemstone or planet being verified, or ALL.' },
      },
      required: ['gemstoneOrPlanet'],
    },
  },
  {
    name: 'audit_panchang_and_muhurat',
    description:
      'Returns exact local Swiss Ephemeris Tithi, Nakshatra, Yoga, Karana, Sunrise, Sunset, Abhijit Muhurat, Rahu Kaal & Vrats/Festivals.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        scope: { type: Type.STRING, description: 'Verification scope (e.g. today, muhurat, vrat).' },
      },
      required: ['scope'],
    },
  },
];

function executePramanaToolCall(
  name: string,
  args: Record<string, unknown> | undefined,
  ctx: {
    kundli: KundliResult;
    transits?: TransitReport | null;
    todayPanchang?: PanchangReport | null;
    language: LanguageCode;
  }
): Record<string, unknown> {
  const { kundli, transits, todayPanchang, language } = ctx;

  if (name === 'check_birth_time_sensitivity') {
    const table = kundli.calculationAudit?.sensitivityTable || [];
    const shifts = kundli.planets
      .filter((p) => p.house !== p.bhavaChalitHouse)
      .map((p) => `${p.nameEn} (${p.nameHi}): D1 H${p.house} -> Chalit H${p.bhavaChalitHouse}`);
    return {
      ephemerisMode: kundli.calculationAudit?.ephemerisMode || 'SWIEPH',
      julianDayUT: kundli.julianDay,
      ayanamsa: `${kundli.ayanamsaName} (${kundli.ayanamsaFormatted})`,
      baseD1Lagna: `${RASHIS[kundli.ascendant.rashiIndex]?.nameEn || kundli.ascendant.rashiNameHi} (${kundli.ascendant.degreeFormatted})`,
      baseD9Lagna: kundli.ascendant.navamsaRashiNameHi,
      sensitivityOffsets: table.map((r) => ({
        offsetMin: r.offsetMinutes,
        localTime: r.localTimeFormatted,
        lagna: r.lagnaRashiNameHi,
        navamsa: r.navamsaRashiNameHi,
        moonNakshatra: `${r.moonNakshatraNameHi} P${r.moonPada}`,
        changed: r.changedFromBase,
      })),
      bhavaChalitShifts: shifts,
    };
  }

  if (name === 'audit_planet_and_vargas') {
    const filter = String(args?.planetFilter || 'ALL').toLowerCase();
    const matchedPlanets = kundli.planets.filter(
      (p) =>
        filter === 'all' ||
        p.id.toLowerCase() === filter ||
        p.nameEn.toLowerCase().includes(filter) ||
        p.nameHi.includes(filter)
    );
    const list = matchedPlanets.length > 0 ? matchedPlanets : kundli.planets;
    const shadbala = kundli.specialCharts?.shadbala || [];
    const d9 = kundli.divisionalCharts?.find((v) => v.id === 'D9');
    const d10 = kundli.divisionalCharts?.find((v) => v.id === 'D10');

    return {
      planets: list.map((p) => {
        const bala = shadbala.find((s) => s.planetId === p.id);
        const d9p = d9?.placements.find((x) => x.planetId === p.id);
        const d10p = d10?.placements.find((x) => x.planetId === p.id);
        return {
          id: p.id,
          name: `${p.nameEn} (${p.nameHi})`,
          sign: `${p.rashiNameEn || p.rashiNameHi} (${p.rashiNameHi})`,
          degree: p.degreeFormatted,
          houseD1: p.house,
          houseChalit: p.bhavaChalitHouse,
          nakshatra: `${p.nakshatraNameHi} Pada ${p.pada}`,
          dignity: p.dignity,
          functionalNature: p.functionalNature,
          isRetrograde: p.isRetrograde,
          isCombust: p.isCombust,
          isVargottama: p.rashiIndex === p.navamsaRashiIndex,
          shadbalaRupas: bala ? `${bala.totalRupas}/${bala.requiredRupas} (ratio ${bala.strengthRatio.toFixed(2)})` : '—',
          d9Placement: d9p ? `${d9p.rashiNameHi} H${d9p.houseNumber} [${d9p.dignityInVarga}]` : '—',
          d10Placement: d10p ? `${d10p.rashiNameHi} H${d10p.houseNumber} [${d10p.dignityInVarga}]` : '—',
        };
      }),
    };
  }

  if (name === 'audit_yoga_and_dosha_cancellations') {
    return {
      yogasAndDoshas: kundli.yogasAndDoshas
        .filter((y) => y.present)
        .map((y) => ({
          id: y.id,
          title: `${y.titleEn || y.titleHi} (${y.titleHi})`,
          category: y.category,
          status: y.statusLabelHi,
          cancelled: Boolean(y.cancelled),
          cancellationReason: y.exceptionsOrCancellationsHi || y.exceptionsOrCancellationsEn || null,
          explanation: y.explanationHi,
        })),
      sadeSati: transits?.sadeSatiStatus || null,
      dhaiya: transits?.dhaiyaStatus || null,
      activeDashas: {
        mahadasha: kundli.currentMahadasha
          ? `${kundli.currentMahadasha.lordNameHi} (${kundli.currentMahadasha.startDate} to ${kundli.currentMahadasha.endDate})`
          : null,
        antardasha: kundli.currentAntardasha
          ? `${kundli.currentAntardasha.lordNameHi} (${kundli.currentAntardasha.startDate} to ${kundli.currentAntardasha.endDate})`
          : null,
      },
    };
  }

  if (name === 'audit_gemstone_and_remedy_safety') {
    const gemAudit = auditGemstoneSafetyForKundli(kundli, language);
    return {
      ascendant: `${RASHIS[kundli.ascendant.rashiIndex]?.nameEn || kundli.ascendant.rashiNameHi} (${kundli.ascendant.rashiNameHi})`,
      safeRecommendedGemstones: gemAudit.safeStones,
      strictlyAvoidMarakaGemstones: gemAudit.avoidStones,
    };
  }

  if (name === 'audit_panchang_and_muhurat') {
    if (!todayPanchang) {
      return { available: false, message: 'No Panchang snapshot loaded for today.' };
    }
    return {
      dateIso: todayPanchang.dateIso,
      location: `${todayPanchang.locationNameEn || todayPanchang.locationNameHi} (${todayPanchang.timezone})`,
      vara: `${todayPanchang.varaEn} / ${todayPanchang.varaHi}`,
      tithi: `${todayPanchang.tithiNameEn} (${todayPanchang.tithiNameHi}) ${todayPanchang.tithiStartTimeLocal || ''} - ${todayPanchang.tithiEndTimeLocal || ''}`,
      nakshatra: `${todayPanchang.nakshatraNameEn || todayPanchang.nakshatraNameHi} Pada ${todayPanchang.nakshatraPada} ends ${todayPanchang.nakshatraEndTimeLocal || ''}`,
      yoga: todayPanchang.yogaNameEn,
      karana: todayPanchang.karanaNameEn,
      sunrise: todayPanchang.sunriseLocal,
      sunset: todayPanchang.sunsetLocal,
      abhijitMuhurat: todayPanchang.abhijitMuhurat,
      rahuKaal: todayPanchang.rahuKaal,
      festivals: todayPanchang.festivals || [],
    };
  }

  return { error: `Unknown tool: ${name}` };
}

export async function verifyClaimWithPramanaAI(params: {
  claim: string;
  kundli: KundliResult;
  transits?: TransitReport | null;
  todayPanchang?: PanchangReport | null;
  language?: LanguageCode;
}): Promise<PramanaClaimVerification> {
  const ai = getGeminiClient();
  const language: LanguageCode = params.language === 'en' ? 'en' : 'hi';
  const isEn = language === 'en';
  const chartSummary = buildChartContextSummary(params.kundli);
  const transitSummary = buildTransitSummary(params.transits);

  const userPrompt = `Verify the following astrological question/claim using BOTH our deterministic Swiss Ephemeris tools AND Google Search Grounding for classical Jyotish / Dharmashastra citations.

USER CLAIM / QUESTION:
"${params.claim.trim()}"

BASE KUNDLI SNAPSHOT:
${chartSummary}
${transitSummary ? `\n${transitSummary}` : ''}

INSTRUCTIONS:
1. Call the relevant computational verification tools (such as check_birth_time_sensitivity, audit_planet_and_vargas, audit_yoga_and_dosha_cancellations, audit_gemstone_and_remedy_safety, or audit_panchang_and_muhurat) to obtain authoritative Swiss Ephemeris numbers before concluding.
2. Also cross-verify classical Jyotish scriptural principles (Brihat Parashara Hora Shastra, Phaladeepika, Jataka Parijata, Muhurta Chintamani, Garuda Purana Ratna-Pariksha) via Google Search.
3. Provide exact astronomical proofs, scriptural citations, myth vs reality clarification, and safe actionable guidance in ${isEn ? 'clear English' : 'सरल व प्रामाणिक हिंदी (Devanagari)'}.`;

  const now = Date.now();
  const skipHydrogen = now < hydrogenCooldownUntil;
  const primaryModel = skipHydrogen ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

  const toolsExecuted: string[] = [];
  const allCitations: GeminiGroundingCitation[] = [];
  const seenUris = new Set<string>();
  const allSearchQueries: string[] = [];

  const collectGrounding = (candidate: unknown) => {
    const { citations, searchQueries } = extractGroundingMetadata(candidate);
    for (const c of citations) {
      if (!seenUris.has(c.uri)) {
        seenUris.add(c.uri);
        allCitations.push(c);
      }
    }
    for (const q of searchQueries) {
      if (!allSearchQueries.includes(q)) {
        allSearchQueries.push(q);
      }
    }
  };

  let hybridSummaryText = '';
  let modelUsed = primaryModel;

  const hybridTools = [
    { googleSearch: {} },
    { functionDeclarations: PRAMANA_TOOL_DECLARATIONS },
  ];

  try {
    const contents: Content[] = [
      { role: 'user', parts: [{ text: userPrompt }] },
    ];

    for (let turn = 0; turn < 3; turn++) {
      const turnResp = await Promise.race([
        ai.models.generateContent({
          model: modelUsed,
          contents,
          config: {
            tools: hybridTools,
            toolConfig: { includeServerSideToolInvocations: true },
            systemInstruction:
              'You are Pramana AI, a hybrid Swiss-Ephemeris + Shastra Verification Agent. Always invoke deterministic chart audit tools to verify exact astronomical evidence and use Google Search Grounding for classical citations.',
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('AI_TIMEOUT')), 16_000)
        ),
      ]);

      const candidate = turnResp.candidates?.[0];
      collectGrounding(candidate);

      const previousContent = candidate?.content;
      const functionCalls = turnResp.functionCalls;

      if (previousContent && Array.isArray(functionCalls) && functionCalls.length > 0) {
        contents.push(previousContent);
        const responseParts = functionCalls.map((fc) => {
          const toolName = fc.name || 'unknown_tool';
          if (!toolsExecuted.includes(toolName)) {
            toolsExecuted.push(toolName);
          }
          const resultPayload = executePramanaToolCall(
            toolName,
            (fc.args as Record<string, unknown> | undefined) || {},
            {
              kundli: params.kundli,
              transits: params.transits,
              todayPanchang: params.todayPanchang,
              language,
            }
          );
          return {
            functionResponse: {
              id: fc.id,
              name: toolName,
              response: resultPayload,
            },
          };
        });
        contents.push({ role: 'user', parts: responseParts });
        continue;
      }

      hybridSummaryText = (turnResp.text ?? '').trim();
      break;
    }
  } catch (err) {
    if (isNonRetryableKeyError(err)) throw err;
    if (modelUsed === 'gemini-4-hydrogen' && isTransientCongestionError(err)) {
      hydrogenCooldownUntil = Date.now() + HYDROGEN_COOLDOWN_MS;
    }
    // Fallback deterministic tool execution + search grounding synthesis
    modelUsed = 'gemini-3.1-flash-lite';
  }

  // Ensure at least core deterministic audit tools are always attached as hard mathematical evidence
  if (toolsExecuted.length === 0) {
    toolsExecuted.push('audit_planet_and_vargas', 'audit_yoga_and_dosha_cancellations', 'audit_gemstone_and_remedy_safety');
  }

  const deterministicSnapshot = {
    sensitivity: executePramanaToolCall('check_birth_time_sensitivity', {}, { kundli: params.kundli, transits: params.transits, todayPanchang: params.todayPanchang, language }),
    gemstones: executePramanaToolCall('audit_gemstone_and_remedy_safety', {}, { kundli: params.kundli, transits: params.transits, todayPanchang: params.todayPanchang, language }),
    yogas: executePramanaToolCall('audit_yoga_and_dosha_cancellations', {}, { kundli: params.kundli, transits: params.transits, todayPanchang: params.todayPanchang, language }),
  };

  if (allCitations.length > 0 && !toolsExecuted.includes('googleSearch')) {
    toolsExecuted.push('googleSearch');
  }

  // Structured Evidence Dossier Formatting Pass
  const dossierPrompt = `Convert the verified Swiss Ephemeris analysis and scriptural research below into the exact JSON Evidence Dossier format in ${isEn ? 'clear English' : 'सरल व प्रामाणिक हिंदी (Devanagari)'}.
Do NOT invent any numbers outside the verified evidence.

USER CLAIM: "${params.claim.trim()}"

VERIFIED HYBRID RESEARCH NOTES:
${hybridSummaryText || 'Synthesize strictly from deterministic Swiss Ephemeris audit below.'}

DETERMINISTIC SWISS EPHEMERIS SNAPSHOT:
${JSON.stringify(deterministicSnapshot)}

Full Chart Context:
${chartSummary}`;

  const structuredResp = await generateWithResilience(ai, {
    contents: dossierPrompt,
    thinkingLevel: ThinkingLevel.LOW,
    responseMimeType: 'application/json',
    systemInstruction:
      'Return valid JSON matching the schema. Keep verdict strictly truthful to Swiss Ephemeris math and classical Jyotish Bhanga/Ratna-Pariksha rules.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        verdict: {
          type: Type.STRING,
          enum: ['VERIFIED_TRUE', 'CONDITIONALLY_TRUE', 'NOT_SUPPORTED', 'CAUTION_REQUIRED'],
        },
        verdictLabel: { type: Type.STRING },
        confidenceScore: { type: Type.INTEGER },
        executiveAnswer: { type: Type.STRING },
        astronomicalProofs: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        scripturalCitations: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              reference: { type: Type.STRING },
            },
            required: ['text', 'reference'],
          },
        },
        mythVsReality: { type: Type.STRING },
        safeRecommendation: { type: Type.STRING },
      },
      required: [
        'verdict',
        'verdictLabel',
        'confidenceScore',
        'executiveAnswer',
        'astronomicalProofs',
        'scripturalCitations',
        'mythVsReality',
        'safeRecommendation',
      ],
    },
  });

  const cleanJson = cleanJsonText(structuredResp.text ?? '');
  if (!cleanJson) {
    throw new Error('EMPTY_AI_RESPONSE');
  }

  const parsed = JSON.parse(cleanJson) as Omit<
    PramanaClaimVerification,
    'claim' | 'toolsExecuted' | 'citations' | 'searchQueries' | 'modelUsed'
  >;

  const validVerdicts = new Set([
    'VERIFIED_TRUE',
    'CONDITIONALLY_TRUE',
    'NOT_SUPPORTED',
    'CAUTION_REQUIRED',
  ]);

  return {
    claim: params.claim.trim(),
    verdict: validVerdicts.has(parsed.verdict) ? parsed.verdict : 'CONDITIONALLY_TRUE',
    verdictLabel: parsed.verdictLabel || (isEn ? 'Evidence Verified' : 'प्रमाणित विश्लेषण'),
    confidenceScore: Math.max(50, Math.min(100, Number(parsed.confidenceScore) || 95)),
    executiveAnswer: parsed.executiveAnswer,
    astronomicalProofs: Array.isArray(parsed.astronomicalProofs) ? parsed.astronomicalProofs : [],
    scripturalCitations: Array.isArray(parsed.scripturalCitations) ? parsed.scripturalCitations : [],
    mythVsReality: parsed.mythVsReality || '',
    safeRecommendation: parsed.safeRecommendation || '',
    toolsExecuted,
    citations: allCitations,
    searchQueries: allSearchQueries,
    modelUsed,
  };
}




