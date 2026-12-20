import type { AudienceMode } from "./types";

/**
 * On-device preferences (favourite station + outfit audience mode).
 *
 * Stored only in the browser's localStorage — nothing is uploaded, and the
 * weather data itself still comes solely from the Hong Kong Observatory.
 * Every read is validated and every access is failure-tolerant: private
 * browsing, disabled storage or a hand-edited value must never break the page.
 */

export const FAVOURITE_STATION_KEY = "coldpulse-hk:favourite-station";
export const AUDIENCE_MODE_KEY = "coldpulse-hk:audience-mode";

/** The slice of the Web Storage API we use; injectable for tests. */
export interface PreferenceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** localStorage when available and usable, otherwise null. */
export function browserStorage(): PreferenceStorage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function parseAudienceMode(value: string | null | undefined): AudienceMode {
  return value === "elderly" || value === "children" ? value : "adult";
}

/**
 * A stored favourite is only honoured if it names a station we know about
 * (pass the STATIONS keys, not just today's readings, so a station missing
 * from one snapshot keeps its star for the next refresh).
 */
export function parseFavouriteStation(
  value: string | null | undefined,
  validPlaces: Iterable<string>,
): string | null {
  const place = value?.trim();
  if (!place) return null;
  for (const valid of validPlaces) {
    if (valid === place) return place;
  }
  return null;
}

export function readAudienceMode(storage: PreferenceStorage | null): AudienceMode {
  try {
    return parseAudienceMode(storage?.getItem(AUDIENCE_MODE_KEY));
  } catch {
    return "adult";
  }
}

export function writeAudienceMode(storage: PreferenceStorage | null, mode: AudienceMode): boolean {
  try {
    if (!storage) return false;
    storage.setItem(AUDIENCE_MODE_KEY, mode);
    return true;
  } catch {
    return false;
  }
}

export function readFavouriteStation(
  storage: PreferenceStorage | null,
  validPlaces: Iterable<string>,
): string | null {
  try {
    return parseFavouriteStation(storage?.getItem(FAVOURITE_STATION_KEY), validPlaces);
  } catch {
    return null;
  }
}

/** Pass null to clear the favourite. */
export function writeFavouriteStation(storage: PreferenceStorage | null, place: string | null): boolean {
  try {
    if (!storage) return false;
    if (place === null) storage.removeItem(FAVOURITE_STATION_KEY);
    else storage.setItem(FAVOURITE_STATION_KEY, place);
    return true;
  } catch {
    return false;
  }
}
