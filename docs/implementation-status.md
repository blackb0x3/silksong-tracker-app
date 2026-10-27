# Completion tracker implementation history

This is historical implementation evidence. The original scope, counts, blockers
and test totals below describe 24 October 2026 and are not the current support
summary. Use [README](../README.md), [atlas audit](atlas-content-audit.md),
[world atlas](world-atlas.md), [scene maps](scene-maps.md) and
[guardrail status](repository-guardrails.md) for subsequent changes.

24 October 2026. The rich completion tracker is implemented using the working persisted-save reader. This is not a claim that the entire geographic map backlog is finished. `tasks/` remains local and excluded from commits.

## Implemented

- Original bounded save decoder, explicit remembered Windows Steam account/slot selection, stable-file acquisition, automatic saved-state refresh, stale/cache labels, generation isolation, duplicate suppression and rollback replacement. Save-reported schemas 1.0.29315 and 1.0.30000 are explicitly supported; other versions remain unsupported. The user's Windows app successfully reads their selected slot.
- Attributed local catalog: 1,488 records in 27 categories, 18 variant children, deduplicated goals and explicit alternatives. All C02–C16 families are represented with evidenced rule mappings or explicit unknown states. Original Rust projection covers boolean/threshold flags, tools, crests, wishes, relics, materium, mementos, journal thresholds, scene flags and visits. Quantities do not establish lifetime acquisition. All seven individual Mossberry locations have persistent acquisition mappings.
- Section/category navigation, multi-act and status filters, spoiler-safe search, cards and details, separate game completion, formatted resources/play time, active wishes, journal encounters/research, advisory missability, upgrades and mutually exclusive counting. MIT-authored acquisition hints are bundled for 1,214 records. Unknown requirements/locations are labelled.
- Bounded app-owned display preferences shared by progress/map, including spoilers, acts, categories, visited filter and viewport. Serialized frontend writes and backend locking protect atomic `.new`/`.bak` persistence. Corrupt/future files are preserved. Full reset removes app preferences/caches without touching saves or credentials.
- Room atlas: 565 measured scene bounds and 136 local placements; 57 placements link to 56 canonical items. All seven Mossberry positions are linked. Canonical scene visits share the snapshot; map-owned and revealed facts remain unknown. Search, pan/zoom, keyboard controls, reset, category bulk filtering, non-colour status symbols, shared details and progress-to-location navigation are implemented. One upstream out-of-bounds coordinate is omitted from plotting and documented.
- Isolated explicit binary/JSON inspection, bounded preview, clipboard/native new-file export, scoped reset, local platform help and optional allowlisted external references. No remote WebView receives IPC, no runtime content download occurs, and no account login is needed.

Evidence: [catalog](C01-completion-catalog.md), [atlas provenance](M01-room-atlas-provenance.md), [content measurements](Q02-content-measurements.md). Project code/original glyphs and attributed MIT factual content are bundled; reference game artwork is not imported.

## Remaining concrete gaps

The indispensable input for a geographic world map is a permitted set of **room outlines and scene-to-world transforms**. The requested th3r3dfox source was inspected directly: its map view pans raster art; scenes.json supplies normalized view anchors but no room-outline/scale transform registry. Those reference coordinates and raster assets are not cleared for redistribution under R02. The pinned MIT randomizer source supplies real scene dimensions and local item coordinates, enough for truthful room schematics but not the geographical placement of rooms. A grid of scenes must not be presented as Pharloom geography.

Consequently C01/C17–C20 and M01–M10 retain partial/map-specific acceptance; whole-world/independent region geometry visibility, world-state layers and explored-polygon clipping are not claimed complete. C22–C25 have measured partial placement coverage, with 79 unlinked records and no invented missing locations. A09 distinguishes visits from still-unknown map ownership/reveal. P05 supplies local guidance, act-specific acquisition alternatives and shared accessible details; unverified coordinates are labelled. P07 labels evidenced 0/1 modes; other numeric/dead-state encodings deliberately remain unknown. Q01–Q04 have implemented-slice evidence, not full-world/native-package certification.

Automatic active-slot detection A02–A04 and live position L01–L04 remain explicitly deferred. R01/O01–O03 remain retired. None was silently added to this MVP. No third-party permission messages were sent.

## Validation boundaries

Deterministic frontend/Rust checks cover schema validation, malformed input, quantities, acquisition/consumption, rollback, wrong generations, filters, alternatives, spoiler search, room coordinates, preferences and resets. Real saves/keychain entries were never mutated for testing. The standard complete gate includes lint, production build, frontend tests, Rust format, strict Clippy and Rust tests; the final full gate passes 74 frontend tests and 32 Rust tests.

An isolated browser smoke test uses synthetic mocked IPC with external requests blocked. It exercises the collected-Mossberry card, details and atlas marker, keyboard modal closing/focus, zoom/reset and 1100/640px layouts. This is web UI validation, not a new native E2E framework. Native package/E2E remains deferred to issue #6; installed package size and actual WebView startup/steady memory are unmeasured.

The reader waits 150ms between matching bounded reads and one second between completed cycles. The frontend reconciles full snapshots once per second. These are scheduler settings, not gameplay-to-save latency guarantees. No update is promised before Silksong writes its save.

## Atlas inventory follow-up

The earlier 136-coordinate/57-link limitation is superseded by the [complete pinned-source location audit](atlas-content-audit.md). The atlas now retains 3,217 guide locations, including the pinned source's full 3,216-record inventory and one legacy-only Crawbell point. There are 66 sourced types and 1,889 source placements linked to existing canonical progress entries. Item-type discovery uses whole/unlocked map coverage, independently of completion-card spoilers and checkbox selection. Existing exact geographic rendering, private locally extracted artwork, and saved map-piece reveal rules remain in use. Room-level hints and potential alternate-act locations are explicitly distinguished from exact live object positions.
