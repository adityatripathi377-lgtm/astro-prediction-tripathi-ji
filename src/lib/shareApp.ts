const FALLBACK_PUBLIC_ORIGIN =
  'https://ais-pre-beyrkr3rcu675x77kakdnx-685209897086.asia-northeast1.run.app';

export const SHARE_TITLE = 'Apni Kundli — सटीक वैदिक जन्म कुंडली';
export const SHARE_DESCRIPTION =
  'Swiss Ephemeris आधारित संपूर्ण वैदिक जन्म कुंडली — लग्न व नवांश (D9) चार्ट, ग्रह स्थिति, अष्टकवर्ग, दशा, योग, उपाय और AI भविष्यफल।';

export function getPublicAppUrl(): string {
  if (typeof window === 'undefined') {
    return `${FALLBACK_PUBLIC_ORIGIN}/`;
  }
  const { hostname, origin } = window.location;
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0'
  ) {
    return `${FALLBACK_PUBLIC_ORIGIN}/`;
  }
  if (hostname.startsWith('ais-dev-')) {
    return `https://${hostname.replace(/^ais-dev-/, 'ais-pre-')}/`;
  }
  return `${origin.replace(/^http:\/\//i, 'https://')}/`;
}

export function getWhatsAppShareUrl(appUrl = getPublicAppUrl()): string {
  const message = `${SHARE_TITLE}\n${SHARE_DESCRIPTION}\n${appUrl}`;
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
}

export type ShareOutcome = 'native' | 'cancelled' | 'fallback';

export async function shareAppWithOriginalLogo(): Promise<ShareOutcome> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'fallback';
  }

  const shareUrl = getPublicAppUrl();
  const shareText = `${SHARE_TITLE}\n${SHARE_DESCRIPTION}\n${shareUrl}`;

  try {
    if (typeof navigator.canShare === 'function') {
      try {
        const resp = await fetch('/logo.jpg', { cache: 'force-cache' });
        if (resp.ok) {
          const blob = await resp.blob();
          const logoFile = new File([blob], 'apni-kundli-logo.jpg', {
            type: 'image/jpeg',
          });
          if (navigator.canShare({ files: [logoFile] })) {
            await navigator.share({
              title: SHARE_TITLE,
              text: shareText,
              url: shareUrl,
              files: [logoFile],
            });
            return 'native';
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return 'cancelled';
        }
        // Continue to URL+text share if file sharing isn't supported by target
      }
    }

    await navigator.share({
      title: SHARE_TITLE,
      text: `${SHARE_TITLE} — ${SHARE_DESCRIPTION}`,
      url: shareUrl,
    });
    return 'native';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'fallback';
  }
}
