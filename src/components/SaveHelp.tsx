import { ReferenceLinks } from "./ReferenceLinks";
import { useState } from "react";

const windowsTemplate = "%USERPROFILE%\\AppData\\LocalLow\\Team Cherry\\Hollow Knight Silksong\\<Steam account>\\user<slot>.dat";
export function SaveHelp() {
  const [platform, setPlatform] = useState("windows-steam");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const copy = async () => {
    try { await navigator.clipboard.writeText(windowsTemplate); setCopyState("copied"); }
    catch { setCopyState("failed"); }
  };
  return <section aria-labelledby="save-help-heading">
    <h2 id="save-help-heading">Save help</h2>
    <div className="help-layout"><div>
    <label htmlFor="save-platform">Platform and store</label>{" "}
    <select id="save-platform" value={platform} onChange={event => { setPlatform(event.target.value); setCopyState("idle"); }}>
      <option value="windows-steam">Windows Steam</option><option value="windows-other">Other Windows stores</option>
      <option value="macos">macOS</option><option value="linux">Linux / Proton / Steam Deck</option>
    </select>
    {platform === "windows-steam" ? <><p>Choose your Steam account and slot once above. Change that choice here when switching slots in-game. Temporary and backup files are not selectable saves.</p><code className="save-path">{windowsTemplate}</code><p><button onClick={() => { void copy(); }}>Copy location template</button></p></> : <p>Automatic discovery for this configuration is not verified. Optional local import can inspect compatible files, but does not establish platform support or the loaded in-game slot.</p>}
    <p>Steam Cloud is optional. This app reads local files and needs no Steam login or network connection.</p>
    {copyState === "copied" && <p role="status">Location template copied.</p>}
    {copyState === "failed" && <p role="alert">Clipboard unavailable. You can select the template text above.</p>}
    </div><ReferenceLinks /></div>
  </section>;
}
