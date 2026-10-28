# Content maintenance

The runtime consumes checked-in JSON through validated services in `src/lib/`.
Development importers and reviewed overrides own generated guidance and locations.
Preserve IDs, provenance, missing evidence and source revisions when changing them.
Do not edit generated output alone or treat imported knowledge as save support.

## Inputs and outputs

Run commands from the repository root. The paths below are placeholders for
explicitly supplied source checkouts, not downloads performed by the gate.

| Operation | Command | Outputs and inputs |
| --- | --- | --- |
| Atlas locations | `node scripts/import-atlas-locations.mjs /path/to/pinned-pharloom` | Writes `src/content/atlas-locations.json`; reads existing catalog, room/world atlas and reviewed link logic. Writes immediately. |
| Occurrence guidance | `node scripts/generate-occurrence-guidance.mjs /path/to/pinned-pharloom /path/to/latest-reviewed-pharloom` | Writes `scripts/data/occurrence-guidance-overrides.json` and `docs/collectible-occurrence-evidence.json`; reads atlas/catalog and quest-item annotations. Writes immediately. |
| Inventory families | `node scripts/build-inventory-family-guidance.mjs --source=/path/to/latest-reviewed-pharloom --pinned=/path/to/pinned-pharloom --write` | Writes `scripts/data/inventory-family-guidance.json` and `docs/collectible-source-reconciliation.json`. Omit `--write` for a dry run. |
| Canonical guidance | `node scripts/build-canonical-guidance.mjs --source=/path/to/pinned-pharloom --completionist=/path/to/pinned-completionist --write` | Writes `scripts/data/canonical-guidance-overrides.json` and `docs/canonical-guidance-review.json`; reads existing curated overrides, occurrence families and location labels. Omit `--write` for a dry run. |
| Final guidance pack | `node scripts/import-acquisition-guidance.mjs --source=/path/to/pinned-completionist --write` | Merges the above overrides plus `scripts/data/acquisition-guidance-overrides.json`; writes `src/content/acquisition-guidance.json` and `docs/acquisition-guidance-coverage.json`. Omit `--write` for a dry run. |
| Personal artwork | See [scene maps](scene-maps.md) | Reads an installed game and writes the ignored private sheet only after geometry verification. Never run as an ordinary test or public build prerequisite. |

Pharloom pins are `ebcc2e9bda3c84ba3529d982d429a724b94597eb` and
`9deeb3a9d5c14fd1ca24b208adbf589f7408ff44`; Completionist is
`7f85ff6146516f913065143c67e3402247557e8c`. The scripts enforce their expected
revisions. Review source rights and notices before changing those pins.

The guidance loader extracts literal AST values. The older atlas importer instead
executes selected pinned upstream modules in a development VM; this is not an
untrusted-code security sandbox. Do not generalize its use to arbitrary input or
run it automatically in the quality gate. A consistent non-executing importer and
temporary-output regeneration comparison remain follow-up work.

The existing base catalog, room atlas, world atlas, map categories and reveal rules
have provenance in [catalog](C01-completion-catalog.md),
[room atlas](M01-room-atlas-provenance.md), [world atlas](world-atlas.md) and their
content tests. There is no single checked-in command reproducing every base input.
Do not claim complete reproducibility or invent a generator for missing inputs.

The four consumed quest pickup entries are reviewed base-catalog annotations,
documented in [the catalog correction](C01-completion-catalog.md#consumed-quest-pickup-correction).
Their guidance inputs live in `scripts/data/acquisition-guidance-overrides.json`.
After changes to those mappings, run the existing atlas importer, canonical
guidance builder and final guidance importer in that order; do not edit the
generated atlas links or guidance packs independently.

The [tracking coverage audit](tracking-coverage-audit.md) adds reviewed acquisition
annotations, compound reward alternatives and exact atlas links. The explicit
link input is `scripts/data/reviewed-atlas-links.json`; changing one requires its
expected source check, scene and catalog rules to remain consistent. The one
legacy Crawbell location is annotated in the base room atlas. Inventory aliases
are owned by `scripts/build-inventory-family-guidance.mjs`. Regenerate atlas,
inventory families, canonical guidance and final guidance in that order for this
set of annotations. The static `docs/tracking-coverage-inventory.json` is a grouped
audit of bundled identities and rule support, not a personal-save fixture.

## Review and validation

Run only the stages affected by a change, in dependency order: atlas before
occurrences; occurrence families before canonical guidance; all changed overrides
before the final pack. Use a disposable workspace for scripts that write
immediately, then review the entire output diff and accompanying audit. Ordinary
unit tests use bundled/synthetic inputs and do not require upstream checkouts.

Run `npm run check`. Existing content tests verify identities, relationships,
provenance and coverage, but cannot certify the truth of source facts. A changed
minimum count or expected source revision requires an explanation, not merely a
new test baseline.

After a content change, run `npm run build` and
`node --expose-gc scripts/measure-content.mjs`. This reports the existing partial
parse benchmark and built asset sizes; it is not a complete runtime-load budget.
Record whether private artwork was present. Native package size and WebView
startup/memory require separate measurements. Numeric budgets and a complete
read-only regeneration gate remain unimplemented until their baselines and input
ownership are established.

Equipment identity regressions use the reviewed public tables in
`scripts/data/reviewed-equipment-identities.json`. They cover every pinned tool,
crest, Silk Skill flag and ability flag, plus the exact scenes/save names of tool
variants. Changing a source pin requires reviewing these tables against the
source paths recorded in that file; do not update them from current generated
atlas links. Save identifiers are literal: display-name normalization must never
be used to rewrite a scene object, tool, crest or player flag identity.

Reviewed atlas links may supply `acts` with `actEvidence` when the pinned source
omits availability metadata. Crawbell's Act 3 correction is the first such entry.
The importer requires matching catalog acts and rejects contradictory explicit
source acts. A missing source act is not proof of availability in every act.
Keep corresponding legacy base-point metadata aligned and regenerate occurrence
guidance after the atlas, so its availability caveats reflect the corrected input.
