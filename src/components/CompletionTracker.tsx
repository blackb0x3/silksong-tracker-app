import { useUiPreferences } from "../hooks/useUiPreferences";
import { useContext, useEffect, useMemo, useState } from "react";
import { catalog, catalogSections, type CatalogEntry } from "../lib/catalog";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { useWideInspector } from "../hooks/useWideInspector";
import { concealed, gameMode, formatPlayTime, matchesFilters, goalCounts, unavailableAlternative } from "../lib/progressSelectors";
import { ItemDetails, ItemDetailsPanel } from "./ItemDetails";
import { ProgressCategory } from "./ProgressCategory";
import { RecentItems } from "./RecentItems";
import { ProgressSidebar } from "./ProgressSidebar";
import { HeaderActions } from "./PageHeader";
import { HeaderActionsContext } from "../lib/headerActions";
import { useAppNavigation } from "../lib/appNavigation";
import "../Progress.css";

export function CompletionTracker({ showLocation }: { showLocation?: (sceneId: string, itemId: string) => void }) {
  const { snapshot } = useTrackingSnapshot();
  const progress = snapshot?.progress ?? null;
  const generation = snapshot?.generation ?? 0;
  const { value: preferences, update, error: preferenceError } = useUiPreferences();
  const { section, acts, status, spoilers } = preferences;
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState<{ id: string; generation: number } | null>(null);
  const [dismissedTarget, setDismissedTarget] = useState<number | null>(null);
  const navigation = useAppNavigation();
  const requested = navigation?.progressTarget;
  const [targetOrigin, setTargetOrigin] = useState({ requestId: requested?.requestId, generation });
  if (targetOrigin.requestId !== requested?.requestId) setTargetOrigin({ requestId: requested?.requestId, generation });
  const staleTarget = requested && targetOrigin.requestId === requested.requestId && targetOrigin.generation !== generation;
  useEffect(() => { if (staleTarget) navigation?.clearProgressTarget(); }, [staleTarget, navigation]);
  const headerHost = useContext(HeaderActionsContext);
  const wide = useWideInspector();
  const states = useMemo(() => new Map(progress?.items.map(item => [item.id, item])), [progress]);
  const mode = gameMode(progress?.summary.permadeathMode);
  const applicable = useMemo(() => catalog.entries.filter(entry => entry.mode === "all" || mode === "unknown" || entry.mode === mode), [mode]);
  const counts = useMemo(() => goalCounts(applicable, states), [applicable, states]);
  const matches = (entry: CatalogEntry) => matchesFilters(entry, states.get(entry.id), { acts, status, query, spoilers }) && (status !== "no" || !unavailableAlternative(entry, applicable, states));
  const categories = catalog.categories.filter(category => query.trim() || category.section === section);
  const matching = applicable.filter(matches);
  const visible = matching.filter(entry => !concealed(entry, states.get(entry.id), spoilers));
  const selected = selection?.generation === generation ? visible.find(entry => entry.id === selection.id) : undefined;
  if (selection && !selected) setSelection(null);
  const setSection = (next: string) => { update({ section: next }); setQuery(""); setSelection(null); };
  const select = (entry: CatalogEntry) => setSelection({ id: entry.id, generation });
  const target = requested && !staleTarget && requested.requestId !== dismissedTarget ? applicable.find(entry => entry.id === requested.itemId) : undefined;
  const hiddenTarget = target && concealed(target, states.get(target.id), spoilers);
  const goToLocation = showLocation ?? navigation?.showLocation;
  const filters = <div className="progress-filters instrument-toolbar" aria-label="Progress filters">
    <fieldset className="progress-act-filter"><legend>Acts</legend>{(["1", "2", "3"] as const).map(act => <label key={act}><input type="checkbox" checked={acts.includes(act)} onChange={event => update({ acts: event.target.checked ? [...acts, act] : acts.filter(value => value !== act) })} />{act}</label>)}<button onClick={() => update({ acts: ["1", "2", "3"] })}>All</button><button onClick={() => update({ acts: [] })}>None</button></fieldset>
    <label>Status<select value={status} onChange={event => { const value = event.target.value; if (value === "all" || value === "yes" || value === "no" || value === "unknown") update({ status: value }); }}><option value="all">All states</option><option value="no">Missing</option><option value="yes">Completed</option><option value="unknown">Unknown</option></select></label>
    <label className="progress-search">Search<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find an item, boss or place" /></label>
    <label className="progress-spoilers"><input type="checkbox" checked={spoilers} onChange={event => update({ spoilers: event.target.checked })} />Reveal uncollected names</label>
  </div>;
  const inspector = selected && wide ? <ItemDetailsPanel key={`${generation}:${selected.id}`} entry={selected} progress={progress} close={() => setSelection(null)} showLocation={goToLocation} /> : null;
  return <div className="progress-overview" id="collection-top">
    {headerHost ? <HeaderActions>{filters}</HeaderActions> : filters}
    {preferenceError && <p role="status">Display preferences could not be loaded or saved. Your current view still works.</p>}
    <section className="progress-summary-band instrument-toolbar" aria-label="Summary and stats"><h2>Summary & stats</h2>
      <p><span>Records</span> <strong>{counts.yes.toLocaleString()}</strong> completed / <strong>{counts.no.toLocaleString()}</strong> missing / <strong>{counts.unknown.toLocaleString()}</strong> unknown</p>
      <dl><div><dt>Game completion</dt><dd>{progress?.summary.completionPercentage == null ? "Unknown" : `${progress.summary.completionPercentage.toLocaleString()}%`}</dd></div><div><dt>Rosaries</dt><dd>{progress?.summary.rosaries?.toLocaleString() ?? "Unknown"}</dd></div><div><dt>Shell Shards</dt><dd>{progress?.summary.shellShards?.toLocaleString() ?? "Unknown"}</dd></div><div><dt>Saved play time</dt><dd>{formatPlayTime(progress?.summary.playTime ?? null)}</dd></div></dl>
    </section>
    <p className="progress-summary-note">Catalog goal counts are separate from the game’s completion percentage. {snapshot?.freshness === "cached" ? "Showing cached progress." : progress ? "Values reflect the last successfully read save." : "Choose a supported save to establish progress; unknown does not mean missing."}</p>
    {target && requested && <section className="progress-target instrument-panel" aria-label="Linked atlas record"><p>{hiddenTarget ? "This linked record is concealed by your Progress spoiler settings. Enable Reveal uncollected names to inspect it." : `Atlas location links to ${target.label}.`}</p>{!hiddenTarget && <button onClick={() => { const category = catalog.categories.find(category => category.id === target.categoryId); update({ section: category?.section ?? section, acts: target.acts, status: "all" }); setQuery(""); select(target); setDismissedTarget(requested.requestId); navigation?.clearProgressTarget(); }}>Show linked record and clear act/status filters</button>}<button onClick={() => { setDismissedTarget(requested.requestId); navigation?.clearProgressTarget(); }}>Dismiss linked record</button></section>}
    <div className="progress-section-bar"><nav aria-label="Progress sections">{catalogSections.map(name => <button key={name} aria-pressed={section === name && !query.trim()} onClick={() => setSection(name)}>{name}</button>)}</nav></div>
    <div className="progress-workspace"><div className="progress-categories"><div className="progress-categories-title"><h2 className="instrument-heading">{query.trim() ? "Search results" : section === "Main Progress" ? "Categories" : section}</h2><nav aria-label="Jump to category">{categories.map(category => <a key={category.id} href={`#${category.id}`}>{category.label}</a>)}</nav></div>
      <div className="progress-category-grid">{categories.map(category => {
        const all = applicable.filter(entry => entry.categoryId === category.id);
        const entries = matching.filter(entry => entry.categoryId === category.id);
        return entries.length ? <ProgressCategory key={category.id} category={category} all={all} entries={entries} applicable={applicable} states={states} spoilers={spoilers} selectedId={selected?.id ?? null} select={select} /> : null;
      })}</div>
      {!matching.some(entry => categories.some(category => category.id === entry.categoryId)) && <p role="status">No records match these filters.</p>}
      <a className="progress-back-top" href="#collection-top">Back to top</a>
    </div><ProgressSidebar recentItems={<RecentItems key={generation} snapshot={snapshot} visibleEntries={visible} select={select} />} states={states} wishes={visible.filter(entry => catalog.categories.find(category => category.id === entry.categoryId)?.section === "Wishes" && entry.rules.some(rule => rule.kind === "quest") && states.get(entry.id)?.active === "yes" && states.get(entry.id)?.acquired !== "yes")} journal={visible.filter(entry => catalog.categories.find(category => category.id === entry.categoryId)?.section === "Journal" && entry.rules.some(rule => rule.kind === "journal") && states.get(entry.id)?.discovered === "yes")} encounters={visible.filter(entry => catalog.categories.find(category => category.id === entry.categoryId)?.section === "Encounters")} select={select} showSection={setSection} inspector={inspector} /></div>
    {selected && !wide && <ItemDetails key={`${generation}:${selected.id}`} entry={selected} progress={progress} close={() => setSelection(null)} showLocation={goToLocation} />}
  </div>;
}
