import { formatPlayTime } from "../lib/progressSelectors";
import { useState } from "react";
import { retryTracking } from "../lib/ipc";
import { trackingStore } from "../lib/trackingStore";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import type { TrackingSnapshot } from "../lib/ipc";

const healthText: Record<TrackingSnapshot["health"], string> = {
  choose_slot: "Choose a save to begin.", reading: "Reading the selected save…", watching: "Watching saved progress.",
  missing: "The selected save is missing. Checking for it automatically.", stale: "The save could not be read. Showing the last valid saved progress while retrying.",
  unsupported: "This save format, version or platform is not supported.", permission_denied: "Permission to read the selected save was denied. Checking again automatically.",
  preferences_error: "The remembered selection could not be loaded or saved.",
};
export function SavedProgress() {
  const [retrying, setRetrying] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);
  const retry = async () => {
    setRetrying(true); setRetryFailed(false);
    try { trackingStore.accept(await retryTracking()); }
    catch { setRetryFailed(true); }
    finally { setRetrying(false); }
  };
  const { snapshot, unavailable } = useTrackingSnapshot();
  if (!snapshot) return <section aria-label="Saved progress"><p>{unavailable ? "Tracker connection unavailable." : "Connecting to saved progress…"}</p></section>;
  const progress = snapshot.progress;
  const statusText = snapshot.health === "stale" && !progress
    ? "The save could not be read. No saved progress is available yet. Retrying automatically."
    : healthText[snapshot.health];
  const value = (number: number | null) => number === null ? "Unknown" : number.toLocaleString();
  return <section aria-labelledby="progress-heading">
    <h2 id="progress-heading">Last saved progress</h2>
    <p role="status">{snapshot.freshness === "cached" ? "Cached progress from a previous read. " : ""}{unavailable ? "Tracker connection unavailable. Displayed progress may be stale." : statusText}</p>
    <button disabled={retrying || !snapshot.selection} onClick={() => { void retry(); }}>Check saved progress now</button>
    {retryFailed && <p role="alert">The check could not finish. Automatic checks will continue.</p>}
    {snapshot.lastSuccessAt !== null && <p>Last successful update: <time dateTime={new Date(snapshot.lastSuccessAt).toISOString()}>{new Date(snapshot.lastSuccessAt).toLocaleString()}</time></p>}
    {progress && <>
      <dl className="progress-summary">
        <div><dt>Rosaries</dt><dd>{value(progress.summary.rosaries)}</dd></div>
        <div><dt>Shell Shards</dt><dd>{value(progress.summary.shellShards)}</dd></div>
        <div><dt>Saved play time</dt><dd>{formatPlayTime(progress.summary.playTime)}</dd></div>
        <div><dt>Save-reported completion (%)</dt><dd>{value(progress.summary.completionPercentage)}</dd></div>
        <div><dt>Visited scene records</dt><dd>{progress.visitedScenesKnown ? progress.visitedSceneIds.length : "Unknown"}</dd></div>
      </dl>
      <p className="muted">Completion records below use persisted save evidence. Scene visits do not establish map ownership.</p>
    </>}
  </section>;
}
