export type SeasonMode = "cold" | "mild" | "heat";

/** Who the outfit guide is dressing; elderly/children get warmer thresholds. */
export type AudienceMode = "adult" | "elderly" | "children";

export type Region = "香港島" | "九龍" | "新界" | "離島";

export interface DayForecast {
  /** ISO date in Asia/Hong_Kong, e.g. 2026-12-14 */
  date: string;
  /** 星期一 */
  weekday: string;
  /** 12月14日 */
  label: string;
  min: number;
  max: number;
  minRh: number;
  maxRh: number;
  icon: number;
  weather: string;
  wind: string;
  /** Upper bound of the forecast Beaufort force, null when unparseable */
  windForce: number | null;
  /** Estimated wind speed in km/h from the Beaufort upper bound */
  windKmh: number;
  psr: string;
  isToday: boolean;
}

export interface StationReading {
  place: string;
  district: string;
  region: Region;
  temp: number;
}

export interface WeatherWarning {
  code: string;
  name: string;
  actionCode?: string;
  issueTime?: string;
  updateTime?: string;
  expireTime?: string;
}

export interface ColdFrontPlan {
  /** ISO date the front is expected to reach the coast */
  date: string;
  weekday: string;
  label: string;
  /** Index into days[] */
  index: number;
  /** Fall in daily maximum temperature versus the previous day */
  dropMax: number;
  /** Fall in daily minimum temperature versus the previous day */
  dropMin: number;
  /** Cumulative drop from the warmest day of the run to the trough */
  cumulativeDrop: number;
  /** Daily max on the day before the front */
  peakMax: number;
  /** Coldest forecast minimum in the cold-surge window */
  troughMin: number;
  /** 0-100 severity of the cold surge */
  severity: number;
  /** Where the arrival date came from */
  basis: "官方預告" | "預報數據推算";
  headline: string;
}

export interface Snapshot {
  /** HKO forecast issue time */
  updatedAt: string;
  /** HKO real-time observation time */
  observedAt: string;
  /** When this payload was assembled on the server */
  generatedAt: string;
  situation: string;
  days: DayForecast[];
  stations: StationReading[];
  hkoStation: StationReading | null;
  spread: { min: number; max: number; placeMin: string; placeMax: string } | null;
  humidity: number | null;
  uv: { value: number; desc: string } | null;
  warnings: WeatherWarning[];
  coldFront: ColdFrontPlan | null;
  mode: SeasonMode;
  source: "live" | "cached";
  /** Set when the payload was built from the bundled snapshot */
  staleSince: string | null;
}
