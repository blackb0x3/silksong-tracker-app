# Tracking coverage and Steam save comparison

28 October 2026. Baseline: `e00460f`. The user requested a broad comparison with
their Steam slot 2, with Memory Lockets and White Key as examples rather than an
exhaustive list.

The main defect was incomplete joins between atlas locations and saved acquisition
records. The remembered slot matched the requested save. At the initial read, both
the save and the app-owned cache already recorded White Key and 18 Memory Lockets
as acquired. White Key and the two Bone Bottom Memory Locket locations nevertheless
had no canonical link, so their atlas status was always unknown. This was not a
decoder-version problem or evidence that the user had selected the wrong slot.

The correction adds 11 acquisition records and links 54 previously unlinked map
locations. It also corrects two existing acquisition rules. It does not claim that
every map object or resource quantity now has reliable completion evidence.

## Scope and method

The first pass structurally inventoried all 1,492 baseline catalog records and all 3,217 merged atlas
locations and all 47 inventory-reference families. It also inspected the backend rule evaluator,
normalized cached progress, marker rendering/filtering, and the pinned knowledge
sources. The resulting catalog has 1,503 records. The
[structural inventory](tracking-coverage-inventory.json) enumerates all 27
categories, inventory-family links and remaining unlinked marker types. It
contains no save values, accounts, paths or personal progress history.

One accessible Steam slot-2 candidate was found through the documented Windows
save-directory convention; the app's remembered account/slot matched it. The save
was decoded read-only, and relevant existing rules were compared with the raw
evidence and normalized cache. Matching reads 150 ms apart were also checked. The
save changed during the investigation, so this is a point-in-time comparison, not
a continuous game-state trace. No claim is made about the slot currently loaded
in-game. Actual saves, game files, credentials and app preferences were not edited.

The stored UI preferences selected fewer than all acts and a subset of map types.
Those filters can hide records independently of acquisition. They were preserved.
For a user-facing recheck, use all acts/types and all states, then compare the
Progress entry and atlas marker after a fresh saved snapshot. The existence of a
guide or inventory-reference page alone does not mean that its acquisition is
tracked.

Source facts were read from the existing clean checkouts of Pharloom Calculator
at `ebcc2e9bda3c84ba3529d982d429a724b94597eb` and the reviewed inventory revision
`9deeb3a9d5c14fd1ca24b208adbf589f7408ff44`. Completionist guidance remains pinned
to `7f85ff6146516f913065143c67e3402247557e8c`. No source revision, save-schema
allowlist or runtime IPC contract changed.

## Corrected mappings

| Finding | Correction and evidence boundary |
| --- | --- |
| White Key was acquired in Progress but unlinked on the map | Join `Song_Enclave\|Ward Key` to the existing White Key identity. Its found/purchased flags continue to establish acquisition after use; inventory amount is not substituted. |
| Bone Bottom Memory Locket reward and Act 3 fallback were unlinked | Both locations join the same locket. Add the exact `Bone_10` / `Collectable Item Pickup Locket` alternative alongside the `Rock Rollers` reward quest. Two routes do not create two goals. |
| Spool Fragment #7 used caravan movement as acquisition evidence | Use `MetCaravanTroupeLeaderJudge`, the pinned source's reward flag. A moved caravan alone no longer establishes collection. |
| Tool Pouch Upgrade #2 had two valid alternatives but no marker link | Match the source's `any` condition to the existing gallery/pickup alternatives, preserving both routes. |
| All 12 Bellway and seven rendered Ventrica markers lacked joins | Add explicit reviewed scene/marker identities to existing station-unlock records. A recorded unlock is not a claim that travel is usable in every current world state. |
| Fifteen objective markers used equivalent compound rules | Preserve exact any-of alternatives when matching to the existing quest identity: 12 Beast in the Bells locations, Grand Gate, The Threadspun Town and Pale Monarch. |
| Three Rosary Pilgrim markers had two matching catalog identities | Explicitly select the cache record for the cache marker; preserve the separate unique-spawn records. |
| Two Abyss breakable-wall object names collided after punctuation removal | Prefer exact scene/object/rule identity before the older normalized fallback. `explode_wall (4)` and `explode_wall 4` remain distinct. |
| Diving Bell Key was hidden behind a compound source condition | Link to the existing `BallowGivenKey` acquisition record. The importer does not reinterpret current inventory as lifetime evidence. |
| Bellhome Key, two melodies and several physical pickups had no acquisition entry | Add the reviewed records below and link their locations where the source provides them. |

The new acquisition records are:

