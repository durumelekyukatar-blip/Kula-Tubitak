import { createInitialAppState } from '../data/defaults';
import { AppState, SiteId } from '../types/kula';
import { BRIGHT_STARS, median, scanNight } from './astronomy';
import { formatDateDisplay, getObstacleTypeLabel, getPermissionLabel, getProfileBadge, getSiteLocalized, Lang } from './i18n';

export const STORAGE_KEY = 'kula_volkanik_ufuk_v1';

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createInitialAppState();
    return {
      ...defaults,
      ...parsed,
      sites: {
        A: {
          ...defaults.sites.A,
          ...(parsed.sites?.A ?? {}),
          horizon: {
            ...defaults.sites.A.horizon,
            ...(parsed.sites?.A?.horizon ?? {}),
          },
        },
        B: {
          ...defaults.sites.B,
          ...(parsed.sites?.B ?? {}),
          horizon: {
            ...defaults.sites.B.horizon,
            ...(parsed.sites?.B?.horizon ?? {}),
          },
        },
        C: {
          ...defaults.sites.C,
          ...(parsed.sites?.C ?? {}),
          horizon: {
            ...defaults.sites.C.horizon,
            ...(parsed.sites?.C?.horizon ?? {}),
          },
        },
      },
      sqmSessions: Array.isArray(parsed.sqmSessions) ? parsed.sqmSessions : [],
      observerLogs: Array.isArray(parsed.observerLogs) ? parsed.observerLogs : [],
      rotationPlan:
        Array.isArray(parsed.rotationPlan) && parsed.rotationPlan.length === 3
          ? parsed.rotationPlan
          : defaults.rotationPlan,
      discussion: {
        ...defaults.discussion,
        ...(parsed.discussion ?? {}),
      },
      ek1Meta: {
        ...defaults.ek1Meta,
        ...(parsed.ek1Meta ?? {}),
      },
    };
  } catch {
    return createInitialAppState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota full or blocked — ignore gracefully
  }
}

export function clearAppState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Gerçek saha verisi girilip girilmediğini denetler.
 * Kullanıcı gerçek veri girmedikçe "SAHA VERİSİ" rozeti gösterilmez.
 */
export function hasAnyFieldData(state: AppState): boolean {
  const hasSqm = state.sqmSessions.some((s) =>
    s.readings.some((r) => typeof r === 'number' && !Number.isNaN(r))
  );
  if (hasSqm) return true;

  const hasObserver = state.observerLogs.some(
    (l) => Boolean(l.observer1Time || l.observer2Time || l.notVisible)
  );
  if (hasObserver) return true;

  const hasFieldHorizon = (['A', 'B', 'C'] as SiteId[]).some(
    (id) => state.sites[id].horizon.isFieldMeasured
  );
  return hasFieldHorizon;
}

export function siteHasFieldData(state: AppState, siteId: SiteId): boolean {
  const site = state.sites[siteId];
  if (site.horizon.isFieldMeasured) return true;
  const hasSqm = state.sqmSessions.some(
    (s) =>
      s.siteId === siteId &&
      s.readings.some((r) => typeof r === 'number' && !Number.isNaN(r))
  );
  if (hasSqm) return true;
  return state.observerLogs.some(
    (l) =>
      l.siteId === siteId &&
      Boolean(l.observer1Time || l.observer2Time || l.notVisible)
  );
}

