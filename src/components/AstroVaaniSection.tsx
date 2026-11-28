import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Baby,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  FileDown,
  Flame,
  GraduationCap,
  Heart,
  History,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Plane,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings as SettingsIcon,
  Share2,
  Sparkles,
  Square,
  Trash2,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { fetchWithTimeout, formatApiErrorMessage } from '../lib/httpClient';
import { ensureMicPermission } from '../lib/micPermission';
import { exportKundliToPdf } from '../lib/pdfExport';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';
import type {
  Ai10PartAnalysis,
  AiExpertMode,
  AiQuestionCategory,
  AppSettings,
  AstroChatMessage,
  KundliResult,
  SavedAiAnswer,
  SavedKundliProfile,
} from '../types/kundli';

export interface AstroVaaniSectionProps {
  kundli: KundliResult | null;
  settings: AppSettings;
  savedProfiles?: SavedKundliProfile[];
  onSelectProfile?: (profile: SavedKundliProfile) => void;
  initialQuestion?: string | null;
  onClearInitialQuestion?: () => void;
  onOpenSettings: () => void;
  onCreateKundli: () => void;
}

export interface ShastraCategoryDef {
  id: AiExpertMode;
  category: AiQuestionCategory;
  emoji: string;
  nameHi: string;
  nameEn: string;
  descHi: string;
  descEn: string;
  charts: string;
  quickQuestionsHi: string[];
  quickQuestionsEn: string[];
}

export const SHASTRA_CATEGORIES: ShastraCategoryDef[] = [
  {
    id: 'career',
    category: 'career',
    emoji: '💼',
    nameHi: 'करियर व सरकारी नौकरी',
    nameEn: 'Career & Govt Jobs',
    descHi: 'D1 + D10 दशमांश, दशम भाव व पदोन्नति',
    descEn: 'D1 + D10 Dashamsha, 10th Lord & Promotion',
    charts: 'D1 + D10',
    quickQuestionsHi: [
      'क्या मेरी कुंडली में सरकारी नौकरी या उच्च पद का प्रबल योग है?',
      'करियर में पदोन्नति, स्थानांतरण या स्थिरता का शुभ समय कब है?',
      'दशमांश (D10) के अनुसार मेरे लिए नौकरी उपयुक्त है या व्यापार?',
    ],
    quickQuestionsEn: [
      'Is there yoga for a government job or leadership role in my chart?',
      'When is the next favourable window for career promotion or change?',
      'Does D10 Dashamsha favour corporate employment or business?',
    ],
  },
  {
    id: 'marriage',
    category: 'marriage',
    emoji: '💍',
    nameHi: 'विवाह व संबंध',
    nameEn: 'Marriage & Relations',
    descHi: 'D1 + D9 नवांश, सप्तम भाव व जीवनसाथी',
    descEn: 'D1 + D9 Navamsa, 7th Lord & Spouse Nature',
    charts: 'D1 + D9',
    quickQuestionsHi: [
      'नवांश (D9) व सप्तमेश के अनुसार जीवनसाथी का स्वभाव कैसा होगा?',
      'विवाह या वैवाहिक संबंध में सामंजस्य का शुभ समय कब बन रहा है?',
      'क्या मेरी कुंडली में मांगलिक दोष या उसका परिहार (भंग) उपस्थित है?',
    ],
    quickQuestionsEn: [
      'What does my D9 Navamsa and 7th lord reveal about my spouse?',
      'When is the auspicious Dasha-Gochar period for marriage or harmony?',
      'Does my chart have Manglik Dosha, and is there classical cancellation?',
    ],
  },
  {
    id: 'wealth',
    category: 'wealth',
    emoji: '💰',
    nameHi: 'धन, संपत्ति व निवेश',
    nameEn: 'Finance, Wealth & Property',
    descHi: 'D1 + D2 होरा + D4 व धन योग',
    descEn: 'D1 + D2 Hora, D4 & Dhana Yogas',
    charts: 'D1 + D2 + D4',
    quickQuestionsHi: [
      'मेरी कुंडली के धन योग और लक्ष्मी योग कब सक्रिय होंगे?',
      'अचल संपत्ति, भूमि या नया घर (D4) खरीदने का योग कब है?',
      'दीर्घकालिक निवेश व आर्थिक स्थिरता के लिए क्या उपाय करें?',
    ],
    quickQuestionsEn: [
      'When will my Dhana Yogas and wealth potentials activate?',
      'What timeframe supports purchasing real estate, land, or a home (D4)?',
      'What does my chart indicate regarding investment growth and cautions?',
    ],
  },
  {
    id: 'business',
    category: 'business',
    emoji: '🏢',
    nameHi: 'व्यापार व उद्यम',
    nameEn: 'Business & Ventures',
    descHi: 'D1 + D7 + D10 व एकादश भाव',
    descEn: 'D1 + D7 + D10 & 11th House Gains',
    charts: 'D1 + D7 + D10',
    quickQuestionsHi: [
      'क्या स्वतंत्र व्यापार शुरू करना मेरे लिए फलदायी रहेगा?',
      'साझेदारी (Partnership) का व्यापार अनुकूल है या एकल उद्यम?',
      'नया व्यापारिक प्रोजेक्ट लॉन्च करने का श्रेष्ठ समय कब है?',
    ],
    quickQuestionsEn: [
      'Is starting an independent business venture supported by my chart?',
      'Are business partnerships favourable or should I build independently?',
      'What is the most auspicious timing to launch a commercial project?',
    ],
  },
  {
    id: 'education',
    category: 'education',
    emoji: '🎓',
    nameHi: 'शिक्षा व उच्च अध्ययन',
    nameEn: 'Education & Studies',
    descHi: 'D1 + D24 चतुर्विंशांश व पंचम भाव',
    descEn: 'D1 + D24 Chaturvimsamsa & 5th House',
    charts: 'D1 + D24',
    quickQuestionsHi: [
      'D24 चतुर्विंशांश के अनुसार उच्च शिक्षा के लिए कौन-सा क्षेत्र श्रेष्ठ है?',
      'प्रतियोगी परीक्षाओं में सफलता के लिए वर्तमान दशा कितनी अनुकूल है?',
      'विद्या में एकाग्रता और सफलता के लिए कौन-सी वैदिक साधना करें?',
    ],
    quickQuestionsEn: [
      'Which higher academic fields are strongly supported by D24 chart?',
      'How supportive is my active Dasha for competitive exam success?',
      'What Vedic study remedies help concentration and memory retention?',
    ],
  },
  {
    id: 'foreign',
    category: 'foreign',
    emoji: '✈️',
    nameHi: 'विदेश यात्रा व सैटलमेंट',
    nameEn: 'Foreign Relocation',
    descHi: 'D1 + D4 + D9 + D12 व द्वादश भाव',
    descEn: 'D1 + D4 + D9 + D12 & 12th House',
    charts: 'D1 + D4 + D12',
    quickQuestionsHi: [
      'क्या मेरी कुंडली में विदेश यात्रा या स्थायी विदेश वास (PR) का योग है?',
      'विदेश से जुड़े वीज़ा या कार्य अवसर किस समय सक्रिय होंगे?',
      'विदेश में निवास करना मेरे लिए अधिक फलदायी रहेगा या स्वदेश?',
    ],
    quickQuestionsEn: [
      'Do my 9th and 12th houses support permanent foreign settlement?',
      'When will international visa or job opportunities become active?',
      'Is living abroad more fruitful for me, or returning to homeland?',
    ],
  },
  {
    id: 'health',
    category: 'health',
    emoji: '🌿',
    nameHi: 'स्वास्थ्य व जीवन-ऊर्जा',
    nameEn: 'Health & Vitality',
    descHi: 'D1 + D6 + D8 व लग्न बल',
    descEn: 'D1 + D6 + D8 & Lagna Vitality',
    charts: 'D1 + D6 + D8',
    quickQuestionsHi: [
      'मेरी जीवन-ऊर्जा व मानसिक शांति के लिए कौन-से ग्रह जिम्मेदार हैं?',
      'आयुर्वेदिक त्रिदोष संतुलन के लिए पारंपरिक ज्योतिषीय मार्गदर्शन क्या है?',
      'स्वास्थ्य के प्रति विशेष सजगता किस दशा-गोचर काल में रखनी चाहिए?',
    ],
    quickQuestionsEn: [
      'Which planets govern my core vitality, immunity, and mental peace?',
      'What traditional Ayurvedic lifestyle balance is suggested by my chart?',
      'Which transit periods suggest extra mindful self-care and rest?',
    ],
  },
  {
    id: 'children',
    category: 'children',
    emoji: '👶',
    nameHi: 'संतान व परिवार',
    nameEn: 'Family & Children',
    descHi: 'D1 + D7 सप्तांश व पंचम भाव',
    descEn: 'D1 + D7 Saptamsha & 5th Lord',
    charts: 'D1 + D7',
    quickQuestionsHi: [
      'D7 सप्तांश और पंचमेश के अनुसार संतान सुख का योग कैसा है?',
      'संतान प्राप्ति या परिवार विस्तार के लिए अनुकूल समय कब बनेगा?',
      'परिवार में आपसी सामंजस्य और प्रेम बढ़ाने के पारंपरिक उपाय क्या हैं?',
    ],
    quickQuestionsEn: [
      'What does D7 Saptamsha and 5th house reveal about children & family?',
      'When is the auspicious Dasha period for childbirth or family harmony?',
      'What traditional practices promote harmony and peace among family members?',
    ],
  },
  {
    id: 'spirituality',
    category: 'spirituality',
    emoji: '🧘',
    nameHi: 'अध्यात्म व मोक्ष',
    nameEn: 'Spirituality & Moksha',
    descHi: 'D1 + D20 विंशांश, नवम व द्वादश भाव',
    descEn: 'D1 + D20 Vimsamsa, 9th & 12th Houses',
    charts: 'D1 + D20',
    quickQuestionsHi: [
      'D20 विंशांश और आत्मकारक के अनुसार मेरे इष्ट देव व साधना मार्ग कौन-सा है?',
      'चित्त की शांति और आत्मिक जागरण के लिए कौन-सा मंत्र जप श्रेष्ठ है?',
      'मेरी कुंडली में गुरु कृपा और आध्यात्मिक प्रगति का योग कब तीव्र होगा?',
    ],
    quickQuestionsEn: [
      'What does D20 Vimsamsa reveal about my spiritual path and Ishta Devata?',
      'Which classical mantra or meditation practice aligns with my Atmakaraka?',
      'When will spiritual breakthrough and inner peace peak in my chart?',
    ],
  },
  {
    id: 'strengths',
    category: 'strengths',
    emoji: '⚡',
    nameHi: 'प्रतिभा व राजयोग',
    nameEn: 'Strengths & Raj Yogas',
    descHi: 'D1 लग्न, षड्बल व आत्मकारक',
    descEn: 'D1 Lagna, Shadbala & Atmakaraka',
    charts: 'D1 + Shadbala',
    quickQuestionsHi: [
      'षड्बल में मेरा सबसे बलवान ग्रह कौन-सा है और इसका लाभ कैसे उठाऊँ?',
      'मेरी कुंडली में कौन-से विशिष्ट पंच महापुरुष या राजयोग उपस्थित हैं?',
      'मेरे व्यक्तित्व की सबसे बड़ी जन्मजात शक्ति और चुनौती क्या है?',
    ],
    quickQuestionsEn: [
      'What is my strongest planet in Shadbala and how should I harness it?',
      'What key Raj Yogas or Pancha Mahapurusha Yogas exist in my chart?',
      'What are my innate psychological strengths and areas for growth?',
    ],
  },
  {
    id: 'dasha',
    category: 'dasha',
    emoji: '⏳',
    nameHi: 'दशा व गोचर प्रभाव',
    nameEn: 'Dasha & Transits',
    descHi: 'विम्शोत्तरी 5 स्तर व शनि-गुरु गोचर',
    descEn: 'Vimshottari 5-Levels & Transit Synergy',
    charts: 'Dasha + Gochar',
    quickQuestionsHi: [
      'मेरी वर्तमान महादशा और अंतर्दशा का शनि-गुरु गोचर से क्या तालमेल है?',
      'आगामी दशा परिवर्तन मेरे जीवन के किस क्षेत्र में नया मोड़ लाएगा?',
      'साढ़ेसाती या ढैय्या का मेरी वर्तमान दशा पर क्या विशेष प्रभाव पड़ रहा है?',
    ],
    quickQuestionsEn: [
      'How does my active Antardasha interact with current Saturn/Jupiter transits?',
      'What major life shift will my upcoming Dasha change usher in?',
      'How is Sade Sati or Dhaiya interacting with my primary planetary rulers?',
    ],
  },
  {
    id: 'future',
    category: 'future',
    emoji: '🔮',
    nameHi: 'वर्षवार भविष्य विश्लेषण',
    nameEn: 'Future Predictions',
    descHi: '1, 3, 5 व 10 वर्ष की समयरेखा',
    descEn: '1, 3, 5 & 10 Years Prediction Timelines',
    charts: 'D1 + D9 + Transits',
    quickQuestionsHi: [
      'अगले 12 महीनों में कौन-से महत्वपूर्ण ग्रह-गोचर परिवर्तन होंगे?',
      'आने वाले 3 वर्षों में करियर और आर्थिक स्थिति का समग्र रुख क्या रहेगा?',
      'आगामी 5 वर्षों में मेरे जीवन का सबसे अनुकूल व स्वर्णिम कालखंड कब होगा?',
    ],
    quickQuestionsEn: [
      'What are the key astrological milestones expected in the next 12 months?',
      'What is the 3-year outlook for my career and financial progression?',
      'Which upcoming year in the next 5 years offers peak breakthrough potential?',
    ],
  },
];

