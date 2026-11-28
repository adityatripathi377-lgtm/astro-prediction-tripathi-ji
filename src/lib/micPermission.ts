const MIC_CACHE_KEY = 'apni_kundli_mic_granted';

let inMemoryGranted = false;

export type MicPermissionState = 'granted' | 'denied' | 'unsupported';

export function getCachedMicPermission(): boolean {
  if (inMemoryGranted) return true;
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(MIC_CACHE_KEY) === '1';
  } catch {
    return false;
  }
}

function setCachedMicGranted(granted: boolean): void {
  inMemoryGranted = granted;
  try {
    if (typeof window !== 'undefined') {
      if (granted) {
        window.sessionStorage.setItem(MIC_CACHE_KEY, '1');
      } else {
        window.sessionStorage.removeItem(MIC_CACHE_KEY);
      }
    }
  } catch {
    // ignore storage errors
  }
}

export async function ensureMicPermission(): Promise<MicPermissionState> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'unsupported';
  }

  // Query Permissions API first to avoid re-prompting if already granted
  try {
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      const status = await navigator.permissions.query({
        name: 'microphone' as PermissionName,
      });
      if (status.state === 'granted') {
        setCachedMicGranted(true);
        return 'granted';
      }
      if (status.state === 'denied') {
        setCachedMicGranted(false);
        return 'denied';
      }
    }
  } catch {
    // Safari/older browsers may not support permissions.query('microphone')
  }

  if (getCachedMicPermission()) {
    return 'granted';
  }

  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    // SpeechRecognition may handle mic directly in some webviews
    return 'granted';
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    setCachedMicGranted(true);
    return 'granted';
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      setCachedMicGranted(false);
      return 'denied';
    }
    return 'unsupported';
  }
}
