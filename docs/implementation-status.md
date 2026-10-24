# Persisted tracker implementation status

24 October 2026. This is an implementation/coverage report, not a release or full-product completion claim. The user authorized sequential ticket work and regular commits after the research push. `tasks/` remains local and excluded from commits; research links to those tickets resolve in that working copy only.

## Completed and adapted scope

- F01–F04: original canonical content schema, validated saved-progress IPC, one backend state owner/shared frontend subscription, remembered preferences and isolated normalized profile caches. Missing values stay unknown; cached data is labelled separately. One OS-backed storage lease prevents concurrent app instances racing preference/cache staging files.
- A01/A12: bounded native Windows Steam discovery and explicit account/slot selection, restored across launches with change/forget controls. No timestamp, read-order or menu inference selects a slot.
- A05–A07: original bounded decoder for the observed envelope/save-reported version 1.0.30000; singleton polling, canonical-path reopening, matching reads, stale retention, generation cancellation, duplicate suppression and whole-snapshot replacement. Raw visited scene IDs remain separate from canonical room identities. Other formats/versions are explicitly unsupported.
- C21: all 49 screenshot taxonomy labels in seven groups, stable crosswalk IDs, coverage owners, preserved truncation and separate reference location counts. No map artwork, coordinates or completion weights were imported.
- D01–D05/D07: isolated explicit binary/JSON inspection, offline platform help, bounded raw preview, user-invoked clipboard/native JSON export, and scoped confirmed reset of app-owned data. Export creates a new `.json` outside the known game directory and never overwrites an existing file. Reset is bound to the generation shown when confirmation opens.
- R05: persisted-MVP research completed with four deterministic robustness checks. Earlier live-event freshness targets do not gate this adaptation.

The app now displays saved Rosaries, Shell Shards, play time, save-reported completion and known visited-scene record count. It does not claim complete collectible tracking, canonical map exploration, active in-game slot identity or live position.

## Remaining ticket disposition

All 82 local ticket files were reviewed: **21 complete (including five research decisions), seven partial, 43 blocked, seven deferred and four retired**. A completed negative research decision is not positive integration evidence.

| Tickets | Disposition and concrete missing input |
| --- | --- |
| A08 | Blocked: [collectible structural evidence](A08-current-evidence.md) exists, but persisted acquisition/history semantics are not established. Current amounts cannot become lifetime or per-location completion. |
| A09 | Partial: raw scene visits refresh; canonical room/region ownership and reveal mappings plus geometry are unavailable. |
| A10/A11 | Partial: status, retry, rollback and generation replacement are implemented/tested; complete mapped collectible/map acceptance awaits A08/A09. |
| C01 | Blocked: R02 has not cleared reference geometry/datasets, and no independently measured permitted one-room/one-item placement slice exists. A synthetic map is not actual Pharloom. |
| C02–C20, C22–C25 | Blocked: permitted family catalogs, canonical room/region mappings, coordinates and per-entry field semantics remain unavailable; screenshot/reference totals do not supply them. |
| P01, P03–P07 | Blocked on the representative content/progress slice and applicable field evidence; no synthetic catalog is presented as game content. |
| P02 | Partial: saved summary is displayed; full category/coverage and exclusive-alternative integration awaits P01/content. |
| M01–M10 | Blocked on permitted accurate geometry, canonical placements, room mappings and exploration predicates. Whole-world/region/explored clipping is not implemented. |
| D06 | Blocked on P05's local item guidance/reference surface. D02's platform help works offline already. |
| Q01 | Blocked: no complete collectible/cards/map slice exists to verify end to end. |
| Q02–Q04 | Partial: current static/runtime boundaries, bundle baseline, available-control tests and honest support inventory are recorded; full content budgets, desktop review and map coverage cannot pass yet. |
| A02–A04, L01–L04 | Deferred: automatic active-slot detection and optional live position are outside the remembered-slot MVP. |
| R01, O01–O03 | Retired scope records, unchanged. |

The next input that unblocks the combined tracker/map is one permitted, accurately measured room/region geometry slice with a known collectible location and an evidenced save-field mapping. Broader data should then expand in the existing bounded family/region tickets. No third-party permission messages were sent.

## Verification and limits

`npm run check` passes: ESLint, production frontend build, **51 frontend tests**, Rust formatting, strict Clippy and **18 Rust tests**. `npm audit --audit-level=high` reports no vulnerabilities. The separate R04 research suite has 21 passing tests; R05 has four. Tests use original synthetic bytes, mocked IPC and app-owned temporary directories, never real saves or user keychain entries.

A read-only reviewer found three issues during implementation: a reset could follow a newly changed selection, an empty/short partial read was misclassified as unsupported, and multiple instances could race staging files. All were corrected with regressions and a lifetime-held OS file lock. Review reported no remaining blocking findings. This does not replace native desktop testing.

The final verification host is Linux/WSL with Node 24 and Rust. Native Windows save integration, macOS behavior, native dialog execution and installed-package behavior have not been exercised. Discovery deliberately reports non-Windows platforms as unsupported. The user's earlier Windows Steam save observations establish schema evidence, not a native execution test of the new app or independent executable-build certification. Native package/E2E testing remains deferred to issue #6; no new native framework was introduced.

Polling reopens the selected path, waits 150 ms between bounded reads, and waits one second between completed cycles. The frontend also polls full snapshots once per second, repairing missed revisions. These are scheduling choices, not measured game-to-save or production p95 latency guarantees. No update is promised before the game persists it.

## Current size/offline baseline

Production web assets after the checked build (bytes; gzip calculated with Python gzip level 9, mtime 0):

| Asset | Raw bytes | Gzip bytes |
| --- | ---: | ---: |
| JavaScript | 325,633 | 98,091 |
| CSS | 1,061 | 595 |
| HTML | 565 | 339 |
| Local icon SVG | 677 | 390 |

This is the current frontend baseline, not installed desktop package size or the future full map/catalog budget. Native cold/warm loading, steady/peak memory and complete-content package measurements remain unmeasured. The implementation has no runtime remote content loader or first-run content download; its operations are local IPC, local files and explicit clipboard/dialog actions. No map assets were added merely to fill the missing content slice.
