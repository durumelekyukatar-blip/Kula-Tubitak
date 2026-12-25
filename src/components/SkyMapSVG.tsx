import React, { useMemo, useState } from 'react';
import {
  BRIGHT_STARS,
  DEG2RAD,
  equatorialToHorizontal,
  getActiveObstacleAlt,
  interpolateDir8,
} from '../lib/astronomy';
import { Lang } from '../lib/i18n';
import {
  HorizonProfile,
  MinuteSample,
  StarCatalogEntry,
} from '../types/kula';

interface SkyMapSVGProps {
  lat: number;
  lon: number;
  currentSample: MinuteSample;
  samples: MinuteSample[];
  targetStar: StarCatalogEntry;
  horizon: HorizonProfile;
  showLightDomes: boolean;
  showDir8Overlay: boolean;
  moonVolkanMode: boolean;
  lang: Lang;
  onSelectStar?: (starId: string) => void;
}

const SIZE = 600;
const CENTER = SIZE / 2;
const RADIUS = 216; // 84px dış boşluk: K/G/D/B ve 150°/210° %100 görünür

const CONSTELLATION_PAIRS: Array<[string, string]> = [
  ['betelgeuse', 'bellatrix'],
  ['betelgeuse', 'alnitak'],
  ['bellatrix', 'alnilam'],
  ['alnitak', 'alnilam'],
  ['alnitak', 'rigel'],
  ['alnilam', 'rigel'],
  ['sirius', 'adhara'],
  ['castor', 'pollux'],
  ['aldebaran', 'elnath'],
  ['dubhe', 'alioth'],
  ['vega', 'deneb'],
  ['vega', 'altair'],
  ['deneb', 'altair'],
];

function altAzToXY(altDeg: number, azDeg: number): { x: number; y: number } {
  const r = Math.max(0, Math.min(1, (90 - altDeg) / 90)) * RADIUS;
  const azRad = azDeg * DEG2RAD;
  const x = CENTER - r * Math.sin(azRad); // Doğu solda
  const y = CENTER - r * Math.cos(azRad); // Kuzey üstte
  return { x, y };
}

