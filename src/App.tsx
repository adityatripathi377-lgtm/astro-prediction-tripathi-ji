/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Header, type DashboardSection, type TopView } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { CinematicIntro } from './components/CinematicIntro';
import { HomeHub } from './components/HomeHub';
import { BirthDetailsForm } from './components/BirthDetailsForm';
import { KundliDashboard } from './components/KundliDashboard';
import { KundliMatchingSection } from './components/KundliMatchingSection';
import { AstroVaaniSection } from './components/AstroVaaniSection';
import { PanchangSection } from './components/PanchangSection';
import { PanchangCalendarSection } from './components/PanchangCalendarSection';
import { LearnAstrologySection } from './components/LearnAstrologySection';
import { SettingsSection } from './components/SettingsSection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { fetchWithTimeout, formatApiErrorMessage } from './lib/httpClient';
import { safeRemoveItem } from './lib/safeStorage';
import {
  deleteProfileEverywhere,
  fetchRecentReports,
  loadSavedProfiles,
  loadSavedReportsLocal,
  logRecentReport,
  saveProfileEverywhere,
  syncProfilesWithServer,
} from './lib/storage';
import {
  hasSeenCinematicIntro,
  loadAppSettings,
  markCinematicIntroSeen,
  saveAppSettings,
} from './lib/settingsStore';
import type {
  AppSettings,
  BirthDetails,
  KundliResult,
  SavedKundliProfile,
  SavedReportRecord,
} from './types/kundli';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadAppSettings());
  const [showIntro, setShowIntro] = useState<boolean>(() => !hasSeenCinematicIntro());

  const [savedProfiles, setSavedProfiles] = useState<SavedKundliProfile[]>(() =>
    loadSavedProfiles()
  );
  const [recentReports, setRecentReports] = useState<SavedReportRecord[]>(() =>
    loadSavedReportsLocal()
  );

  const [activeView, setActiveView] = useState<TopView>('home');
  const [activeKundli, setActiveKundli] = useState<KundliResult | null>(null);
  const [editingDetails, setEditingDetails] = useState<BirthDetails | null>(null);
  const [activeSection, setActiveSection] = useState<DashboardSection>('overview');
  const [initialBookChapter, setInitialBookChapter] = useState<number>(1);
  const [pendingTarget, setPendingTarget] = useState<{
    section: DashboardSection;
    chapter?: number;
  } | null>(null);
  const [pendingVaaniQuestion, setPendingVaaniQuestion] = useState<string | null>(null);

  const [isCalculating, setIsCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  // Sync theme, animation & font-size attributes to <html>
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.animations = settings.animations ? 'on' : 'off';
    document.documentElement.dataset.fontSize = settings.fontSize;
  }, [settings.theme, settings.animations, settings.fontSize]);

  // Sync saved profiles & reports with SQLite database on startup
  useEffect(() => {
    let cancelled = false;
    syncProfilesWithServer()
      .then((merged) => {
        if (!cancelled) setSavedProfiles(merged);
      })
      .catch(() => {});
    fetchRecentReports()
      .then((reps) => {
        if (!cancelled) setRecentReports(reps);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveAppSettings(next);
  }, []);

  const handleCompleteIntro = useCallback(() => {
    markCinematicIntroSeen();
    setShowIntro(false);
  }, []);

  const matchingSavedProfile = useMemo(() => {
    if (!activeKundli) return null;
    const bd = activeKundli.birthDetails;
    return (
      savedProfiles.find(
        (p) =>
          p.birthDetails.name.trim().toLowerCase() === bd.name.trim().toLowerCase() &&
          p.birthDetails.date === bd.date &&
          p.birthDetails.time === bd.time &&
          p.birthDetails.city.nameEn === bd.city.nameEn
      ) || null
    );
  }, [activeKundli, savedProfiles]);

  const handleGenerateKundli = useCallback(
    async (
      details: BirthDetails,
      shouldSave: boolean,
      targetOverride?: { section: DashboardSection; chapter?: number }
    ) => {
      setIsCalculating(true);
      setCalcError(null);
      try {
        const enrichedDetails: BirthDetails = {
          ...details,
          settings: details.settings || {
            ayanamsa: settings.ayanamsa,
            nodeType: 'MEAN',
            houseSystem: 'W',
          },
        };

        const response = await fetchWithTimeout('/api/kundli', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(enrichedDetails),
          timeoutMs: 22_000,
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(
            typeof payload?.error === 'string'
              ? payload.error
              : 'कुंडली गणना में त्रुटि हुई।'
          );
        }

        const result = payload as KundliResult;
        setActiveKundli(result);
        setEditingDetails(result.birthDetails);

        const resolvedTarget = targetOverride || pendingTarget;
        setActiveSection(resolvedTarget?.section || 'overview');
        setInitialBookChapter(resolvedTarget?.chapter || 1);
        setPendingTarget(null);
        if (!targetOverride || targetOverride.section !== 'overview' || activeView !== 'astro_vaani') {
          setActiveView('kundli');
        }

        if (shouldSave) {
          const updatedProfiles = await saveProfileEverywhere(result.birthDetails);
          setSavedProfiles(updatedProfiles);
        }

        const updatedReports = await logRecentReport({
          reportType: 'Kundli Chart',
          title: `${result.birthDetails.name} — ${result.ascendant.rashiNameHi} लग्न`,
          summary: `राशि: ${result.moonSignInfo.rashiNameHi}, नक्षत्र: ${result.moonSignInfo.nakshatraNameHi}, दशा: ${result.currentMahadasha?.lordNameHi || '—'}`,
          birthDetails: result.birthDetails,
        });
        setRecentReports(updatedReports);

        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        setCalcError(
          formatApiErrorMessage(
            err,
            settings.language.startsWith('en'),
            'कुंडली की गणना करने में त्रुटि हुई। कृपया जन्म तिथि और समय पुनः जाँचें।'
          )
        );
      } finally {
        setIsCalculating(false);
      }
    },
    [activeView, pendingTarget, settings.ayanamsa, settings.language]
  );

  const handleLoadProfile = useCallback(
    (profile: SavedKundliProfile, targetOverride?: { section: DashboardSection; chapter?: number }) => {
      void handleGenerateKundli(profile.birthDetails, false, targetOverride);
    },
    [handleGenerateKundli]
  );

  const handleLoadProfileForVaani = useCallback(async (profile: SavedKundliProfile) => {
    setIsCalculating(true);
    setCalcError(null);
    try {
      const response = await fetchWithTimeout('/api/kundli', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile.birthDetails),
        timeoutMs: 22_000,
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(typeof payload?.error === 'string' ? payload.error : 'कुंडली गणना में त्रुटि हुई।');
      }
      setActiveKundli(payload as KundliResult);
      setEditingDetails((payload as KundliResult).birthDetails);
    } catch (err) {
      setCalcError(
        formatApiErrorMessage(
          err,
          settings.language.startsWith('en'),
          'कुंडली लोड करने में समस्या आई।'
        )
      );
    } finally {
      setIsCalculating(false);
    }
  }, [settings.language]);

  const handleDeleteProfile = useCallback(async (id: string) => {
    const updated = await deleteProfileEverywhere(id);
    setSavedProfiles(updated);
  }, []);

  const handleClearAllProfiles = useCallback(async () => {
    const ids = savedProfiles.map((p) => p.id);
    safeRemoveItem('apni_kundli_saved_profiles_v1');
    setSavedProfiles([]);
    await Promise.allSettled(
      ids.map((id) =>
        fetchWithTimeout(`/api/profiles/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          timeoutMs: 10_000,
        })
      )
    );
  }, [savedProfiles]);

  const handleSaveCurrent = useCallback(async () => {
    if (!activeKundli) return;
    const updated = await saveProfileEverywhere(activeKundli.birthDetails);
    setSavedProfiles(updated);
  }, [activeKundli]);

  const handleDeleteCurrent = useCallback(async () => {
    if (!matchingSavedProfile) return;
    const updated = await deleteProfileEverywhere(matchingSavedProfile.id);
    setSavedProfiles(updated);
  }, [matchingSavedProfile]);

  const handleEditDetails = useCallback(() => {
    if (activeKundli) {
      setEditingDetails(activeKundli.birthDetails);
    }
    setCalcError(null);
    setActiveView('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeKundli]);

  const handleNavigateView = useCallback(
    (view: TopView) => {
      setCalcError(null);
      if (view === 'kundli' && !activeKundli) {
        if (savedProfiles.length > 0) {
          handleLoadProfile(savedProfiles[0], { section: 'overview' });
          return;
        }
        setActiveView('create');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setActiveView(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeKundli, handleLoadProfile, savedProfiles]
  );

  const handleOpenKundliSection = useCallback(
    (section: DashboardSection, chapterNum?: number) => {
      setCalcError(null);
      if (activeKundli) {
        setActiveSection(section);
        setInitialBookChapter(chapterNum || 1);
        setActiveView('kundli');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (savedProfiles.length > 0) {
        handleLoadProfile(savedProfiles[0], { section, chapter: chapterNum });
        return;
      }
      setPendingTarget({ section, chapter: chapterNum });
      setActiveView('create');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeKundli, handleLoadProfile, savedProfiles]
  );

  const handleSelectDashboardSection = useCallback((section: DashboardSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handlePdfExported = useCallback(() => {
    if (!activeKundli) return;
    void logRecentReport({
      reportType: 'PDF Report',
      title: `${activeKundli.birthDetails.name} — संपूर्ण PDF जन्मपत्रिका`,
      summary: `${activeKundli.ascendant.rashiNameHi} लग्न · ${activeKundli.moonSignInfo.rashiNameHi} राशि · Swiss Ephemeris`,
      birthDetails: activeKundli.birthDetails,
    }).then((reps) => setRecentReports(reps));
  }, [activeKundli]);

  const isEn = settings.language.startsWith('en');

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[var(--ak-bg)] text-[var(--ak-text)]">
      {showIntro && (
        <CinematicIntro onComplete={handleCompleteIntro} language={settings.language} />
      )}

      <Header
        activeView={activeView}
        hasKundli={Boolean(activeKundli)}
        language={settings.language}
        onNavigate={handleNavigateView}
      />

      <main className="flex-1">
        {calcError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-red-950/60 border border-red-500/40 text-sm text-red-200"
            >
              {calcError}
            </div>
          </div>
        )}

        {isCalculating && (
          <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center"
          >
            <div className="w-20 h-20 rounded-full border-2 border-[var(--ak-gold)] border-t-transparent animate-spin" />
            <div className="mt-4 text-lg font-display font-bold text-[var(--ak-gold-champagne)]">
              {isEn
                ? 'Computing Swiss Ephemeris Kundli...'
                : 'Swiss Ephemeris से सटीक कुंडली गणना हो रही है...'}
            </div>
            <div className="mt-1 text-xs text-[var(--ak-muted)]">
              {isEn
                ? 'Calculating D1–D81 Vargas, Shadbala, Ashtakvarga & 5-Level Dasha'
                : 'D1–D81 वर्ग चार्ट, षड्बल, अष्टकवर्ग व विम्शोत्तरी दशा तैयार हो रही है'}
            </div>
          </div>
        )}

        {activeView === 'home' && (
          <HomeHub
            activeKundli={activeKundli}
            savedProfiles={savedProfiles}
            recentReports={recentReports}
            language={settings.language}
            onNavigateView={handleNavigateView}
            onOpenKundliSection={handleOpenKundliSection}
            onLoadProfile={(p) => handleLoadProfile(p, { section: 'overview' })}
            onDeleteProfile={(id) => void handleDeleteProfile(id)}
          />
        )}

        {activeView === 'create' && (
          <BirthDetailsForm
            initialDetails={editingDetails}
            defaultAyanamsa={settings.ayanamsa}
            savedProfiles={savedProfiles}
            isSubmitting={isCalculating}
            language={settings.language}
            onSubmit={(details, shouldSave) =>
              void handleGenerateKundli(details, shouldSave)
            }
            onLoadProfile={(p) => handleLoadProfile(p)}
            onDeleteProfile={(id) => void handleDeleteProfile(id)}
          />
        )}

        {activeView === 'kundli' && activeKundli && (
          <KundliDashboard
            kundli={activeKundli}
            activeSection={activeSection}
            initialBookChapter={initialBookChapter}
            settings={settings}
            isSaved={Boolean(matchingSavedProfile)}
            onSelectSection={handleSelectDashboardSection}
            onSaveProfile={() => void handleSaveCurrent()}
            onDeleteCurrentProfile={() => void handleDeleteCurrent()}
            onEditDetails={handleEditDetails}
            onOpenAstroVaani={() => handleNavigateView('astro_vaani')}
            onAskInAstroVaani={(q) => {
              setPendingVaaniQuestion(q);
              handleNavigateView('astro_vaani');
            }}
            onPdfExported={handlePdfExported}
          />
        )}

        {activeView === 'matching' && (
          <KundliMatchingSection
            savedProfiles={savedProfiles}
            activeBirthDetails={activeKundli?.birthDetails || null}
            language={settings.language}
          />
        )}

        {activeView === 'astro_vaani' && (
          <AstroVaaniSection
            kundli={activeKundli}
            settings={settings}
            savedProfiles={savedProfiles}
            onSelectProfile={(p) => void handleLoadProfileForVaani(p)}
            initialQuestion={pendingVaaniQuestion}
            onClearInitialQuestion={() => setPendingVaaniQuestion(null)}
            onOpenSettings={() => handleNavigateView('settings')}
            onCreateKundli={() => handleNavigateView('create')}
          />
        )}

        {activeView === 'panchang' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12">
            <PanchangSection kundli={activeKundli} language={settings.language} />
          </div>
        )}

        {activeView === 'panchang_calendar' && (
          <PanchangCalendarSection
            kundli={activeKundli}
            language={settings.language}
            defaultAyanamsa={settings.ayanamsa}
          />
        )}

        {activeView === 'learn' && (
          <LearnAstrologySection language={settings.language} />
        )}

        {activeView === 'settings' && (
          <SettingsSection
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onReplayIntro={() => setShowIntro(true)}
            savedProfilesCount={savedProfiles.length}
            onClearAllProfiles={() => void handleClearAllProfiles()}
          />
        )}
      </main>

      <OfflineIndicator language={settings.language} />

      <MobileBottomNav
        activeView={activeView}
        hasKundli={Boolean(activeKundli)}
        language={settings.language}
        onNavigate={handleNavigateView}
      />

      <footer className="border-t border-[var(--ak-border)] bg-[var(--ak-bg-secondary)] py-6 px-4 sm:px-6 lg:px-8 mb-14 lg:mb-0 no-print">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--ak-muted)]">
          <span>
            ॐ Apni Kundli — Swiss Ephemeris एवं वैदिक ज्योतिष · Obsidian Royal Edition
          </span>
          <span>
            निर्माता (Developer):{' '}
            <strong className="font-semibold text-[var(--ak-gold-champagne)]">
              Aditya Tripathi
            </strong>{' '}
            · सभी जन्म विवरण सुरक्षित रहते हैं।
          </span>
        </div>
      </footer>
    </div>
  );
}
