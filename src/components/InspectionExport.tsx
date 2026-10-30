import { useRef, useState } from "react";
import { useInteractionAnimation } from "../hooks/useInteractionAnimation";
import { exportInspection } from "../lib/ipc";

export function InspectionExport({ json }: { json: string }) {
  const [feedback, setFeedback] = useState({ text: "", revision: 0 });
  const status = useRef<HTMLParagraphElement>(null);
  useInteractionAnimation(status, feedback.revision || null, "feedback");
  const acknowledge = (text: string) => setFeedback(previous => ({ text, revision: previous.revision + 1 }));
  const [busy, setBusy] = useState(false);
  const copy = async () => {
    setBusy(true);
    try {
      await navigator.clipboard.writeText(json);
      acknowledge("Inspected JSON copied.");
    } catch {
      acknowledge("Clipboard unavailable. No data was copied.");
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    setBusy(true);
    try {
      const result = await exportInspection(json);
      acknowledge(result === "saved" ? "Inspected JSON exported." : "Export cancelled.");
    } catch {
      acknowledge("Export failed. Choose a new .json file outside the game save folder.");
    } finally {
      setBusy(false);
    }
  };
  return <div className="inspection-export" aria-label="Inspection export actions">
    <button disabled={busy} onClick={() => { void copy(); }}>Copy inspected JSON</button>{" "}
    <button disabled={busy} onClick={() => { void save(); }}>Export inspected JSON…</button>
    <p ref={status} role="status" hidden={!feedback.text}>{feedback.text}</p>
  </div>;
}
