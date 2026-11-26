import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AiPredictionResponse,
  DivisionId,
  KundliResult,
  LanguageCode,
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

function buildChartContextSummary(kundli: KundliResult): string {
  const {
    birthDetails,
    ascendant,
    moonSignInfo,
    planets,
    ashtakvarga,
    currentMahadasha,
    currentAntardasha,
    yogasAndDoshas,
    specialCharts,
    divisionalCharts,
  } = kundli;

  const planetLines = planets
    .map(
      (p) =>
        `${p.nameHi} (${p.nameEn}): ${p.rashiNameHi} ${p.degreeFormatted}, भाव ${p.house} (चलित ${p.bhavaChalitHouse}), नक्षत्र ${p.nakshatraNameHi} चरण ${p.pada}, नवांश (D9) ${p.navamsaRashiNameHi} (भाव ${p.navamsaHouse}), अवस्था: ${p.dignity}, प्रकृति: ${p.functionalNature}${p.isRetrograde ? ', वक्री' : ''}${p.isCombust ? ', अस्त' : ''}`
    )
    .join('\n');

  const savLines = ashtakvarga.sarvashtakvargaHouses
    .map((h) => `भाव ${h.houseNumber} (${h.rashiNameHi}): ${h.totalBindus} बिंदु (${h.strengthLabel})`)
    .join(', ');

  const shadbalaLines = specialCharts
    ? specialCharts.shadbala
        .map((s) => `${s.planetNameHi}: ${s.totalRupas}/${s.requiredRupas} रूपा (${s.statusHi})`)
        .join(', ')
    : '';

  const vargaSummary = divisionalCharts
    ? divisionalCharts
        .filter((v) => ['D1', 'D2', 'D4', 'D7', 'D9', 'D10', 'D12', 'D24'].includes(v.id))
        .map((v) => `${v.id}(${v.nameEn}): लग्न ${v.lagnaRashiNameHi}, बल ${v.strengthScore}/100`)
        .join(' | ')
    : '';

  const yogaLines = yogasAndDoshas
    .filter((y) => y.present)
    .map((y) => `${y.titleHi}: ${y.statusLabelHi}${y.cancelled ? ' (परिहार/भंग)' : ''}`)
    .join('\n');

  const today = new Date().toISOString().slice(0, 10);

  return `
आज की तिथि: ${today}
जातक का नाम: ${birthDetails.name}
जन्म तिथि व समय: ${birthDetails.date} ${birthDetails.time} (${birthDetails.city.timezone})
जन्म स्थान: ${birthDetails.city.nameHi} (${birthDetails.city.latitude}, ${birthDetails.city.longitude})
अयनांश: ${kundli.ayanamsaName} (${kundli.ayanamsaFormatted})
लग्न (D1): ${ascendant.rashiNameHi} ${ascendant.degreeFormatted} (नक्षत्र: ${ascendant.nakshatraNameHi} चरण ${ascendant.pada}), दशम मध्य (MC): ${ascendant.midheavenRashiNameHi} ${ascendant.midheavenFormatted}
नवांश लग्न (D9): ${ascendant.navamsaRashiNameHi}
चंद्र राशि: ${moonSignInfo.rashiNameHi} (नक्षत्र: ${moonSignInfo.nakshatraNameHi} चरण ${moonSignInfo.pada})

9 ग्रह स्थिति (Swiss Ephemeris):
${planetLines}

षड्बल सारांश:
${shadbalaLines}

प्रमुख वर्ग चार्ट:
${vargaSummary}

वर्तमान विम्शोत्तरी दशा:
महादशा: ${currentMahadasha ? `${currentMahadasha.lordNameHi} (${currentMahadasha.startDate} से ${currentMahadasha.endDate})` : 'अज्ञात'}
अंतर्दशा: ${currentAntardasha ? `${currentAntardasha.lordNameHi} (${currentAntardasha.startDate} से ${currentAntardasha.endDate})` : 'अज्ञात'}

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
1. प्रत्येक भविष्यवाणी में वास्तविक ग्रह, भाव, नवांश/वर्ग, दशा तारीख, गोचर और अष्टकवर्ग/षड्बल बिंदु का सटीक तर्क अवश्य दें।
2. टोन सकारात्मक, संतुलित, जिम्मेदार और स्पष्ट रखें (डर या अंधविश्वास न फैलाएँ)।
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

export async function generateAstroVaaniReply(params: {
  question: string;
  language?: string;
  answerStyle?: 'short' | 'detailed' | 'technical';
  kundli?: KundliResult | null;
  transits?: TransitReport | null;
  history?: { role: string; text: string }[];
}): Promise<string> {
  const ai = getGeminiClient();
  const { question, language = 'hi-IN', answerStyle = 'detailed', kundli, transits, history = [] } = params;

  const isEnglish = language.toLowerCase().startsWith('en');
  const styleRule =
    answerStyle === 'short'
      ? 'Keep the response concise (3-5 crisp, warm sentences easy to listen to via voice).'
      : answerStyle === 'technical'
        ? 'Include exact planetary degrees, houses, D9/D10 divisional dignity, Shadbala/Ashtakvarga points, and Dasha + Transit dates.'
        : 'Give a warm, structured, clear explanation (6-8 sentences max so it reads and speaks naturally) citing actual houses, planets, D9, Dasha dates, and Gochar transits.';

  const kundliSummary = kundli
    ? buildChartContextSummary(kundli)
    : 'No active Kundli birth profile has been loaded yet.';

  const transitSummary = transits
    ? `वर्तमान गोचर (${transits.targetDateIso}): साढ़ेसाती: ${transits.sadeSatiStatus.phaseHi}, ढैय्या: ${transits.dhaiyaStatus.active ? 'सक्रिय' : 'नहीं'}। ${transits.dashaGocharCombinedHi} प्रमुख ग्रह गोचर: ${transits.transits
        .filter((t) => ['Shani', 'Guru', 'Rahu', 'Ketu'].includes(t.id))
        .map((t) => `${t.nameHi}: ${t.transitRashiNameHi} (लग्न से ${t.houseFromLagna}वाँ, चंद्र से ${t.houseFromMoon}वाँ)`)
        .join('; ')}`
    : '';

  const historyLines = history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Astro Vaani'}: ${m.text}`)
    .join('\n');

  const promptText = `
${kundliSummary}

${transitSummary}

Recent Conversation:
${historyLines || 'New conversation'}

User Question:
"${question}"
`.trim();

  const response = await generateWithResilience(ai, {
    contents: promptText,
    thinkingLevel: ThinkingLevel.LOW,
    systemInstruction: `You are Astro Vaani AI (एस्ट्रो वाणी AI), the respectful, wise Vedic Astrology assistant inside Apni Kundli.
Language: Respond in ${isEnglish ? 'clear, warm natural Indian English' : 'सरल, मधुर, सम्मानजनक और स्वाभाविक हिंदी (Devanagari)'} — never robotic. If the user writes in Hinglish, match naturally in clean Hindi or easy Hinglish as appropriate for speech output.
Response Style: ${styleRule}

STRICT RULES:
1. Never invent planetary positions, degrees, Dashas, or Yogas. Use ONLY the verified Swiss Ephemeris Kundli & Transit data above.
2. If no Kundli data is provided above, politely invite the user to create or select their Kundli (birth date, time, place) for personalized chart reading, while still answering general Vedic astrology concepts helpfully.
3. Explain technical Jyotish terms simply. Never present astrology as guaranteed fate or create fear or suggest expensive remedies.
4. Keep formatting clean plain text / light paragraphs (avoid heavy markdown asterisks or tables since replies are read aloud by Text-to-Speech).`,
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('EMPTY_AI_RESPONSE');
  }
  return text;
}

