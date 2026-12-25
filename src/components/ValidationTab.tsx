import React, { useMemo, useState } from 'react';
import { BRIGHT_STARS, median, parseNightTimeToMinutesFrom18, scanNight } from '../lib/astronomy';
import { createDefaultHorizon } from '../data/defaults';
import { formatDateDisplay, getModelFailureReasons, Lang } from '../lib/i18n';
import { DiscussionNotes, ObservationSite, ObserverLog, SiteId } from '../types/kula';

interface ValidationTabProps {
  sites: Record<SiteId, ObservationSite>;
  selectedDate: string;
  selectedStarId: string;
  moonVolkanMode: boolean;
  observerLogs: ObserverLog[];
  discussion: DiscussionNotes;
  lang: Lang;
  onAddLog: (log: ObserverLog) => void;
  onRemoveLog: (id: string) => void;
  onUpdateDiscussion: (d: DiscussionNotes) => void;
}

export const ValidationTab: React.FC<ValidationTabProps> = ({
  sites,
  selectedDate,
  selectedStarId,
  moonVolkanMode,
  observerLogs,
  discussion,
  lang,
  onAddLog,
  onRemoveLog,
  onUpdateDiscussion,
}) => {
  const isEn = lang === 'en';
  const unit = isEn ? 'min' : 'dk';
  const tz = isEn ? 'TRT' : 'TSİ';

  const [siteId, setSiteId] = useState<SiteId>('B');
  const [date, setDate] = useState(selectedDate);
  const [starId, setStarId] = useState(selectedStarId);
  const [obs1, setObs1] = useState('');
  const [obs2, setObs2] = useState('');
  const [notVisible, setNotVisible] = useState(false);
  const [photoCode, setPhotoCode] = useState('');
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    if (!notVisible && !obs1.trim() && !obs2.trim()) return;
    onAddLog({
      id: `obs-${Date.now()}`,
      siteId,
      date,
      starId,
      observer1Time: notVisible ? '' : obs1.trim(),
      observer2Time: notVisible ? '' : obs2.trim(),
      notVisible,
      photoCode: photoCode.trim(),
      notes: notes.trim(),
    });
    setObs1('');
    setObs2('');
    setNotVisible(false);
    setPhotoCode('');
    setNotes('');
  };

  const analyzedRows = useMemo(() => {
    const flatH = createDefaultHorizon(0);
    return observerLogs.map((log) => {
      const site = sites[log.siteId];
      const star = BRIGHT_STARS.find((s) => s.id === log.starId) ?? BRIGHT_STARS[0];
      const flatScan = scanNight(log.date, site.latitude, site.longitude, star, flatH, moonVolkanMode);
      const localScan = scanNight(log.date, site.latitude, site.longitude, star, site.horizon, moonVolkanMode);
      const tFlat = flatScan.localFirst ? parseNightTimeToMinutesFrom18(flatScan.localFirst) : null;
      const tLocal = localScan.localFirst ? parseNightTimeToMinutesFrom18(localScan.localFirst) : null;

      if (log.notVisible) {
        return { log, star, flatPred: flatScan.localFirst, localPred: localScan.localFirst, flatErr: null, localErr: null, interObsDiff: null };
      }

      const t1 = parseNightTimeToMinutesFrom18(log.observer1Time);
      const t2 = parseNightTimeToMinutesFrom18(log.observer2Time);
      const validObs = [t1, t2].filter((v): v is number => v !== null);
      const obsMean = validObs.length > 0 ? validObs.reduce((a, b) => a + b, 0) / validObs.length : null;
      const interObsDiff = t1 !== null && t2 !== null ? Math.abs(t1 - t2) : null;
      const flatErr = obsMean !== null && tFlat !== null ? Math.abs(tFlat - obsMean) : null;
      const localErr = obsMean !== null && tLocal !== null ? Math.abs(tLocal - obsMean) : null;

      return { log, star, flatPred: flatScan.localFirst, localPred: localScan.localFirst, flatErr, localErr, interObsDiff };
    });
  }, [observerLogs, sites, moonVolkanMode]);

  const flatMedianErr = useMemo(
    () => median(analyzedRows.map((r) => r.flatErr).filter((v): v is number => v !== null)),
    [analyzedRows]
  );
  const localMedianErr = useMemo(
    () => median(analyzedRows.map((r) => r.localErr).filter((v): v is number => v !== null)),
    [analyzedRows]
  );

  // Tartışma maddelerinin anahtarı TR metin olarak saklanır; ekranda dile göre çevrilmiş gösterilir
  const reasonKeys = useMemo(() => getModelFailureReasons('tr'), []);
  const reasonLabels = useMemo(() => getModelFailureReasons(lang), [lang]);

  const toggleReason = (key: string) => {
    const exists = discussion.reasons.includes(key);
    onUpdateDiscussion({
      ...discussion,
      reasons: exists ? discussion.reasons.filter((r) => r !== key) : [...discussion.reasons, key],
    });
  };

  const maxChartErr = Math.max(20, flatMedianErr ?? 0, localMedianErr ?? 0);

  return (
    <div className="space-y-4">
      {/* Özet kartı ve hata grafiği */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[var(--border-hairline)] rounded-[2px] bg-[var(--bg-surface)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
        <div className="lg:col-span-4 grid grid-cols-2 divide-x divide-[var(--border-hairline)]">
          <div className="p-4">
            <div className="text-[11px] text-[var(--text-secondary)]">
              {isEn ? 'Flat horizon median error' : 'Düz ufuk ortanca hatası'}
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-[var(--accent-loss)] mt-1">
              {flatMedianErr !== null ? flatMedianErr.toFixed(1) : '—'}
              <span className="text-xs font-normal text-[var(--text-muted)] ml-1">{unit}</span>
            </div>
            <div className="text-[10.5px] text-[var(--text-muted)] mt-1">
              {isEn ? '|Flat pred. − observed|' : '|Düz tahmin − gözlem|'}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] text-[var(--text-secondary)]">
              {isEn ? 'Local horizon median error' : 'Yerel ufuk ortanca hatası'}
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-[var(--accent-valid)] mt-1">
              {localMedianErr !== null ? localMedianErr.toFixed(1) : '—'}
              <span className="text-xs font-normal text-[var(--text-muted)] ml-1">{unit}</span>
            </div>
            <div className="text-[10.5px] text-[var(--text-muted)] mt-1">
              {isEn ? '|Local pred. − observed|' : '|Yerel tahmin − gözlem|'}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 p-4">
          <h3 className="text-[12.5px] font-semibold text-[var(--text-primary)] mb-2">
            {isEn ? 'Median prediction error comparison (min)' : 'Ortanca tahmin hatası karşılaştırması (dakika)'}
          </h3>
          {flatMedianErr === null && localMedianErr === null ? (
            <p className="text-xs text-[var(--text-muted)] py-4">
              {isEn
                ? 'The comparison chart will appear once valid blind observer records are added.'
                : 'Geçerli kör gözlem kaydı eklendiğinde karşılaştırma grafiği burada çizilir.'}
            </p>
          ) : (
            <svg viewBox="0 0 560 76" className="w-full h-auto block bg-[var(--svg-paper)] border border-[var(--border-hairline)] rounded-[2px]">
              <text x={12} y={26} fill="var(--svg-label)" fontSize="10">{isEn ? 'Flat (0°)' : 'Düz ufuk (0°)'}</text>
              <rect x={125} y={14} width={360} height={15} fill="var(--bg-surface-alt)" />
              <rect x={125} y={14} width={Math.max(3, ((flatMedianErr ?? 0) / maxChartErr) * 360)} height={15} fill="var(--accent-loss)" />
              <text x={495} y={26} fill="var(--svg-label)" fontSize="10" className="font-mono tabular-nums">
                {flatMedianErr !== null ? `${flatMedianErr.toFixed(1)} ${unit}` : '—'}
              </text>

              <text x={12} y={56} fill="var(--svg-label)" fontSize="10">{isEn ? 'Local horizon' : 'Yerel ufuk'}</text>
              <rect x={125} y={44} width={360} height={15} fill="var(--bg-surface-alt)" />
              <rect x={125} y={44} width={Math.max(3, ((localMedianErr ?? 0) / maxChartErr) * 360)} height={15} fill="var(--accent-valid)" />
              <text x={495} y={56} fill="var(--svg-label)" fontSize="10" className="font-mono tabular-nums">
                {localMedianErr !== null ? `${localMedianErr.toFixed(1)} ${unit}` : '—'}
              </text>
            </svg>
          )}
        </div>
      </div>

      {/* Kör Gözlem Girişi */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-3">
        <div>
          <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
            {isEn ? 'Add blind observation log (double observer)' : 'Kör gözlem kaydı ekle (çift gözlemci)'}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {isEn
              ? 'Two observers record the first sighting minute independently. If the star was not visible, never fabricate a time.'
              : 'İki gözlemci birbirinin kaydını görmeden ilk görülme dakikasını girer. Yıldız görülemediyse saat uydurulmaz.'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div>
            <label className="block text-[11px] text-[var(--text-secondary)] mb-1">{isEn ? 'Site' : 'Nokta'}</label>
            <select value={siteId} onChange={(e) => setSiteId(e.target.value as SiteId)} className="tech-input w-full px-2 py-1 text-xs">
              <option value="A">{isEn ? 'Site A' : 'Nokta A'}</option>
              <option value="B">{isEn ? 'Site B' : 'Nokta B'}</option>
              <option value="C">{isEn ? 'Site C' : 'Nokta C'}</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[var(--text-secondary)] mb-1">{isEn ? 'Date' : 'Tarih'}</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="tech-input w-full px-2 py-1 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--text-secondary)] mb-1">{isEn ? 'Star' : 'Yıldız'}</label>
            <select value={starId} onChange={(e) => setStarId(e.target.value)} className="tech-input w-full px-2 py-1 text-xs">
              {BRIGHT_STARS.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[var(--text-secondary)] mb-1">{isEn ? 'Photo code' : 'Fotoğraf kodu'}</label>
            <input type="text" placeholder="IMG_0412" value={photoCode} onChange={(e) => setPhotoCode(e.target.value)} className="tech-input w-full px-2 py-1 text-xs font-mono" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
          <div>
            <label className="block text-[11px] text-[var(--text-secondary)] mb-1">{isEn ? `Observer 1 (${tz})` : `Gözlemci 1 (${tz})`}</label>
            <input type="time" disabled={notVisible} value={obs1} onChange={(e) => setObs1(e.target.value)} className="tech-input w-full px-2 py-1 text-xs font-mono disabled:opacity-40" />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--text-secondary)] mb-1">{isEn ? `Observer 2 (${tz})` : `Gözlemci 2 (${tz})`}</label>
            <input type="time" disabled={notVisible} value={obs2} onChange={(e) => setObs2(e.target.value)} className="tech-input w-full px-2 py-1 text-xs font-mono disabled:opacity-40" />
          </div>
          <label className="flex items-center gap-2 px-2.5 py-1.5 border border-[var(--border-hairline)] rounded-[2px] bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)] cursor-pointer">
            <input type="checkbox" checked={notVisible} onChange={(e) => setNotVisible(e.target.checked)} className="accent-[var(--accent-loss)] w-3.5 h-3.5" />
            {isEn ? 'Star not visible' : 'Yıldız görülmedi'}
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input type="text" placeholder={isEn ? 'Cloud, haze, headlight, or glare notes' : 'Bulut, sis, araç farı veya parlama notları'} value={notes} onChange={(e) => setNotes(e.target.value)} className="tech-input flex-1 min-w-[220px] px-2.5 py-1 text-xs" />
          <button
            type="button"
            onClick={handleSave}
            className="px-3.5 py-1 text-xs font-medium border border-[var(--accent-astro)] rounded-[2px] bg-[var(--accent-astro-soft)] text-[var(--accent-astro)]"
          >
            {isEn ? 'Save' : 'Kaydet'}
          </button>
        </div>
      </section>

      {/* Tablo 3 + kompakt 3'lü özet şeridi */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 overflow-x-auto space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
            {isEn ? 'Table 3. Recorded blind observations and error calculation' : 'Tablo 3. Kayıtlı kör gözlemler ve hata hesabı'}
          </h3>
        </div>

        <div className="inline-flex flex-wrap border border-[var(--border-hairline)] rounded-[2px] bg-[var(--bg-subtle)] divide-x divide-[var(--border-hairline)] text-[11px] font-mono tabular-nums">
          <span className="px-2.5 py-1 text-[var(--text-primary)]">
            {isEn ? 'Records: ' : 'Kayıt sayısı: '}
            <strong>{analyzedRows.length}</strong>
          </span>
          <span className="px-2.5 py-1 text-[var(--text-secondary)]">
            {isEn ? 'Flat median error: ' : 'Düz ufuk ortanca hatası: '}
            <strong className="text-[var(--accent-loss)]">
              {flatMedianErr !== null ? `${flatMedianErr.toFixed(1)} ${unit}` : '—'}
            </strong>
          </span>
          <span className="px-2.5 py-1 text-[var(--text-secondary)]">
            {isEn ? 'Local median error: ' : 'Yerel ufuk ortanca hatası: '}
            <strong className="text-[var(--accent-valid)]">
              {localMedianErr !== null ? `${localMedianErr.toFixed(1)} ${unit}` : '—'}
            </strong>
          </span>
        </div>

        {analyzedRows.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            {isEn ? 'No blind observation record entered yet.' : 'Henüz kör gözlem kaydı girilmedi.'}
          </p>
        ) : (
          <table className="w-full min-w-[740px] text-xs border-collapse border border-[var(--border-hairline)]">
            <thead>
              <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Site / date' : 'Nokta / tarih'}</th>
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? 'Star' : 'Yıldız'}</th>
                <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'Flat pred.' : 'Düz tah.'}</th>
                <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'Local pred.' : 'Yerel tah.'}</th>
                <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'Obs. 1 / 2' : 'Göz. 1 / 2'}</th>
                <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'Obs. diff' : 'Göz. farkı'}</th>
                <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'Flat err.' : 'Düz hata'}</th>
                <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'Local err.' : 'Yerel hata'}</th>
                <th className="py-1.5 px-2 text-right font-medium">{isEn ? 'Action' : 'İşlem'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] font-mono tabular-nums">
              {analyzedRows.map((r) => (
                <tr key={r.log.id}>
                  <td className="py-1.5 px-2 font-sans text-[var(--text-primary)]">
                    {isEn ? `Site ${r.log.siteId}` : `Nokta ${r.log.siteId}`} ·{' '}
                    <span className="font-mono text-[var(--text-secondary)]">{formatDateDisplay(r.log.date, lang, 'numeric')}</span>
                  </td>
                  <td className="py-1.5 px-2 font-sans">{r.star.name}</td>
                  <td className="py-1.5 px-2 text-right">{r.flatPred ?? '—'}</td>
                  <td className="py-1.5 px-2 text-right text-[var(--accent-astro)]">{r.localPred ?? '—'}</td>
                  <td className="py-1.5 px-2 text-right">
                    {r.log.notVisible
                      ? isEn ? 'Not visible' : 'Görülmedi'
                      : `${r.log.observer1Time || '—'} / ${r.log.observer2Time || '—'}`}
                  </td>
                  <td className="py-1.5 px-2 text-right">{r.interObsDiff !== null ? `${r.interObsDiff} ${unit}` : '—'}</td>
                  <td className="py-1.5 px-2 text-right text-[var(--accent-loss)]">{r.flatErr !== null ? `${r.flatErr.toFixed(1)} ${unit}` : '—'}</td>
                  <td className="py-1.5 px-2 text-right text-[var(--accent-valid)]">{r.localErr !== null ? `${r.localErr.toFixed(1)} ${unit}` : '—'}</td>
                  <td className="py-1.5 px-2 text-right">
                    <button type="button" onClick={() => onRemoveLog(r.log.id)} className="text-[11px] font-sans text-[var(--accent-loss)] hover:underline">
                      {isEn ? 'Delete' : 'Sil'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Bilimsel Tartışma */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-3">
        <div>
          <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
            {isEn
              ? 'Discussion notes: possible causes if local model error does not decrease'
              : 'Tartışma notları: yerel model hatası küçülmezse olası nedenler'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {isEn
              ? 'If the hypothesis is not supported, report possible error sources without altering the measurements.'
              : 'Hipotez desteklenmezse sonuçlar değiştirilmeden olası hata kaynakları raporlanır.'}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
          {reasonKeys.map((key, idx) => {
            const active = discussion.reasons.includes(key);
            return (
              <label
                key={key}
                className={`flex items-start gap-2 p-2.5 border rounded-[2px] text-xs cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-horizon-soft)] border-[var(--accent-horizon)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                }`}
              >
                <input type="checkbox" checked={active} onChange={() => toggleReason(key)} className="accent-[var(--accent-horizon)] mt-0.5" />
                <span>{reasonLabels[idx]}</span>
              </label>
            );
          })}
        </div>
        <textarea
          rows={3}
          placeholder={isEn ? 'Additional field notes and error-source evaluation.' : 'Ek saha yorumu ve hata kaynağı değerlendirmesi.'}
          value={discussion.customText}
          onChange={(e) => onUpdateDiscussion({ ...discussion, customText: e.target.value })}
          className="tech-input w-full px-2.5 py-1.5 text-xs"
        />
      </section>
    </div>
  );
};
