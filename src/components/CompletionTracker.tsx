import { useUiPreferences } from "../hooks/useUiPreferences";
import { useMemo, useState } from "react";
import { catalog, catalogSections, type CatalogEntry } from "../lib/catalog";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { concealed as isConcealed, gameMode, formatPlayTime, matchesFilters, goalCounts, unavailableAlternative } from "../lib/progressSelectors";
import { ItemDetails } from "./ItemDetails";

const statusLabels = { yes: "Completed", no: "Missing", unknown: "Unknown" };

export function CompletionTracker({ showLocation }: { showLocation?: (sceneId: string, itemId: string) => void }) {
  const { snapshot } = useTrackingSnapshot();
  const progress = snapshot?.progress ?? null;
  const { value: preferences, update, error: preferenceError } = useUiPreferences();
  const { section, acts, status, spoilers } = preferences;
  const setSection = (section: string) => update({ section });
  const [query, setQuery] = useState("");
  const setActs = (acts: ("1" | "2" | "3")[]) => update({ acts });
  const setStatus = (status: typeof preferences.status) => update({ status });
  const setSpoilers = (spoilers: boolean) => update({ spoilers });
  const [selected, setSelected] = useState<CatalogEntry | null>(null);
  const states = useMemo(() => new Map(progress?.items.map(item => [item.id, item])), [progress]);
  const mode = gameMode(progress?.summary.permadeathMode);
  const applicable = catalog.entries.filter(entry => entry.mode === "all" || mode === "unknown" || entry.mode === mode);
  const counts = goalCounts(applicable, states);
  const categories = catalog.categories.filter(category => query.trim() || category.section === section);
  const matches = (entry: CatalogEntry) => matchesFilters(entry, states.get(entry.id), { acts, status, query, spoilers }) && (status !== "no" || !unavailableAlternative(entry, applicable, states));
  return <div className="completion-layout">
    <aside className="section-nav" aria-label="Progress sections"><p className="eyebrow">Collection</p>{catalogSections.map(name => <button key={name} aria-pressed={section === name} onClick={() => { setSection(name); setQuery(""); }}>{name}</button>)}</aside>
    <div className="completion-content" id="collection-top">
      {preferenceError && <p role="status">Display preferences could not be loaded or saved. Your current view still works.</p>}
      <div className="tracker-heading"><div><p className="eyebrow">Your journey through Pharloom</p><h2>{query ? "Search results" : section}</h2></div><span className="mode-badge">{mode === "unknown" ? "Mode unknown" : mode === "classic" ? "Classic" : "Steel Soul"}</span></div>
      <div className="stat-cards"><div><strong>{counts.yes}</strong><span>Completed records</span></div><div><strong>{counts.no}</strong><span>Missing records</span></div><div><strong>{counts.unknown}</strong><span>Unknown records</span></div><div><strong>{progress?.summary.completionPercentage ?? "—"}%</strong><span>Game completion</span></div><div><strong>{progress?.summary.rosaries?.toLocaleString() ?? "—"}</strong><span>Rosaries</span></div><div><strong>{progress?.summary.shellShards?.toLocaleString() ?? "—"}</strong><span>Shell Shards</span></div><div><strong>{formatPlayTime(progress?.summary.playTime ?? null)}</strong><span>Saved play time</span></div></div>
      <p className="muted coverage-note">Catalog records include journal, world and collection goals. Their count is separate from the game’s completion percentage.</p>
      <div className="tracker-filters"><label>Search<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find an item, boss or place" /></label><fieldset className="act-filter"><legend>Acts</legend>{(["1", "2", "3"] as const).map(value => <label key={value}><input type="checkbox" checked={acts.includes(value)} onChange={event => setActs(event.target.checked ? [...acts, value] : acts.filter(act => act !== value))} />{value}</label>)}<button onClick={() => setActs(["1", "2", "3"])}>All</button><button onClick={() => setActs([])}>None</button></fieldset><label>Status<select value={status} onChange={event => { const value = event.target.value; if (value === "all" || value === "yes" || value === "no" || value === "unknown") setStatus(value); }}><option value="all">All states</option><option value="no">Missing</option><option value="yes">Completed</option><option value="unknown">Unknown</option></select></label><label className="check-label"><input type="checkbox" checked={spoilers} onChange={event => setSpoilers(event.target.checked)} />Reveal uncollected names</label></div>
      <nav className="category-jumps" aria-label="Jump to category">{categories.map(category => <a key={category.id} href={`#${category.id}`}>{category.label}</a>)}</nav>
      {categories.map(category => {
        const all = applicable.filter(entry => entry.categoryId === category.id);
        const entries = all.filter(matches);
        if (!entries.length) return null;
        const categoryCounts = goalCounts(all, states);
        const count = categoryCounts.yes;
        return <section key={category.id} id={category.id} className="collection-category"><div className="category-heading"><h3>{category.symbol} {category.label}</h3><span>{count} / {categoryCounts.total}</span></div><progress aria-label={`${category.label} completed`} max={categoryCounts.total || 1} value={count} /><div className="item-grid">{entries.map(entry => {
          const item = states.get(entry.id); const state = item?.acquired ?? "unknown";
          const concealed = isConcealed(entry, item, spoilers);
          return <button key={entry.id} className={`item-card state-${state}`} onClick={() => { if (!concealed) setSelected(entry); }} disabled={concealed} aria-label={concealed ? `Hidden ${category.label} item` : `${entry.label}: ${statusLabels[state]}`}><span className="item-symbol" aria-hidden="true">{state === "yes" ? "✓" : concealed ? "?" : category.symbol}</span><span className="item-name">{concealed ? "Undiscovered" : entry.label}</span><span className="item-status">{unavailableAlternative(entry, applicable, states) ? "Alternative unavailable · " : ""}{entry.variantOf ? "Variant · " : ""}{item?.active === "yes" && state !== "yes" ? "Active" : item?.discovered === "yes" && state !== "yes" ? "Encountered" : statusLabels[state]}{item?.quantity != null ? ` · ${item.quantity}` : ""}</span><span className="item-badges">{entry.missable ? "May be missable · " : ""}{entry.anyAct ? "All acts" : entry.acts.map(act => `Act ${act}`).join(" / ")}</span></button>;
        })}</div></section>;
      })}
      <a href="#collection-top">Back to top</a>
      {!applicable.some(entry => matches(entry) && categories.some(category => category.id === entry.categoryId)) && <p role="status">No records match these filters.</p>}
    </div>
    {selected && <ItemDetails showLocation={showLocation} entry={selected} progress={progress} close={() => setSelected(null)} />}
  </div>;
}
