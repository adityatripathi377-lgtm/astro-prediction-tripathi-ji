import type { AppSettings, AstroChatMessage, MatchHistoryRecord } from '../types/kundli';
import { safeGetItem, safeRemoveItem, safeSetItem } from './safeStorage';

const SETTINGS_KEY = 'apniKundliSettings';
const CHAT_HISTORY_KEY = 'apniKundliAstroVaaniChat_v1';
const MATCH_HISTORY_KEY = 'apniKundliMatchHistory_v1';
const INTRO_SEEN_KEY = 'apniKundliIntroSeen_v1';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  language: 'hi-IN',
  theme: 'royal',
  voice: 'female',
  speed: 1,
  volume: 1,
  autoSpeak: true,
  autoListen: false,
  notifications: true,
  dailyHoroscopeNotif: true,
  gocharNotif: true,
  dashaNotif: true,
  panchangNotif: false,
  personalized: true,
  saveChatHistory: true,
  answerStyle: 'detailed',
  chartStyle: 'north',
  chartPaperTheme: 'parchment',
  ayanamsa: 'LAHIRI',
  animations: true,
  fontSize: 'normal',
};

export function loadAppSettings(): AppSettings {
  try {
    const raw = safeGetItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_APP_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_APP_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export function saveAppSettings(settings: AppSettings): void {
  safeSetItem(SETTINGS_KEY, JSON.stringify(settings));
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = settings.theme;
  }
}

export function loadChatHistory(): AstroChatMessage[] {
  try {
    const raw = safeGetItem(CHAT_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChatHistory(messages: AstroChatMessage[]): void {
  safeSetItem(CHAT_HISTORY_KEY, JSON.stringify(messages.slice(-50)));
}

export function clearChatHistory(): void {
  safeRemoveItem(CHAT_HISTORY_KEY);
}

export function loadMatchHistory(): MatchHistoryRecord[] {
  try {
    const raw = safeGetItem(MATCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMatchHistoryRecord(record: MatchHistoryRecord): MatchHistoryRecord[] {
  const existing = loadMatchHistory();
  const updated = [
    record,
    ...existing.filter(
      (r) =>
        !(
          r.person1Name === record.person1Name &&
          r.person2Name === record.person2Name &&
          r.person1.date === record.person1.date &&
          r.person2.date === record.person2.date
        )
    ),
  ].slice(0, 20);
  safeSetItem(MATCH_HISTORY_KEY, JSON.stringify(updated));
  return updated;
}

export function hasSeenCinematicIntro(): boolean {
  try {
    return safeGetItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markCinematicIntroSeen(): void {
  safeSetItem(INTRO_SEEN_KEY, '1');
}
