import { markerTypeId } from "./atlasMarkerTypes";
import { markerState, type AtlasMarker } from "./roomAtlas";
import type { SavedProgress } from "./ipc";

export type AtlasCompletionState = "yes" | "no" | "unknown" | "mixed";
export type AtlasTypeCompletion = {
  completed: number;
  missing: number;
  unknown: number;
  state: AtlasCompletionState;
};

/** Call with the full atlas inventory, never a display-filtered subset. These
 * are location totals, not a claim of complete game/catalog coverage. */
export function atlasTypeCompletion(markers: readonly AtlasMarker[], progress: SavedProgress | null) {
  const totals = new Map<string, AtlasTypeCompletion>();
  for (const marker of markers) {
    const id = markerTypeId(marker);
    const total = totals.get(id) ?? { completed: 0, missing: 0, unknown: 0, state: "unknown" };
    const state = markerState(marker, progress);
    if (state === "yes") total.completed++;
    else if (state === "no") total.missing++;
    else total.unknown++;
    totals.set(id, total);
  }
  for (const total of totals.values()) {
    const states = Number(total.completed > 0) + Number(total.missing > 0) + Number(total.unknown > 0);
    total.state = states > 1 ? "mixed" : total.completed > 0 ? "yes" : total.missing > 0 ? "no" : "unknown";
  }
  return totals;
}

export function atlasTypeCompletionLabel(total: AtlasTypeCompletion | undefined) {
  if (!total) return "No known atlas locations; completion unknown.";
  return `All known atlas locations of this type: ${total.completed} completed, ${total.missing} missing, ${total.unknown} unknown.`;
}
