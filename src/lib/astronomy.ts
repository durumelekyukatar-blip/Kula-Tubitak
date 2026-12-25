import {
  Cardinal8Key,
  HorizonProfile,
  MinuteSample,
  NightScanResult,
  StarCatalogEntry,
} from '../types/kula';

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;
export const TURKEY_UTC_OFFSET_HOURS = 3; // Sabit TSİ (UTC+3)

export const CARDINAL_8_KEYS: Cardinal8Key[] = [
  'K',
  'KD',
  'D',
  'GD',
  'G',
  'GB',
  'B',
  'KB',
];

export const CARDINAL_8_AZIMUTHS: Record<Cardinal8Key, number> = {
  K: 0,
  KD: 45,
  D: 90,
  GD: 135,
  G: 180,
  GB: 225,
  B: 270,
  KB: 315,
};

export const CARDINAL_8_LABELS_TR: Record<Cardinal8Key, string> = {
  K: 'Kuzey (0°)',
  KD: 'Kuzeydoğu (45°)',
  D: 'Doğu (90°)',
  GD: 'Güneydoğu (135°)',
  G: 'Güney (180°)',
  GB: 'Güneybatı (225°)',
  B: 'Batı (270°)',
  KB: 'Kuzeybatı (315°)',
};

/**
 * 25 parlak yıldız kataloğu (J2000 RA saat, Dec derece, V mag).
 * Varsayılan hedef Sirius (α Canis Majoris).
 */
