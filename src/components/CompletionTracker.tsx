import { useMemo, useRef, useState, useEffect } from "react";
import { catalog, catalogSections, type CatalogEntry } from "../lib/catalog";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { concealed as isConcealed, gameMode, matchesFilters } from "../lib/progressSelectors";
import type { SavedProgress } from "../lib/ipc";

const statusLabels = { yes: "Completed", no: "Missing", unknown: "Unknown" };
function ItemDetails({ entry, progress, close }: { entry: CatalogEntry; progress: SavedProgress | null; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const item = progress?.items.find(item => item.id === entry.id);
  useEffect(() => { const node = dialog.current; node?.showModal(); return () => node?.close(); }, []);
  return <dialog ref={dialog} className="item-dialog" onCancel={close} onClick={event => { if (event.target === event.currentTarget) close(); }} aria-labelledby="item-title">
    <button className="dialog-close" onClick={close} aria-label="Close item details">×</button>
    <p className="eyebrow">{catalog.categories.find(category => category.id === entry.categoryId)?.label}</p>
    <h2 id="item-title">{entry.label}</h2>
    <p className={`item-state state-${item?.acquired ?? "unknown"}`}>{statusLabels[item?.acquired ?? "unknown"]}</p>
    {entry.section && <p>{entry.section}</p>}
    <dl><dt>Availability</dt><dd>{entry.anyAct ? "Across acts" : entry.acts.map(act => `Act ${act}`).join(", ")}</dd>
      <dt>Game mode</dt><dd>{entry.mode === "all" ? "Classic and Steel Soul" : entry.mode === "steel" ? "Steel Soul" : "Classic"}</dd>
      {item?.quantity !== null && item?.quantity !== undefined && <><dt>Saved quantity / count</dt><dd>{item.quantity.toLocaleString()}</dd></>}
      {entry.killTarget !== null && <><dt>Journal target</dt><dd>{entry.killTarget} kills</dd></>}
    </dl>
    {entry.prerequisites.length > 0 && <><h3>Requirements</h3><ul>{entry.prerequisites.map((text, i) => <li key={i}>{text}</li>)}</ul></>}
    {entry.completedBy && <p>Related progression: {entry.completedBy}</p>}
    {entry.completes.length > 0 && <p>Also affects: {entry.completes.join(", ")}</p>}
    {item?.acquired !== "yes" && <p className="muted">Unknown means the saved data does not establish completion. Current inventory quantities can decrease after spending or turning in items.</p>}
    <details><summary>Save evidence</summary><p>Uses persisted save records; updates after the game writes its save.</p><ul>{entry.rules.map((rule, i) => <li key={i}><code>{rule.kind}: {rule.args.join(" / ")}</code></li>)}</ul></details>
  </dialog>;
}

export function CompletionTracker() {
  const { snapshot } = useTrackingSnapshot();
  const progress = snapshot?.progress ?? null;
  const [section, setSection] = useState("Main Progress");
  const [query, setQuery] = useState("");
  const [acts, setActs] = useState<string[]>(["1", "2", "3"]);
  const [status, setStatus] = useState("all");
  const [spoilers, setSpoilers] = useState(false);
  const [selected, setSelected] = useState<CatalogEntry | null>(null);
  const states = useMemo(() => new Map(progress?.items.map(item => [item.id, item])), [progress]);
  const mode = gameMode(progress?.summary.permadeathMode);
  const applicable = catalog.entries.filter(entry => entry.mode === "all" || mode === "unknown" || entry.mode === mode);
  const completed = applicable.filter(entry => states.get(entry.id)?.acquired === "yes").length;
  const unknown = applicable.filter(entry => (states.get(entry.id)?.acquired ?? "unknown") === "unknown").length;
  const categories = catalog.categories.filter(category => query.trim() || category.section === section);
  const matches = (entry: CatalogEntry) => matchesFilters(entry, states.get(entry.id), { acts, status, query, spoilers });
  return <div className="completion-layout">
    <aside className="section-nav" aria-label="Progress sections"><p className="eyebrow">Collection</p>{catalogSections.map(name => <button key={name} aria-pressed={section === name} onClick={() => { setSection(name); setQuery(""); }}>{name}</button>)}</aside>
    <div className="completion-content" id="collection-top">
      <div className="tracker-heading"><div><p className="eyebrow">Your journey through Pharloom</p><h2>{query ? "Search results" : section}</h2></div><span className="mode-badge">{mode === "unknown" ? "Mode unknown" : mode === "classic" ? "Classic" : "Steel Soul"}</span></div>
      <div className="stat-cards"><div><strong>{completed}</strong><span>Completed records</span></div><div><strong>{applicable.length - completed - unknown}</strong><span>Missing records</span></div><div><strong>{unknown}</strong><span>Unknown records</span></div><div><strong>{progress?.summary.completionPercentage ?? "—"}%</strong><span>Game completion</span></div></div>
      <p className="muted coverage-note">Catalog records include journal, world and collection goals. Their count is separate from the game’s completion percentage.</p>
      <div className="tracker-filters"><label>Search<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find an item, boss or place" /></label><fieldset className="act-filter"><legend>Acts</legend>{["1", "2", "3"].map(value => <label key={value}><input type="checkbox" checked={acts.includes(value)} onChange={event => setActs(event.target.checked ? [...acts, value] : acts.filter(act => act !== value))} />{value}</label>)}<button onClick={() => setActs(["1", "2", "3"])}>All</button><button onClick={() => setActs([])}>None</button></fieldset><label>Status<select value={status} onChange={event => setStatus(event.target.value)}><option value="all">All states</option><option value="no">Missing</option><option value="yes">Completed</option><option value="unknown">Unknown</option></select></label><label className="check-label"><input type="checkbox" checked={spoilers} onChange={event => setSpoilers(event.target.checked)} />Reveal uncollected names</label></div>
      <nav className="category-jumps" aria-label="Jump to category">{categories.map(category => <a key={category.id} href={`#${category.id}`}>{category.label}</a>)}</nav>
      {categories.map(category => {
        const all = applicable.filter(entry => entry.categoryId === category.id);
        const entries = all.filter(matches);
        if (!entries.length) return null;
        const count = all.filter(entry => states.get(entry.id)?.acquired === "yes").length;
        return <section key={category.id} id={category.id} className="collection-category"><div className="category-heading"><h3>{category.symbol} {category.label}</h3><span>{count} / {all.length}</span></div><progress aria-label={`${category.label} completed`} max={all.length} value={count} /><div className="item-grid">{entries.map(entry => {
          const item = states.get(entry.id); const state = item?.acquired ?? "unknown";
          const concealed = isConcealed(entry, item, spoilers);
          return <button key={entry.id} className={`item-card state-${state}`} onClick={() => { if (!concealed) setSelected(entry); }} disabled={concealed} aria-label={concealed ? `Hidden ${category.label} item` : `${entry.label}: ${statusLabels[state]}`}><span className="item-symbol" aria-hidden="true">{state === "yes" ? "✓" : concealed ? "?" : category.symbol}</span><span className="item-name">{concealed ? "Undiscovered" : entry.label}</span><span className="item-status">{statusLabels[state]}{item?.quantity != null ? ` · ${item.quantity}` : ""}</span></button>;
        })}</div></section>;
      })}
      <a href="#collection-top">Back to top</a>
      {!applicable.some(entry => matches(entry) && categories.some(category => category.id === entry.categoryId)) && <p role="status">No records match these filters.</p>}
    </div>
    {selected && <ItemDetails entry={selected} progress={progress} close={() => setSelected(null)} />}
  </div>;
}
