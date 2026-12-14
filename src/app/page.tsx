import { ColdPulseApp } from "@/components/ColdPulseApp";
import { fallbackSnapshot, fetchSnapshot } from "@/lib/feed";
import type { Snapshot } from "@/lib/types";

export const revalidate = 300;

export default async function Page() {
  let snapshot: Snapshot;
  try {
    snapshot = await fetchSnapshot();
  } catch (error) {
    console.error("[coldpulse] page render fell back to bundled snapshot", error);
    snapshot = fallbackSnapshot();
  }

  return <ColdPulseApp initial={snapshot} />;
}
