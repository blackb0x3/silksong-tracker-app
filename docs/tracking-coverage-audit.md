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

At this milestone the deeper per-family saved-evidence comparison was still in progress (the completed follow-up is below). In particular,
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

## Expanded evidence comparison

This follow-up is an ownership and display audit of one saved state, not a claim
that every field in every supported game version has a known meaning. The first
pass's structural inventory is retained, but it cannot establish correct joins.

The comparison used a disposable Rust executable importing the production
`tracking::catalog` module, not a second approximation of the projector. It
projected the authorized decoded save in memory/outside the repository. Before
these follow-up corrections, all 1,503 acquisition/quantity pairs matched the
app-owned selected-slot cache. Thus the Silkshot discrepancy was reproducible
without blaming stale cache contents. No installed native UI was automated; the
actual Progress category and atlas marker components were rendered with minimal
synthetic equivalents. Runtime snapshot ordering/stale-response behavior remains
covered by the existing store/backend tests, not inferred from this one snapshot.

A separate read-only source comparison evaluated the reviewed `PIECES`, `EXTRAS`,
`TASKS`, `BOSSES`, tool/crest identities, skill/ability flags and variant scenes
against the saved evidence, then followed each corresponding map link into the
production projection. It examined 1,744 source-addressable markers; 1,711 used
operators evaluated in this comparison, and 1,159 were source-positive. After the
Silkshot and exact-wall corrections, all 541 linked source-positive markers
projected acquired. The other 618 have no canonical link. The comparison did not
interpret provisional `geo`, unsupported Steel Sentinel selection checks, or
other unreviewed operators as acquisition; composite source checks were used for
audit classification only, not added to the runtime evaluator. Pins, unnamed
reference locations and other markers outside those source tables were included
in the structural inventory but are not counted as semantically verified here.

| Saved evidence family | What was actually compared | Result and limitation |
| --- | --- | --- |
| `Tools.savedData` | Every row's unlock evidence, exact name, catalog rules, upgrade/variant groups, reviewed source tool families and corresponding atlas item IDs | All 52 unlocked identities have acquired canonical records. Hidden/unlocked tools retain lifetime acquisition; equipment visibility is a different fact. Silkshot's two wrong map joins were fixed. All three mutually exclusive branches now have synthetic projection and rendered UI tests. |
| `ToolEquips.savedData` | All nine crest identities and unlock flags against catalog rules; nested slot shape inspected separately | All eight unlocked crests project acquired. The 53 slot records describe unlock/equipping state; slot availability and the equipped build are not projected as additional acquisition goals. |
| `ExtraToolEquips`, `ToolLiquids` | Both records in each collection and their field shapes | Extra seats and refill/usage state are not canonical item acquisitions. No positive extra-seat unlock was present; liquid/refill values do not prove a new pickup. No new semantics were inferred. |
| `Relics.savedData` | All 17 collected identities against matching rules and projected facts | All project acquired. No actual row depended on the `HasSeenInRelicBoard` fallback. Pinned Pharloom and Completionist use `IsCollected` for relic ownership; the pre-existing seen-board fallback therefore remains a source-evidence limitation, not independently certified by this save. |
| `MateriumCollected.savedData` | All 26 records, both collection/seen-board flags and board construction | Two have `IsCollected`; 24 rely on seen-board evidence. All 26 are represented. Pinned Completionist explicitly requires `ConstructedMaterium` as well: the evaluator now preserves that prerequisite, with positive/negative/malformed/missing tests. The inspected save has the board constructed, so this was a latent false-positive correction. Physical Materium pickup and installation remain separate. |
| `MementosDeposited.savedData` | Collection presence plus held collectable identities against deposit goals | No deposit rows were present. Deposit tracking is not a claim to track every held memento; no held memento in this snapshot established an additional mismatch. Synthetic tests retain pickup/deposit separation. |
| `QuestCompletionData.savedData` | All 45 identities, completed/accepted evidence, exact source quest checks and projected task/reward records | All 41 completed quests have acquired records. Accepted/active is separate. `WasEverCompleted` and completion counts were not substituted for the reviewed `IsCompleted` contract. Completing a wish does not identify every alternative ingredient location. |
| `QuestRumourData.savedData` | Presence and schema | Empty in this save; rumour/visibility state is not ownership. No positive-case compatibility claim. |
| `Collectables.savedData` | All 52 names, current positive amounts, source purse/quest mappings, quantity rules and persistent pickup alternatives | Seven identities have positive held quantities. Hornet Statuette has a quantity projection; six do not (listed below). The consumed Ruined Tool/Cogheart and White Key/locket cases are compared through their persistent evidence, never current quantities. Zero inventory was not treated as never acquired. |
| `EnemyJournalKillData.list` | Every listed identity, kill count, catalog kill target, quantity and discovered/acquired distinction | All 171 positive-kill identities are represented. Every target satisfied by the save projected acquired; below-target entries remain encountered/incomplete, not false negatives. Seen-only zero-kill compatibility is not established by this save. |
| Skill and ability flags | All six `SKILL_PD` and 11 `ART_PD` mappings, actual positive flags, tool equivalents and rendered filtering | All four positive Silk Skills and eight positive abilities already projected acquired. Six skills now additionally accept the documented persistent flags because source restore points can precede `Tools` writes. This timing case is synthetic, not observed in slot 2. |
| Scalar upgrades and resource totals | Needle thresholds; separate pouch/kit acquisition goals against totals; quantity-only stats; mask/spool/heart aggregate availability | Pouch and kit acquisition counts agree with saved totals. Totals cannot identify which interchangeable mask/spool pickup route was used. Health/silk capacity and individual pickup evidence remain different facts; no aggregate total was spread across location ticks. |
| `persistentBools`, `persistentInts`, `geoRocks` | All list shapes inventoried (1,672 / 380 / 33 rows); exact reviewed source identities evaluated as described above | Source-linked positives found the significant-whitespace wall error. 1,267 positive booleans are not 1,267 item acquisitions: they also encode world interactions and progression. Cache/rock depletion semantics remain provisional. |
| Visits, maps and other arrays | All 11 array families classified | `scenesVisited`/`scenesMapped` are exploration, not pickup evidence. Empty encountered-bench/cocoon arrays, placed map markers, mossberry/mimic value lists, generic courier quests, Steel Quest spots, flea target order and StoryEvents are not promoted into acquisition facts without reviewed meanings. |
| Remaining scalar/object state | Typed inventory of all player fields; public source mappings used to distinguish ownership from mechanics | The save has 1,152 booleans, 121 numeric fields, 15 strings and 16 objects. There are 616 true booleans; only 189 distinct scalar flags are catalog acquisition references. This does **not** mean the remaining flags are missing items. Unknown event, combat, dialogue and positional semantics remain unverified. Pre-memory, death-position and playback objects were classified as non-inventory state, not copied into the report. |

