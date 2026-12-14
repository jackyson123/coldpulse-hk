import { buildSnapshot } from "./coldpulse";
import type { RawFnd, RawRhr, RawWarnsum } from "./coldpulse";
import type { Snapshot } from "./types";
import fndFixture from "./fixtures/fnd.json";
import rhrFixture from "./fixtures/rhrread.json";
import warnFixture from "./fixtures/warnsum.json";

export const REVALIDATE_SECONDS = 300;

const BASE = "https://data.weather.gov.hk/weatherAPI/opendata/weather.php";

function endpoint(dataType: "fnd" | "rhrread" | "warnsum") {
  return `${BASE}?dataType=${dataType}&lang=tc`;
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    next: { revalidate: REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`${url} responded ${response.status}`);
  return (await response.json()) as T;
}

let lastGood: Snapshot | null = null;

function fixtureSnapshot(reason: string): Snapshot {
  const snapshot = buildSnapshot(fndFixture as unknown as RawFnd, rhrFixture as unknown as RawRhr, warnFixture as unknown as RawWarnsum, {
    source: "cached",
    staleSince: (fndFixture as unknown as RawFnd).updateTime ?? null,
  });
  console.warn(`[coldpulse] serving bundled snapshot (${reason})`);
  return snapshot;
}

/**
 * Live snapshot straight from the Hong Kong Observatory open data API.
 * Forecast is required; observations and warnings degrade to the bundled
 * snapshot individually so a single flaky endpoint never blanks the page.
 */
export async function fetchSnapshot(): Promise<Snapshot> {
  const [fndResult, rhrResult, warnResult] = await Promise.allSettled([
    getJson<RawFnd>(endpoint("fnd")),
    getJson<RawRhr>(endpoint("rhrread")),
    getJson<RawWarnsum>(endpoint("warnsum")),
  ]);

  if (fndResult.status !== "fulfilled" || !fndResult.value?.weatherForecast?.length) {
    if (lastGood) return { ...lastGood, source: "cached" };
    return fixtureSnapshot("forecast endpoint unreachable");
  }

  const rhr = rhrResult.status === "fulfilled" ? rhrResult.value : (rhrFixture as unknown as RawRhr);
  const warn = warnResult.status === "fulfilled" ? warnResult.value : ({} as RawWarnsum);

  const snapshot = buildSnapshot(fndResult.value, rhr, warn, { source: "live", staleSince: null });
  lastGood = snapshot;
  return snapshot;
}

export function cachedSnapshot(): Snapshot | null {
  return lastGood;
}

export function fallbackSnapshot(): Snapshot {
  return fixtureSnapshot("requested fallback");
}