export const BRIGHT_STARS: StarCatalogEntry[] = [
  { id: 'sirius', name: 'Sirius', bayer: 'α CMa', constellationTr: 'Büyük Köpek', constellationEn: 'Canis Major', raHours: 6.7525, decDeg: -16.7161, mag: -1.46, colorHex: '#bae6fd', isPrimaryTarget: true },
  { id: 'canopus', name: 'Canopus', bayer: 'α Car', constellationTr: 'Karina', constellationEn: 'Carina', raHours: 6.3992, decDeg: -52.6957, mag: -0.74, colorHex: '#fef9c3' },
  { id: 'arcturus', name: 'Arcturus', bayer: 'α Boo', constellationTr: 'Çoban', constellationEn: 'Boötes', raHours: 14.261, decDeg: 19.1824, mag: -0.05, colorHex: '#fdba74' },
  { id: 'vega', name: 'Vega', bayer: 'α Lyr', constellationTr: 'Çalgı', constellationEn: 'Lyra', raHours: 18.6156, decDeg: 38.7837, mag: 0.03, colorHex: '#dbeafe' },
  { id: 'capella', name: 'Capella', bayer: 'α Aur', constellationTr: 'Arabacı', constellationEn: 'Auriga', raHours: 5.2782, decDeg: 45.998, mag: 0.08, colorHex: '#fef08a' },
  { id: 'rigel', name: 'Rigel', bayer: 'β Ori', constellationTr: 'Avcı', constellationEn: 'Orion', raHours: 5.2423, decDeg: -8.2016, mag: 0.13, colorHex: '#93c5fd' },
  { id: 'procyon', name: 'Procyon', bayer: 'α CMi', constellationTr: 'Küçük Köpek', constellationEn: 'Canis Minor', raHours: 7.655, decDeg: 5.225, mag: 0.34, colorHex: '#fef3c7' },
  { id: 'betelgeuse', name: 'Betelgeuse', bayer: 'α Ori', constellationTr: 'Avcı', constellationEn: 'Orion', raHours: 5.9195, decDeg: 7.4071, mag: 0.42, colorHex: '#fb923c' },
  { id: 'altair', name: 'Altair', bayer: 'α Aql', constellationTr: 'Kartal', constellationEn: 'Aquila', raHours: 19.8464, decDeg: 8.8683, mag: 0.76, colorHex: '#e0f2fe' },
  { id: 'aldebaran', name: 'Aldebaran', bayer: 'α Tau', constellationTr: 'Boğa', constellationEn: 'Taurus', raHours: 4.5987, decDeg: 16.5093, mag: 0.86, colorHex: '#fdba74' },
  { id: 'antares', name: 'Antares', bayer: 'α Sco', constellationTr: 'Akrep', constellationEn: 'Scorpius', raHours: 16.4901, decDeg: -26.432, mag: 0.96, colorHex: '#f87171' },
  { id: 'spica', name: 'Spica', bayer: 'α Vir', constellationTr: 'Başak', constellationEn: 'Virgo', raHours: 13.4199, decDeg: -11.1613, mag: 0.97, colorHex: '#93c5fd' },
  { id: 'pollux', name: 'Pollux', bayer: 'β Gem', constellationTr: 'İkizler', constellationEn: 'Gemini', raHours: 7.7553, decDeg: 28.0262, mag: 1.14, colorHex: '#fde68a' },
  { id: 'fomalhaut', name: 'Fomalhaut', bayer: 'α PsA', constellationTr: 'Güney Balığı', constellationEn: 'Piscis Austrinus', raHours: 22.9608, decDeg: -29.6222, mag: 1.16, colorHex: '#e0f2fe' },
  { id: 'deneb', name: 'Deneb', bayer: 'α Cyg', constellationTr: 'Kuğu', constellationEn: 'Cygnus', raHours: 20.6905, decDeg: 45.2803, mag: 1.25, colorHex: '#f0f9ff' },
  { id: 'regulus', name: 'Regulus', bayer: 'α Leo', constellationTr: 'Aslan', constellationEn: 'Leo', raHours: 10.1395, decDeg: 11.9672, mag: 1.35, colorHex: '#bfdbfe' },
  { id: 'adhara', name: 'Adhara', bayer: 'ε CMa', constellationTr: 'Büyük Köpek', constellationEn: 'Canis Major', raHours: 6.9771, decDeg: -28.9721, mag: 1.5, colorHex: '#93c5fd' },
  { id: 'castor', name: 'Castor', bayer: 'α Gem', constellationTr: 'İkizler', constellationEn: 'Gemini', raHours: 7.5767, decDeg: 31.8883, mag: 1.58, colorHex: '#e0f2fe' },
  { id: 'bellatrix', name: 'Bellatrix', bayer: 'γ Ori', constellationTr: 'Avcı', constellationEn: 'Orion', raHours: 5.4189, decDeg: 6.3497, mag: 1.64, colorHex: '#bae6fd' },
  { id: 'elnath', name: 'Elnath', bayer: 'β Tau', constellationTr: 'Boğa', constellationEn: 'Taurus', raHours: 5.4382, decDeg: 28.6075, mag: 1.65, colorHex: '#dbeafe' },
  { id: 'alnilam', name: 'Alnilam', bayer: 'ε Ori', constellationTr: 'Avcı', constellationEn: 'Orion', raHours: 5.6036, decDeg: -1.2019, mag: 1.69, colorHex: '#bae6fd' },
  { id: 'alnitak', name: 'Alnitak', bayer: 'ζ Ori', constellationTr: 'Avcı', constellationEn: 'Orion', raHours: 5.6793, decDeg: -1.9426, mag: 1.77, colorHex: '#93c5fd' },
  { id: 'alioth', name: 'Alioth', bayer: 'ε UMa', constellationTr: 'Büyük Ayı', constellationEn: 'Ursa Major', raHours: 12.9005, decDeg: 55.9598, mag: 1.77, colorHex: '#f1f5f9' },
  { id: 'dubhe', name: 'Dubhe', bayer: 'α UMa', constellationTr: 'Büyük Ayı', constellationEn: 'Ursa Major', raHours: 11.0621, decDeg: 61.751, mag: 1.79, colorHex: '#fde68a' },
  { id: 'polaris', name: 'Polaris', bayer: 'α UMi', constellationTr: 'Küçük Ayı', constellationEn: 'Ursa Minor', raHours: 2.5303, decDeg: 89.2641, mag: 1.98, colorHex: '#fef9c3' },
];

