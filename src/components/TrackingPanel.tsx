import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { SavedProgress } from "./SavedProgress";
import { SaveSelection } from "./SaveSelection";
export function TrackingPanel() {
  const { snapshot, unavailable } = useTrackingSnapshot();
  return <details className="tracking-panel" open={!snapshot?.selection}>
    <summary>{snapshot?.selection ? `Slot ${snapshot.selection.slot} · ${unavailable ? "Connection unavailable" : snapshot.health === "watching" ? "Watching saved progress" : snapshot.health.replaceAll("_", " ")}` : "Choose your save"}{snapshot?.freshness === "cached" ? " · Cached" : ""}<span>Save selection and status</span></summary>
    <div className="tracking-panel-content"><SaveSelection /><SavedProgress /></div>
  </details>;
}
