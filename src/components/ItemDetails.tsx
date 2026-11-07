import { useUiPreferences } from "../hooks/useUiPreferences";
import { markerCompletedViaAlternative, roomAtlas } from "../lib/roomAtlas";
import { sceneDisplayName } from "../lib/sceneMap";
import { guidanceForItem, guidanceForLocation } from "../lib/acquisitionGuidance";
import { AcquisitionGuidance } from "./AcquisitionGuidance";
import { useState } from "react";
import { DetailsPanel } from "./DetailsPanel";
import { DetailsDialog } from "./DetailsDialog";
import { catalog, type CatalogEntry } from "../lib/catalog";
import type { SavedProgress } from "../lib/ipc";
const statusLabels = { yes: "Completed", no: "Missing", unknown: "Unknown" };
export function ItemDetails({ entry, progress, close, showLocation }: { entry: CatalogEntry; progress: SavedProgress | null; close: () => void; showLocation?: ((sceneId: string, itemId: string) => void) | undefined }) {
  const { value: preferences } = useUiPreferences();
  const item = progress?.items.find(item => item.id === entry.id);
  const hidden = !preferences.spoilers && item?.acquired !== "yes";
  return <DetailsDialog title={hidden ? "Undiscovered" : entry.label} closeLabel="Close item details" close={close}>
    {hidden ? <p>The current save and spoiler settings hide this record.</p> : <ItemDetailsContent entry={entry} progress={progress} spoilers={preferences.spoilers} showLocation={showLocation ? (sceneId, itemId) => { close(); showLocation(sceneId, itemId); } : undefined} />}
  </DetailsDialog>;
}