export const FUTURE_TIMELINES = [
  { years: 1, labelHi: 'अगले 12 माह (1 वर्ष)', labelEn: 'Next 12 Months', emoji: '📅' },
  { years: 3, labelHi: 'आगामी 3 वर्ष', labelEn: 'Next 3 Years', emoji: '⏳' },
  { years: 5, labelHi: 'आगामी 5 वर्ष', labelEn: 'Next 5 Years', emoji: '🔮' },
  { years: 10, labelHi: 'आगामी 10 वर्ष', labelEn: 'Next 10 Years', emoji: '🌌' },
] as const;

export const TEN_PART_TITLES: {
  key: keyof Ai10PartAnalysis;
  num: string;
  hi: string;
  en: string;
  emoji: string;
}[] = [
  { key: 'directAnswer', num: '1', hi: 'सीधा समाधान व स्पष्ट उत्तर', en: 'Direct Answer & Solution', emoji: '🎯' },
  { key: 'planetaryPlacements', num: '2', hi: 'मुख्य ग्रह स्थिति, अंश व अवस्था', en: 'Planetary Placements & Dignities', emoji: '🪐' },
  { key: 'housesAndLords', num: '3', hi: 'संबंधित भाव व भावेश प्रभाव', en: 'Houses & Lords Impact', emoji: '🏛️' },
  { key: 'dashaAndTransits', num: '4', hi: 'वर्तमान दशा व गोचर तालमेल', en: 'Dasha & Transit Synergy', emoji: '⏳' },
  { key: 'divisionalCharts', num: '5', hi: 'वर्ग चार्ट प्रमाण (D9 / D10 / D2 आदि)', en: 'Divisional Charts (Vargas)', emoji: '📊' },
  { key: 'classicalReasoning', num: '6', hi: 'शास्त्रीय ग्रंथ संदर्भ (BPHS / फलदीपिका)', en: 'Classical Shastra Citations', emoji: '📜' },
  { key: 'favourablePeriods', num: '7', hi: 'अनुकूल समय व शुभ कालखंड', en: 'Favourable Windows & Timing', emoji: '🌟' },
  { key: 'challengesAndCautions', num: '8', hi: 'सावधानियाँ, चुनौतियाँ व सतर्कता', en: 'Challenges & Precautions', emoji: '🛡️' },
  { key: 'remediesAndSadhanas', num: '9', hi: 'प्रामाणिक वैदिक उपाय व साधना', en: 'Authentic Remedies & Sadhana', emoji: '🕉️' },
  { key: 'confidenceAndLimitations', num: '10', hi: 'ज्योतिषीय मर्यादा व पुरुषार्थ', en: 'Scope of Interpretation & Free Will', emoji: '⚖️' },
];

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous?: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

