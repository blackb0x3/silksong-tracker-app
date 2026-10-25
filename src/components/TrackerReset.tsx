import { uiPreferenceStore } from "../lib/uiPreferences";
import { useState } from "react";
import type { SaveSelection } from "../lib/ipc";
import { resetTracking } from "../lib/ipc";
import { trackingStore } from "../lib/trackingStore";

export function TrackerReset({ clearInspection, selection, generation }: { clearInspection: () => void; selection: SaveSelection | null; generation: number }) {
  const [confirmedGeneration, setConfirmedGeneration] = useState(0);
  const [confirmedLabel, setConfirmedLabel] = useState("");
  const [scope, setScope] = useState<"inspection" | "selected_cache" | "all">("inspection");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const reset = async () => {
    setBusy(true); setFailed(false);
    try {
      if (scope === "all") await uiPreferenceStore.flush();
      if (scope !== "inspection") trackingStore.accept(await resetTracking(scope, confirmedGeneration));
      if (scope === "all") uiPreferenceStore.reset();
      if (scope !== "selected_cache") clearInspection();
      setConfirming(false);
    } catch { setFailed(true); }
    finally { setBusy(false); }
  };
  return <section className="tracker-reset" aria-labelledby="tracker-reset-heading">
    <h2 id="tracker-reset-heading" className="instrument-heading">Reset tracker data</h2>
    <div className="reset-panel instrument-panel">
    <label htmlFor="reset-scope">Reset scope</label>{" "}
    <select id="reset-scope" disabled={busy || confirming} value={scope} onChange={event => { const value = event.target.value; if (value === "inspection" || value === "selected_cache" || value === "all") setScope(value); }}>
      <option value="inspection">Current inspection only</option><option value="selected_cache" disabled={!selection}>Selected profile cache</option><option value="all">All tracker preferences and caches</option>
    </select>{" "}
    {!confirming && <button className="button-danger reset-action" onClick={() => { setConfirmedGeneration(generation); setConfirmedLabel(selection ? `Steam ${selection.account}, slot ${String(selection.slot)}` : "No selected profile"); setConfirming(true); }}>Reset…</button>}
    {confirming && <div role="group" aria-label="Confirm tracker reset">
      <p>{scope === "selected_cache" ? `Selected profile: ${confirmedLabel}. ` : ""}This removes only the chosen app-owned data. Game saves and Stored Variables are untouched. A selected profile cache repopulates from its save; resetting all data forgets the selected slot.</p>
      <button className="button-danger" disabled={busy} onClick={() => { void reset(); }}>Confirm reset</button>{" "}<button disabled={busy} onClick={() => { setConfirming(false); }}>Cancel</button>
    </div>}
    {failed && <p role="alert">Reset could not finish. Some app-owned files may remain; retry when they are accessible.</p>}
  </div></section>;
}
