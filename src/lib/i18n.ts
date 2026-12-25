import { Cardinal8Key, HorizonProfile, ObservationSite, ObstacleType } from '../types/kula';

export type Lang = 'tr' | 'en';

export const LANG_STORAGE_KEY = 'kula_lang_v1';

const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const MONTHS_TR_SHORT = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
];

const MONTHS_EN_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Tek standart tarih gösterimi:
 * - TR long: "2 Ocak 2027"
 * - TR short: "2 Oca 2027"
 * - TR numeric: "02.01.2027"
 * - EN long/short: "2 Jan 2027"
 * - EN numeric: "02 Jan 2027"
 */
export function formatDateDisplay(
  dateStr: string,
  lang: Lang,
  style: 'long' | 'short' | 'numeric' = 'long'
): string {
  if (!dateStr) return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return dateStr;
  const year = m[1];
  const monthIdx = parseInt(m[2], 10) - 1;
  const dayNum = parseInt(m[3], 10);
  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(dayNum)) return dateStr;

  const dd = String(dayNum).padStart(2, '0');
  const mm = String(monthIdx + 1).padStart(2, '0');

  if (lang === 'en') {
    if (style === 'numeric') return `${dd} ${MONTHS_EN_SHORT[monthIdx]} ${year}`;
    return `${dayNum} ${MONTHS_EN_SHORT[monthIdx]} ${year}`;
  }

  if (style === 'numeric') return `${dd}.${mm}.${year}`;
  if (style === 'short') return `${dayNum} ${MONTHS_TR_SHORT[monthIdx]} ${year}`;
  return `${dayNum} ${MONTHS_TR[monthIdx]} ${year}`;
}

export function formatCoords(lat: number, lon: number, lang: Lang, digits = 4): string {
  const ns = lang === 'en' ? (lat >= 0 ? 'N' : 'S') : lat >= 0 ? 'K' : 'G';
  const ew = lang === 'en' ? (lon >= 0 ? 'E' : 'W') : lon >= 0 ? 'D' : 'B';
  return `${Math.abs(lat).toFixed(digits)}°${ns}, ${Math.abs(lon).toFixed(digits)}°${ew}`;
}

export function getCardinalShort(key: Cardinal8Key, lang: Lang): string {
  if (lang === 'tr') return key;
  const map: Record<Cardinal8Key, string> = {
    K: 'N',
    KD: 'NE',
    D: 'E',
    GD: 'SE',
    G: 'S',
    GB: 'SW',
    B: 'W',
    KB: 'NW',
  };
  return map[key];
}

export function getCardinalLabelLong(key: Cardinal8Key, lang: Lang): string {
  const tr: Record<Cardinal8Key, string> = {
    K: 'Kuzey (0°)',
    KD: 'Kuzeydoğu (45°)',
    D: 'Doğu (90°)',
    GD: 'Güneydoğu (135°)',
    G: 'Güney (180°)',
    GB: 'Güneybatı (225°)',
    B: 'Batı (270°)',
    KB: 'Kuzeybatı (315°)',
  };
  const en: Record<Cardinal8Key, string> = {
    K: 'North (0°)',
    KD: 'Northeast (45°)',
    D: 'East (90°)',
    GD: 'Southeast (135°)',
    G: 'South (180°)',
    GB: 'Southwest (225°)',
    B: 'West (270°)',
    KB: 'Northwest (315°)',
  };
  return lang === 'en' ? en[key] : tr[key];
}

export function getPermissionLabel(perm: ObservationSite['accessPermission'], lang: Lang): string {
  if (lang === 'en') {
    const map: Record<ObservationSite['accessPermission'], string> = {
      izinsiz: 'Public (no permit required)',
      izinli: 'Permitted site',
      beklemede: 'Permit pending',
      'uygun-degil': 'Not suitable',
    };
    return map[perm];
  }
  const map: Record<ObservationSite['accessPermission'], string> = {
    izinsiz: 'Halka açık (izin gerekmez)',
    izinli: 'İzinli nokta',
    beklemede: 'İzin bekleniyor',
    'uygun-degil': 'Uygun değil',
  };
  return map[perm];
}

export function getObstacleTypeLabel(type: ObstacleType, lang: Lang): string {
  if (lang === 'en') {
    const map: Record<ObstacleType, string> = {
      volkan: 'Volcanic cone',
      agac: 'Tree',
      yapi: 'Building',
      acik: 'Open horizon',
    };
    return map[type];
  }
  const map: Record<ObstacleType, string> = {
    volkan: 'Volkan konisi',
    agac: 'Ağaç',
    yapi: 'Yapı',
    acik: 'Açık ufuk',
  };
  return map[type];
}

