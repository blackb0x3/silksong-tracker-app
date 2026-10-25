# Collectible occurrence guidance and evidence audit

The occurrence pack covers all 881 locations in the reviewed broad collectible scope, independently of optional completion-catalog links. That denominator includes renewable/resource sources, alternate placements and the three Flea Games activity pins classified by upstream as quest items; it is not a unique-item or required-pickup total. The activities are explicitly described as activities in the UI.

Every occurrence now has a named region/scene and a supported acquisition interaction. Shared resource/quest instructions are stored once in 26 families. Structured upstream methods preserve shop prices, materials, boss/challenge rewards, quest hand-ins, locked-route requirements, Act alternatives and Classic/Steel Soul replacements. Container values come from `PURSE`, not guessed amounts. Quest action annotations are original concise factual restatements; game flavour prose is excluded.

Coverage is deliberately labelled partial (`hint`), not a verified complete walkthrough:

| Method evidence | Occurrences |
| --- | ---: |
| Structured acquisition method (shop, reward, boss, etc.) | 163 |
| Reviewed quest action | 36 |
| Resource interaction | 485 |
| Pickup action plus map position | 197 |

The last group does not establish an entrance route or all requirements. Linked canonical guidance adds available item-level instructions separately. Marker direction text is derived only for point-precision markers from their existing room bounds; it is approximate orientation, never a fabricated traversal route. Scene-only positions remain explicitly scene-only. Unverified per-occurrence respawn behaviour remains unknown.

`docs/collectible-occurrence-evidence.json` is a development-only field/evidence manifest. It is not included in the runtime bundle and does not grant collection support merely because a source check exists. After nine reviewed reward joins, the 881 locations partition into 357 existing links, 363 new-evidence candidates, 155 composite/held checks that do not prove a specific pickup, three ambiguous existing goals and three without supported source checks. The 524 unlinked locations still have instructions.

The nine added links identify Mask Shard, Spool Fragment, Pale Oil, Tool Pouch and Crafting Kit rewards whose existing quest rule also matched a separate task goal. Explicit PIECES identity and exact existing item rules select the reward goal. No backend rule, required-item total, marker ID, label or coordinate changed. Positive/changed-source/unrelated-marker tests prevent the resolver guessing from a name. Crawbell's collected/held/installed composite is not silently linked to the Bellhome installation goal.

## Reproduction

Use clean reviewed checkouts; the literal-table loader checks commit IDs and MIT notices and rejects executable values. No upstream app code is evaluated by this generator.

```sh
node scripts/generate-occurrence-guidance.mjs /path/to/pharloom-ebcc2e9 /path/to/pharloom-9deeb3a
npm run test -- --maxWorkers=2 scripts/__tests__/occurrence-guidance.test.mjs scripts/__tests__/reviewed-collectible-links.test.mjs
```

The generator writes the authored source pack and evidence report. The existing acquisition-guidance merger produces the runtime pack. `scripts/import-atlas-locations.mjs` preserves the nine reviewed joins on repeat imports.

Sources are pinned Pharloom Calculator `ebcc2e9bda3c84ba3529d982d429a724b94597eb` (`how.js`, `shop.js`, `spots.js`, `collectibles.js`, `quests.js`), with two original item-use annotations checked against inventory revision `9deeb3a9d5c14fd1ca24b208adbf589f7408ff44`. Existing MIT attribution remains required. Runtime is entirely offline. No real saves were used or changed.