The public equipment identity fixture now supplies a repeatable guard: every
reviewed tool/crest/skill/ability identity must have a canonical rule, and every
corresponding atlas link must retain that identity. It would have caught Silkshot's
wrong variant joins without depending on the user's save. The static inventory
JSON records this methodology and the remaining semantic limits, not a real-save
fixture or a complete list of personal progress.

### Additional corrections from the broader review

The Song_10 second wall's saved identity contains two spaces before `second`.
The previous catalog removed one; normalized importer matching concealed the
mistake. Its literal identity is corrected and both importer/evidence candidate
matching now compare exact saved arguments. A regression distinguishes the
correct name from the visually similar wrong name.

The pinned Silkshot variant table also assigns Forge repair to Act 1. Its catalog
child and parent had been Act 2 only, despite the map already placing Forge in
Act 1. The child now uses Act 1 and the parent Acts 1/2. Rendered/selector tests
verify each repair and aggregate remain visible under their source act filter.

### Remaining gaps, prioritized by user-visible impact

1. **Held inventory quantities:** Beast Shard (`Great Shard`), Shard Bundle
   (`Shard Pouch`), Silkeater (`Silk Grub`), skewered/seared morsels and the Swamp
   Soul Snare component have positive inventory evidence without quantity
   projection. This is a known coverage gap. Resource/reference families and
   quest ingredient guides are not an inventory panel. Add an explicit
   held-quantity presentation before promising lifetime ticks; consuming an item
   must not turn a prior acquisition into a negative.
2. **Quest ingredient occurrences:** 23 source-positive quest-item markers are
   unlinked. Most checks combine a local pickup, current possession and/or an
   entire quest's completion. Those are not interchangeable claims about a
   particular location. Review persistent per-occurrence predicates individually;
   use an independent aggregate ingredient fact where only possession/turn-in is
   known. Do not link all ingredient markers directly to the completed wish.