export function getProfileBadge(horizon: HorizonProfile, lang: Lang): string {
  if (horizon.mode === 'preset') {
    return lang === 'en' ? `Preset ${horizon.presetDeg}°` : `Örnek ${horizon.presetDeg}°`;
  }
  if (horizon.mode === 'dir8') {
    return lang === 'en' ? '8-dir' : '8 yön';
  }
  return lang === 'en' ? '72-pt' : '72 nokta';
}

export function getScenarioLabel(horizon: HorizonProfile, lang: Lang): string {
  if (horizon.mode === 'preset') {
    return lang === 'en'
      ? `Scenario: ${horizon.presetDeg}° preset obstacle — model`
      : `Senaryo: ${horizon.presetDeg}° örnek engel — model`;
  }
  if (horizon.mode === 'dir8') {
    if (horizon.isFieldMeasured) {
      return lang === 'en' ? 'Profile: 8-dir — field input' : 'Profil: 8 yön — saha verisi';
    }
    return lang === 'en' ? 'Profile: 8-dir — model' : 'Profil: 8 yön — model';
  }
  if (horizon.isFieldMeasured) {
    return lang === 'en' ? 'Profile: 72-pt (5°) — field input' : 'Profil: 72 nokta (5°) — saha verisi';
  }
  return lang === 'en' ? 'Profile: 72-pt (5°) — model' : 'Profil: 72 nokta (5°) — model';
}

export function getSiteLocalized(site: ObservationSite, lang: Lang): {
  code: string;
  name: string;
  shortName: string;
  description: string;
} {
  if (lang === 'tr') {
    return {
      code: site.code,
      name: site.name,
      shortName: site.shortName,
      description: site.description,
    };
  }
  const map: Record<'A' | 'B' | 'C', { code: string; name: string; shortName: string; description: string }> = {
    A: {
      code: 'Site A',
      name: 'Kula Center',
      shortName: 'Kula Center',
      description:
        'Safe, open reference site to evaluate settlement light impact. Not a selected station inside Divlit.',
    },
    B: {
      code: 'Site B',
      name: 'Divlit Volcanic Park Entrance',
      shortName: 'Divlit Entrance',
      description:
        'Candidate permitted site near the ~2.7 km trail northeast of Kula center where the scoria cone is visible.',
    },
    C: {
      code: 'Site C',
      name: 'Lava Flow Margin',
      shortName: 'Lava Margin',
      description:
        'Alternative viewpoint with a more open southeastern horizon. An accessible site outside the park may be selected depending on permits.',
    },
  };
  return map[site.id];
}

export function isDefaultKulaCoords(lat: number, lon: number): boolean {
  return Math.abs(lat - 38.545378) < 0.00001 && Math.abs(lon - 28.645002) < 0.00001;
}

export function getDarkfieldViirsRows(lang: Lang) {
  if (lang === 'en') {
    return [
      {
        region: 'Kula',
        bortle: 4,
        note: 'Settlement-scale estimate (does not represent current darkness at Divlit)',
      },
      {
        region: 'Salihli',
        bortle: 5,
        note: 'Approximate class estimate for a denser settlement area',
      },
      {
        region: 'Manisa Center',
        bortle: 6,
        note: 'Approximate urban-scale sky class estimate',
      },
    ];
  }
  return [
    {
      region: 'Kula',
      bortle: 4,
      note: 'Yerleşim çevresi tahmini (Divlit’in güncel karanlığını göstermez)',
    },
    {
      region: 'Salihli',
      bortle: 5,
      note: 'Daha yoğun yerleşim ölçeğinde yaklaşık sınıf tahmini',
    },
    {
      region: 'Manisa Merkez',
      bortle: 6,
      note: 'Kentsel ölçekte yaklaşık sınıf tahmini',
    },
  ];
}

