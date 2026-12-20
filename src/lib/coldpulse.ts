import type {
  AudienceMode,
  ColdFrontPlan,
  DayForecast,
  Region,
  SeasonMode,
  Snapshot,
  StationReading,
  WeatherWarning,
} from "./types";

/* ------------------------------------------------------------------ */
/* HKO station → district / region                                     */
/* ------------------------------------------------------------------ */

export const STATIONS: Record<string, { district: string; region: Region }> = {
  京士柏: { district: "油尖旺", region: "九龍" },
  香港天文台: { district: "油尖旺", region: "九龍" },
  黃竹坑: { district: "南區", region: "香港島" },
  打鼓嶺: { district: "北區", region: "新界" },
  流浮山: { district: "元朗", region: "新界" },
  大埔: { district: "大埔", region: "新界" },
  沙田: { district: "沙田", region: "新界" },
  屯門: { district: "屯門", region: "新界" },
  將軍澳: { district: "西貢", region: "新界" },
  西貢: { district: "西貢", region: "新界" },
  長洲: { district: "離島", region: "離島" },
  赤鱲角: { district: "離島", region: "離島" },
  青衣: { district: "葵青", region: "新界" },
  石崗: { district: "元朗", region: "新界" },
  荃灣可觀: { district: "荃灣", region: "新界" },
  荃灣城門谷: { district: "荃灣", region: "新界" },
  香港公園: { district: "中西區", region: "香港島" },
  筲箕灣: { district: "東區", region: "香港島" },
  九龍城: { district: "九龍城", region: "九龍" },
  跑馬地: { district: "灣仔", region: "香港島" },
  黃大仙: { district: "黃大仙", region: "九龍" },
  赤柱: { district: "南區", region: "香港島" },
  觀塘: { district: "觀塘", region: "九龍" },
  深水埗: { district: "深水埗", region: "九龍" },
  啟德跑道公園: { district: "九龍城", region: "九龍" },
  元朗公園: { district: "元朗", region: "新界" },
  大美督: { district: "大埔", region: "新界" },
};

/* ------------------------------------------------------------------ */
/* Raw API shapes (only the fields we read)                           */
/* ------------------------------------------------------------------ */

export interface RawForecastDay {
  forecastDate: string;
  week: string;
  forecastWind: string;
  forecastWeather: string;
  forecastMaxtemp: { value: number };
  forecastMintemp: { value: number };
  forecastMaxrh: { value: number };
  forecastMinrh: { value: number };
  ForecastIcon: number;
  PSR?: string;
}

export interface RawFnd {
  generalSituation?: string;
  weatherForecast?: RawForecastDay[];
  updateTime?: string;
}

export interface RawRhr {
  updateTime?: string;
  temperature?: { data?: { place: string; value: number; unit: string }[] };
  humidity?: { data?: { place: string; value: number; unit: string }[] };
  uvindex?: { data?: { place: string; value: number; desc: string }[] };
}

export type RawWarnsum = Record<
  string,
  { name?: string; actionCode?: string; issueTime?: string; updateTime?: string; expireTime?: string }
>;

/* ------------------------------------------------------------------ */
/* Small helpers                                                      */
/* ------------------------------------------------------------------ */

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const round1 = (n: number) => Math.round(n * 10) / 10;

export function hkoDateToIso(value: string): string {
  if (!/^\d{8}$/.test(value)) return value;
  return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
}

export function isoToLabel(iso: string): string {
  const [, month, day] = iso.split("-");
  return `${Number(month)}月${Number(day)}日`;
}

/** Midpoint wind speed (km/h) of each Beaufort force. */
export const BEAUFORT_KMH = [1, 3, 8, 15, 22, 32, 43, 54, 65, 76, 88, 100, 113, 125, 140, 160, 180, 200];

export function parseWindForce(text: string): number | null {
  if (!text) return null;
  const range = text.match(/(\d{1,2})\s*至\s*(\d{1,2})\s*級/);
  if (range) return clamp(Number(range[2]), 0, 17);
  const single = text.match(/(\d{1,2})\s*級/);
  if (single) return clamp(Number(single[1]), 0, 17);
  return null;
}

