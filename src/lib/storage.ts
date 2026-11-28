import type {
  BirthDetails,
  SavedKundliProfile,
  SavedReportRecord,
} from '../types/kundli';
import { fetchWithTimeout } from './httpClient';
import { safeGetItem, safeRemoveItem, safeSetItem } from './safeStorage';

const STORAGE_KEY = 'apni_kundli_saved_profiles_v1';
const REPORTS_KEY = 'apni_kundli_saved_reports_v1';

export function clearUserScopedLocalCache(): void {
  safeRemoveItem(STORAGE_KEY);
  safeRemoveItem(REPORTS_KEY);
}

export function loadSavedProfiles(): SavedKundliProfile[] {
  try {
    const raw = safeGetItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedKundliProfile =>
        Boolean(item?.id && item?.birthDetails?.name && item?.birthDetails?.date && item?.birthDetails?.city)
    );
  } catch {
    return [];
  }
}

export function saveKundliProfile(details: BirthDetails): SavedKundliProfile[] {
  const existing = loadSavedProfiles();
  const normalizedName = details.name.trim();
  const matchIdx = existing.findIndex(
    (p) =>
      p.birthDetails.name.trim().toLowerCase() === normalizedName.toLowerCase() &&
      p.birthDetails.date === details.date &&
      p.birthDetails.time === details.time &&
      p.birthDetails.city.nameEn === details.city.nameEn
  );

  const profile: SavedKundliProfile = {
    id:
      matchIdx >= 0
        ? existing[matchIdx].id
        : `kundli-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    relation: details.relation || 'Self',
    birthDetails: { ...details, name: normalizedName },
  };

  const updated =
    matchIdx >= 0
      ? [profile, ...existing.filter((_, i) => i !== matchIdx)]
      : [profile, ...existing];

  const sliced = updated.slice(0, 40);
  safeSetItem(STORAGE_KEY, JSON.stringify(sliced));
  return sliced;
}

export function deleteSavedProfile(id: string): SavedKundliProfile[] {
  const existing = loadSavedProfiles();
  const updated = existing.filter((p) => p.id !== id);
  safeSetItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function syncProfilesWithServer(): Promise<SavedKundliProfile[]> {
  try {
    const res = await fetchWithTimeout('/api/profiles', { timeoutMs: 10_000 });
    if (!res.ok) return loadSavedProfiles();
    const data = (await res.json()) as { profiles?: SavedKundliProfile[] };
    const serverProfiles = Array.isArray(data.profiles) ? data.profiles : [];
    safeSetItem(STORAGE_KEY, JSON.stringify(serverProfiles.slice(0, 40)));
    return serverProfiles;
  } catch {
    return loadSavedProfiles();
  }
}

export async function saveProfileEverywhere(details: BirthDetails): Promise<SavedKundliProfile[]> {
  try {
    const res = await fetchWithTimeout('/api/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ birthDetails: details }),
      timeoutMs: 10_000,
    });
    if (res.ok) {
      const data = (await res.json()) as { profiles?: SavedKundliProfile[] };
      if (Array.isArray(data.profiles)) {
        safeSetItem(STORAGE_KEY, JSON.stringify(data.profiles.slice(0, 40)));
        return data.profiles;
      }
    }
  } catch {
    // fallback if offline
  }
  return saveKundliProfile(details);
}

export async function deleteProfileEverywhere(id: string): Promise<SavedKundliProfile[]> {
  try {
    const res = await fetchWithTimeout(`/api/profiles/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      timeoutMs: 10_000,
    });
    if (res.ok) {
      const data = (await res.json()) as { profiles?: SavedKundliProfile[] };
      if (Array.isArray(data.profiles)) {
        safeSetItem(STORAGE_KEY, JSON.stringify(data.profiles.slice(0, 40)));
        return data.profiles;
      }
    }
  } catch {
    // fallback
  }
  return deleteSavedProfile(id);
}

export function loadSavedReportsLocal(): SavedReportRecord[] {
  try {
    const raw = safeGetItem(REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function fetchRecentReports(): Promise<SavedReportRecord[]> {
  try {
    const res = await fetchWithTimeout('/api/reports', { timeoutMs: 10_000 });
    if (!res.ok) return loadSavedReportsLocal();
    const data = (await res.json()) as { reports?: SavedReportRecord[] };
    if (Array.isArray(data.reports)) {
      safeSetItem(REPORTS_KEY, JSON.stringify(data.reports.slice(0, 30)));
      return data.reports;
    }
  } catch {
    // fallback
  }
  return loadSavedReportsLocal();
}

export async function logRecentReport(record: {
  reportType: string;
  title: string;
  summary: string;
  birthDetails?: BirthDetails;
}): Promise<SavedReportRecord[]> {
  try {
    const res = await fetchWithTimeout('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
      timeoutMs: 10_000,
    });
    if (res.ok) {
      const data = (await res.json()) as { reports?: SavedReportRecord[] };
      if (Array.isArray(data.reports)) {
        safeSetItem(REPORTS_KEY, JSON.stringify(data.reports.slice(0, 30)));
        return data.reports;
      }
    }
  } catch {
    // ignore
  }
  const localEntry: SavedReportRecord = {
    id: `rep-${Date.now()}`,
    createdAt: new Date().toISOString(),
    ...record,
  };
  const updatedLocal = [localEntry, ...loadSavedReportsLocal()].slice(0, 30);
  safeSetItem(REPORTS_KEY, JSON.stringify(updatedLocal));
  return updatedLocal;
}
