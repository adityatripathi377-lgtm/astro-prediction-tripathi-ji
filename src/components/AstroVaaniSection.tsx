import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Mic,
  MicOff,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Settings as SettingsIcon,
  Square,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { loadChatHistory, saveChatHistory, clearChatHistory } from '../lib/settingsStore';
import { fetchWithTimeout, formatApiErrorMessage } from '../lib/httpClient';
import type {
  AppSettings,
  AstroChatMessage,
  KundliResult,
  SavedKundliProfile,
} from '../types/kundli';

interface AstroVaaniSectionProps {
  kundli: KundliResult | null;
  settings: AppSettings;
  savedProfiles?: SavedKundliProfile[];
  onSelectProfile?: (profile: SavedKundliProfile) => void;
  initialQuestion?: string | null;
  onClearInitialQuestion?: () => void;
  onOpenSettings: () => void;
  onCreateKundli: () => void;
}

const QUICK_QUESTIONS_HI = [
  'मेरा करियर व नौकरी कैसी रहेगी?',
  'मेरा विवाह कब और जीवनसाथी कैसा होगा?',
  'वर्तमान महादशा और गोचर कैसा चल रहा है?',
  'मेरी कुंडली में कौन-से प्रमुख राजयोग या दोष हैं?',
  'मेरा आर्थिक व व्यापारिक जीवन कैसा रहेगा?',
  'मेरे लिए सर्वोत्तम वैदिक उपाय क्या हैं?',
];

