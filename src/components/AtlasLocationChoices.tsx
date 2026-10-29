import { markerChoiceDetails, markerStatusLabel } from "../lib/atlasMarkerGroups";
import { markerState, type AtlasMarker } from "../lib/roomAtlas";
import type { SavedProgress } from "../lib/ipc";

/** Selection and saved completion are independent: selecting a missing location
 * must never give it the collected treatment (or remove it from a collected one). */
export function AtlasLocationChoices({ markers, selectedId, progress, select }: {
  markers: AtlasMarker[]; selectedId: string; progress: SavedProgress | null;
  select: (id: string) => void;
}) {
  const completed = markers.filter(marker => markerState(marker, progress) === "yes").length;
  const missing = markers.filter(marker => markerState(marker, progress) === "no").length;
  const unknown = markers.length - completed - missing;
  return <div className="atlas-location-choices">
    <p className="atlas-group-summary">{completed} completed · {missing} missing · {unknown} unknown</p>
    <p className="atlas-group-help">Choose a location. Only locations matching your filters are shown.</p>
    <ul aria-label="Overlapping locations">{markers.map(marker => {
      const state = markerState(marker, progress);
      const { title, guidance } = markerChoiceDetails(marker);
      return <li key={marker.id}>
        <button className={`atlas-location-choice state-${state}`} aria-pressed={marker.id === selectedId} onClick={() => select(marker.id)}>
          <span className="atlas-choice-title">{title}</span>
          {guidance && <span className="atlas-choice-guidance">{guidance}</span>}
          <span className="atlas-choice-status"><span aria-hidden="true">{state === "yes" ? "✓" : state === "no" ? "○" : "?"}</span> {markerStatusLabel(marker, progress)}</span>
        </button>
      </li>;
    })}</ul>
  </div>;
}
