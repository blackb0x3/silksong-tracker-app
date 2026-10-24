# R03 — Active in-game slot identification

Date: 24 October 2026. [Ticket](../tasks/00-research/R03-prove-active-in-game-slot-identification.md).

## Decision

**No-go for production automatic loaded-slot detection.** Source research identifies promising mechanisms, but no tested platform/game/store combination establishes a coherent loaded slot plus account/profile identity. R03 is complete as the ticket's explicitly allowed no-go decision; A01–A04 and automatic-session integration remain blocked. This does not establish that detection is impossible.

## Live follow-up — slot-2 reload on 24 October 2026

The user confirmed the account directory is their Steam user ID and nominated slot 2. They saved and quit, reported the main menu, then loaded slot 2 and reported control returned. Personal paths/account identifiers are not included in the [sanitized session transcript](R03/live-session-observation.jsonl).

A separate read-only observer began at 16:19:16.616 UTC while the user reported the main menu. It polled save-slot file size/modification metadata and new Unity Player.log bytes every 500 ms. The user reported slot 2 loaded at approximately 16:19:59.475 UTC. During this interval, neither slot 1 nor slot 2 produced an observed save metadata change; the existing slot-2 content observer also recorded no new decoded content. The last decoded slot-2 change was at 16:18:14.195 UTC, around the preceding save-and-quit sequence.

The Unity log appended menu, audio and asset-unloading diagnostics. No slot reference was found in the appended lines. Lines classified as containing “load” were generic loaded-object counts in asset-management diagnostics, **not evidence of successful save loading**. This pass therefore could not identify slot 2 independently from the user's checkpoint.

This supplies a real counterexample to relying on a write notification for immediate load detection on this installation: a user-confirmed reload occurred without an observed save-file write. It does not prove that all other signals are unavailable. The experiment did not observe file-read operations, attach a memory reader or inject hooks. A later file-read trace would need to distinguish menu previews from actual loads; a runtime identity read would need a separately explained experiment. Store family is now user-confirmed Steam; save-reported version is 1.0.30000, executable build remains independently unverified. Earlier source-only findings below describe the initial investigation.

## File-read trace follow-up — Process Monitor

The user ran Microsoft-signed Process Monitor with administrator approval, filtering to the game process and its save-profile directory. Capture covered their reported save/quit, menu/slot-screen wait and slot-2 load; the user then stopped capture and exported the displayed events. The [sanitized summary](R03/procmon-slot-load-summary.json) preserves operation counts, source digest and slot data operations. The raw CSV remains outside the repository; personal paths/account IDs were not copied into research artifacts.

The export has 171 rows, all attributed to Hollow Knight Silksong.exe, and only two ReadFile operations:

| Exported local time | File | Successful read |
| --- | --- | --- |
| 17:26:49.1482877 | user1.dat | Offset 0, 387,398 bytes |
| 17:26:49.1492975 | user2.dat | Offset 0, 56,710 bytes |

Both slots were read roughly one millisecond apart during the menu sequence. No additional slot-2 read appears for the subsequent user-reported load. The independent log observer recorded later menu/asset activity around 16:27:40–16:27:44 UTC. The CSV contains time of day only and no explicit stage markers; clock alignment is approximate. The last matching CSV event is not itself proof of when capture stopped. We rely on the user's report that capture continued through loading, and cannot independently rule out filtering/capture gaps from this CSV alone.

Result: this run does not support treating a read, or the most recently read slot, as proof of the active slot. Cached menu data is a plausible explanation for no separate load-time read, **not an established implementation fact**. Testing another slot or a cold launch could challenge that hypothesis, but successful load confirmation and observer startup while already playing remain unresolved. No process-memory reading or game injection was used. Administrative tracing was a research tool, not a new app privilege/signing requirement.

The same trace supplies useful save-write evidence: a successful 56,710-byte write to user2.dat.new; successful rename of user2.dat to user2.dat.bak1; successful rename of user2.dat.new to user2.dat; then a 57,344-byte WriteFile record on the resulting name. Do not equate that latter I/O length with logical save length. A production watcher must tolerate replacement/rename and backups, reacquire the canonical path and validate a stable snapshot, rather than hold a stale file handle. This observed sequence does not establish universal crash-atomicity or all platforms' save behavior.

## Method and environment

Read public source, examined candidate process-state signals and constructed indistinguishable filesystem histories. Host: Linux `6.18.54.1-microsoft-standard-WSL2`; Node `v24.18.0`. No game build, controlled session or sanitized runtime trace was supplied or exercised. No personal save directories were searched. No game process was attached, modified or injected into; no permissions were elevated.

