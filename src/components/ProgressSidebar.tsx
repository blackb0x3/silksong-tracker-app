import type { ReactNode } from "react";
import { catalog, type CatalogEntry } from "../lib/catalog";
import type { SavedProgress } from "../lib/ipc";
export function ProgressSidebar({ wishes, journal, encounters, states, select, showSection, inspector, recentItems }: {
  wishes: CatalogEntry[]; journal: CatalogEntry[]; encounters: CatalogEntry[];
  states: ReadonlyMap<string, SavedProgress["items"][number]>; select: (entry: CatalogEntry) => void;
  showSection: (section: string) => void; inspector: ReactNode; recentItems: ReactNode;
}) {
  return <aside className="progress-secondary" aria-label="Quests, journal and detailed view">
    {recentItems}
    <h2 className="instrument-heading">Quests & journal</h2>
    <section className="instrument-panel progress-activity"><h3>Active wishes</h3>
      {wishes.length ? <ul>{wishes.slice(0, 3).map(entry => <li key={entry.id}><button onClick={() => select(entry)}><span>{entry.label}</span><span className="activity-state">Active</span></button></li>)}</ul> : <p className="muted">No active wishes visible with these filters.</p>}
      <button className="progress-section-link" onClick={() => showSection("Wishes")}>Browse wishes</button>
    </section>
    <div className="progress-inspector"><h2 className="instrument-heading">Detailed view</h2>{inspector ?? <section className="instrument-panel progress-inspector-empty"><span aria-hidden="true">◇</span><p>Select a visible record to inspect its saved status, guidance and known locations.</p></section>}</div>
    <section className="instrument-panel progress-journal">
      <h3>Journal observations</h3>
      {journal.length ? <ul>{journal.slice(0, 3).map(entry => <li key={entry.id}><button onClick={() => select(entry)}><span>{entry.label}</span><span className="activity-state">{states.get(entry.id)?.acquired === "yes" ? "Research complete" : "Encountered"}</span></button></li>)}</ul> : <p className="muted">No journal observations visible with these filters.</p>}
      <button className="progress-section-link" onClick={() => showSection("Journal")}>Browse journal</button>
    </section>
    <section className="instrument-panel progress-encounters"><h3>Bosses & encounters</h3>
      {encounters.length ? <ul>{encounters.slice(0, 6).map(entry => <li key={entry.id}><button onClick={() => select(entry)}><span aria-hidden="true">{catalog.categories.find(category => category.id === entry.categoryId)?.symbol ?? "◇"}</span><span>{entry.label}</span><span className={`state-${states.get(entry.id)?.acquired ?? "unknown"}`}>{states.get(entry.id)?.acquired === "yes" ? "✓ Completed" : states.get(entry.id)?.acquired === "no" ? "◇ Missing" : "? Unknown"}</span></button></li>)}</ul> : <p className="muted">No encounter records visible with these filters.</p>}
      <button className="progress-section-link" onClick={() => showSection("Encounters")}>Browse encounters</button>
    </section>
  </aside>;
}
