import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { SiteConfig } from '../types/kundli.ts';

export const FALLBACK_SITE_CONFIG: SiteConfig = {
  configVersion: 1,
  siteTitle: 'ASTRO PREDICTION TRIPATHI JI',
  taglineHi: 'सटीक वैदिक जन्म कुंडली · Swiss Ephemeris आधारित ज्योतिष संस्थान',
  taglineEn: 'Precision Vedic Birth Kundli · Swiss Ephemeris Astrology Portal',
  logoUrl: '/logo.jpg',
  accentColor: '#C6A15B',
  announcementHi: '',
  announcementEn: '',
  featureToggles: {
    astroGyaan: true,
    aiVaani: true,
    kundliMatching: true,
    panchangCalendar: true,
    liveTransits: true,
  },
  customFaqs: [],
  updatedAt: new Date().toISOString(),
};

interface SiteConfigContextValue {
  siteConfig: SiteConfig;
  isLiveSynced: boolean;
  updateAvailableNotice: boolean;
  dismissUpdateNotice: () => void;
  refreshSiteConfig: () => Promise<void>;
  applyLocalSiteConfig: (next: SiteConfig) => void;
}

const SiteConfigContext = createContext<SiteConfigContextValue>({
  siteConfig: FALLBACK_SITE_CONFIG,
  isLiveSynced: false,
  updateAvailableNotice: false,
  dismissUpdateNotice: () => {},
  refreshSiteConfig: async () => {},
  applyLocalSiteConfig: () => {},
});

export const SiteConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(FALLBACK_SITE_CONFIG);
  const [isLiveSynced, setIsLiveSynced] = useState(false);
  const [updateAvailableNotice, setUpdateAvailableNotice] = useState(false);
  const knownVersionRef = useRef<number>(1);
  const hasInitialSyncRef = useRef(false);

  const applyConfig = useCallback((incoming: SiteConfig, fromRemotePoll: boolean) => {
    setSiteConfig(incoming);
    setIsLiveSynced(true);
    if (typeof document !== 'undefined' && incoming.siteTitle) {
      document.title = `${incoming.siteTitle} · सटीक वैदिक जन्म कुंडली`;
    }
    if (fromRemotePoll && hasInitialSyncRef.current && incoming.configVersion > knownVersionRef.current) {
      setUpdateAvailableNotice(true);
    }
    knownVersionRef.current = incoming.configVersion;
    hasInitialSyncRef.current = true;
  }, []);

  const refreshSiteConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/site-config', {
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
        },
      });
      if (!res.ok) return;
      const data = (await res.json()) as SiteConfig;
      if (data && typeof data.configVersion === 'number') {
        applyConfig(data, true);
      }
    } catch {
      // keep existing config offline safely
    }
  }, [applyConfig]);

  useEffect(() => {
    void refreshSiteConfig();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshSiteConfig();
      }
    }, 45_000);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshSiteConfig();
      }
    };

    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [refreshSiteConfig]);

  const applyLocalSiteConfig = useCallback(
    (next: SiteConfig) => {
      hasInitialSyncRef.current = true;
      knownVersionRef.current = next.configVersion;
      setSiteConfig(next);
      setIsLiveSynced(true);
      setUpdateAvailableNotice(false);
      if (typeof document !== 'undefined' && next.siteTitle) {
        document.title = `${next.siteTitle} · सटीक वैदिक जन्म कुंडली`;
      }
    },
    []
  );

  const dismissUpdateNotice = useCallback(() => {
    setUpdateAvailableNotice(false);
  }, []);

  return (
    <SiteConfigContext.Provider
      value={{
        siteConfig,
        isLiveSynced,
        updateAvailableNotice,
        dismissUpdateNotice,
        refreshSiteConfig,
        applyLocalSiteConfig,
      }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
};

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
