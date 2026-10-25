import { useState } from "react";
import type { CatalogEntry } from "../lib/catalog";
import { emptyRecentItems, type TrackingSnapshot } from "../lib/ipc";
import "../RecentItems.css";

export function RecentItems({ snapshot, visibleEntries, select }: {
  snapshot: TrackingSnapshot | null; visibleEntries: CatalogEntry[]; select: (entry: CatalogEntry) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const feed = snapshot?.recentItems ?? emptyRecentItems;
  const entries = new Map(visibleEntries.map(entry => [entry.id, entry]));
  const visible = feed.rows.filter(row => entries.has(row.itemId));
  const batches = [...new Set(visible.map(row => row.batch))].reverse();
  const rows = batches.flatMap(batch => visible.filter(row => row.batch === batch));
  const shown = expanded ? rows : rows.slice(0, 5);
  const stale = feed.ready && snapshot?.health !== "watching";
  const baselineMessage = !snapshot?.selection ? "Select a save to begin observing saved item changes."
    : snapshot.freshness === "cached" ? "Showing cached progress. The first fresh read will establish a baseline; existing items will not be added here."
    : !feed.ready ? "Waiting for the first valid saved snapshot to establish a baseline."
    : !feed.rows.length ? "Baseline established. No new eligible saved items recorded since this baseline."
    : !visible.length ? "No recorded items match the current Progress filters."
    : null;
  return <section className="instrument-panel recent-items" aria-labelledby="recent-items-heading">
    <h3 id="recent-items-heading">Recently recorded items</h3>
    <p className="recent-items-explanation">Saved changes observed while this tracker is open. Times show when a save was read, not when items were picked up. First load establishes a baseline.</p>
    <p className="sr-only" aria-live="polite" aria-atomic="true">{feed.ready ? `${feed.rows.length} recent item observations available. Latest recorded batch ${feed.rows.at(-1)?.batch ?? 0}.` : "Waiting for a saved-item baseline."}</p>
    {stale && <p className="recent-items-notice">Save updates unavailable. These are the last recorded observations.</p>}
    {feed.reset && <p className="recent-items-notice">Saved progress changed backwards, lost eligible evidence, or changed game mode/version. A new baseline was established; earlier observations were cleared.</p>}
    {feed.gap && <p className="recent-items-notice">There was a gap in reading saves. This list may omit changes during that interval.</p>}
    {baselineMessage && <p className="muted">{baselineMessage}</p>}
    {shown.length > 0 && <ol className="recent-items-batches">{[...new Set(shown.map(row => row.batch))].map(batch => {
      const grouped = shown.filter(row => row.batch === batch);
      const first = grouped[0];
      if (!first) return null;
      return <li key={batch}><p className="recent-items-batch-label">Observed <time dateTime={new Date(first.observedAt).toISOString()}>{new Date(first.observedAt).toLocaleString()}</time><span>Same saved snapshot · order unknown</span></p>
        <ul>{grouped.map(row => {
          const entry = entries.get(row.itemId);
          return entry && <li key={row.itemId}><button onClick={() => select(entry)}><span>{entry.label}</span>{" "}<span className="recent-items-evidence">{row.evidence === "newly_observed" ? "Newly observed" : "Recorded"}{row.kind === "upgrade" ? " · Upgrade" : ""}</span></button></li>;
        })}</ul>
      </li>;
    })}</ol>}
    {rows.length > 5 && <button className="progress-section-link" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? "Show fewer" : `Show all ${rows.length} visible observations`}</button>}
    {visible.length < feed.rows.length && <p className="muted">{feed.rows.length - visible.length} observations hidden by the current Progress filters.</p>}
    {feed.truncated && <p className="muted">Only the latest 100 observations are retained.</p>}
    <details className="recent-items-coverage"><summary>What this list can show</summary><p>Recorded means a saved fact changed from missing to acquired. Newly observed means earlier evidence was unknown. Includes supported equipment, materials and location pickups; excludes inventory counts, quests, bosses, journal entries, deposits and unsupported rewards. History is cleared when selecting a save, resetting tracking or restarting the app.</p></details>
  </section>;
}
