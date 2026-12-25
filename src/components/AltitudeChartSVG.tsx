import React, { useMemo, useRef, useState } from 'react';
import { Lang } from '../lib/i18n';
import { MinuteSample, NightScanResult, StarCatalogEntry } from '../types/kula';

interface AltitudeChartSVGProps {
  samples: MinuteSample[];
  scan: NightScanResult;
  currentIndex: number;
  targetStar: StarCatalogEntry;
  moonVolkanMode: boolean;
  lang: Lang;
  onSelectIndex: (idx: number) => void;
}

const W = 940;
const H = 282;
const PAD = { top: 26, right: 56, bottom: 44, left: 48 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

const MIN_ALT = -15;

function xForIdx(idx: number): number {
  return PAD.left + (idx / 839) * PLOT_W;
}

export const AltitudeChartSVG: React.FC<AltitudeChartSVGProps> = ({
  samples,
  scan,
  currentIndex,
  targetStar,
  moonVolkanMode,
  lang,
  onSelectIndex,
}) => {
  const isEn = lang === 'en';
  const unit = isEn ? 'min' : 'dk';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const dynamicMaxAlt = useMemo(() => {
    const peak = Math.max(40, ...samples.map((s) => Math.max(s.starAlt, s.obstacleAlt)));
    return Math.min(90, Math.ceil((peak + 8) / 15) * 15);
  }, [samples]);

  const yScale = (alt: number) => {
    const clamped = Math.max(MIN_ALT, Math.min(dynamicMaxAlt, alt));
    return PAD.top + PLOT_H - ((clamped - MIN_ALT) / (dynamicMaxAlt - MIN_ALT)) * PLOT_H;
  };

  const darkBands = useMemo(() => {
    const bands: Array<{ start: number; end: number }> = [];
    let s: number | null = null;
    samples.forEach((pt, i) => {
      if (pt.isDark && s === null) s = i;
      if ((!pt.isDark || i === samples.length - 1) && s !== null) {
        bands.push({ start: s, end: i });
        s = null;
      }
    });
    return bands;
  }, [samples]);

  const moonBlockedBands = useMemo(() => {
    if (moonVolkanMode) return [];
    const bands: Array<{ start: number; end: number }> = [];
    let s: number | null = null;
    samples.forEach((pt, i) => {
      const blocked = pt.isDarkSun && !pt.isDarkMoon;
      if (blocked && s === null) s = i;
      if ((!blocked || i === samples.length - 1) && s !== null) {
        bands.push({ start: s, end: i });
        s = null;
      }
    });
    return bands;
  }, [samples, moonVolkanMode]);

  const starPath = useMemo(
    () =>
      samples
        .filter((_, i) => i % 2 === 0 || i === samples.length - 1)
        .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xForIdx(s.index).toFixed(1)} ${yScale(s.starAlt).toFixed(1)}`)
        .join(' '),
    [samples, dynamicMaxAlt]
  );

  const moonPath = useMemo(
    () =>
      samples
        .filter((_, i) => i % 3 === 0 || i === samples.length - 1)
        .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xForIdx(s.index).toFixed(1)} ${yScale(s.moonAlt).toFixed(1)}`)
        .join(' '),
    [samples, dynamicMaxAlt]
  );

  const obstaclePath = useMemo(
    () =>
      samples
        .filter((_, i) => i % 2 === 0 || i === samples.length - 1)
        .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xForIdx(s.index).toFixed(1)} ${yScale(s.obstacleAlt).toFixed(1)}`)
        .join(' '),
    [samples, dynamicMaxAlt]
  );

  const visibleAreaPaths = useMemo(() => {
    const paths: string[] = [];
    let seg: MinuteSample[] = [];
    const flush = () => {
      if (seg.length < 2) {
        seg = [];
        return;
      }
      const top = seg.map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xForIdx(s.index).toFixed(1)} ${yScale(s.starAlt).toFixed(1)}`);
      const bot = [...seg].reverse().map((s) => `L ${xForIdx(s.index).toFixed(1)} ${yScale(Math.max(0, s.obstacleAlt)).toFixed(1)}`);
      paths.push(`${top.join(' ')} ${bot.join(' ')} Z`);
      seg = [];
    };
    samples.forEach((s, i) => {
      if (s.visibleLocal) {
        if (i % 2 === 0 || i === samples.length - 1) seg.push(s);
      } else {
        flush();
      }
    });
    flush();
    return paths;
  }, [samples, dynamicMaxAlt]);

  const lostAreaPaths = useMemo(() => {
    let seg: MinuteSample[] = [];
    const regions: Array<{ d: string; labelX: number; labelY: number; minutes: number }> = [];
    const flush = (endIdx: number) => {
      if (seg.length < 2) {
        seg = [];
        return;
      }
      const startIdx = seg[0].index;
      const top = seg.map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${xForIdx(s.index).toFixed(1)} ${yScale(s.starAlt).toFixed(1)}`);
      const bot = [...seg].reverse().map((s) => `L ${xForIdx(s.index).toFixed(1)} ${yScale(0).toFixed(1)}`);
      const midSample = seg[Math.floor(seg.length / 2)];
      regions.push({
        d: `${top.join(' ')} ${bot.join(' ')} Z`,
        labelX: xForIdx(midSample.index),
        labelY: yScale(Math.max(3, Math.min(7, midSample.starAlt / 2))),
        minutes: endIdx - startIdx + 1,
      });
      seg = [];
    };
    let inLost = false;
    samples.forEach((s, i) => {
      const lost = s.isDark && s.starAlt > 0 && s.starAlt <= s.obstacleAlt;
      if (lost) {
        inLost = true;
        if (i % 2 === 0 || i === samples.length - 1) seg.push(s);
      } else if (inLost) {
        flush(i - 1);
        inLost = false;
      }
    });
    if (inLost) flush(samples.length - 1);
    return regions;
  }, [samples, dynamicMaxAlt]);

  const annotations = useMemo(() => {
    const first0 = samples.find((s) => s.visibleFlat);
    const first15 = samples.find((s) => s.visible15);
    const peak = samples.reduce((best, s) => (s.starAlt > best.starAlt ? s : best), samples[0]);
    const moonRise = !moonVolkanMode
      ? samples.find((s, i) => i > 0 && samples[i - 1].moonAlt <= -2 && s.moonAlt > -2 && s.isDarkSun)
      : undefined;
    return { first0, first15, peak, moonRise };
  }, [samples, moonVolkanMode]);

  const timeTicks = [0, 120, 240, 360, 480, 600, 720, 839];
  const yTicks = [-15, 0, 5, 15, 30, 45, 60, 75, 90].filter((v) => v <= dynamicMaxAlt);

  const handlePointer = (e: React.MouseEvent<SVGSVGElement>, commit: boolean) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const clamped = Math.max(PAD.left, Math.min(PAD.left + PLOT_W, relX));
    const idx = Math.round(((clamped - PAD.left) / PLOT_W) * 839);
    setHoverIdx(idx);
    if (commit) onSelectIndex(idx);
  };

  const inspected = hoverIdx !== null ? samples[hoverIdx] : samples[currentIndex];
  const active = samples[currentIndex];
  const playX = xForIdx(currentIndex);

  const haloStyle: React.CSSProperties = {
    paintOrder: 'stroke',
    stroke: 'var(--panel-bg)',
    strokeWidth: 4,
    strokeLinejoin: 'round',
  };

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-[11px] text-[var(--text-secondary)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 inline-block bg-[var(--accent-astro)]" />
            {isEn ? `${targetStar.name} altitude` : `${targetStar.name} yüksekliği`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 inline-block bg-[var(--accent-horizon)]" />
            {isEn ? 'Active horizon obstacle' : 'Aktif ufuk engeli'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 inline-block border-t border-dashed border-[var(--accent-moon)]" />
            {isEn ? 'Moon altitude' : 'Ay yüksekliği'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2 inline-block border border-[var(--accent-valid)] bg-[var(--accent-valid-soft)]" />
            {isEn ? 'Observing window' : 'Uygun pencere'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2 inline-block border border-[var(--accent-loss)] bg-[var(--accent-loss-soft)]" />
            {isEn ? 'Lost region' : 'Kayıp bölge'}
          </span>
        </div>
        {inspected && (
          <div className="font-mono tabular-nums text-[11px] text-[var(--text-primary)]">
            {isEn
              ? `${inspected.timeStr} TRT · Star ${inspected.starAlt.toFixed(1)}° · Obs ${inspected.obstacleAlt.toFixed(1)}° · Moon ${inspected.moonAlt.toFixed(1)}° · Sun ${inspected.sunAlt.toFixed(1)}°`
              : `${inspected.timeStr} TSİ · Yıldız ${inspected.starAlt.toFixed(1)}° · Engel ${inspected.obstacleAlt.toFixed(1)}° · Ay ${inspected.moonAlt.toFixed(1)}° · Güneş ${inspected.sunAlt.toFixed(1)}°`}
          </div>
        )}
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block cursor-crosshair bg-[var(--panel-bg)] border border-[var(--border-hairline)] rounded-[2px]"
        onMouseMove={(e) => handlePointer(e, false)}
        onMouseLeave={() => setHoverIdx(null)}
        onClick={(e) => handlePointer(e, true)}
        role="img"
        aria-label={isEn ? 'Altitude–time curve (18:00–08:00 TRT)' : 'Yükseklik–zaman eğrisi (18:00–08:00 TSİ)'}
      >
        <defs>
          <clipPath id="pubPlotClip">
            <rect x={PAD.left} y={PAD.top} width={PLOT_W} height={PLOT_H} />
          </clipPath>
          <pattern
            id="lossAreaHatch"
            width="6"
            height="6"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--accent-loss)" strokeWidth="1.1" strokeOpacity="0.52" />
          </pattern>
        </defs>

        {darkBands.map((b, idx) => (
          <rect
            key={`dk-${idx}`}
            x={xForIdx(b.start)}
            y={PAD.top}
            width={Math.max(1, xForIdx(b.end) - xForIdx(b.start))}
            height={PLOT_H}
            fill="var(--svg-dark-band)"
          />
        ))}
        {moonBlockedBands.map((b, idx) => (
          <rect
            key={`mb-${idx}`}
            x={xForIdx(b.start)}
            y={PAD.top}
            width={Math.max(1, xForIdx(b.end) - xForIdx(b.start))}
            height={PLOT_H}
            fill="var(--svg-moon-band)"
          />
        ))}

        {yTicks.map((alt) => {
          const y = yScale(alt);
          const isZero = alt === 0;
          const isRef = alt === 5 || alt === 15;
          return (
            <g key={alt}>
              <line
                x1={PAD.left}
                y1={y}
                x2={PAD.left + PLOT_W}
                y2={y}
                stroke={isZero ? 'var(--border-axis)' : isRef ? 'var(--svg-grid-major)' : 'var(--svg-grid)'}
                strokeWidth={isZero ? 1.1 : 0.85}
                strokeDasharray={isRef ? '4 3' : undefined}
              />
              <line x1={PAD.left - 4} y1={y} x2={PAD.left} y2={y} stroke="var(--border-axis)" strokeWidth={1} />
              <text
                x={PAD.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fill={isZero || isRef ? 'var(--svg-label)' : 'var(--svg-label-muted)'}
                fontSize="10"
                fontWeight={isZero || isRef ? '600' : '400'}
                className="font-mono tabular-nums"
              >
                {alt}°
              </text>
              {isRef && (
                <text
                  x={PAD.left + PLOT_W + 6}
                  y={y + 3}
                  textAnchor="start"
                  fill="var(--svg-label-muted)"
                  fontSize="9"
                  fontWeight="500"
                  className="font-mono"
                >
                  {alt}° ref
                </text>
              )}
            </g>
          );
        })}

        {timeTicks.map((idx) => {
          const x = xForIdx(idx);
          const label = idx === 839 ? '08:00' : samples[idx]?.timeStr ?? '';
          const isMidnight = idx === 360;
          return (
            <g key={idx}>
              <line
                x1={x}
                y1={PAD.top}
                x2={x}
                y2={PAD.top + PLOT_H}
                stroke={isMidnight ? 'var(--svg-grid-major)' : 'var(--svg-grid)'}
                strokeWidth={isMidnight ? 1 : 0.75}
                strokeDasharray={isMidnight ? '3 3' : undefined}
              />
              <line x1={x} y1={PAD.top + PLOT_H} x2={x} y2={PAD.top + PLOT_H + 4} stroke="var(--border-axis)" strokeWidth={1} />
              <text
                x={x}
                y={PAD.top + PLOT_H + 17}
                textAnchor="middle"
                fill={isMidnight ? 'var(--svg-label)' : 'var(--svg-label-muted)'}
                fontSize="10"
                fontWeight={isMidnight ? '600' : '400'}
                className="font-mono tabular-nums"
              >
                {label}
              </text>
              {isMidnight && (
                <text x={x} y={PAD.top + PLOT_H + 30} textAnchor="middle" fill="var(--svg-label-muted)" fontSize="8.5">
                  {isEn ? 'midnight' : 'gece yarısı'}
                </text>
              )}
            </g>
          );
        })}

        <g clipPath="url(#pubPlotClip)">
          {visibleAreaPaths.map((d, i) => (
            <path key={`v-${i}`} d={d} fill="var(--accent-valid-soft)" />
          ))}
          {lostAreaPaths.map((r, i) => (
            <g key={`l-${i}`}>
              <path d={r.d} fill="var(--accent-loss-soft)" />
              <path d={r.d} fill="url(#lossAreaHatch)" />
            </g>
          ))}
          <path d={moonPath} fill="none" stroke="var(--accent-moon)" strokeWidth={1.2} strokeDasharray="4 3" strokeOpacity={moonVolkanMode ? 0.95 : 0.75} />
          <path d={obstaclePath} fill="none" stroke="var(--accent-horizon)" strokeWidth={1.8} />
          <path d={starPath} fill="none" stroke="var(--accent-astro)" strokeWidth={2.2} />
        </g>

        <rect x={PAD.left} y={PAD.top} width={PLOT_W} height={PLOT_H} fill="none" stroke="var(--border-axis)" strokeWidth={1.1} />

        {hoverIdx !== null && (
          <line x1={xForIdx(hoverIdx)} y1={PAD.top} x2={xForIdx(hoverIdx)} y2={PAD.top + PLOT_H} stroke="var(--svg-label-muted)" strokeWidth={0.9} strokeDasharray="2 2" />
        )}
        <line x1={playX} y1={PAD.top} x2={playX} y2={PAD.top + PLOT_H} stroke="var(--svg-label)" strokeWidth={1.15} strokeOpacity={0.7} />
        {active && (
          <circle
            cx={playX}
            cy={yScale(active.starAlt)}
            r={4}
            fill={active.visibleLocal ? 'var(--accent-valid)' : active.starAlt > 0 ? 'var(--accent-loss)' : 'var(--accent-astro)'}
            stroke="var(--panel-bg)"
            strokeWidth={1.4}
          />
        )}

        {annotations.first0 && (
          <g>
            <circle cx={xForIdx(annotations.first0.index)} cy={yScale(0)} r={3} fill="var(--accent-valid)" stroke="var(--panel-bg)" strokeWidth={1} />
            <text
              x={xForIdx(annotations.first0.index) + 4}
              y={yScale(0) + 14}
              textAnchor="start"
              fill="var(--svg-label)"
              fontSize="9"
              fontWeight="600"
              className="font-mono tabular-nums"
              style={haloStyle}
            >
              0°: {annotations.first0.timeStr}
            </text>
          </g>
        )}

        {annotations.first15 && (
          <g>
            <circle cx={xForIdx(annotations.first15.index)} cy={yScale(15)} r={3} fill="var(--accent-horizon)" stroke="var(--panel-bg)" strokeWidth={1} />
            <text
              x={xForIdx(annotations.first15.index) + 8}
              y={yScale(15) - 7}
              textAnchor="start"
              fill="var(--svg-label)"
              fontSize="9"
              fontWeight="600"
              className="font-mono tabular-nums"
              style={haloStyle}
            >
              15°: {annotations.first15.timeStr}
            </text>
          </g>
        )}

        {annotations.peak && annotations.peak.starAlt > 5 && (
          <g>
            <circle cx={xForIdx(annotations.peak.index)} cy={yScale(annotations.peak.starAlt)} r={2.8} fill="var(--accent-astro)" stroke="var(--panel-bg)" strokeWidth={1} />
            <text
              x={xForIdx(annotations.peak.index)}
              y={yScale(annotations.peak.starAlt) - 9}
              textAnchor="middle"
              fill="var(--svg-label)"
              fontSize="9"
              fontWeight="600"
              className="font-mono tabular-nums"
              style={haloStyle}
            >
              {isEn ? 'Peak' : 'Zirve'} {annotations.peak.starAlt.toFixed(1)}° ({annotations.peak.timeStr})
            </text>
          </g>
        )}

        {annotations.moonRise && (
          <g>
            <line x1={xForIdx(annotations.moonRise.index)} y1={PAD.top} x2={xForIdx(annotations.moonRise.index)} y2={PAD.top + PLOT_H} stroke="var(--accent-moon)" strokeWidth={1.1} strokeDasharray="2 2" />
            <text
              x={xForIdx(annotations.moonRise.index) + 5}
              y={PAD.top + 13}
              textAnchor="start"
              fill="var(--svg-label-muted)"
              fontSize="9"
              fontWeight="600"
              className="font-mono tabular-nums"
              style={haloStyle}
            >
              {annotations.moonRise.timeStr} ({isEn ? 'Moon -2°' : 'Ay -2°'})
            </text>
          </g>
        )}

        {scan.lostMinutes > 0 &&
          lostAreaPaths.map((r, i) => (
            <text
              key={`loss-txt-${i}`}
              x={r.labelX}
              y={r.labelY + 3}
              textAnchor="middle"
              fill="var(--accent-loss)"
              fontSize="9"
              fontWeight="700"
              className="font-mono tabular-nums"
              style={haloStyle}
            >
              {r.minutes} {unit}
            </text>
          ))}

        <text x={14} y={PAD.top + PLOT_H / 2} transform={`rotate(-90 14 ${PAD.top + PLOT_H / 2})`} textAnchor="middle" fill="var(--svg-label-muted)" fontSize="10" fontWeight="500">
          {isEn ? 'Altitude (°)' : 'Yükseklik (°)'}
        </text>
      </svg>

      <p className="mt-1.5 text-[11px] text-[var(--text-muted)] leading-relaxed">
        {isEn
          ? 'Note: Model estimate; does not claim 1-minute absolute accuracy due to atmospheric refraction, micro-horizon geometry, and simplified lunar orbit. Click on the plot to select the active time.'
          : 'Not: Model hesabıdır; atmosfer kırılması, gerçek mikro-ufuk geometrisi ve basitleştirilmiş Ay yörüngesi nedeniyle 1 dakikalık mutlak doğruluk iddiası taşımaz. Grafik üzerine tıklanarak aktif zaman seçilebilir.'}
      </p>
    </div>
  );
};
