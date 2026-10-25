import { catalog } from "../lib/catalog";
import { atlasMarkerTypes, markerTypeId } from "../lib/atlasMarkerTypes";
import type { SavedProgress } from "../lib/ipc";
import type { AtlasMarker } from "../lib/roomAtlas";
import { sceneDisplayName, sceneRegionName } from "../lib/sceneMap";
import { DetailsDialog } from "./DetailsDialog";
import { ItemDetailsContent } from "./ItemDetails";
import { AcquisitionGuidance } from "./AcquisitionGuidance";
import { guidanceForLocation } from "../lib/acquisitionGuidance";

/** Every map location has details; completion evidence is optional enrichment. */
export function LocationDetails({ marker, progress, close, showScene }: {
  marker: AtlasMarker; progress: SavedProgress | null; close: () => void; showScene?: (() => void) | undefined;
}) {
  return <DetailsDialog title={marker.label} closeLabel="Close location details" close={close}>
    <LocationDetailsContent marker={marker} progress={progress} showScene={showScene ? () => { close(); showScene(); } : undefined} />
  </DetailsDialog>;
}

/** No Progress concealment gate: the caller has already established map availability. */
export function LocationDetailsContent({ marker, progress, showScene, presentation = "full" }: {
  marker: AtlasMarker; progress: SavedProgress | null; showScene?: (() => void) | undefined;
  presentation?: "compact" | "full";
}) {
  const type = atlasMarkerTypes.find(type => type.id === markerTypeId(marker));
  const entry = catalog.entries.find(entry => entry.id === marker.itemId);
  const group = sceneRegionName(marker.sceneId);
  const compact = presentation === "compact";
  const guide = guidanceForLocation(marker.id);
  const brief = guide?.blocks.find(block => block.kind === "summary" || block.kind === "location" || block.kind === "step")?.text;
  return <div className={`detail-content detail-content-${presentation}`}>
    <dl>
      <dt>Location type</dt><dd>{type?.label ?? "Other location"}</dd>
      {group && <><dt>Map group</dt><dd>{group}</dd></>}
      <dt>Scene</dt><dd>{sceneDisplayName(marker.sceneId)}</dd>
      {marker.acts && <><dt>Location availability</dt><dd>{marker.acts.map(act => `Act ${act}`).join(", ")}</dd></>}
      {!compact && marker.population !== undefined && <><dt>Recorded population</dt><dd>{marker.population}</dd></>}
    </dl>
    {showScene && <button onClick={showScene}>Select scene</button>}
    <p>{marker.precision === "scene" ? "Scene-level location: this marks the room, not an exact object position." : "Source-recorded location."} Locations may vary by act or quest state.</p>
    {entry ? <>
      {!compact && <h3>{entry.label === marker.label ? "Saved progress and guidance" : entry.label}</h3>}
      <ItemDetailsContent entry={entry} progress={progress} spoilers presentation={presentation} acquisitionMarkerId={marker.id} />
    </> : <>
      {compact ? brief && <p className="detail-guidance">{brief}</p> : guide ? <AcquisitionGuidance markerId={marker.id} progress={progress} /> : <p className="muted">No additional description or guidance is available in the bundled location data.</p>}
      <p className="muted">Completion tracking is not available for this location. This does not indicate whether you have collected or used it.</p>
    </>}
  </div>;
}