export function normalizeDeg(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

export function normalizeHours(h: number): number {
  const m = h % 24;
  return m < 0 ? m + 24 : m;
}

/**
 * Unix ms -> J2000.0 gün sayısı (d = JD - 2451545.0)
 */
export function daysSinceJ2000(utcMs: number): number {
  const jd = utcMs / 86400000 + 2440587.5;
  return jd - 2451545.0;
}

/**
 * Greenwich Apparent Sidereal Time (derece).
 * USNO yaklaşık GMST + ana nutasyon düzeltmesi.
 */
export function greenwichApparentSiderealTimeDeg(d: number): number {
  const gmstHours = normalizeHours(18.697374558 + 24.06570982441908 * d);
  const omega = (125.04 - 0.052954 * d) * DEG2RAD;
  const meanLonSun = (280.47 + 0.98565 * d) * DEG2RAD;
  const dPsiHours = (-0.000319 * Math.sin(omega) - 0.000024 * Math.sin(2 * meanLonSun));
  const gastHours = normalizeHours(gmstHours + dPsiHours);
  return gastHours * 15.0;
}

/**
 * Ekvatoryal (RA saat, Dec derece) -> Ufki (alt derece, az derece).
 * Azimut: Kuzey 0°, Doğu 90°, Güney 180°, Batı 270°.
 */
export function equatorialToHorizontal(
  raHours: number,
  decDeg: number,
  latDeg: number,
  lonDeg: number,
  d: number
): { alt: number; az: number } {
  const gastDeg = greenwichApparentSiderealTimeDeg(d);
  const lstDeg = normalizeDeg(gastDeg + lonDeg);
  const raDeg = raHours * 15.0;
  const haRad = normalizeDeg(lstDeg - raDeg) * DEG2RAD;

  const latRad = latDeg * DEG2RAD;
  const decRad = decDeg * DEG2RAD;

  const sinAlt =
    Math.sin(latRad) * Math.sin(decRad) +
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(haRad);
  const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const y = -Math.sin(haRad) * Math.cos(decRad);
  const x =
    Math.sin(decRad) * Math.cos(latRad) -
    Math.cos(decRad) * Math.sin(latRad) * Math.cos(haRad);
  const azDeg = normalizeDeg(Math.atan2(y, x) * RAD2DEG);

  return { alt: altRad * RAD2DEG, az: azDeg };
}

/**
 * Güneş yaklaşık ekliptik koordinatları (USNO / SunCalc)
 */
export function sunEquatorial(d: number): { raHours: number; decDeg: number; eclLonDeg: number } {
  const g = normalizeDeg(357.5291 + 0.98560028 * d) * DEG2RAD;
  const q = normalizeDeg(280.459 + 0.98564736 * d);
  const L = normalizeDeg(q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  const Lrad = L * DEG2RAD;
  const e = (23.4393 - 0.0000004 * d) * DEG2RAD;

  const raRad = Math.atan2(Math.cos(e) * Math.sin(Lrad), Math.cos(Lrad));
  const decRad = Math.asin(Math.sin(e) * Math.sin(Lrad));

  return {
    raHours: normalizeHours((raRad * RAD2DEG) / 15.0),
    decDeg: decRad * RAD2DEG,
    eclLonDeg: L,
  };
}

/**
 * Ay yaklaşık ekliptik koordinatları (SunCalc / Meeus temel periyodik terimler, Ek 2)
 */
export function moonEquatorial(d: number): {
  raHours: number;
  decDeg: number;
  eclLonDeg: number;
  eclLatDeg: number;
} {
  const L = normalizeDeg(218.316 + 13.176396 * d) * DEG2RAD; // ortalama ekliptik boylam
  const M = normalizeDeg(134.963 + 13.064993 * d) * DEG2RAD; // ortalama anomali
  const F = normalizeDeg(93.272 + 13.22935 * d) * DEG2RAD; // enlem argümanı

  const lon = L + 6.289 * DEG2RAD * Math.sin(M);
  const lat = 5.128 * DEG2RAD * Math.sin(F);
  const e = 23.4397 * DEG2RAD;

  const sinLon = Math.sin(lon);
  const cosLon = Math.cos(lon);
  const sinLat = Math.sin(lat);
  const cosLat = Math.cos(lat);
  const tanLat = sinLat / cosLat;

  const raRad = Math.atan2(sinLon * Math.cos(e) - tanLat * Math.sin(e), cosLon);
  const decRad = Math.asin(sinLat * Math.cos(e) + cosLat * Math.sin(e) * sinLon);

  return {
    raHours: normalizeHours((raRad * RAD2DEG) / 15.0),
    decDeg: decRad * RAD2DEG,
    eclLonDeg: normalizeDeg(lon * RAD2DEG),
    eclLatDeg: lat * RAD2DEG,
  };
}

export function getCelestialPositionsAtUtc(
  utcMs: number,
  latDeg: number,
  lonDeg: number,
  targetStar: StarCatalogEntry
) {
  const d = daysSinceJ2000(utcMs);
  const star = equatorialToHorizontal(targetStar.raHours, targetStar.decDeg, latDeg, lonDeg, d);
  const sunEq = sunEquatorial(d);
  const sun = equatorialToHorizontal(sunEq.raHours, sunEq.decDeg, latDeg, lonDeg, d);
  const moonEq = moonEquatorial(d);
  const moon = equatorialToHorizontal(moonEq.raHours, moonEq.decDeg, latDeg, lonDeg, d);

  const elongation = normalizeDeg(moonEq.eclLonDeg - sunEq.eclLonDeg) * DEG2RAD;
  const moonIllum = (1 - Math.cos(elongation)) / 2;

  return { star, sun, moon, moonIllum, d };
}

/**
 * 8 yön doğrusal ara değer hesabı
 */
export function interpolateDir8(azDeg: number, dir8: Record<Cardinal8Key, number>): number {
  const az = normalizeDeg(azDeg);
  const sector = az / 45;
  const i0 = Math.floor(sector) % 8;
  const i1 = (i0 + 1) % 8;
  const t = sector - Math.floor(sector);
  const v0 = dir8[CARDINAL_8_KEYS[i0]] ?? 0;
  const v1 = dir8[CARDINAL_8_KEYS[i1]] ?? 0;
  return v0 + (v1 - v0) * t;
}

/**
 * 72 nokta (5° aralık) doğrusal ara değer hesabı. Boş (null) değerler 0° kabul edilir.
 */
export function interpolateDir72(
  azDeg: number,
  dir72: Array<{ azimuth: number; altitude: number | null }>
): number {
  if (!dir72 || dir72.length === 0) return 0;
  const az = normalizeDeg(azDeg);
  const idx = az / 5;
  const i0 = Math.floor(idx) % 72;
  const i1 = (i0 + 1) % 72;
  const t = idx - Math.floor(idx);
  const v0 = dir72[i0]?.altitude ?? 0;
  const v1 = dir72[i1]?.altitude ?? 0;
  return v0 + (v1 - v0) * t;
}

export function getActiveObstacleAlt(azDeg: number, horizon: HorizonProfile): number {
  if (horizon.mode === 'preset') {
    return horizon.presetDeg;
  }
  if (horizon.mode === 'dir8') {
    return interpolateDir8(azDeg, horizon.dir8);
  }
  return interpolateDir72(azDeg, horizon.dir72);
}

/**
 * Türkiye Saati (TSİ, UTC+3) tarih + dakika -> UTC epoch ms
 */
export function tsiDateTimeToUtcMs(
  dateStr: string,
  hour: number,
  minute: number,
  dayOffset = 0
): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d + dayOffset, hour - TURKEY_UTC_OFFSET_HOURS, minute, 0, 0);
}

