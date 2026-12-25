import {
  AppState,
  Cardinal8Key,
  HorizonPoint72,
  HorizonProfile,
  ObservationSite,
  ObstacleType,
  RotationNight,
} from '../types/kula';

export const KULA_CENTER_LAT = 38.545378;
export const KULA_CENTER_LON = 28.645002;
export const DARKSKY_PARK_REFERENCE_SQM = 21.2;

export const OBSTACLE_TYPE_LABELS: Record<ObstacleType, string> = {
  volkan: 'Volkan konisi',
  agac: 'Ağaç',
  yapi: 'Yapı',
  acik: 'Açık ufuk',
};

export const DARKFIELD_2024_VIIRS = [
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

export const DRAFT_CALIBRATION_REFERENCES = {
  '2027-01-02': {
    label: '2 Ocak 2027',
    siriusAlt2100: 10.7,
    flatRange: '19:59 – 04:25',
    flatMinutes: 506,
    beforeMidnight: 241,
    afterMidnight: 265,
    low5Range: '20:27 – 04:25',
    low5Minutes: 478,
    low5Loss: 28,
    high15Range: '21:27 – 04:25',
    high15Minutes: 418,
    high15Loss: 88,
  },
  '2026-12-31': {
    label: '31 Aralık 2026',
    flatRange: '20:07 – 02:15',
    high15Start: '21:35',
  },
  '2027-01-03': {
    label: '3 Ocak 2027',
    flatRange: '19:55 – 05:28',
    high15Range: '21:23 – 04:35',
    high15Loss: 141,
  },
};

export const MODEL_FAILURE_REASONS = [
  'Klinometre veya pusula ölçüm hatası (azimut kayması / açısal sapma)',
  'İki ana yön arasındaki dar bir volkan konisinin 8 yönlü profilde kaçırılması',
  'Ufukta ince bulut, pus veya atmosferik kırılma belirsizliği',
  'Yıldızın doğduğu kesimde yerel ışık kubbesi / araç farı parlaması',
  'Gözlemci adaptasyon süresi veya görsel algılama farkı',
  'Gözlem noktasının koordinat veya yükseklik kaydı sapması',
];

export const ACADEMIC_REFERENCES = [
  '[1] UNESCO. Kula-Salihli UNESCO Global Geopark. Uluslararası Yer Bilimleri ve Jeoparklar Programı.',
  '[2] Koçman, A. (2004). “Yanık Ülke”nin doğal anıtları: Kula yöresi volkanik oluşumları. Ege Coğrafya Dergisi, 13, 5-15.',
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

export function createEmpty72Points(): HorizonPoint72[] {
  return Array.from({ length: 72 }, (_, idx) => ({
    azimuth: idx * 5,
    altitude: null,
    obstacleType: 'acik' as ObstacleType,
  }));
}

export function createEmptyDir8(): Record<Cardinal8Key, number> {
  return {
    K: 0,
    KD: 0,
    D: 0,
    GD: 0,
    G: 0,
    GB: 0,
    B: 0,
    KB: 0,
  };
}

export function createEmptyDir8Types(): Record<Cardinal8Key, ObstacleType> {
  return {
    K: 'acik',
    KD: 'acik',
    D: 'acik',
    GD: 'acik',
    G: 'acik',
    GB: 'acik',
    B: 'acik',
    KB: 'acik',
  };
}

export function createDefaultHorizon(presetDeg = 15): HorizonProfile {
  return {
    mode: 'preset',
    presetDeg,
    isFieldMeasured: false,
    dir8: createEmptyDir8(),
    dir8Types: createEmptyDir8Types(),
    dir72: createEmpty72Points(),
    lightSources: [],
    shieldingNote: '',
    blockingLandformNote: '',
  };
}

export function createDefaultSites(): Record<'A' | 'B' | 'C', ObservationSite> {
  return {
    A: {
      id: 'A',
      code: 'Nokta A',
      name: 'Kula Merkez',
      shortName: 'Kula Merkez',
      description:
        'Güvenli, açık alan; yerleşim ışıklarının etkisini karşılaştırmak için referans nokta. Divlit’te seçilmiş bir istasyon değildir.',
      latitude: KULA_CENTER_LAT,
      longitude: KULA_CENTER_LON,
      elevationM: null,
      accessPermission: 'izinsiz',
      permissionNote: 'Halka açık alan — saha keşfinde doğrulanacak.',
      isDefaultCoordinateNote: true,
      horizon: createDefaultHorizon(15),
      viirsRadiance: null,
      viirsCloudFreeCount: null,
      viirsMonth: '',
      meterCode: '',
    },
    B: {
      id: 'B',
      code: 'Nokta B',
      name: 'Divlit Volkanik Parkı Girişi',
      shortName: 'Divlit Girişi',
      description:
        'Kula merkezinin kuzeydoğusundaki ~2,7 km yürüyüş yolu çevresinde, cüruf konisinin görüldüğü izinli aday nokta.',
      latitude: KULA_CENTER_LAT,
      longitude: KULA_CENTER_LON,
      elevationM: null,
      accessPermission: 'beklemede',
      permissionNote: 'Gece erişim izni ve kesin koordinat gündüz keşfinde girilecek.',
      isDefaultCoordinateNote: true,
      horizon: createDefaultHorizon(5),
      viirsRadiance: null,
      viirsCloudFreeCount: null,
      viirsMonth: '',
      meterCode: '',
    },
    C: {
      id: 'C',
      code: 'Nokta C',
      name: 'Lav Akıntısı Kenarı',
      shortName: 'Lav Kenarı',
      description:
        'Güneydoğu ufku daha açık alternatif seyir noktası. Yönetim iznine göre park dışındaki erişilebilir nokta seçilebilir.',
      latitude: KULA_CENTER_LAT,
      longitude: KULA_CENTER_LON,
      elevationM: null,
      accessPermission: 'beklemede',
      permissionNote: 'Kesin koordinat ve izin durumu henüz girilmedi.',
      isDefaultCoordinateNote: true,
      horizon: createDefaultHorizon(0),
      viirsRadiance: null,
      viirsCloudFreeCount: null,
      viirsMonth: '',
      meterCode: '',
    },
  };
}

export function createDefaultRotationPlan(): RotationNight[] {
  return [
    { night: 1, order: ['A', 'B', 'C'], date: '', completed: { A: false, B: false, C: false } },
    { night: 2, order: ['B', 'C', 'A'], date: '', completed: { A: false, B: false, C: false } },
    { night: 3, order: ['C', 'A', 'B'], date: '', completed: { A: false, B: false, C: false } },
  ];
}

export function createInitialAppState(): AppState {
  return {
    version: 1,
    activeTab: 'simulator',
    activeSiteId: 'A',
    selectedDate: '2027-01-02',
    selectedStarId: 'sirius',
    moonVolkanMode: false,
    showLightDomes: true,
    showDir8Overlay: false,
    cardLanguage: 'tr',
    sites: createDefaultSites(),
    sqmSessions: [],
    observerLogs: [],
    rotationPlan: createDefaultRotationPlan(),
    discussion: {
      reasons: [],
      customText: '',
    },
    ek1Meta: {
      observer1Name: '',
      observer2Name: '',
      weatherNote: '',
      photoCode: '',
      generalNotes: '',
      glareNotes: '',
      cloudinessLabel: '',
      selectedNightDate: '2027-01-02',
    },
  };
}
