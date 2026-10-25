import { useState } from "react";
import { guidancePack } from "../lib/acquisitionGuidance";
import { catalog } from "../lib/catalog";
import type { SavedProgress } from "../lib/ipc";
import { AcquisitionGuidance } from "./AcquisitionGuidance";
import { DetailsDialog } from "./DetailsDialog";

/** Inventory knowledge is independent of completion goals and follows Progress spoilers. */
export function ItemReference({ spoilers, progress }: { spoilers: boolean; progress: SavedProgress | null }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const families = spoilers ? guidancePack.families.filter(family => family.inventory && family.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())) : [];
  const active = families.find(family => family.familyId === selected);
  return <>
    <button aria-haspopup="dialog" onClick={() => setOpen(true)}>Item reference</button>
    {open && <DetailsDialog title="Item reference" closeLabel="Close item reference" close={() => setOpen(false)}>
      {!spoilers ? <p>Enable Reveal uncollected names in Progress to browse inventory reference information.</p> : <>
        <p>Inventory information includes items without a completion goal. These entries do not add to your completion totals.</p>
        <label>Find an inventory item<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <div className="item-reference-layout"><nav aria-label="Inventory items">{families.map(family => <button key={family.familyId} aria-pressed={active?.familyId === family.familyId} onClick={() => setSelected(family.familyId)}>{family.label}</button>)}</nav>
          <section aria-label="Inventory reference details">{active ? <><h3>{active.label}</h3><AcquisitionGuidance familyId={active.familyId} progress={progress} />
            {!!active.itemIds?.length && <details><summary>Related tracker records</summary><ul>{active.itemIds.map(id => <li key={id}>{catalog.entries.find(entry => entry.id === id)?.label ?? id}</li>)}</ul></details>}
          </> : <p>{families.length ? "Select an item to read its available acquisition information." : "No inventory items match this search."}</p>}</section>
        </div>
      </>}
    </DetailsDialog>}
  </>;
}
