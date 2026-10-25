# Canonical acquisition facts

The canonical generator reviews all 1,488 tracker records against the pinned Completionist and Pharloom Calculator datasets. It preserves existing identities and completion rules; knowledge coverage does not imply that a save can prove completion.

Run `node scripts/build-canonical-guidance.mjs --source=/path/to/pinned-pharloom --completionist=/path/to/pinned-completionist --write` to reproduce the authored override pack and field audit. Source revisions are recorded in `canonical-guidance-review.json`; both checkouts must match those pins. The generator reads literal tables without executing upstream application code. It uses approved concise hints, structured facts and original factual annotations, excluding game flavour descriptions.

The generated overrides are merged by the acquisition-guidance importer. Resource facts are referenced through family IDs; consumers resolve them without duplicating text in individual records. Existing forty-two curated guides are preserved and supplemented. Acquisition coverage remains partial unless a complete route has actually been reviewed.

## Reviewed outcomes

| Disposition | Records |
| --- | ---: |
| Collectible | 358 |
| Resource pickup | 377 |
| Quest | 85 |
| Context | 362 |
| World interaction | 303 |
| Baseline equipment | 3 |

The canonical audit reports 1,121 hints, 360 location-only records and seven non-acquisition records with explanatory caveats (four stats and three starting-equipment tiers). There are 815 structured actions/interactions, 1,345 named-location records, 133 requirement records and 71 cost records. These counts include context and shared resource actions; they are not a count of complete collectible walkthroughs. Existing imported hints may contain acquisition actions without a separate structured step, so the structured-action count is not an absence-of-instructions count.

Additional facts cover 137 exact HOW-table joins, tool ammunition/refill quantities, skill Silk costs, needle damage, crest slots, shop costs, quest rewards and eleven previously location-only quest stages. Silkshot variant costs are selected by exact variant rather than copying every parent offer. Composite completion checks are not converted into speculative acquisition joins.

## Remaining limits

Every record has a disposition and a reviewed outcome, but this is not a complete route database. The audit keeps approach, barriers and reward quantities unresolved for the 680 cache/wall records when the source provides only a recorded position and object. The 377 resource pickups share supported collection/use facts; the 303 wall/world interactions are not relabelled collectible items. No cache quantity, hidden barrier or respawn behaviour is inferred from a save-field name.

For the other 443 acquisition-applicable records, complete-route verification is explicitly unestablished. Named rooms and existing hints can help locate an item, but unsupported prerequisites, alternative quest outcomes, prices or step-by-step approaches are not invented. Baseline equipment, stats, journal targets, services and encounters remain context where appropriate. Missing acquisition coverage can coexist with useful use/reward information.

The exact per-ID audit includes source targets, family references, linked map occurrences, applicability and unresolved fields. Local task manifests partition the full inventory; they are not runtime inputs. Marker-level guidance, inventory-only reference families and contextual map-marker batches have separate owners and audits.

## Validation

`npm run test -- --maxWorkers=2 scripts/__tests__/canonical-guidance.test.mjs` covers exact joins, composite-rule rejection, unknown acquisition with useful metadata, context classification, shared-family handling and variant-specific costs. Schema/import validation is performed by the integrated acquisition-guidance pipeline.
