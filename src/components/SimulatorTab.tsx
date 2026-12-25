import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BRIGHT_STARS,
  getAzimuthDirectionEn,
  getAzimuthDirectionTr,
  scanNight,
} from '../lib/astronomy';
import { createDefaultHorizon } from '../data/defaults';
import { formatDateDisplay, getSiteLocalized, Lang } from '../lib/i18n';
import {
  CloudForecastState,
  ObservationSite,
  SiteId,
} from '../types/kula';
import { AltitudeChartSVG } from './AltitudeChartSVG';
import { NightTimelineSVG } from './NightTimelineSVG';
import { SkyMapSVG } from './SkyMapSVG';

interface SimulatorTabProps {
  site: ObservationSite;
  allSites: Record<SiteId, ObservationSite>;
  selectedDate: string;
  selectedStarId: string;
  moonVolkanMode: boolean;
  showLightDomes: boolean;
  showDir8Overlay: boolean;
  currentMinuteIdx: number;
  lang: Lang;
  onChangeSite: (id: SiteId) => void;
  onChangeDate: (date: string) => void;
  onChangeStar: (starId: string) => void;
  onChangeCoords: (siteId: SiteId, lat: number, lon: number, elev: number | null) => void;
  onSelectPresetDeg: (deg: number) => void;
  onToggleMoonVolkanMode: () => void;
  onToggleLightDomes: () => void;
  onToggleDir8Overlay: () => void;
  onApplyScenario: (date: string, starId: string, presetDeg: number, minuteIdx: number) => void;
  onChangeMinuteIdx: (idx: number) => void;
  onTransitionNotice: (msg: string) => void;
}