/** Reused by map locations without applying the Progress tab's visibility gate. */
export function ItemDetailsContent({ entry, progress, spoilers, showLocation, presentation = "full", acquisitionMarkerId }: {
  entry: CatalogEntry; progress: SavedProgress | null; spoilers: boolean; presentation?: "compact" | "full";
  showLocation?: ((sceneId: string, itemId: string) => void) | undefined;
  acquisitionMarkerId?: string | undefined;
}) {
  const item = progress?.items.find(item => item.id === entry.id);
  const compact = presentation === "compact";
  const locations = roomAtlas.locations.filter(location => location.itemId === entry.id);
  const firstLocation = locations[0];
  const completedViaAlternative = !!firstLocation && markerCompletedViaAlternative(firstLocation, progress);
  const guide = (acquisitionMarkerId ? guidanceForLocation(acquisitionMarkerId, entry.id) : undefined) ?? guidanceForItem(entry.id);
  const brief = guide?.blocks.find(block => block.kind === "summary" || block.kind === "location")?.text;
  return <div className={`detail-content detail-content-${presentation}`}>
    <p className="eyebrow">{catalog.categories.find(category => category.id === entry.categoryId)?.label}</p>
    <p className={`item-state state-${completedViaAlternative ? "yes" : item?.acquired ?? "unknown"}`}>{completedViaAlternative ? "Completed via alternative" : statusLabels[item?.acquired ?? "unknown"]}</p>
    {completedViaAlternative && <p>Another mutually exclusive variant is acquired. This location is cleared; this specific variant was not recorded as acquired.</p>}
    {entry.section && <p>{entry.section}</p>}
    {spoilers ? (compact ? (brief ? <p className="detail-guidance">{brief}</p> : <p className="muted">Detailed acquisition requirements have not been verified for this record.</p>) : <AcquisitionGuidance itemId={entry.id} markerId={acquisitionMarkerId} progress={progress} />) : <p className="muted">Enable uncollected-name visibility to read acquisition guidance and related upgrade names.</p>}
    {!compact && entry.missable && <p>This entry may be missable. The save does not establish whether its opportunity has permanently passed.</p>}
    {!compact && entry.exclusiveGroup && <p>This is one of several alternatives. An unavailable alternative does not count as a required missing goal.</p>}
    {!compact && spoilers && entry.upgrades.length > 0 && <p>Upgrade progression: {entry.upgrades.map(id => catalog.entries.find(entry => entry.id === id)?.label ?? "Unknown upgrade").join(", ")}</p>}
    {!compact && spoilers && entry.variantOf && <p>Variant of {catalog.entries.find(candidate => candidate.id === entry.variantOf)?.label}. Counted once under its shared goal.</p>}
    {entry.rules.some(rule => rule.kind === "quest") && <p>Wish: {item?.acquired === "yes" ? "Completed" : item?.active === "yes" ? "Active" : item?.active === "no" && item?.acquired === "no" ? "Not started" : "Unknown"}</p>}
    {entry.rules.some(rule => rule.kind === "journal") && <p>Journal: {item?.acquired === "yes" ? "Research complete" : item?.discovered === "yes" ? "Encountered · research incomplete" : "Discovery unknown"}</p>}
    {!compact && <dl><dt>Listed acts</dt><dd>{entry.anyAct ? "Across acts" : entry.acts.map(act => `Act ${act}`).join(", ")}{spoilers && guide?.blocks.some(block => block.kind === "alternative") && <p className="muted">Alternative acquisition options may apply in other acts.</p>}</dd>
      <dt>Game mode</dt><dd>{entry.mode === "all" ? "Classic and Steel Soul" : entry.mode === "steel" ? "Steel Soul" : "Classic"}</dd>
      {item?.quantity !== null && item?.quantity !== undefined && <><dt>Saved quantity / count</dt><dd>{item.quantity.toLocaleString()}</dd></>}
      {entry.killTarget !== null && <><dt>Journal target</dt><dd>{entry.killTarget} kills</dd></>}
    </dl>}
    {!compact && spoilers && entry.completedBy && <p>Related progression: {entry.completedBy}</p>}
    {!compact && spoilers && entry.completes.length > 0 && <p>Also affects: {entry.completes.join(", ")}</p>}
    {!compact && !completedViaAlternative && item?.acquired !== "yes" && <p className="muted">Unknown means the saved data does not establish completion. Current inventory quantities can decrease after spending or turning in items.</p>}
    {compact ? (spoilers && firstLocation && showLocation && <button onClick={() => showLocation(firstLocation.sceneId, entry.id)}>View on map</button>) : <>
      {spoilers && <><h3>Known locations</h3>
      {locations.length ? <ul>{locations.map(location => <li key={location.id}>{sceneDisplayName(location.sceneId)}{location.precision === "scene" && <span className="muted"> — scene-level position, not an exact object coordinate</span>}{showLocation && <button onClick={() => showLocation(location.sceneId, entry.id)}>Show on room atlas</button>}</li>)}</ul> : <p className="muted">No verified map coordinate is available for this entry.</p>}</>}
      <details><summary>Save evidence</summary>{spoilers && entry.description && <p>{entry.description}</p>}<p>Uses persisted save records; updates after the game writes its save.</p><ul>{entry.rules.map((rule, i) => <li key={i}><code>{rule.kind}: {rule.args.join(" / ")}</code></li>)}</ul></details>
    </>}
  </div>;
}

/** Progress-only inspector; consumers own selection lifetime/filter and generation guards. */
export function ItemDetailsPanel({ entry, progress, close, showLocation }: {
  entry: CatalogEntry; progress: SavedProgress | null; close: () => void;
  showLocation?: ((sceneId: string, itemId: string) => void) | undefined;
}) {
  const { value: preferences } = useUiPreferences();
  const [expanded, setExpanded] = useState(false);
  const hidden = !preferences.spoilers && progress?.items.find(item => item.id === entry.id)?.acquired !== "yes";
  return <DetailsPanel title={hidden ? "Undiscovered" : entry.label} closeLabel="Close item inspector" close={close}>
    {hidden ? <p>The current save and spoiler settings hide this record.</p> : <>
      <ItemDetailsContent entry={entry} progress={progress} spoilers={preferences.spoilers} presentation="compact" showLocation={showLocation} />
      <div className="detail-actions"><button onClick={() => setExpanded(true)}>Open full item details</button></div>
    </>}
    {expanded && <ItemDetails entry={entry} progress={progress} close={() => setExpanded(false)} showLocation={showLocation} />}
  </DetailsPanel>;
}
