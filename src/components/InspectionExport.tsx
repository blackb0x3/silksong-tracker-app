import { useState } from "react";
import { exportInspection } from "../lib/ipc";

export function InspectionExport({ json }: { json: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const copy = async () => {
    setBusy(true);
    try { await navigator.clipboard.writeText(json); setMessage("Inspected JSON copied."); }
    catch { setMessage("Clipboard unavailable. No data was copied."); }
    finally { setBusy(false); }
  };
  const save = async () => {
    setBusy(true);
    try { const result = await exportInspection(json); setMessage(result === "saved" ? "Inspected JSON exported." : "Export cancelled."); }
    catch { setMessage("Export failed. Choose a new .json file outside the game save folder."); }
    finally { setBusy(false); }
  };
  return <div className="inspection-export" aria-label="Inspection export actions">
    <button disabled={busy} onClick={() => { void copy(); }}>Copy inspected JSON</button>{" "}
    <button disabled={busy} onClick={() => { void save(); }}>Export inspected JSON…</button>
    {message && <p role="status">{message}</p>}
  </div>;
}
