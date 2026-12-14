import { NextResponse } from "next/server";
import { REVALIDATE_SECONDS, cachedSnapshot, fallbackSnapshot, fetchSnapshot } from "@/lib/feed";

export const revalidate = 300;

export async function GET() {
  try {
    const snapshot = await fetchSnapshot();
    return NextResponse.json(snapshot, {
      headers: {
        "cache-control": `public, s-maxage=${REVALIDATE_SECONDS}, stale-while-revalidate=1800`,
        "x-coldpulse-source": snapshot.source,
        "x-coldpulse-region": process.env.VERCEL_REGION ?? "local",
      },
    });
  } catch (error) {
    console.error("[coldpulse] /api/coldpulse upstream failure", error);
    const stale = cachedSnapshot() ?? fallbackSnapshot();
    return NextResponse.json(
      { ...stale, source: "cached" },
      { headers: { "cache-control": "no-store", "x-coldpulse-source": "cached" } },
    );
  }
}
