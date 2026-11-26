const memoryFallback = new Map<string, string>();

let cachedStorageAvailable: boolean | null = null;

function isLocalStorageAvailable(): boolean {
  if (cachedStorageAvailable !== null) return cachedStorageAvailable;
  if (typeof window === 'undefined') {
    cachedStorageAvailable = false;
    return false;
  }
  try {
    const testKey = '__ak_storage_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    cachedStorageAvailable = true;
    return true;
  } catch {
    cachedStorageAvailable = false;
    return false;
  }
}

export function safeGetItem(key: string): string | null {
  try {
    if (isLocalStorageAvailable()) {
      const val = window.localStorage.getItem(key);
      if (val !== null) return val;
    }
  } catch {
    cachedStorageAvailable = false;
  }
  return memoryFallback.get(key) ?? null;
}

export function safeSetItem(key: string, value: string): void {
  memoryFallback.set(key, value);
  try {
    if (isLocalStorageAvailable()) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // QuotaExceededError or Safari Private Mode restriction; keep in-memory copy
  }
}

export function safeRemoveItem(key: string): void {
  memoryFallback.delete(key);
  try {
    if (isLocalStorageAvailable()) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

export function isPersistentStorageAvailable(): boolean {
  return isLocalStorageAvailable();
}
