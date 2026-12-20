import { describe, expect, it } from "vitest";
import { AUDIENCE_MODES, STATIONS, audienceEffectiveFeels, outfitAdvice } from "@/lib/coldpulse";
import {
  AUDIENCE_MODE_KEY,
  FAVOURITE_STATION_KEY,
  parseAudienceMode,
  parseFavouriteStation,
  readAudienceMode,
  readFavouriteStation,
  writeAudienceMode,
  writeFavouriteStation,
  type PreferenceStorage,
} from "@/lib/preferences";

function fakeStorage(initial: Record<string, string> = {}): PreferenceStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

const brokenStorage: PreferenceStorage = {
  getItem: () => {
    throw new Error("storage disabled");
  },
  setItem: () => {
    throw new Error("storage disabled");
  },
  removeItem: () => {
    throw new Error("storage disabled");
  },
};

describe("elderly / children outfit mode", () => {
  it("lowers the warmth thresholds so colder tiers kick in earlier", () => {
    expect(AUDIENCE_MODES.elderly.warmthOffsetC).toBe(3);
    expect(AUDIENCE_MODES.children.warmthOffsetC).toBe(2);
    // 15°C: an adult is merely "cool", elderly/children already dress for "cold".
    expect(outfitAdvice(15, 2, false, "adult").tier).toBe("cool");
    expect(outfitAdvice(15, 2, false, "elderly").tier).toBe("cold");
    expect(outfitAdvice(15, 2, false, "children").tier).toBe("cold");
    // 18°C: adult "mild" (thin jacket), elderly "cool" (proper layers).
    expect(outfitAdvice(18, 2, false, "adult").tier).toBe("mild");
    expect(outfitAdvice(18, 2, false, "elderly").tier).toBe("cool");
    expect(audienceEffectiveFeels(18, "elderly")).toBe(15);
    expect(audienceEffectiveFeels(18, "children")).toBe(16);
    expect(audienceEffectiveFeels(18, "adult")).toBe(18);
  });

  it("labels the adjustment and reports the effective temperature", () => {
    const elderly = outfitAdvice(15, 2, false, "elderly");
    expect(elderly.audience).toBe("elderly");
    expect(elderly.effectiveFeels).toBe(12);
    expect(elderly.audienceNote).toContain("長者模式");
    expect(elderly.audienceNote).toContain("下調 3°C");
    expect(elderly.tip).toContain("長者模式");

    const adult = outfitAdvice(15, 2, false);
    expect(adult.audience).toBe("adult");
    expect(adult.effectiveFeels).toBe(15);
    expect(adult.audienceNote).toBeNull();
  });

  it("makes accessories mandatory and adds roughly a layer", () => {
    const adult = outfitAdvice(16, 2, false, "adult");
    const children = outfitAdvice(16, 2, false, "children");
    expect(adult.layers.find((layer) => layer.key === "extras")?.on).toBe(false);
    expect(children.layers.find((layer) => layer.key === "extras")?.on).toBe(true);
    expect(children.layers.filter((layer) => layer.on).length).toBeGreaterThan(
      adult.layers.filter((layer) => layer.on).length,
    );
    // Even in the mild tier the scarf stops being "唔需要" for elderly.
    const elderlyMild = outfitAdvice(22, 2, false, "elderly");
    const extras = elderlyMild.layers.find((layer) => layer.key === "extras");
    expect(extras?.on).toBe(true);
    expect(extras?.detail).toContain("長者模式必帶");
  });

  it("never downgrades hot-weather advice", () => {
    expect(audienceEffectiveFeels(30, "elderly")).toBe(30);
    const hot = outfitAdvice(30, 2, false, "elderly");
    expect(hot.tier).toBe("hot");
    expect(hot.audienceNote).toContain("唔下調保暖門檻");
    const warm = outfitAdvice(25, 2, false, "children");
    expect(warm.tier).toBe("warm");
    // Sun hat becomes mandatory instead of optional.
    expect(warm.layers.find((layer) => layer.key === "extras")?.on).toBe(true);
    expect(outfitAdvice(25, 2, false, "adult").layers.find((layer) => layer.key === "extras")?.on).toBe(false);
  });
});

describe("on-device preferences", () => {
  it("validates stored values instead of trusting them", () => {
    expect(parseAudienceMode("elderly")).toBe("elderly");
    expect(parseAudienceMode("children")).toBe("children");
    expect(parseAudienceMode("teenager")).toBe("adult");
    expect(parseAudienceMode(null)).toBe("adult");

    const places = Object.keys(STATIONS);
    expect(parseFavouriteStation("沙田", places)).toBe("沙田");
    expect(parseFavouriteStation(" 沙田 ", places)).toBe("沙田");
    expect(parseFavouriteStation("火星站", places)).toBeNull();
    expect(parseFavouriteStation("", places)).toBeNull();
    expect(parseFavouriteStation(null, places)).toBeNull();
  });

  it("round-trips the favourite station and audience mode through storage", () => {
    const storage = fakeStorage();
    expect(readFavouriteStation(storage, Object.keys(STATIONS))).toBeNull();
    expect(readAudienceMode(storage)).toBe("adult");

    expect(writeFavouriteStation(storage, "打鼓嶺")).toBe(true);
    expect(storage.data.get(FAVOURITE_STATION_KEY)).toBe("打鼓嶺");
    expect(readFavouriteStation(storage, Object.keys(STATIONS))).toBe("打鼓嶺");

    expect(writeAudienceMode(storage, "children")).toBe(true);
    expect(storage.data.get(AUDIENCE_MODE_KEY)).toBe("children");
    expect(readAudienceMode(storage)).toBe("children");

    expect(writeFavouriteStation(storage, null)).toBe(true);
    expect(storage.data.has(FAVOURITE_STATION_KEY)).toBe(false);
    expect(readFavouriteStation(storage, Object.keys(STATIONS))).toBeNull();
  });

  it("keeps a favourite whose station is missing from one snapshot", () => {
    const storage = fakeStorage({ [FAVOURITE_STATION_KEY]: "長洲" });
    // Validated against the known station list, not today's readings.
    expect(readFavouriteStation(storage, Object.keys(STATIONS))).toBe("長洲");
    expect(readFavouriteStation(storage, ["沙田"])).toBeNull();
  });

  it("tolerates missing or broken storage", () => {
    expect(readAudienceMode(null)).toBe("adult");
    expect(readFavouriteStation(null, Object.keys(STATIONS))).toBeNull();
    expect(writeAudienceMode(null, "elderly")).toBe(false);
    expect(writeFavouriteStation(null, "沙田")).toBe(false);

    expect(readAudienceMode(brokenStorage)).toBe("adult");
    expect(readFavouriteStation(brokenStorage, Object.keys(STATIONS))).toBeNull();
    expect(writeAudienceMode(brokenStorage, "elderly")).toBe(false);
    expect(writeFavouriteStation(brokenStorage, null)).toBe(false);
  });
});
