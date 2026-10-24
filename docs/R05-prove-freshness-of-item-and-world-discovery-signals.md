# R05 — Freshness of item and discovery signals

Date: 24 October 2026. [Ticket](../tasks/00-research/R05-prove-freshness-of-item-and-world-discovery-signals.md).

## Current decision — user-approved personal MVP scope

The user accepts automatic refresh from persisted saves whenever Silksong writes them. There is no requirement to detect unsaved pickups or bound gameplay-to-save delay. **Save-time-only updates are sufficient for this MVP.** The previous no-go and live freshness targets below are retained as historical research, not current MVP acceptance gates.

The experiment uses read-only observation of a nominated test slot to establish a real write, decode valid before/after snapshots, and confirm a persisted item or discovery change. Directory notifications/polling trigger a stable read, validation and shared-state replacement. Duplicate events have no effect; partial reads retain the previous valid snapshot; rollback replaces persisted progress rather than accumulating it forever. Inventory quantities do not prove every acquisition/consumption between saves.

The revised [R05 ticket](../tasks/00-research/R05-prove-freshness-of-item-and-world-discovery-signals.md) tracks this verification. It can use a nominated test slot without waiting for R03, but that does not establish automatic loaded-slot selection. The initial scope change did not establish real-save compatibility. The live observations below now record repeated decoded snapshots and user validation of a detailed summary; store/executable-build identification and production watcher implementation remain outstanding. No process-memory access or hooks are needed to test this approach. Optional live position remains separate.

## Live observation — first persisted snapshot (24 October 2026)

The user nominated new-game slot 2 on the same Windows machine. A read-only WSL observer polls the two discovered candidate locations once per second, reads only user2.dat, and requires two identical bounded reads 150 ms apart before decoding. Raw save data stays in memory; the [sanitized observation transcript](R05/live-observation.jsonl) contains only allowlisted metadata and approximate user-message checkpoints.

At 16:00:46.995 UTC, a previously absent slot-2 file was observed and decoded successfully: 55,026 encoded bytes, save-reported version 1.0.30000, expected playerData/sceneData object containers, and five entries in scenesVisited. The user reported resting at a bench at approximately 16:01:01.873 UTC (message receipt). This is consistent with a save near the reported bench rest, but chat timing does not establish precise latency or causation.

This is the first real-save envelope/JSON decoding observation for this experiment. It is a baseline, not yet a before/after item or exploration change. Store and executable build remain unverified; the version above comes from the save. Slot identity is user-nominated, not automatically detected. Observation remains in progress; no production parser or support claim is established by this single snapshot.

### Subsequent changed save

At 16:03:31.048 UTC the observer decoded a changed slot-2 snapshot (56,754 encoded bytes). Compared with the baseline, one allowlisted summary field and seven top-level boolean fields changed; scenesVisited grew from five to six entries and sceneData changed. Tools and Collectables containers were unchanged. At approximately 16:04:06.228 UTC the user reported defeating Moss Mother and speaking to the Chapel Maid. This establishes a subsequent readable persisted state change during the reported play sequence, not which action triggered the save or which boolean represents the boss/conversation. The observer retains raw before/after data only in memory; the transcript records safe aggregates. At this observation stage individual item mappings and acquisition changes were unverified; the later on-demand summary and user validation below add snapshot-level semantic evidence.

### User validation of the decoded gameplay summary

The user explicitly confirmed that the detailed slot-2 report was factually correct with no inconsistencies. The inspected snapshot included character/resource state, Hunter crest, two Mossberries, one Rosary_Set_Frayed entry, an accepted Citadel Seeker quest, Moss Mother defeated, four enemy kill records, six visited scenes, and saved bench state. The user also confirmed the report containing the Steel Soul interpretation of permadeathMode 1. Detailed save contents were shown on request in chat, not copied into a fixture or raw-save artifact. The transcript records the confirmation without the payload.

This is user-validated semantic evidence for the inspected early-game snapshot, beyond a successful JSON decode. It supports using persisted data for the personal MVP. It does not resolve fields explicitly presented as uncertain (NPC stage integers, scene mutators, defaults or the broken-spool flag), nor prove all game versions/stores. The two collectible entries were present in the inspected snapshot; no collectible-container change was observed between the recorded snapshots, so this is not proof of a captured pickup transition.

Remaining R05 work: controlled synthetic partial-read/rollback checks, a measured disk-change-to-observer timeline, and identification of the store/executable build. Automatic loaded-slot detection remains separate. User confirmation does not retroactively establish timing or trigger attribution.

### Observed save replacement pattern

The later [R03 Process Monitor trace](R03-prove-active-in-game-slot-identification.md) recorded writing user2.dat.new, renaming the previous user2.dat to user2.dat.bak1, and renaming the new file into user2.dat. This supports directory-level change observation with reopening and stable validation of the canonical slot path. Ignore backup/temp files as independent profiles, and handle temporary absence/replacement. Only the observed run is evidenced; no universal atomic-write guarantee is inferred.

## Persisted MVP verification completed — 24 October 2026

The user identified the observed installation as Windows Steam. The save reports version 1.0.30000; the executable build was not independently identified. This supports the nominated personal-MVP layout/version only, not all platforms or future versions. Temporary live observers are stopped.

`node --test docs/R05/verify.mjs` passes four original deterministic checks: duplicate suppression, consumption and room replacement, rollback, missing/partial/corrupt reads retaining previous good state, selection-generation cancellation, and canonical-path reopening after `.new` replacement. A same-length byte change is detected. The temporary filesystem replacement-to-read measurement was 0.392 ms on this WSL host (one sample, immediate test reads); it is not a game-to-save measurement or production refresh percentile.

