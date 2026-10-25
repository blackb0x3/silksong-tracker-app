import { useState } from "react";
import type { catalog, CatalogEntry } from "../lib/catalog";
import type { SavedProgress } from "../lib/ipc";
import { concealed, goalCounts, unavailableAlternative } from "../lib/progressSelectors";
const statusLabels = { yes: "Completed", no: "Missing", unknown: "Unknown" };
const pageSize = 24;
export function ProgressCategory({ category, all, entries, applicable, states, spoilers, selectedId, select }: {
  category: typeof catalog.categories[number]; all: CatalogEntry[]; entries: CatalogEntry[]; applicable: CatalogEntry[];
  states: ReadonlyMap<string, SavedProgress["items"][number]>; spoilers: boolean; selectedId: string | null;
  select: (entry: CatalogEntry) => void;
}) {
  const [limit, setLimit] = useState(pageSize);
  const counts = goalCounts(all, states);
  return <section id={category.id} className="progress-category instrument-panel" aria-label={category.label}>
    <div className="progress-category-heading"><h3><span aria-hidden="true">{category.symbol}</span> {category.label}</h3><span>{counts.yes} / {counts.total}</span></div>
    <progress aria-label={`${category.label} completed`} max={counts.total || 1} value={counts.yes} />
    <div className="progress-item-grid">{entries.slice(0, limit).map(entry => {
      const item = states.get(entry.id); const state = item?.acquired ?? "unknown";
      const hidden = concealed(entry, item, spoilers);
      return <button key={entry.id} className={`progress-item state-${state}`} onClick={() => select(entry)} disabled={hidden} aria-pressed={selectedId === entry.id} aria-label={hidden ? `Hidden ${category.label} item` : `${entry.label}: ${statusLabels[state]}`}>
        <span className="progress-item-symbol" aria-hidden="true">{hidden ? "?" : category.symbol}</span>
        <span className="progress-item-name">{hidden ? "Undiscovered" : entry.label}</span>
        <span className="progress-item-state">{state === "yes" ? "✓ " : state === "no" ? "◇ " : "? "}{unavailableAlternative(entry, applicable, states) ? "Alternative unavailable" : item?.active === "yes" && state !== "yes" ? "Active" : item?.discovered === "yes" && state !== "yes" ? "Encountered" : statusLabels[state]}{item?.quantity != null ? ` · ${item.quantity}` : ""}</span>
        <span className="progress-item-meta">{entry.variantOf ? "Variant · " : ""}{entry.missable ? "May be missable · " : ""}{entry.anyAct ? "All acts" : entry.acts.map(act => `Act ${act}`).join(" / ")}</span>
      </button>;
    })}</div>
    {entries.length > limit && <button className="progress-more" onClick={() => setLimit(limit + pageSize)}>Show more {category.label.toLowerCase()} ({entries.length - limit} remaining)</button>}
    <p className="progress-category-note">{entries.length} matching records · {counts.unknown} unknown goals</p>
  </section>;
}