export function formatOffsetToTsi(minuteOffset: number): {
  timeStr: string;
  isNextDay: boolean;
  hour: number;
  minute: number;
} {
  const totalMin = (18 * 60 + minuteOffset) % 1440;
  const hour = Math.floor(totalMin / 60);
  const minute = totalMin % 60;
  const isNextDay = minuteOffset >= 360; // 18:00 + 6h = 00:00
  return {
    timeStr: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    isNextDay,
    hour,
    minute,
  };
}

/**
 * Akşam 18:00 -> Ertesi sabah 08:00 (840 dakika, 1 dk adım)
 */
export function scanNight(
  dateStr: string,
  latDeg: number,
  lonDeg: number,
  targetStar: StarCatalogEntry,
  horizon: HorizonProfile,
  moonVolkanMode: boolean
): NightScanResult {
  const startUtcMs = tsiDateTimeToUtcMs(dateStr, 18, 0, 0);
  const samples: MinuteSample[] = [];

  let flatMinutes = 0;
  let flatFirst: string | null = null;
  let flatLast: string | null = null;
  let flatBeforeMidnight = 0;
  let flatAfterMidnight = 0;

  let localMinutes = 0;
  let localFirst: string | null = null;
  let localLast: string | null = null;
  let localBeforeMidnight = 0;
  let localAfterMidnight = 0;

  let minutes5 = 0;
  let first5: string | null = null;
  let last5: string | null = null;

  let minutes15 = 0;
  let first15: string | null = null;
  let last15: string | null = null;

  let dir8Minutes = 0;
  let dir72Minutes = 0;
  let dir8First: string | null = null;
  let dir72First: string | null = null;

  let at2100: MinuteSample | null = null;

  // 840 adım: i = 0 (18:00) .. 839 (07:59)
  for (let i = 0; i < 840; i++) {
    const utcMs = startUtcMs + i * 60000;
    const { timeStr, isNextDay } = formatOffsetToTsi(i);
    const pos = getCelestialPositionsAtUtc(utcMs, latDeg, lonDeg, targetStar);

    const obsActive = getActiveObstacleAlt(pos.star.az, horizon);
    const obsDir8 = interpolateDir8(pos.star.az, horizon.dir8);
    const obsDir72 = interpolateDir72(pos.star.az, horizon.dir72);

    const isDarkSun = pos.sun.alt <= -18;
    const isDarkMoon = pos.moon.alt <= -2;
    const isDark = isDarkSun && (moonVolkanMode || isDarkMoon);

    const visibleFlat = isDark && pos.star.alt > 0;
    const visibleLocal = isDark && pos.star.alt > obsActive;
    const visible5 = isDark && pos.star.alt > 5;
    const visible15 = isDark && pos.star.alt > 15;
    const visibleDir8 = isDark && pos.star.alt > obsDir8;
    const visibleDir72 = isDark && pos.star.alt > obsDir72;

    if (visibleFlat) {
      flatMinutes++;
      if (!flatFirst) flatFirst = timeStr;
      flatLast = timeStr;
      if (i < 360) flatBeforeMidnight++;
      else flatAfterMidnight++;
    }
    if (visibleLocal) {
      localMinutes++;
      if (!localFirst) localFirst = timeStr;
      localLast = timeStr;
      if (i < 360) localBeforeMidnight++;
      else localAfterMidnight++;
    }
    if (visible5) {
      minutes5++;
      if (!first5) first5 = timeStr;
      last5 = timeStr;
    }
    if (visible15) {
      minutes15++;
      if (!first15) first15 = timeStr;
      last15 = timeStr;
    }
    if (visibleDir8) {
      dir8Minutes++;
      if (!dir8First) dir8First = timeStr;
    }
    if (visibleDir72) {
      dir72Minutes++;
      if (!dir72First) dir72First = timeStr;
    }

    const sample: MinuteSample = {
      index: i,
      minuteOffset: i,
      utcMs,
      timeStr,
      isNextDay,
      starAlt: pos.star.alt,
      starAz: pos.star.az,
      sunAlt: pos.sun.alt,
      sunAz: pos.sun.az,
      moonAlt: pos.moon.alt,
      moonAz: pos.moon.az,
      moonIllum: pos.moonIllum,
      obstacleAlt: obsActive,
      obstacleAltDir8: obsDir8,
      obstacleAltDir72: obsDir72,
      isDarkSun,
      isDarkMoon,
      isDark,
      visibleFlat,
      visibleLocal,
      visible5,
      visible15,
      visibleDir8,
      visibleDir72,
    };

    if (i === 180) at2100 = sample; // 18:00 + 3h = 21:00
    samples.push(sample);
  }

  const lostMinutes = flatMinutes - localMinutes;
  const lostPercent = flatMinutes > 0 ? (lostMinutes / flatMinutes) * 100 : 0;

  return {
    samples,
    flatMinutes,
    flatFirst,
    flatLast: flatLast ? addOneMinuteLabel(flatLast) : null,
    flatBeforeMidnight,
    flatAfterMidnight,
    localMinutes,
    localFirst,
    localLast: localLast ? addOneMinuteLabel(localLast) : null,
    localBeforeMidnight,
    localAfterMidnight,
    lostMinutes,
    lostPercent,
    minutes5,
    first5,
    last5: last5 ? addOneMinuteLabel(last5) : null,
    minutes15,
    first15,
    last15: last15 ? addOneMinuteLabel(last15) : null,
    dir8Minutes,
    dir72Minutes,
    dir8First,
    dir72First,
    at2100,
    sampleAtStart: samples[0],
  };
}

