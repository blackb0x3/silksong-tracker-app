# R06 — Save-dependent reference tracker behavior

Date: 24 October 2026. [Ticket](../tasks/00-research/R06-verify-save-dependent-tracker-behavior.md).

## Decision

**Complete for synthetic reference-browser inspection.** Successful/failed import, acquired/missing rendering, act/spoiler combinations, populated marker details, search, raw JSON controls, journal counters, reload and reset were exercised. This closes the initial empty-state audit gap within the fixture boundary. It does not prove real-game decoding, automatic updates, actual map coordinate correctness or permission to reuse assets.

R04 supplies an explicit JSON candidate contract; its unverified real-game binary support is not required to exercise the reference's JSON import. No live-game dependency was bypassed or declared supported.

## Sources, fixture and environment

- Live site: [Silksong Tracker](https://th3r3dfox.github.io/silksong-tracker/), observed script `/silksong-tracker/assets/index-B8E0b4iD.js`. Deployment is mutable; no claim it exactly equals the source revision below.
- Source cross-check: [tracker](https://github.com/th3r3dfox/silksong-tracker/tree/3a2e568020cc19ee02cb85a7a0c72089b8f96f5f), specifically `src/save-parser.ts`, `src/save-data.ts`, `src/tabs/raw-save.ts` and `src/components/acts-dropdown.ts`. Source expectations were verified in the browser where claimed below.
- [Synthetic fixture](../src/__tests__/fixtures/research/reference-ui.json): original project-authored values and schema-shaped empty containers; no real save, player ID or path. Field names use R04 candidates. The journal test uses the reference association MossBone Crawler → Mossgrub as one research fact; no catalog/descriptions/coordinates copied. Compact JSON.stringify serialization SHA-256: `f781882cabf306ad9a68f25340f4b668d68a5efdff88b7b5ea355762f1c0d8bd`.
- Host Ubuntu 24.04 / Linux WSL2; Node v24.18.0; Chromium 156.0.8078.4 through isolated Playwright. Game/store/build tested: **none**. Browser context was disposable; clipboard access was confined to its synthetic content. No personal saves uploaded or modified.

## Observed results

[Machine-readable observations](R06/observations.json) record the final run; all 16 requested act-mask/spoiler combinations and subsequent workflows completed without an interaction error.

| Workflow | Before / action / observed result | Coverage destination |
| --- | --- | --- |
| Successful JSON import | Empty summary 0%, 0h 00m, 0, 0 → 12%, 1h 1m, 123, 45; Normal banner appears | P02, D01; new D07 |
| Acquired/missing | Simple Key #1 changes from locked to done; missing-only removes it and retains Simple Key #2 | P01, P03, C06 |
| Spoilers | Missing key class changes locked → unlocked when spoilers enabled; acquired status remains a separate fact | P04 |
| Acts | All seven nonempty subsets exercised with spoilers off/on. Clearing all acts reselects Act I | P03 |
| Populated map | 371 marker elements with this fixture/filter state; not a game-total assertion | M03 |
| Successful search | Simple Key produces four results and four marker elements | M05 |
| Marker details | First searched marker opens a Simple Key detail overlay with a wiki link; closes via its visible close control | P05, M03, D06 |
| Raw Copy | Clipboard JSON deep-equals the input fixture | D03, D04 |
| Download JSON | Download named silksong-save.json deep-equals the input fixture | D04 |
| Failed imports | Malformed JSON, schema-invalid `{}` and arbitrary bytes named `.dat` reopen upload UI and preserve prior valid summary/key/journal state | D01, D07 |
| Journal partial state | Mossgrub displays 0/25 before import, 1/25 after import; preliminary inspection showed accepted class for partial progress | C16 |
| Reload | Imported progress disappears, summary resets to zero, Normal banner disappears, journal returns to 0/25 | F04 must decide desired local persistence; reference does not retain loaded save in this run |
| Game mode | Changing synthetic permadeathMode from 0 to 1 yields Steel Soul banner | New P07; other encodings not browser-tested |
| Reset | One click immediately clears summary/banner/journal; zero native confirmation dialogs and no intervening DOM confirmation before clearing | D05; do not infer permission to reset game data |

Rendered progress card counts by selected acts were: I 976, II 202, III 129, I+II 1178, I+III 1105, II+III 331, all 1307. Counts did not change when toggling spoilers, while lock classes did. These are observed DOM counts for this deployment and fixture, not unique item counts or authoritative requirements. Requested empty subset resolves to I; the transcript records both request and actual selection.

No further user controls appeared beyond the observed mode indicator and populated existing views during this bounded run. The site's JSON importer was not advertised by the original user*.dat guidance; it merits a separate ticket. Existing cards/map/search/export already have owners, so those findings update existing coverage rather than duplicate implementation tickets.

## Reproduction

[inspect-reference.mjs](R06/inspect-reference.mjs) automates this public reference inspection. Install Playwright in a temporary directory outside the repository and its matching Chromium; pass the absolute Playwright package directory:

```sh
node docs/R06/inspect-reference.mjs /absolute/temporary/node_modules/playwright
```

The script creates a fresh browser context, reads only the committed synthetic fixture, imports it through the picker, performs the matrix and workflows, and writes observations.json. It intentionally records interaction failures instead of declaring success: inspect the output for `interaction-failed` and verify all expected rows. This is a research reproduction tool, not a native app E2E test or CI gate. It uses a live site and can change with that site's deployment.

On this host, Chromium initially lacked libnspr4/libnss3. Ubuntu packages were downloaded and extracted under `/tmp/silksong-research/browser/libs`; the run supplied that directory via LD_LIBRARY_PATH. No system package or repository dependency was installed. Playwright/browser downloads remained outside the repository. Initial selector mistakes were corrected before the final recorded run; they were automation errors, not reported site failures.

## Limits and handoff

The fixture is deliberately incomplete as a game save, yet accepted by the reference schema. Do not use its successful import to infer that all missing facts are false. Binary `.dat` success, exact game completion math, every journal threshold, all mode encodings, real-world marker coordinates, download behavior in other browsers and all preference persistence combinations remain unverified. Copy/export equality applies to synthetic JSON only. The reference editor loaded successfully with network available; that does not establish offline compatibility for this app.

[INVENTORY.md](../tasks/INVENTORY.md) records this follow-up and new P07/D07 destinations. Reference immediate reset, missing-as-locked presentation and network-dependent components are observations, not mandates to copy. Preserve the product's offline runtime, shared-session and unknown-state contracts.

Changed files: report, reproduction script, observations, shared fixture, R06 ticket, inventory, backlog index and two new implementation tickets. Validation: browser workflows above, JSON parsing and repository lint. No production application/game integration changed.
