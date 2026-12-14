import { describe, expect, it } from "vitest";
import fnd from "../src/lib/fixtures/fnd.json";
import rhr from "../src/lib/fixtures/rhrread.json";
import {
  beaufortLabel,
  buildSnapshot,
  detectColdFront,
  detectMode,
  feelsLike,
  heatIndex,
  hoursUntilFront,
  iconKey,
  outfitAdvice,
  parseForecastDays,
  parseStations,
  parseWindForce,
  severityLabel,
  windChill,
  type RawFnd,
  type RawRhr,
} from "@/lib/coldpulse";
import { bandPath, pointsFor, smoothPath, ticks, xAt, yAt } from "@/lib/chart";
import { hkDate, hkDateTime, hkTime } from "@/lib/client";

const rawFnd = fnd as unknown as RawFnd;
const rawRhr = rhr as unknown as RawRhr;
const NOW = new Date("2026-12-14T01:30:00.000Z"); // 09:30 HKT

describe("HKO forecast parsing", () => {
  it("keeps all nine forecast days with temperatures", () => {
    const days = parseForecastDays(rawFnd, "2026-12-14");
    expect(days).toHaveLength(9);
    expect(days[0].date).toBe("2026-12-14");
    expect(days[0].isToday).toBe(true);
    expect(days[0].min).toBe(19);
    expect(days[0].max).toBe(24);
    expect(days[5].date).toBe("2026-12-19");
    expect(days[5].weekday).toBe("星期六");
    expect(days[6].min).toBe(12);
  });

  it("turns Beaufort text into a wind estimate", () => {
    expect(parseWindForce("北至東北風4至5級。")).toBe(5);
    expect(parseWindForce("東風5級。")).toBe(5);
    expect(parseWindForce("離岸及高地間中6級。")).toBe(6);
    expect(parseWindForce("微風。")).toBeNull();
  });

  it("maps station readings onto the 18 districts", () => {
    const stations = parseStations(rawRhr);
    expect(stations.length).toBeGreaterThanOrEqual(20);
    expect(stations[0].temp).toBeLessThanOrEqual(stations[stations.length - 1].temp);
    const districts = new Set(stations.map((station) => station.district));
    expect(districts.size).toBe(18);
    expect(stations.find((station) => station.place === "打鼓嶺")?.region).toBe("新界");
  });
});

describe("cold front detection", () => {
  const days = parseForecastDays(rawFnd, "2026-12-14");

  it("locks onto the Saturday front described by the Observatory", () => {
    const front = detectColdFront(days, rawFnd.generalSituation ?? "");
    expect(front).not.toBeNull();
    expect(front!.date).toBe("2026-12-19");
    expect(front!.weekday).toBe("星期六");
    expect(front!.basis).toBe("官方預告");
    expect(front!.troughMin).toBe(12);
    expect(front!.cumulativeDrop).toBeGreaterThanOrEqual(5);
    expect(front!.severity).toBeGreaterThan(20);
    expect(front!.severity).toBeLessThanOrEqual(100);
  });

  it("falls back to computing the drop when the bulletin stays silent", () => {
    const front = detectColdFront(days, "");
    expect(front).not.toBeNull();
    expect(front!.basis).toBe("預報數據推算");
    // Without the bulletin the steepest day-on-day collapse is Sunday (21°C → 16°C day, 14°C → 12°C night).
    expect(front!.date).toBe("2026-12-20");
    expect(front!.dropMax).toBeGreaterThanOrEqual(3);
  });

  it("reports no front for an uneventful forecast", () => {
    const flat = parseForecastDays(
      {
        weatherForecast: rawFnd.weatherForecast!.slice(0, 4).map((day) => ({
          ...day,
          forecastMintemp: { value: 22 },
          forecastMaxtemp: { value: 26 },
        })),
      },
      "2026-12-14",
    );
    expect(detectColdFront(flat, "大致天晴。")).toBeNull();
  });

  it("labels severity in Cantonese", () => {
    expect(severityLabel(72)).toBe("嚴峻");
    expect(severityLabel(51)).toBe("強");
    expect(severityLabel(31)).toBe("中等");
    expect(severityLabel(4)).toBe("輕微");
  });

  it("counts down to noon on the front day", () => {
    expect(hoursUntilFront("2026-12-19", NOW)).toBeCloseTo(122.5, 1);
    expect(hoursUntilFront("2026-12-13", NOW)).toBeLessThan(0);
  });
});

