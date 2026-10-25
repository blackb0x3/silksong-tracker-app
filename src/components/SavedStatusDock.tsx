import { useEffect, useMemo, useRef, useState } from "react";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { catalog } from "../lib/catalog";
import { formatPlayTime, gameMode, goalCounts } from "../lib/progressSelectors";
import type { AppTab } from "../lib/appNavigation";
import type { TrackingSnapshot } from "../lib/ipc";

import { SavedStatsDialog } from "./SavedStatsDialog";
import { trackedMode } from "../lib/trackedMode";

const labels: Record<TrackingSnapshot["health"], string> = {
  choose_slot: "Choose a save", reading: "Reading saved progress", watching: "Watching saved progress",
  missing: "Selected save missing", stale: "Read failed · retrying", unsupported: "Unsupported save or platform",
  permission_denied: "Read permission denied", preferences_error: "Selection preferences unavailable",
};
const tabs: AppTab[] = ["Room atlas", "Progress", "Save data", "Help"];
export function SavedStatusDock({ active, navigate, openSettings, onHeightChange }: {
  active: AppTab; navigate: (tab: AppTab) => void; openSettings: () => void; onHeightChange: (height: number) => void;
}) {
  const footer = useRef<HTMLElement>(null);
  const [inFlow, setInFlow] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  useEffect(() => {
    const node = footer.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const height = node.getBoundingClientRect().height;
      const flow = height > window.innerHeight * .3;
      setInFlow(flow);
      const occlusion = flow ? 0 : height;
      onHeightChange(occlusion);
      document.documentElement.style.setProperty("--dock-reserve", `${occlusion + 24}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    window.addEventListener("resize", measure);
    return () => { window.removeEventListener("resize", measure); observer.disconnect(); document.documentElement.style.removeProperty("--dock-reserve"); };
  }, [onHeightChange]);
  const { snapshot, unavailable } = useTrackingSnapshot();
  const progress = snapshot?.progress;
  const identity = trackedMode(snapshot, unavailable);
  const mode = gameMode(progress?.summary.permadeathMode);
  const counts = useMemo(() => goalCounts(catalog.entries.filter(entry => entry.mode === "all" || mode === "unknown" || entry.mode === mode), new Map(progress?.items.map(item => [item.id, item]))), [progress, mode]);
  const status = unavailable ? "Tracker connection unavailable" : snapshot ? labels[snapshot.health] : "Connecting to saved progress";
  const number = (value: number | null | undefined) => value == null ? "Unknown" : value.toLocaleString();
  const context = `${snapshot?.selection ? `Slot ${snapshot.selection.slot} · ` : ""}${identity.label} · ${status}${identity.context === "Last read progress" ? " · Last read progress" : ""}${snapshot?.freshness === "cached" ? " · Cached progress" : ""}`;
  return <><footer ref={footer} className={`saved-status-dock${inFlow ? " saved-status-dock-in-flow" : ""}`}>
    <div className="saved-status-line"><p role="status" aria-label="Tracked save mode">{snapshot?.selection ? `Slot ${snapshot.selection.slot} · ` : ""}{status} · <strong className="dock-mode">{identity.label}</strong>{identity.context === "Last read progress" && " · Last read progress"}{snapshot?.freshness === "cached" ? " · Cached progress" : ""}</p><div className="dock-actions"><button aria-haspopup="dialog" onClick={() => setStatsOpen(true)}>Saved stats</button><button onClick={openSettings}>Save settings</button></div></div>
    <div className="dock-instruments">
      <dl className="dock-stats"><div><dt>Game</dt><dd>{progress?.summary.completionPercentage == null ? "Unknown" : `${number(progress.summary.completionPercentage)}%`}</dd></div><div><dt>Saved play</dt><dd>{formatPlayTime(progress?.summary.playTime ?? null)}</dd></div><div><dt>Rosaries</dt><dd>{number(progress?.summary.rosaries)}</dd></div><div><dt>Shell shards</dt><dd>{number(progress?.summary.shellShards)}</dd></div></dl>
      <nav className="navigation-dock" aria-label="Main navigation">{tabs.map(tab => <button key={tab} aria-current={active === tab ? "page" : undefined} onClick={() => navigate(tab)}>{tab === "Room atlas" ? "Atlas" : tab}</button>)}</nav>
      <p className="dock-records"><span>Records</span> {counts.yes.toLocaleString()} completed / {counts.no.toLocaleString()} missing / {counts.unknown.toLocaleString()} unknown</p>
    </div>
  </footer>{statsOpen && <SavedStatsDialog progress={progress} counts={counts} context={context} close={() => setStatsOpen(false)} />}</>;
}