const QUICK_QUESTIONS_EN = [
  'How is my career & job outlook?',
  'When is marriage indicated in my Kundli?',
  'How is my current Mahadasha & Gochar?',
  'What Rajyogas or Doshas exist in my chart?',
  'How is my wealth & business yoga?',
  'What simple Vedic remedies suit my chart?',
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
  const isEn = settings.language.startsWith('en');
  const [messages, setMessages] = useState<AstroChatMessage[]>(() =>
    settings.saveChatHistory ? loadChatHistory() : []
  );
  const [inputText, setInputText] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speakerEnabled, setSpeakerEnabled] = useState(settings.autoSpeak);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const latestInterimRef = useRef<string>('');
  const submittedOnResultRef = useRef<boolean>(false);
  const manualStopRef = useRef<boolean>(false);
  const speechSessionRef = useRef<number>(0);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const lastInitialQRef = useRef<string | null>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  const speechRecSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    setSpeakerEnabled(settings.autoSpeak);
  }, [settings.autoSpeak]);

  // Preload Web Speech voices cleanly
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

  useEffect(() => {
    if (settings.saveChatHistory) {
      saveChatHistory(messages);
    }
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, settings.saveChatHistory]);

  const stopSpeaking = useCallback(() => {
    speechSessionRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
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

  const pickVoice = useCallback((): SpeechSynthesisVoice | null => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices =
      voicesRef.current.length > 0 ? voicesRef.current : window.speechSynthesis.getVoices();
    const prefix = settings.language.slice(0, 2).toLowerCase();
    const candidates = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
    const fallbackEn =
      candidates.length === 0
        ? voices.filter((v) => v.lang.toLowerCase().includes('in'))
        : candidates;
    const pool = candidates.length > 0 ? candidates : fallbackEn;
    if (pool.length === 0) return null;

    const male = pool.find((v) =>
      /male|prabhat|madhur|rishi|daniel|david|hemant|neeraj/i.test(v.name)
    );
    const female = pool.find((v) =>
      /female|swara|heera|kalpana|lekha|samantha|zira|aditi|raveena/i.test(v.name)
    );
    return (settings.voice === 'male' ? male : female) || pool[0];
  }, [settings.language, settings.voice]);

  const startVoiceInputRef = useRef<() => void>(() => {});

  const speakText = useCallback(
    (text: string, forceSpeak = false) => {
      if (
        (!speakerEnabled && !forceSpeak) ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        return;
      }

      const chunks = splitIntoSpeechChunks(text);
      if (chunks.length === 0) return;

      const sessionId = speechSessionRef.current + 1;
      speechSessionRef.current = sessionId;
      window.speechSynthesis.cancel();
      setIsSpeaking(true);
      setIsPaused(false);

      const voice = pickVoice();

      const speakChunkAt = (index: number) => {
        if (speechSessionRef.current !== sessionId) return;
        if (index >= chunks.length) {
          setIsSpeaking(false);
          setIsPaused(false);
          if (settings.autoListen) {
            startVoiceInputRef.current();
          }
          return;
        }

        try {
          const utterance = new SpeechSynthesisUtterance(chunks[index]);
          utterance.lang = settings.language;
          utterance.rate = settings.speed;
          utterance.volume = settings.volume;
          if (voice) utterance.voice = voice;

          utterance.onend = () => {
            if (speechSessionRef.current === sessionId) {
              speakChunkAt(index + 1);
            }
          };
          utterance.onerror = () => {
            if (speechSessionRef.current === sessionId) {
              setIsSpeaking(false);
              setIsPaused(false);
            }
          };
          window.speechSynthesis.speak(utterance);
        } catch {
          if (speechSessionRef.current === sessionId) {
            setIsSpeaking(false);
            setIsPaused(false);
          }
        }
      };

      speakChunkAt(0);
    },
    [pickVoice, settings.autoListen, settings.language, settings.speed, settings.volume, speakerEnabled]
  );

  const askAstroVaani = useCallback(
    async (questionOverride?: string) => {
      const q = (typeof questionOverride === 'string' ? questionOverride : inputText).trim();
      if (!q || isThinking) return;

      stopSpeaking();
      setErrorMsg(null);
      setInterimTranscript('');
      if (!questionOverride) setInputText('');

      const userMsg: AstroChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: q,
        timestamp: new Date().toISOString(),
      };

      let historyForRequest: { role: string; text: string }[] = [];
      setMessages((prev) => {
        const next = [...prev, userMsg];
        historyForRequest = next.slice(-8).map((m) => ({ role: m.role, text: m.text }));
        return next;
      });

      setIsThinking(true);

      try {
        const res = await fetchWithTimeout('/api/astro-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: q,
            language: settings.language,
            answerStyle: settings.answerStyle,
            personalized: settings.personalized,
            birthDetails: settings.personalized && kundli ? kundli.birthDetails : undefined,
            history: historyForRequest,
          }),
          timeoutMs: 32_000,
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Astro Vaani AI से उत्तर प्राप्त नहीं हो सका।');
        }

        const answer = String(data.answer || '');
        const aiMsg: AstroChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: answer,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, aiMsg]);
        if (speakerEnabled) {
          speakText(answer);
        }
      } catch (err) {
        setErrorMsg(
          formatApiErrorMessage(
            err,
            isEn,
            'Astro Vaani AI से संपर्क करने में समस्या आई।'
          )
        );
      } finally {
        setIsThinking(false);
      }
    },
    [
      inputText,
      isEn,
      isThinking,
      kundli,
      settings.answerStyle,
      settings.language,
      settings.personalized,
      speakText,
      speakerEnabled,
      stopSpeaking,
    ]
  );

  // Trigger initial question if navigated from AI Prediction Studio
  useEffect(() => {
    if (initialQuestion && initialQuestion !== lastInitialQRef.current && !isThinking) {
      lastInitialQRef.current = initialQuestion;
      void askAstroVaani(initialQuestion);
      onClearInitialQuestion?.();
    }
  }, [askAstroVaani, initialQuestion, isThinking, onClearInitialQuestion]);

  const startVoiceInput = useCallback(() => {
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
          ? 'Voice recognition is not supported in this browser (try Chrome/Edge), or type your question below.'
          : 'इस ब्राउज़र में वॉइस पहचान उपलब्ध नहीं है (Chrome/Edge आज़माएँ), या नीचे टाइप करके पूछें।'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = settings.language;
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
          void askAstroVaani(cleaned);
        }
      };

      rec.onerror = (event) => {
        const code = event?.error || '';
        setIsListening(false);
        setInterimTranscript('');
        if (code === 'aborted' && manualStopRef.current) {
          return;
        }
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setErrorMsg(
            isEn
              ? 'Microphone permission was blocked. Allow microphone access in your browser site settings (or open app in a standalone tab) or type below.'
              : 'माइक की अनुमति (Microphone Permission) ब्लॉक है। कृपया ब्राउज़र की साइट सेटिंग में माइक्रोफोन Allow करें या नीचे लिखकर पूछें।'
          );
          return;
        }
        if (code === 'audio-capture') {
          setErrorMsg(
            isEn
              ? 'No microphone device found. Connect a mic or type your question below.'
              : 'कोई माइक्रोफोन डिवाइस नहीं मिला। कृपया माइक जोड़ें या नीचे टाइप करके पूछें।'
          );
          return;
        }
        if (code === 'no-speech') {
          setErrorMsg(
            isEn
              ? 'No speech detected. Please tap the golden mic and speak clearly.'
              : 'आवाज़ सुनाई नहीं दी। कृपया सुनहरा माइक दबाकर स्पष्ट बोलें या नीचे लिखकर पूछें।'
          );
          return;
        }
        if (code === 'network') {
          setErrorMsg(
            isEn
              ? 'Speech service had a network hiccup. Please try again or type your question below.'
              : 'वॉइस सेवा में नेटवर्क त्रुटि आई। कृपया पुनः प्रयास करें या नीचे लिखकर पूछें।'
          );
          return;
        }
        setErrorMsg(
          isEn
            ? 'Voice input paused. Please try again or type your question below.'
            : 'वॉइस इनपुट रुक गया। कृपया पुनः बोलें या नीचे टाइप करके पूछें।'
        );
      };

      rec.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        const leftover = latestInterimRef.current.trim();
        if (!submittedOnResultRef.current && !manualStopRef.current && leftover) {
          submittedOnResultRef.current = true;
          setInterimTranscript('');
          setInputText(leftover);
          void askAstroVaani(leftover);
        }
      };

      rec.start();
    } catch {
      setIsListening(false);
      setErrorMsg(
        isEn
          ? 'Could not start microphone in this context. Please type your question below.'
          : 'इस विंडो में माइक प्रारंभ नहीं हो सका। कृपया नीचे लिखकर प्रश्न पूछें।'
      );
    }
  }, [askAstroVaani, isEn, settings.language, stopSpeaking]);

  useEffect(() => {
    startVoiceInputRef.current = startVoiceInput;
  }, [startVoiceInput]);

  const toggleMic = () => {
    if (isListening) {
      manualStopRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {
        setIsListening(false);
      }
    } else {
      startVoiceInput();
    }
  };

  const handleEndConversation = () => {
    stopListening();
    stopSpeaking();
    setErrorMsg(null);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleNewChat = () => {
    stopListening();
    stopSpeaking();
    setMessages([]);
    clearChatHistory();
    setErrorMsg(null);
  };

  const statusText = isListening
    ? interimTranscript
      ? `"${interimTranscript}"`
      : isEn
        ? 'Listening... Speak now'
        : 'सुन रहा हूँ... कृपया बोलें'
    : isThinking
      ? isEn
        ? 'Consulting Swiss Ephemeris Kundli & Gochar...'
        : 'आपकी कुंडली व ग्रह गोचर देख रहा हूँ...'
      : isSpeaking
        ? isPaused
          ? isEn
            ? 'Voice paused'
            : 'आवाज़ रोकी गई है'
          : isEn
            ? 'Speaking...'
            : 'जवाब दे रहा हूँ...'
        : isEn
          ? 'Tap the golden mic to speak or type below'
          : 'बोलने के लिए सुनहरा माइक दबाएँ या नीचे प्रश्न लिखें';

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12 space-y-6">
      {/* Voice Studio Hero Card */}
      <div className="obsidian-card rounded-3xl p-5 sm:p-8 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 25%, rgba(198,161,91,0.16), transparent 65%)',
          }}
        />

        {/* Top Bar inside Astro Vaani */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--ak-border)]">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="Astro Vaani AI"
              className="w-10 h-10 rounded-full object-cover border border-[#C6A15B]"
            />
            <div>
              <h1 className="text-xl sm:text-2xl font-display font-bold text-[var(--ak-gold-champagne)]">
                Astro Vaani AI
              </h1>
              <div className="text-xs text-[var(--ak-muted)]">
                {kundli
                  ? isEn
                    ? `Active Chart: ${kundli.birthDetails.name} (${kundli.ascendant.rashiNameHi})`
                    : `सक्रिय कुंडली: ${kundli.birthDetails.name} · ${kundli.ascendant.rashiNameHi} लग्न`
                  : isEn
                    ? 'General Jyotish Mode (Load a Kundli for personalized reading)'
                    : 'सामान्य मोड (व्यक्तिगत फल हेतु नीचे अपनी कुंडली चुनें)'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (speakerEnabled) stopSpeaking();
                setSpeakerEnabled((s) => !s);
              }}
              aria-label={speakerEnabled ? 'Mute Speaker' : 'Enable Speaker'}
              className="min-h-[38px] px-3 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {speakerEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-[var(--ak-gold)]" />
                  <span className="hidden sm:inline">{isEn ? 'Speaker On' : 'आवाज़ चालू'}</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-[var(--ak-muted)]" />
                  <span className="hidden sm:inline">{isEn ? 'Muted' : 'म्यूट'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleNewChat}
              className="min-h-[38px] px-3 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isEn ? 'New Chat' : 'नई चैट'}</span>
            </button>

            {(isListening || isSpeaking) && (
              <button
                type="button"
                onClick={handleEndConversation}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>{isEn ? 'End Voice' : 'रोकें'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Voice Settings"
              className="min-h-[38px] min-w-[38px] p-2 rounded-xl obsidian-btn-outline flex items-center justify-center cursor-pointer"
            >
              <SettingsIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Central Golden Voice Orb */}
        <div className="relative z-10 py-6 sm:py-8 flex flex-col items-center text-center">
          <div className="relative flex items-center justify-center">
            <div
              aria-hidden="true"
              className={`absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full border border-[#C6A15B]/35 transition-transform duration-500 ${
                isListening || isSpeaking ? 'scale-110' : 'scale-100'
              }`}
            />
            <button
              type="button"
              onClick={toggleMic}
              aria-label={isListening ? 'Stop Listening' : 'Start Voice Question'}
              className={`relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-full flex flex-col items-center justify-center transition-all cursor-pointer border-2 ${
                isListening
                  ? 'bg-red-600/90 border-red-300 text-white shadow-[0_0_32px_rgba(220,38,38,0.45)]'
                  : 'obsidian-btn-gold border-[#E8D19A] shadow-[0_0_32px_rgba(198,161,91,0.35)]'
              }`}
            >
              {isListening ? (
                <MicOff className="w-8 h-8 sm:w-9 sm:h-9" />
              ) : (
                <Mic className="w-8 h-8 sm:w-9 sm:h-9" />
              )}
              <span className="text-[11px] font-bold mt-1">
                {isListening ? (isEn ? 'Stop' : 'रुकें') : isEn ? 'Speak' : 'बोलें'}
              </span>
            </button>
          </div>

          {/* Sound Wave Animation while Speaking or Listening */}
          {(isSpeaking || isListening) && (
            <div className="mt-4 flex items-end justify-center gap-1.5 h-6" aria-hidden="true">
              {[0, 120, 240, 80, 180, 300, 140].map((delay, i) => (
                <span
                  key={i}
                  className="w-1 bg-[#E8D19A] rounded-full animate-sound-bar"
                  style={{ height: `${14 + (i % 3) * 5}px`, animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
          )}

          {/* Voice Playback Controls while speaking */}
          {isSpeaking && (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={togglePauseSpeech}
                className="min-h-[36px] px-3 py-1 rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{isPaused ? (isEn ? 'Resume' : 'जारी रखें') : isEn ? 'Pause' : 'विराम'}</span>
              </button>
              <button
                type="button"
                onClick={stopSpeaking}
                className="min-h-[36px] px-3 py-1 rounded-xl obsidian-btn-outline text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 text-red-400" />
                <span>{isEn ? 'Stop Audio' : 'आवाज़ रोकें'}</span>
              </button>
            </div>
          )}

          <p className="mt-4 text-base sm:text-lg font-display font-bold text-[var(--ak-text)]">
            {isEn
              ? 'Namaste! What would you like to ask about your Kundli today?'
              : 'नमस्ते! आज आप अपनी कुंडली के बारे में क्या जानना चाहेंगे?'}
          </p>
          <p className="mt-1 text-xs sm:text-sm font-medium text-[var(--ak-gold)] max-w-xl">
            {statusText}
          </p>

          {(!speechRecSupported || !ttsSupported) && (
            <div className="mt-2.5 max-w-lg rounded-xl obsidian-surface-sub px-3.5 py-2 text-xs text-[var(--ak-muted)]">
              {!speechRecSupported
                ? isEn
                  ? 'Microphone voice input is unavailable in this browser — full AI text chat & quick questions below work smoothly.'
                  : 'इस ब्राउज़र में माइक्रोफोन वॉइस पहचान समर्थित नहीं है — नीचे टेक्स्ट चैट और त्वरित प्रश्न पूरी तरह काम करते हैं।'
                : isEn
                  ? 'Voice playback is unavailable in this browser — written AI guidance works normally.'
                  : 'इस ब्राउज़र में वॉइस प्लेबैक उपलब्ध नहीं है — लिखित AI उत्तर सामान्य रूप से उपलब्ध हैं।'}
              {!speechRecSupported && (
                <button
                  type="button"
                  onClick={() => textInputRef.current?.focus()}
                  className="ml-2 underline text-[var(--ak-gold-champagne)] font-semibold cursor-pointer"
                >
                  {isEn ? 'Type Question →' : 'प्रश्न लिखें →'}
                </button>
              )}
            </div>
          )}

          {/* Load / Switch Saved Kundli directly inside Astro Vaani */}
          {!kundli && (
            <div className="mt-4 flex flex-col items-center gap-2.5">
              {savedProfiles.length > 0 && onSelectProfile && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {savedProfiles.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectProfile(p)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl obsidian-surface-sub hover:border-[var(--ak-gold)] text-xs font-semibold text-[var(--ak-gold-champagne)] flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-[var(--ak-gold)]" />
                      <span>
                        {p.birthDetails.name} ({p.birthDetails.date})
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={onCreateKundli}
                className="min-h-[38px] px-4 py-1.5 rounded-xl obsidian-btn-outline text-xs font-semibold text-[var(--ak-gold-champagne)] cursor-pointer"
              >
                {isEn
                  ? '+ Generate New Kundli for Personalized Answers'
                  : '+ सटीक उत्तर के लिए नई जन्म कुंडली बनाएँ'}
              </button>
            </div>
          )}
        </div>

        {/* Quick Questions Grid */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {(isEn ? QUICK_QUESTIONS_EN : QUICK_QUESTIONS_HI).map((q) => (
            <button
              key={q}
              type="button"
              disabled={isThinking}
              onClick={() => void askAstroVaani(q)}
              className="text-left px-3.5 py-2.5 rounded-xl obsidian-surface-sub hover:border-[var(--ak-gold)] text-xs text-[var(--ak-text)] transition-colors cursor-pointer"
            >
              ✦ {q}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="obsidian-card rounded-xl px-4 py-3 text-sm text-red-300 border-red-500/40">
          {errorMsg}
        </div>
      )}

      {/* Conversation History Thread */}
      {messages.length > 0 && (
        <div className="obsidian-card rounded-2xl p-4 sm:p-6 space-y-4 max-h-[480px] overflow-y-auto">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#C6A15B]/18 border border-[#C6A15B]/50 text-[var(--ak-text)]'
                      : 'obsidian-surface-sub text-[var(--ak-text)]'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-[var(--ak-gold)] mb-1">
                    {isUser ? (isEn ? 'You' : 'आप') : 'Astro Vaani AI'}
                  </div>
                  <p className="whitespace-pre-line">{msg.text}</p>

                  {!isUser && (
                    <div className="mt-2.5 pt-2 border-t border-[var(--ak-border)] flex flex-wrap items-center gap-3 text-xs text-[var(--ak-muted)]">
                      <button
                        type="button"
                        onClick={() => speakText(msg.text, true)}
                        className="hover:text-[var(--ak-gold-champagne)] flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Listen' : 'सुनें'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopy(msg.id, msg.text)}
                        className="hover:text-[var(--ak-gold-champagne)] flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{isEn ? 'Copied' : 'कॉपी'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{isEn ? 'Copy' : 'कॉपी करें'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isThinking && (
            <div className="flex items-center gap-2 text-xs text-[var(--ak-gold)]">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>{isEn ? 'Astro Vaani is preparing your answer...' : 'Astro Vaani उत्तर तैयार कर रहे हैं...'}</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      )}

      {/* Text Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void askAstroVaani();
        }}
        className="obsidian-card rounded-2xl p-3 flex items-center gap-2.5"
      >
        <input
          ref={textInputRef}
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          maxLength={650}
          placeholder={
            isEn
              ? 'Type your question in Hindi, Hinglish or English...'
              : 'अपना प्रश्न हिंदी, हिंग्लिश या अंग्रेज़ी में लिखें...'
          }
          className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--ak-bg-secondary)] border border-[var(--ak-border)] text-sm text-[var(--ak-text)] placeholder:text-[var(--ak-muted)] focus:outline-none focus:border-[var(--ak-gold)]"
        />
        <button
          type="submit"
          disabled={isThinking || !inputText.trim()}
          className="min-h-[44px] px-4 sm:px-5 py-2 rounded-xl obsidian-btn-gold disabled:opacity-50 text-sm flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{isEn ? 'Ask' : 'पूछें'}</span>
        </button>
      </form>
    </section>
  );
};
