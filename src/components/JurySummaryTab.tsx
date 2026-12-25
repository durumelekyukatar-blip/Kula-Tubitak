import React, { useMemo } from 'react';
import {
  BRIGHT_STARS,
  getAzimuthDirectionEn,
  getAzimuthDirectionTr,
  scanNight,
} from '../lib/astronomy';
import {
  createDefaultHorizon,
  DRAFT_CALIBRATION_REFERENCES,
  KULA_CENTER_LAT,
  KULA_CENTER_LON,
} from '../data/defaults';
import {
  formatCoords,
  formatDateDisplay,
  getAcademicReferences,
  getScenarioLabel,
  getSiteLocalized,
  Lang,
} from '../lib/i18n';
import { ObservationSite } from '../types/kula';

interface JurySummaryTabProps {
  activeSite: ObservationSite;
  selectedDate: string;
  selectedStarId: string;
  moonVolkanMode: boolean;
  cardLanguage: 'tr' | 'en';
  lang: Lang;
  onChangeCardLanguage: (lang: 'tr' | 'en') => void;
  onPrint: () => void;
}

export const JurySummaryTab: React.FC<JurySummaryTabProps> = ({
  activeSite,
  selectedDate,
  selectedStarId,
  moonVolkanMode,
  cardLanguage,
  lang,
  onChangeCardLanguage,
  onPrint,
}) => {
  const isEn = lang === 'en';
  const unit = isEn ? 'min' : 'dk';
  const tz = isEn ? 'TRT' : 'TSİ';

  const sirius = useMemo(() => BRIGHT_STARS.find((s) => s.id === 'sirius') ?? BRIGHT_STARS[0], []);
  const selectedStar = useMemo(() => BRIGHT_STARS.find((s) => s.id === selectedStarId) ?? sirius, [selectedStarId, sirius]);

  const auditData = useMemo(() => {
    const dates = ['2026-12-31', '2027-01-02', '2027-01-03'] as const;
    const h0 = createDefaultHorizon(0);
    const h5 = createDefaultHorizon(5);
    const h15 = createDefaultHorizon(15);
    return dates.map((d) => ({
      date: d,
      ref: DRAFT_CALIBRATION_REFERENCES[d],
      r0: scanNight(d, KULA_CENTER_LAT, KULA_CENTER_LON, sirius, h0, false),
      r5: scanNight(d, KULA_CENTER_LAT, KULA_CENTER_LON, sirius, h5, false),
      r15: scanNight(d, KULA_CENTER_LAT, KULA_CENTER_LON, sirius, h15, false),
    }));
  }, [sirius]);

  const jan2 = auditData[1];
  const jan2Ref = DRAFT_CALIBRATION_REFERENCES['2027-01-02'];
  const refs = useMemo(() => getAcademicReferences(lang), [lang]);

  const activeScan = useMemo(
    () => scanNight(selectedDate, activeSite.latitude, activeSite.longitude, selectedStar, activeSite.horizon, moonVolkanMode),
    [selectedDate, activeSite, selectedStar, moonVolkanMode]
  );

  const isCardTr = cardLanguage === 'tr';
  const cardUnit = isCardTr ? 'dk' : 'min';
  const cardSiteLoc = getSiteLocalized(activeSite, cardLanguage);

  // Şekil 5 ölçeği: 142 etiketinin üst sınıra yaklaşmaması için üst paylı (max 180)
  const CHART_TOP = 30;
  const CHART_BASE = 140;
  const CHART_H = CHART_BASE - CHART_TOP;
  const CHART_MAX = 180;

  return (
    <div className="space-y-4">
      {/* 2 Ocak 2027 Adım Adım Hesap Denetimi */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              {isEn
                ? '2 Jan 2027 Sirius — step-by-step calculation audit (App. 2)'
                : '2 Ocak 2027 Sirius — adım adım hesap denetimi (Ek 2)'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {isEn
                ? `Kula center (${formatCoords(KULA_CENTER_LAT, KULA_CENTER_LON, 'en', 6)}), TRT (UTC+3), Moon filter active (Moon ≤ −2°).`
                : `Kula merkezi (${formatCoords(KULA_CENTER_LAT, KULA_CENTER_LON, 'tr', 6)}), TSİ (UTC+3), Ay filtresi etkin (Ay ≤ −2°).`}
            </p>
          </div>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            {isEn ? '±1–2 min difference stems from rounding / J2000 epoch' : '±1–2 dk fark yuvarlama / J2000–epoch kaynaklıdır'}
          </span>
        </div>

        <table className="w-full text-xs border-collapse border border-[var(--border-hairline)]">
          <thead>
            <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
              <th className="py-1.5 px-2.5 text-left font-medium">{isEn ? 'Component' : 'Bileşen'}</th>
              <th className="py-1.5 px-2.5 text-right font-medium">{isEn ? 'Live engine' : 'Canlı motor'}</th>
              <th className="py-1.5 px-2.5 text-right font-medium">{isEn ? 'Draft reference' : 'Taslak referans'}</th>
              <th className="py-1.5 px-2.5 text-left font-medium">{isEn ? 'Description' : 'Açıklama'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] font-mono tabular-nums">
            <tr>
              <td className="py-1.5 px-2.5 font-sans text-[var(--text-primary)]">{isEn ? 'Before midnight (0° horizon)' : 'Gece yarısına kadar (0° ufuk)'}</td>
              <td className="py-1.5 px-2.5 text-right">{jan2.r0.flatBeforeMidnight} {unit}</td>
              <td className="py-1.5 px-2.5 text-right text-[var(--text-secondary)]">{jan2Ref.beforeMidnight} {unit}</td>
              <td className="py-1.5 px-2.5 font-sans text-[var(--text-secondary)]">{jan2.r0.localFirst} – 00:00 {tz}</td>
            </tr>
            <tr>
              <td className="py-1.5 px-2.5 font-sans text-[var(--text-primary)]">{isEn ? 'After midnight (0° horizon)' : 'Gece yarısından sonra (0° ufuk)'}</td>
              <td className="py-1.5 px-2.5 text-right">{jan2.r0.flatAfterMidnight} {unit}</td>
              <td className="py-1.5 px-2.5 text-right text-[var(--text-secondary)]">{jan2Ref.afterMidnight} {unit}</td>
              <td className="py-1.5 px-2.5 font-sans text-[var(--text-secondary)]">00:00 – {jan2.r0.localLast} {tz} ({isEn ? 'Moon −2° crossing' : 'Ay −2° geçişi'})</td>
            </tr>
            <tr className="bg-[var(--bg-surface-alt)]">
              <td className="py-1.5 px-2.5 font-sans font-semibold text-[var(--text-primary)]">{isEn ? 'Total 0° / 15° window' : 'Toplam 0° / 15° uygun süre'}</td>
              <td className="py-1.5 px-2.5 text-right font-semibold">{jan2.r0.localMinutes} / {jan2.r15.localMinutes} {unit}</td>
              <td className="py-1.5 px-2.5 text-right text-[var(--text-secondary)]">{jan2Ref.flatMinutes} / {jan2Ref.high15Minutes} {unit}</td>
              <td className="py-1.5 px-2.5 font-sans text-[var(--text-secondary)]">{isEn ? 'Sirius alt at 21:00:' : 'Saat 21:00 Sirius yüksekliği:'} {jan2.r0.at2100?.starAlt.toFixed(1)}°</td>
            </tr>
            <tr>
              <td className="py-1.5 px-2.5 font-sans text-[var(--text-primary)]">{isEn ? '15° obstacle loss' : '15° engel kaybı'}</td>
              <td className="py-1.5 px-2.5 text-right font-semibold text-[var(--accent-loss)]">{jan2.r15.lostMinutes} {unit}</td>
              <td className="py-1.5 px-2.5 text-right text-[var(--text-secondary)]">{jan2Ref.high15Loss} {unit}</td>
              <td className="py-1.5 px-2.5 font-sans text-[var(--text-secondary)]">{isEn ? 'Flat − 15° local horizon' : 'Düz ufuk − 15° yerel ufuk'}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Üç Gece Kalibrasyon & Şekil 5 */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
            {isEn
              ? 'Table 4. Three-night calibration comparison (31 Dec 2026 · 2 Jan 2027 · 3 Jan 2027)'
              : 'Tablo 4. Üç gece kalibrasyon karşılaştırması (31 Ara 2026 · 2 Oca 2027 · 3 Oca 2027)'}
          </h2>
          <span className="text-[11px] text-[var(--accent-horizon)]">
            {isEn
              ? 'On 3 Jan, early western setting yields ~141–142 min total loss at 15°.'
              : '3 Ocak’ta batı yönünde erken batışla 15° kaybı yaklaşık 141–142 dakikadır.'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-xs border-collapse border border-[var(--border-hairline)]">
            <thead>
              <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                <th className="py-1.5 px-2.5 text-left font-medium">{isEn ? 'Date' : 'Tarih'}</th>
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? '0° flat horizon (live / draft)' : '0° düz ufuk (canlı / taslak)'}</th>
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? '5° low obstacle' : '5° alçak engel'}</th>
                <th className="py-1.5 px-2 text-left font-medium">{isEn ? '15° high obstacle (live / draft)' : '15° yüksek engel (canlı / taslak)'}</th>
                <th className="py-1.5 px-2 text-right font-medium">{isEn ? '15° loss' : '15° kayıp'}</th>
                <th className="py-1.5 px-2.5 text-right font-medium">{isEn ? '21:00 alt.' : '21:00 yük.'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] font-mono tabular-nums">
              {auditData.map((row) => (
                <tr key={row.date}>
                  <td className="py-1.5 px-2.5 font-sans font-medium text-[var(--text-primary)]">
                    {formatDateDisplay(row.date, lang, 'long')}
                  </td>
                  <td className="py-1.5 px-2">
                    {row.r0.localFirst}–{row.r0.localLast} ({row.r0.localMinutes} {unit})
                    <div className="text-[10px] text-[var(--text-muted)]">{isEn ? 'Draft:' : 'Taslak:'} {row.ref.flatRange}</div>
                  </td>
                  <td className="py-1.5 px-2 text-[var(--text-secondary)]">
                    {row.r5.localFirst}–{row.r5.localLast} ({row.r5.localMinutes} {unit})
                    <div className="text-[10px] text-[var(--text-muted)]">{isEn ? 'Loss:' : 'Kayıp:'} {row.r5.lostMinutes} {unit}</div>
                  </td>
                  <td className="py-1.5 px-2">
                    {row.r15.localFirst}–{row.r15.localLast} ({row.r15.localMinutes} {unit})
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {isEn ? 'Draft:' : 'Taslak:'}{' '}
                      {'high15Range' in row.ref
                        ? row.ref.high15Range
                        : isEn ? `start ≈ ${row.ref.high15Start}` : `başlangıç ≈ ${row.ref.high15Start}`}
                    </div>
                  </td>
                  <td className="py-1.5 px-2 text-right font-semibold text-[var(--accent-loss)]">{row.r15.lostMinutes} {unit}</td>
                  <td className="py-1.5 px-2.5 text-right text-[var(--accent-astro)]">{row.r0.at2100?.starAlt.toFixed(1)}°</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Şekil 5 Başlık + Legend + Sütun Grafik */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[12.5px] font-semibold text-[var(--text-primary)]">
              {isEn
                ? 'Fig. 5. Horizon-caused observing-window loss across three nights (min)'
                : 'Şekil 5. Üç gece için ufuk kaynaklı gözlem süresi kaybı (dk)'}
            </h3>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 inline-block bg-[var(--accent-horizon)] opacity-80" />
                {isEn ? '5° low obstacle' : '5° alçak engel'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 inline-block bg-[var(--accent-astro)]" />
                {isEn ? '15° high obstacle — east' : '15° yüksek engel — doğu'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 inline-block bg-[var(--accent-loss)]" />
                {isEn ? '15° high obstacle — east + west loss' : '15° yüksek engel — doğu + batı kaybı'}
              </span>
            </div>
          </div>

          <svg
            viewBox="0 0 640 170"
            className="w-full h-auto block bg-[var(--svg-paper)] border border-[var(--border-hairline)] rounded-[2px]"
            role="img"
            aria-label={isEn ? 'Bar chart of lost observing minutes for 5° and 15° obstacles over three nights' : 'Üç gecede 5 ve 15 derece engel kaynaklı kayıp dakika sütun grafiği'}
          >
            {[0, 50, 100, 150].map((v) => {
              const y = CHART_BASE - (v / CHART_MAX) * CHART_H;
              return (
                <g key={v}>
                  <line x1={52} y1={y} x2={610} y2={y} stroke="var(--svg-grid)" strokeWidth={0.8} />
                  <text x={44} y={y + 3} textAnchor="end" fill="var(--svg-label-muted)" fontSize="9" className="font-mono">
                    {v}
                  </text>
                </g>
              );
            })}
            <line x1={52} y1={CHART_BASE} x2={610} y2={CHART_BASE} stroke="var(--border-axis)" strokeWidth={0.95} />

            {auditData.map((row, idx) => {
              const cx = 148 + idx * 176;
              const h5 = (row.r5.lostMinutes / CHART_MAX) * CHART_H;
              const h15 = (row.r15.lostMinutes / CHART_MAX) * CHART_H;
              const isJan3 = row.date === '2027-01-03';
              return (
                <g key={row.date}>
                  <rect x={cx - 38} y={CHART_BASE - h5} width={32} height={h5} fill="var(--accent-horizon)" fillOpacity={0.8} />
                  <text x={cx - 22} y={CHART_BASE - h5 - 5} textAnchor="middle" fill="var(--svg-label-muted)" fontSize="9" className="font-mono">
                    {row.r5.lostMinutes}
                  </text>
                  <rect x={cx + 2} y={CHART_BASE - h15} width={36} height={h15} fill={isJan3 ? 'var(--accent-loss)' : 'var(--accent-astro)'} />
                  <text x={cx + 20} y={CHART_BASE - h15 - 5} textAnchor="middle" fill="var(--svg-label)" fontSize="9.5" fontWeight="600" className="font-mono">
                    {row.r15.lostMinutes}
                  </text>
                  <text x={cx} y={CHART_BASE + 16} textAnchor="middle" fill="var(--svg-label)" fontSize="10">
                    {formatDateDisplay(row.date, lang, 'long')}
                  </text>
                </g>
              );
            })}
            <text x={14} y={(CHART_TOP + CHART_BASE) / 2} transform={`rotate(-90 14 ${(CHART_TOP + CHART_BASE) / 2})`} textAnchor="middle" fill="var(--svg-label-muted)" fontSize="9">
              {isEn ? 'Loss (min)' : 'Kayıp (dk)'}
            </text>
          </svg>
        </div>
      </section>

      {/* Formüller + Ziyaretçi Gözlem Kartı */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="lg:col-span-6 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
          <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
            {isEn ? 'Calculation method and assumptions' : 'Hesaplama yöntemi ve kabuller'}
          </h3>
          <div className="p-2.5 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-[2px]">
            <strong className="text-[var(--text-primary)]">
              {isEn ? 'J2000 day count and sidereal time:' : 'J2000 gün sayısı ve yıldız zamanı:'}
            </strong>{' '}
            {isEn
              ? 'd = JD − 2451545.0. Local Sidereal Time (LST) is derived from GMST/GAST and longitude; hour angle converts to altitude and azimuth via spherical trigonometry.'
              : 'd = JD − 2451545.0. GMST/GAST ve boylam ile Yerel Yıldız Zamanı (LST) bulunur; saat açısı küresel trigonometri ile yükseklik ve azimuta çevrilir.'}
          </div>
          <div className="p-2.5 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-[2px]">
            <strong className="text-[var(--text-primary)]">
              {isEn ? 'Sun ≤ −18° (astronomical darkness):' : 'Güneş ≤ −18° (astronomik karanlık):'}
            </strong>{' '}
            {isEn
              ? 'The sky reaches astronomical darkness when the Sun center is at least 18° below the horizon.'
              : 'Güneş merkezi ufkun en az 18° altındayken gökyüzü astronomik karanlığa ulaşır.'}
          </div>
          <div className="p-2.5 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-[2px]">
            <strong className="text-[var(--text-primary)]">
              {isEn ? 'Moon ≤ −2° safety margin:' : 'Ay ≤ −2° güvenlik payı:'}
            </strong>{' '}
            {isEn
              ? 'Applied to account for angular uncertainty in the simplified ecliptic lunar model in Appendix 2.'
              : 'Ek 2’deki basitleştirilmiş ekliptik Ay hesabındaki açısal belirsizlik için konulan sınırdır.'}
          </div>
          <div className="p-2.5 border border-[var(--border-hairline)] rounded-[2px]">
            <strong className="text-[var(--text-primary)]">
              {isEn ? 'Accuracy limit:' : 'Doğruluk sınırı:'}
            </strong>{' '}
            {isEn
              ? 'Does not claim 1-minute absolute accuracy due to atmospheric refraction, true micro-horizon geometry, and approximate lunar position.'
              : 'Atmosfer kırılması, gerçek mikro-ufuk ve yaklaşık Ay konumu nedeniyle 1 dakikalık mutlak doğruluk iddiası taşımaz.'}
          </div>
        </section>

        {/* TR / EN Ziyaretçi Gözlem Kartı */}
        <section className="lg:col-span-6 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
              {isEn ? `Visitor observation card (${isCardTr ? 'TR' : 'EN'})` : `Ziyaretçi gözlem kartı (${isCardTr ? 'TR' : 'EN'})`}
            </h3>
            <div className="flex items-center gap-1.5">
              <div className="inline-flex border border-[var(--border-hairline)] rounded-[2px]">
                <button
                  type="button"
                  onClick={() => onChangeCardLanguage('tr')}
                  className={`px-2.5 py-0.5 text-[11px] font-mono ${isCardTr ? 'bg-[var(--bg-surface-alt)] text-[var(--accent-astro)] font-semibold' : 'text-[var(--text-muted)]'}`}
                >
                  TR
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCardLanguage('en')}
                  className={`px-2.5 py-0.5 text-[11px] font-mono border-l border-[var(--border-hairline)] ${!isCardTr ? 'bg-[var(--bg-surface-alt)] text-[var(--accent-astro)] font-semibold' : 'text-[var(--text-muted)]'}`}
                >
                  EN
                </button>
              </div>
              <button
                type="button"
                onClick={onPrint}
                className="px-2.5 py-0.5 text-[11px] border border-[var(--border-hairline)] rounded-[2px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {isEn ? 'Print' : 'Yazdır'}
              </button>
            </div>
          </div>

          <div className="p-4 border border-[var(--border-strong)] bg-[var(--svg-paper)] rounded-[2px] space-y-3">
            <div className="flex items-start justify-between border-b border-[var(--border-hairline)] pb-2 gap-2">
              <div>
                <div className="text-[10px] font-mono text-[var(--accent-astro)]">
                  {isCardTr ? 'KULA-SALİHLİ UNESCO KÜRESEL JEOPARKI' : 'KULA-SALIHLI UNESCO GLOBAL GEOPARK'}
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {isCardTr ? 'Gece Gökyüzü Gözlem Kartı' : 'Night Sky Observation Card'}
                </div>
                <div className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                  {getScenarioLabel(activeSite.horizon, cardLanguage)}
                </div>
              </div>
              <div className="text-right font-mono text-[11px] text-[var(--text-secondary)] shrink-0">
                {formatDateDisplay(selectedDate, cardLanguage, 'long')} · {isCardTr ? 'TSİ' : 'TRT'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[10px] text-[var(--text-muted)]">{isCardTr ? 'Gözlem noktası' : 'Observation site'}</div>
                <div className="font-semibold text-[var(--text-primary)]">{cardSiteLoc.name}</div>
                <div className="font-mono text-[10.5px] text-[var(--text-secondary)]">
                  {formatCoords(activeSite.latitude, activeSite.longitude, cardLanguage, 4)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--text-muted)]">{isCardTr ? 'Hedef yıldız' : 'Target star'}</div>
                <div className="font-semibold text-[var(--accent-astro)]">
                  {selectedStar.name} ({selectedStar.bayer})
                </div>
                <div className="text-[10.5px] text-[var(--text-secondary)]">
                  {isCardTr ? selectedStar.constellationTr : selectedStar.constellationEn} · {selectedStar.mag.toFixed(2)} mag
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 border border-[var(--border-hairline)] divide-x divide-[var(--border-hairline)] text-center">
              <div className="p-2">
                <div className="text-[10px] text-[var(--text-muted)]">{isCardTr ? 'İlk görünme' : 'First visible'}</div>
                <div className="font-mono text-sm font-semibold text-[var(--accent-valid)]">{activeScan.localFirst ?? '—'}</div>
              </div>
              <div className="p-2">
                <div className="text-[10px] text-[var(--text-muted)]">{isCardTr ? 'Son görünme' : 'Last visible'}</div>
                <div className="font-mono text-sm font-semibold text-[var(--text-primary)]">{activeScan.localLast ?? '—'}</div>
              </div>
              <div className="p-2">
                <div className="text-[10px] text-[var(--text-muted)]">{isCardTr ? 'Süre / kayıp' : 'Window / lost'}</div>
                <div className="font-mono text-[13px] font-semibold text-[var(--accent-astro)] whitespace-nowrap">
                  {activeScan.localMinutes} {cardUnit} / <span className="text-[var(--accent-loss)]">−{activeScan.lostMinutes} {cardUnit}</span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {isCardTr
                ? `Saat 21:00 TSİ’de ${selectedStar.name}, ${activeScan.at2100 ? `${activeScan.at2100.starAlt.toFixed(1)}° yükseklik ve ${getAzimuthDirectionTr(activeScan.at2100.starAz)} yönündedir` : 'ufuk altındadır'}. Gece gözleminde karanlık uyumunu korumak için kırmızı ışık kullanılması önerilir.`
                : `At 21:00 TRT (UTC+3), ${selectedStar.name} is at ${activeScan.at2100 ? `${activeScan.at2100.starAlt.toFixed(1)}° altitude toward ${getAzimuthDirectionEn(activeScan.at2100.starAz)}` : 'below the horizon'}. Use a red flashlight during night observation to preserve dark adaptation.`}
            </p>
            <div className="text-[10px] text-[var(--text-muted)] border-t border-[var(--border-hairline)] pt-2">
              {isCardTr
                ? 'Model ön hesabıdır; yerel ufuk açısı ve bulutluluk sahada doğrulanmalıdır.'
                : 'Preliminary model estimate; actual horizon angle and cloud cover must be verified on site.'}
            </div>
          </div>
        </section>
      </div>

      {/* Kaynakça */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px] p-4">
        <h3 className="text-[13px] font-semibold text-[var(--text-primary)] mb-2.5">
          {isEn ? 'Bibliography (TÜBİTAK 2204-A draft)' : 'Kaynakça (TÜBİTAK 2204-A taslağı)'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1 text-[11px] text-[var(--text-secondary)] leading-relaxed">
          {refs.map((ref) => (
            <p key={ref}>{ref}</p>
          ))}
        </div>
      </section>
    </div>
  );
};
