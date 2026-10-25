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
  return <section className="help-references instrument-panel" aria-labelledby="reference-heading">
    <h2 id="reference-heading" tabIndex={-1} className="instrument-heading"><span aria-hidden="true">02 / </span>About & references</h2>
    <h3>About the Pharloom atlas</h3>
    <p>This independent companion reads the selected persisted save. It updates when the game saves to disk; it does not identify the slot loaded in-game or track live movement.</p>
    <p>Collection records, factual map placements and reveal rules are bundled locally. The atlas displays geographic and individual-scene maps using locally prepared artwork. Approximate room-level locations are labelled; a location marker does not always establish current character presence or item acquisition. Current consumable quantities may decrease after use.</p>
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
    <p>Catalog facts and source code: Silksong Completionist, Br3zzly, Sai Kishore Komanduri and contributors (MIT). Scene-coordinate data: Timothy Marriott’s Silksong-Rando (MIT). Geographic placements, location inventory and map reveal rules: Albert (betorzdev), Pharloom Calculator (MIT). Application icon: Tabler needle-thread (MIT). Full license notices accompany the application. Hollow Knight: Silksong and its artwork belong to Team Cherry; privately prepared game artwork is not part of this repository’s MIT-licensed assets.</p>
    </div></div>
    {failed && <p role="alert">Could not open your browser. You can retry when a browser is available.</p>}
  </section>;
}
