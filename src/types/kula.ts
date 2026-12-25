export type TabId =
  | 'simulator'
  | 'horizon'
  | 'comparison'
  | 'validation'
  | 'jury'
  | 'export';

export type HorizonMode = 'preset' | 'dir8' | 'dir72';

export type ObstacleType = 'volkan' | 'agac' | 'yapi' | 'acik';

export type Cardinal8Key = 'K' | 'KD' | 'D' | 'GD' | 'G' | 'GB' | 'B' | 'KB';

export interface HorizonPoint72 {
  azimuth: number; // 0, 5, 10, ..., 355
  altitude: number | null; // null if not yet measured in field mode
  obstacleType: ObstacleType;
}

export interface LightSource {
  id: string;
  azimuth: number; // degrees 0-359
  spread: number; // angular half-width degrees, e.g. 20
  intensity: 'low' | 'medium' | 'high';
  type: string; // e.g., "LED sokak lambası / yerleşim kubbesi"
  description: string;
}

export interface HorizonProfile {
  mode: HorizonMode;
  presetDeg: number; // 0, 5, 15 (or custom uniform)
  isFieldMeasured: boolean;
  dir8: Record<Cardinal8Key, number>;
  dir8Types: Record<Cardinal8Key, ObstacleType>;
  dir72: HorizonPoint72[];
  lightSources: LightSource[];
  shieldingNote: string;
  blockingLandformNote: string;
}

export type SiteId = 'A' | 'B' | 'C';

export interface ObservationSite {
  id: SiteId;
  code: string;
  name: string;
  shortName: string;
  description: string;
  latitude: number;
  longitude: number;
  elevationM: number | null;
  accessPermission: 'izinsiz' | 'izinli' | 'beklemede' | 'uygun-degil';
  permissionNote: string;
  isDefaultCoordinateNote?: boolean;
  horizon: HorizonProfile;
  viirsRadiance: number | null;
  viirsCloudFreeCount: number | null;
  viirsMonth: string;
  meterCode: string;
}

export interface SqmSession {
  id: string;
  siteId: SiteId;
  date: string; // YYYY-MM-DD (evening date)
  timeTsi: string; // HH:MM
  meterCode: string;
  cloudiness: string;
  readings: Array<number | null>; // 5 SQM-L readings mag/arcsec²
  notes: string;
}

export interface ObserverLog {
  id: string;
  siteId: SiteId;
  date: string; // YYYY-MM-DD
  starId: string;
  observer1Time: string; // HH:MM or ""
  observer2Time: string; // HH:MM or ""
  notVisible: boolean;
  photoCode: string;
  notes: string;
}

export interface RotationNight {
  night: 1 | 2 | 3;
  order: SiteId[];
  date: string;
  completed: Record<SiteId, boolean>;
}

export interface StarCatalogEntry {
  id: string;
  name: string;
  bayer: string;
  constellationTr: string;
  constellationEn: string;
  raHours: number; // J2000 RA in decimal hours
  decDeg: number; // J2000 Dec in decimal degrees
  mag: number; // Apparent visual magnitude
  colorHex: string;
  isPrimaryTarget?: boolean;
}

export interface MinuteSample {
  index: number; // 0..840 (840 steps covering 18:00..08:00)
  minuteOffset: number; // minutes since 18:00 TSİ
  utcMs: number;
  timeStr: string; // "HH:MM"
  isNextDay: boolean;
  starAlt: number;
  starAz: number;
  sunAlt: number;
  sunAz: number;
  moonAlt: number;
  moonAz: number;
  moonIllum: number;
  obstacleAlt: number;
  obstacleAltDir8: number;
  obstacleAltDir72: number;
  isDarkSun: boolean; // sunAlt <= -18
  isDarkMoon: boolean; // moonAlt <= -2
  isDark: boolean; // sun ok && (moonMode || moon ok)
  visibleFlat: boolean; // isDark && starAlt > 0
  visibleLocal: boolean; // isDark && starAlt > obstacleAlt
  visible5: boolean;
  visible15: boolean;
  visibleDir8: boolean;
  visibleDir72: boolean;
}

export interface NightScanResult {
  samples: MinuteSample[];
  flatMinutes: number;
  flatFirst: string | null;
  flatLast: string | null;
  flatBeforeMidnight: number;
  flatAfterMidnight: number;
  localMinutes: number;
  localFirst: string | null;
  localLast: string | null;
  localBeforeMidnight: number;
  localAfterMidnight: number;
  lostMinutes: number;
  lostPercent: number;
  minutes5: number;
  first5: string | null;
  last5: string | null;
  minutes15: number;
  first15: string | null;
  last15: string | null;
  dir8Minutes: number;
  dir72Minutes: number;
  dir8First: string | null;
  dir72First: string | null;
  at2100: MinuteSample | null;
  sampleAtStart: MinuteSample;
}

export interface CloudForecastState {
  loading: boolean;
  error: string | null;
  fetchedAt: string | null;
  hourly: Array<{
    timeIso: string;
    timeTsiLabel: string;
    cloudCover: number;
  }>;
  selectedHourCloud: number | null;
  dateMatched: boolean;
}

export interface DiscussionNotes {
  reasons: string[];
  customText: string;
}

export interface Ek1Meta {
  observer1Name: string;
  observer2Name: string;
  weatherNote: string;
  photoCode: string;
  generalNotes: string;
  glareNotes: string;
  cloudinessLabel: string;
  selectedNightDate: string;
}

export interface AppState {
  version: number;
  activeTab: TabId;
  activeSiteId: SiteId;
  selectedDate: string; // YYYY-MM-DD (evening date)
  selectedStarId: string;
  moonVolkanMode: boolean;
  showLightDomes: boolean;
  showDir8Overlay: boolean;
  cardLanguage: 'tr' | 'en';
  sites: Record<SiteId, ObservationSite>;
  sqmSessions: SqmSession[];
  observerLogs: ObserverLog[];
  rotationPlan: RotationNight[];
  discussion: DiscussionNotes;
  ek1Meta: Ek1Meta;
}
