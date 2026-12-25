import React, { useMemo, useState } from 'react';
import { BRIGHT_STARS, median, scanNight } from '../lib/astronomy';
import { DARKSKY_PARK_REFERENCE_SQM } from '../data/defaults';
import {
  formatCoords,
  formatDateDisplay,
  getDarkfieldViirsRows,
  getPermissionLabel,
  getProfileBadge,
  getSiteLocalized,
  isDefaultKulaCoords,
  Lang,
} from '../lib/i18n';
import { ObservationSite, RotationNight, SiteId, SqmSession } from '../types/kula';

interface SiteComparisonTabProps {
  sites: Record<SiteId, ObservationSite>;
  selectedDate: string;
  selectedStarId: string;
  moonVolkanMode: boolean;
  sqmSessions: SqmSession[];
  rotationPlan: RotationNight[];
  lang: Lang;
  onUpdateSite: (site: ObservationSite) => void;
  onAddSqmSession: (session: SqmSession) => void;
  onRemoveSqmSession: (id: string) => void;
  onUpdateRotationPlan: (plan: RotationNight[]) => void;
}

const PERM_KEYS: ObservationSite['accessPermission'][] = ['izinsiz', 'izinli', 'beklemede', 'uygun-degil'];

export const SiteComparisonTab: React.FC<SiteComparisonTabProps> = ({
  sites,
  selectedDate,
  selectedStarId,
  moonVolkanMode,
  sqmSessions,
  rotationPlan,
  lang,
  onUpdateSite,
  onAddSqmSession,
  onRemoveSqmSession,
  onUpdateRotationPlan,
}) => {
  const isEn = lang === 'en';
  const unit = isEn ? 'min' : 'dk';

  const [newSiteId, setNewSiteId] = useState<SiteId>('A');
  const [newDate, setNewDate] = useState(selectedDate);
  const [newTime, setNewTime] = useState('22:00');
  const [newMeter, setNewMeter] = useState('');
  const [newCloud, setNewCloud] = useState('');
  const [newReadings, setNewReadings] = useState<string[]>(['', '', '', '', '']);
  const [newNotes, setNewNotes] = useState('');

  const targetStar = useMemo(
    () => BRIGHT_STARS.find((s) => s.id === selectedStarId) ?? BRIGHT_STARS[0],
    [selectedStarId]
  );

  const siteRows = useMemo(() => {
    return (['A', 'B', 'C'] as SiteId[]).map((id) => {
      const s = sites[id];
      const scan = scanNight(selectedDate, s.latitude, s.longitude, targetStar, s.horizon, moonVolkanMode);
      const allReadings = sqmSessions
        .filter((sq) => sq.siteId === id)
        .flatMap((sq) => sq.readings.filter((r): r is number => r !== null));
      const med = median(allReadings);
      return {
        site: s,
        scan,
        sqmMed: med,
        diff8vs72: s.horizon.dir72.some((p) => p.altitude !== null) ? scan.dir8Minutes - scan.dir72Minutes : null,
      };
    });
  }, [sites, selectedDate, targetStar, moonVolkanMode, sqmSessions]);

  const anyDefaultCoords = siteRows.some((r) => isDefaultKulaCoords(r.site.latitude, r.site.longitude));
  const darkfieldRows = getDarkfieldViirsRows(lang);

  const handleSaveSqm = () => {
    const parsedReadings = newReadings.map((r) => {
      const t = r.trim().replace(',', '.');
      if (t === '') return null;
      const num = parseFloat(t);
      return Number.isNaN(num) ? null : num;
    });
    if (!parsedReadings.some((r) => r !== null)) return;
    onAddSqmSession({
      id: `sqm-${Date.now()}`,
      siteId: newSiteId,
      date: newDate,
      timeTsi: newTime,
      meterCode: newMeter.trim(),
      cloudiness: newCloud.trim(),
      readings: parsedReadings,
      notes: newNotes.trim(),
    });
    setNewReadings(['', '', '', '', '']);
    setNewNotes('');
  };

  const toggleRotationCheck = (nightIdx: number, id: SiteId) => {
    const next = rotationPlan.map((rn, i) =>
      i === nightIdx ? { ...rn, completed: { ...rn.completed, [id]: !rn.completed[id] } } : rn
    );
    onUpdateRotationPlan(next);
  };

  const updateRotationDate = (nightIdx: number, date: string) => {
    const next = rotationPlan.map((rn, i) => (i === nightIdx ? { ...rn, date } : rn));
    onUpdateRotationPlan(next);
  };

  return (
    <div className="space-y-4">
      <div className="p-3 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] text-xs text-[var(--text-secondary)]">
        <strong className="text-[var(--text-primary)]">{isEn ? 'Scope boundary:' : 'Kapsam sınırı:'}</strong>{' '}
        {isEn
          ? 'This study is restricted to the surroundings of Divlit Volcanic Park; findings cannot be generalized to the entire Kula-Salihli UNESCO Global Geopark (including Salihli).'
          : 'Bu araştırma yalnızca Divlit Volkanik Parkı çevresiyle sınırlıdır; sonuçlar Salihli dâhil tüm Kula-Salihli UNESCO Küresel Jeoparkı’na genellenemez.'}
      </div>

      {/* A-B-C Gözlem Noktaları */}
      <div className="grid grid-cols-1 lg:grid-cols-3 border border-[var(--border-hairline)] rounded-[2px] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
        {(['A', 'B', 'C'] as SiteId[]).map((id) => {
          const s = sites[id];
          const loc = getSiteLocalized(s, lang);
          return (
            <div key={id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono text-[var(--accent-astro)]">{loc.code}</div>
                  <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">{loc.name}</h3>
                </div>
                <select
                  value={s.accessPermission}
                  onChange={(e) => onUpdateSite({ ...s, accessPermission: e.target.value as ObservationSite['accessPermission'] })}
                  className="tech-input px-1.5 py-0.5 text-[11px]"
                >
                  {PERM_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {getPermissionLabel(k, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{loc.description}</p>

              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[var(--border-hairline)]">
                <div>
                  <label className="block text-[10px] text-[var(--text-muted)] mb-0.5">{isEn ? 'Latitude' : 'Enlem'}</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={s.latitude}
                    onChange={(e) => onUpdateSite({ ...s, latitude: parseFloat(e.target.value) || 0, isDefaultCoordinateNote: false })}
                    className="tech-input w-full px-1.5 py-1 text-[11px] font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--text-muted)] mb-0.5">{isEn ? 'Longitude' : 'Boylam'}</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={s.longitude}
                    onChange={(e) => onUpdateSite({ ...s, longitude: parseFloat(e.target.value) || 0, isDefaultCoordinateNote: false })}
                    className="tech-input w-full px-1.5 py-1 text-[11px] font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--text-muted)] mb-0.5">{isEn ? 'Elevation (m)' : 'Rakım (m)'}</label>
                  <input
                    type="number"
                    placeholder={isEn ? 'Unmeasured' : 'Ölçülmedi'}
                    value={s.elevationM ?? ''}
                    onChange={(e) => onUpdateSite({ ...s, elevationM: e.target.value === '' ? null : parseFloat(e.target.value) })}
                    className="tech-input w-full px-1.5 py-1 text-[11px] font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[var(--border-hairline)]">
                <div>
                  <label className="block text-[10px] text-[var(--text-muted)] mb-0.5">{isEn ? 'VIIRS Month' : 'VIIRS Ay'}</label>
                  <input
                    type="text"
                    placeholder={isEn ? 'e.g. 2026-11' : 'Örn. 2026-11'}
                    value={s.viirsMonth}
                    onChange={(e) => onUpdateSite({ ...s, viirsMonth: e.target.value })}
                    className="tech-input w-full px-1.5 py-1 text-[11px] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--text-muted)] mb-0.5">{isEn ? 'VIIRS Rad.' : 'VIIRS Işınım'}</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder={isEn ? 'Empty' : 'Boş'}
                    value={s.viirsRadiance ?? ''}
                    onChange={(e) => onUpdateSite({ ...s, viirsRadiance: e.target.value === '' ? null : parseFloat(e.target.value) })}
                    className="tech-input w-full px-1.5 py-1 text-[11px] font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--text-muted)] mb-0.5">{isEn ? 'Cloud-free N' : 'Bulutsuz N'}</label>
                  <input
                    type="number"
                    placeholder={isEn ? 'Empty' : 'Boş'}
                    value={s.viirsCloudFreeCount ?? ''}
                    onChange={(e) => onUpdateSite({ ...s, viirsCloudFreeCount: e.target.value === '' ? null : parseInt(e.target.value, 10) })}
                    className="tech-input w-full px-1.5 py-1 text-[11px] font-mono tabular-nums"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tablo 2 */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 overflow-x-auto space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
            {isEn
              ? `Table 2. Side-by-side site comparison (${formatDateDisplay(selectedDate, lang, 'long')}, ${targetStar.name})`
              : `Tablo 2. Gözlem noktaları yan yana karşılaştırması (${formatDateDisplay(selectedDate, lang, 'long')}, ${targetStar.name})`}
          </h2>
          <span className="text-[11px] text-[var(--text-muted)]">
            {isEn ? 'Unmeasured fields are shown as “—”.' : 'Ölçülmeyen alanlar “—” ile gösterilir.'}
          </span>
        </div>
        <table className="w-full min-w-[840px] text-xs border-collapse border border-[var(--border-hairline)]">
          <thead>
            <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
              <th className="py-1.5 px-2.5 text-left font-medium">{isEn ? 'Site' : 'Nokta'}</th>
              <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Coordinates' : 'Koordinat'}</th>
              <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Access' : 'Erişim'}</th>
              <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Profile' : 'Profil'}</th>
              <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'First' : 'İlk Saat'}</th>
              <th className="py-1.5 px-2 text-right font-medium">{isEn ? `Win. (${unit})` : 'Uygun (dk)'}</th>
              <th className="py-1.5 px-2 text-right font-medium">{isEn ? `Loss (${unit})` : 'Kayıp (dk)'}</th>
              <th className="py-1.5 px-2 text-right font-medium">{isEn ? `8−72 (${unit})` : '8−72 (dk)'}</th>
              <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'SQM-L Med.' : 'SQM-L Ort.'}</th>
              <th className="py-1.5 px-2.5 text-left font-medium">{isEn ? 'Light dir.' : 'Işık yönü'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] font-mono tabular-nums">
            {siteRows.map(({ site, scan, sqmMed, diff8vs72 }) => {
              const loc = getSiteLocalized(site, lang);
              return (
                <tr key={site.id}>
                  <td className="py-1.5 px-2.5 font-sans text-[var(--text-primary)] font-medium">
                    {loc.code} · {loc.shortName}
                  </td>
                  <td className="py-1.5 px-2 text-[var(--text-secondary)]">
                    {formatCoords(site.latitude, site.longitude, lang, 4)}
                  </td>
                  <td className="py-1.5 px-2 font-sans text-[var(--text-secondary)]">
                    {getPermissionLabel(site.accessPermission, lang)}
                  </td>
                  <td className="py-1.5 px-2 font-sans text-[var(--accent-astro)] font-medium whitespace-nowrap">
                    {getProfileBadge(site.horizon, lang)}
                  </td>
                  <td className="py-1.5 px-2 text-right text-[var(--text-primary)]">{scan.localFirst ?? '—'}</td>
                  <td className="py-1.5 px-2 text-right text-[var(--accent-valid)] font-semibold">{scan.localMinutes}</td>
                  <td className="py-1.5 px-2 text-right text-[var(--accent-loss)]">{scan.lostMinutes}</td>
                  <td className="py-1.5 px-2 text-right text-[var(--text-secondary)]">
                    {diff8vs72 === null ? '—' : `${diff8vs72 >= 0 ? '+' : ''}${diff8vs72}`}
                  </td>
                  <td className="py-1.5 px-2 text-right text-[var(--text-primary)]">
                    {sqmMed !== null ? sqmMed.toFixed(2) : '—'}
                  </td>
                  <td className="py-1.5 px-2.5 font-sans text-[var(--text-secondary)]">
                    {site.horizon.lightSources.length
                      ? site.horizon.lightSources.map((ls) => `${ls.azimuth}° ${ls.type}`).join(', ')
                      : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {anyDefaultCoords && (
          <p className="text-[11px] text-[var(--text-muted)]">
            {isEn
              ? 'Field coordinates not entered yet; Kula center is used for preliminary calculation.'
              : 'Saha koordinatı girilmedi; ön hesap için Kula merkezi kullanıldı.'}
          </p>
        )}
      </section>

      {/* Rotasyon Planı & Darkfield VIIRS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-3">
          <div>
            <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
              {isEn ? '3-night rotation field plan' : '3 gece rotasyonlu saha planı'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {isEn
                ? 'Site order rotates each night (A-B-C, B-C-A, C-A-B) to reduce time-of-night bias.'
                : 'Zaman kaynaklı ölçüm yanlılığını azaltmak için sıra her gece kaydırılır (A-B-C, B-C-A, C-A-B).'}
            </p>
          </div>
          <table className="w-full text-xs border-collapse border border-[var(--border-hairline)]">
            <thead>
              <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Night' : 'Gece'}</th>
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Order' : 'Sıra'}</th>
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Date' : 'Tarih'}</th>
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Completed' : 'Tamamlandı'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {rotationPlan.map((rn, idx) => (
                <tr key={rn.night}>
                  <td className="py-1.5 px-2 font-mono text-[var(--text-primary)]">
                    {isEn ? `Night ${rn.night}` : `${rn.night}. gece`}
                  </td>
                  <td className="py-1.5 px-2 font-mono text-[var(--accent-astro)]">{rn.order.join(' → ')}</td>
                  <td className="py-1.5 px-2">
                    <input
                      type="date"
                      value={rn.date}
                      onChange={(e) => updateRotationDate(idx, e.target.value)}
                      className="tech-input px-1.5 py-0.5 text-[11px] font-mono"
                    />
                  </td>
                  <td className="py-1.5 px-2">
                    <div className="flex items-center gap-2.5">
                      {rn.order.map((sid) => (
                        <label key={sid} className="inline-flex items-center gap-1 text-[11px] font-mono cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rn.completed[sid]}
                            onChange={() => toggleRotationCheck(idx, sid)}
                            className="accent-[var(--accent-valid)] w-3.5 h-3.5"
                          />
                          {sid}
                        </label>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-3">
          <div>
            <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
              {isEn ? 'Regional satellite estimate — Darkfield 2024 VIIRS' : 'Bölgesel uydu tahmini — Darkfield 2024 VIIRS'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {isEn ? 'Lower Bortle number indicates a darker sky.' : 'Küçük Bortle sayısı daha karanlık gökyüzünü gösterir.'}
            </p>
          </div>
          <table className="w-full text-xs border-collapse border border-[var(--border-hairline)]">
            <thead>
              <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                <th className="py-1.5 px-2.5 text-left font-medium">{isEn ? 'Settlement' : 'Yerleşim'}</th>
                <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'Class' : 'Sınıf'}</th>
                <th className="py-1.5 px-2.5 text-left font-medium">{isEn ? 'Scope note' : 'Kapsam notu'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {darkfieldRows.map((row) => (
                <tr key={row.region}>
                  <td className="py-1.5 px-2.5 font-medium text-[var(--text-primary)]">{row.region}</td>
                  <td className="py-1.5 px-2 text-right font-mono tabular-nums font-semibold text-[var(--accent-light)]">
                    Bortle {row.bortle}
                  </td>
                  <td className="py-1.5 px-2.5 text-[11px] text-[var(--text-secondary)]">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-[var(--text-muted)] leading-snug">
            {isEn
              ? 'Settlement-scale approximate class estimate; brightness ratios cannot be deduced from this ranking and it does not reflect Divlit’s current darkness.'
              : 'Yerleşim ölçeğinde yaklaşık sınıf tahmini; aradaki farkın kaç kat parlaklığa karşılık geldiği buradan çıkarılamaz ve Divlit’in güncel karanlığını göstermez.'}
          </p>
        </section>
      </div>

      {/* SQM-L Panel */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              {isEn ? 'SQM-L sky brightness readings (mag/arcsec²)' : 'SQM-L gökyüzü parlaklığı ölçümleri (mag/arcsec²)'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {isEn
                ? 'Enter 5 valid zenith readings per site and night. Larger values represent darker skies.'
                : 'Her nokta ve gece için başucuna doğru 5 geçerli okuma girilir. Büyük değer daha karanlık gökyüzünü ifade eder.'}
            </p>
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">
            {isEn
              ? 'UNESCO Geopark ≠ Dark Sky Park; 3 pilot nights cannot certify status.'
              : 'UNESCO Jeopark statüsü ≠ Dark Sky Park belgesi; 3 gecelik pilotla sertifika kararı verilmez.'}
          </span>
        </div>

        <svg
          viewBox="0 0 700 116"
          className="w-full h-auto block bg-[var(--svg-paper)] border border-[var(--border-hairline)] rounded-[2px]"
          role="img"
          aria-label={isEn ? 'SQM-L median comparison against DarkSky 2021 21.2 reference' : 'SQM-L ortanca değerlerinin DarkSky 2021 21.2 referansı ile karşılaştırması'}
        >
          {[17, 18, 19, 20, 21, 22].map((v) => {
            const x = 90 + ((v - 17) / 5.5) * 580;
            return (
              <g key={v}>
                <line x1={x} y1={14} x2={x} y2={84} stroke="var(--svg-grid)" strokeWidth={0.8} />
                <text x={x} y={95} textAnchor="middle" fill="var(--svg-label-muted)" fontSize="8.5" className="font-mono">
                  {v}
                </text>
              </g>
            );
          })}
          <text x={380} y={109} textAnchor="middle" fill="var(--svg-label-muted)" fontSize="9">
            {isEn
              ? 'Sky brightness (mag/arcsec²) — darker to the right'
              : 'Gökyüzü parlaklığı (mag/arcsec²) — sağa doğru daha karanlık'}
          </text>
          <line
            x1={90 + ((DARKSKY_PARK_REFERENCE_SQM - 17) / 5.5) * 580}
            y1={10}
            x2={90 + ((DARKSKY_PARK_REFERENCE_SQM - 17) / 5.5) * 580}
            y2={84}
            stroke="var(--accent-valid)"
            strokeWidth={1.3}
            strokeDasharray="3 2"
          />
          <text
            x={90 + ((DARKSKY_PARK_REFERENCE_SQM - 17) / 5.5) * 580}
            y={9}
            textAnchor="middle"
            fill="var(--accent-valid)"
            fontSize="8.5"
            className="font-mono"
          >
            21.2 ref (DarkSky 2021)
          </text>
          {siteRows.map((row, idx) => {
            const y = 26 + idx * 21;
            const med = row.sqmMed;
            const w = med !== null ? Math.max(4, Math.min(580, ((med - 17) / 5.5) * 580)) : 0;
            return (
              <g key={row.site.id}>
                <text x={12} y={y + 4} fill="var(--svg-label)" fontSize="10" fontWeight="600">
                  {isEn ? `Site ${row.site.id}` : `Nokta ${row.site.id}`}
                </text>
                <rect x={90} y={y - 5} width={580} height={11} fill="var(--bg-surface-alt)" />
                {med !== null ? (
                  <>
                    <rect
                      x={90}
                      y={y - 5}
                      width={w}
                      height={11}
                      fill={med >= DARKSKY_PARK_REFERENCE_SQM ? 'var(--accent-valid)' : 'var(--accent-light)'}
                    />
                    <text x={90 + w + 5} y={y + 4} fill="var(--svg-label)" fontSize="9" className="font-mono">
                      {med.toFixed(2)}
                    </text>
                  </>
                ) : (
                  <text x={98} y={y + 3.5} fill="var(--svg-label-muted)" fontSize="8.5">
                    {isEn ? 'No reading entered' : 'Ölçüm girilmedi'}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div className="p-3 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-[2px] space-y-2.5">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
            {isEn ? 'Add new 5-reading SQM-L series' : 'Yeni 5’li SQM-L serisi ekle'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <select value={newSiteId} onChange={(e) => setNewSiteId(e.target.value as SiteId)} className="tech-input px-2 py-1 text-xs">
              <option value="A">{isEn ? 'Site A' : 'Nokta A'}</option>
              <option value="B">{isEn ? 'Site B' : 'Nokta B'}</option>
              <option value="C">{isEn ? 'Site C' : 'Nokta C'}</option>
            </select>
            <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="tech-input px-2 py-1 text-xs font-mono" />
            <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} className="tech-input px-2 py-1 text-xs font-mono" />
            <input type="text" placeholder={isEn ? 'Meter code' : 'Ölçer kodu'} value={newMeter} onChange={(e) => setNewMeter(e.target.value)} className="tech-input px-2 py-1 text-xs" />
            <input type="text" placeholder={isEn ? 'Cloudiness' : 'Bulutluluk'} value={newCloud} onChange={(e) => setNewCloud(e.target.value)} className="tech-input px-2 py-1 text-xs" />
          </div>
          <div className="grid grid-cols-5 gap-2">
            {newReadings.map((val, idx) => (
              <input
                key={idx}
                type="number"
                step="0.01"
                placeholder={isEn ? `Reading ${idx + 1}` : `Okuma ${idx + 1}`}
                value={val}
                onChange={(e) => {
                  const next = [...newReadings];
                  next[idx] = e.target.value;
                  setNewReadings(next);
                }}
                className="tech-input px-2 py-1 text-xs font-mono tabular-nums"
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input type="text" placeholder={isEn ? 'Note (optional)' : 'Not (isteğe bağlı)'} value={newNotes} onChange={(e) => setNewNotes(e.target.value)} className="tech-input flex-1 min-w-[200px] px-2.5 py-1 text-xs" />
            <button
              type="button"
              onClick={handleSaveSqm}
              className="px-3.5 py-1 text-xs font-medium border border-[var(--accent-valid)] rounded-[2px] bg-[var(--accent-valid-soft)] text-[var(--accent-valid)]"
            >
              {isEn ? 'Save' : 'Kaydet'}
            </button>
          </div>
        </div>

        {sqmSessions.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            {isEn
              ? 'No real SQM-L measurements entered yet. While empty, status remains “Model scenario”.'
              : 'Henüz gerçek SQM-L ölçümü girilmedi. Bu alan boş olduğu sürece durum “Model senaryosu” olarak gösterilir.'}
          </p>
        ) : (
          <table className="w-full text-xs border-collapse border border-[var(--border-hairline)]">
            <thead>
              <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Site' : 'Nokta'}</th>
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Date / time' : 'Tarih / saat'}</th>
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Readings' : 'Okumalar'}</th>
                <th className="py-1.5 px-2 text-right font-medium">Min</th>
                <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'Median' : 'Ortanca'}</th>
                <th className="py-1.5 px-2 text-right font-medium">Max</th>
                <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'Action' : 'İşlem'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] font-mono tabular-nums">
              {sqmSessions.map((sq) => {
                const valid = sq.readings.filter((r): r is number => r !== null);
                const med = median(valid);
                return (
                  <tr key={sq.id}>
                    <td className="py-1.5 px-2 font-sans text-[var(--text-primary)]">{isEn ? `Site ${sq.siteId}` : `Nokta ${sq.siteId}`}</td>
                    <td className="py-1.5 px-2 text-[var(--text-secondary)]">{formatDateDisplay(sq.date, lang, 'numeric')} {sq.timeTsi}</td>
                    <td className="py-1.5 px-2 text-[var(--text-secondary)]">{valid.map((v) => v.toFixed(2)).join(', ')}</td>
                    <td className="py-1.5 px-2 text-right">{valid.length ? Math.min(...valid).toFixed(2) : '—'}</td>
                    <td className="py-1.5 px-2 text-right font-semibold text-[var(--accent-valid)]">{med !== null ? med.toFixed(2) : '—'}</td>
                    <td className="py-1.5 px-2 text-right">{valid.length ? Math.max(...valid).toFixed(2) : '—'}</td>
                    <td className="py-1.5 px-2 text-right">
                      <button type="button" onClick={() => onRemoveSqmSession(sq.id)} className="text-[11px] font-sans text-[var(--accent-loss)] hover:underline">
                        {isEn ? 'Delete' : 'Sil'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};
