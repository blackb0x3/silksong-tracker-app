import { guidanceForLocation } from "../lib/acquisitionGuidance";
import { markerChoiceDetails, markerStatusLabel } from "../lib/atlasMarkerGroups";
import { markerState, type AtlasMarker } from "../lib/roomAtlas";
import { sceneDisplayName } from "../lib/sceneMap";
import type { SavedProgress } from "../lib/ipc";

/** Keep the map preview brief; the existing full dialog retains evidence,
 * quest/journal details, acquisition steps and all source diagnostics. */
export function AtlasLocationSummary({ marker, progress }: { marker: AtlasMarker; progress: SavedProgress | null }) {
  const guide = guidanceForLocation(marker.id, marker.itemId ?? undefined);
  const brief = guide?.blocks.find(block => block.kind === "summary" || block.kind === "location" || block.kind === "step")?.text;
  const fallback = markerChoiceDetails(marker).guidance;
  return <div className="atlas-location-summary">
    <p className={`item-state state-${markerState(marker, progress)}`}>{markerStatusLabel(marker, progress)}</p>
    <p className="atlas-location-meta">{sceneDisplayName(marker.sceneId)}{marker.acts?.length ? ` · ${marker.acts.map(act => `Act ${act}`).join(", ")}` : ""}</p>
    {(brief || fallback) && <p>{brief || fallback}</p>}
    {marker.precision === "scene" && <p className="muted">Room-level hint, not an exact object position.</p>}
    {!marker.itemId && <p className="muted">Completion tracking is not available for this location.</p>}
  </div>;
}
