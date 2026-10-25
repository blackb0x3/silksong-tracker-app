import type { TrackingSnapshot } from "./ipc";
import { gameMode } from "./progressSelectors";

/** Presentation of the accepted tracked snapshot, never the inspected import or live game. */
export function trackedMode(snapshot: TrackingSnapshot | null, unavailable = false) {
  const selected = snapshot?.selection;
  const mode = selected ? gameMode(snapshot.progress?.summary.permadeathMode) : "unknown";
  const label = !selected ? "No tracked save" : mode === "steel" ? "Steel Soul" : mode === "classic" ? "Classic" : "Mode unknown";
  const context = !selected ? "Choose a save to begin" : snapshot.freshness === "cached" ? "Cached progress" : snapshot.progress && (unavailable || snapshot.health !== "watching") ? "Last read progress" : "Tracked save";
  return { mode, label, context, slot: selected?.slot ?? null, theme: mode === "steel" ? "steel-soul" : "default" } as const;
}
