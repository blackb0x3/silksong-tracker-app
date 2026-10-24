import { useState } from "react";
import { openReference } from "../lib/ipc";

type ReferenceId = "project" | "issues" | "wiki" | "catalog";
export function ReferenceLinks() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const open = async (id: ReferenceId) => {
    setPending(true); setFailed(false);
    try { await openReference(id); }
    catch { setFailed(true); }
    finally { setPending(false); }
  };
  return <section aria-labelledby="reference-heading">
    <h2 id="reference-heading">About and references</h2>
    <p>This independent companion reads the selected persisted save. It updates when the game saves to disk; it does not identify the slot loaded in-game or track live movement.</p>
    <p>Collection records and scene diagrams are bundled locally. Unknown means the saved evidence does not establish a state. Current consumable quantities may decrease after use. Room diagrams show scene bounds and measured coordinates, not a geographical map or platform outlines.</p>
    <div className="help-reference-grid"><div>
    <h3>Project</h3>
    <p>Source and issue reporting for this application. Access to the GitHub repository may require signing in with an authorized account.</p>
    <p><button disabled={pending} onClick={() => { void open("project"); }}>Open project on GitHub</button>{" "}<button disabled={pending} onClick={() => { void open("issues"); }}>Open project issues</button></p>
    </div><div>
    <h3>External references</h3>
    <p>These independent resources are optional and may contain spoilers. They are not this application’s support channels. Buttons open your system browser; the tracker remains usable offline.</p>
    <p><button disabled={pending} onClick={() => { void open("wiki"); }}>Open Silksong wiki</button>{" "}<button disabled={pending} onClick={() => { void open("catalog"); }}>Open catalog source</button></p>
    </div><div>
    <h3>Credits</h3>
    <p>Catalog facts and original source code: Silksong Completionist, Br3zzly, Sai Kishore Komanduri and contributors (MIT). Scene-coordinate data: Timothy Marriott’s Silksong-Rando (MIT). Application icon: Tabler needle-thread (MIT). Full license notices are included with the application’s third-party notices. Hollow Knight: Silksong belongs to Team Cherry.</p>
    </div></div>
    {failed && <p role="alert">Could not open your browser. You can retry when a browser is available.</p>}
  </section>;
}