function csvCell(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Excel uyumlu UTF-8 BOM'lu CSV dışa aktarımı.
 * Ölçülmeyen alanlar BOŞ bırakılır; asla 0 veya sahte değer doldurulmaz.
 */
export function buildFullCsv(state: AppState, lang: Lang = 'tr'): string {
  const star =
    BRIGHT_STARS.find((s) => s.id === state.selectedStarId) ?? BRIGHT_STARS[0];
  const isEn = lang === 'en';
  const lines: string[] = [];

  lines.push(
    (isEn
      ? [
          'SECTION',
          'Record / Site',
          'Date',
          'Star',
          'Data Status',
          'Latitude',
          'Longitude',
          'Elevation (m)',
          'Night Access Permit',
          'Horizon Profile',
          'First Visible (TRT)',
          'Last Visible (TRT)',
          'Flat Horizon Window (min)',
          'Local Horizon Window (min)',
          'Lost Time (min)',
          'Loss (%)',
          '8-Dir Window (min)',
          '72-Pt Window (min)',
          'SQM-L Median (mag/arcsec²)',
          'SQM-L Min',
          'SQM-L Max',
          'Light Source Direction',
          'VIIRS Radiance',
          'VIIRS Cloud-Free Count',
          'Notes',
        ]
      : [
          'BÖLÜM',
          'Kayıt / Nokta',
          'Tarih',
          'Yıldız',
          'Veri Durumu',
          'Enlem',
          'Boylam',
          'Rakım (m)',
          'Gece Erişim İzni',
          'Ufuk Profili',
          'İlk Uygun Saat (TSİ)',
          'Son Uygun Saat (TSİ)',
          'Düz Ufuk Uygun (dk)',
          'Yerel Ufuk Uygun (dk)',
          'Kaybedilen Süre (dk)',
          'Kayıp (%)',
          '8-Yön Uygun (dk)',
          '72-Yön Uygun (dk)',
          'SQM-L Ortanca (mag/arcsec²)',
          'SQM-L Min',
          'SQM-L Max',
          'Aydınlatma Yönü',
          'VIIRS Işınım',
          'VIIRS Bulutsuz Sayı',
          'Notlar',
        ]
    )
      .map(csvCell)
      .join(';')
  );

  (['A', 'B', 'C'] as SiteId[]).forEach((id) => {
    const site = state.sites[id];
    const loc = getSiteLocalized(site, lang);
    const scan = scanNight(
      state.selectedDate,
      site.latitude,
      site.longitude,
      star,
      site.horizon,
      state.moonVolkanMode
    );
    const siteSqm = state.sqmSessions
      .filter((s) => s.siteId === id)
      .flatMap((s) => s.readings.filter((r): r is number => r !== null));
    const sqmMed = median(siteSqm);
    const sqmMin = siteSqm.length > 0 ? Math.min(...siteSqm) : null;
    const sqmMax = siteSqm.length > 0 ? Math.max(...siteSqm) : null;
    const lightStr = site.horizon.lightSources
      .map((ls) => `${ls.azimuth}° ${ls.type}`)
      .join(' | ');

    lines.push(
      [
        isEn ? 'SITE SUMMARY' : 'NOKTA ÖZETİ',
        `${loc.code} - ${loc.name}`,
        formatDateDisplay(state.selectedDate, lang, 'numeric'),
        star.name,
        siteHasFieldData(state, id)
          ? isEn ? 'FIELD DATA' : 'SAHA VERİSİ'
          : isEn ? 'MODEL SCENARIO' : 'MODEL SENARYOSU',
        site.latitude.toFixed(6),
        site.longitude.toFixed(6),
        site.elevationM ?? '',
        getPermissionLabel(site.accessPermission, lang),
        getProfileBadge(site.horizon, lang),
        scan.localFirst ?? '',
        scan.localLast ?? '',
        scan.flatMinutes,
        scan.localMinutes,
        scan.lostMinutes,
        scan.lostPercent.toFixed(1),
        site.horizon.mode === 'dir8' || site.horizon.isFieldMeasured
          ? scan.dir8Minutes
          : '',
        site.horizon.mode === 'dir72' &&
        site.horizon.dir72.some((p) => p.altitude !== null)
          ? scan.dir72Minutes
          : '',
        sqmMed !== null ? sqmMed.toFixed(2) : '',
        sqmMin !== null ? sqmMin.toFixed(2) : '',
        sqmMax !== null ? sqmMax.toFixed(2) : '',
        lightStr,
        site.viirsRadiance ?? '',
        site.viirsCloudFreeCount ?? '',
        site.horizon.blockingLandformNote,
      ]
        .map(csvCell)
        .join(';')
    );
  });

  // SQM-L Oturumları
  lines.push('');
  lines.push(
    (isEn
      ? [
          'SECTION',
          'Site',
          'Date',
          'Time (TRT)',
          'Meter Code',
          'Cloudiness',
          'Reading 1',
          'Reading 2',
          'Reading 3',
          'Reading 4',
          'Reading 5',
          'Median',
          'Min',
          'Max',
          'Notes',
        ]
      : [
          'BÖLÜM',
          'Nokta',
          'Tarih',
          'Saat (TSİ)',
          'Ölçer Kodu',
          'Bulutluluk',
          'Okuma 1',
          'Okuma 2',
          'Okuma 3',
          'Okuma 4',
          'Okuma 5',
          'Ortanca',
          'En Küçük',
          'En Büyük',
          'Notlar',
        ]
    )
      .map(csvCell)
      .join(';')
  );
  state.sqmSessions.forEach((s) => {
    const valid = s.readings.filter((r): r is number => r !== null);
    const med = median(valid);
    lines.push(
      [
        isEn ? 'SQM-L SESSION' : 'SQM-L KAYDI',
        isEn ? `Site ${s.siteId}` : `Nokta ${s.siteId}`,
        formatDateDisplay(s.date, lang, 'numeric'),
        s.timeTsi,
        s.meterCode,
        s.cloudiness,
        s.readings[0] ?? '',
        s.readings[1] ?? '',
        s.readings[2] ?? '',
        s.readings[3] ?? '',
        s.readings[4] ?? '',
        med !== null ? med.toFixed(2) : '',
        valid.length ? Math.min(...valid).toFixed(2) : '',
        valid.length ? Math.max(...valid).toFixed(2) : '',
        s.notes,
      ]
        .map(csvCell)
        .join(';')
    );
  });

  // Gözlemci Doğrulama Kayıtları
  lines.push('');
  lines.push(
    (isEn
      ? [
          'SECTION',
          'Site',
          'Date',
          'Star',
          'Observer 1 (TRT)',
          'Observer 2 (TRT)',
          'Not Visible',
          'Photo Code',
          'Notes',
        ]
      : [
          'BÖLÜM',
          'Nokta',
          'Tarih',
          'Yıldız',
          'Gözlemci 1 (TSİ)',
          'Gözlemci 2 (TSİ)',
          'Görülmedi',
          'Fotoğraf Kodu',
          'Notlar',
        ]
    )
      .map(csvCell)
      .join(';')
  );
  state.observerLogs.forEach((log) => {
    const st = BRIGHT_STARS.find((b) => b.id === log.starId)?.name ?? log.starId;
    lines.push(
      [
        isEn ? 'BLIND LOG' : 'KÖR GÖZLEM',
        isEn ? `Site ${log.siteId}` : `Nokta ${log.siteId}`,
        formatDateDisplay(log.date, lang, 'numeric'),
        st,
        log.notVisible ? '' : log.observer1Time,
        log.notVisible ? '' : log.observer2Time,
        log.notVisible ? (isEn ? 'Yes' : 'Evet') : isEn ? 'No' : 'Hayır',
        log.photoCode,
        log.notes,
      ]
        .map(csvCell)
        .join(';')
    );
  });

  // 72 Nokta Ufuk Profilleri
  lines.push('');
  lines.push(
    (isEn
      ? ['SECTION', 'Site', 'Azimuth (°)', 'Altitude (°)', 'Obstacle Type']
      : ['BÖLÜM', 'Nokta', 'Azimut (°)', 'Yükseklik (°)', 'Engel Türü']
    )
      .map(csvCell)
      .join(';')
  );
  (['A', 'B', 'C'] as SiteId[]).forEach((id) => {
    const site = state.sites[id];
    site.horizon.dir72.forEach((pt) => {
      if (pt.altitude !== null || pt.obstacleType !== 'acik') {
        lines.push(
          [
            isEn ? '72-PT HORIZON' : '72-NOKTA UFUK',
            isEn ? `Site ${id}` : `Nokta ${id}`,
            pt.azimuth,
            pt.altitude ?? '',
            getObstacleTypeLabel(pt.obstacleType, lang),
          ]
            .map(csvCell)
            .join(';')
        );
      }
    });
  });

  return '\uFEFF' + lines.join('\r\n');
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
