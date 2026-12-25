import React, { useMemo, useRef, useState } from 'react';
import { BRIGHT_STARS, CARDINAL_8_KEYS, median, scanNight } from '../lib/astronomy';
import { buildFullCsv, clearAppState, downloadTextFile, siteHasFieldData } from '../lib/storage';
import { createDefaultHorizon, createInitialAppState } from '../data/defaults';
import {
  formatCoords,
  formatDateDisplay,
  getCardinalShort,
  getPermissionLabel,
  getSiteLocalized,
  Lang,
} from '../lib/i18n';
import { AppState, Ek1Meta } from '../types/kula';

interface Ek1ExportTabProps {
  state: AppState;
  lang: Lang;
  onUpdateEk1Meta: (meta: Ek1Meta) => void;
  onReplaceState: (next: AppState) => void;
  onPrint: () => void;
}

export const Ek1ExportTab: React.FC<Ek1ExportTabProps> = ({
  state,
  lang,
  onUpdateEk1Meta,
  onReplaceState,
  onPrint,
}) => {
  const isEn = lang === 'en';
  const unit = isEn ? 'min' : 'dk';
  const tz = isEn ? 'TRT' : 'TSİ';

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const site = state.sites[state.activeSiteId];
  const loc = getSiteLocalized(site, lang);
  const star = useMemo(() => BRIGHT_STARS.find((s) => s.id === state.selectedStarId) ?? BRIGHT_STARS[0], [state.selectedStarId]);

  const flatScan = useMemo(
    () => scanNight(state.selectedDate, site.latitude, site.longitude, star, createDefaultHorizon(0), state.moonVolkanMode),
    [state.selectedDate, site.latitude, site.longitude, star, state.moonVolkanMode]
  );

  const localScan = useMemo(
    () => scanNight(state.selectedDate, site.latitude, site.longitude, star, site.horizon, state.moonVolkanMode),
    [state.selectedDate, site.latitude, site.longitude, star, site.horizon, state.moonVolkanMode]
  );

  const latestSqm = useMemo(() => {
    const matches = state.sqmSessions.filter((s) => s.siteId === state.activeSiteId);
    return matches[matches.length - 1] ?? null;
  }, [state.sqmSessions, state.activeSiteId]);

  const sqmStats = useMemo(() => {
    if (!latestSqm) return { valid: [], med: null, min: null, max: null };
    const valid = latestSqm.readings.filter((r): r is number => r !== null);
    return {
      valid,
      med: median(valid),
      min: valid.length ? Math.min(...valid) : null,
      max: valid.length ? Math.max(...valid) : null,
    };
  }, [latestSqm]);

  const latestObs = useMemo(() => {
    const matches = state.observerLogs.filter((l) => l.siteId === state.activeSiteId);
    return matches[matches.length - 1] ?? null;
  }, [state.observerLogs, state.activeSiteId]);

  const isField = siteHasFieldData(state, site.id);
  const permLabel = getPermissionLabel(site.accessPermission, lang);
  const formattedDate = formatDateDisplay(state.selectedDate, lang, 'numeric');

  const handleExportCsv = () => {
    const csv = buildFullCsv(state, lang);
    downloadTextFile(csv, `KulaUfku_Data_${state.selectedDate}.csv`, 'text/csv;charset=utf-8;');
    setStatusMsg(
      isEn
        ? 'CSV file downloaded (UTF-8 BOM). Unmeasured fields were left blank.'
        : 'CSV dosyası indirildi (UTF-8 BOM). Ölçülmeyen alanlar boş bırakıldı.'
    );
  };

  const handleExportJson = () => {
    downloadTextFile(JSON.stringify(state, null, 2), `KulaUfku_Backup_${state.selectedDate}.json`, 'application/json');
    setStatusMsg(isEn ? 'JSON backup downloaded.' : 'JSON yedeği indirildi.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (!parsed.sites?.A || !parsed.sites?.B || !parsed.sites?.C) {
          throw new Error('Invalid file structure.');
        }
        onReplaceState(parsed);
        setStatusMsg(isEn ? 'JSON backup restored.' : 'JSON yedeği geri yüklendi.');
      } catch {
        setStatusMsg(
          isEn
            ? 'Could not read JSON file. Please select a valid backup.'
            : 'JSON dosyası okunamadı. Geçerli bir KulaUfku yedeği seçin.'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetAll = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    clearAppState();
    onReplaceState(createInitialAppState());
    setConfirmReset(false);
    setStatusMsg(
      isEn
        ? 'Local data cleared and reset to the default model scenario.'
        : 'Yerel veriler sıfırlandı ve varsayılan model senaryosuna dönüldü.'
    );
  };

  const lightStr = site.horizon.lightSources.map((ls) => `${ls.azimuth}° ${ls.type}`).join(', ');
  const dir8Line = CARDINAL_8_KEYS.map(
    (k) =>
      `${getCardinalShort(k, lang)}: ${
        site.horizon.mode === 'preset' ? `${site.horizon.presetDeg}°*` : `${site.horizon.dir8[k].toFixed(1)}°`
      }`
  ).join('  |  ');

  return (
    <div className="space-y-4">
      {/* Dışa aktarma araç çubuğu */}
      <section className="no-print bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
            {isEn ? 'Export, backup, and PDF report appendix' : 'Dışa aktarma, yedekleme ve PDF rapor eki'}
          </h2>
          <span className="text-[11px] text-[var(--text-muted)]">
            {isEn
              ? 'Unmeasured fields stay blank in exports; no zeros or fabricated values.'
              : 'Ölçülmeyen alanlar dışa aktarımda boş bırakılır; 0 veya sahte değer yazılmaz.'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-1.5 text-xs font-medium border border-[var(--accent-valid)] rounded-[2px] bg-[var(--accent-valid-soft)] text-[var(--accent-valid)]"
          >
            {isEn ? 'Download CSV (Excel, UTF-8 BOM)' : 'CSV İndir (Excel, UTF-8 BOM)'}
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3 py-1.5 text-xs font-medium border border-[var(--accent-astro)] rounded-[2px] bg-[var(--accent-astro-soft)] text-[var(--accent-astro)]"
          >
            {isEn ? 'Export JSON Backup' : 'JSON Yedekle'}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 text-xs font-medium border border-[var(--border-hairline)] rounded-[2px] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
          >
            {isEn ? 'Restore JSON' : 'JSON Geri Yükle'}
          </button>
          <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleImportJson} className="hidden" />
          <button
            type="button"
            onClick={onPrint}
            className="px-3 py-1.5 text-xs font-medium border border-[var(--accent-horizon)] rounded-[2px] bg-[var(--accent-horizon-soft)] text-[var(--accent-horizon)]"
          >
            {isEn ? 'Print Appendices (PDF)' : 'Ekler PDF İçin Yazdır'}
          </button>

          {confirmReset ? (
            <div className="inline-flex items-center gap-2 ml-auto">
              <span className="text-xs text-[var(--accent-loss)]">
                {isEn ? 'Delete all local records?' : 'Tüm kayıtlar silinsin mi?'}
              </span>
              <button type="button" onClick={handleResetAll} className="px-2.5 py-1 text-xs border border-[var(--accent-loss)] bg-[var(--accent-loss)] text-white rounded-[2px]">
                {isEn ? 'Confirm' : 'Onayla'}
              </button>
              <button type="button" onClick={() => setConfirmReset(false)} className="px-2 py-1 text-xs border border-[var(--border-hairline)] rounded-[2px] text-[var(--text-secondary)]">
                {isEn ? 'Cancel' : 'Vazgeç'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleResetAll}
              className="px-3 py-1.5 text-xs border border-[var(--border-hairline)] rounded-[2px] text-[var(--accent-loss)] hover:border-[var(--accent-loss)] ml-auto"
            >
              {isEn ? 'Reset data' : 'Verileri sıfırla'}
            </button>
          )}
        </div>

        {statusMsg && (
          <p className="text-xs text-[var(--text-secondary)] border-t border-[var(--border-hairline)] pt-2">
            {statusMsg}
          </p>
        )}
      </section>

      {/* Ek 1 Ekran Formu */}
      <section className="no-print bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {isEn
                ? `Appendix 1 / Observation field form (${loc.code} — ${loc.name})`
                : `Ek 1 / Gözlem kayıt formu (${loc.code} — ${loc.name})`}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {isEn
                ? 'Use one copy per site per observation night. Leave unmeasured fields blank.'
                : 'Aynı noktada her gözlem gecesi için bir kopya kullanılır. Ölçülmeyen alanlar boş bırakılır.'}
            </p>
          </div>
          <span className="text-[11px] font-mono text-[var(--text-secondary)]">
            {isEn ? 'Status:' : 'Durum:'}{' '}
            {isField ? (isEn ? 'Field data' : 'Saha verisi') : isEn ? 'Model scenario' : 'Model senaryosu'}
          </span>
        </div>

        <table className="w-full text-xs border-collapse border border-[var(--border-hairline)]">
          <tbody>
            <tr>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)] w-[22%]">{isEn ? 'Site code' : 'Nokta kodu'}</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono w-[28%]">{loc.code} — {loc.shortName}</td>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)] w-[22%]">{isEn ? `Date (${tz})` : `Tarih (${tz})`}</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono w-[28%]">{formattedDate}</td>
            </tr>
            <tr>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Night access permit' : 'Gece erişim izni'}</td>
              <td className="border border-[var(--border-hairline)] p-2">{permLabel}</td>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Elevation (m)' : 'Rakım (m)'}</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono tabular-nums">{site.elevationM ?? ''}</td>
            </tr>
            <tr>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Latitude / Longitude' : 'Enlem / Boylam'}</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono tabular-nums" colSpan={3}>
                {formatCoords(site.latitude, site.longitude, lang, 6)}
              </td>
            </tr>
            <tr>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Blocking landform' : 'Ufku kapatan yer şekli'}</td>
              <td className="border border-[var(--border-hairline)] p-2" colSpan={3}>{site.horizon.blockingLandformNote || ''}</td>
            </tr>
            <tr>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Nearest lighting' : 'En yakın aydınlatma'}</td>
              <td className="border border-[var(--border-hairline)] p-2" colSpan={3}>{lightStr || ''}</td>
            </tr>
            <tr>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? '8-dir horizon (°)' : '8 yön ufuk (°)'}</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono tabular-nums" colSpan={3}>
                {dir8Line}
                {site.horizon.mode === 'preset' && (
                  <span className="block text-[10px] font-sans text-[var(--text-muted)] mt-1">
                    {isEn
                      ? '* Preset model angle; not measured in the field.'
                      : '* Model senaryosu sabit açısıdır; arazide ölçülmemiştir.'}
                  </span>
                )}
              </td>
            </tr>
            <tr>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? `Time (${tz}) / Cloudiness` : `Saat (${tz}) / Bulutluluk`}</td>
              <td className="border border-[var(--border-hairline)] p-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono">{latestSqm?.timeTsi || '—'}</span>
                  <span className="text-[var(--text-muted)]">/</span>
                  <input
                    type="text"
                    placeholder={isEn ? 'Cloudiness' : 'Bulutluluk'}
                    value={latestSqm?.cloudiness || state.ek1Meta.cloudinessLabel}
                    onChange={(e) => onUpdateEk1Meta({ ...state.ek1Meta, cloudinessLabel: e.target.value })}
                    className="tech-input px-2 py-0.5 text-xs flex-1"
                  />
                </div>
              </td>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Moon altitude (21:00)' : 'Ay yüksekliği (21:00)'}</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono tabular-nums">
                {localScan.at2100 ? `${localScan.at2100.moonAlt.toFixed(1)}°` : '—'}
              </td>
            </tr>
            <tr>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Meter code' : 'Ölçer kodu'}</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono">{latestSqm?.meterCode || site.meterCode || ''}</td>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">5 SQM-L (mag/arcsec²)</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono tabular-nums">
                {sqmStats.valid.length ? sqmStats.valid.map((v) => v.toFixed(2)).join(', ') : ''}
              </td>
            </tr>
            <tr>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Median / Min / Max' : 'Ortanca / Min / Max'}</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono tabular-nums">
                {sqmStats.med !== null ? `${sqmStats.med.toFixed(2)} / ${sqmStats.min?.toFixed(2)} / ${sqmStats.max?.toFixed(2)}` : ''}
              </td>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Star / Flat / Local' : 'Yıldız / Düz / Yerel'}</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono tabular-nums">
                {star.name} / {flatScan.localFirst ?? ''} / {localScan.localFirst ?? ''}
              </td>
            </tr>
            <tr>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Observer 1 / 2' : 'Gözlemci 1 / 2'}</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono tabular-nums">
                {latestObs ? (latestObs.notVisible ? (isEn ? 'Not visible' : 'Görülmedi') : `${latestObs.observer1Time || ''} / ${latestObs.observer2Time || ''}`) : ''}
              </td>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Photo code' : 'Fotoğraf kodu'}</td>
              <td className="border border-[var(--border-hairline)] p-2 font-mono">{latestObs?.photoCode || state.ek1Meta.photoCode || ''}</td>
            </tr>
            <tr>
              <td className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 font-medium text-[var(--text-secondary)]">{isEn ? 'Haze, glare, notes' : 'Sis, far, parlama notu'}</td>
              <td className="border border-[var(--border-hairline)] p-2" colSpan={3}>
                <textarea
                  rows={2}
                  value={state.ek1Meta.glareNotes}
                  onChange={(e) => onUpdateEk1Meta({ ...state.ek1Meta, glareNotes: e.target.value })}
                  placeholder={isEn ? 'Environmental effects during observation.' : 'Gözlem sırasında oluşan çevresel etkiler.'}
                  className="w-full bg-transparent text-xs focus:outline-none placeholder:text-[var(--text-muted)]"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Yazdırma Rapor Eki */}
      <div className="print-only bg-white text-[#14181d] font-sans">
        <div className="border-b-2 border-[#a33a1d] pb-2.5 mb-4 flex justify-between items-end">
          <div>
            <div className="text-[11px] font-medium text-[#52606d]">
              {isEn
                ? 'TÜBİTAK 2204-A · Geography / Astronomy and Astrophysics'
                : 'TÜBİTAK 2204-A · Coğrafya / Astronomi ve Astrofizik'}
            </div>
            <h1 className="text-lg font-bold text-[#14181d]">
              {isEn
                ? 'Kula’s Volcanic Horizon — Appendix 1 & 2 Report Sheet'
                : 'Kula’nın Volkanik Ufku — Ek 1 ve Ek 2 Rapor Eki'}
            </h1>
          </div>
          <div className="text-right text-[11px] font-mono text-[#52606d]">
            <div>
              {isEn ? 'Status:' : 'Durum:'}{' '}
              {isField ? (isEn ? 'FIELD DATA' : 'SAHA VERİSİ') : isEn ? 'MODEL SCENARIO' : 'MODEL SENARYOSU'}
            </div>
            <div>{isEn ? `Date: ${formattedDate} (${tz})` : `Tarih: ${formattedDate} (${tz})`}</div>
          </div>
        </div>

        <h2 className="text-sm font-bold text-[#14181d] mb-1.5">
          {isEn ? `Appendix 1 / Observation form (${loc.code} — ${loc.name})` : `Ek 1 / Gözlem kayıt formu (${loc.code} — ${loc.name})`}
        </h2>
        <p className="text-[11px] text-[#52606d] mb-2.5">
          {isEn
            ? 'Use one copy per site per observation night. Leave unmeasured fields blank.'
            : 'Aynı noktada her gözlem gecesi için bir kopya kullanılır. Ölçülmeyen alanlar boş bırakılır.'}
        </p>

        <table className="w-full border-collapse text-[11px] mb-5">
          <tbody>
            <tr>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7] w-[22%]">{isEn ? 'Site code' : 'Nokta kodu'}</td>
              <td className="border border-[#9aa5b1] p-1.5 w-[28%]">{loc.code}</td>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7] w-[22%]">{isEn ? 'Night access permit' : 'Gece erişim izni'}</td>
              <td className="border border-[#9aa5b1] p-1.5 w-[28%]">{permLabel}</td>
            </tr>
            <tr>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7]">{isEn ? 'Latitude / Longitude' : 'Enlem / Boylam'}</td>
              <td className="border border-[#9aa5b1] p-1.5 font-mono">{formatCoords(site.latitude, site.longitude, lang, 6)}</td>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7]">{isEn ? 'Elevation (m)' : 'Rakım (m)'}</td>
              <td className="border border-[#9aa5b1] p-1.5 font-mono">{site.elevationM ?? ''}</td>
            </tr>
            <tr>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7]">{isEn ? 'Blocking landform' : 'Ufku kapatan yer şekli'}</td>
              <td className="border border-[#9aa5b1] p-1.5" colSpan={3}>{site.horizon.blockingLandformNote || ''}</td>
            </tr>
            <tr>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7]">{isEn ? 'Nearest lighting' : 'En yakın aydınlatma'}</td>
              <td className="border border-[#9aa5b1] p-1.5" colSpan={3}>{lightStr || ''}</td>
            </tr>
            <tr>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7]">{isEn ? '8-dir horizon (°)' : '8 yön ufuk (°)'}</td>
              <td className="border border-[#9aa5b1] p-1.5 font-mono" colSpan={3}>
                {dir8Line}
              </td>
            </tr>
            <tr>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7]">{isEn ? '5 SQM-L readings' : 'SQM-L 5 okuma'}</td>
              <td className="border border-[#9aa5b1] p-1.5 font-mono" colSpan={3}>
                {sqmStats.valid.length ? sqmStats.valid.map((v) => v.toFixed(2)).join(' , ') : ''}
              </td>
            </tr>
            <tr>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7]">{isEn ? 'Median / Min / Max' : 'Ortanca / Min / Max'}</td>
              <td className="border border-[#9aa5b1] p-1.5 font-mono">
                {sqmStats.med !== null ? `${sqmStats.med.toFixed(2)} / ${sqmStats.min?.toFixed(2)} / ${sqmStats.max?.toFixed(2)}` : ''}
              </td>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7]">{isEn ? 'Meter code' : 'Ölçer kodu'}</td>
              <td className="border border-[#9aa5b1] p-1.5 font-mono">{latestSqm?.meterCode || site.meterCode || ''}</td>
            </tr>
            <tr>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7]">{isEn ? 'Star / Flat / Local' : 'Yıldız / Düz / Yerel'}</td>
              <td className="border border-[#9aa5b1] p-1.5 font-mono">{star.name} / {flatScan.localFirst ?? ''} / {localScan.localFirst ?? ''}</td>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7]">{isEn ? 'Observer 1 / 2' : 'Gözlemci 1 / 2'}</td>
              <td className="border border-[#9aa5b1] p-1.5 font-mono">
                {latestObs ? (latestObs.notVisible ? (isEn ? 'Not visible' : 'Görülmedi') : `${latestObs.observer1Time || ''} / ${latestObs.observer2Time || ''}`) : ''}
              </td>
            </tr>
            <tr>
              <td className="border border-[#9aa5b1] p-1.5 font-semibold bg-[#f4f5f7]">{isEn ? 'Haze / glare / notes' : 'Sis / far / notlar'}</td>
              <td className="border border-[#9aa5b1] p-1.5" colSpan={3}>{state.ek1Meta.glareNotes || ''}</td>
            </tr>
          </tbody>
        </table>

        <div className="print-avoid-break border-t border-[#cfd6de] pt-3">
          <h2 className="text-sm font-bold text-[#14181d] mb-1.5">{isEn ? 'Appendix 2 / Calculation summary' : 'Ek 2 / Hesap özeti'}</h2>
          <p className="text-[11px] text-[#52606d] leading-relaxed mb-2.5">
            {isEn
              ? `For ${loc.code}, ${formatDateDisplay(state.selectedDate, lang, 'long')}, ${star.name}: scan covers 18:00–08:00 TRT in 840 1-minute steps (Sun ≤ −18°, Moon ≤ −2°).`
              : `${loc.code}, ${formatDateDisplay(state.selectedDate, lang, 'long')}, ${star.name} için tarama 18:00–08:00 TSİ aralığında 1 dakikalık 840 adımda yürütülmüştür (Güneş ≤ −18°, Ay ≤ −2°).`}
          </p>
          <table className="w-full border-collapse text-[11px] font-mono">
            <thead>
              <tr className="bg-[#f4f5f7]">
                <th className="border border-[#9aa5b1] p-1.5 text-left font-sans">{isEn ? 'Scenario' : 'Senaryo'}</th>
                <th className="border border-[#9aa5b1] p-1.5 text-right">{isEn ? 'First' : 'İlk saat'}</th>
                <th className="border border-[#9aa5b1] p-1.5 text-right">{isEn ? 'Last' : 'Son saat'}</th>
                <th className="border border-[#9aa5b1] p-1.5 text-right">{isEn ? `Window (${unit})` : `Uygun (${unit})`}</th>
                <th className="border border-[#9aa5b1] p-1.5 text-right">{isEn ? `Loss (${unit})` : `Kayıp (${unit})`}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-[#9aa5b1] p-1.5 font-sans">{isEn ? 'Flat horizon (0°)' : 'Düz ufuk (0°)'}</td>
                <td className="border border-[#9aa5b1] p-1.5 text-right">{flatScan.localFirst ?? '—'}</td>
                <td className="border border-[#9aa5b1] p-1.5 text-right">{flatScan.localLast ?? '—'}</td>
                <td className="border border-[#9aa5b1] p-1.5 text-right">{flatScan.localMinutes}</td>
                <td className="border border-[#9aa5b1] p-1.5 text-right">0</td>
              </tr>
              <tr>
                <td className="border border-[#9aa5b1] p-1.5 font-sans">{isEn ? 'Active local horizon' : 'Aktif yerel ufuk'}</td>
                <td className="border border-[#9aa5b1] p-1.5 text-right">{localScan.localFirst ?? '—'}</td>
                <td className="border border-[#9aa5b1] p-1.5 text-right">{localScan.localLast ?? '—'}</td>
                <td className="border border-[#9aa5b1] p-1.5 text-right">{localScan.localMinutes}</td>
                <td className="border border-[#9aa5b1] p-1.5 text-right font-bold text-[#a33a1d]">
                  {localScan.lostMinutes} ({isEn ? `${localScan.lostPercent.toFixed(1)}%` : `%${localScan.lostPercent.toFixed(1)}`})
                </td>
              </tr>
            </tbody>
          </table>
          <p className="text-[10px] text-[#687786] mt-2">
            {isEn
              ? 'Note: Does not claim 1-minute absolute accuracy due to atmospheric refraction, true horizon geometry, and approximate lunar position.'
              : 'Not: Atmosfer kırılması, gerçek ufuk ve yaklaşık Ay konumu nedeniyle 1 dakikalık mutlak doğruluk iddiası taşımaz.'}
          </p>
        </div>
      </div>
    </div>
  );
};
