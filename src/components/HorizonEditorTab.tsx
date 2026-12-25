import React, { useMemo, useState } from 'react';
import {
  BRIGHT_STARS,
  CARDINAL_8_KEYS,
  interpolateDir72,
  interpolateDir8,
  scanNight,
} from '../lib/astronomy';
import {
  formatDateDisplay,
  getCardinalLabelLong,
  getObstacleTypeLabel,
  getSiteLocalized,
  Lang,
} from '../lib/i18n';
import {
  Cardinal8Key,
  HorizonMode,
  HorizonProfile,
  LightSource,
  ObservationSite,
  ObstacleType,
  SiteId,
} from '../types/kula';
import { HorizonProfileChartSVG } from './HorizonProfileChartSVG';

interface HorizonEditorTabProps {
  site: ObservationSite;
  allSites: Record<SiteId, ObservationSite>;
  selectedDate: string;
  selectedStarId: string;
  moonVolkanMode: boolean;
  lang: Lang;
  onChangeSite: (id: SiteId) => void;
  onUpdateHorizon: (siteId: SiteId, horizon: HorizonProfile) => void;
}

const OBSTACLE_KEYS: ObstacleType[] = ['volkan', 'agac', 'yapi', 'acik'];

export const HorizonEditorTab: React.FC<HorizonEditorTabProps> = ({
  site,
  allSites,
  selectedDate,
  selectedStarId,
  moonVolkanMode,
  lang,
  onChangeSite,
  onUpdateHorizon,
}) => {
  const isEn = lang === 'en';
  const unit = isEn ? 'min' : 'dk';

  const [csvText, setCsvText] = useState('');
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);
  const [newLightAz, setNewLightAz] = useState('225');
  const [newLightSpread, setNewLightSpread] = useState('22');
  const [newLightIntensity, setNewLightIntensity] = useState<'low' | 'medium' | 'high'>('medium');
  const [newLightType, setNewLightType] = useState('');
  const [newLightDesc, setNewLightDesc] = useState('');

  const horizon = site.horizon;
  const targetStar = useMemo(
    () => BRIGHT_STARS.find((s) => s.id === selectedStarId) ?? BRIGHT_STARS[0],
    [selectedStarId]
  );

  const scan = useMemo(
    () => scanNight(selectedDate, site.latitude, site.longitude, targetStar, horizon, moonVolkanMode),
    [selectedDate, site.latitude, site.longitude, targetStar, horizon, moonVolkanMode]
  );

  const diffStats = useMemo(() => {
    let maxDegDiff = 0;
    let maxDiffAz = 0;
    for (let az = 0; az < 360; az += 5) {
      const d = Math.abs(interpolateDir8(az, horizon.dir8) - interpolateDir72(az, horizon.dir72));
      if (d > maxDegDiff) {
        maxDegDiff = d;
        maxDiffAz = az;
      }
    }
    return {
      maxDegDiff,
      maxDiffAz,
      minDiff: scan.dir8Minutes - scan.dir72Minutes,
    };
  }, [horizon, scan.dir8Minutes, scan.dir72Minutes]);

  const setMode = (mode: HorizonMode) => onUpdateHorizon(site.id, { ...horizon, mode });
  const handlePreset = (deg: number) => onUpdateHorizon(site.id, { ...horizon, mode: 'preset', presetDeg: deg });

  const handleDir8Change = (key: Cardinal8Key, val: number) => {
    const clamped = Math.max(0, Math.min(89, Number.isNaN(val) ? 0 : val));
    onUpdateHorizon(site.id, {
      ...horizon,
      mode: 'dir8',
      isFieldMeasured: true,
      dir8: { ...horizon.dir8, [key]: clamped },
    });
  };

  const handleDir8Type = (key: Cardinal8Key, type: ObstacleType) => {
    onUpdateHorizon(site.id, { ...horizon, dir8Types: { ...horizon.dir8Types, [key]: type } });
  };

  const handleDir72Change = (idx: number, raw: string) => {
    const next = [...horizon.dir72];
    const parsed = raw === '' ? null : Math.max(0, Math.min(89, parseFloat(raw)));
    next[idx] = { ...next[idx], altitude: parsed !== null && Number.isNaN(parsed) ? null : parsed };
    onUpdateHorizon(site.id, {
      ...horizon,
      mode: 'dir72',
      isFieldMeasured: next.some((p) => p.altitude !== null),
      dir72: next,
    });
  };

  const handleDir72Type = (idx: number, type: ObstacleType) => {
    const next = [...horizon.dir72];
    next[idx] = { ...next[idx], obstacleType: type };
    onUpdateHorizon(site.id, { ...horizon, dir72: next });
  };

  const copyDir8To72 = () => {
    const next = horizon.dir72.map((pt) => ({
      ...pt,
      altitude: Number(interpolateDir8(pt.azimuth, horizon.dir8).toFixed(1)),
    }));
    onUpdateHorizon(site.id, { ...horizon, dir72: next, isFieldMeasured: true });
    setCsvFeedback(
      isEn
        ? '8-dir linearly interpolated values copied to 72 points.'
        : '8 yön doğrusal ara değerleri 72 noktaya kopyalandı.'
    );
  };

  const handleImportCsv = () => {
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) {
      setCsvFeedback(isEn ? 'No lines found to paste.' : 'Yapıştırılacak satır bulunamadı.');
      return;
    }
    const next = [...horizon.dir72];
    let updated = 0;
    const typeMap: Record<string, ObstacleType> = {
      volkan: 'volkan',
      koni: 'volkan',
      cone: 'volkan',
      'volcanic cone': 'volkan',
      'volkan konisi': 'volkan',
      agac: 'agac',
      ağaç: 'agac',
      tree: 'agac',
      yapi: 'yapi',
      yapı: 'yapi',
      bina: 'yapi',
      building: 'yapi',
      acik: 'acik',
      açık: 'acik',
      open: 'acik',
      'open horizon': 'acik',
      'açık ufuk': 'acik',
    };
    lines.forEach((line) => {
      const parts = line.split(/[,;\t]/).map((p) => p.trim());
      if (parts.length < 2) return;
      const az = parseFloat(parts[0].replace(',', '.'));
      const alt = parseFloat(parts[1].replace(',', '.'));
      if (Number.isNaN(az) || Number.isNaN(alt)) return;
      const idx = Math.round(((az % 360) + 360) % 360 / 5) % 72;
      const rawType = (parts[2] ?? '').toLowerCase();
      next[idx] = {
        azimuth: idx * 5,
        altitude: Math.max(0, Math.min(89, alt)),
        obstacleType: typeMap[rawType] ?? next[idx].obstacleType,
      };
      updated++;
    });
    if (updated === 0) {
      setCsvFeedback(
        isEn
          ? 'Could not parse valid rows. Format: azimuth,altitude,type'
          : 'Geçerli satır ayrıştırılamadı. Format: açı,yükseklik,engel_türü'
      );
      return;
    }
    onUpdateHorizon(site.id, { ...horizon, mode: 'dir72', isFieldMeasured: true, dir72: next });
    setCsvFeedback(
      isEn ? `Imported ${updated} measurement points (5° step).` : `${updated} adet 5° ölçüm noktası aktarıldı.`
    );
  };

  const handleAddLightSource = () => {
    const az = Math.max(0, Math.min(359, parseFloat(newLightAz) || 0));
    const spread = Math.max(5, Math.min(90, parseFloat(newLightSpread) || 20));
    const entry: LightSource = {
      id: `ls-${Date.now()}`,
      azimuth: az,
      spread,
      intensity: newLightIntensity,
      type: newLightType.trim() || (isEn ? 'Settlement light' : 'Yerleşim ışığı'),
      description: newLightDesc.trim(),
    };
    onUpdateHorizon(site.id, { ...horizon, lightSources: [...horizon.lightSources, entry] });
    setNewLightType('');
    setNewLightDesc('');
  };

  const handleRemoveLightSource = (id: string) => {
    onUpdateHorizon(site.id, { ...horizon, lightSources: horizon.lightSources.filter((ls) => ls.id !== id) });
  };

  return (
    <div className="space-y-4">
      {/* Araç Çubuğu */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
            {isEn ? 'Active site:' : 'Aktif nokta:'}
          </span>
          <div className="inline-flex border border-[var(--border-hairline)] rounded-[2px]">
            {(['A', 'B', 'C'] as SiteId[]).map((id, i) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeSite(id)}
                className={`px-3 py-1 text-xs transition-colors ${i > 0 ? 'border-l border-[var(--border-hairline)]' : ''} ${
                  site.id === id
                    ? 'bg-[var(--bg-surface-alt)] text-[var(--accent-astro)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {id}: {getSiteLocalized(allSites[id], lang).shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="inline-flex border border-[var(--border-hairline)] rounded-[2px]">
          {[
            { id: 'preset' as HorizonMode, label: isEn ? 'Mode A: Preset' : 'Mod A: Sabit Senaryo' },
            { id: 'dir8' as HorizonMode, label: isEn ? 'Mode B: 8-Dir' : 'Mod B: 8 Yön' },
            { id: 'dir72' as HorizonMode, label: isEn ? 'Mode C: 72-Pt (5°)' : 'Mod C: 72 Nokta (5°)' },
          ].map((m, i) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`px-3 py-1 text-xs whitespace-nowrap transition-colors ${i > 0 ? 'border-l border-[var(--border-hairline)]' : ''} ${
                horizon.mode === m.id
                  ? 'bg-[var(--accent-horizon-soft)] text-[var(--accent-horizon)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </section>

      {/* Mod A */}
      {horizon.mode === 'preset' && (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-3">
          <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
            {isEn ? 'Mode A. Preset uniform horizon scenario' : 'Mod A. Sabit ufuk senaryosu'}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] max-w-2xl">
            {isEn
              ? 'Assumes a uniform obstacle height in all directions for comparison. These values are not real field measurements.'
              : 'Tüm yönlerde tek tip engel yüksekliği kabul edilerek karşılaştırma yapılır. Bu değerler gerçek saha ölçümü değildir.'}
          </p>
          <div className="inline-flex border border-[var(--border-hairline)] rounded-[2px]">
            {[0, 5, 15].map((deg, i) => (
              <button
                key={deg}
                type="button"
                onClick={() => handlePreset(deg)}
                className={`px-5 py-2.5 text-left transition-colors ${i > 0 ? 'border-l border-[var(--border-hairline)]' : ''} ${
                  horizon.presetDeg === deg
                    ? 'bg-[var(--accent-horizon-soft)] text-[var(--accent-horizon)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="text-sm font-mono tabular-nums font-semibold">{deg}°</div>
                <div className="text-[10.5px] text-[var(--text-muted)]">
                  {deg === 0
                    ? isEn ? 'Flat horizon' : 'Düz ufuk'
                    : deg === 5
                      ? isEn ? 'Low obstacle' : 'Alçak engel'
                      : isEn ? 'High obstacle' : 'Yüksek engel'}
                </div>
              </button>
            ))}
          </div>
          <div className="text-xs font-mono tabular-nums text-[var(--text-secondary)] pt-2 border-t border-[var(--border-hairline)]">
            {targetStar.name} ({formatDateDisplay(selectedDate, lang, 'long')}):{' '}
            {isEn ? 'Window' : 'Uygun'} {scan.localMinutes} {unit} · {isEn ? 'First' : 'İlk'} {scan.localFirst ?? '—'} · {isEn ? 'Loss' : 'Kayıp'} {scan.lostMinutes} {unit}
          </div>
        </section>
      )}

      {/* Mod B */}
      {horizon.mode === 'dir8' && (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
                {isEn ? 'Mode B. 8-direction profile (linear interpolation)' : 'Mod B. 8 yön profili (doğrusal ara değer)'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {isEn
                  ? 'Intermediate azimuths are linearly interpolated between entered cardinal and ordinal angles.'
                  : 'Ana ve ara yön açıları girildiğinde aradaki yönler doğrusal interpolasyon ile hesaplanır.'}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={horizon.isFieldMeasured}
                onChange={(e) => onUpdateHorizon(site.id, { ...horizon, isFieldMeasured: e.target.checked })}
                className="accent-[var(--accent-valid)] w-3.5 h-3.5"
              />
              {isEn ? 'Mark as field measurement' : 'Saha ölçümü olarak işaretle'}
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-[var(--border-hairline)] rounded-[2px] divide-y md:divide-y-0 md:gap-px bg-[var(--border-hairline)]">
            {CARDINAL_8_KEYS.map((k) => (
              <div key={k} className="p-3 bg-[var(--bg-surface)] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-primary)]">{getCardinalLabelLong(k, lang)}</span>
                  <span className="font-mono tabular-nums font-semibold text-[var(--accent-horizon)]">
                    {horizon.dir8[k].toFixed(1)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={45}
                  step={0.5}
                  value={horizon.dir8[k]}
                  onChange={(e) => handleDir8Change(k, parseFloat(e.target.value))}
                  className="tech-slider tech-slider-rust w-full"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={89}
                    step={0.5}
                    value={horizon.dir8[k]}
                    onChange={(e) => handleDir8Change(k, parseFloat(e.target.value))}
                    className="tech-input px-2 py-1 text-xs font-mono tabular-nums"
                  />
                  <select
                    value={horizon.dir8Types[k]}
                    onChange={(e) => handleDir8Type(k, e.target.value as ObstacleType)}
                    className="tech-input px-1.5 py-1 text-[11px]"
                  >
                    {OBSTACLE_KEYS.map((t) => (
                      <option key={t} value={t}>
                        {getObstacleTypeLabel(t, lang)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Mod C */}
      {horizon.mode === 'dir72' && (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
                {isEn ? 'Mode C. Detailed 5° field profile (72 points, 0°–355°)' : 'Mod C. 5° detaylı saha profili (72 nokta, 0°–355°)'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {isEn
                  ? 'Enter one measurement every 5° to capture narrow volcanic cones between cardinal directions. Blank cells default to 0°.'
                  : 'İki ana yön arasında kalan dar bir volkan konisini yakalamak için her 5°’de bir ölçüm girilir. Boş hücreler 0° kabul edilir.'}
              </p>
            </div>
            <button
              type="button"
              onClick={copyDir8To72}
              className="px-2.5 py-1 text-xs border border-[var(--border-hairline)] rounded-[2px] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-astro)]"
            >
              {isEn ? 'Copy 8-dir as template' : '8 yönü şablon olarak kopyala'}
            </button>
          </div>

          <div className="p-3 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-[2px] space-y-2">
            <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
              {isEn ? 'Bulk CSV paste (format: azimuth,altitude,obstacle_type)' : 'Toplu CSV yapıştırma (format: açı,yükseklik,engel_türü)'}
            </label>
            <textarea
              rows={3}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={'115,8.5,acik\n120,16.2,volkan\n125,14.0,volkan'}
              className="tech-input w-full px-2.5 py-1.5 text-xs font-mono"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleImportCsv}
                className="px-3 py-1 text-xs font-medium border border-[var(--accent-astro)] rounded-[2px] bg-[var(--accent-astro-soft)] text-[var(--accent-astro)]"
              >
                {isEn ? 'Import rows' : 'Satırları içe aktar'}
              </button>
              {csvFeedback && (
                <span className="text-xs text-[var(--text-secondary)]">{csvFeedback}</span>
              )}
            </div>
          </div>

          <div className="max-h-[380px] overflow-y-auto border border-[var(--border-hairline)] rounded-[2px]">
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                <tr>
                  <th className="py-1.5 px-3 text-left font-medium">{isEn ? 'Azimuth (°)' : 'Azimut (°)'}</th>
                  <th className="py-1.5 px-3 text-left font-medium">{isEn ? 'Altitude (°)' : 'Yükseklik (°)'}</th>
                  <th className="py-1.5 px-3 text-left font-medium">{isEn ? 'Obstacle type' : 'Engel türü'}</th>
                  <th className="py-1.5 px-3 text-right font-medium">{isEn ? '8-dir interp.' : '8 yön ara değer'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {horizon.dir72.map((pt, idx) => (
                  <tr key={pt.azimuth} className="hover:bg-[var(--bg-surface-alt)]">
                    <td className="py-1 px-3 font-mono tabular-nums text-[var(--text-primary)]">
                      {String(pt.azimuth).padStart(3, '0')}°
                    </td>
                    <td className="py-1 px-3">
                      <input
                        type="number"
                        min={0}
                        max={89}
                        step={0.5}
                        placeholder="—"
                        value={pt.altitude ?? ''}
                        onChange={(e) => handleDir72Change(idx, e.target.value)}
                        className="tech-input w-24 px-2 py-0.5 text-xs font-mono tabular-nums"
                      />
                    </td>
                    <td className="py-1 px-3">
                      <select
                        value={pt.obstacleType}
                        onChange={(e) => handleDir72Type(idx, e.target.value as ObstacleType)}
                        className="tech-input px-2 py-0.5 text-[11px]"
                      >
                        {OBSTACLE_KEYS.map((t) => (
                          <option key={t} value={t}>
                            {getObstacleTypeLabel(t, lang)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-1 px-3 text-right font-mono tabular-nums text-[var(--text-muted)]">
                      {interpolateDir8(pt.azimuth, horizon.dir8).toFixed(1)}°
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Şekil 4 */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
            {isEn
              ? 'Fig. 4. Comparison of 8-direction linear and 72-point (5°) profiles'
              : 'Şekil 4. 8 yön doğrusal ve 72 nokta (5°) profil karşılaştırması'}
          </h3>
          <div className="flex flex-wrap gap-4 text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
            <span>
              {isEn ? 'Max angle diff:' : 'Maks. açı farkı:'}{' '}
              <strong className="text-[var(--accent-horizon)]">{diffStats.maxDegDiff.toFixed(1)}° ({diffStats.maxDiffAz}°)</strong>
            </span>
            <span>
              {isEn ? 'Window diff (8−72):' : 'Süre farkı (8−72):'}{' '}
              <strong className="text-[var(--accent-astro)]">{diffStats.minDiff >= 0 ? `+${diffStats.minDiff}` : diffStats.minDiff} {unit}</strong>
            </span>
          </div>
        </div>
        <HorizonProfileChartSVG horizon={horizon} targetAzAt2100={scan.at2100?.starAz} lang={lang} />
      </section>

      {/* Aydınlatma yönü & perdeleme notu */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-3">
          <div>
            <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
              {isEn ? 'Nearest lighting / light-pollution directions' : 'En yakın aydınlatma / ışık kirliliği yönleri'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {isEn
                ? 'Entered directions are drawn as amber arcs on Figure 1.'
                : 'Girilen yönler Şekil 1 polar haritasında kehribar yay olarak çizilir.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">{isEn ? 'Azimuth (°)' : 'Azimut (°)'}</label>
              <input type="number" min={0} max={359} value={newLightAz} onChange={(e) => setNewLightAz(e.target.value)} className="tech-input w-full px-2 py-1 text-xs font-mono tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">{isEn ? 'Spread (±°)' : 'Yayılım (±°)'}</label>
              <input type="number" min={5} max={90} value={newLightSpread} onChange={(e) => setNewLightSpread(e.target.value)} className="tech-input w-full px-2 py-1 text-xs font-mono tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">{isEn ? 'Intensity' : 'Şiddet'}</label>
              <select value={newLightIntensity} onChange={(e) => setNewLightIntensity(e.target.value as 'low' | 'medium' | 'high')} className="tech-input w-full px-2 py-1 text-xs">
                <option value="low">{isEn ? 'Low' : 'Düşük'}</option>
                <option value="medium">{isEn ? 'Medium' : 'Orta'}</option>
                <option value="high">{isEn ? 'High' : 'Yüksek'}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input type="text" placeholder={isEn ? 'Light type (e.g. street lamp)' : 'Işık türü (ör. sokak armatürü)'} value={newLightType} onChange={(e) => setNewLightType(e.target.value)} className="tech-input px-2.5 py-1 text-xs" />
            <input type="text" placeholder={isEn ? 'Description (optional)' : 'Açıklama (isteğe bağlı)'} value={newLightDesc} onChange={(e) => setNewLightDesc(e.target.value)} className="tech-input px-2.5 py-1 text-xs" />
          </div>

          <button
            type="button"
            onClick={handleAddLightSource}
            className="px-3 py-1 text-xs font-medium border border-[var(--accent-light)] rounded-[2px] bg-[var(--accent-light-soft)] text-[var(--accent-light)]"
          >
            {isEn ? 'Add light direction' : 'Aydınlatma yönü ekle'}
          </button>

          {horizon.lightSources.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              {isEn ? 'No light direction entered yet.' : 'Henüz aydınlatma yönü girilmedi.'}
            </p>
          ) : (
            <table className="w-full text-xs border-collapse border-t border-[var(--border-hairline)]">
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {horizon.lightSources.map((ls) => (
                  <tr key={ls.id}>
                    <td className="py-1.5 font-mono tabular-nums text-[var(--accent-light)] w-24">
                      {ls.azimuth}° (±{ls.spread}°)
                    </td>
                    <td className="py-1.5 text-[var(--text-primary)]">
                      {ls.type}{ls.description ? ` · ${ls.description}` : ''}
                    </td>
                    <td className="py-1.5 text-right w-12">
                      <button
                        type="button"
                        onClick={() => handleRemoveLightSource(ls.id)}
                        className="text-[11px] text-[var(--accent-loss)] hover:underline"
                      >
                        {isEn ? 'Delete' : 'Sil'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-3">
          <div>
            <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
              {isEn ? 'Light shielding and landform notes' : 'Işık perdeleme ve yer şekli notu'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {isEn
                ? 'A volcanic cone may block a star in one direction while shielding settlement light from the opposite direction; record both separately.'
                : 'Bir volkan konisi bir yönde yıldızı kapatırken ters yöndeki yerleşim ışığını kısmen perdeleyebilir; iki etki ayrı kaydedilir.'}
            </p>
          </div>
          <div>
            <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
              {isEn ? 'Blocking landform and direction (exported to App. 1)' : 'Ufku kapatan yer şekli ve yönü (Ek 1 alanına aktarılır)'}
            </label>
            <input
              type="text"
              placeholder={isEn ? 'Not measured yet' : 'Henüz ölçülmedi'}
              value={horizon.blockingLandformNote}
              onChange={(e) => onUpdateHorizon(site.id, { ...horizon, blockingLandformNote: e.target.value })}
              className="tech-input w-full px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
              {isEn ? 'Topographic shielding note' : 'Coğrafi perdeleme yorumu'}
            </label>
            <textarea
              rows={4}
              placeholder={isEn ? 'Notes on shielding of opposite-side settlement light domes.' : 'Ters yöndeki yerleşim ışık kubbesinin perdeleme etkisine dair notlar.'}
              value={horizon.shieldingNote}
              onChange={(e) => onUpdateHorizon(site.id, { ...horizon, shieldingNote: e.target.value })}
              className="tech-input w-full px-2.5 py-1.5 text-xs"
            />
          </div>
        </section>
      </div>
    </div>
  );
};