| Record | Persistent evidence | Kept separate |
| --- | --- | --- |
| Beastling Call | `UnlockedFastTravelTeleport` | Bellway network unlock |
| Elegy of the Deep | `hasNeedolinMemoryPowerup` | Ordinary Needolin ownership |
| Bellhome Key | `BelltownGreeterHouseFullDlg` or `BelltownHouseUnlocked` | Current key quantity |
| Farsight pickup | `Abyss_08` / `Collectable Item Pickup` | `ConstructedFarsight` installation |
| Materium pickup | `Arborium_07` / `Collectable Item Pickup Materium` | `ConstructedMaterium` installation and individual materials |
| Crawbell pickup | `Room_CrowCourt_02` / `Collectable Item Pickup Crawbell`, or later installation | The Bellhome installation goal; both current and legacy pickup locations share acquisition |
| Conjoined Heart pickup | `CollectedHeartClover` | Its memento deposit and alternative heart choices |
| Underworks Silkeater | `Under_20` / `Silk Grub Large Cocoon` | Aggregate silk or consumable quantity |
| Hunter's Journal | `hasJournal` | Individual encounters and journal research |
| Plasmium Gland | Completed `Extractor Blue Worms` reward quest | Plasmium Phial tool and current gland quantity |
| Growstone | Completed `Steel Sentinel Pt2` reward quest | Current contents; this record is Steel Soul only |