export const SimulatorTab: React.FC<SimulatorTabProps> = ({
  site,
  allSites,
  selectedDate,
  selectedStarId,
  moonVolkanMode,
  showLightDomes,
  showDir8Overlay,
  currentMinuteIdx,
  lang,
  onChangeSite,
  onChangeDate,
  onChangeStar,
  onChangeCoords,
  onSelectPresetDeg,
  onToggleMoonVolkanMode,
  onToggleLightDomes,
  onToggleDir8Overlay,
  onApplyScenario,
  onChangeMinuteIdx,
  onTransitionNotice,
}) => {
  const isEn = lang === 'en';
  const unit = isEn ? 'min' : 'dk';
  const tz = isEn ? 'TRT' : 'TSİ';
  const siteLoc = getSiteLocalized(site, lang);

  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 5 | 20>(5);
  const [cloud, setCloud] = useState<CloudForecastState>({
    loading: false,
    error: null,
    fetchedAt: null,
    hourly: [],
    selectedHourCloud: null,
    dateMatched: false,
  });

  const targetStar = useMemo(
    () => BRIGHT_STARS.find((s) => s.id === selectedStarId) ?? BRIGHT_STARS[0],
    [selectedStarId]
  );

  const scan = useMemo(
    () =>
      scanNight(
        selectedDate,
        site.latitude,
        site.longitude,
        targetStar,
        site.horizon,
        moonVolkanMode
      ),
    [selectedDate, site.latitude, site.longitude, targetStar, site.horizon, moonVolkanMode]
  );

  const refScans = useMemo(() => {
    const r0 = scanNight(selectedDate, site.latitude, site.longitude, targetStar, createDefaultHorizon(0), moonVolkanMode);
    const r5 = scanNight(selectedDate, site.latitude, site.longitude, targetStar, createDefaultHorizon(5), moonVolkanMode);
    const r15 = scanNight(selectedDate, site.latitude, site.longitude, targetStar, createDefaultHorizon(15), moonVolkanMode);
    return { r0, r5, r15 };
  }, [selectedDate, site.latitude, site.longitude, targetStar, moonVolkanMode]);

  const currentSample = scan.samples[currentMinuteIdx] ?? scan.samples[180];
  const prevVisibleRef = useRef<boolean | null>(null);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      onChangeMinuteIdx(currentMinuteIdx + speed >= 839 ? 0 : currentMinuteIdx + speed);
    }, 120);
    return () => window.clearInterval(timer);
  }, [playing, speed, currentMinuteIdx, onChangeMinuteIdx]);

  useEffect(() => {
    if (prevVisibleRef.current === null) {
      prevVisibleRef.current = currentSample.visibleLocal;
      return;
    }
    if (!prevVisibleRef.current && currentSample.visibleLocal) {
      onTransitionNotice(
        isEn
          ? `${currentSample.timeStr} TRT · ${targetStar.name} cleared the horizon obstacle (${currentSample.starAlt.toFixed(1)}°).`
          : `${currentSample.timeStr} TSİ · ${targetStar.name} ufuk engelini aştı (${currentSample.starAlt.toFixed(1)}°).`
      );
    } else if (prevVisibleRef.current && !currentSample.visibleLocal && playing) {
      onTransitionNotice(
        isEn
          ? `${currentSample.timeStr} TRT · ${targetStar.name} exited the observing window.`
          : `${currentSample.timeStr} TSİ · ${targetStar.name} uygun gözlem aralığından çıktı.`
      );
    }
    prevVisibleRef.current = currentSample.visibleLocal;
  }, [currentSample.visibleLocal, currentSample.timeStr, currentSample.starAlt, targetStar.name, playing, isEn, onTransitionNotice]);

  const fetchCloudForecast = async () => {
    setCloud((c) => ({ ...c, loading: true, error: null }));
    try {
      const nextDay = new Date(`${selectedDate}T12:00:00Z`);
      nextDay.setUTCDate(nextDay.getUTCDate() + 1);
      const endDateStr = nextDay.toISOString().slice(0, 10);
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${site.latitude.toFixed(5)}&longitude=${site.longitude.toFixed(5)}&hourly=cloud_cover&timezone=Europe%2FIstanbul&start_date=${selectedDate}&end_date=${endDateStr}`;
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status === 400) {
          throw new Error(
            isEn
              ? 'Date is outside the forecast range (~16 days).'
              : 'Tarih tahmin aralığı (yaklaşık 16 gün) dışındadır.'
          );
        }
        throw new Error(
          isEn
            ? `No response from service (HTTP ${res.status}).`
            : `Servisten yanıt alınamadı (HTTP ${res.status}).`
        );
      }
      const data = await res.json();
      const times: string[] = data?.hourly?.time ?? [];
      const covers: number[] = data?.hourly?.cloud_cover ?? [];
      if (times.length === 0) {
        throw new Error(
          isEn
            ? 'No cloud-cover data found for this date.'
            : 'Bu tarih için bulut örtüsü verisi bulunamadı.'
        );
      }
      const hourly = times
        .map((t, i) => ({
          timeIso: t,
          timeTsiLabel: t.slice(11, 16),
          cloudCover: covers[i] ?? 0,
        }))
        .filter((h) => {
          const isEvening = h.timeIso.startsWith(selectedDate) && Number(h.timeTsiLabel.slice(0, 2)) >= 18;
          const isMorning = h.timeIso.startsWith(endDateStr) && Number(h.timeTsiLabel.slice(0, 2)) <= 8;
          return isEvening || isMorning;
        });
      const hr = `${currentSample.timeStr.slice(0, 2)}:00`;
      const matched = hourly.find((h) => h.timeTsiLabel === hr);
      setCloud({
        loading: false,
        error: null,
        fetchedAt: new Date().toLocaleTimeString(isEn ? 'en-GB' : 'tr-TR', { hour: '2-digit', minute: '2-digit' }),
        hourly,
        selectedHourCloud: matched ? matched.cloudCover : hourly[0]?.cloudCover ?? null,
        dateMatched: Boolean(matched),
      });
    } catch (err) {
      setCloud({
        loading: false,
        error: err instanceof Error ? err.message : isEn ? 'Connection failed.' : 'Bağlantı kurulamadı.',
        fetchedAt: null,
        hourly: [],
        selectedHourCloud: null,
        dateMatched: false,
      });
    }
  };

  const currentCloudPct = useMemo(() => {
    if (cloud.hourly.length === 0) return null;
    const hr = `${currentSample.timeStr.slice(0, 2)}:00`;
    return cloud.hourly.find((h) => h.timeTsiLabel === hr)?.cloudCover ?? null;
  }, [cloud.hourly, currentSample.timeStr]);

  const diffDeg = currentSample.starAlt - currentSample.obstacleAlt;
  const activeModeLabel =
    site.horizon.mode === 'preset'
      ? isEn ? `Preset ${site.horizon.presetDeg}°` : `Sabit ${site.horizon.presetDeg}°`
      : site.horizon.mode === 'dir8'
        ? isEn ? '8-dir profile' : '8 yön profili'
        : isEn ? '72-pt (5°)' : '72 nokta (5°)';

  const shortStatus = currentSample.visibleLocal
    ? isEn ? `Visible (+${diffDeg.toFixed(1)}°)` : `Uygun (+${diffDeg.toFixed(1)}°)`
    : !currentSample.isDarkSun
      ? isEn ? `Sun > −18° (${currentSample.sunAlt.toFixed(1)}°)` : `Güneş > −18° (${currentSample.sunAlt.toFixed(1)}°)`
      : !moonVolkanMode && !currentSample.isDarkMoon
        ? isEn ? `Moon > −2° (${currentSample.moonAlt.toFixed(1)}°)` : `Ay > −2° (${currentSample.moonAlt.toFixed(1)}°)`
        : currentSample.starAlt <= 0
          ? isEn ? `Below horizon (${currentSample.starAlt.toFixed(1)}°)` : `Ufuk altında (${currentSample.starAlt.toFixed(1)}°)`
          : isEn ? `Blocked (${diffDeg.toFixed(1)}°)` : `Engel altında (${diffDeg.toFixed(1)}°)`;

  const isCustomProfile = site.horizon.mode !== 'preset';
  const isStandardPreset =
    site.horizon.mode === 'preset' &&
    (site.horizon.presetDeg === 0 || site.horizon.presetDeg === 5 || site.horizon.presetDeg === 15);

  const comparisonRows = [
    { key: '0', label: isEn ? '0° Flat horizon' : '0° Düz ufuk', s: refScans.r0, active: site.horizon.mode === 'preset' && site.horizon.presetDeg === 0 },
    { key: '5', label: isEn ? '5° Low obstacle' : '5° Alçak engel', s: refScans.r5, active: site.horizon.mode === 'preset' && site.horizon.presetDeg === 5 },
    { key: '15', label: isEn ? '15° High obstacle' : '15° Yüksek engel', s: refScans.r15, active: site.horizon.mode === 'preset' && site.horizon.presetDeg === 15 },
    ...(isCustomProfile || !isStandardPreset
      ? [{ key: 'act', label: isEn ? `Active (${activeModeLabel})` : `Aktif (${activeModeLabel})`, s: scan, active: true }]
      : []),
  ];

  return (
    <div className="bg-[var(--panel-bg)] border border-[var(--border-hairline)] rounded-[2px] flex flex-col min-[960px]:flex-row">
      {/* SOL SABİT PARAMETRE PANELİ */}
      <aside className="min-[960px]:w-[270px] shrink-0 border-b min-[960px]:border-b-0 min-[960px]:border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
        {/* Nokta Seçici */}
        <div className="px-3 py-2.5 border-b border-[var(--border-hairline)]">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
            {isEn ? 'Observation site' : 'Gözlem noktası'}
          </div>
          <div className="grid grid-cols-3 border border-[var(--border-hairline)] rounded-[2px] bg-[var(--panel-bg)]">
            {(['A', 'B', 'C'] as SiteId[]).map((id, i) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeSite(id)}
                className={`py-1 text-xs font-mono font-medium transition-colors ${
                  i > 0 ? 'border-l border-[var(--border-hairline)]' : ''
                } ${
                  site.id === id
                    ? 'bg-[var(--bg-surface-alt)] text-[var(--accent-astro)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                title={getSiteLocalized(allSites[id], lang).name}
              >
                {id}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[10.5px] text-[var(--text-muted)] leading-snug">
            {isEn
              ? 'A defaults to Kula center; not a Divlit station.'
              : 'A varsayılan Kula merkezi; Divlit istasyonu değildir.'}
          </p>
        </div>

        {/* Hızlı Senaryolar */}
        <div className="px-3 py-2.5 border-b border-[var(--border-hairline)]">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
            {isEn ? 'Quick scenarios' : 'Hızlı senaryolar'}
          </div>
          <div className="grid grid-cols-3 gap-1">
            {[
              { date: '2027-01-02', label: formatDateDisplay('2027-01-02', lang, 'short'), deg: 15 },
              { date: '2026-12-31', label: formatDateDisplay('2026-12-31', lang, 'short'), deg: site.horizon.presetDeg },
              { date: '2027-01-03', label: formatDateDisplay('2027-01-03', lang, 'short'), deg: site.horizon.presetDeg },
            ].map((sc) => (
              <button
                key={sc.date}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  onApplyScenario(sc.date, 'sirius', sc.deg, 180);
                }}
                className={`px-1 py-1 text-[10px] font-mono border rounded-[2px] whitespace-nowrap transition-colors ${
                  selectedDate === sc.date
                    ? 'border-[var(--accent-astro)] bg-[var(--accent-astro-soft)] text-[var(--accent-astro)] font-semibold'
                    : 'border-[var(--border-hairline)] bg-[var(--panel-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tarih, Yıldız ve Koordinatlar */}
        <div className="px-3 py-2.5 border-b border-[var(--border-hairline)] space-y-2">
          <div>
            <label htmlFor="sim-date" className="block text-[11px] font-medium text-[var(--text-secondary)] mb-0.5">
              {isEn ? 'Evening date (TRT)' : 'Akşam tarihi (TSİ)'}
            </label>
            <input
              id="sim-date"
              type="date"
              value={selectedDate}
              onChange={(e) => onChangeDate(e.target.value)}
              className="tech-input w-full px-2 py-1 text-xs font-mono"
            />
          </div>

          <div>
            <label htmlFor="sim-star" className="block text-[11px] font-medium text-[var(--text-secondary)] mb-0.5">
              {isEn ? 'Target star (25 bright)' : 'Hedef yıldız (25 parlak)'}
            </label>
            <select
              id="sim-star"
              value={selectedStarId}
              onChange={(e) => onChangeStar(e.target.value)}
              className="tech-input w-full px-2 py-1 text-xs"
            >
              {BRIGHT_STARS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.mag.toFixed(2)} mag)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label htmlFor="sim-lat" className="block text-[11px] font-medium text-[var(--text-secondary)] mb-0.5">
                {isEn ? 'Latitude (°N)' : 'Enlem (°K)'}
              </label>
              <input
                id="sim-lat"
                type="number"
                step="0.0001"
                value={site.latitude}
                onChange={(e) =>
                  onChangeCoords(site.id, parseFloat(e.target.value) || 0, site.longitude, site.elevationM)
                }
                className="tech-input w-full px-2 py-1 text-xs font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="sim-lon" className="block text-[11px] font-medium text-[var(--text-secondary)] mb-0.5">
                {isEn ? 'Longitude (°E)' : 'Boylam (°D)'}
              </label>
              <input
                id="sim-lon"
                type="number"
                step="0.0001"
                value={site.longitude}
                onChange={(e) =>
                  onChangeCoords(site.id, site.latitude, parseFloat(e.target.value) || 0, site.elevationM)
                }
                className="tech-input w-full px-2 py-1 text-xs font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sim-elev" className="block text-[11px] font-medium text-[var(--text-secondary)] mb-0.5">
              {isEn ? 'Elevation (m)' : 'Rakım (m)'}
            </label>
            <input
              id="sim-elev"
              type="number"
              placeholder={isEn ? 'Unmeasured' : 'Ölçülmedi'}
              value={site.elevationM ?? ''}
              onChange={(e) =>
                onChangeCoords(
                  site.id,
                  site.latitude,
                  site.longitude,
                  e.target.value === '' ? null : parseFloat(e.target.value)
                )
              }
              className="tech-input w-full px-2 py-1 text-xs font-mono tabular-nums"
            />
          </div>
        </div>

        {/* Sabit Engel Senaryosu */}
        <div className="px-3 py-2.5 border-b border-[var(--border-hairline)]">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
            {isEn ? 'Preset obstacle scenario' : 'Sabit engel senaryosu'}
          </div>
          <div className="grid grid-cols-3 border border-[var(--border-hairline)] rounded-[2px] bg-[var(--panel-bg)]">
            {[0, 5, 15].map((deg, i) => (
              <button
                key={deg}
                type="button"
                onClick={() => onSelectPresetDeg(deg)}
                className={`py-1 text-xs font-mono tabular-nums transition-colors ${
                  i > 0 ? 'border-l border-[var(--border-hairline)]' : ''
                } ${
                  site.horizon.mode === 'preset' && site.horizon.presetDeg === deg
                    ? 'bg-[var(--accent-horizon-soft)] text-[var(--accent-horizon)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {deg}°
              </button>
            ))}
          </div>
        </div>

        {/* Görünüm Seçenekleri */}
        <div className="px-3 py-2 border-b border-[var(--border-hairline)] space-y-1.5">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
            {isEn ? 'Display layers' : 'Görünüm seçenekleri'}
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={showLightDomes}
              onChange={onToggleLightDomes}
              className="accent-[var(--accent-light)] w-3.5 h-3.5"
            />
            {isEn ? 'Light-direction arcs' : 'Işık yönü yayları'}
          </label>
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={showDir8Overlay}
              onChange={onToggleDir8Overlay}
              className="accent-[var(--accent-astro)] w-3.5 h-3.5"
            />
            {isEn ? '8-dir guide overlay' : '8 yön kılavuzu'}
          </label>
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={moonVolkanMode}
              onChange={onToggleMoonVolkanMode}
              className="accent-[var(--accent-astro)] w-3.5 h-3.5"
            />
            {isEn ? 'Moon & Volcano mode' : 'Ay & Volkan modu'}
          </label>
        </div>

        {/* Anlık Konum Tablosu */}
        <div className="px-3 py-2 border-b border-[var(--border-hairline)]">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
            {isEn ? `Instant position (${targetStar.name})` : `Anlık konum (${targetStar.name})`}
          </div>
          <table className="w-full text-[11px] border-collapse">
            <tbody className="divide-y divide-[var(--border-hairline)]">
              <tr>
                <td className="py-0.5 pr-2 text-[var(--text-secondary)] w-24">{isEn ? 'Time (TRT)' : 'Saat (TSİ)'}</td>
                <td className="py-0.5 font-mono tabular-nums text-[var(--text-primary)] font-semibold">
                  {currentSample.timeStr}{currentSample.isNextDay ? (isEn ? ' (+1d)' : ' (+1g)') : ''}
                </td>
              </tr>
              <tr>
                <td className="py-0.5 pr-2 text-[var(--text-secondary)]">{isEn ? 'Star alt.' : 'Yıldız yük.'}</td>
                <td className="py-0.5 font-mono tabular-nums text-[var(--accent-astro)] font-semibold">
                  {currentSample.starAlt.toFixed(1)}°
                </td>
              </tr>
              <tr>
                <td className="py-0.5 pr-2 text-[var(--text-secondary)]">{isEn ? 'Azimuth' : 'Azimut'}</td>
                <td className="py-0.5 font-mono tabular-nums text-[var(--text-primary)]">
                  {currentSample.starAz.toFixed(1)}° ({isEn ? getAzimuthDirectionEn(currentSample.starAz) : getAzimuthDirectionTr(currentSample.starAz)})
                </td>
              </tr>
              <tr>
                <td className="py-0.5 pr-2 text-[var(--text-secondary)]">{isEn ? 'Obstacle' : 'Ufuk engeli'}</td>
                <td className="py-0.5 font-mono tabular-nums text-[var(--accent-horizon)] font-medium">
                  {currentSample.obstacleAlt.toFixed(1)}°
                </td>
              </tr>
              <tr>
                <td className="py-0.5 pr-2 text-[var(--text-secondary)]">{isEn ? 'Clearance' : 'Fark'}</td>
                <td
                  className={`py-0.5 font-mono tabular-nums font-semibold ${
                    diffDeg > 0 ? 'text-[var(--accent-valid)]' : 'text-[var(--accent-loss)]'
                  }`}
                >
                  {diffDeg >= 0 ? '+' : ''}{diffDeg.toFixed(1)}°
                </td>
              </tr>
              <tr>
                <td className="py-0.5 pr-2 text-[var(--text-secondary)]">{isEn ? 'Sun alt.' : 'Güneş yük.'}</td>
                <td className="py-0.5 font-mono tabular-nums text-[var(--text-primary)]">
                  {currentSample.sunAlt.toFixed(1)}°
                </td>
              </tr>
              <tr>
                <td className="py-0.5 pr-2 text-[var(--text-secondary)]">{isEn ? 'Moon alt/phase' : 'Ay yük./evre'}</td>
                <td className="py-0.5 font-mono tabular-nums text-[var(--text-primary)]">
                  {currentSample.moonAlt.toFixed(1)}° / {isEn ? `${Math.round(currentSample.moonIllum * 100)}%` : `%${Math.round(currentSample.moonIllum * 100)}`}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Bulut Örtüsü (Open-Meteo) */}
        <div className="px-3 py-2.5">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">
              {isEn ? 'Cloud cover (Open-Meteo)' : 'Bulut örtüsü (Open-Meteo)'}
            </span>
            <button
              type="button"
              onClick={fetchCloudForecast}
              disabled={cloud.loading}
              className="shrink-0 px-2.5 py-0.5 text-[11px] font-medium border border-[var(--border-hairline)] rounded-[2px] bg-[var(--panel-bg)] text-[var(--text-primary)] hover:border-[var(--accent-astro)] disabled:opacity-50"
            >
              {cloud.loading ? (isEn ? 'Loading' : 'Bekliyor') : isEn ? 'Query' : 'Sorgula'}
            </button>
          </div>
          <p className="text-[10.5px] text-[var(--text-muted)] leading-snug">
            {cloud.error
              ? cloud.error
              : cloud.hourly.length > 0
                ? isEn
                  ? `${currentSample.timeStr.slice(0, 2)}:00 cloud cover: ${currentCloudPct ?? '—'}% (not subtracted).`
                  : `${currentSample.timeStr.slice(0, 2)}:00 bulut örtüsü: %${currentCloudPct ?? '—'} (süreden düşülmez).`
                : isEn
                  ? 'Fetches hourly forecast for near dates; not subtracted.'
                  : 'Yakın tarihlerde saatlik veri getirilir; süreden düşülmez.'}
          </p>
        </div>
      </aside>

      {/* SAĞ ANA GÖRÜNÜM ALANI */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="grid grid-cols-1 min-[960px]:grid-cols-12 border-b border-[var(--border-hairline)]">
          {/* Sol: Şekil 1 */}
          <div className="min-[960px]:col-span-6 p-3.5 border-b min-[960px]:border-b-0 min-[960px]:border-r border-[var(--border-hairline)]">
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <h2 className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                {isEn ? 'Fig. 1. Polar sky and local horizon projection' : 'Şekil 1. Polar gökyüzü ve yerel ufuk projeksiyonu'}
              </h2>
              <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] shrink-0">
                {currentSample.timeStr} {tz}
              </span>
            </div>
            <SkyMapSVG
              lat={site.latitude}
              lon={site.longitude}
              currentSample={currentSample}
              samples={scan.samples}
              targetStar={targetStar}
              horizon={site.horizon}
              showLightDomes={showLightDomes}
              showDir8Overlay={showDir8Overlay}
              moonVolkanMode={moonVolkanMode}
              lang={lang}
              onSelectStar={onChangeStar}
            />
          </div>

          {/* Sağ: Tablo 1 + 4 Gösterge + Şekil 2 + Oynatıcı */}
          <div className="min-[960px]:col-span-6 p-3.5 flex flex-col gap-3.5">
            <div>
              <h2 className="text-[12.5px] font-semibold text-[var(--text-primary)] mb-1.5">
                {isEn ? 'Table 1. Horizon scenario comparison (TRT)' : 'Tablo 1. Ufuk senaryosu karşılaştırması (TSİ)'}
              </h2>
              <table className="w-full text-xs border-collapse border border-[var(--border-hairline)]">
                <thead>
                  <tr className="bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-b border-[var(--border-hairline)]">
                    <th className="py-1.5 px-2 text-left font-semibold">{isEn ? 'Scenario' : 'Senaryo'}</th>
                    <th className="py-1.5 px-2 text-right font-semibold w-14">{isEn ? 'First' : 'İlk'}</th>
                    <th className="py-1.5 px-2 text-right font-semibold w-14">{isEn ? 'Last' : 'Son'}</th>
                    <th className="py-1.5 px-2 text-right font-semibold w-20">{isEn ? 'Win. (min)' : 'Süre (dk)'}</th>
                    <th className="py-1.5 px-2 text-right font-semibold w-20">{isEn ? 'Loss (min)' : 'Kayıp (dk)'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] font-mono tabular-nums">
                  {comparisonRows.map((row) => (
                    <tr
                      key={row.key}
                      className={row.active ? 'bg-[var(--bg-surface-alt)] font-semibold' : ''}
                    >
                      <td className="py-1.5 px-2 font-sans text-[var(--text-primary)]">
                        {row.label}
                      </td>
                      <td className="py-1.5 px-2 text-right text-[var(--text-primary)]">
                        {row.s.localFirst ?? '—'}
                      </td>
                      <td className="py-1.5 px-2 text-right text-[var(--text-primary)]">
                        {row.s.localLast ?? '—'}
                      </td>
                      <td className="py-1.5 px-2 text-right text-[var(--accent-valid)]">
                        {row.s.localMinutes}
                      </td>
                      <td className="py-1.5 px-2 text-right text-[var(--accent-loss)]">
                        {row.s.lostMinutes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-1 text-[10.5px] text-[var(--text-muted)]">
                {isEn
                  ? 'Source: J2000 star catalog and approximate Sun/Moon model. 1 min step.'
                  : 'Kaynak: J2000 yıldız kataloğu ve yaklaşık Güneş/Ay modeli. 1 dk adım.'}
              </p>
            </div>

            {/* 4 Düz Sayısal Gösterge Şeridi */}
            <div className="grid grid-cols-4 border-y border-[var(--border-hairline)] py-2 divide-x divide-[var(--border-hairline)]">
              <div className="pr-2">
                <div className="text-[10.5px] text-[var(--text-muted)]">{isEn ? 'First Visible' : 'İlk Uygun'}</div>
                <div className="text-[18px] font-mono tabular-nums font-semibold text-[var(--text-primary)] mt-0.5 leading-tight">
                  {scan.localFirst ?? '—'}
                </div>
              </div>
              <div className="px-2.5">
                <div className="text-[10.5px] text-[var(--text-muted)]">{isEn ? 'Last Visible' : 'Son Uygun'}</div>
                <div className="text-[18px] font-mono tabular-nums font-semibold text-[var(--text-primary)] mt-0.5 leading-tight">
                  {scan.localLast ?? '—'}
                </div>
              </div>
              <div className="px-2.5">
                <div className="text-[10.5px] text-[var(--text-muted)]">{isEn ? 'Window' : 'Uygun Süre'}</div>
                <div className="text-[18px] font-mono tabular-nums font-semibold text-[var(--accent-valid)] mt-0.5 leading-tight">
                  {scan.localMinutes} <span className="text-[11px] font-normal text-[var(--text-muted)]">{unit}</span>
                </div>
              </div>
              <div className="pl-2.5">
                <div className="text-[10.5px] text-[var(--text-muted)]">{isEn ? 'Lost Time' : 'Kayıp Süre'}</div>
                <div className="text-[18px] font-mono tabular-nums font-semibold text-[var(--accent-loss)] mt-0.5 leading-tight">
                  {scan.lostMinutes} <span className="text-[11px] font-normal text-[var(--text-muted)]">{unit}</span>
                </div>
              </div>
            </div>

            {/* Şekil 2 */}
            <div>
              <h2 className="text-[12.5px] font-semibold text-[var(--text-primary)] mb-1.5">
                {isEn ? 'Fig. 2. Night observation timeline (18:00–08:00)' : 'Şekil 2. Gece gözlem zaman çizelgesi (18:00–08:00)'}
              </h2>
              <NightTimelineSVG
                samples={scan.samples}
                currentIndex={currentMinuteIdx}
                lostMinutes={scan.lostMinutes}
                moonVolkanMode={moonVolkanMode}
                lang={lang}
                onSelectIndex={(idx) => {
                  setPlaying(false);
                  onChangeMinuteIdx(idx);
                }}
              />
            </div>

            {/* Kompakt Zaman Kontrolü */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="px-3 py-1 text-xs font-medium border border-[var(--accent-astro)] rounded-[2px] bg-[var(--accent-astro-soft)] text-[var(--accent-astro)] hover:opacity-90"
                >
                  {playing ? (isEn ? 'Pause' : 'Durdur') : isEn ? 'Play' : 'Oynat'}
                </button>
                <div className="inline-flex border border-[var(--border-hairline)] rounded-[2px]">
                  {([1, 5, 20] as const).map((s, i) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeed(s)}
                      className={`px-2 py-1 text-[11px] font-mono ${
                        i > 0 ? 'border-l border-[var(--border-hairline)]' : ''
                      } ${
                        speed === s
                          ? 'bg-[var(--bg-surface-alt)] text-[var(--text-primary)] font-semibold'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    onChangeMinuteIdx(180);
                  }}
                  className="px-2 py-1 text-[11px] font-medium border border-[var(--border-hairline)] rounded-[2px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {isEn ? 'Reset to 21:00' : '21:00’e dön'}
                </button>
                <span className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
                  {currentSample.timeStr} {tz} · {shortStatus}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10.5px] font-mono text-[var(--text-muted)] w-10">18:00</span>
                <input
                  type="range"
                  min={0}
                  max={839}
                  value={currentMinuteIdx}
                  onChange={(e) => {
                    setPlaying(false);
                    onChangeMinuteIdx(Number(e.target.value));
                  }}
                  aria-label={isEn ? 'Night time slider' : 'Gece zaman kaydırıcısı'}
                  className="tech-slider flex-1"
                />
                <span className="text-[10.5px] font-mono text-[var(--text-muted)] w-10 text-right">08:00</span>
              </div>
            </div>

            <div className="p-2.5 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] rounded-[2px] text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {moonVolkanMode
                ? isEn
                  ? 'Moon & Volcano mode active: Moon ≤ −2° filter is disabled. Compare daytime basalt flows and scoria cones at Divlit with lunar maria and impact craters.'
                  : 'Ay & Volkan modu etkin: Ay ≤ −2° filtresi kapatıldı. Gündüz Divlit’teki bazalt akıntıları ve cüruf konileri ile akşam Ay’ın koyu lav düzlükleri ve çarpma kraterleri karşılaştırmalı olarak incelenebilir.'
                : isEn
                  ? 'Moon filter active (Moon ≤ −2°): this −2° margin accounts for angular uncertainty in the simplified ecliptic lunar model.'
                  : 'Ay filtresi etkin (Ay ≤ −2°): Bu −2° payı, basitleştirilmiş ekliptik Ay hesabındaki açısal belirsizlik için uygulanır.'}
            </div>
          </div>
        </div>

        {/* Alt Satır: Şekil 3 */}
        <div className="p-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
            <h2 className="text-[12.5px] font-semibold text-[var(--text-primary)]">
              {isEn ? 'Fig. 3. Altitude–time curve (18:00–08:00 TRT)' : 'Şekil 3. Yükseklik–zaman eğrisi (18:00–08:00 TSİ)'}
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
              {siteLoc.code} · {formatDateDisplay(selectedDate, lang, 'long')} · {targetStar.name} · {isEn ? '21:00 alt' : '21:00 yüksekliği'}: {scan.at2100 ? `${scan.at2100.starAlt.toFixed(1)}°` : '—'}
            </span>
          </div>
          <AltitudeChartSVG
            samples={scan.samples}
            scan={scan}
            currentIndex={currentMinuteIdx}
            targetStar={targetStar}
            moonVolkanMode={moonVolkanMode}
            lang={lang}
            onSelectIndex={(idx) => {
              setPlaying(false);
              onChangeMinuteIdx(idx);
            }}
          />
        </div>
      </div>
    </div>
  );
};
