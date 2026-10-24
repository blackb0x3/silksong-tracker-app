import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import type { TrackingSnapshot } from "../lib/ipc";

const healthText: Record<TrackingSnapshot["health"], string> = {
  choose_slot: "Choose a save to begin.", reading: "Reading the selected save…", watching: "Watching saved progress.",
  missing: "The selected save is missing. Checking for it automatically.", stale: "The save could not be read. Showing the last valid saved progress while retrying.",
  unsupported: "This save format, version or platform is not supported.", permission_denied: "Permission to read the selected save was denied. Checking again automatically.",
  preferences_error: "The remembered selection could not be loaded or saved.",
};
export function SavedProgress() {
  const { snapshot, unavailable } = useTrackingSnapshot();
  if (!snapshot) return <section aria-label="Saved progress"><p>{unavailable ? "Tracker connection unavailable." : "Connecting to saved progress…"}</p></section>;
  const progress = snapshot.progress;
  const value = (number: number | null) => number === null ? "Unknown" : number.toLocaleString();
  return <section aria-labelledby="progress-heading">
    <h2 id="progress-heading">Last saved progress</h2>
    <p role="status">{unavailable ? "Tracker connection unavailable. Displayed progress may be stale." : healthText[snapshot.health]}</p>
    {snapshot.lastSuccessAt !== null && <p>Last successful update: <time dateTime={new Date(snapshot.lastSuccessAt).toISOString()}>{new Date(snapshot.lastSuccessAt).toLocaleString()}</time></p>}
    {progress && <>
      <dl className="progress-summary">
        <div><dt>Rosaries</dt><dd>{value(progress.summary.rosaries)}</dd></div>
        <div><dt>Shell Shards</dt><dd>{value(progress.summary.shellShards)}</dd></div>
        <div><dt>Saved play time (seconds)</dt><dd>{value(progress.summary.playTime)}</dd></div>
        <div><dt>Save-reported completion (%)</dt><dd>{value(progress.summary.completionPercentage)}</dd></div>
        <div><dt>Visited scene records</dt><dd>{progress.visitedScenesKnown ? progress.rooms.length : "Unknown"}</dd></div>
      </dl>
      <p className="muted">Scene visits do not establish map ownership or revealed map geometry. Full item and map coverage is not available yet.</p>
    </>}
  </section>;
}