These are original catalog annotations based on the pinned source's
[pickup and objective checks](https://github.com/betorzdev/pharloom-calculator/blob/ebcc2e9bda3c84ba3529d982d429a724b94597eb/js/spots.js),
[collectible checks](https://github.com/betorzdev/pharloom-calculator/blob/ebcc2e9bda3c84ba3529d982d429a724b94597eb/js/collectibles.js),
[ability and journal fields](https://github.com/betorzdev/pharloom-calculator/blob/ebcc2e9bda3c84ba3529d982d429a724b94597eb/js/savefile.js),
and [quest reward identities](https://github.com/betorzdev/pharloom-calculator/blob/ebcc2e9bda3c84ba3529d982d429a724b94597eb/js/shop.js).
Missing or malformed evidence stays unknown. No new heuristic evaluator was added.

## Remaining coverage limits

After correction, 1,956 of 3,217 locations have a canonical tracking link. The
remaining 1,261 are explicitly unlinked. A linked marker can still be unknown if
the save lacks its evidence or the evaluator intentionally does not implement its
rule. A location count is not a count of unique collectible goals.

| Remaining area | Scope and next evidence needed |
| --- | --- |
| Cache and rock completion | 341 catalog records use deliberately unsupported `sceneDataGeo` or `sceneDataIntRosaries` rules. Source comments mark depletion/sentinel semantics as provisional. Validate fresh, partially depleted, empty and respawn/rollback cases before implementing them. Do not turn zero into collected automatically. |
| Current quantities | Everbloom and Hornet Statuette currently expose quantities without lifetime acquisition. Four additional catalog records are summary quantities rather than acquisition goals. Zero stock does not mean never acquired. |
| Inventory references with no acquisition link | Eleven families remain: Beast Shard, Craw Summons, Frayed Rosary String, Heavy Rosary Necklace, Pale Rosary Necklace, Pristine Core, Rosaries, Rosary Necklace, Rosary String, Shard Bundle and Shell Shards. Resource families need per-occurrence evidence or explicit quantity semantics rather than a fabricated global tick. |
| Craw Summons | The reviewed newer source combines current possession with `OpenedCrowSummonsDoor`. The latter proves the used route, but false does not prove the summons was never obtained. A separately designed held/used/unknown contract is needed to represent both cases honestly. No guessed persistent pickup was added. |
| World interaction markers | Benches, NPCs, vendors, gates, switches, hidden corners, many caches and other contextual objects still include unlinked markers. The structural inventory gives the exact count by type. Some are navigation/reference information rather than collectible completion goals. Define the meaning of a tick before adding a global completion state. |
| Missing records in this save | Unseen journal entries, unvisited-scene pickup records and absent quest/tool records can legitimately remain unknown. Absence is not a confirmed negative. The audit does not fill them with false. |
| Multiple markers for one acquisition | Alternate-act locations and reward routes can share a canonical acquisition. A tick means that acquisition is evidenced; it does not prove that every displayed route or coordinate was used. |

The complete 47-family review now joins 36 inventory families to one or more
canonical records; eleven remain reference-only. New aliases include physical
Farsight/Materium/Crawbell pickups alongside their existing installation records,
Bellhome Key, Hunter's Journal, Plasmium Gland and Growstone. The distinction between
pickup and installation is retained in names, rules and regression tests.

## Maintenance and regressions

The reviewed base catalog owns the acquisition annotations. Guidance overrides
are the input to the existing canonical/final guidance builders. The new
`scripts/data/reviewed-atlas-links.json` records 28 exact reviewed marker/source
identities and expected catalog rules. The importer rejects changed scene,
source-check or catalog-rule evidence instead of silently retaining those joins.

The importer also handles exact any-of equivalence and reads the pinned literal
ability-field table through the existing AST extractor. Unknown operators and
conjunctions are not flattened into alternatives. Broad name matching is not used
for repeated rewards. The one legacy Crawbell point is a reviewed annotation in
the base room atlas; its coordinates and identifier are unchanged.

Regeneration follows [content maintenance](content-maintenance.md): atlas links,
inventory families, canonical guidance, then the final guidance pack. The static
audit JSON groups the resulting catalog by category, counts canonical joins over
the merged base/expanded atlas, classifies unsupported/quantity-only rule kinds,
and lists the 47 inventory family aliases. It can be recomputed from those bundled
files without a game installation or personal save.

Synthetic regressions cover pickup versus deposit/installation, consumed keys,
both locket routes, malformed/missing evidence, rollback, and the caravan reward
flag. Frontend tests verify White Key and both locket markers display ticks and
obey status filters from the shared snapshot, and that unavailable snapshots clear
the ticks. Importer tests verify reviewed identity drift fails closed and that an
unsupported branch cannot be discarded from a compound condition.

The first full Rust run correctly stopped at the recent-observation policy's
285-ID assertion. Review identified four eligible additions: the two melodies,
Bellhome Key and Underworks Silkeater. The test now asserts those exact identities
and the new total of 289, while explicitly retaining exclusion of quest-derived
rewards and the mixed quest/fallback locket. The production observation policy
was not broadened. See [recent-items policy](recent-items-policy.md).

## Validation and size

All required gate steps passed on the final code: version consistency, boundary
checks, four Python safety tests, lint, production build, 240 Vitest tests, Rust
formatting, strict Clippy and 47 Rust tests. Vitest ran with the documented
`npm run test -- --maxWorkers=1` constraint because earlier unrestricted runs in
this workspace had timed out. This is not a claim that a default-concurrency
`npm run check` passed. After reviewing the policy-count failure above, Rust
formatting, Clippy and the complete Rust suite were rerun successfully.

Tests use the authored synthetic `tracking-coverage.json` fixture, not a redacted
copy of the personal save. Temporary decoded data and derived personal audit
files were removed after comparison. No real save, credentials, account ID or
save path is included in the changes. `concept-art/` and `tasks/` were left
untouched and excluded.

The existing content measurement script on Node 24.18.0/Linux measured 53.1 ms
for first parse/validation, 20.1 ms mean over 30 warm runs, and 5,324,848 retained
heap bytes after garbage collection. These are one-run partial content
microbenchmarks, not native WebView startup or memory guarantees. The catalog,
expanded atlas, guidance and base atlas grew by 5,920, 1,664, 8,600 and 24 raw
bytes respectively versus the baseline: 16,208 bytes total. The personal Vite
build included the unchanged private artwork; application JavaScript measured
3,948,357 bytes, gzip 425,183 using the measurement script. The existing large
chunk warning remains. No public package was produced, and no native gameplay or
package compatibility claim is made.


## Follow-up: Silkshot variant mismatch

The first pass checked counts, supported rule families, missing joins and selected
rendered examples. It did **not** validate every tool variant against its exact map
marker. Its broad scope statement was not evidence of an exhaustive end-to-end
audit. In particular, the Ruined Tool consumed-pickup fix did not establish that
Silkshot itself was displayed correctly.

A fresh read-only slot-2 inspection found `WebShot Weaver` unlocked and visible in
`Tools.savedData`; the other repairs were absent. The production Rust projector
and existing selected-slot cache both already reported the Silkshot parent and
Weaver child acquired. However, all three atlas repair locations linked to the
Forge child. The importer selected `TOOLS.silkshot[0]`, discarding the source's
explicit scene/variant identity. The Weaver marker consequently displayed unknown.
The current selected acts included both 1 and 2 and the state filter was all, so
those filters did not explain this discrepancy. This proves the map false negative;
it does not prove what an already-running installed binary displayed in Progress.
The aggregate Progress entry is independently exercised by rendering tests.

The importer now requires the exact variant scene and optional source-key suffix
from pinned `spots.VARIANTS`, then selects the corresponding save identity. Forge,
Architect and Weaver map to different canonical children. Each occurrence's guide
now uses only that repair's source method and costs; previously each showed all
three repair methods under the wrong variant name. Synthetic Rust tests cover all
three ownership branches; rendered Progress/atlas tests cover the aggregate tick,
individual marker tick, completed filtering and mutually exclusive alternatives.

Regenerating occurrence evidence also catches up 22 links introduced by earlier
commits (including the four consumed pickups). Its 881 occurrence total is unchanged;
the unlinked baseline changes from 524 to 502 because those specific links now
appear in the evidence report, not because a coverage assertion was relaxed.

The deeper per-family saved-evidence comparison remains in progress. In particular,
reference-only resource quantities, quest-item occurrence evidence and unlinked
world interactions must not be confused with supported lifetime acquisition.

Silkshot milestone validation: version consistency, boundaries, Python safety
(4 tests), ESLint, production build, full Vitest with
`npm run test -- --maxWorkers=1` (245 tests / 62 files, 88.29 s), Rust formatting,
Clippy with `--all-targets -- -D warnings`, and Rust tests (48) passed. Initial
new UI assertions used the wrong accessible-label format and were corrected;
the complete suite then passed. Rustfmt first requested formatting of the new
test conditional, then passed after formatting. No assertions were weakened.
The build retained its existing large-chunk warning. The content microbenchmark
reported 69.63 ms cold, 23.15 ms warm mean and 5,314,616 retained heap bytes;
application JS was 3,946,624 bytes (425,174 gzip). Private artwork was present
locally; these are not public package, native WebView or installed-memory results.