Production handoff: poll the selected canonical path every second; reopen for two bounded identical reads separated by 150 ms, validate the whole payload, then replace state atomically. Retry at the next poll on transient failure, retain previous good data with stale health, never infer active-slot identity, and suppress unchanged content independently of timestamps. Production integration tests must verify that policy rather than import this research model. Expected scheduling delay is up to one polling interval plus stable-read delay and processing; no measured production latency claim is made.

The observed real before/after visited-scene count plus user-validated summary establishes persisted feasibility. Exact pickup transitions, live event timing, independent executable identity and other platforms remain outside this narrow evidence claim. R05 is complete for this scoped decision; production correctness belongs to A06/A08/A09/A11.

## Historical research — superseded live freshness requirement

Everything below describes the earlier stricter scope. Synthetic transcripts under R05 remain illustrative live-signal oracles, not persisted-MVP acceptance tests.

## Decision and dependency gate

**No-go; blocked on runtime evidence.** R03 concluded no-go for active-session ownership and R04 proved only a synthetic persisted envelope. Their supported-runtime dependencies have not passed. No live experiment or implementation was started. A08/A09 and live-position claims remain blocked. This report completes the available dependency assessment and specifies the missing experiment; it does not mark measured freshness acceptance as passed.

## Evidence and method

Sources: [R03](R03-prove-active-in-game-slot-identification.md), [R04](R04-establish-save-decoding-and-version-boundaries.md), and the already inspected [autosplitter README](https://github.com/AlexKnauth/silksong-autosplit-wasm/blob/c96f2e1c1f3c992fba239eee1e7d3128fe1ed187/README.md) plus `src/silksong_memory.rs` / `src/splits.rs` at that revision. It has player-field and collectible/tool reads, suggesting candidate live signals. Its README cautions that completion percent may update only at a save point or inventory opening. A memory read therefore does not by itself prove every field is fresh.

No new game execution, hook, watcher or modification was performed. Environment remains the WSL2 research host; tested game/store/build: **none**. Findings below distinguish logical constraints, candidate evidence and proposed targets.

## Required signal distinctions

| Fact | Persisted snapshot limitation | Candidate session signal and missing proof |
| --- | --- | --- |
| Pickup | May be absent until next save; quantity delta also reflects spending/consumption | Acquisition flag/event or coherent inventory transition; prove semantic identity, session and update time |
| Consumption | Current quantity is not lifetime acquisition | Quantity transition separate from acquisition history; prove repeated pickup/consume sequence |
| Room visit | scenesVisited candidate may persist later | Scene entry or visit state, with confirmed session; prove visit timing and transitions |
| Map purchase | Not implied by room entry | Explicit purchase/unlock flag; prove it separately from possession or reveal |
| Map reveal | Neither room visit nor purchase necessarily defines explored geometry | Evidenced revealed room/area flags; no invented sub-room precision |

If an event occurs at time E and disk first changes at S, a filesystem observer cannot detect that event from disk before S. With no upper bound on S−E there is no finite live freshness guarantee. Polling the same unchanged file more frequently cannot repair that limitation. Save-time-only updates are **not accepted** as fulfillment of unsaved pickup/discovery requirements.

## Proposed measurable targets

These are design targets, not user-approved performance guarantees or measurements. Evaluate each fact type separately for every supported platform/store/build:

- Event-to-shared-snapshot latency: p95 ≤ 1 second, maximum ≤ 2 seconds during healthy observation; include render-visible latency separately, target maximum ≤ 2.5 seconds.
- Candidate polling interval ≤ 250 ms if polling is selected, with CPU/memory measurements; prefer reliable session events when available. Interval alone is not a latency measurement.
- Session invalidation on menu/switch or unreadable ownership: ≤ 1 second; never apply an event after identity is uncertain.
- Signal failure visibly reported within 2 seconds. Recovery requires a fresh coherent state, not replaying stale cross-session events.
- Zero duplicate acquisition updates and zero cross-session updates in the controlled scenarios; report sample count, misses and worst case, not only averages.

Use at least 30 independently observed transitions per fact/platform/build for an initial distribution; preserve monotonic ground-truth, observation, shared-snapshot and visible-update timestamps and clock resolution. If observation cannot see unsaved transitions, outcome is no-go regardless of target numbers. Do not fabricate a percentile from synthetic timestamps.

## Deterministic transcripts

[scenarios.json](R05/scenarios.json) defines six original oracle transcripts: unsaved pickup plus duplicate, consumption, visit/purchase/reveal, death/reload, slot switch and signal loss. Numeric times are illustrative test inputs, **not measurements**. They specify independent session generations and expected rollback/deduplication behavior. JSON syntax and monotonic timestamps were checked locally. No detector has been validated by these transcripts.

## Measurement/support matrix

| Platform / store | Runtime mechanism proven | Latency / samples | Outcome |
| --- | --- | --- | --- |
| Windows native Steam / other standalone | None; memory reader candidate | Not measured / 0 | Blocked |
| Windows Microsoft Store | None | Not measured / 0 | Blocked |
| macOS, each architecture | None | Not measured / 0 | Blocked |
| Linux native | None | Not measured / 0 | Blocked |
| Proton / Steam Deck | None | Not measured / 0 | Blocked |

## Handoff and verification

First reopen R03 with confirmed loaded-slot/profile identity and R04 with a versioned disposable-profile specimen. Then run the transcript scenarios against independently observed gameplay, holding off saving long enough to discriminate live from persisted-only behavior. Measure pickup and consumption separately; measure visits, purchases and reveal separately. Verify death/reload rollback, repeated events, attach while running, disconnect and cross-slot isolation. Record exact source/adapter revision and permissions. No production memory reader or mod is selected by this report.

Changed files: report, synthetic transcripts and ticket. JSON checks passed. App/platform tests do not establish the missing runtime evidence; no native framework or test gate was added.