3. **World/reference completion:** the remaining source-positive unlinked types
   are 3 objectives, 7 wish spots, 129 rosary caches, 11 shard caches, 13 walls,
   20 shortcuts, 93 levers, 26 gates, 19 locks, 2 silk barriers, 11 shard pickups,
   24 rosary bundles, 91 loose-rosary positions, 11 silk cocoons, 7 lifts and
   128 hidden corners. Some have supported boolean state but no defined canonical
   goal; others have provisional depletion/respawn semantics. Extending this
   coverage requires explicit tick meanings, not a new blanket true/false rule.
4. **Unobserved states/source disagreement:** empty deposit/rumour families,
   future act branches, absent items, zero-kill journal states, relic seen-board
   fallback and non-ownership scalar fields are not verified by this save.
   Preserve unknowns and add independent fixtures/source evidence before claiming
   support. This audit does not certify every game schema or every possible run.

No personal save or complete projected progress was committed. Temporary decoded
and projected inputs are task-owned and removed after the investigation; all
regressions use synthetic input or the pinned public factual tables.

Expanded-audit validation: `npm run check:versions`, `npm run check:boundaries`,
`npm run test:python` (4), `npm run lint`, `npm run build`,
`npm run test -- --maxWorkers=1` (246 tests / 62 files, 92.03 s),
`cargo fmt --check --manifest-path src-tauri/Cargo.toml`,
`cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`,
and `cargo test --manifest-path src-tauri/Cargo.toml` (51 tests) all passed.
The existing large-chunk warning remains. Content measurement was 53.70 ms cold,
19.86 ms warm mean and 5,321,408 retained heap bytes; application JS was 3,946,877
bytes (425,251 gzip), with private artwork present locally. No native package or
public-distribution build was claimed. Task-owned decoded/projected data and the
disposable projection executable were removed; real saves and app-owned state
were never modified. `concept-art/` and `tasks/` were not edited or staged.

## Focused Crawbell audit

The user requested a separate Crawbell audit after the broader review. The current
Steam slot-2 candidate was read again with bounded, matching reads. The app's
remembered account and slot matched that candidate. The saved installation flag
was explicitly false; the exact Crawbell pickup record and the `Collectables`
Crawbell entry were absent. The existing cache reported pickup **unknown** and
installation **no**, consistent with the backend's rules. Missing pickup evidence
is not proof that the item was never obtained. This read did not demonstrate an
incorrect Crawbell acquisition result or stale cache disagreement.

| Identity | Evidence / meaning | Display locations |
| --- | --- | --- |
| `item.collectibles.crawbell` | Exact `Room_CrowCourt_02` / `Collectable Item Pickup Crawbell` persistent boolean, **or** `CrawbellInstalled` | Legacy `Room_CrowCourt_02\|Crawbell` and expanded `pharloom:extra:1397` both reference this acquisition |
| `item.bellhome.crawbell` | `CrawbellInstalled` only; collecting or carrying the item does not complete installation | Bellhome marker `pharloom:extra:50`; pinned source lists Act 3 |
| `inventory.crawbell` | Reference alias to the two records above, not another required item | Item reference's related records |
| `item.mementos.craw-memento` | Depositing `Crowman Memento` | Separate memento goal; not Crawbell pickup or installation evidence |

Both reviewed Pharloom revisions retain the same `EXTRAS[1397]` pickup and
`EXTRAS[50]` installation checks. The newer `data.ITEMS.crawbell.had` also confirms
the distinction between holding, pickup and installation. The pickup scene has a
room-level expansion in Greymoor plus the legacy interior point; they are two
views of the same acquisition, not two Crawbells. Neither marker's coordinates or
precision was changed. The backend reads exact source-scene/object names, not the
expanded marker's placement scene. Installation remains sufficient acquisition
evidence after the carried item is consumed.

The upstream pickup condition includes a current-held-quantity branch. The app's
prior reviewed rule intentionally retained only persistent pickup/installation
evidence, in accordance with its lifetime-acquisition contract. A held-only save
therefore remains unknown for acquisition until persistent evidence is available;
zero quantity must not erase an established pickup. This is a documented
conservative limitation, not a newly added predicate or proof of complete
possession tracking. No held-only Crawbell evidence appeared in the inspected
save, so it does not explain the present saved result.

