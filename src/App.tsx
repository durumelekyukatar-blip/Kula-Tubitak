/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BRIGHT_STARS } from './lib/astronomy';
import { formatDateDisplay, Lang, LANG_STORAGE_KEY } from './lib/i18n';
import { hasAnyFieldData, loadAppState, saveAppState } from './lib/storage';
import {
  AppState,
  DiscussionNotes,
  Ek1Meta,
  HorizonProfile,
  ObservationSite,
  ObserverLog,
  RotationNight,
  SiteId,
  SqmSession,
  TabId,
} from './types/kula';
import { SimulatorTab } from './components/SimulatorTab';
import { HorizonEditorTab } from './components/HorizonEditorTab';
import { SiteComparisonTab } from './components/SiteComparisonTab';
import { ValidationTab } from './components/ValidationTab';
import { JurySummaryTab } from './components/JurySummaryTab';
import { Ek1ExportTab } from './components/Ek1ExportTab';
import { GuideModal } from './components/GuideModal';

type ThemeMode = 'light' | 'dark' | 'red';

const THEME_STORAGE_KEY = 'kula_theme_v1';

const TAB_LABELS: Record<Lang, Array<{ id: TabId; label: string }>> = {
  tr: [
    { id: 'simulator', label: 'Simülatör' },
    { id: 'horizon', label: 'Ufuk Profili' },
    { id: 'comparison', label: 'A–B–C & Işık' },
    { id: 'validation', label: 'Doğrulama' },
    { id: 'jury', label: 'Hesap Özeti' },
    { id: 'export', label: 'Ek 1 Formu' },
  ],
  en: [
    { id: 'simulator', label: 'Simulator' },
    { id: 'horizon', label: 'Horizon Profile' },
    { id: 'comparison', label: 'A–B–C & Light' },
    { id: 'validation', label: 'Validation' },
    { id: 'jury', label: 'Summary' },
    { id: 'export', label: 'App. 1 Form' },
  ],
};

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'red') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

function loadInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'tr' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  return 'tr';
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [theme, setTheme] = useState<ThemeMode>(() => loadInitialTheme());
  const [lang, setLang] = useState<Lang>(() => loadInitialLang());
  const [guideOpen, setGuideOpen] = useState(false);
  const [currentMinuteIdx, setCurrentMinuteIdx] = useState(180); // 21:00 TSİ
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isEn = lang === 'en';
  const tabs = TAB_LABELS[lang];

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    if (!guideOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGuideOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [guideOpen]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 4000);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const handleChangeLang = useCallback((nextLang: Lang) => {
    setLang(nextLang);
    setState((prev) => ({ ...prev, cardLanguage: nextLang }));
  }, []);

  const activeSite = state.sites[state.activeSiteId];
  const isRealFieldData = useMemo(() => hasAnyFieldData(state), [state]);

  const handleTriggerPrint = useCallback(() => {
    if (state.activeTab !== 'export') {
      setState((prev) => ({ ...prev, activeTab: 'export' }));
      window.setTimeout(() => window.print(), 200);
    } else {
      window.print();
    }
  }, [state.activeTab]);

  const handleUpdateHorizon = useCallback((siteId: SiteId, horizon: HorizonProfile) => {
    setState((prev) => ({
      ...prev,
      sites: { ...prev.sites, [siteId]: { ...prev.sites[siteId], horizon } },
    }));
  }, []);

  const handleSelectPresetDeg = useCallback((deg: number) => {
    setState((prev) => {
      const sid = prev.activeSiteId;
      return {
        ...prev,
        sites: {
          ...prev.sites,
          [sid]: { ...prev.sites[sid], horizon: { ...prev.sites[sid].horizon, mode: 'preset', presetDeg: deg } },
        },
      };
    });
  }, []);

  const handleApplyScenario = useCallback(
    (date: string, starId: string, presetDeg: number, minuteIdx: number) => {
      setState((prev) => {
        const sid = prev.activeSiteId;
        return {
          ...prev,
          selectedDate: date,
          selectedStarId: starId,
          sites: {
            ...prev.sites,
            [sid]: { ...prev.sites[sid], horizon: { ...prev.sites[sid].horizon, mode: 'preset', presetDeg } },
          },
        };
      });
      setCurrentMinuteIdx(minuteIdx);
      const label = formatDateDisplay(date, lang, 'long');
      setToastMsg(
        lang === 'en'
          ? `${label} · ${presetDeg}° scenario loaded.`
          : `${label} · ${presetDeg}° senaryosu yüklendi.`
      );
    },
    [lang]
  );

  const handleChangeCoords = useCallback(
    (siteId: SiteId, lat: number, lon: number, elev: number | null) => {
      setState((prev) => ({
        ...prev,
        sites: {
          ...prev.sites,
          [siteId]: {
            ...prev.sites[siteId],
            latitude: lat,
            longitude: lon,
            elevationM: elev,
            isDefaultCoordinateNote: Math.abs(lat - 38.545378) < 0.00001 && Math.abs(lon - 28.645002) < 0.00001,
          },
        },
      }));
    },
    []
  );

  const handleUpdateSite = useCallback((site: ObservationSite) => {
    setState((prev) => ({ ...prev, sites: { ...prev.sites, [site.id]: site } }));
  }, []);

  const handleAddSqmSession = useCallback((session: SqmSession) => {
    setState((prev) => ({ ...prev, sqmSessions: [...prev.sqmSessions, session] }));
  }, []);

  const handleRemoveSqmSession = useCallback((id: string) => {
    setState((prev) => ({ ...prev, sqmSessions: prev.sqmSessions.filter((s) => s.id !== id) }));
  }, []);

  const handleAddObserverLog = useCallback((log: ObserverLog) => {
    setState((prev) => ({ ...prev, observerLogs: [...prev.observerLogs, log] }));
  }, []);

  const handleRemoveObserverLog = useCallback((id: string) => {
    setState((prev) => ({ ...prev, observerLogs: prev.observerLogs.filter((l) => l.id !== id) }));
  }, []);

  const handleUpdateRotationPlan = useCallback((plan: RotationNight[]) => {
    setState((prev) => ({ ...prev, rotationPlan: plan }));
  }, []);

  const handleUpdateDiscussion = useCallback((discussion: DiscussionNotes) => {
    setState((prev) => ({ ...prev, discussion }));
  }, []);

  const handleUpdateEk1Meta = useCallback((ek1Meta: Ek1Meta) => {
    setState((prev) => ({ ...prev, ek1Meta }));
  }, []);

  void BRIGHT_STARS;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="no-print sticky top-0 z-40 bg-[var(--panel-bg)] border-b border-[var(--border-hairline)]">
        <div className="h-[3px] w-full bg-[var(--accent-astro)]" aria-hidden="true" />

        <div className="max-w-[1440px] mx-auto px-4 min-h-[44px] py-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-[var(--border-hairline)]">
          {/* Sol: Divlit SVG simge + başlık */}
          <div className="min-w-0 flex items-center gap-2.5">
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              className="shrink-0 text-[var(--accent-astro)]"
              aria-hidden="true"
            >
              <line x1="1" y1="14.5" x2="17" y2="14.5" stroke="currentColor" strokeWidth="1.4" />
              <path
                d="M3 14.5L7.6 7.8C8 7.2 8.4 7 9 7C9.6 7 10 7.2 10.4 7.8L15 14.5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <circle cx="13.8" cy="4.1" r="1.4" fill="currentColor" />
            </svg>
            <span className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--text-primary)] whitespace-nowrap">
              {isEn ? 'Kula’s Volcanic Horizon' : 'Kula’nın Volkanik Ufku'}
            </span>
            <span className="hidden xl:inline-block h-3.5 w-px bg-[var(--border-hairline)]" aria-hidden="true" />
            <span className="hidden xl:inline text-[12px] text-[var(--text-muted)] whitespace-nowrap">
              {isEn ? 'TÜBİTAK 2204-A | Geography – Astronomy' : 'TÜBİTAK 2204-A | Coğrafya – Astronomi'}
            </span>
          </div>

          {/* Sağ: Durum etiketi + TR|EN + Tema + Kılavuz + Yazdır */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-2 py-0.5 border border-[var(--border-hairline)] rounded-[2px] bg-[var(--bg-subtle)] text-[11px] font-medium text-[var(--text-secondary)] whitespace-nowrap">
              <span
                className="w-1.5 h-1.5 rounded-full inline-block shrink-0"
                style={{ backgroundColor: isRealFieldData ? 'var(--accent-valid)' : 'var(--accent-light)' }}
                aria-hidden="true"
              />
              <span>
                {isRealFieldData
                  ? isEn ? 'Field data entered' : 'Saha verisi girildi'
                  : isEn ? 'Model scenario (no field data)' : 'Model senaryosu (saha verisi yok)'}
              </span>
            </div>

            <div className="inline-flex border border-[var(--border-hairline)] rounded-[2px] text-[11px] font-mono" role="group" aria-label={isEn ? 'Language switcher' : 'Dil seçici'}>
              {(['tr', 'en'] as Lang[]).map((code, i) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleChangeLang(code)}
                  className={`px-1.5 py-0.5 uppercase whitespace-nowrap transition-colors ${i > 0 ? 'border-l border-[var(--border-hairline)]' : ''} ${
                    lang === code
                      ? 'bg-[var(--bg-surface-alt)] text-[var(--accent-astro)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <div className="inline-flex border border-[var(--border-hairline)] rounded-[2px] text-[11px]" role="group" aria-label={isEn ? 'Theme switcher' : 'Tema seçici'}>
              {[
                { id: 'light' as ThemeMode, label: isEn ? 'Light' : 'Açık' },
                { id: 'dark' as ThemeMode, label: isEn ? 'Dark' : 'Koyu' },
                { id: 'red' as ThemeMode, label: isEn ? 'Red' : 'Kırmızı' },
              ].map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`px-2 py-0.5 whitespace-nowrap transition-colors ${i > 0 ? 'border-l border-[var(--border-hairline)]' : ''} ${
                    theme === t.id
                      ? 'bg-[var(--bg-surface-alt)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="px-2.5 py-0.5 text-[11.5px] font-medium border border-[var(--border-hairline)] rounded-[2px] bg-[var(--panel-bg)] text-[var(--text-primary)] hover:border-[var(--accent-astro)] whitespace-nowrap"
            >
              {isEn ? 'Guide' : 'Kılavuz'}
            </button>

            <button
              type="button"
              onClick={handleTriggerPrint}
              className="px-2.5 py-0.5 text-[11.5px] font-medium border border-[var(--border-hairline)] rounded-[2px] bg-[var(--panel-bg)] text-[var(--text-primary)] hover:border-[var(--accent-astro)] whitespace-nowrap"
            >
              {isEn ? 'Print / App.' : 'Yazdır / Ekler'}
            </button>
          </div>
        </div>

        {/* Sekme çubuğu */}
        <nav aria-label={isEn ? 'Main tabs' : 'Ana sekmeler'} className="bg-[var(--panel-bg)]">
          <div className="max-w-[1440px] mx-auto px-4 h-[38px] flex items-center gap-5 overflow-x-auto">
            {tabs.map((tab) => {
              const isActive = state.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, activeTab: tab.id }))}
                  className={`h-full inline-flex items-center text-[12.5px] border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[var(--accent-astro)] text-[var(--text-primary)] font-semibold'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] font-normal'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Ana içerik */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 py-4">
        {state.activeTab === 'simulator' && (
          <SimulatorTab
            site={activeSite}
            allSites={state.sites}
            selectedDate={state.selectedDate}
            selectedStarId={state.selectedStarId}
            moonVolkanMode={state.moonVolkanMode}
            showLightDomes={state.showLightDomes}
            showDir8Overlay={state.showDir8Overlay}
            currentMinuteIdx={currentMinuteIdx}
            lang={lang}
            onChangeSite={(id) => setState((prev) => ({ ...prev, activeSiteId: id }))}
            onChangeDate={(selectedDate) => setState((prev) => ({ ...prev, selectedDate }))}
            onChangeStar={(selectedStarId) => setState((prev) => ({ ...prev, selectedStarId }))}
            onChangeCoords={handleChangeCoords}
            onSelectPresetDeg={handleSelectPresetDeg}
            onToggleMoonVolkanMode={() => setState((prev) => ({ ...prev, moonVolkanMode: !prev.moonVolkanMode }))}
            onToggleLightDomes={() => setState((prev) => ({ ...prev, showLightDomes: !prev.showLightDomes }))}
            onToggleDir8Overlay={() => setState((prev) => ({ ...prev, showDir8Overlay: !prev.showDir8Overlay }))}
            onApplyScenario={handleApplyScenario}
            onChangeMinuteIdx={setCurrentMinuteIdx}
            onTransitionNotice={setToastMsg}
          />
        )}

        {state.activeTab === 'horizon' && (
          <HorizonEditorTab
            site={activeSite}
            allSites={state.sites}
            selectedDate={state.selectedDate}
            selectedStarId={state.selectedStarId}
            moonVolkanMode={state.moonVolkanMode}
            lang={lang}
            onChangeSite={(id) => setState((prev) => ({ ...prev, activeSiteId: id }))}
            onUpdateHorizon={handleUpdateHorizon}
          />
        )}

        {state.activeTab === 'comparison' && (
          <SiteComparisonTab
            sites={state.sites}
            selectedDate={state.selectedDate}
            selectedStarId={state.selectedStarId}
            moonVolkanMode={state.moonVolkanMode}
            sqmSessions={state.sqmSessions}
            rotationPlan={state.rotationPlan}
            lang={lang}
            onUpdateSite={handleUpdateSite}
            onAddSqmSession={handleAddSqmSession}
            onRemoveSqmSession={handleRemoveSqmSession}
            onUpdateRotationPlan={handleUpdateRotationPlan}
          />
        )}

        {state.activeTab === 'validation' && (
          <ValidationTab
            sites={state.sites}
            selectedDate={state.selectedDate}
            selectedStarId={state.selectedStarId}
            moonVolkanMode={state.moonVolkanMode}
            observerLogs={state.observerLogs}
            discussion={state.discussion}
            lang={lang}
            onAddLog={handleAddObserverLog}
            onRemoveLog={handleRemoveObserverLog}
            onUpdateDiscussion={handleUpdateDiscussion}
          />
        )}

        {state.activeTab === 'jury' && (
          <JurySummaryTab
            activeSite={activeSite}
            selectedDate={state.selectedDate}
            selectedStarId={state.selectedStarId}
            moonVolkanMode={state.moonVolkanMode}
            cardLanguage={state.cardLanguage}
            lang={lang}
            onChangeCardLanguage={(cardLanguage) => setState((prev) => ({ ...prev, cardLanguage }))}
            onPrint={handleTriggerPrint}
          />
        )}

        {state.activeTab === 'export' && (
          <Ek1ExportTab
            state={state}
            lang={lang}
            onUpdateEk1Meta={handleUpdateEk1Meta}
            onReplaceState={(next) => setState(next)}
            onPrint={handleTriggerPrint}
          />
        )}
      </main>

      {guideOpen && <GuideModal lang={lang} onClose={() => setGuideOpen(false)} />}

      {toastMsg && (
        <div
          role="status"
          className="no-print fixed bottom-4 right-4 z-50 max-w-sm px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-[2px] text-xs font-mono text-[var(--text-primary)]"
        >
          {toastMsg}
        </div>
      )}

      <footer className="no-print border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] mt-4">
        <div className="max-w-[1440px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span>
            {isEn
              ? 'Kula’s Volcanic Horizon · TÜBİTAK 2204-A Geography / Astronomy and Astrophysics'
              : 'Kula’nın Volkanik Ufku · TÜBİTAK 2204-A Coğrafya / Astronomi ve Astrofizik'}
          </span>
          <span>
            {isEn
              ? 'Client-side computation · Data saved in local storage'
              : 'Tarayıcı tabanlı hesap · Veriler yerel depoda saklanır'}
          </span>
        </div>
      </footer>
    </div>
  );
}