export function getModelFailureReasons(lang: Lang): string[] {
  if (lang === 'en') {
    return [
      'Clinometer or compass measurement error (azimuth drift / angular offset)',
      'Narrow volcanic cone between cardinal directions missed by the 8-dir profile',
      'Thin horizon cloud, haze, or atmospheric refraction uncertainty',
      'Local light dome or vehicle headlight glare in the star rising sector',
      'Observer dark-adaptation duration or visual perception difference',
      'Site coordinate or elevation logging offset',
    ];
  }
  return [
    'Klinometre veya pusula ölçüm hatası (azimut kayması / açısal sapma)',
    'İki ana yön arasındaki dar bir volkan konisinin 8 yönlü profilde kaçırılması',
    'Ufukta ince bulut, pus veya atmosferik kırılma belirsizliği',
    'Yıldızın doğduğu kesimde yerel ışık kubbesi / araç farı parlaması',
    'Gözlemci adaptasyon süresi veya görsel algılama farkı',
    'Gözlem noktasının koordinat veya yükseklik kaydı sapması',
  ];
}

export function getAcademicReferences(lang: Lang): string[] {
  if (lang === 'en') {
    return [
      '[1] UNESCO. Kula-Salihli UNESCO Global Geopark. International Geoscience and Geoparks Programme.',
      '[2] Koçman, A. (2004). Natural monuments of the “Burnt Land”: volcanic landforms of Kula. Aegean Geographical Journal, 13, 5–15.',
      '[3] Kula-Salihli Geopark (2023). Kula Divlit Volcanic Park. Geosites and walking trail.',
      '[4] Stellarium. Landscape Class Reference. Panorama and true horizon definition.',
      '[5] Yandex Maps. Kula, Manisa. Center coordinates used for preliminary calculations.',
      '[6] CDS, Strasbourg. SIMBAD Astronomical Database. Sirius (α Canis Majoris).',
      '[7] U.S. Naval Observatory. Computing Altitude and Azimuth from Greenwich Apparent Sidereal Time.',
      '[8] U.S. Naval Observatory. Computing Approximate Solar Coordinates. Appendix 2 lunar model.',
      '[9] Earth Observation Group. VIIRS Nighttime Light. Monthly Cloud-free DNB Composite.',
      '[10] Kyba, C. C. M. et al. (2015). Worldwide variations in artificial skyglow. Scientific Reports, 5, 8409.',
      '[11] Darkfield. Stargazing in Manisa, Türkiye. Settlement-scale estimates derived from 2024 VIIRS data.',
      '[12] International Dark-Sky Association (2021). International Dark Sky Park Program Guidelines (pp. 5–8).',
      '[13] NASA. Exploring the Moon: A Teacher’s Guide with Activities. Volcanic landforms on the Moon.',
      '[14] Open-Meteo. Weather Forecast API. Hourly cloud cover (cloud_cover).',
      '[15] Agafonkin, V. SunCalc. Approximate solar and lunar position algorithms.',
    ];
  }
  return [
    '[1] UNESCO. Kula-Salihli UNESCO Global Geopark. Uluslararası Yer Bilimleri ve Jeoparklar Programı.',
    '[2] Koçman, A. (2004). “Yanık Ülke”nin doğal anıtları: Kula yöresi volkanik oluşumları. Ege Coğrafya Dergisi, 13, 5–15.',
    '[3] Kula-Salihli Jeoparkı (2023). Kula Divlit Volkanik Park. Jeositler ve yürüyüş parkuru.',
    '[4] Stellarium. Landscape Class Reference. Panorama ve gerçek ufuk tanımı.',
    '[5] Yandex Maps. Kula, Manisa. Ön hesap için kullanılan merkez koordinatları.',
    '[6] CDS, Strasbourg. SIMBAD Astronomical Database. Sirius (α Canis Majoris).',
    '[7] U.S. Naval Observatory. Computing Altitude and Azimuth from Greenwich Apparent Sidereal Time.',
    '[8] U.S. Naval Observatory. Computing Approximate Solar Coordinates. Ek 2 Ay hesabı.',
    '[9] Earth Observation Group. VIIRS Nighttime Light. Monthly Cloud-free DNB Composite.',
    '[10] Kyba, C. C. M. ve diğerleri (2015). Worldwide variations in artificial skyglow. Scientific Reports, 5, 8409.',
    '[11] Darkfield. Stargazing in Manisa, Türkiye. 2024 VIIRS verilerinden türetilmiş yerleşim ölçeğinde tahminler.',
    '[12] International Dark-Sky Association (2021). International Dark Sky Park Program Guidelines (s. 5–8).',
    '[13] NASA. Exploring the Moon: A Teacher’s Guide with Activities. Ay yüzeyindeki volkanik oluşumlar.',
    '[14] Open-Meteo. Weather Forecast API. Saatlik bulut örtüsü, cloud_cover.',
    '[15] Agafonkin, V. SunCalc. Güneş ve Ay için yaklaşık konum hesapları.',
  ];
}
