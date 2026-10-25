import { HeaderActions } from "./PageHeader";
import "../HelpPanels.css";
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
  return <section className="help-page" aria-label="Help and references">
    <HeaderActions><nav className="help-header-navigation instrument-panel" aria-label="Help topics"><span className="instrument-badge">Offline guide</span><p>Jump to a topic</p><div><a href="#save-help-heading">Using the tracker</a><a href="#save-platform-heading">Save location & platform</a><a href="#save-privacy-heading">Data & privacy</a><a href="#reference-heading">About & references</a></div></nav></HeaderActions>
    <div className="help-layout"><section className="help-instructions instrument-panel" aria-labelledby="save-help-heading">
    <h2 id="save-help-heading" tabIndex={-1} className="instrument-heading"><span aria-hidden="true">01 / </span>Help & instructions</h2>
    <h3>Automatic saved-progress tracker</h3>
    <p>Choose your Steam account and save slot through <strong>Save settings</strong> in the bottom status strip. The tracker remembers your choice and reads changes after Silksong writes them to disk.</p>
    <ol className="help-steps">
      <li><strong>Progress</strong><span>Browse saved collection goals, wishes and journal records. Search and filter without changing your game save.</span></li>
      <li><strong>Atlas</strong><span>Explore the full Pharloom map or individual scenes. Whole map shows supported geography; Unlocked sections uses saved map purchases and reveal records.</span></li>
      <li><strong>Location details</strong><span>Select any icon to read its location information. Linked items also show supported saved status and acquisition guidance.</span></li>
    </ol>
    <h3>Custom data & file inspection</h3>
    <p>Use Save data to inspect the tracked save or explicitly import a compatible file. Inspection is read-only, stays separate from tracking, and can be copied or exported only when you request it.</p>
    <h3 id="save-platform-heading" tabIndex={-1}>Platform and store</h3>
    <label htmlFor="save-platform">Platform and store</label>{" "}
    <select id="save-platform" value={platform} onChange={event => { setPlatform(event.target.value); setCopyState("idle"); }}>
      <option value="windows-steam">Windows Steam</option><option value="windows-other">Other Windows stores</option>
      <option value="macos">macOS</option><option value="linux">Linux / Proton / Steam Deck</option>
    </select>
    {platform === "windows-steam" ? <><p>Use Save settings to change the remembered account and slot when switching slots in-game. The tracker does not detect the loaded in-game slot. Temporary and backup files are not selectable saves.</p><code className="save-path">{windowsTemplate}</code><p><button onClick={() => { void copy(); }}>Copy location template</button></p></> : <p>Automatic discovery for this configuration is not verified. Optional local import can inspect compatible files, but does not establish platform support or the loaded in-game slot.</p>}
    <h3 id="save-privacy-heading" tabIndex={-1}>Data integrity & privacy</h3>
    <p>Steam Cloud is optional. This app reads local files and needs no Steam login or network connection. Game saves are never modified. App reset affects only the explicitly selected inspection, cache or preferences.</p>
    <p>Unknown means the save does not establish a fact; it is not the same as missing. Cached or stale progress is labelled. A successful read time is not the time the game last saved, and unsaved gameplay changes are not promised.</p>
    {copyState === "copied" && <p role="status">Location template copied.</p>}
    {copyState === "failed" && <p role="alert">Clipboard unavailable. You can select the template text above.</p>}
    </section><ReferenceLinks /></div>
  </section>;
}
