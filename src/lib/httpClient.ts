export interface FetchWithTimeoutOptions extends RequestInit {
  timeoutMs?: number;
}

export class NetworkTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NetworkTimeoutError';
  }
}

export class OfflineNetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OfflineNetworkError';
  }
}

export async function fetchWithTimeout(
  input: RequestInfo | URL,
  options: FetchWithTimeoutOptions = {}
): Promise<Response> {
  const { timeoutMs = 20_000, signal: externalSignal, ...fetchInit } = options;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new OfflineNetworkError(
      'इंटरनेट कनेक्शन बंद प्रतीत होता है। कृपया नेटवर्क जाँचें और पुनः प्रयास करें।'
    );
  }

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const mergedHeaders = new Headers(fetchInit.headers || {});
  if (!mergedHeaders.has('X-Requested-With')) {
    mergedHeaders.set('X-Requested-With', 'XMLHttpRequest');
  }

  try {
    return await fetch(input, {
      ...fetchInit,
      headers: mergedHeaders,
      credentials: fetchInit.credentials ?? 'include',
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new NetworkTimeoutError(
        'धीमे इंटरनेट के कारण अनुरोध पूरा होने में समय लग रहा है। कृपया कुछ क्षण बाद पुनः प्रयास करें।'
      );
    }
    if (err instanceof TypeError) {
      throw new OfflineNetworkError(
        'सर्वर से संपर्क नहीं हो सका। कृपया अपना इंटरनेट कनेक्शन जाँचें।'
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function formatApiErrorMessage(err: unknown, isEn: boolean, fallbackHi: string): string {
  if (err instanceof NetworkTimeoutError) {
    return isEn
      ? 'Request timed out on a slow connection. Please retry.'
      : err.message;
  }
  if (err instanceof OfflineNetworkError) {
    return isEn
      ? 'No internet connection detected. Check your network and try again.'
      : err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return isEn ? 'Temporary error occurred. Please try again.' : fallbackHi;
}
