import { catalog } from "./catalog";
import { markerCompletedViaAlternative, markerState, type AtlasMarker } from "./roomAtlas";
import type { SavedProgress } from "./ipc";

export type PlacedMarker = { marker: AtlasMarker; point: { x: number; y: number } };
const entries = new Map(catalog.entries.map(entry => [entry.id, entry]));

export function markerChoiceDetails(marker: AtlasMarker) {
  const entry = marker.itemId ? entries.get(marker.itemId) : undefined;
  return { title: entry?.label ?? marker.label, guidance: entry?.guidance ?? "" };
}

export function markerChoiceLabel(marker: AtlasMarker) {
  const { title, guidance } = markerChoiceDetails(marker);
  return `${title}${guidance ? ` — ${guidance}` : ""}`;
}

export function markerStatusLabel(marker: AtlasMarker, progress: SavedProgress | null) {
  if (markerCompletedViaAlternative(marker, progress)) return "Completed via alternative";
  const state = markerState(marker, progress);
  return state === "yes" ? "Completed" : state === "no" ? "Missing" : "Unknown";
}

/** Group only visible hit targets. Keep the first factual point as the anchor;
 * never modify content coordinates. A screen-sized grid bounds neighbour work. */
export function groupAtlasMarkers(markers: PlacedMarker[], diameter: number): PlacedMarker[][] {
  const groups: PlacedMarker[][] = [];
  const cells = new Map<string, number[]>();
  const cellSize = diameter > 0 ? diameter : 1;
  for (const placed of markers) {
    const x = Math.floor(placed.point.x / cellSize);
    const y = Math.floor(placed.point.y / cellSize);
    let matched: number | undefined;
    for (let dx = -1; dx <= 1 && matched === undefined; dx++) {
      for (let dy = -1; dy <= 1 && matched === undefined; dy++) {
        for (const index of cells.get(`${x + dx},${y + dy}`) ?? []) {
          const anchor = groups[index]![0]!.point;
          if (Math.hypot(anchor.x - placed.point.x, anchor.y - placed.point.y) <= diameter) {
            matched = index;
            break;
          }
        }
      }
    }
    if (matched !== undefined) groups[matched]!.push(placed);
    else {
      const key = `${x},${y}`;
      const indexes = cells.get(key) ?? [];
      indexes.push(groups.length);
      cells.set(key, indexes);
      groups.push([placed]);
    }
  }
  return groups;
}

export function markerGroupSummary(group: PlacedMarker[], progress: SavedProgress | null) {
  const states = group.map(({ marker }) => markerState(marker, progress));
  const completed = states.filter(state => state === "yes").length;
  const missing = states.filter(state => state === "no").length;
  const unknown = states.length - completed - missing;
  const state = states.every(value => value === states[0]) ? states[0]! : "mixed";
  return { state, label: `${group.length} overlapping locations: ${completed} completed, ${missing} missing, ${unknown} unknown` };
}
