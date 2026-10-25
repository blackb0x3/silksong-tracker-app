# Collectible detail coverage and integration

The tracker now resolves acquisition knowledge independently of a saved-completion link. A full Atlas dialog combines occurrence facts, shared resource/item-family facts and any linked canonical guide. Tracking support is reported separately. Compact callouts stay brief; the complete sections and provenance live in the full dialog.

Progress also exposes **Item reference**, a searchable offline directory of 47 reviewed inventory families. It includes knowledge-only items without inventing completion goals. The existing Reveal uncollected names preference gates the directory and its accessible text. Map details continue to use Atlas discovery rules rather than applying the Progress gate again.

## Coverage and limits

- All 1,488 canonical IDs have an explicit guide/disposition. This includes context, world interactions and seven non-acquisition records (statistics and starting tiers); it is not 1,488 unique collectible objects.
- All 881 collectible/resource occurrences have sourced acquisition actions or alternative methods and occurrence locations. There are 163 structured methods, 36 reviewed quest actions, 485 resource interactions and 197 basic pickup/location guides. The latter are partial information, not verified approach routes.
- Nine reviewed reward occurrences now link to their existing item goals. The remaining 524 unlinked collectible occurrences still display instructions without pretending the save proves collection.
- The data contains 73 reusable families: 47 inventory references and 26 resource/quest helpers. Helper families do not appear as inventory items.
- Unknown routes, barriers, quantities, repeatability and requirements remain explicit. The 2,336 noncollectible map-context markers are a separate coverage scope; this change does not claim that all of them now have detailed descriptions.

`scripts/__tests__/collectible-completeness.test.mjs` checks the entire collectible denominator independently of optional completion links, verifies source-backed action/location blocks, rejects placeholder guides, checks every canonical ID exactly once and retains the reconciled inventory-family scope. Schema/import tests separately reject invalid identities and sources. These are minimum useful-information gates, not a claim of complete walkthrough knowledge.

## UI and integration checks

Focused regression tests cover linked/unlinked details, unknown save states, source disclosures, new use/reward/repeatability sections, spoiler concealment, stable inventory search focus, modal close/focus restoration and map navigation. Existing Atlas tests cover discovery, filtering and fullscreen details.

Production browser checks use synthetic IPC and block external requests. The item reference was checked in both themes at 1440 and 640 pixels; Plasmium Gland shows its independently researched acquisition requirements. An unlinked loose-Rosary marker opens full guidance while retaining an unsupported-tracking label. Opening the accessible marker list exposed a palette overflow issue: the palette is now constrained and scrolls within the map stage, so it cannot cover list buttons below the canvas.

Local browser evidence: `/tmp/silksong-research/collectible-details/` and `/tmp/silksong-research/browser/check-collectible-details.mjs`. Native WebView visual checks were not performed for this integration.

## Runtime cost

Final integrated validation passed: 227 tests across 58 frontend/importer suites, 42 Rust tests, ESLint, production frontend build, version consistency, Rust formatting and Clippy with warnings denied. The first combined run exposed two test-fixture assumptions (old exact unsupported-tracking text and a reduced atlas missing guidance identities); those fixtures were corrected and the complete suite rerun successfully.

The final knowledge pack is 1,587,546 bytes raw and 72,031 bytes gzip. The production application chunk is approximately 3.93 MB raw / 426 KB gzip; the lightweight splash entry remains approximately 5.1 KB raw / 2.35 KB gzip. Guidance remains eagerly validated behind the existing startup gate, with no runtime fetch.

The documented Node benchmark for catalog, base atlas and guidance together measured 52.45 ms cold, 21.55 ms warm and approximately 5.29 MB retained heap. These are local microbenchmarks, not native launch measurements. See `collectible-knowledge-model.md` for reproduction and scope.
