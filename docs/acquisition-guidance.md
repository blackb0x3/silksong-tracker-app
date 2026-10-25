# Offline acquisition guidance

The local version-1 pack adds structured instructions without changing any save parsing, completion rules, variants or map placements. It is eagerly validated by `src/lib/acquisitionGuidance.ts`, including canonical item/source references, and included in startup readiness. Full dialogs consume `guidanceForItem`; no runtime network request is needed.

## Coverage and interpretation

The pack contains 537 records: 534 non-placeholder source hints and three explicitly missing baseline-tier records. All 680 `Work in Progress` strings are excluded from acquisition presentation. The existing catalog retains its historical text for compatibility; that is not useful-guide coverage.

The first reviewed batch covers all 19 abilities, eight Craftmetals and 15 upgrades. Of those 42 records, 30 contain partial acquisition instructions, nine are location-only and three baseline tiers have no separately evidenced acquisition route. **None claims a complete reviewed walkthrough.** Swift Step, Cling Grip and Silk Soar still only have a region established by the source. Requirements are known conditions, not proof of route accessibility or an exhaustive list. Missing requirements do not mean none exist.

Craftmetal #1 retains Pebb's 60-Rosary purchase and the Act 3 Grindle alternative at 120; Craftmetal #6 has a reviewed canonical Faydown Cloak prerequisite. Costs, alternative conditions and steps are authored from pinned factual statements. Starting tiers receive only a limitation notice. No facts are inferred from current inventory or internal scene names.

`acquisition-guidance-coverage.json` is a development-only deterministic manifest with every remaining canonical ID, per-category coverage, the reviewed batch and all 1,328 unlinked map marker IDs grouped by their region field. It is not imported into the application. The first batch does not add marker-only guides or invent completion links. Further bounded research batches are local tickets C28–C32.

## Contract

Each record uses its existing `itemId`, an honest coverage level, a `reviewed` flag, and typed blocks: summary, location, requirement, step, cost, alternative or caveat. `reviewed` means checked against the pinned facts, not playtested or a complete route. Each block identifies source, file path and imported/reviewed status; source entries carry revision and license. Costs optionally pair amount/currency, alternatives can carry act/mode, and reviewed requirement relationships can carry canonical item IDs. Render blocks as plain text; do not evaluate upstream markup.

Progress keeps its spoiler gate over the entire acquisition section, including relationship names and source details. Atlas retains its established whole/unlocked discovery rules. Guidance is advisory; saved-state explanations remain separate. No-save/unknown facts never establish that a prerequisite is satisfied.

## Reproduction

Use a clean checkout of the permitted MIT source at the recorded revision:

```sh
git clone https://github.com/Br3zzly/silksong-completionist.git /path/to/source
git -C /path/to/source checkout 7f85ff6146516f913065143c67e3402247557e8c
node scripts/import-acquisition-guidance.mjs --source=/path/to/source
node scripts/import-acquisition-guidance.mjs --source=/path/to/source --write
npm run test -- --maxWorkers=2 scripts/__tests__/import-guidance.test.mjs
```

The default command is a dry-run coverage report. `--write` updates only the runtime pack and coverage manifest. The importer checks the exact Git revision, clean consumed source files and MIT license, then uses the TypeScript parser to read a narrow whitelist of literal fields. It never executes/imports upstream code, JSX or descriptions. A known repeated placeholder-only cache identity may be deduplicated; duplicate factual identities and duplicate authored overrides fail. Authored facts live in `scripts/data/acquisition-guidance-overrides.json`; reviewed location-only labels in the adjacent JSON file. Existing third-party notices cover the adapted facts and must remain distributed.

The importer neither fetches nor scrapes content. A developer chooses when to obtain the pinned source. Future revision updates require a fresh factual/license review rather than changing a version string to accept unknown content.

## Measurements and checks

One Linux Node 24.18.0 sample with explicit GC measured the final pack at **177,786 bytes raw / 18,362 gzip**. Extending `scripts/measure-content.mjs` to validate it alongside catalog and room data gave cold 27.87ms, 30-iteration warm mean 10.26ms, and retained heap 2,749,352 bytes; the preceding catalog/room-only run was 21.96ms / 8.73ms / 2,134,544 bytes. This is a noisy microbenchmark, not a native startup or installed-memory guarantee. The script is reproducible via `node --expose-gc scripts/measure-content.mjs`.

An intermediate integrated production build moved JavaScript from 2,421,154 to 2,597,879 raw bytes (+176,725) and 347,133 to 370,535 gzip (+23,402). This includes concurrent splash/dialog changes and is **not an isolated guidance-only bundle delta**; final integration evidence belongs to the parent gate. No image assets were added.

Data regression coverage checks duplicate/dangling IDs, placeholder rejection, invalid costs, absent evidence, both Craftmetal cases, all 42 reviewed records and weak location-only abilities. Importer tests prove literal extraction does not execute upstream code or JSX and refuses expressions in approved fields. UI and startup validation are recorded by their respective changes.