describe("comfort maths", () => {
  it("computes wind chill below the JAG/TI threshold", () => {
    expect(windChill(12, 32)).toBeCloseTo(9.2, 0);
    expect(windChill(10, 4)).toBe(10);
    expect(windChill(10, 0)).toBe(10);
  });

  it("computes heat index in humid heat", () => {
    expect(heatIndex(33, 85)).toBeGreaterThan(40);
    expect(heatIndex(28, 60)).toBeGreaterThan(28);
  });

  it("picks chill or heat by season", () => {
    expect(feelsLike(12, 32, 70, "cold")).toBeLessThan(12);
    expect(feelsLike(20, 32, 70, "mild")).toBe(20);
    expect(feelsLike(33, 5, 90, "heat")).toBeGreaterThan(33);
  });

  it("warns the body honestly in each outfit tier", () => {
    expect(outfitAdvice(4, 6, false).tier).toBe("extreme");
    expect(outfitAdvice(12, 5, false).tier).toBe("cold");
    expect(outfitAdvice(12, 5, false).layers.filter((layer) => layer.on)).toHaveLength(4);
    expect(outfitAdvice(20, 2, false).tier).toBe("mild");
    expect(outfitAdvice(34, 2, true).tier).toBe("hot");
  });
});

describe("snapshot assembly", () => {
  it("combines forecast, observations and warnings", () => {
    const snapshot = buildSnapshot(rawFnd, rawRhr, {}, { now: NOW, source: "live" });
    expect(snapshot.days).toHaveLength(9);
    expect(snapshot.stations.length).toBeGreaterThanOrEqual(20);
    expect(snapshot.hkoStation?.place).toBe("香港天文台");
    expect(snapshot.humidity).toBe(75);
    expect(snapshot.spread?.min).toBeLessThanOrEqual(snapshot.spread!.max);
    expect(snapshot.coldFront?.date).toBe("2026-12-19");
    expect(snapshot.mode).toBe("cold");
    expect(snapshot.source).toBe("live");
    expect(snapshot.warnings).toHaveLength(0);
  });

  it("switches to heat mode when the whole week is hot", () => {
    const hot = {
      ...rawFnd,
      generalSituation: "副熱帶高壓脊支配華南。",
      weatherForecast: rawFnd.weatherForecast!.map((day) => ({
        ...day,
        forecastMintemp: { value: 27 },
        forecastMaxtemp: { value: 33 },
      })),
    };
    const snapshot = buildSnapshot(hot, rawRhr, {}, { now: NOW });
    expect(snapshot.mode).toBe("heat");
    expect(snapshot.coldFront).toBeNull();
    expect(detectMode(snapshot.days)).toBe("heat");
  });

  it("reads weather icons from text and code", () => {
    expect(iconKey(50, "大致天晴。")).toBe("sun");
    expect(iconKey(54, "大致多雲。")).toBe("cloudy");
    expect(iconKey(62, "多雲，有幾陣雨。")).toBe("rain");
    expect(iconKey(65, "有雷暴。")).toBe("storm");
    expect(iconKey(60, "氣溫顯著下降，有雨。")).toBe("rain");
    expect(iconKey(93, "酷熱。")).toBe("hot");
  });
});

describe("Hong Kong date formatting", () => {
  it("formats fixed +08:00 times without Intl", () => {
    expect(hkTime("2026-12-14T09:02:00+08:00")).toBe("09:02");
    expect(hkDate("2026-12-14T09:02:00+08:00")).toBe("12/14");
    expect(hkDateTime("2026-12-14T07:50:00+08:00")).toBe("12月14日 07:50");
  });

  it("converts UTC instants into Hong Kong wall time", () => {
    expect(hkTime("2026-12-13T17:02:00Z")).toBe("01:02");
    expect(hkDate("2026-12-13T17:02:00Z")).toBe("12/14");
  });

  it("degrades gracefully", () => {
    expect(hkTime("")).toBe("—");
    expect(hkTime("not a date")).toBe("—");
  });
});

describe("chart geometry", () => {
  const box = { width: 760, height: 300, padLeft: 36, padRight: 18, padTop: 34, padBottom: 46, yMin: 10, yMax: 26 };

  it("spreads points evenly and inverts the y axis", () => {
    expect(xAt(0, 9, box)).toBe(36);
    expect(xAt(8, 9, box)).toBe(742);
    expect(yAt(26, box)).toBeCloseTo(34, 5);
    expect(yAt(10, box)).toBeCloseTo(254, 5);
  });

  it("clamps values outside the axis", () => {
    expect(yAt(40, box)).toBe(box.padTop);
    expect(yAt(-10, box)).toBe(box.height - box.padBottom);
  });

  it("builds a smooth open path and a closed band", () => {
    const points = pointsFor([24, 21, 21, 20, 22, 21, 16, 17, 18], box);
    const path = smoothPath(points);
    expect(path.startsWith("M ")).toBe(true);
    expect(path).not.toContain("NaN");
    const band = bandPath([24, 21], [19, 18], box);
    expect(band.trim().endsWith("Z")).toBe(true);
    expect(band).not.toContain("NaN");
  });

  it("gives round tick marks", () => {
    expect(ticks(9, 26, 4)).toEqual([8, 12, 16, 20, 24, 28]);
  });

  it("names wind forces", () => {
    expect(beaufortLabel(5)).toContain("5");
    expect(beaufortLabel(null)).toBe("—");
  });
});
