# Collectible knowledge and source reconciliation

The runtime knowledge pack distinguishes canonical completion records, reusable item families and map occurrences. A location can have acquisition facts without a saved completion link. No knowledge alias, family membership or prose-derived fact changes a completion rule.

`acquisitionGuidanceSchema.ts` validates block provenance, canonical references, source/family/occurrence uniqueness, and real map marker references. `guidanceForItem`, `guidanceForLocation` and `guidanceForFamily` resolve shared blocks without copying common resource explanations into every record. Full route coverage is separate from reviewed partial facts. Missing acquisition instructions may still have useful effect/reward context; it must not be labelled a completed route.

The reviewed source inventory contains 47 families, including eleven added after the map source pin. They are visible through Item reference; 26 helper families support occurrence and resource descriptions. The four inventory-only gaps (Hunter's Journal book, Plasmium Gland, Growstone and Craw Summons) have original, source-backed instructions without invented completion goals or guessed map pins. Numbered pickups and upgrade tiers link to their existing tracker identities instead of becoming extra required goals.

## Inputs and reproduction

Use clean local checkouts at these approved revisions:

- Completionist: `7f85ff6146516f913065143c67e3402247557e8c`.
- Pharloom map/acquisition source: `ebcc2e9bda3c84ba3529d982d429a724b94597eb`.
- Pharloom reviewed inventory source: `9deeb3a9d5c14fd1ca24b208adbf589f7408ff44`.

The source loader uses TypeScript's parser to select literal data tables. It does not run upstream wrappers, code, JSX, `require`, network calls or arbitrary expressions. Checkout revision, relevant tracked files and MIT notice are checked before extracting. Full source data, including game flavour fields, remains development-only; generators emit selected factual blocks and original short annotations.

Regenerate in this order, substituting checkout paths:

```sh
node scripts/generate-occurrence-guidance.mjs /path/to/pharloom-map /path/to/pharloom-inventory
node scripts/build-canonical-guidance.mjs --source=/path/to/pharloom-map --completionist=/path/to/completionist --write
node scripts/build-inventory-family-guidance.mjs --source=/path/to/pharloom-inventory --pinned=/path/to/pharloom-map --write
node scripts/import-acquisition-guidance.mjs --source=/path/to/completionist --write
```

Every generator is development-only. Required content is bundled and eagerly validated as part of startup; opening a dialog never downloads its description. The final merger rejects conflicting provenance IDs and duplicate overrides, validates all references and emits a deterministic sort order.

## Reconciliation evidence

`docs/collectible-source-reconciliation.json` records all 47 inventory family dispositions and canonical knowledge references. The latest source has the same tool, crest, skill and ability identity sets as the pin: 57 tool entries (including variants), seven crests, six skills and eleven arts. These source counts are not completion totals. Its HOW, shop, collectible and EXTRAS acquisition tables are unchanged. Later TASKS/GOAL_ACT changes concern quest objective appearance/act conditions; five newer XY entries concern boss/context encounters. No additional collectible coordinate is guessed from that delta.

The independent inventory review used factual reference pages for Hunter's Journal, Advanced Alchemy, Craw Summons, Mask Shards, Farsight and points of interest. These blocks use the `Original factual annotations` provenance label, not an assertion that wiki prose is MIT. No game dialogue or copied walkthrough corpus is bundled. Existing project and upstream notices remain in `THIRD_PARTY_NOTICES.txt`.

This is a versioned knowledge inventory, not a proof that every future game update or every route is known. The source content gate requires specific acquisition/place facts for each included collectible occurrence, while field-level audits separately disclose requirements, prices, alternatives and approach details that remain unverified. Context-only enemies, mechanisms and services do not inflate the collectible count.

## Measurements and validation

The merged 1,488 canonical / 881 occurrence pack was approximately 1.59 MB raw and 72 KB gzip in a local Node microbenchmark. Shared family references avoid repeating resource instructions in 377 canonical records. Catalog + base atlas + guidance parse/validation averaged about 21 ms over 30 warm iterations, with about 5.3 MB retained heap in one exposed-GC run. These are development microbenchmarks, not native WebView startup or installed package memory; final integration measurements may vary.

Focused tests cover safe literal extraction, deterministic merge/conflicting sources, unlinked occurrences, family references, missing acquisition evidence with useful context, all 47 inventory families, resource values, newly researched items and canonical/family/occurrence resolution. Final UI/offline/coverage checks are recorded by the integration work.