function describeArcSector(
  startAz: number,
  endAz: number,
  innerAlt: number,
  outerAlt: number
): string {
  const steps = 28;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const az = startAz + ((endAz - startAz) * i) / steps;
    const p = altAzToXY(outerAlt, az);
    pts.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  for (let i = steps; i >= 0; i--) {
    const az = startAz + ((endAz - startAz) * i) / steps;
    const p = altAzToXY(innerAlt, az);
    pts.push(`L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  pts.push('Z');
  return pts.join(' ');
}

export const SkyMapSVG: React.FC<SkyMapSVGProps> = ({
  lat,
  lon,
  currentSample,
  samples,
  targetStar,
  horizon,
  showLightDomes,
  showDir8Overlay,
  moonVolkanMode,
  lang,
  onSelectStar,
}) => {
  const isEn = lang === 'en';
  const [hoveredText, setHoveredText] = useState<string | null>(null);

  const dNow = useMemo(() => {
    const jd = currentSample.utcMs / 86400000 + 2440587.5;
    return jd - 2451545.0;
  }, [currentSample.utcMs]);

  const starPositions = useMemo(() => {
    return BRIGHT_STARS.map((s) => {
      const pos = equatorialToHorizontal(s.raHours, s.decDeg, lat, lon, dNow);
      const xy = altAzToXY(pos.alt, pos.az);
      const obs = getActiveObstacleAlt(pos.az, horizon);
      return {
        star: s,
        alt: pos.alt,
        az: pos.az,
        x: xy.x,
        y: xy.y,
        aboveHorizon: pos.alt >= 0,
        aboveObstacle: pos.alt > obs,
      };
    });
  }, [dNow, lat, lon, horizon]);

  const starMap = useMemo(() => {
    const m = new Map<string, (typeof starPositions)[number]>();
    starPositions.forEach((p) => m.set(p.star.id, p));
    return m;
  }, [starPositions]);

  const horizonObstaclePath = useMemo(() => {
    const outerPts: string[] = [];
    const innerPts: string[] = [];
    for (let az = 0; az <= 360; az += 2) {
      const o = altAzToXY(0, az);
      outerPts.push(`${az === 0 ? 'M' : 'L'} ${o.x.toFixed(1)} ${o.y.toFixed(1)}`);
      const obsAlt = Math.max(0, Math.min(89, getActiveObstacleAlt(az, horizon)));
      const p = altAzToXY(obsAlt, az);
      innerPts.push(`${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
    }
    innerPts.reverse();
    return `${outerPts.join(' ')} Z M ${innerPts.join(' L ')} Z`;
  }, [horizon]);

  const horizonContourPath = useMemo(() => {
    const pts: string[] = [];
    for (let az = 0; az <= 360; az += 2) {
      const obsAlt = Math.max(0, Math.min(89, getActiveObstacleAlt(az, horizon)));
      const p = altAzToXY(obsAlt, az);
      pts.push(`${az === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
    }
    return pts.join(' ') + ' Z';
  }, [horizon]);

  const dir8LinePath = useMemo(() => {
    const pts: string[] = [];
    for (let az = 0; az <= 360; az += 3) {
      const alt = Math.max(0, Math.min(89, interpolateDir8(az, horizon.dir8)));
      const p = altAzToXY(alt, az);
      pts.push(`${az === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
    }
    return pts.join(' ') + ' Z';
  }, [horizon.dir8]);

  const trackSegments = useMemo(() => {
    const segments: Array<{ path: string; color: string; dash?: string; width: number }> = [];
    for (let i = 0; i < samples.length - 1; i += 2) {
      const s1 = samples[i];
      const s2 = samples[Math.min(i + 2, samples.length - 1)];
      if (s1.starAlt < 0 && s2.starAlt < 0) continue;
      const p1 = altAzToXY(Math.max(0, s1.starAlt), s1.starAz);
      const p2 = altAzToXY(Math.max(0, s2.starAlt), s2.starAz);
      let color = 'var(--accent-astro)';
      let dash: string | undefined = '2 2';
      let width = 1.2;
      if (s1.visibleLocal) {
        color = 'var(--accent-valid)';
        dash = undefined;
        width = 2.1;
      } else if (s1.isDark && s1.starAlt > 0) {
        color = 'var(--accent-loss)';
        dash = '4 2';
        width = 1.7;
      }
      segments.push({
        path: `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
        color,
        dash,
        width,
      });
    }
    return segments;
  }, [samples]);

  const lightDomePaths = useMemo(() => {
    if (!showLightDomes) return [];
    return horizon.lightSources.map((ls) => {
      const reachAlt = ls.intensity === 'high' ? 30 : ls.intensity === 'medium' ? 21 : 13;
      const fillOpacity = ls.intensity === 'high' ? 0.24 : ls.intensity === 'medium' ? 0.16 : 0.1;
      return {
        ...ls,
        fillOpacity,
        d: describeArcSector(ls.azimuth - ls.spread, ls.azimuth + ls.spread, 0, reachAlt),
      };
    });
  }, [horizon.lightSources, showLightDomes]);

  const targetXY = altAzToXY(Math.max(0, currentSample.starAlt), currentSample.starAz);
  const moonXY = altAzToXY(Math.max(0, currentSample.moonAlt), currentSample.moonAz);
  const sunXY = altAzToXY(Math.max(0, currentSample.sunAlt), currentSample.sunAz);

  const altitudeCircles = [15, 30, 45, 60, 75];
  const azimuthSpokes = [0, 45, 90, 135, 180, 225, 270, 315];

  const ticks = useMemo(() => {
    const arr: Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> = [];
    for (let az = 0; az < 360; az += 5) {
      const major = az % 30 === 0;
      const mid = az % 15 === 0 && !major;
      const len = major ? 7 : mid ? 4.5 : 2.5;
      const rad = az * DEG2RAD;
      arr.push({
        x1: CENTER - RADIUS * Math.sin(rad),
        y1: CENTER - RADIUS * Math.cos(rad),
        x2: CENTER - (RADIUS + len) * Math.sin(rad),
        y2: CENTER - (RADIUS + len) * Math.cos(rad),
        major,
      });
    }
    return arr;
  }, []);

  const cardinalLabels = isEn
    ? [
        { label: 'N', sub: '0°', az: 0 },
        { label: 'NE', sub: '45°', az: 45 },
        { label: 'E', sub: '90°', az: 90 },
        { label: 'SE', sub: '135°', az: 135 },
        { label: 'S', sub: '180°', az: 180 },
        { label: 'SW', sub: '225°', az: 225 },
        { label: 'W', sub: '270°', az: 270 },
        { label: 'NW', sub: '315°', az: 315 },
      ]
    : [
        { label: 'K', sub: '0°', az: 0 },
        { label: 'KD', sub: '45°', az: 45 },
        { label: 'D', sub: '90°', az: 90 },
        { label: 'GD', sub: '135°', az: 135 },
        { label: 'G', sub: '180°', az: 180 },
        { label: 'GB', sub: '225°', az: 225 },
        { label: 'B', sub: '270°', az: 270 },
        { label: 'KB', sub: '315°', az: 315 },
      ];

  const degreeLabels = [30, 60, 120, 150, 210, 240, 300, 330];
  const isStarAboveObs = currentSample.starAlt > currentSample.obstacleAlt;

  const haloStyle: React.CSSProperties = {
    paintOrder: 'stroke',
    stroke: 'var(--panel-bg)',
    strokeWidth: 3,
    strokeLinejoin: 'round',
  };

  return (
    <div className="w-full select-none">
      <div className="w-full max-w-[490px] mx-auto aspect-square relative">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="w-full h-full block"
          role="img"
          aria-label={isEn ? 'Kula polar sky and local horizon projection' : 'Kula polar gökyüzü ve yerel ufuk projeksiyonu'}
        >
          <defs>
            <pattern
              id="horizonHatch"
              width="7"
              height="7"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="7"
                stroke="var(--accent-horizon)"
                strokeWidth="1.25"
                strokeOpacity="0.52"
              />
            </pattern>
            <clipPath id="polarSkyClip">
              <circle cx={CENTER} cy={CENTER} r={RADIUS} />
            </clipPath>
          </defs>

          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill={currentSample.isDark ? 'var(--svg-paper)' : 'var(--svg-paper-twilight)'}
            stroke="var(--border-axis)"
            strokeWidth={1.2}
          />

          {ticks.map((t, i) => (
            <line
              key={i}
              x1={t.x1.toFixed(1)}
              y1={t.y1.toFixed(1)}
              x2={t.x2.toFixed(1)}
              y2={t.y2.toFixed(1)}
              stroke={t.major ? 'var(--border-axis)' : 'var(--svg-grid-major)'}
              strokeWidth={t.major ? 1.05 : 0.75}
            />
          ))}

          {degreeLabels.map((az) => {
            const rad = az * DEG2RAD;
            const r = RADIUS + 20;
            const x = CENTER - r * Math.sin(rad);
            const y = CENTER - r * Math.cos(rad);
            return (
              <text
                key={az}
                x={x}
                y={y + 3}
                textAnchor="middle"
                fill="var(--svg-label-muted)"
                fontSize="9.5"
                className="font-mono tabular-nums"
                style={haloStyle}
              >
                {az}°
              </text>
            );
          })}

          {cardinalLabels.map(({ label, sub, az }) => {
            const rad = az * DEG2RAD;
            const isMain = az % 90 === 0;
            const r = isMain ? RADIUS + 36 : RADIUS + 26;
            const x = CENTER - r * Math.sin(rad);
            const y = CENTER - r * Math.cos(rad);
            return (
              <g key={label}>
                <text
                  x={x}
                  y={y + (isMain ? 0 : 3)}
                  textAnchor="middle"
                  fill={isMain ? 'var(--svg-label)' : 'var(--svg-label-muted)'}
                  fontSize={isMain ? '12.5' : '10'}
                  fontWeight={isMain ? '700' : '600'}
                  style={haloStyle}
                >
                  {label}
                </text>
                {isMain && (
                  <text
                    x={x}
                    y={y + 12}
                    textAnchor="middle"
                    fill="var(--svg-label-muted)"
                    fontSize="9"
                    className="font-mono tabular-nums"
                    style={haloStyle}
                  >
                    {sub}
                  </text>
                )}
              </g>
            );
          })}

          {azimuthSpokes.map((az) => {
            const outer = altAzToXY(0, az);
            return (
              <line
                key={az}
                x1={CENTER}
                y1={CENTER}
                x2={outer.x}
                y2={outer.y}
                stroke={az % 90 === 0 ? 'var(--svg-grid-major)' : 'var(--svg-grid)'}
                strokeWidth={az % 90 === 0 ? 0.9 : 0.7}
              />
            );
          })}

          {altitudeCircles.map((alt) => {
            const r = ((90 - alt) / 90) * RADIUS;
            return (
              <circle
                key={alt}
                cx={CENTER}
                cy={CENTER}
                r={r}
                fill="none"
                stroke={alt === 15 || alt === 45 ? 'var(--svg-grid-major)' : 'var(--svg-grid)'}
                strokeWidth={alt === 15 ? 1 : 0.8}
                strokeDasharray="3 3"
              />
            );
          })}

          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS - 0.5}
            fill="none"
            stroke="var(--border-axis)"
            strokeWidth={0.9}
            strokeDasharray="5 3"
          />

          <g clipPath="url(#polarSkyClip)">
            {lightDomePaths.map((dome) => (
              <path
                key={dome.id}
                d={dome.d}
                fill="var(--accent-light)"
                fillOpacity={dome.fillOpacity}
                stroke="var(--accent-light)"
                strokeWidth={1.1}
                strokeDasharray="4 2"
                onMouseEnter={() =>
                  setHoveredText(
                    isEn
                      ? `Light direction ${dome.azimuth}° (±${dome.spread}°) — ${dome.type}`
                      : `Işık yönü ${dome.azimuth}° (±${dome.spread}°) — ${dome.type}`
                  )
                }
                onMouseLeave={() => setHoveredText(null)}
              />
            ))}

            <path d={horizonObstaclePath} fill="var(--accent-horizon)" fillOpacity={0.08} fillRule="evenodd" />
            <path d={horizonObstaclePath} fill="url(#horizonHatch)" fillRule="evenodd" />
            <path d={horizonContourPath} fill="none" stroke="var(--accent-horizon)" strokeWidth={1.6} />

            {showDir8Overlay && (
              <path d={dir8LinePath} fill="none" stroke="var(--accent-astro)" strokeWidth={1.25} strokeDasharray="5 3" />
            )}

            {CONSTELLATION_PAIRS.map(([idA, idB]) => {
              const a = starMap.get(idA);
              const b = starMap.get(idB);
              if (!a || !b || !a.aboveHorizon || !b.aboveHorizon) return null;
              return (
                <line
                  key={`${idA}-${idB}`}
                  x1={a.x.toFixed(1)}
                  y1={a.y.toFixed(1)}
                  x2={b.x.toFixed(1)}
                  y2={b.y.toFixed(1)}
                  stroke="var(--svg-constellation)"
                  strokeWidth={0.8}
                  strokeOpacity={0.7}
                />
              );
            })}

            {trackSegments.map((seg, i) => (
              <path key={i} d={seg.path} stroke={seg.color} strokeWidth={seg.width} strokeDasharray={seg.dash} fill="none" />
            ))}

            {starPositions.map(({ star, alt, az, x, y, aboveHorizon, aboveObstacle }) => {
              if (!aboveHorizon) return null;
              const isTarget = star.id === targetStar.id;
              const r = Math.max(1.6, 4.2 - (star.mag + 1.5) * 0.72);

              const nearRight = x > CENTER + 115;
              const nearLeft = x < CENTER - 115;
              const nearTop = y < CENTER - 150;
              const nearBottom = y > CENTER + 155;

              let dx = nearRight ? -(r + 5) : nearLeft ? r + 5 : r + 5;
              let anchor: 'start' | 'end' = nearRight ? 'end' : 'start';
              let dy = nearBottom ? -5 : nearTop ? r + 10 : 3.5;

              // Betelgeuse / Aldebaran çakışmasını önle (özellikle 31 Ara 2026 görünümü)
              const ald = starMap.get('aldebaran');
              if (star.id === 'betelgeuse' && ald && ald.aboveHorizon) {
                const dist = Math.hypot(x - ald.x, y - ald.y);
                if (dist < 90 && ald.x >= x - 12) {
                  dx = -(r + 7);
                  anchor = 'end';
                  dy = -3;
                }
              }

              const distFromCenter = Math.hypot(x - CENTER, y - CENTER);
              const showLabel = isTarget || (star.mag <= 1.2 && distFromCenter < RADIUS - 12);

              return (
                <g
                  key={star.id}
                  className="cursor-pointer"
                  onClick={() => onSelectStar?.(star.id)}
                  onMouseEnter={() =>
                    setHoveredText(
                      isEn
                        ? `${star.name} (${star.bayer}) · Alt ${alt.toFixed(1)}° · Az ${az.toFixed(0)}° · ${star.mag.toFixed(2)} mag`
                        : `${star.name} (${star.bayer}) · Yük ${alt.toFixed(1)}° · Az ${az.toFixed(0)}° · ${star.mag.toFixed(2)} mag`
                    )
                  }
                  onMouseLeave={() => setHoveredText(null)}
                >
                  <circle cx={x} cy={y} r={r + 5} fill="transparent" />
                  <circle
                    cx={x}
                    cy={y}
                    r={isTarget ? r + 1.4 : r}
                    fill={
                      isTarget
                        ? aboveObstacle
                          ? 'var(--accent-valid)'
                          : 'var(--accent-loss)'
                        : 'var(--svg-star-default)'
                    }
                    fillOpacity={aboveObstacle || isTarget ? 1 : 0.45}
                    stroke="var(--panel-bg)"
                    strokeWidth={isTarget ? 1.5 : 1}
                  />
                  {showLabel && (
                    <text
                      x={x + dx}
                      y={y + dy}
                      textAnchor={anchor}
                      fill={isTarget ? 'var(--svg-label)' : 'var(--svg-label-muted)'}
                      fontSize={isTarget ? '11' : '9.5'}
                      fontWeight={isTarget ? '700' : '500'}
                      style={haloStyle}
                    >
                      {star.name}
                    </text>
                  )}
                </g>
              );
            })}

            {currentSample.sunAlt >= -2 && (
              <g
                transform={`translate(${sunXY.x}, ${sunXY.y})`}
                onMouseEnter={() =>
                  setHoveredText(
                    isEn
                      ? `Sun · Alt ${currentSample.sunAlt.toFixed(1)}° · Az ${currentSample.sunAz.toFixed(0)}°`
                      : `Güneş · Yük ${currentSample.sunAlt.toFixed(1)}° · Az ${currentSample.sunAz.toFixed(0)}°`
                  )
                }
                onMouseLeave={() => setHoveredText(null)}
              >
                <circle r={5} fill="var(--accent-light)" stroke="var(--panel-bg)" strokeWidth={1.2} />
                <text x={8} y={3} fill="var(--svg-label)" fontSize="9.5" fontWeight="600" style={haloStyle}>
                  {isEn ? 'Sun' : 'Güneş'}
                </text>
              </g>
            )}

            {(currentSample.moonAlt >= -2 || (moonVolkanMode && currentSample.moonAlt >= -6)) && (
              <g
                transform={`translate(${moonXY.x}, ${moonXY.y})`}
                onMouseEnter={() =>
                  setHoveredText(
                    isEn
                      ? `Moon · Alt ${currentSample.moonAlt.toFixed(1)}° · Phase ${Math.round(currentSample.moonIllum * 100)}%`
                      : `Ay · Yük ${currentSample.moonAlt.toFixed(1)}° · Evre %${Math.round(currentSample.moonIllum * 100)}`
                  )
                }
                onMouseLeave={() => setHoveredText(null)}
              >
                {moonVolkanMode && (
                  <circle r={10} fill="none" stroke="var(--accent-astro)" strokeWidth={1.1} strokeDasharray="2 2" />
                )}
                <circle r={moonVolkanMode ? 5.5 : 4.2} fill="var(--panel-bg)" stroke="var(--svg-label)" strokeWidth={1.5} />
                <text x={moonVolkanMode ? 12 : 8} y={3} fill="var(--svg-label)" fontSize="9.5" fontWeight="600" style={haloStyle}>
                  {isEn ? 'Moon' : 'Ay'} ({Math.round(currentSample.moonIllum * 100)}%)
                </text>
              </g>
            )}

            {currentSample.starAlt >= 0 && (
              <g transform={`translate(${targetXY.x}, ${targetXY.y})`} pointerEvents="none">
                <circle
                  r={10.5}
                  fill="none"
                  stroke={
                    currentSample.visibleLocal
                      ? 'var(--accent-valid)'
                      : isStarAboveObs
                        ? 'var(--accent-astro)'
                        : 'var(--accent-loss)'
                  }
                  strokeWidth={1.2}
                  strokeDasharray="3 2"
                />
              </g>
            )}
          </g>

          {altitudeCircles.map((alt) => {
            const r = ((90 - alt) / 90) * RADIUS;
            return (
              <text
                key={`lbl-${alt}`}
                x={CENTER + 5}
                y={CENTER - r + 3}
                fill="var(--svg-label-muted)"
                fontSize="9"
                fontWeight="500"
                className="font-mono tabular-nums"
                style={haloStyle}
              >
                {alt}°
              </text>
            );
          })}

          <line x1={CENTER - 4} y1={CENTER} x2={CENTER + 4} y2={CENTER} stroke="var(--border-axis)" strokeWidth={1} />
          <line x1={CENTER} y1={CENTER - 4} x2={CENTER} y2={CENTER + 4} stroke="var(--border-axis)" strokeWidth={1} />
          <text
            x={CENTER + 6}
            y={CENTER + 11}
            fill="var(--svg-label-muted)"
            fontSize="8.5"
            className="font-mono"
            style={haloStyle}
          >
            {isEn ? '90° Zenith' : '90° Başucu'}
          </text>

          {hoveredText && (
            <text
              x={CENTER}
              y={SIZE - 6}
              textAnchor="middle"
              fill="var(--svg-label)"
              fontSize="9.5"
              className="font-mono tabular-nums"
              style={haloStyle}
            >
              {hoveredText}
            </text>
          )}
        </svg>
      </div>

      <div className="mt-1 pt-2 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10.5px] text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2 inline-block border border-[var(--accent-horizon)] bg-[var(--accent-horizon-soft)]" />
            {isEn ? 'Horizon obstacle' : 'Ufuk engeli'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-0.5 inline-block bg-[var(--accent-valid)]" />
            {isEn ? 'Visible' : 'Uygun'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-0.5 inline-block border-t-2 border-dashed border-[var(--accent-loss)]" />
            {isEn ? 'Blocked' : 'Engel altı'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2 inline-block border border-dashed border-[var(--accent-light)] bg-[var(--accent-light-soft)]" />
            {isEn ? 'Light direction' : 'Işık yönü'}
          </span>
        </div>
        <span>{isEn ? 'N top, E left' : 'K üstte, D solda'}</span>
      </div>
    </div>
  );
};
