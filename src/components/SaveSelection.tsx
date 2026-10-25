import { useEffect, useState, useSyncExternalStore } from "react";
import { selectSave } from "../lib/ipc";
import { saveDiscoveryStore } from "../lib/saveDiscoveryStore";
import { trackingStore } from "../lib/trackingStore";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";

export function SaveSelection() {
  const { snapshot, unavailable } = useTrackingSnapshot();
  const { result: discovery, error: discoveryError } = useSyncExternalStore(saveDiscoveryStore.subscribe, saveDiscoveryStore.getSnapshot);
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => { void saveDiscoveryStore.scan(); }, []);
  const change = async (forget: boolean) => {
    const candidate = discovery?.candidates.find(s => `${s.account}:${String(s.slot)}` === choice);
    if (!forget && !candidate) return;
    setBusy(true); setError(false);
    try { trackingStore.accept(await selectSave(forget ? null : candidate ?? null)); }
    catch { setError(true); }
    finally { setBusy(false); }
  };
  return <section aria-labelledby="save-heading">
    <h2 id="save-heading">Tracked save</h2>
    <p>{snapshot?.selection ? `Steam account ${snapshot.selection.account}, slot ${String(snapshot.selection.slot)}` : "Choose the save to track."}</p>
    <p className="muted">Your choice is remembered. Change it here when you switch slots in-game. Progress updates when the game saves.</p>
    <label htmlFor="save-choice">Account and slot</label>{" "}
    <select id="save-choice" value={choice} onChange={event => { setChoice(event.target.value); }} disabled={busy}>
      <option value="">Choose a save</option>
      {discovery?.candidates.map(s => <option key={`${s.account}:${String(s.slot)}`} value={`${s.account}:${String(s.slot)}`}>Steam {s.account} — slot {s.slot}</option>)}
    </select>{" "}
    <button disabled={busy || !choice} onClick={() => { void change(false); }}>Track this save</button>{" "}
    <button disabled={busy || !snapshot?.selection} onClick={() => { void change(true); }}>Forget selection</button>{" "}
    <button disabled={busy} onClick={() => { void saveDiscoveryStore.scan().then(() => { if (!saveDiscoveryStore.getSnapshot().error) setError(false); }); }}>Find saves</button>
    {discovery?.status === "unsupported" && <p>Automatic save discovery currently supports Windows Steam only.</p>}
    {discovery?.status === "ready" && discovery.candidates.length === 0 && <p>No saved slots found.</p>}
    {discovery && ["missing", "permission_denied", "unavailable"].includes(discovery.status) && <p>Save discovery is unavailable. Check the game has created a save and that this app can read it.</p>}
    {(error || discoveryError || unavailable || snapshot?.health === "preferences_error") && <p role="alert">The selection could not be loaded or saved. Your previous choice has been retained.</p>}
  </section>;
}
