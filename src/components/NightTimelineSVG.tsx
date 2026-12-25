import React, { useMemo, useRef } from 'react';
import { Lang } from '../lib/i18n';
import { MinuteSample } from '../types/kula';

interface NightTimelineSVGProps {
  samples: MinuteSample[];
  currentIndex: number;
  lostMinutes: number;
  moonVolkanMode: boolean;
  lang: Lang;
  onSelectIndex: (idx: number) => void;
}

const W = 540;
const H = 110;
const LEFT = 82;
const RIGHT = 16;
const PLOT_W = W - LEFT - RIGHT;

function xForIdx(idx: number): number {
  return LEFT + (idx / 839) * PLOT_W;
}

interface Segment {
  start: number;
  end: number;
  minutes: number;
}

function buildSegments(samples: MinuteSample[], predicate: (s: MinuteSample) => boolean): Segment[] {
  const out: Segment[] = [];
  let start: number | null = null;
  samples.forEach((s, i) => {
    const ok = predicate(s);
    if (ok && start === null) start = i;
    if ((!ok || i === samples.length - 1) && start !== null) {
      const end = ok ? i : i - 1;
      out.push({ start, end, minutes: end - start + 1 });
      start = null;
    }
  });
  return out;
}

export const NightTimelineSVG: React.FC<NightTimelineSVGProps> = ({
  samples,
  currentIndex,
  lostMinutes,
  moonVolkanMode,
  lang,
  onSelectIndex,
}) => {
  const isEn = lang === 'en';
  const unit = isEn ? 'min' : 'dk';
  const svgRef = useRef<SVGSVGElement | null>(null);

  const sunDarkSegs = useMemo(() => buildSegments(samples, (s) => s.isDarkSun), [samples]);
  const flatSegs = useMemo(() => buildSegments(samples, (s) => s.visibleFlat), [samples]);
  const localSegs = useMemo(() => buildSegments(samples, (s) => s.visibleLocal), [samples]);
  const lostSegs = useMemo(
    () => buildSegments(samples, (s) => s.visibleFlat && !s.visibleLocal),
    [samples]
  );

  const moonCrossings = useMemo(() => {
    const pts: Array<{ idx: number; label: string }> = [];
    for (let i = 1; i < samples.length; i++) {
      const prev = samples[i - 1];
      const cur = samples[i];
      if (prev.moonAlt <= -2 && cur.moonAlt > -2 && cur.isDarkSun) {
        pts.push({ idx: i, label: isEn ? `${cur.timeStr} Moon -2°` : `${cur.timeStr} Ay -2°` });
      }
      if (prev.moonAlt > -2 && cur.moonAlt <= -2 && cur.isDarkSun) {
        pts.push({ idx: i, label: isEn ? `${cur.timeStr} Moonset` : `${cur.timeStr} Ay batış` });
      }
    }
    return pts;
  }, [samples, isEn]);

  const ticks = [0, 120, 240, 360, 480, 600, 720, 839];

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const clamped = Math.max(LEFT, Math.min(LEFT + PLOT_W, relX));
    const idx = Math.round(((clamped - LEFT) / PLOT_W) * 839);
    onSelectIndex(idx);
  };

  const playX = xForIdx(currentIndex);
  const flatStartSample = flatSegs[0] ? samples[flatSegs[0].start] : null;
  const localStartSample = localSegs[0] ? samples[localSegs[0].start] : null;
  const lastLocalSeg = localSegs[localSegs.length - 1] ?? null;
  const localEndSample = lastLocalSeg ? samples[lastLocalSeg.end] : null;
  const hasMorningLossAfterLocal = Boolean(
    lastLocalSeg && lostSegs.some((ls) => ls.start > lastLocalSeg.end)
  );

  const haloStyle: React.CSSProperties = {
    paintOrder: 'stroke',
    stroke: 'var(--panel-bg)',
    strokeWidth: 3,
    strokeLinejoin: 'round',
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto block cursor-crosshair bg-[var(--panel-bg)] border border-[var(--border-hairline)] rounded-[2px]"
      onClick={handleClick}
      role="img"
      aria-label={isEn ? 'Night observation timeline (18:00–08:00 TRT)' : 'Gece gözlem zaman çizelgesi (18:00–08:00 TSİ)'}
    >
      <defs>
        <pattern
          id="timelineLossHatch"
          width="6"
          height="6"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--accent-loss)" strokeWidth="1.4" strokeOpacity="0.68" />
        </pattern>
      </defs>

      {ticks.map((idx) => {
        const x = xForIdx(idx);
        const label = idx === 839 ? '08:00' : samples[idx]?.timeStr ?? '';
        return (
          <g key={idx}>
            <line
              x1={x}
              y1={16}
              x2={x}
              y2={82}
              stroke={idx === 360 ? 'var(--svg-grid-major)' : 'var(--svg-grid)'}
              strokeWidth={idx === 360 ? 1 : 0.75}
              strokeDasharray={idx === 360 ? '2 2' : undefined}
            />
            <text
              x={x}
              y={98}
              textAnchor={idx === 0 ? 'start' : idx === 839 ? 'end' : 'middle'}
              fill="var(--svg-label-muted)"
              fontSize="8.8"
              className="font-mono tabular-nums"
            >
              {label}
            </text>
          </g>
        );
      })}

      {/* Satır 1: Güneş ≤ -18° */}
      <text x={LEFT - 7} y={29} textAnchor="end" fill="var(--text-secondary)" fontSize="9.2">
        {isEn ? 'Sun ≤ −18°' : 'Güneş ≤ −18°'}
      </text>
      <rect x={LEFT} y={20} width={PLOT_W} height={11} fill="var(--bg-surface-alt)" />
      {sunDarkSegs.map((s, i) => (
        <rect
          key={`sun-${i}`}
          x={xForIdx(s.start)}
          y={20}
          width={Math.max(1, xForIdx(s.end) - xForIdx(s.start))}
          height={11}
          fill="var(--sun-dark-bar)"
        />
      ))}

      {/* Satır 2: Düz ufuk (0°) */}
      <text x={LEFT - 7} y={48} textAnchor="end" fill="var(--text-secondary)" fontSize="9.2">
        {isEn ? 'Flat (0°)' : 'Düz ufuk (0°)'}
      </text>
      <rect x={LEFT} y={39} width={PLOT_W} height={11} fill="var(--bg-surface-alt)" />
      {flatSegs.map((s, i) => (
        <rect
          key={`flat-${i}`}
          x={xForIdx(s.start)}
          y={39}
          width={Math.max(1, xForIdx(s.end) - xForIdx(s.start))}
          height={11}
          fill="var(--accent-valid)"
          fillOpacity={0.62}
        />
      ))}
      {flatStartSample && flatSegs[0] && (
        <text
          x={xForIdx(flatSegs[0].start) - 3}
          y={48}
          textAnchor="end"
          fill="var(--svg-label)"
          fontSize="8"
          fontWeight="600"
          className="font-mono tabular-nums"
          style={haloStyle}
        >
          {flatStartSample.timeStr}
        </text>
      )}

      {/* Satır 3: Aktif ufuk + kayıp bölgeler */}
      <text x={LEFT - 7} y={69} textAnchor="end" fill="var(--text-primary)" fontSize="9.2" fontWeight="600">
        {isEn ? 'Active horizon' : 'Aktif ufuk'}
      </text>
      <rect x={LEFT} y={60} width={PLOT_W} height={14} fill="var(--bg-surface-alt)" />
      {localSegs.map((s, i) => (
        <rect
          key={`loc-${i}`}
          x={xForIdx(s.start)}
          y={60}
          width={Math.max(1, xForIdx(s.end) - xForIdx(s.start))}
          height={14}
          fill="var(--accent-valid)"
        />
      ))}

      {/* Kayıp bölgeler (akşam / sabah ayrı taranır) */}
      {lostSegs.map((s, i) => {
        const x1 = xForIdx(s.start);
        const w = Math.max(1, xForIdx(s.end) - x1);
        return (
          <g key={`lost-${i}`}>
            <rect x={x1} y={60} width={w} height={14} fill="var(--accent-loss-soft)" />
            <rect
              x={x1}
              y={60}
              width={w}
              height={14}
              fill="url(#timelineLossHatch)"
              stroke="var(--accent-loss)"
              strokeWidth={0.9}
            />
          </g>
        );
      })}

      {/* Ay -2° geçiş çizgisi */}
      {!moonVolkanMode &&
        moonCrossings.map((mc, i) => {
          const x = xForIdx(mc.idx);
          return (
            <g key={i}>
              <line x1={x} y1={16} x2={x} y2={82} stroke="var(--accent-moon)" strokeWidth={1.15} strokeDasharray="2 2" />
              <text
                x={x > W - 82 ? x - 3 : x + 3}
                y={12}
                textAnchor={x > W - 82 ? 'end' : 'start'}
                fill="var(--text-secondary)"
                fontSize="8.2"
                fontWeight="500"
                className="font-mono tabular-nums"
                style={haloStyle}
              >
                {mc.label}
              </text>
            </g>
          );
        })}

      {/* Canlı zaman işaretçisi (tüm etiket kutularının ALTINDA) */}
      <line x1={playX} y1={16} x2={playX} y2={82} stroke="var(--text-primary)" strokeWidth={1.25} />
      <polygon points={`${playX - 3.5},16 ${playX + 3.5},16 ${playX},21`} fill="var(--text-primary)" />

      {/* Yeşil "Aktif ufuk" çubuğu sol başlangıç saati — yüksek kontrastlı var(--panel-bg) kutucuk içinde */}
      {localStartSample && localSegs[0] && (() => {
        const startX = xForIdx(localSegs[0].start);
        const endX = xForIdx(localSegs[0].end);
        const segW = endX - startX;
        if (segW < 34) return null;
        const label = localStartSample.timeStr;
        const boxW = 30;
        return (
          <g>
            <rect
              x={startX + 3}
              y={61.8}
              width={boxW}
              height={10.4}
              rx={1}
              fill="var(--panel-bg)"
              fillOpacity={0.95}
              stroke="var(--accent-valid)"
              strokeWidth={0.6}
            />
            <text
              x={startX + 3 + boxW / 2}
              y={69.5}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="7.8"
              fontWeight="700"
              className="font-mono tabular-nums"
            >
              {label}
            </text>
          </g>
        );
      })()}

      {/* Bitiş saati (ör. 3 Ocak'ta erken batış 04:34) çubuğun sağ iç/üst kenarında */}
      {localEndSample && lastLocalSeg && (() => {
        const endX = xForIdx(lastLocalSeg.end);
        const startX = xForIdx(lastLocalSeg.start);
        const segW = endX - startX;
        if (segW < 78) return null;
        const label = localEndSample.timeStr;
        const boxW = 30;
        // Eğer sağında sabah kayıp kutusu varsa, çubuk sağ iç kenarına hizala; yoksa sağ kenarına
        const boxX = hasMorningLossAfterLocal ? endX - boxW - 3 : Math.min(LEFT + PLOT_W - boxW - 1, endX + 3);
        const textX = boxX + boxW / 2;
        if (!hasMorningLossAfterLocal && endX + boxW + 4 > W - RIGHT) {
          return (
            <g>
              <rect
                x={endX - boxW - 3}
                y={61.8}
                width={boxW}
                height={10.4}
                rx={1}
                fill="var(--panel-bg)"
                fillOpacity={0.95}
                stroke="var(--accent-valid)"
                strokeWidth={0.6}
              />
              <text
                x={endX - boxW / 2 - 3}
                y={69.5}
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="7.8"
                fontWeight="700"
                className="font-mono tabular-nums"
              >
                {label}
              </text>
            </g>
          );
        }
        return (
          <g>
            <rect
              x={boxX}
              y={61.8}
              width={boxW}
              height={10.4}
              rx={1}
              fill="var(--panel-bg)"
              fillOpacity={0.95}
              stroke="var(--accent-valid)"
              strokeWidth={0.6}
            />
            <text
              x={textX}
              y={69.5}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="7.8"
              fontWeight="700"
              className="font-mono tabular-nums"
            >
              {label}
            </text>
          </g>
        );
      })()}

      {/* Her kayıp segmentin kendi süresi (3 Ocak'ta sol 88 dk, sağ 54 dk ayrı kutucuk) */}
      {lostMinutes > 0 &&
        lostSegs.map((seg, i) => {
          if (seg.minutes < 5) return null;
          const x1 = xForIdx(seg.start);
          const w = Math.max(1, xForIdx(seg.end) - x1);
          const cx = x1 + w / 2;
          const txt = `${seg.minutes} ${unit}`;
          const boxW = Math.max(28, txt.length * 5.1 + 7);
          const clampedCx = Math.max(LEFT + boxW / 2, Math.min(LEFT + PLOT_W - boxW / 2, cx));
          return (
            <g key={`lost-lbl-${i}`}>
              <rect
                x={clampedCx - boxW / 2}
                y={61.5}
                width={boxW}
                height={11}
                rx={1}
                fill="var(--panel-bg)"
                stroke="var(--accent-loss)"
                strokeWidth={0.75}
              />
              <text
                x={clampedCx}
                y={69.5}
                textAnchor="middle"
                fill="var(--accent-loss)"
                fontSize="7.8"
                fontWeight="700"
                className="font-mono tabular-nums"
              >
                {txt}
              </text>
            </g>
          );
        })}
    </svg>
  );
};
