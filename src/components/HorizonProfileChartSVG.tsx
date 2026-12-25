import React, { useMemo } from 'react';
import { interpolateDir72, interpolateDir8 } from '../lib/astronomy';
import { Lang } from '../lib/i18n';
import { HorizonProfile } from '../types/kula';

interface HorizonProfileChartSVGProps {
  horizon: HorizonProfile;
  targetAzAt2100?: number;
  lang: Lang;
}

const W = 760;
const H = 186;
const PAD = { top: 22, right: 26, bottom: 30, left: 42 };
const PW = W - PAD.left - PAD.right;
const PH = H - PAD.top - PAD.bottom;

export const HorizonProfileChartSVG: React.FC<HorizonProfileChartSVGProps> = ({
  horizon,
  targetAzAt2100,
  lang,
}) => {
  const isEn = lang === 'en';

  const maxAlt = useMemo(() => {
    const vals8 = Object.values(horizon.dir8);
    const vals72 = horizon.dir72.map((p) => p.altitude ?? 0);
    const rawMax = Math.max(0, ...vals8, ...vals72);
    if (rawMax <= 25) return 25;
    return Math.ceil((rawMax + 2) / 10) * 10;
  }, [horizon]);

  const yTicks = useMemo(() => {
    const step = maxAlt <= 25 ? 5 : 10;
    const out: number[] = [];
    for (let v = 0; v <= maxAlt; v += step) out.push(v);
    return out;
  }, [maxAlt]);

  const allProfilesEmpty = useMemo(() => {
    const any8 = Object.values(horizon.dir8).some((v) => v > 0);
    const any72 = horizon.dir72.some((p) => p.altitude !== null && p.altitude > 0);
    return !any8 && !any72;
  }, [horizon.dir8, horizon.dir72]);

  const x = (az: number) => PAD.left + (az / 360) * PW;
  const y = (alt: number) => PAD.top + PH - (Math.max(0, Math.min(maxAlt, alt)) / maxAlt) * PH;

  const path8 = useMemo(() => {
    const pts: string[] = [];
    for (let az = 0; az <= 360; az += 5) {
      pts.push(`${az === 0 ? 'M' : 'L'} ${x(az).toFixed(1)} ${y(interpolateDir8(az % 360, horizon.dir8)).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [horizon.dir8, maxAlt]);

  const path72 = useMemo(() => {
    const pts: string[] = [];
    for (let az = 0; az <= 360; az += 5) {
      pts.push(`${az === 0 ? 'M' : 'L'} ${x(az).toFixed(1)} ${y(interpolateDir72(az % 360, horizon.dir72)).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [horizon.dir72, maxAlt]);

  const area72 = `${path72} L ${x(360).toFixed(1)} ${y(0).toFixed(1)} L ${x(0).toFixed(1)} ${y(0).toFixed(1)} Z`;

  const cardinals = isEn
    ? [
        { az: 0, label: 'N (0°)' },
        { az: 45, label: 'NE' },
        { az: 90, label: 'E (90°)' },
        { az: 135, label: 'SE' },
        { az: 180, label: 'S (180°)' },
        { az: 225, label: 'SW' },
        { az: 270, label: 'W (270°)' },
        { az: 315, label: 'NW' },
        { az: 360, label: 'N (360°)' },
      ]
    : [
        { az: 0, label: 'K (0°)' },
        { az: 45, label: 'KD' },
        { az: 90, label: 'D (90°)' },
        { az: 135, label: 'GD' },
        { az: 180, label: 'G (180°)' },
        { az: 225, label: 'GB' },
        { az: 270, label: 'B (270°)' },
        { az: 315, label: 'KB' },
        { az: 360, label: 'K (360°)' },
      ];

  const haloStyle: React.CSSProperties = {
    paintOrder: 'stroke',
    stroke: 'var(--panel-bg)',
    strokeWidth: 3.5,
    strokeLinejoin: 'round',
  };

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mb-2 text-[11px] text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-0.5 inline-block border-t-2 border-dashed border-[var(--accent-astro)]" />
          {isEn ? '8-dir linear profile' : '8 yön doğrusal profil'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-0.5 inline-block bg-[var(--accent-horizon)]" />
          {isEn ? '72-pt (5°) detailed profile' : '72 nokta (5°) detaylı profil'}
        </span>
        {targetAzAt2100 !== undefined && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 inline-block bg-[var(--accent-valid)]" />
            {isEn
              ? `Target star 21:00 azimuth (${targetAzAt2100.toFixed(0)}°)`
              : `Hedef yıldız 21:00 yönü (${targetAzAt2100.toFixed(0)}°)`}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full max-h-[245px] h-auto block bg-[var(--svg-paper)] border border-[var(--border-hairline)] rounded-[2px]"
        role="img"
        aria-label={isEn ? 'Comparison of 8-direction linear and 72-point 5-degree horizon profiles' : '8 yön doğrusal profil ile 72 nokta 5 derece ufuk profili karşılaştırması'}
      >
        <defs>
          <pattern
            id="profileHatch"
            width="6"
            height="6"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--accent-horizon)" strokeWidth="1" strokeOpacity="0.4" />
          </pattern>
        </defs>

        {yTicks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} y1={y(t)} x2={PAD.left + PW} y2={y(t)} stroke="var(--svg-grid)" strokeWidth={0.8} />
            <line x1={PAD.left - 3} y1={y(t)} x2={PAD.left} y2={y(t)} stroke="var(--border-axis)" strokeWidth={0.85} />
            <text x={PAD.left - 7} y={y(t) + 3} textAnchor="end" fill="var(--svg-label-muted)" fontSize="9.2" className="font-mono tabular-nums">
              {t}°
            </text>
          </g>
        ))}

        {cardinals.map((c) => (
          <g key={c.az}>
            <line x1={x(c.az)} y1={PAD.top} x2={x(c.az)} y2={PAD.top + PH} stroke="var(--svg-grid)" strokeWidth={0.7} />
            <text x={x(c.az)} y={PAD.top + PH + 16} textAnchor="middle" fill="var(--svg-label-muted)" fontSize="9" className="font-mono tabular-nums">
              {c.label}
            </text>
          </g>
        ))}

        {targetAzAt2100 !== undefined && (
          <g>
            <line
              x1={x(Math.min(360, targetAzAt2100))}
              y1={PAD.top}
              x2={x(Math.min(360, targetAzAt2100))}
              y2={PAD.top + PH}
              stroke="var(--accent-valid)"
              strokeWidth={1.35}
              strokeDasharray="3 3"
            />
            <text
              x={x(Math.min(360, targetAzAt2100))}
              y={PAD.top - 6}
              textAnchor="middle"
              fill="var(--accent-valid)"
              fontSize="9.2"
              fontWeight="600"
              className="font-mono tabular-nums"
              style={haloStyle}
            >
              {targetAzAt2100.toFixed(0)}°
            </text>
          </g>
        )}

        <path d={area72} fill="var(--accent-horizon-soft)" />
        <path d={area72} fill="url(#profileHatch)" />
        <path d={path72} fill="none" stroke="var(--accent-horizon)" strokeWidth={1.6} />
        <path d={path8} fill="none" stroke="var(--accent-astro)" strokeWidth={1.5} strokeDasharray="5 3" />

        {horizon.mode === 'preset' && allProfilesEmpty && (
          <text
            x={PAD.left + PW / 2}
            y={PAD.top + PH / 2}
            textAnchor="middle"
            fill="var(--text-muted)"
            fontSize="10.5"
            style={haloStyle}
          >
            {isEn
              ? `Custom 8-dir / 72-pt profile not entered yet (Mode A ${horizon.presetDeg}° preset is active)`
              : `Özel 8 yön / 72 nokta profil henüz girilmedi (şu an Mod A ${horizon.presetDeg}° sabit engel etkin)`}
          </text>
        )}

        <rect x={PAD.left} y={PAD.top} width={PW} height={PH} fill="none" stroke="var(--border-axis)" strokeWidth={0.95} />
      </svg>
    </div>
  );
};
