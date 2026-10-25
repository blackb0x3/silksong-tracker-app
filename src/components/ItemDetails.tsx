import { useUiPreferences } from "../hooks/useUiPreferences";
import { roomAtlas } from "../lib/roomAtlas";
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
export function ItemDetailsContent({ entry, progress, spoilers, showLocation }: {
  entry: CatalogEntry; progress: SavedProgress | null; spoilers: boolean;
  showLocation?: ((sceneId: string, itemId: string) => void) | undefined;
}) {
  const item = progress?.items.find(item => item.id === entry.id);
  return <>
    <p className="eyebrow">{catalog.categories.find(category => category.id === entry.categoryId)?.label}</p>
    <p className={`item-state state-${item?.acquired ?? "unknown"}`}>{statusLabels[item?.acquired ?? "unknown"]}</p>
    {entry.section && <p>{entry.section}</p>}
    {spoilers ? (entry.guidance || entry.description ? <p>{entry.guidance ?? entry.description}</p> : <p className="muted">Detailed acquisition requirements have not been verified for this record.</p>) : <p className="muted">Enable uncollected-name visibility to read acquisition guidance and related upgrade names.</p>}
    {entry.missable && <p>This entry may be missable. The save does not establish whether its opportunity has permanently passed.</p>}
    {entry.exclusiveGroup && <p>This is one of several alternatives. An unavailable alternative does not count as a required missing goal.</p>}
    {spoilers && entry.upgrades.length > 0 && <p>Upgrade progression: {entry.upgrades.map(id => catalog.entries.find(entry => entry.id === id)?.label ?? "Unknown upgrade").join(", ")}</p>}
    {spoilers && entry.variantOf && <p>Variant of {catalog.entries.find(candidate => candidate.id === entry.variantOf)?.label}. Counted once under its shared goal.</p>}
    {entry.rules.some(rule => rule.kind === "quest") && <p>Wish: {item?.acquired === "yes" ? "Completed" : item?.active === "yes" ? "Active" : item?.active === "no" && item?.acquired === "no" ? "Not started" : "Unknown"}</p>}
    {entry.rules.some(rule => rule.kind === "journal") && <p>Journal: {item?.acquired === "yes" ? "Research complete" : item?.discovered === "yes" ? "Encountered · research incomplete" : "Discovery unknown"}</p>}
    <dl><dt>Availability</dt><dd>{entry.anyAct ? "Across acts" : entry.acts.map(act => `Act ${act}`).join(", ")}</dd>
      <dt>Game mode</dt><dd>{entry.mode === "all" ? "Classic and Steel Soul" : entry.mode === "steel" ? "Steel Soul" : "Classic"}</dd>
      {item?.quantity !== null && item?.quantity !== undefined && <><dt>Saved quantity / count</dt><dd>{item.quantity.toLocaleString()}</dd></>}
      {entry.killTarget !== null && <><dt>Journal target</dt><dd>{entry.killTarget} kills</dd></>}
    </dl>
    {spoilers && entry.prerequisites.length > 0 && <><h3>Requirements</h3><ul>{entry.prerequisites.map((text, i) => <li key={i}>{text}</li>)}</ul></>}
    {spoilers && entry.completedBy && <p>Related progression: {entry.completedBy}</p>}
    {spoilers && entry.completes.length > 0 && <p>Also affects: {entry.completes.join(", ")}</p>}
    {item?.acquired !== "yes" && <p className="muted">Unknown means the saved data does not establish completion. Current inventory quantities can decrease after spending or turning in items.</p>}
    <h3>Known locations</h3>
    {roomAtlas.locations.some(location => location.itemId === entry.id) ? <ul>{roomAtlas.locations.filter(location => location.itemId === entry.id).map(location => <li key={location.id}>{location.sceneId}{showLocation && <button onClick={() => { showLocation(location.sceneId, entry.id); }}>Show on room atlas</button>}</li>)}</ul> : <p className="muted">No verified map coordinate is available for this entry.</p>}
    <details><summary>Save evidence</summary><p>Uses persisted save records; updates after the game writes its save.</p><ul>{entry.rules.map((rule, i) => <li key={i}><code>{rule.kind}: {rule.args.join(" / ")}</code></li>)}</ul></details>
  </>;
}

