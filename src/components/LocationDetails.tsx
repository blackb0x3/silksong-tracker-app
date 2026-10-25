import { catalog } from "../lib/catalog";
import { atlasMarkerTypes, markerTypeId } from "../lib/atlasMarkerTypes";
import type { SavedProgress } from "../lib/ipc";
import type { AtlasMarker } from "../lib/roomAtlas";
import { sceneDisplayName, sceneRegionName } from "../lib/sceneMap";
import { DetailsDialog } from "./DetailsDialog";
import { ItemDetailsContent } from "./ItemDetails";

/** Every map location has details; completion evidence is optional enrichment. */
export function LocationDetails({ marker, progress, close, showScene }: {
  marker: AtlasMarker; progress: SavedProgress | null; close: () => void; showScene?: (() => void) | undefined;
}) {
  const type = atlasMarkerTypes.find(type => type.id === markerTypeId(marker));
  const entry = catalog.entries.find(entry => entry.id === marker.itemId);
  const group = sceneRegionName(marker.sceneId);
  return <DetailsDialog title={marker.label} closeLabel="Close location details" close={close}>
    <dl>
      <dt>Location type</dt><dd>{type?.label ?? "Other location"}</dd>
      {group && <><dt>Map group</dt><dd>{group}</dd></>}
      <dt>Scene</dt><dd>{sceneDisplayName(marker.sceneId)}</dd>
      {marker.acts && <><dt>Location availability</dt><dd>{marker.acts.map(act => `Act ${act}`).join(", ")}</dd></>}
      {marker.population !== undefined && <><dt>Recorded population</dt><dd>{marker.population}</dd></>}
    </dl>
    {showScene && <button onClick={() => { close(); showScene(); }}>Select scene</button>}
    <p>{marker.precision === "scene" ? "Scene-level location: this marks the room, not an exact object position." : "Source-recorded location."} Locations may vary by act or quest state.</p>
    {entry ? <>
      <h3>{entry.label === marker.label ? "Saved progress and guidance" : entry.label}</h3>
      <ItemDetailsContent entry={entry} progress={progress} spoilers />
    </> : <>
      <p>Completion tracking is not available for this location.</p>
      <p className="muted">No additional description or guidance is available in the bundled location data.</p>
    </>}
  </DetailsDialog>;
}