function splitIntoSpeechChunks(text: string): string[] {
  const cleaned = text.replace(/[*#_`]/g, '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const rawParts = cleaned.split(/(?<=[।.!?])\s+/);
  const chunks: string[] = [];
  for (const part of rawParts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.length <= 180) {
      chunks.push(trimmed);
    } else {
      const subParts = trimmed.split(/(?<=[,;:])\s+/);
      for (const sub of subParts) {
        if (sub.trim()) chunks.push(sub.trim());
      }
    }
  }
  return chunks.length > 0 ? chunks : [cleaned];
}

export const AstroVaaniSection: React.FC<AstroVaaniSectionProps> = ({
  kundli,
  settings,
  savedProfiles = [],
  onSelectProfile,
  initialQuestion,
  onClearInitialQuestion,
  onOpenSettings,
  onCreateKundli,
}) => {
  const [language, setLanguage] = useState<'hi' | 'en'>(
    settings.language.toLowerCase().startsWith('en') ? 'en' : 'hi'
  );
  const isEn = language === 'en';

  const [activeCategory, setActiveCategory] = useState<AiQuestionCategory>('career');
  const [answerStyle, setAnswerStyle] = useState<'detailed' | 'short'>('detailed');
  const [messages, setMessages] = useState<AstroChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentlySpeakingId, setCurrentlySpeakingId] = useState<string | null>(null);
  const [speakerEnabled, setSpeakerEnabled] = useState(settings.autoSpeak);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [savedAnswers, setSavedAnswers] = useState<SavedAiAnswer[]>([]);
  const [savedLoading, setSavedLoading] = useState(false);
  const [quotaInfo, setQuotaInfo] = useState<{ count: number; remaining: number; maxDaily: number } | null>(null);
  const [expandedAnalysisId, setExpandedAnalysisId] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const latestInterimRef = useRef<string>('');
  const submittedOnResultRef = useRef<boolean>(false);
  const manualStopRef = useRef<boolean>(false);
  const speechSessionRef = useRef<number>(0);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const lastInitialQRef = useRef<string | null>(null);
  const textInputRef = useRef<HTMLInputElement>(null);
  const printPdfRef = useRef<HTMLDivElement>(null);

  // Load server-side history on mount or Kundli change
  useEffect(() => {
    let isCancelled = false;
    const fetchHistory = async () => {
      try {
        const kundliId = kundli ? `${kundli.birthDetails.name}_${kundli.birthDetails.date}` : '';
        const url = kundliId
          ? `/api/ai/history?kundliId=${encodeURIComponent(kundliId)}`
          : '/api/ai/history';
        const res = await fetchWithTimeout(url, { method: 'GET', timeoutMs: 12000 });
        if (res.ok && !isCancelled) {
          const data = await res.json();
          if (Array.isArray(data.history) && data.history.length > 0) {
            const formatted: AstroChatMessage[] = data.history.map((m: any) => {
              let parsedAnalysis: Ai10PartAnalysis | undefined;
              try {
                if (m.parsed_sections_json && m.parsed_sections_json !== '{}') {
                  parsedAnalysis = JSON.parse(m.parsed_sections_json);
                }
              } catch {
                // ignore
              }
              let followUps: string[] = [];
              try {
                if (m.follow_ups_json) followUps = JSON.parse(m.follow_ups_json);
              } catch {
                // ignore
              }
              return {
                id: m.id,
                role: m.role,
                text: m.content,
                timestamp: m.created_at,
                expertMode: m.expert_mode,
                category: m.category,
                tenPartAnalysis: parsedAnalysis,
                followUps,
                kundliName: m.kundli_name,
              };
            });
            setMessages(formatted);
          }
        }
      } catch (err) {
        console.warn('Could not load chat history from server:', err);
      }
    };
    void fetchHistory();
    return () => {
      isCancelled = true;
    };
  }, [kundli]);

  // Load quota info
  useEffect(() => {
    let isCancelled = false;
    const fetchQuota = async () => {
      try {
        const res = await fetchWithTimeout('/api/ai/usage', { method: 'GET', timeoutMs: 10000 });
        if (res.ok && !isCancelled) {
          const data = await res.json();
          setQuotaInfo(data);
        }
      } catch {
        // ignore
      }
    };
    void fetchQuota();
    return () => {
      isCancelled = true;
    };
  }, []);

  // Preload speech synthesis voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    speechSessionRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
    setCurrentlySpeakingId(null);
  }, []);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    try {
      recognitionRef.current?.abort?.();
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopListening();
    };
  }, [stopSpeaking, stopListening]);

  const togglePauseSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !isSpeaking) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const speakText = useCallback(
    (textToSpeak: string, msgId?: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

      stopSpeaking();
      const chunks = splitIntoSpeechChunks(textToSpeak);
      if (chunks.length === 0) return;

      const thisSession = speechSessionRef.current;
      setIsSpeaking(true);
      setIsPaused(false);
      if (msgId) setCurrentlySpeakingId(msgId);

      const voices =
        voicesRef.current.length > 0 ? voicesRef.current : window.speechSynthesis.getVoices();
      const targetLangPrefix = isEn ? 'en' : 'hi';
      const preferredVoice =
        voices.find(
          (v) =>
            v.lang.toLowerCase().startsWith(targetLangPrefix) &&
            (v.name.toLowerCase().includes('natural') ||
              v.name.toLowerCase().includes('google') ||
              v.name.toLowerCase().includes('india'))
        ) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(targetLangPrefix)) ||
        null;

      let idx = 0;
      const speakNextChunk = () => {
        if (speechSessionRef.current !== thisSession) return;
        if (idx >= chunks.length) {
          setIsSpeaking(false);
          setIsPaused(false);
          setCurrentlySpeakingId(null);
          return;
        }

        const utterance = new SpeechSynthesisUtterance(chunks[idx]);
        utterance.lang = isEn ? 'en-IN' : 'hi-IN';
        utterance.rate = 0.96;
        utterance.pitch = 1.0;
        if (preferredVoice) utterance.voice = preferredVoice;

        utterance.onend = () => {
          if (speechSessionRef.current === thisSession) {
            idx++;
            speakNextChunk();
          }
        };

        utterance.onerror = () => {
          if (speechSessionRef.current === thisSession) {
            setIsSpeaking(false);
            setIsPaused(false);
            setCurrentlySpeakingId(null);
          }
        };

        window.speechSynthesis.speak(utterance);
      };

      speakNextChunk();
    },
    [isEn, stopSpeaking]
  );

  const askGuru = useCallback(
    async (questionText?: string, categoryOverride?: AiQuestionCategory, predictionYears?: 1 | 3 | 5 | 10) => {
      const q = (typeof questionText === 'string' ? questionText : inputText).trim();
      if (!q || isThinking) return;

      stopSpeaking();
      setErrorMsg(null);
      setInterimTranscript('');
      if (!questionText) setInputText('');

      const catToUse: AiQuestionCategory = categoryOverride || activeCategory;
      const userMsg: AstroChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: q,
        timestamp: new Date().toISOString(),
        expertMode: catToUse as AiExpertMode,
        category: catToUse,
        kundliName: kundli?.birthDetails.name,
      };

      let historyForReq: { role: string; text: string }[] = [];
      setMessages((prev) => {
        const next = [...prev, userMsg];
        historyForReq = next.slice(-8).map((m) => ({ role: m.role, text: m.text }));
        return next;
      });

      setIsThinking(true);
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 80);

      try {
        const kundliId = kundli ? `${kundli.birthDetails.name}_${kundli.birthDetails.date}` : '';
        const res = await fetchWithTimeout('/api/astro-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: q,
            language: isEn ? 'en-IN' : 'hi-IN',
            answerStyle,
            expertMode: catToUse,
            category: catToUse,
            predictionYears,
            kundliId,
            personalized: Boolean(kundli),
            birthDetails: kundli ? kundli.birthDetails : undefined,
            history: historyForReq,
          }),
          timeoutMs: 45_000,
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || (isEn ? 'Could not get response from AI Jyotish Guru.' : 'AI ज्योतिष गुरु से उत्तर प्राप्त नहीं हो सका।'));
        }

        const answer = String(data.answer || '');
        const followUps = Array.isArray(data.followUps)
          ? data.followUps.filter((item: unknown): item is string => typeof item === 'string')
          : [];
        const tenPartAnalysis: Ai10PartAnalysis | undefined = data.tenPartAnalysis;

        const aiMsg: AstroChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: answer,
          timestamp: new Date().toISOString(),
          expertMode: catToUse as AiExpertMode,
          category: catToUse,
          tenPartAnalysis,
          followUps,
          kundliName: kundli?.birthDetails.name,
        };

        setMessages((prev) => [...prev, aiMsg]);

        // Auto-expand 10-part analysis if present
        if (tenPartAnalysis) {
          setExpandedAnalysisId(aiMsg.id);
        }

        if (data.usage) {
          setQuotaInfo(data.usage);
        }

        if (speakerEnabled) {
          speakText(answer, aiMsg.id);
        }
      } catch (err) {
        setErrorMsg(
          formatApiErrorMessage(
            err,
            isEn,
            isEn ? 'Failed to communicate with AI Jyotish Guru.' : 'AI ज्योतिष गुरु सेवा से संपर्क करने में समस्या आई।'
          )
        );
      } finally {
        setIsThinking(false);
      }
    },
    [activeCategory, answerStyle, inputText, isEn, isThinking, kundli, speakText, speakerEnabled, stopSpeaking]
  );

  // Initial question trigger (e.g. from Kundli dashboard deep-link)
  useEffect(() => {
    if (initialQuestion && initialQuestion !== lastInitialQRef.current && !isThinking) {
      lastInitialQRef.current = initialQuestion;
      void askGuru(initialQuestion);
      onClearInitialQuestion?.();
    }
  }, [askGuru, initialQuestion, isThinking, onClearInitialQuestion]);

  const startVoiceInput = useCallback(async () => {
    if (typeof window === 'undefined') return;
    stopSpeaking();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort?.();
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMsg(
        isEn
          ? 'Voice recognition is not supported in this browser. Please type your question.'
          : 'इस ब्राउज़र में वॉइस पहचान उपलब्ध नहीं है। कृपया नीचे लिखकर पूछें।'
      );
      return;
    }

    const permState = await ensureMicPermission();
    if (permState === 'denied') {
      setErrorMsg(
        isEn
          ? 'Microphone permission was blocked. Please allow mic in browser settings.'
          : 'माइक की अनुमति ब्लॉक है। कृपया ब्राउज़र सेटिंग में माइक्रोफोन Allow करें।'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = isEn ? 'en-IN' : 'hi-IN';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;
      latestInterimRef.current = '';
      submittedOnResultRef.current = false;
      manualStopRef.current = false;
      setErrorMsg(null);
      setInterimTranscript('');
      setIsListening(true);

      rec.onresult = (event) => {
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res?.[0]?.transcript || '';
          combined += text;
          if (res?.isFinal) hasFinal = true;
        }
        const cleaned = combined.trim();
        latestInterimRef.current = cleaned;
        setInterimTranscript(cleaned);

        if (hasFinal && cleaned) {
          submittedOnResultRef.current = true;
          setIsListening(false);
          setInterimTranscript('');
          setInputText(cleaned);
          try {
            rec.stop();
          } catch {
            // ignore
          }
          void askGuru(cleaned);
        }
      };

      rec.onerror = (event) => {
        const code = event?.error || '';
        setIsListening(false);
        setInterimTranscript('');
        if (code === 'aborted' && manualStopRef.current) return;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setErrorMsg(
            isEn
              ? 'Microphone permission denied. Please allow microphone access in site settings.'
              : 'माइक की अनुमति अस्वीकृत। कृपया साइट सेटिंग में माइक्रोफोन चालू करें।'
          );
          return;
        }
        if (code === 'no-speech') {
          setErrorMsg(isEn ? 'No speech heard. Tap the mic and try again.' : 'आवाज़ सुनाई नहीं दी। सुनहरा माइक दबाकर पुनः बोलें।');
          return;
        }
        setErrorMsg(isEn ? 'Voice input paused. Try again or type below.' : 'वॉइस इनपुट रुक गया। पुनः बोलें या नीचे लिखें।');
      };

      rec.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        const leftover = latestInterimRef.current.trim();
        if (!submittedOnResultRef.current && !manualStopRef.current && leftover) {
          submittedOnResultRef.current = true;
          setInterimTranscript('');
          setInputText(leftover);
          void askGuru(leftover);
        }
      };

      rec.start();
    } catch {
      setIsListening(false);
      setErrorMsg(isEn ? 'Could not start microphone.' : 'माइक शुरू नहीं हो सका।');
    }
  }, [askGuru, isEn, stopSpeaking]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleSaveAnswer = async (msg: AstroChatMessage) => {
    try {
      const q = messages.find((m) => m.role === 'user' && m.id < msg.id)?.text || msg.category || 'Vedic Astrology Query';
      const kundliId = kundli ? `${kundli.birthDetails.name}_${kundli.birthDetails.date}` : '';
      const res = await fetchWithTimeout('/api/ai/save-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: `save-${msg.id}`,
          question: q,
          answer: msg.text,
          category: msg.category || 'general',
          kundli_id: kundliId,
          kundli_name: kundli?.birthDetails.name || '',
        }),
        timeoutMs: 10000,
      });
      if (res.ok) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, isSaved: true } : m))
        );
        fetchSavedAnswers();
      }
    } catch (err) {
      console.warn('Could not save answer:', err);
    }
  };

  const fetchSavedAnswers = async () => {
    setSavedLoading(true);
    try {
      const res = await fetchWithTimeout('/api/ai/saved-answers', { method: 'GET', timeoutMs: 10000 });
      if (res.ok) {
        const data = await res.json();
        setSavedAnswers(data.savedAnswers || []);
      }
    } catch {
      // ignore
    } finally {
      setSavedLoading(false);
    }
  };

  const handleDeleteSaved = async (saveId: string) => {
    try {
      const res = await fetchWithTimeout(`/api/ai/saved-answers/${encodeURIComponent(saveId)}`, {
        method: 'DELETE',
        timeoutMs: 10000,
      });
      if (res.ok) {
        setSavedAnswers((prev) => prev.filter((s) => s.id !== saveId));
      }
    } catch {
      // ignore
    }
  };

  const handleClearHistory = async () => {
    const confirmText = isEn
      ? 'Are you sure you want to clear your AI Jyotish Guru chat history?'
      : 'क्या आप सचमुच अपनी AI ज्योतिष गुरु चैट हिस्ट्री मिटाना चाहते हैं?';
    if (!window.confirm(confirmText)) return;

    try {
      const kundliId = kundli ? `${kundli.birthDetails.name}_${kundli.birthDetails.date}` : '';
      await fetchWithTimeout('/api/ai/clear-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kundliId }),
        timeoutMs: 10000,
      });
      setMessages([]);
      stopSpeaking();
    } catch {
      // ignore
    }
  };

  const handleShareAnswer = async (msg: AstroChatMessage) => {
    const shareText = `🔱 Apni Kundli · AI Jyotish Guru\n\n${msg.text}\n\nसटीक वैदिक कुंडली व ज्योतिष विश्लेषण के लिए देखें: Apni Kundli`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Apni Kundli · AI Jyotish Guru Analysis',
          text: shareText,
        });
        return;
      } catch {
        // fallback
      }
    }
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  const handleExportPdf = async () => {
    if (!printPdfRef.current) return;
    setIsExportingPdf(true);
    try {
      await exportKundliToPdf(
        [printPdfRef.current],
        kundli?.birthDetails.name ? `${kundli.birthDetails.name}_AI_Jyotish_Consultation` : 'AI_Jyotish_Guru_Report'
      );
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const currentCategoryDef = useMemo(() => {
    return SHASTRA_CATEGORIES.find((c) => c.category === activeCategory) || SHASTRA_CATEGORIES[0];
  }, [activeCategory]);

  const filteredMessages = useMemo(() => {
    if (!searchFilter.trim()) return messages;
    const q = searchFilter.toLowerCase();
    return messages.filter(
      (m) =>
        m.text.toLowerCase().includes(q) ||
        (m.followUps && m.followUps.some((f) => f.toLowerCase().includes(q)))
    );
  }, [messages, searchFilter]);

  return (
    <section className="space-y-5 pb-16 max-w-5xl mx-auto px-3 sm:px-6">
      {/* Top Header Card — Deep Purple, Rich Cream & Imperial Gold */}
      <div
        className="relative overflow-hidden rounded-3xl p-5 sm:p-7 border border-[#D4AF37]/50 shadow-[0_14px_38px_rgba(36,14,66,0.28)]"
        style={{
          background: 'linear-gradient(135deg, #240E42 0%, #391763 55%, #271045 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="absolute -right-16 -top-16 w-56 h-56 rounded-full pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(212,175,55,0.22) 0%, transparent 70%)',
          }}
        />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F5EBDC] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-[#E8D19A]" />
              <span>
                {isEn ? 'Swiss Ephemeris Engine · 16 Varga Charts · BPHS Classical Shastra' : 'स्विस एफिमरिस गणना · 16 षोडशवर्ग चार्ट · बृहत्पाराशर होरा शास्त्र'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F7E3B5] tracking-tight">
              🔱 AI Jyotish Guru · ज्योतिष गुरु AI
            </h1>
            <p className="text-xs sm:text-sm text-[#F5EBDC]/85 max-w-2xl leading-relaxed">
              {isEn
                ? 'Your personal chart-aware Vedic astrology guru. Ask deep questions across career, marriage, wealth, dasha timing, and multi-year futures.'
                : 'आपकी जन्म कुंडली का संपूर्ण विश्लेषण करने वाले ज्ञानी वैदिक AI ज्योतिष गुरु। 16 वर्ग चार्ट, विम्शोत्तरी दशा व गोचर से सिद्ध सटीक मार्गदर्शन।'}
            </p>
          </div>

          {/* Quick Action Badges */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Language Toggle */}
            <button
              type="button"
              onClick={() => setLanguage(isEn ? 'hi' : 'en')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FAF3E3] text-[#240E42] border border-[#D4AF37] text-xs font-bold shadow-sm hover:bg-white transition cursor-pointer flex items-center gap-1.5"
            >
              <span>🌐</span>
              <span>{isEn ? 'हिन्दी (Hindi)' : 'English'}</span>
            </button>

            {/* Answer Style Toggle */}
            <button
              type="button"
              onClick={() => setAnswerStyle((prev) => (prev === 'detailed' ? 'short' : 'detailed'))}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#2D1252] text-[#F5EBDC] border border-[#D4AF37]/60 text-xs font-semibold hover:border-[#D4AF37] transition cursor-pointer flex items-center gap-1.5"
              title={isEn ? 'Switch between 10-part shastra breakdown and voice-friendly short answer' : '10-अंगीय शास्त्रीय विश्लेषण एवं संक्षिप्त उत्तर के बीच बदलें'}
            >
              <span>{answerStyle === 'detailed' ? '📜' : '🎙️'}</span>
              <span>
                {answerStyle === 'detailed'
                  ? isEn
                    ? '10-Part Shastra Mode'
                    : '10-अंगीय शास्त्रीय रूप'
                  : isEn
                    ? 'Short Voice Mode'
                    : 'संक्षिप्त वाणी रूप'}
              </span>
            </button>

            {/* Saved Insights Button */}
            <button
              type="button"
              onClick={() => {
                setSavedDrawerOpen(true);
                void fetchSavedAnswers();
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#D4AF37]/20 text-[#F7E3B5] border border-[#D4AF37]/50 text-xs font-semibold hover:bg-[#D4AF37]/30 transition cursor-pointer flex items-center gap-1.5"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#E8D19A]" />
              <span>{isEn ? 'Saved Insights' : 'सहेजे गए उत्तर'}</span>
            </button>
          </div>
        </div>

        {/* Active Kundli Bar & Daily Quota */}
        <div className="relative z-10 mt-4 pt-3.5 border-t border-[#D4AF37]/25 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {kundli ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FAF3E3] text-[#240E42] border border-[#D4AF37] font-bold shadow-sm">
                <span>🔮</span>
                <span>
                  {kundli.birthDetails.name} ({kundli.ascendant.rashiNameHi} लग्न · {kundli.moonSignInfo.rashiNameHi} राशि)
                </span>
                {savedProfiles.length > 1 && onSelectProfile && (
                  <select
                    aria-label="Switch Kundli Profile"
                    value=""
                    onChange={(e) => {
                      const found = savedProfiles.find((p) => p.id === e.target.value);
                      if (found) onSelectProfile(found);
                    }}
                    className="ml-1 bg-transparent text-[#240E42] font-semibold text-xs border-l border-[#D4AF37]/50 pl-1 cursor-pointer outline-none"
                  >
                    <option value="" disabled>
                      {isEn ? 'Switch Kundli...' : 'कुंडली बदलें...'}
                    </option>
                    {savedProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.birthDetails.name} ({p.birthDetails.date})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[#F5EBDC]/80">
                  {isEn ? 'No Kundli loaded.' : 'कुंडली चयनित नहीं है।'}
                </span>
                {savedProfiles.length > 0 && onSelectProfile ? (
                  <div className="flex flex-wrap gap-1.5">
                    {savedProfiles.slice(0, 3).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectProfile(p)}
                        className="px-2.5 py-1 rounded-lg bg-[#FAF3E3] text-[#240E42] text-[11px] font-bold border border-[#D4AF37] hover:bg-white cursor-pointer"
                      >
                        🔮 {p.birthDetails.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onCreateKundli}
                    className="px-3 py-1 rounded-lg bg-[#E8D19A] text-[#240E42] text-[11px] font-bold hover:brightness-105 cursor-pointer"
                  >
                    + {isEn ? 'Create Kundli' : 'नई कुंडली बनाएँ'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Daily Quota Indicator */}
          {quotaInfo && (
            <div className="flex items-center gap-2 text-[#F5EBDC]/85">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>
                {isEn ? 'Daily AI Queries:' : 'दैनिक AI प्रश्न:'}{' '}
                <strong className="text-[#F7E3B5]">{quotaInfo.count}</strong> / {quotaInfo.maxDaily} (
                <span className="text-emerald-300 font-semibold">{quotaInfo.remaining} {isEn ? 'left' : 'शेष'}</span>)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 12 Shastra Question Category Tabs */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-[#4A235A]">
          <span className="flex items-center gap-1.5">
            <span>✨</span>
            <span>{isEn ? 'Select Analysis Subject (Shastra Categories)' : 'विश्लेषण विषय चुनें (12 शास्त्रीय वर्ग)'}</span>
          </span>
          <span className="text-[11px] font-semibold text-[#8B6508]">
            {isEn ? `Active Charts: ${currentCategoryDef.charts}` : `संबंधित वर्ग: ${currentCategoryDef.charts}`}
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {SHASTRA_CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.category;
            return (
              <button
                key={cat.category}
                type="button"
                onClick={() => setActiveCategory(cat.category)}
                className={`min-h-[46px] px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-2 shrink-0 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-r from-[#240E42] to-[#3B1766] text-[#F7E3B5] border border-[#D4AF37] shadow-[0_4px_16px_rgba(212,175,55,0.35)] scale-[1.02]'
                    : 'bg-white/80 text-[#33184A] border border-[#E0D0B0] hover:border-[#D4AF37] hover:bg-white'
                }`}
              >
                <span className="text-base">{cat.emoji}</span>
                <span className="whitespace-nowrap font-display">{isEn ? cat.nameEn : cat.nameHi}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Future Prediction Timeline Buttons (Highlighted if category is future or always accessible) */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#FAF3E3] to-[#F4E8CF] border border-[#D4AF37]/50 shadow-sm space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#240E42]">
            <span>🔮</span>
            <span>{isEn ? 'Predictive Future Timelines Engine (Dasha + Shani/Guru Gochar)' : 'भविष्य कालखंड विश्लेषण इंजन (दशा + शनि-गुरु गोचर)'}</span>
          </div>
          <span className="text-[11px] text-[#6A4B10] font-medium">
            {isEn ? 'Instant Year-by-Year Forecast' : 'वर्षवार समयरेखा पूर्वानुमान'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {FUTURE_TIMELINES.map((t) => (
            <button
              key={t.years}
              type="button"
              disabled={isThinking}
              onClick={() => {
                setActiveCategory('future');
                const prompt = isEn
                  ? `Please provide a deep year-wise predictive analysis for the Next ${t.years} Year(s) based on my Kundli Dasha and planetary transits.`
                  : `कृपया मेरी कुंडली की विम्शोत्तरी दशा और ग्रह-गोचर के आधार पर आगामी ${t.years === 1 ? '12 माह (1 वर्ष)' : `${t.years} वर्ष`} का विस्तृत भविष्य विश्लेषण प्रदान करें।`;
                void askGuru(prompt, 'future', t.years as 1 | 3 | 5 | 10);
              }}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#D4AF37]/60 hover:bg-[#FFFDF7] hover:border-[#D4AF37] text-xs font-bold text-[#240E42] shadow-xs hover:shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <span>{t.emoji}</span>
              <span>{isEn ? t.labelEn : t.labelHi}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Suggested Quick Questions for Selected Category */}
      <div className="space-y-1.5">
        <div className="text-xs font-bold text-[#4A235A] flex items-center gap-1.5">
          <span>💡</span>
          <span>{isEn ? `Recommended Questions for ${currentCategoryDef.nameEn}:` : `${currentCategoryDef.nameHi} हेतु अनुशंसित शास्त्रीय प्रश्न:`}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(isEn ? currentCategoryDef.quickQuestionsEn : currentCategoryDef.quickQuestionsHi).map((q, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isThinking}
              onClick={() => void askGuru(q, activeCategory)}
              className="text-left px-3.5 py-2.5 rounded-xl bg-white/90 border border-[#E0D0B0] hover:border-[#D4AF37] hover:bg-white text-xs text-[#2A114B] font-medium transition cursor-pointer shadow-2xs leading-relaxed disabled:opacity-50"
            >
              <span className="text-[#C6A15B] mr-1 font-bold">✦</span>
              <span>{q}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Search & Thread Tools Bar */}
      {messages.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-3.5 h-3.5 text-[#8B6508] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder={isEn ? 'Search past answers & questions...' : 'वार्तालाप में खोजें...'}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white border border-[#D4AF37]/40 text-xs text-[#240E42] placeholder:text-gray-400 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Speaker auto-read toggle */}
            <button
              type="button"
              onClick={() => {
                const nextVal = !speakerEnabled;
                setSpeakerEnabled(nextVal);
                if (!nextVal) stopSpeaking();
              }}
              className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                speakerEnabled
                  ? 'bg-[#FAF3E3] text-[#240E42] border-[#D4AF37]'
                  : 'bg-white text-gray-500 border-gray-300'
              }`}
              title={isEn ? 'Toggle Auto-Speech Readout' : 'उत्तर को बोलकर सुनाने की सुविधा'}
            >
              {speakerEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#8B6508]" /> : <VolumeX className="w-3.5 h-3.5 text-gray-400" />}
              <span>{isEn ? (speakerEnabled ? 'Voice ON' : 'Voice OFF') : speakerEnabled ? 'ध्वनि चालू' : 'ध्वनि बंद'}</span>
            </button>

            {/* Export Consultation PDF */}
            <button
              type="button"
              disabled={isExportingPdf || messages.length === 0}
              onClick={() => void handleExportPdf()}
              className="min-h-[34px] px-3 py-1 rounded-xl bg-white border border-[#D4AF37]/50 text-xs font-semibold text-[#240E42] hover:bg-[#FAF3E3] transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-3.5 h-3.5 text-[#8B6508]" />
              <span>{isExportingPdf ? (isEn ? 'Exporting...' : 'निर्यात...') : isEn ? 'PDF Export' : 'PDF रिपोर्ट'}</span>
            </button>

            {/* Clear History */}
            <button
              type="button"
              onClick={() => void handleClearHistory()}
              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 transition flex items-center gap-1 cursor-pointer"
              title={isEn ? 'Clear Conversation History' : 'चैट हिस्ट्री मिटाएँ'}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isEn ? 'Clear' : 'मिटाएँ'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div role="alert" className="rounded-2xl p-4 bg-red-50 border border-red-200 text-sm text-red-800 flex items-start justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="text-red-600 text-lg">⚠️</span>
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Conversation Stream */}
      <div className="space-y-4">
        {filteredMessages.map((msg) => {
          const isUser = msg.role === 'user';
          if (isUser) {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[90%] sm:max-w-[78%] rounded-2xl rounded-tr-xs px-4 py-3 bg-gradient-to-r from-[#240E42] to-[#381661] text-[#F7E3B5] shadow-sm border border-[#D4AF37]/40 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#E8D19A] font-semibold">
                    <span>{isEn ? 'You (जातक)' : 'आप (जातक)'}</span>
                    <span className="text-[10px] text-[#F5EBDC]/60">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-sm font-medium leading-relaxed whitespace-pre-line text-[#FAF3E3]">
                    {msg.text}
                  </p>
                </div>
              </div>
            );
          }

          // AI Response Card with 10-Part Shastra Breakdown
          const has10Parts = Boolean(msg.tenPartAnalysis);
          const isExpanded = expandedAnalysisId === msg.id;
          const isThisSpeaking = isSpeaking && currentlySpeakingId === msg.id;

          return (
            <div key={msg.id} className="flex justify-start">
              <div className="w-full max-w-[96%] sm:max-w-[92%] rounded-3xl rounded-tl-xs p-4 sm:p-6 bg-white border border-[#D4AF37]/50 shadow-[0_6px_24px_rgba(36,14,66,0.08)] space-y-4">
                {/* AI Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#F0E6D2]">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#240E42] to-[#391763] text-[#F7E3B5] flex items-center justify-center font-bold text-xs shadow-xs">
                      🔱
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-display font-bold text-[#240E42]">
                        AI Jyotish Guru · ज्योतिष गुरु AI
                      </h4>
                      <p className="text-[10px] text-[#8B6508] font-semibold">
                        {isEn ? 'Vedic Astrology Shastra Synthesis' : 'प्रामाणिक वैदिक ज्योतिष निर्णय'}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] text-gray-400 font-medium">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {/* Direct Executive Answer Box */}
                <div className="rounded-2xl p-4 bg-gradient-to-br from-[#FAF3E3] to-[#F5E8CF] border border-[#D4AF37]/45 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#8B6508]">
                    <span>🎯</span>
                    <span>{isEn ? 'Direct Shastra Verdict (सीधा समाधान):' : 'शास्त्रीय निर्णय व समाधान:'}</span>
                  </div>
                  <p className="text-sm sm:text-[15px] text-[#240E42] leading-relaxed font-medium whitespace-pre-line">
                    {msg.tenPartAnalysis?.directAnswer || msg.text}
                  </p>
                </div>

                {/* 10-Part Shastra Accordion Toggle */}
                {has10Parts && msg.tenPartAnalysis && (
                  <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF9] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpandedAnalysisId(isExpanded ? null : msg.id)}
                      className="w-full px-4 py-3 bg-gradient-to-r from-[#FAF3E3] to-[#F4E8CF] flex items-center justify-between text-xs sm:text-sm font-bold text-[#240E42] hover:brightness-98 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span>📜</span>
                        <span>
                          {isEn
                            ? 'Complete 10-Part Shastra Evidence & Calculations'
                            : 'सम्पूर्ण 10-अंगीय शास्त्रीय प्रमाण, गणना व उपाय'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#8B6508]">
                        <span>{isExpanded ? (isEn ? 'Hide' : 'छिपाएँ') : isEn ? 'Expand' : 'विस्तार से देखें'}</span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="p-4 sm:p-5 space-y-3.5 divide-y divide-[#F0E6D2]">
                        {TEN_PART_TITLES.map((part) => {
                          const content = msg.tenPartAnalysis?.[part.key];
                          if (!content) return null;
                          return (
                            <div key={part.key} className="pt-3.5 first:pt-0 space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[#240E42] text-[#F7E3B5] text-[10px] font-bold">
                                  {part.num}
                                </span>
                                <span className="text-base">{part.emoji}</span>
                                <h5 className="text-xs font-bold text-[#240E42]">
                                  {isEn ? part.en : part.hi}
                                </h5>
                              </div>
                              <p className="text-xs sm:text-sm text-[#3A1B5E] leading-relaxed pl-7 whitespace-pre-line">
                                {content}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Follow-up question chips */}
                {msg.followUps && msg.followUps.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-bold text-[#8B6508] flex items-center gap-1">
                      <span>↳</span>
                      <span>{isEn ? 'Relevant Follow-Up Inquiries:' : 'संबंधित आगामी प्रश्न:'}</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.followUps.map((fq, idx) => (
                        <button
                          key={idx}
                          type="button"
                          disabled={isThinking}
                          onClick={() => void askGuru(fq, msg.category)}
                          className="text-left text-xs px-3 py-1.5 rounded-xl bg-[#FAF3E3] border border-[#D4AF37]/50 text-[#240E42] font-medium hover:bg-[#FFF8E8] hover:border-[#D4AF37] cursor-pointer transition disabled:opacity-50"
                        >
                          ✦ {fq}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Bar (Audio, Copy, Bookmark, PDF, Share) */}
                <div className="pt-2 border-t border-[#F0E6D2] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3">
                    {/* TTS Read Aloud */}
                    <button
                      type="button"
                      onClick={() => {
                        if (isThisSpeaking) {
                          togglePauseSpeech();
                        } else {
                          speakText(msg.tenPartAnalysis?.directAnswer || msg.text, msg.id);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#FAF3E3] text-[#240E42] hover:bg-[#FFF8E8] font-semibold flex items-center gap-1.5 cursor-pointer border border-[#D4AF37]/40"
                    >
                      {isThisSpeaking ? (
                        <>
                          {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-600" /> : <Pause className="w-3.5 h-3.5 text-amber-600" />}
                          <span>{isPaused ? (isEn ? 'Resume' : 'पुनः सुनें') : isEn ? 'Pause' : 'रोकें'}</span>
                          <span className="flex gap-0.5 ml-1">
                            <span className="w-1 h-3 bg-[#8B6508] animate-bounce" />
                            <span className="w-1 h-4 bg-[#8B6508] animate-bounce [animation-delay:0.15s]" />
                            <span className="w-1 h-2 bg-[#8B6508] animate-bounce [animation-delay:0.3s]" />
                          </span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-[#8B6508]" />
                          <span>{isEn ? 'Listen' : 'बोलकर सुनें'}</span>
                        </>
                      )}
                    </button>

                    {isThisSpeaking && (
                      <button
                        type="button"
                        onClick={stopSpeaking}
                        className="px-2 py-1 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 text-xs font-medium cursor-pointer"
                        title={isEn ? 'Stop Speaking' : 'आवाज़ बंद करें'}
                      >
                        <Square className="w-3 h-3" />
                      </button>
                    )}

                    {/* Copy Text */}
                    <button
                      type="button"
                      onClick={() => void handleCopy(msg.id, msg.tenPartAnalysis?.directAnswer || msg.text)}
                      className="px-2.5 py-1 rounded-lg text-gray-600 hover:text-[#240E42] hover:bg-[#FAF3E3] font-medium flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">{isEn ? 'Copied' : 'कॉपी हो गया'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Copy' : 'कॉपी'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Bookmark / Save to SQLite */}
                    <button
                      type="button"
                      onClick={() => void handleSaveAnswer(msg)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition ${
                        msg.isSaved
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                          : 'bg-white text-gray-700 hover:text-[#240E42] hover:bg-[#FAF3E3] border border-gray-200'
                      }`}
                    >
                      {msg.isSaved ? <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Bookmark className="w-3.5 h-3.5" />}
                      <span>{msg.isSaved ? (isEn ? 'Saved' : 'सहेजा गया') : isEn ? 'Save Answer' : 'उत्तर सहेजें'}</span>
                    </button>

                    {/* Share Button */}
                    <button
                      type="button"
                      onClick={() => void handleShareAnswer(msg)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-gray-700 hover:text-[#240E42] hover:bg-[#FAF3E3] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      title={isEn ? 'Share on WhatsApp or other apps' : 'व्हाट्सएप या अन्य ऐप पर साझा करें'}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Share' : 'शेयर'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {isThinking && (
          <div className="flex justify-start">
            <div className="rounded-2xl p-4 bg-white border border-[#D4AF37]/50 shadow-sm flex items-center gap-3">
              <RefreshCw className="w-4 h-4 text-[#8B6508] animate-spin" />
              <div className="space-y-0.5">
                <p className="text-xs sm:text-sm font-bold text-[#240E42]">
                  {isEn
                    ? 'AI Jyotish Guru is calculating 16 divisional charts and transits...'
                    : 'AI ज्योतिष गुरु 16 वर्ग चार्ट, गोचर व दशा का मंथन कर रहे हैं...'}
                </p>
                <p className="text-[11px] text-[#8B6508]">
                  {isEn ? 'Synthesizing shastra rules & personal planetary dignities' : 'पाराशरी सिद्धांत व ग्रह अवस्थाओं का संश्लेषण'}
                </p>
              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Real-time Interim Speech Transcript Floating Bar */}
      {isListening && interimTranscript && (
        <div className="p-3 rounded-2xl bg-[#240E42] text-[#F7E3B5] border border-[#D4AF37] text-xs font-medium flex items-center gap-2 animate-pulse shadow-md">
          <Mic className="w-4 h-4 text-[#E8D19A] animate-ping" />
          <span>{interimTranscript}</span>
        </div>
      )}

      {/* Input Bar — Golden Voice Mic + Text Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void askGuru();
        }}
        className="sticky bottom-3 z-20 rounded-3xl p-2.5 sm:p-3 bg-white/95 backdrop-blur-md border border-[#D4AF37]/70 shadow-[0_8px_30px_rgba(36,14,66,0.18)] flex items-center gap-2"
      >
        {/* Golden Glowing Mic Button */}
        <button
          type="button"
          onClick={() => {
            if (isListening) {
              stopListening();
            } else {
              void startVoiceInput();
            }
          }}
          className={`min-h-[46px] min-w-[46px] rounded-2xl flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-md ${
            isListening
              ? 'bg-red-500 text-white animate-pulse shadow-red-400/50'
              : 'bg-gradient-to-r from-[#D4AF37] to-[#B8860B] text-[#240E42] hover:brightness-110 shadow-[0_4px_16px_rgba(212,175,55,0.4)]'
          }`}
          title={isEn ? (isListening ? 'Stop Listening' : 'Tap to Speak (Voice Input)') : isListening ? 'बोलना रोकें' : 'बोलकर पूछें (वॉइस इनपुट)'}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 font-bold" />}
        </button>

        <input
          ref={textInputRef}
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          maxLength={800}
          placeholder={
            isEn
              ? 'Ask AI Jyotish Guru in natural English or Hindi...'
              : 'AI ज्योतिष गुरु से प्राकृतिक हिंदी, हिंग्लिश या अंग्रेज़ी में पूछें...'
          }
          className="flex-1 min-h-[46px] px-3.5 py-2 rounded-2xl bg-[#FAF3E3] border border-[#D4AF37]/50 text-sm font-medium text-[#240E42] placeholder:text-gray-400 focus:outline-none focus:border-[#D4AF37] focus:bg-white"
        />

        <button
          type="submit"
          disabled={isThinking || !inputText.trim()}
          className="min-h-[46px] px-4 sm:px-6 py-2 rounded-2xl bg-gradient-to-r from-[#240E42] to-[#391763] text-[#F7E3B5] font-display font-bold text-xs sm:text-sm hover:brightness-110 disabled:opacity-40 transition flex items-center gap-2 cursor-pointer shrink-0 shadow-md"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{isEn ? 'Ask Guru' : 'पूछें'}</span>
        </button>
      </form>

      {/* Saved Answers Slide-over Drawer / Modal */}
      {savedDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-[#D4AF37] shadow-2xl p-5 sm:p-6 max-h-[85vh] flex flex-col space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0E6D2]">
              <div className="flex items-center gap-2">
                <BookmarkCheck className="w-5 h-5 text-[#8B6508]" />
                <h3 className="text-base sm:text-lg font-display font-bold text-[#240E42]">
                  {isEn ? 'Saved Astrological Insights' : 'सहेजे गए ज्योतिषीय समाधान'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSavedDrawerOpen(false)}
                className="p-1 rounded-xl text-gray-500 hover:text-gray-800 hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {savedLoading ? (
                <div className="py-8 text-center text-xs text-[#8B6508]">
                  <RefreshCw className="w-5 h-5 mx-auto animate-spin mb-2" />
                  <span>{isEn ? 'Loading saved insights...' : 'सहेजे गए उत्तर लोड हो रहे हैं...'}</span>
                </div>
              ) : savedAnswers.length === 0 ? (
                <div className="py-10 text-center text-sm text-gray-500 space-y-1">
                  <p>🔖 {isEn ? 'No saved answers yet.' : 'अभी कोई उत्तर सहेजा नहीं गया है।'}</p>
                  <p className="text-xs text-gray-400">
                    {isEn
                      ? 'Click the "Save Answer" button on any AI Guru response to bookmark it here.'
                      : 'किसी भी उत्तर के नीचे "उत्तर सहेजें" बटन दबाकर उसे यहाँ सुरक्षित रखें।'}
                  </p>
                </div>
              ) : (
                savedAnswers.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[#FAF3E3] border border-[#D4AF37]/50 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[#240E42] text-[#F7E3B5] text-[10px] font-bold">
                          {item.category?.toUpperCase() || 'GENERAL'}
                        </span>
                        {item.kundli_name && (
                          <span className="ml-2 text-[11px] text-[#8B6508] font-bold">
                            🔮 {item.kundli_name}
                          </span>
                        )}
                        <h4 className="font-bold text-[#240E42] text-sm pt-1">
                          {item.question}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSaved(item.id)}
                        className="text-red-500 hover:text-red-700 p-1 cursor-pointer shrink-0"
                        title={isEn ? 'Delete this saved answer' : 'हटाएँ'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-gray-800 leading-relaxed whitespace-pre-line text-xs sm:text-sm">
                      {item.answer}
                    </p>

                    <div className="pt-2 flex items-center justify-between text-[11px] text-gray-500 border-t border-[#E8DCB8]">
                      <span>{new Date(item.created_at).toLocaleDateString()}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(item.id, item.answer)}
                        className="text-[#240E42] font-semibold flex items-center gap-1 cursor-pointer hover:underline"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedId === item.id ? (isEn ? 'Copied' : 'कॉपी') : isEn ? 'Copy' : 'कॉपी करें'}</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Offscreen Print Container for Clean A4 PDF Export */}
      <div
        aria-hidden="true"
        className="fixed -left-[9999px] top-0 w-[794px] bg-white text-[#1A1610] p-10 space-y-5"
        ref={printPdfRef}
      >
        <div className="border-b-2 border-[#D4AF37] pb-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#240E42]">🔱 APNI KUNDLI · AI JYOTISH GURU</h2>
            <p className="text-xs text-gray-600 mt-1">
              {kundli
                ? `जातक: ${kundli.birthDetails.name} (${kundli.birthDetails.date} · ${kundli.birthDetails.time} · ${kundli.birthDetails.city.nameHi}) | लग्न: ${kundli.ascendant.rashiNameHi}`
                : 'Personalized Vedic Astrology Shastra Consultation'}
            </p>
          </div>
          <span className="text-xs text-gray-500">{new Date().toLocaleDateString('hi-IN')}</span>
        </div>
        <div className="space-y-4">
          {messages.slice(-12).map((m) => (
            <div
              key={`pdf-${m.id}`}
              className={`p-4 rounded-xl border ${
                m.role === 'user' ? 'bg-[#FAF3E3] border-[#D4AF37]/50' : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div className="text-[11px] font-bold text-[#8B6508] mb-1">
                {m.role === 'user' ? 'जातक का प्रश्न (Question)' : `AI Jyotish Guru · ${m.category?.toUpperCase() || 'VEDIC'}`}
              </div>
              <p className="text-xs leading-relaxed whitespace-pre-line text-[#240E42]">
                {m.tenPartAnalysis?.directAnswer || m.text}
              </p>
              {m.tenPartAnalysis && (
                <div className="mt-2 pt-2 border-t border-gray-200 space-y-1 text-[11px]">
                  <div><strong>ग्रह स्थिति:</strong> {m.tenPartAnalysis.planetaryPlacements}</div>
                  <div><strong>दशा व गोचर:</strong> {m.tenPartAnalysis.dashaAndTransits}</div>
                  <div><strong>शास्त्रीय उपाय:</strong> {m.tenPartAnalysis.remediesAndSadhanas}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Astrologer Consultation Branding with Direct WhatsApp Links */}
      <AstrologerConsultStrip
        variant="obsidian"
        language={isEn ? 'en-IN' : 'hi-IN'}
        activeKundli={kundli}
        contextTopic={isEn ? 'Direct Consultation with Senior Astrologers' : 'वरिष्ठ ज्योतिषाचार्यों से सीधा परामर्श'}
      />
    </section>
  );
};

export const AiJyotishGuruSection = AstroVaaniSection;