/**
 * Bir dakikalık aralık sonu gösterimi (ör. son görünür dakika 04:24 -> pencere bitişi 04:25)
 */
export function addOneMinuteLabel(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (h * 60 + m + 1) % 1440;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

export function getAzimuthDirectionTr(azDeg: number): string {
  const az = normalizeDeg(azDeg);
  const idx = Math.round(az / 45) % 8;
  return CARDINAL_8_KEYS[idx];
}

export function getAzimuthDirectionEn(azDeg: number): string {
  const labels = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const az = normalizeDeg(azDeg);
  const idx = Math.round(az / 45) % 8;
  return labels[idx];
}

/**
 * "HH:MM" -> 18:00 TSİ'den itibaren geçen dakika (gece yarısı sonrası ertesi güne sarılır)
 */
export function parseNightTimeToMinutesFrom18(hhmm: string): number | null {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm.trim())) return null;
  const [h, m] = hhmm.trim().split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  const total = h * 60 + m;
  return total >= 18 * 60 ? total - 18 * 60 : total + 6 * 60;
}

export function median(values: number[]): number | null {
  const valid = values.filter((v) => typeof v === 'number' && !Number.isNaN(v));
  if (valid.length === 0) return null;
  const sorted = [...valid].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function formatDeg(val: number | null | undefined, digits = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return `${val.toFixed(digits)}°`;
}

export function formatNumber(val: number | null | undefined, digits = 2): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return val.toFixed(digits);
}
