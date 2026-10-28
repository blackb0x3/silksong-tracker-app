# Permitted completion catalog and saved-state projection

The original milestone counts and validation below are historical. The
[consumed quest pickup correction](#consumed-quest-pickup-correction) records
the subsequent four-entry addition and its evidence boundary.
The later [tracking coverage audit](tracking-coverage-audit.md) adds eleven
reviewed acquisitions and corrects atlas joins and alternate reward evidence;
its totals supersede the historical counts on this page.

24 October 2026. This expands the original save-reader MVP into a completion tracker.

The bundled `src/content/catalog.json` derives factual names, categories, acts, prerequisites and save-field references from [Br3zzly/silksong-completionist at 7f85ff6146516f913065143c67e3402247557e8c](https://github.com/Br3zzly/silksong-completionist/tree/7f85ff6146516f913065143c67e3402247557e8c), whose MIT notice is included in THIRD_PARTY_NOTICES.txt. Static TypeScript object literals were inspected without executing upstream code. Category flavour descriptions, JSX, images and external map embeds were excluded; authored factual acquisition hints were subsequently added as documented below. Thirteen exact repeated category/name/rule records were deduplicated, leaving 1,455 records across 26 categories. This is a catalog of records, not the game's completion denominator.

The original Rust evaluator uses these declarative references against the observed 1.0.30000 save schema. [th3r3dfox/silksong-tracker at 3a2e568020cc19ee02cb85a7a0c72089b8f96f5f](https://github.com/th3r3dfox/silksong-tracker/tree/3a2e568020cc19ee02cb85a7a0c72089b8f96f5f) was independently inspected (`src/save-data.ts`, `src/data/completion.json`): tool unlocks, quest completion, relic/materium records and all seven persistent Mossberry location flags corroborate those mappings. No code or artwork from that reference is bundled.

Missing or malformed evidence remains unknown. Inventory Amount and aggregate numeric counters are quantities, not proof of lifetime acquisition. Persistent Mossberry flags survive consumed inventory and rollbacks replace the previous state. Journal counts use declared research thresholds. Upstream provisional cache/rock sentinel rules remain explicitly unknown. Native Windows Steam discovery and save-reported 1.0.30000 remain the supported acquisition slice; projection is not a claim that every catalog field was verified during a real playthrough.

The frontend validates stable identities and references, renders section navigation, cards, counts, act/status filters, search and native-dialog details. Concealed names are excluded from search and accessible labels until explicitly enabled or evidenced complete. Missing and unknown are separate. Mode 0/1 labels follow the reference experiment and user-confirmed mode 1; other values remain unknown.

Initial milestone validation: all 58 frontend tests pass, production build and lint pass, three focused Rust catalog tests and strict Clippy pass. Synthetic fixtures cover positive/negative/absent and malformed rule families, consumption, rollback and same-ID/different-scene collisions. No real saves were used as automated fixtures. Remaining work includes persistent UI preferences, fuller relationship/quest/journal presentation, and map integration. Actual world-map transforms/outlines are not provided by this catalog.

## Factual family and relationship enrichment

At this enrichment milestone, the catalog contained **1,488 records across 27 categories**, including 18 explicit variant children. Existing canonical IDs are retained. Variant children provide detail for an existing collection goal; they must not be added to that goal's denominator. These records, including base equipment tiers and wish stages, are not independent percentages of game completion.

Thirty-three original annotations were added after consulting the pinned reference's [`main.json`](https://github.com/th3r3dfox/silksong-tracker/blob/3a2e568020cc19ee02cb85a7a0c72089b8f96f5f/src/data/main.json), [`completion.json`](https://github.com/th3r3dfox/silksong-tracker/blob/3a2e568020cc19ee02cb85a7a0c72089b8f96f5f/src/data/completion.json), and [`wishes.json`](https://github.com/th3r3dfox/silksong-tracker/blob/3a2e568020cc19ee02cb85a7a0c72089b8f96f5f/src/data/wishes.json). Only factual names, field associations, branch relationships and act metadata informed these records. No reference implementation, descriptions, artwork, map pixels or coordinates were copied. New descriptions are project-authored summaries of factual acquisition conditions or the limits of the available saved evidence. The `source.reference-facts` provenance distinguishes these annotations from the MIT catalog derivative; it does not claim that the reference's third-party assets are MIT licensed.

The additions comprise three base equipment tiers; six original/upgraded tool forms; three Silkshot branches; two mode-specific purse/satchel forms; four Heart Mementos; three quill colors; Hornet Statuette; and eleven distinct wish stages. The earlier aggregate identities remain available for map and progress joins. Upgrade edges connect original and improved forms; exclusive groups identify alternative Silkshots, Heart Mementos and quill colors. Dead Bug's Purse and Shell Satchel are restricted to their evidenced Classic and Steel Soul modes. Quill color requires both ownership and an exact saved QuillState value (1 white, 2 red, 3 purple).

Hornet Statuette reads the current `Collectables` amount for `Fixer Idol`. Its acquisition remains unknown after consumption unless stronger evidence is added. Memento variants retain deposit-based rules and explicitly explain that an absent deposit does not prove the memento was never held. Source conflicts for the Crow Feathers crafting reward and Flea Games Pale Oil reward were not silently resolved: the existing reward mapping remains unchanged, while separate prerequisite wish-stage records are shown.

Reference missability annotations were applied as advisory metadata to the corresponding encounters, Silkeaters and wishes. They do not establish that a particular save has crossed a deadline or permanently lost access. No save-derived deadline predicate was invented.

Reference totals were reconciled against unique identities: its 29 map rows include two Choral Chambers rows with the same ID and ownership field, so this catalog retains 28 unique ownership records. Hunter's Cloak and Drifter's Cloak share the same reference field; Bind Eva and Sylphsong likewise share `HasBoundCrestUpgrader`. Those labels were not expanded into invented independent completion states. The reference's repeated Druid tool ID is represented here by distinct child IDs under the retained family ID.

The journal-backed boss rules use one recorded defeat when no research threshold is supplied; the reference boss catalog explicitly specifies a threshold of one. Missing or oversized counters remain unknown. All quantities crossing IPC are bounded to JavaScript's maximum safe integer. Journal encounter evidence and accepted wish state are separate from completion. Rule arrays are alternatives, matching the MIT parser's any-of semantics.


## Offline acquisition guidance

The authored factual `completionDetails` hints in the same MIT source are now bundled for 1214 matching records, with its full notice retained. These give local places, requirements and costs where recorded. Extraction reads literal strings only; JSX/category flavour descriptions, images and remote embeds remain excluded. The details panel displays this guidance only after spoiler opt-in. Original tracking explanations remain available for added variants and fields whose acquisition requirements are unknown.

## Consumed quest pickup correction

28 October 2026. Ruined Tool and all three Cogheart Piece map markers had
`itemId: null`, and the catalog had no corresponding acquisition entries. The
renderer therefore always reported their completion as unknown. The defect was
missing canonical mappings, not a flag being cleared by the projection after use.

The four new entries in Miscellaneous Collectibles read the existing
`sceneDataBool` rule with object ID `Collectable Item Pickup` in these exact
scenes:

| Item | Scene | Stable marker |
| --- | --- | --- |
| Cogheart Piece in Memorium | `Arborium_10` | `pharloom:extra:1044` |
| Cogheart Piece in Whispering Vaults | `Library_16` | `pharloom:extra:1045` |
| Cogheart Piece in Citadel Halls | `Song_26` | `pharloom:extra:1046` |
| Ruined Tool | `Shadow_Weavehome` | `Shadow_Weavehome\|Broken SilkShot` |

These associations are explicit in the pinned Pharloom source's
[`EXTRAS` pickup checks](https://github.com/betorzdev/pharloom-calculator/blob/ebcc2e9bda3c84ba3529d982d429a724b94597eb/js/spots.js#L5326-L5370).
Its [extracted pickup inventory](https://github.com/betorzdev/pharloom-calculator/blob/ebcc2e9bda3c84ba3529d982d429a724b94597eb/kb/data/game/pickups.json)
also identifies the scene/object pairs for `Broken SilkShot` and `Cog Heart Pieces`.
The source's MIT notice already exists in THIRD_PARTY_NOTICES.txt; catalog
provenance `source.pharloom-pickups` records this mapping source.

The base catalog owns these reviewed annotations, as with the earlier factual
enrichment; it has no complete checked-in generator. Guidance source overrides
were updated, and the existing atlas importer, canonical-guidance builder and
final guidance importer regenerated their outputs and audit reports. The catalog
now has 1,492 entries. All existing entry IDs, marker IDs and coordinates are
unchanged. The atlas importer links the four exact scene/object rules and updates
the associated category aliases. No backend evaluation code or IPC schema changed.

An explicit true pickup stays acquired regardless of current inventory amount.
False stays uncollected; absent, malformed or wrong-scene evidence stays unknown.
The correction does not infer pickup completion from Silkshot ownership, aggregate
Cogheart amounts or boss state. Activating Second Sentinel does not establish its
defeat; the existing boss entry continues to read `defeatedSongChevalierBoss`.
Unknown markers can therefore remain when a save lacks the recorded pickup fields.

Rust regression tests project synthetic collected, consumed and rolled-back
snapshots and distinguish all four scenes sharing the same object ID. Frontend
tests assert the canonical links, bundled guidance, tick glyphs and status filters,
including rollback and missing snapshots. No real save was inspected, so actual
post-use fields in the reported user's save remain unverified. If these locations
remain unknown after a fresh saved snapshot, the next diagnostic is the four
specific scene/object boolean records, not a complete personal save.

A narrow audit of other unlinked `keyitem` markers using this same pickup object
found Farsight in `Abyss_08`. It remains outside this reported consumed-item fix;
this change does not claim all previously unlinked atlas markers are trackable.

The existing content microbenchmark on Node 24.18.0/Linux measured 87.6 ms for
the first parse/validation and 23.9 ms mean across 30 warm runs, with 5,297,800
retained heap bytes after garbage collection. It remains a partial content
benchmark, not native startup/memory evidence. Compared with commit `9206934`,
the catalog, expanded atlas and guidance grew by 2,476, 252 and 2,567 raw bytes
respectively (5,295 bytes total). The measured personal Vite build included the
existing private artwork: application JavaScript was 3,933,111 bytes, gzip
423,086 bytes, and the unchanged image was 2,628,746 bytes. No public package
or native game test was run for this content correction.

Validation: boundary checks, four Python safety tests, lint and production build
passed. Two `npm run check` attempts each stopped at six Vitest timeouts (230
passed), in existing atlas/progress interaction tests. The complete suite then
passed with `npm run test -- --maxWorkers=1`: 236 tests across 61 files. Rust
formatting, strict Clippy and all 44 Rust tests passed separately. No timeout,
assertion or runner configuration was changed. The default concurrent gate is
therefore not reported as passing; its timing sensitivity remains unresolved.

Before committing and pushing, every gate step was rerun sequentially and passed:
version consistency, boundaries, Python, lint, build, the full Vitest suite with
`--maxWorkers=1`, Rust formatting, Clippy and Rust tests. This worker limit changes
concurrency only; all 236 frontend and 44 Rust tests ran, with no assertion or
timeout changes. The earlier default-concurrency failures remain part of the
validation record.

## Ownership audit corrections

The follow-up [tracking audit](tracking-coverage-audit.md) retains the existing
six Silk Skill tool rules and adds each skill's persistent player flag as an
alternative. Pinned Pharloom `js/savefile.js` explicitly documents that restore
points may write these flags before the tool list. Missing flags/tool rows still
remain unknown; this is not a decoder schema expansion. The exact reviewed
`SKILL_PD`, `ART_PD`, `TOOLS`, `CRESTS` and tool-variant tables are recorded in
`scripts/data/reviewed-equipment-identities.json` at revision
`ebcc2e9bda3c84ba3529d982d429a724b94597eb`. Tests compare every reviewed equipment
identity with catalog rules and corresponding atlas joins.

`spots.VARIANTS['tools:silkshot']` places Forge repair in Act 1, Architect and
Weaver repairs in Act 2. The Forge child therefore uses Act 1 and the aggregate
uses Acts 1 and 2, preserving the existing stable IDs and mutually exclusive
children. This fixes the earlier catalog/atlas disagreement under Act 1 filters.

The Song_10 second breakable wall uses the exact saved object name
`Breakable Wall  second` (two spaces), as recorded in pinned `spots.EXTRAS[735]`.
The former one-space spelling produced unknown despite positive saved evidence.
The catalog now preserves the literal identity; importer rule comparisons no
longer normalize save identifiers. No coordinates or unrelated scene IDs changed.
These are reviewed base-catalog annotations; regenerate the atlas, occurrence,
canonical and final guidance stages after changes.

The Materium evaluator also restores the constructed-board prerequisite from
pinned Completionist `src/dictionary/parsers.ts`: a board entry is complete only
when `ConstructedMaterium` is true and its collected/seen-board evidence is true.
An explicit unconstructed board is incomplete; missing/malformed construction
stays unknown. Slot 2 already satisfied the prerequisite, so the actual saved
comparison did not show this latent false positive. Dedicated synthetic tests
cover both evidence flags and all construction states.

The focused Crawbell audit explicitly names the Bellhome goal “Crawbell
(installation)” and describes its distinction from `item.collectibles.crawbell`.
The pickup remains exact persistent pickup OR installation evidence; no predicate
or stable ID changed. The inventory-family source script gives Crawbell a specific
two-stage caveat instead of calling those aliases multiple pickups or upgrade tiers.