A presentation defect was confirmed: the Bellhome installation record was named
simply “Crawbell,” and the reference called its aliases “multiple pickups or
upgrade tiers.” The installation record is now explicitly **Crawbell
(installation)**, with a description separating collection from installation.
The reference now explains the two stages of the same item. Stable IDs, acquisition
rules, goal counts and pickup links are unchanged. The atlas and guidance were
regenerated using their existing pinned-source pipeline.

The saved preferences selected Acts 1/2 and all states, with spoilers enabled.
At that point the pickup incorrectly remained visible while the Act-3 installation
was excluded. The first focused pass mistook this for expected filtering; the
Act-classification correction below supersedes that conclusion. Synthetic rendered tests exercise
both Progress categories, all three Crawbell map markers, completed/spoiler
filters, the act distinction, and unavailable-snapshot tick clearing. Rust tests
exercise uncollected/unknown, picked up, quantity consumed, installed without a
pickup row, explicit negative, malformed, held-only and unrelated memento/wrong
scene evidence. The audit did not automate an installed native application.

The user subsequently clarified that the concern was Act 1/2 visibility, not an
expected acquired tick. The saved-evidence findings above remain valid, but they
did not answer that concern; the following correction does.
The investigation kept decoded data in memory; no real-save fixture, account/path
or raw decoded payload was written to the repository or a temporary file.

Crawbell validation passed: versions, boundaries, four Python safety tests, lint,
production build, `npm run test -- --maxWorkers=1` (251 tests / 63 files,
92.03 s), Rust formatting, Clippy `--all-targets -- -D warnings`, and 52 Rust tests.
The content microbenchmark reported 59.18 ms cold, 26.18 ms warm mean and
5,323,456 retained heap bytes; application JS was 3,947,080 bytes (425,361 gzip).
Private artwork was present locally and the existing large-chunk build warning
remains; no public package/native startup claim is made. The source report's
Crawbell disposition was also corrected to pickup-and-installation, and lint was
rerun after extracting that report classification into a small helper. No personal
data artifacts were created, and the task-owned source-build log was removed.


## Crawbell Act 3 visibility correction

The user correctly identified Crawbell as an Act 3 item. The earlier pickup
annotation used `acts: ["1", "2", "3"]` and `anyAct: true`, while pinned
`EXTRAS[1397]` had a null act and the legacy point had no act metadata. The atlas
therefore inherited the incorrect catalog allowance. Null source metadata was
mistakenly treated as all-act availability. The previous focused audit checked
acquisition state and reinforced that mistaken expectation in a test; this
correction replaces that test with the evidence-backed act matrix.

Evidence reviewed on 28 October 2026:

- [Crawbell acquisition](https://hollowknight.wiki/w/Crawbell#How_to_Acquire)
  identifies the pickup beyond the Court of Craws arena after defeating the court.
- [Greymoor: Court of Craws](https://hollowknight.wiki/w/Greymoor#Court_of_Craws)
  places the summons/entry encounter in Act 3 and identifies Crawbell among its
  rewards. [Crawfather](https://hollowknight.wiki/w/Crawfather) independently
  describes that Act-3 summons and the Crawbell reward.
- The pinned `ebcc2e9b` `js/spots.js` `BOSSES` entry is exactly
  `["crawfather", "Room_CrowCourt_02", ["flag", "defeatedCrowCourt"], 3]`.
  `EXTRAS[50]` already assigns installation to Act 3; `EXTRAS[1397]`'s null act
  establishes no early pickup route.

These sources support Act 3 for normal acquisition, not merely installation.
Greymoor being accessible earlier does not establish access to this reward. No
Act-1/2 alternative acquisition was found in the reviewed sources; glitches,
mods and sequence breaks were not assessed. The wiki is community-maintained,
not an official Team Cherry compatibility guarantee. Bundled guidance uses
original factual annotations with source URLs and the review date, not copied
walkthrough text or runtime network access.

Corrected identities:

| Record | Result |
| --- | --- |
| `item.collectibles.crawbell` | Act 3 only, `anyAct: false` |
| `Room_CrowCourt_02\|Crawbell` | Act 3 on the reviewed base interior point |
| `pharloom:extra:1397` | Act 3 from the reviewed atlas override |
| `item.bellhome.crawbell`, `pharloom:extra:50` | Existing Act 3 classification retained |
| `inventory.crawbell` | Explicit Act-3 entry requirement and post-Crawfather pickup guidance |

The true override is `scripts/data/reviewed-atlas-links.json`, which records the
Crawbell act, source evidence and why upstream metadata needs filling. The
importer applies it after validating source/check/catalog identities and rejects
contradictory explicit source acts or a mismatching catalog act. The base catalog
and legacy atlas remain their documented reviewed inputs. Atlas, occurrence,
inventory-family, canonical and final guidance outputs were regenerated; stable
IDs, coordinates, completion rules and save/cache handling are unchanged.

Deterministic tests cover Acts 1 only, 2 only, 3 only and all acts: both Progress
records and all three map markers are absent for 1/2 and present for 3/all (subject
to the existing state/spoiler filters). The reference library has no act-filter
input and intentionally remains browsable when spoilers are enabled; its rendered
Crawbell guidance now explicitly requires Act 3 in every view. This is knowledge
access, not an early obtainable-item claim. Existing acquisition-state regressions
continue to distinguish pickup from installation. No real save or app preference
was read or changed for this metadata correction.

Act-correction validation passed: version consistency, boundaries, four Python
safety tests, lint, build, `npm run test -- --maxWorkers=1` (256 tests / 63 files,
97.56 s), Rust formatting, strict all-target Clippy and 52 Rust tests. No assertion
was weakened to hide a failure: the former Act-1 expectation was a demonstrated
incorrect requirement and was replaced by the four-case availability matrix.
The content microbenchmark was 76.66 ms cold, 24.68 ms warm mean and 5,319,240
retained heap bytes; application JS was 3,948,161 bytes (425,484 gzip), with private
artwork present locally. The existing chunk-size warning remains; native package
and startup behavior were not measured. The temporary public build report was
removed. Excluded folders were not edited or staged.

## Bellhart reward marker overlap (29 October 2026)

The supplied screenshot showed one completed marker beside Bellhart's doorway.
Source and rendering inspection confirms a display collision, independently of
whether that particular screenshot used all current filters. The latest separate
read-only slot-2 investigation reported 19/20 shard sources positive, with The
Hidden Hunter outstanding; this fix reproduces that relevant state with synthetic
facts only and does not reread or modify the real save or preferences.

| Canonical reward | Source marker | Act | Acquisition rule |
| --- | --- | --- | --- |
| Mask Shard #7 — Savage Beastfly | `pharloom:piece:6` | 2 | Quest `Beastfly Hunt` |
| Mask Shard #18 — The Hidden Hunter | `pharloom:piece:17` | 3 | Quest `Ant Trapper` |
| Mask Shard #19 — Dark Hearts | `pharloom:piece:18` | 3 | Quest `Destroy Thread Cores` |

All three share local `Belltown` coordinates `(49.303769, 6.07438)` and explicit
world coordinates `(1169, 1239.2)`. The pinned Pharloom `js/spots.js` pin-position
entries for `piece:6`, `piece:17`, and `piece:18` establish the shared world point;
reviewed catalog rules/guidance identify the distinct rewards. No source correction
or content regeneration is needed. Both prior SVG renderers emitted separate
circles in source order: #19 followed #18 and could cover it with a green tick.
The accessible lists retained both identities, but identical “Mask Shard” labels
did not explain which reward was missing. Acts 1/2 correctly exclude the two Act 3
rewards; missing-only filtering reveals #18. Filters were not an acquisition bug.

The shared scene/world marker layer now groups overlapping visible hit targets.
A numbered badge replaces overlapping circles; green requires every visible member
to be completed. Mixed, missing, and unknown remain distinguishable, and the
accessible name reports all three status counts. Selecting the badge opens the
existing nonmodal preview with a chooser showing canonical reward names, guidance,
and individual status. Keyboard Enter/Space, mouse selection, Escape/close, and
focus restoration use the existing detail-panel behavior. Accessible lists retain
every distinct marker and now include canonical names, guidance and status.

Grouping runs after existing act/status/type/search/coverage filters. Counts mean
**visible locations**, not lifetime total rewards or unique inventory items. Nearby
hit targets group using the same actual SVG scale and 18-screen-pixel diameter as
marker sizing; zoom, resize and fullscreen recompute proximity. Exact duplicates
remain grouped when no screen transform is available. Each group anchors to an
existing first point, without rewriting, inventing, or spreading factual positions.
A grid compares neighbouring group anchors, avoiding a chain of nearby markers
collapsing a distant region into one group. The chooser only contains members
still visible under current filters; selecting a single accessible-list row opens
that row directly.

A systematic static audit of all 3,217 merged markers found 338 shared scene
coordinate groups containing 1,383 markers (largest: 28 at `Hang_06_bank`). The
subset with explicit world coordinates has 338 shared groups containing 1,376
markers. These are raw data counts before visibility/in-bounds/coverage filtering,
not counts of simultaneously visible reward collisions. Other examples include
Coral Tower, Crow Court's mapped entrance, the Wanderer chapel, and Grindle's
shop. Shared room-level hints and shop locations are legitimate, so their identities
are retained; grouping is a rendering fix, not deduplication of source facts.

Deterministic regressions cover real public Bellhart coordinates with synthetic
completed/missing facts in both map modes, chooser/list identities, mouse and
keyboard selection, focus and Escape, Act 2/3/all-act and status filtering,
nearby synthetic points splitting/rejoining as the measured scale changes, and
unknown/unlinked members. This establishes frontend interaction behavior in jsdom,
not native WebView pixel-level compatibility or a new gameplay acquisition claim.

Validation for this correction: `npm run check:boundaries`, `npm run test:python`
(4 tests), `npm run check:versions`, `npm run lint`, `npm run build`,
`npm run test -- --maxWorkers=1` (261 tests / 64 files, 84.93 seconds),
`cargo fmt --check --manifest-path src-tauri/Cargo.toml`,
`cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`,
and `cargo test --manifest-path src-tauri/Cargo.toml` (52 tests) passed.
Single-worker Vitest retains all assertions and avoids the previously observed
concurrency timeouts. The first full run had 259 passes and two stale list-label
assertions failing; those now explicitly require the new status text, with focus
checks preserved. The complete rerun passed. Early development also caught and
fixed a missing closing delimiter and an async-test lint violation.

The existing content microbenchmark (`node --expose-gc scripts/measure-content.mjs`)
reported 53.78 ms cold / 20.56 ms warm parse/validation and 5,325,288 retained heap
bytes; this excludes renderer and native startup measurements. Application JS is
3,950,352 bytes / 426,358 gzip bytes. The existing Vite large-chunk warning remains.
This personal build includes the pre-existing private artwork; no public package
or native E2E build was performed. No private save artifacts were created.

## Eva filter alias correction — 29 October 2026

The “What Eva gives” checkbox could not stay unchecked while Crests remained
selected. `category.crests` serves both as a current map type and a historical
alias for Eva's reward type. Removing `map-type.eva` from the selection retained
`category.crests`, and the alias resolver immediately enabled Eva again.

Read-only comparison confirmed the app remembered Steam slot 2 and its stored
filter selection already omitted Eva while retaining Crests. The selected save
candidate passed matching bounded reads; its app cache marked all four Eva
rewards acquired. The checkbox defect is independent of acquisition state, so
no save projection, collection rule or personal preference file was changed.

New explicit selections carry the `category.explicit-types` sentinel in the
existing bounded `mapCategories` array. This disables historical alias expansion
for edited selections, allowing Crests and Eva to remain independent. Unmarked
legacy preferences keep their existing meaning until edited; `[]` still means
all and `category.none` still means none. Individual and group operations share
one helper that preserves the logical state of types outside the requested set.
The sentinel survives frontend schema validation and Rust preference persistence
without changing the IPC payload shape or relaxing validation.

Regressions cover unticking Eva while retaining Crests, save/reload, collected
scene/world markers and accessible lists, and independently unticking every
current type from an all-types selection. Tests use synthetic progress and
attributed marker metadata, never personal-save fixtures.

The combined filter fix/group-control validation passed all required gate steps:
version and boundary checks, four Python safety tests, lint, production build,
270 Vitest tests (`npm run test -- --maxWorkers=1`), Rust formatting, strict
Clippy and 52 Rust tests. The existing Vite chunk-size warning remains; no package
build was required for this UI change. Initial targeted development tests caught
an incorrect expected label (“Collected” versus the existing “Completed”); that
expectation was corrected before the passing complete run.

## Atlas overlap presentation follow-up (29 October 2026)

The overlap fix is now integrated into a focused Atlas UI refresh. Group previews
show counts and individual named status rows, with a green background/checkmark
for completed locations independent of selection. The selected-location summary
is shorter and Full details remains available. Narrow windows use a nonmodal
sheet above the dock; toolbar/palette spacing follows the same responsive layout.
See [scene maps](scene-maps.md#atlas-preview-refresh-29-october-2026) for scope and
verification. This changes presentation only; it does not reclassify unknown
save evidence or alter acquisition, marker coordinates, type toggles or filters.