const WEEKDAYS = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

function weekdayIndexFromIso(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function weekdayFromIso(iso: string): string {
  return WEEKDAYS[weekdayIndexFromIso(iso)];
}

export function weekendFromIso(iso: string): string {
  return weekdayFromIso(iso);
}

/* ------------------------------------------------------------------ */
/* Weather icon key (text-first, code as tie-breaker)                  */
/* ------------------------------------------------------------------ */

export type IconKey = "sun" | "partly" | "cloudy" | "rain" | "heavy-rain" | "storm" | "wind" | "frost" | "snow" | "hot";

export function iconKey(icon: number, weather: string): IconKey {
  const w = weather ?? "";
  if (/雷暴|雷雨/.test(w) || (icon >= 65 && icon <= 69)) return "storm";
  if (/雪/.test(w) || (icon >= 76 && icon <= 78)) return icon >= 77 ? "rain" : "snow";
  if (/霜/.test(w)) return "frost";
  if (/雨勢有時|大雨|暴雨/.test(w) || (icon >= 63 && icon <= 64)) return "heavy-rain";
  if (/雨|驟雨|微雨/.test(w) || (icon >= 60 && icon <= 64)) return "rain";
  if (/寒冷|嚴寒|清涼/.test(w) && /天晴|陽光/.test(w)) return "sun";
  if (/密雲/.test(w)) return "cloudy";
  if (/多雲/.test(w) || (icon >= 52 && icon <= 59)) return "cloudy";
  if (/陽光|天晴|明朗|乾燥/.test(w) || (icon >= 50 && icon <= 51)) return "sun";
  if (/風/.test(w) || (icon >= 80 && icon <= 84)) return "wind";
  if (/炎熱|酷熱/.test(w)) return "hot";
  return "partly";
}

/* ------------------------------------------------------------------ */
/* Comfort maths                                                      */
/* ------------------------------------------------------------------ */

/** JAG/TI wind chill (°C). Validated for ≤10°C but reads sensibly to 18°C. */
export function windChill(tempC: number, windKmh: number): number {
  const v = Math.max(windKmh, 0);
  if (v < 4.8) return tempC;
  const p = Math.pow(v, 0.16);
  return round1(13.12 + 0.6215 * tempC - 11.37 * p + 0.3965 * tempC * p);
}

/** Rothfusz heat index (°C). */
export function heatIndex(tempC: number, humidity: number): number {
  const T = tempC;
  const R = humidity;
  const hi =
    -8.784695 +
    1.61139411 * T +
    2.338549 * R -
    0.14611605 * T * R -
    0.012308094 * T * T -
    0.016424828 * R * R +
    0.002211732 * T * T * R +
    0.00072546 * T * R * R -
    0.000003582 * T * T * R * R;
  return round1(hi);
}

/** What the body actually feels, given the season mode. */
export function feelsLike(tempC: number, windKmh: number, humidity: number, mode: SeasonMode): number {
  if (mode === "heat" || tempC >= 27) return heatIndex(tempC, humidity || 70);
  if (tempC <= 18) return windChill(tempC, windKmh);
  return round1(tempC);
}

export type OutfitTier = "extreme" | "severe" | "cold" | "cool" | "mild" | "warm" | "hot";

export interface OutfitLayer {
  key: "base" | "mid" | "shell" | "extras" | "shield";
  name: string;
  detail: string;
  on: boolean;
}

export interface OutfitAdvice {
  tier: OutfitTier;
  title: string;
  summary: string;
  layers: OutfitLayer[];
  tip: string;
  /** Who this advice was adjusted for. */
  audience: AudienceMode;
  /** Temperature actually used for tiering, after the audience warmth offset. */
  effectiveFeels: number;
  /** Plain-language explanation of the adjustment; null for the adult default. */
  audienceNote: string | null;
}

/**
 * Elderly and children lose / regulate heat less reliably than adults, so in
 * cool weather their clothing tiers kick in earlier: the guide tiers them as
 * if it felt `warmthOffsetC` colder (roughly one extra layer). The offset is
 * deliberately NOT applied above 22°C — downgrading hot-weather advice would
 * be dangerous; there the modes only strengthen sun/water reminders instead.
 * This is a general layering heuristic, not medical advice.
 */
export const AUDIENCE_MODES: Record<
  AudienceMode,
  { label: string; warmthOffsetC: number; tip: string; extrasDetail: string }
> = {
  adult: { label: "成人", warmthOffsetC: 0, tip: "", extrasDetail: "" },
  elderly: {
    label: "長者",
    warmthOffsetC: 3,
    tip: "長者模式：起身同出門前先着暖，留意手腳冰冷、頭暈或胸口唔舒服，唔妥要休息同求醫。",
    extrasDetail: "長者模式必帶：薄頸巾同帽隨身，晚風同冷氣場所都用得着",
  },
  children: {
    label: "小童",
    warmthOffsetC: 2,
    tip: "小童模式：以多一層、易除易着為原則；玩到出汗要即刻抹乾，唔好俾汗濕嘅衫貼住身吹風。",
    extrasDetail: "小童模式必帶：多帶一件薄外套或頸巾，方便隨時加減",
  },
};

/** Temperature used for outfit tiering after the audience warmth offset. */
export function audienceEffectiveFeels(feels: number, audience: AudienceMode): number {
  if (audience === "adult" || feels > 22) return feels;
  return feels - AUDIENCE_MODES[audience].warmthOffsetC;
}

export function outfitAdvice(
  feels: number,
  windForce: number,
  raining: boolean,
  audience: AudienceMode = "adult",
): OutfitAdvice {
  const windy = windForce >= 5;
  const effectiveFeels = audienceEffectiveFeels(feels, audience);
  const tier: OutfitTier =
    effectiveFeels <= 5
      ? "extreme"
      : effectiveFeels <= 9
        ? "severe"
        : effectiveFeels <= 13
          ? "cold"
          : effectiveFeels <= 17
            ? "cool"
            : effectiveFeels <= 22
              ? "mild"
              : effectiveFeels <= 27
                ? "warm"
                : "hot";

  const base: Record<OutfitTier, Omit<OutfitAdvice, "audience" | "effectiveFeels" | "audienceNote">> = {
    extreme: {
      tier,
      title: "極寒戒備",
      summary: "體感徘徊冰點，暴露十分鐘就痛。",
      layers: [
        { key: "base", name: "發熱保暖內衣", detail: "羊毛或抓絨底層，貼身唔好鬆", on: true },
        { key: "mid", name: "厚羊毛中層", detail: "厚針織＋背心，鎖住體熱", on: true },
        { key: "shell", name: "羽絨長褸", detail: "防風防水外層，拉鏈要拉到底", on: true },
        { key: "extras", name: "帽・頸套・手套", detail: "手腳耳仔最先凍傷，全部戴上", on: true },
      ],
      tip: "長者同小朋友唔好清晨出街；室內暖爐要留通風。",
    },
    severe: {
      tier,
      title: "嚴寒",
      summary: "冷風刺骨，風寒效應明顯。",
      layers: [
        { key: "base", name: "保暖內衣", detail: "發熱或羊毛底層", on: true },
        { key: "mid", name: "厚毛衣／抓絨", detail: "加一件薄羽絨背心更穩", on: true },
        { key: "shell", name: "防風外套／薄羽絨", detail: "擋住北風最關鍵", on: true },
        { key: "extras", name: "帽・頸巾・手套", detail: "風大時一定要", on: true },
      ],
      tip: "日出前係全日最凍，返早班記得加多一層。",
    },
    cold: {
      tier,
      title: "寒冷",
      summary: "要出動洋蔥式三層，早晚最凍。",
      layers: [
        { key: "base", name: "長袖保暖內衣", detail: "薄發熱底層就夠", on: true },
        { key: "mid", name: "毛衣／衛衣", detail: "中層保留可拆彈性", on: true },
        { key: "shell", name: "防風外套", detail: "擋風比厚度更重要", on: true },
        { key: "extras", name: "頸巾", detail: "風大或長時間戶外先帶", on: windy },
      ],
      tip: "日間有陽光會暖幾度，中層要揀易除嘅。",
    },
    cool: {
      tier,
      title: "清涼",
      summary: "早晚涼，日間舒服。",
      layers: [
        { key: "base", name: "長袖上衣", detail: "棉質或薄發熱", on: true },
        { key: "mid", name: "薄外套／開胸衫", detail: "隨身方便加減", on: true },
        { key: "shell", name: "風褸", detail: "大風或落雨先需要", on: windy || raining },
        { key: "extras", name: "薄頸巾", detail: "怕凍嘅人可以帶", on: windy },
      ],
      tip: "洋蔥式着法最啱呢種日溫差十度嘅天氣。",
    },
    mild: {
      tier,
      title: "舒適偏涼",
      summary: "一件薄外套應付早晚就夠。",
      layers: [
        { key: "base", name: "短袖或薄長袖", detail: "日間會出汗", on: true },
        { key: "mid", name: "薄外套", detail: "入夜或入冷氣場所着", on: true },
        { key: "shell", name: "風褸", detail: "落雨或大風先帶", on: raining },
        { key: "extras", name: "頸巾", detail: "唔需要", on: false },
      ],
      tip: "全日溫差大，外套唔好留喺屋企。",
    },
    warm: {
      tier,
      title: "溫暖",
      summary: "輕裝上陣，注意防曬。",
      layers: [
        { key: "base", name: "短袖透氣上衣", detail: "排汗物料最舒服", on: true },
        { key: "mid", name: "薄襯衫", detail: "防曬兼應付冷氣", on: true },
        { key: "shell", name: "輕便雨具", detail: "落雨先帶", on: raining },
        { key: "extras", name: "太陽帽", detail: "紫外線偏高時", on: false },
      ],
      tip: "行山記得帶水，濕度高體感會更熱。",
    },
    hot: {
      tier,
      title: "酷熱",
      summary: "高溫高濕，慎防中暑。",
      layers: [
        { key: "base", name: "清爽排汗短袖", detail: "淺色、寬鬆最散熱", on: true },
        { key: "mid", name: "防曬外套", detail: "防紫外線，選透氣網眼", on: true },
        { key: "shell", name: "摺傘", detail: "遮太陽亦擋驟雨", on: true },
        { key: "extras", name: "水・電解質", detail: "每 20 分鐘補水", on: true },
      ],
      tip: "下午兩點前避免長時間戶外活動；室內都要補水。",
    },
  };

  const advice = base[tier];
  if (audience === "adult") {
    return { ...advice, audience, effectiveFeels, audienceNote: null };
  }

  const mode = AUDIENCE_MODES[audience];
  // Accessories stop being optional for elderly/children in every tier:
  // scarf/hat when cool, sun hat / water when warm.
  const layers = advice.layers.map((layer) => {
    if (layer.key !== "extras" || layer.on) return layer;
    const coolTier = tier === "mild" || tier === "cool" || tier === "cold";
    return { ...layer, on: true, detail: coolTier ? mode.extrasDetail : layer.detail };
  });
  const audienceNote =
    feels > 22
      ? `${mode.label}模式：天氣偏暖，唔下調保暖門檻，改為加強防曬同補水提示。`
      : `${mode.label}模式：保暖門檻下調 ${mode.warmthOffsetC}°C，以等效體感 ${effectiveFeels}°C 分級（實際預計最低 ${feels}°C），即係大約多一層。`;

  return {
    ...advice,
    layers,
    tip: `${advice.tip} ${mode.tip}`,
    audience,
    effectiveFeels,
    audienceNote,
  };
}

/* ------------------------------------------------------------------ */
/* Forecast parsing                                                   */
/* ------------------------------------------------------------------ */

export function parseForecastDays(raw: RawFnd, todayIso: string): DayForecast[] {
  const list = raw.weatherForecast ?? [];
  return list.map((day) => {
    const date = hkoDateToIso(day.forecastDate);
    const windForce = parseWindForce(day.forecastWind);
    return {
      date,
      weekday: day.week || weekdayFromIso(date),
      label: isoToLabel(date),
      min: day.forecastMintemp?.value ?? 0,
      max: day.forecastMaxtemp?.value ?? 0,
      minRh: day.forecastMinrh?.value ?? 0,
      maxRh: day.forecastMaxrh?.value ?? 0,
      icon: day.ForecastIcon ?? 50,
      weather: day.forecastWeather ?? "",
      wind: day.forecastWind ?? "",
      windForce,
      windKmh: windForce === null ? 0 : BEAUFORT_KMH[windForce] ?? 0,
      psr: day.PSR ?? "",
      isToday: date === todayIso,
    };
  });
}

export function parseStations(raw: RawRhr): StationReading[] {
  const data = raw.temperature?.data ?? [];
  return data
    .filter((item) => typeof item.value === "number" && !Number.isNaN(item.value))
    .map((item) => {
      const meta = STATIONS[item.place] ?? { district: item.place, region: "新界" as Region };
      return {
        place: item.place,
        district: meta.district,
        region: meta.region,
        temp: item.value,
      };
    })
    .sort((a, b) => a.temp - b.temp);
}

export function parseWarnings(raw: RawWarnsum): WeatherWarning[] {
  return Object.entries(raw ?? {})
    .filter(([, value]) => value && typeof value === "object")
    .map(([code, value]) => ({
      code,
      name: value.name ?? code,
      actionCode: value.actionCode,
      issueTime: value.issueTime,
      updateTime: value.updateTime,
      expireTime: value.expireTime,
    }));
}

/* ------------------------------------------------------------------ */
/* Cold-front detection                                               */
/* ------------------------------------------------------------------ */

function resolveFrontIndexFromText(text: string, days: DayForecast[]): number | null {
  if (!text || !/冷鋒/.test(text)) return null;
  const todayIndex = Math.max(0, days.findIndex((d) => d.isToday));
  if (/冷鋒.{0,12}(今日|今晚|今日稍後)/.test(text)) return todayIndex;
  if (/冷鋒.{0,12}明日/.test(text)) return todayIndex + 1 < days.length ? todayIndex + 1 : null;
  if (/冷鋒.{0,12}後日/.test(text)) return todayIndex + 2 < days.length ? todayIndex + 2 : null;
  const weekday = text.match(/冷鋒.{0,16}(星期[一二三四五六日天])/);
  if (weekday) {
    const target = weekday[1] === "星期天" ? "星期日" : weekday[1];
    const found = days.findIndex((d, i) => i >= todayIndex && d.weekday === target);
    if (found >= 0) return found;
  }
  return null;
}

export function detectColdFront(days: DayForecast[], situation: string): ColdFrontPlan | null {
  if (days.length < 2) return null;

  let bestIndex = -1;
  let bestScore = 0;
  for (let i = 1; i < days.length; i += 1) {
    const dropMax = days[i - 1].max - days[i].max;
    const dropMin = days[i - 1].min - days[i].min;
    const score = dropMax + dropMin * 0.8;
    if ((dropMax >= 3 || (dropMax >= 2 && dropMin >= 2)) && score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }
  if (bestIndex < 0) return null;

  const textIndex = resolveFrontIndexFromText(situation, days);
  const index = textIndex !== null && textIndex > 0 ? textIndex : bestIndex;
  const basis: ColdFrontPlan["basis"] = textIndex !== null && textIndex > 0 ? "官方預告" : "預報數據推算";

  const front = days[index];
  const prev = days[index - 1];
  const window = days.slice(index, Math.min(index + 3, days.length));
  const troughMin = Math.min(...window.map((d) => d.min));
  const troughMax = Math.min(...window.map((d) => d.max));
  const peakMax = Math.max(...days.slice(Math.max(0, index - 3), index).map((d) => d.max));
  const dropMax = prev.max - front.max;
  const dropMin = prev.min - front.min;
  const cumulativeDrop = Math.max(0, peakMax - troughMax);

  const cold = clamp((20 - troughMin) / 16, 0, 1);
  const drop = clamp(cumulativeDrop / 10, 0, 1);
  const windForce = Math.max(...window.map((d) => d.windForce ?? 0));
  const wind = clamp((windForce - 3) / 5, 0, 1);
  const severity = Math.round(100 * (0.45 * cold + 0.35 * drop + 0.2 * wind));

  const headline = `${front.weekday}冷鋒抵港，${window[window.length - 1].weekday}早上低見 ${troughMin}°C`;

  return {
    date: front.date,
    weekday: front.weekday,
    label: front.label,
    index,
    dropMax: round1(dropMax),
    dropMin: round1(dropMin),
    cumulativeDrop: round1(cumulativeDrop),
    peakMax,
    troughMin,
    severity,
    basis,
    headline,
  };
}

export function detectMode(days: DayForecast[]): SeasonMode {
  if (!days.length) return "mild";
  const hottest = Math.max(...days.map((d) => d.max));
  const coldest = Math.min(...days.map((d) => d.min));
  if (hottest >= 30) return "heat";
  if (coldest <= 15) return "cold";
  if (hottest <= 26) return "mild";
  return "mild";
}

/* ------------------------------------------------------------------ */
/* Snapshot assembly                                                  */
/* ------------------------------------------------------------------ */

export function buildSnapshot(
  fnd: RawFnd,
  rhr: RawRhr,
  warn: RawWarnsum,
  options: { now?: Date; source?: "live" | "cached"; staleSince?: string | null } = {},
): Snapshot {
  const now = options.now ?? new Date();
  // Fixed +08:00 offset (Hong Kong has no daylight saving), independent of the host timezone.
  const nowHk = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const todayIso = `${nowHk.getUTCFullYear()}-${String(nowHk.getUTCMonth() + 1).padStart(2, "0")}-${String(nowHk.getUTCDate()).padStart(2, "0")}`;

  const days = parseForecastDays(fnd, todayIso);
  const stations = parseStations(rhr);
  const hkoStation = stations.find((s) => s.place === "香港天文台") ?? stations[0] ?? null;
  const humidity = rhr.humidity?.data?.[0]?.value ?? null;
  const uvRaw = rhr.uvindex?.data?.[0];
  const spread =
    stations.length > 0
      ? {
          min: stations[0].temp,
          max: stations[stations.length - 1].temp,
          placeMin: stations[0].place,
          placeMax: stations[stations.length - 1].place,
        }
      : null;

  return {
    updatedAt: fnd.updateTime ?? "",
    observedAt: rhr.updateTime ?? "",
    generatedAt: now.toISOString(),
    situation: fnd.generalSituation ?? "",
    days,
    stations,
    hkoStation,
    spread,
    humidity,
    uv: uvRaw ? { value: uvRaw.value, desc: uvRaw.desc } : null,
    warnings: parseWarnings(warn),
    coldFront: detectColdFront(days, fnd.generalSituation ?? ""),
    mode: detectMode(days),
    source: options.source ?? "live",
    staleSince: options.staleSince ?? null,
  };
}

/** Hours from `now` until the estimated front arrival (12:00 HKT on the front day). */
export function hoursUntilFront(dateIso: string, now: Date): number {
  const target = new Date(`${dateIso}T12:00:00+08:00`).getTime();
  return (target - now.getTime()) / 3_600_000;
}

export function severityLabel(severity: number): string {
  if (severity >= 70) return "嚴峻";
  if (severity >= 50) return "強";
  if (severity >= 30) return "中等";
  return "輕微";
}

export function beaufortLabel(force: number | null | undefined): string {
  if (force === null || force === undefined) return "—";
  return `${force} 級`;
}