Primary evidence: [silksong-autosplit-wasm](https://github.com/AlexKnauth/silksong-autosplit-wasm/tree/c96f2e1c1f3c992fba239eee1e7d3128fe1ed187), revision `c96f2e1c1f3c992fba239eee1e7d3128fe1ed187`, especially `src/silksong_memory.rs`, `src/lib.rs` and README. Source inspected on the report date. It reads GameManager state and player fields through process memory, with menu-state version branches. Its four menu-slot state pointers are not proof of the identity of the currently loaded save. Searches for profile/slot/state in the inspected Rust sources did not establish a loaded-slot/account binding.

## Mechanisms and limits

| Mechanism | Permissions / modifications | Evidence and limitation | Decision |
| --- | --- | --- | --- |
| File modification times / newest save | Read save directory; no game modification | A load without saving need not change disk; inactive/cloud-touched saves may be newer | Reject as active-slot evidence |
| Save watcher / snapshot decoding | Read files; no modification | Observes persisted writes, not which menu action completed; multiple profiles and backups ambiguous | Candidate discovery only, never confirmation |
| Process presence | Process enumeration; no modification | Proves process exists, not menu/playing state or slot | Insufficient |
| Game logs | Read logs; no modification | No versioned load-completion + profile/slot log contract established | Unproven; do not parse guessed strings |
| Read-only memory adapter | OS process-read permission; no injection required by candidate design | Autosplitter provides lifecycle/player-field precedents, but no demonstrated loaded-slot/account correlation or late-attach proof here | Further isolated experiment required; not an approved production design |
| Instrumented mod / game hooks | Mod loader and changed runtime; separate design decision | Reference tracker includes a pickup probe, not a verified session protocol | Not selected or installed |

The pinned autosplitter README describes ordinary Windows operation, Linux ptrace capability and privileged macOS execution for its host. These are **upstream setup claims**, not permissions granted here or requirements to copy into this app. Production design must assess least privilege, signing constraints and compatibility independently. No signing or registration gate is introduced.

## Lifecycle contract and deterministic evidence

A selected menu slot is merely intent. Loading has no confirmed progress owner until success; playing requires an authoritative, coherent tuple of process instance, profile/account, slot and load generation. Returning to menu invalidates the active owner before stale events can apply. Switching requires a new generation, even when slots contain identical data. A late observer needs a current-state read, not only future load callbacks. Read failures or torn identity/state samples produce unknown, never a fallback to newest file.

[scenarios.json](R03/scenarios.json) contains nine original synthetic event transcripts and expected outcomes: newer inactive save, equal timestamps with different active slots, selection cancel, load failure, switch without saving, multiple profiles, late attach and restart. These are reproducible **counterexamples/specification cases**, not observed runtime events or a working detector.

The equal-timestamp A/B cases have exactly identical disk observations but different active-slot oracles. Thus no deterministic function of those disk observations alone can identify both correctly. The newer-inactive case disproves newest-file selection. This isolated negative proof does not invent game hooks or claim positive feasibility.

## Support matrix

| Environment | Tested game/store/build | Active-slot evidence | Product support |
| --- | --- | --- | --- |
| Windows native, Steam / other PC stores | None | Candidate upstream process reader only | Not established |
| Windows Microsoft Store / WGS | None | Account/container/slot relationship untested | Not established |
| macOS native, each architecture/store | None | Upstream host instructions only | Not established |
| Linux native | None | Upstream host instructions only | Not established |
| Steam Deck / Proton | None | Process architecture, prefix and profile binding untested | Not established |
| WSL research host | No game | Synthetic counterexamples only | Not a supported game environment |

## Reproduction and handoff

Read the pinned source files above; search `profile`, `slot`, `game_state`, `menu_state` and version branches. Load the scenario JSON and compare the two equal-timestamp disk dictionaries: equality with different required identities establishes the ambiguity. JSON syntax checked with Python; no native test framework added.

To reopen the positive proof, use a controlled disposable test profile and record exact OS/store/build/process architecture, observer permissions, independently observed menu action, authoritative identity and monotonic event times. Run every scenario, including loading without saving and attaching after play begins. Demonstrate selection/loading/playing/return distinctions, coherent reads, profile binding, failed-read behavior and restart invalidation. Keep only sanitized identities and safe event metadata. Never mutate real saves for testing.

Changed files: report, scenarios and ticket. No detector implemented. Full app gates are not relevant to these documentary/synthetic artifacts; no platform support claim has passed a game test.
