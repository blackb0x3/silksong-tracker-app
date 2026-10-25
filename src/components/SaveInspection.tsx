import { HeaderActions } from "./PageHeader";
import "../SaveWorkbench.css";
import { TrackerReset } from "./TrackerReset";
import { InspectionExport } from "./InspectionExport";
import { useRef, useState } from "react";
import { inspectSelected } from "../lib/ipc";
import type { SaveInspection as Inspection } from "../lib/ipc";
import { inspectFile } from "../lib/inspection";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";

export function SaveInspection() {
  const { snapshot } = useTrackingSnapshot();
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [inspectionRevision, setInspectionRevision] = useState(0);
  const [format, setFormat] = useState<"binary" | "json">("binary");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const sequence = useRef(0);
  const visible = inspection?.generation !== null && inspection?.generation !== snapshot?.generation ? null : inspection;
  const run = async (operation: () => Promise<Inspection>) => {
    const token = ++sequence.current;
    setBusy(true); setError(false);
    try { const result = await operation(); if (token === sequence.current) { setInspection(result); setInspectionRevision(value => value + 1); } }
    catch { if (token === sequence.current) setError(true); }
    finally { if (token === sequence.current) setBusy(false); }
  };
  const importFile = (file: File | undefined) => { if (file && !busy) void run(() => inspectFile(file, format)); };
  return <section className="save-workbench" aria-label="Local save inspection">
    <HeaderActions inlineFallback><div className="inspection-header-workspace instrument-panel">
    <div className="inspection-header-title"><h2 id="inspection-heading" className="instrument-heading">Inspect a save locally</h2><span className="instrument-badge">Read-only · On this device</span></div>
    <div className="inspection-input-panel" aria-labelledby="inspection-heading">
    <button className="button-primary inspect-primary" disabled={busy || !snapshot?.selection} onClick={() => { void run(inspectSelected); }}>Inspect tracked save</button>{" "}
    <label htmlFor="import-format">Import format</label>{" "}
    <select id="import-format" value={format} disabled={busy} onChange={event => { setFormat(event.target.value === "json" ? "json" : "binary"); }}>
      <option value="binary">Game save (.dat)</option><option value="json">Decoded JSON (.json)</option>
    </select>
    <div className="inspection-import" onDragOver={event => { event.preventDefault(); }} onDrop={event => { event.preventDefault(); importFile(event.dataTransfer.files[0]); }}>
      <label htmlFor="import-file">Choose or drop a file to inspect</label>{" "}
      <input id="import-file" type="file" accept={format === "binary" ? ".dat" : ".json"} disabled={busy} onChange={event => { importFile(event.target.files?.[0]); event.target.value = ""; }} />
    </div>
    {busy && <p role="status">Reading the inspection file…</p>}
    {error && <p role="alert">Could not inspect this file. Check the selected format and size (8 MiB for saves, 4 MiB for JSON). The previous valid inspection is retained.</p>}
    </div></div></HeaderActions>
    <div className="inspection-layout"><div className="inspection-controls">
    <TrackerReset selection={snapshot?.selection ?? null} generation={snapshot?.generation ?? 0} clearInspection={() => { sequence.current++; setInspection(null); setBusy(false); setError(false); }} />
    </div>
    <div className={`inspection-preview instrument-panel${visible ? "" : " inspection-empty"}`}>
    <h2 className="instrument-heading">Save preview <span className="preview-readonly">(read-only)</span></h2>
    <p className="inspection-privacy">Inspection stays on this device. Imports do not change your tracked slot.</p>
    {visible ? <>
      <h3>{visible.selection ? `Tracked Steam ${visible.selection.account}, slot ${String(visible.selection.slot)}` : "Imported inspection"}</h3>
      {!visible.supported && <p>This version is unsupported. Raw data is available for inspection; no progress interpretation is supplied.</p>}
      <textarea aria-label="Decoded save JSON" readOnly rows={12} value={visible.json.slice(0, 65536)} />
      {visible.json.length > 65536 && <p>Preview limited to the first 65,536 characters.</p>}
      <InspectionExport key={inspectionRevision} json={visible.json} />
      <button onClick={() => { sequence.current++; setInspection(null); setBusy(false); setError(false); }}>Clear inspection</button>
    </> : <><h3>No inspection yet</h3><p>Inspect your tracked save or choose a file to view its decoded contents here.</p></>}
    </div></div>
  </section>;
}
