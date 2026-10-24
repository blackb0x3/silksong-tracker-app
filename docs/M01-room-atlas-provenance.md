# M01 room atlas provenance and limits

This atlas supports original scene-coordinate diagrams. It does not provide a geographical world map, navigable room outlines, inter-room topology, or explored subroom boundaries. A rectangle represents the recorded scene bounds, not its walkable geometry. No map image or other game artwork is included.

## Source and permission

- Repository: https://github.com/timothymarriott/Silksong-Rando
- Pinned revision: `90bf61d44d634f85aa4c2b8ebb58336f4b9c6f41`.
- Numeric sources: `Resources/scenes.json` and `Resources/locations.json`.
- License: MIT, copyright 2026 Timothy Marriott; retain the full upstream `LICENSE.txt` in the project's third-party notices.
- The upstream README documents its scene-size and location extraction workflows. `SceneDumper.cs` records game tilemap width/height. These are factual numeric measurements; the redistribution here contains those measurements and internal identifiers, not game art.
- No executable mod, hooks, extraction workflow, or network dependency is added to the application. The source game executable version is not recorded by these files; compatibility with every game build is not established.

Source links:

- https://github.com/timothymarriott/Silksong-Rando/blob/90bf61d44d634f85aa4c2b8ebb58336f4b9c6f41/LICENSE.txt
- https://github.com/timothymarriott/Silksong-Rando/blob/90bf61d44d634f85aa4c2b8ebb58336f4b9c6f41/Resources/scenes.json
- https://github.com/timothymarriott/Silksong-Rando/blob/90bf61d44d634f85aa4c2b8ebb58336f4b9c6f41/Resources/locations.json
- https://github.com/timothymarriott/Silksong-Rando/blob/90bf61d44d634f85aa4c2b8ebb58336f4b9c6f41/SceneDumper.cs

## Normalization and validation

`src/content/room-atlas.json` has schema version 1. Rooms are sorted by scene ID. Locations retain the upstream composite scene/item key as their stable ID. `x`/`y` are original scene-local coordinates, with the game's upward-positive Y axis; a screen renderer must invert Y when displaying a downward-positive SVG coordinate system. The original width, height, X, and Y numbers are preserved without rounding or clamping. Do not join scenes spatially using array order or scene-name prefixes.

- 565 unique rooms, all with finite positive dimensions.
- 136 unique location records in 118 distinct scenes; every location references an included room.
- All coordinates are finite; 135 of 136 lie inside recorded scene bounds.
- One upstream anomaly is retained: `Belltown_Shrine|ability_Needolin`, X `57.0097046`, Y `52.0095825`, versus room width `95`, height `38`. Its marker is outside the documented bounds and must not be shown as a validated in-bounds location. Display a data warning or omit its plotted marker while preserving the original record for inspection. Do not silently clamp it.
- Region labels are omitted: the source does not provide a validated scene-to-region table.

## Canonical links

19 records link to 18 distinct canonical items (19/136, approximately 14.0%). A link requires an exact match between the source `item` string and an existing canonical `tool` rule argument, with exactly one matching canonical entry. Those keys identify the tool itself. No scene-only or fuzzy-name matching is used. Two records for `Dazzle Bind` and `Dazzle Bind Upgraded` intentionally share the canonical Claw Mirror / Claw Mirrors entry; the atlas does not assert these are two independent collectibles.

The 117 remaining records have `itemId: null`; their labels retain source internal item identifiers and their collection state is unknown. Similar names, scene presence, shared consumable types, or current quantities are not proof of a particular pickup's acquisition. Canonical links indicate item identity, not the exact pickup occurrence or a new game-version validation.

| Source location ID | Canonical item ID |
| --- | --- |
| `Aqueduct_06 / Maggot Charm` | `item.tools.wreath-of-purity` |
| `Belltown_08 / Wisp Lantern` | `item.tools.wispfire-latern` |
| `Belltown_Room_shellwood / Harpoon` | `item.tools.longpin` |
| `Bone_12 / Straight Pin` | `item.tools.straight-pin` |
| `Bone_17 / Bone Necklace` | `item.tools.shard-pendant` |
| `Bone_East_Weavehome / Sprintmaster` | `item.tools.silkspeed-anklets` |
| `Coral_33 / Magnetite Dice` | `item.tools.magnetite-dice` |
| `Coral_Tower_01 / Conch Drill` | `item.tools.conchcutter` |
| `Crawl_01 / Dead Mans Purse` | `item.tools.dead-bug-s-purse-shell-satchel` |
| `Dock_02b / Flintstone` | `item.tools.flintslate` |
| `Dock_03b / Bell Bind` | `item.tools.warding-bell` |
| `Dust_Barb / Barbed Wire` | `item.tools.barbed-bracelet` |
| `Greymoor_15b / Tri Pin` | `item.tools.threefold-pin` |
| `Library_13 / Dazzle Bind` | `item.tools.claw-mirror-claw-mirrors` |
| `Library_13 / Dazzle Bind Upgraded` | `item.tools.claw-mirror-claw-mirrors` |
| `Shadow_11 / Quick Sling` | `item.tools.quick-sling` |
| `Under_14 / Screw Attack` | `item.tools.delver-s-drill` |
| `Ward_03 / Quickbind` | `item.tools.injector-band` |
| `Weave_14 / Silk Snare` | `item.tools.snare-setter` |

## Why this does not supply the world map

The upstream `Map/RandoMap.cs` calls the running game's `GetSceneInfo` and `GetMapPosition` to obtain world-map transforms. Those transforms and room outlines are absent from the numeric sources above. The atlas must therefore be presented as a scene coordinate atlas, not a geographical reconstruction of Pharloom.

The user-requested reference `th3r3dfox/silksong-tracker`, revision `3a2e568020cc19ee02cb85a7a0c72089b8f96f5f`, was consulted. Its `src/tabs/map.ts` implements panning and zooming a raster `worldMap`; it does not supply numeric scene-to-world transforms. Its bundled labelled map PNGs have no established separate artwork redistribution grant. No reference tracker map code or map assets were copied.

A full geographical map still requires validated scene-to-world transforms and permitted room outline geometry. Scene visit flags alone also do not establish exact explored subroom clipping.

## Input fingerprints

- `Resources/scenes.json`: SHA-256 `da30167773c132ce1fd366c3dfe7cfd478a6aa593497b57cdfae1844665a679b`.
- `Resources/locations.json`: SHA-256 `226a00e93c0205f2d61108f966ba83aae940c5b337947a6ee9a48695f404f2cd`.

## Mapping expansion — 24 October 2026

This later expansion supersedes the initial 19-link counts above; original tool links and all numeric measurements remain unchanged.

The atlas now links **57 of 136 location records** (41.9%) to **56 distinct canonical items**; **79 records remain unlinked**. 38 new links are supported by exact internal identifiers or the explicit crosswalks below. All seven Mossberry locations now link to their individual persistent pickup records, rather than the generic current Mossberry inventory count.

Additional pinned source evidence:

- `ItemLocations/MossberryLocation.cs`, https://github.com/timothymarriott/Silksong-Rando/blob/90bf61d44d634f85aa4c2b8ebb58336f4b9c6f41/ItemLocations/MossberryLocation.cs : explicit flag handlers associate `mosstownAspidBerryCollected` with `Bone_05b|Mossberry`, `bonegraveAspidBerryCollected` with `Bonegrave|Mossberry`, and `bonetownAspidBerryCollected` with `Bonetown|Mossberry`.
- Four vine Mossberries use exact scene IDs `Tut_02`, `Tut_01b`, `Weave_03`, and `Arborium_04`, the source item key `Mossberry`, and canonical `sceneDataBool(scene, moss_berry_fruit)` pickup records.
- `RandoPlugin.cs`, https://github.com/timothymarriott/Silksong-Rando/blob/90bf61d44d634f85aa4c2b8ebb58336f4b9c6f41/RandoPlugin.cs : explicit vanilla item wrapping and award callbacks associate internal ability, cloak, and melody keys with tool identifiers and PlayerData flags. These factual associations are reused; no randomizer state is used by this tracker.
- Relic links match the entire source item key to a single canonical `relic` rule argument, including unique scene/object suffixes. Similar display names are not used as matching evidence.

Repeated generic materium keys (for example `Shell Flower`) remain unlinked: current aggregate inventory does not establish which physical pickup was acquired. No remaining collectable/memento keys matched a unique supported canonical rule. The out-of-bounds Needolin location now has a canonical identity but remains excluded from plotted markers by the original bounds check; mapping identity does not repair coordinate evidence.

| New source location ID | Canonical item ID | Evidence |
| --- | --- | --- |
| `Abyss_04 / Ancient Egg Abyss Middle` | `item.relics.arcane-egg` | Exact unique internal item key in canonical rule |
| `Abyss_08 / ability_SuperJump` | `item.abilities.silk-soar-super-jump` | Explicit RandoPlugin.cs internal item → flag hasSuperJump |
| `Arborium_04 / Mossberry` | `item.mossberries.mossberry-7` | Exact Mossberry item + canonical mossberry fruit scene record |
| `Aspid_01 / Seal Chit Aspid_01` | `item.relics.choral-commandment-bone-bottom` | Exact unique internal item key in canonical rule |
| `Belltown_Shrine / ability_Needolin` | `item.abilities.needolin` | Explicit RandoPlugin.cs internal item → flag hasNeedolin |
| `Bone_05b / Mossberry` | `item.mossberries.mossberry-4` | Explicit MossberryLocation.cs scene/flag crosswalk |
| `Bone_East_05 / ability_Sprint` | `item.abilities.swift-step-dash-sprint` | Explicit RandoPlugin.cs internal item → flag hasDash |
| `Bone_East_14 / Bone Record Bone_East_14` | `item.relics.bone-scroll-far-fields` | Exact unique internal item key in canonical rule |
| `Bone_East_Umbrella / Brolly` | `item.abilities.drifter-s-cloak-glide` | Explicit RandoPlugin.cs internal item → flag hasBrolly |
| `Bone_East_Weavehome / Weaver Record Sprint_Challenge` | `item.relics.rune-harp-far-fields` | Exact unique internal item key in canonical rule |
| `Bonegrave / Mossberry` | `item.mossberries.mossberry-5` | Explicit MossberryLocation.cs scene/flag crosswalk |
| `Bonetown / Mossberry` | `item.mossberries.mossberry-3` | Explicit MossberryLocation.cs scene/flag crosswalk |
| `Bonetown / Weaver Totem Bonetown_upper_room` | `item.relics.weaver-effigy-bone-bottom` | Exact unique internal item key in canonical rule |
| `Cog_09 / melody_Architect` | `item.tasks.architect-s-melody` | Explicit RandoPlugin.cs internal item → flag HasMelodyArchitect |
| `Crawl_05 / ability_SilkDash` | `item.abilities.sharpdart` | Explicit RandoPlugin.cs internal item → tool Silk Charge |
| `Greymoor_21 / Bone Record Greymoor_flooded_corridor` | `item.relics.bone-scroll-greymoor` | Exact unique internal item key in canonical rule |
| `Greymoor_22 / ability_SilkSphere` | `item.abilities.thread-storm` | Explicit RandoPlugin.cs internal item → tool Thread Sphere |
| `Hang_10 / Psalm Cylinder Hang` | `item.relics.psalm-cylinder-high-halls` | Exact unique internal item key in canonical rule |
| `Hang_12 / melody_Conductor` | `item.tasks.conductor-s-melody` | Explicit RandoPlugin.cs internal item → flag HasMelodyConductor |
| `Library_08 / Psalm Cylinder Librarian` | `item.relics.psalm-cylinder-whispering-vaults` | Exact unique internal item key in canonical rule |
| `Library_08 / melody_Vault` | `item.tasks.vaultkeeper-s-melody` | Explicit RandoPlugin.cs internal item → flag HasMelodyLibrarian |
| `Library_09 / Psalm Cylinder Library Roof` | `item.relics.psalm-cylinder-whispering-vaults-2` | Exact unique internal item key in canonical rule |
| `Library_10 / Librarian Melody Cylinder` | `item.relics.sacred-cylinder` | Exact unique internal item key in canonical rule |
| `Mosstown_02 / ability_Silkspear` | `item.abilities.silkspear` | Explicit RandoPlugin.cs internal item → tool Silk Spear |
| `Peak_08b / Faydown` | `item.abilities.faydown-cloak-double-jump` | Explicit RandoPlugin.cs internal item → flag hasDoubleJump |
| `Shellwood_10 / ability_Walljump` | `item.abilities.cling-grip-wall-jump` | Explicit RandoPlugin.cs internal item → flag hasWalljump |
| `Shellwood_25 / Weaver Totem Witch` | `item.relics.weaver-effigy-shellwood` | Exact unique internal item key in canonical rule |
| `Slab_12 / Weaver Totem Slab_Bottom` | `item.relics.weaver-effigy-the-slab` | Exact unique internal item key in canonical rule |
| `Tut_01b / Mossberry` | `item.mossberries.mossberry-2` | Exact Mossberry item + canonical mossberry fruit scene record |
| `Tut_02 / Mossberry` | `item.mossberries.mossberry-1` | Exact Mossberry item + canonical mossberry fruit scene record |
| `Under_08 / Psalm Cylinder Ward` | `item.relics.psalm-cylinder-underworks` | Exact unique internal item key in canonical rule |
| `Under_16 / Bone Record Understore_Map_Room` | `item.relics.bone-scroll-underworks` | Exact unique internal item key in canonical rule |
| `Under_18 / ability_HarpoonDash` | `item.abilities.clawline-needle-harpoon` | Explicit RandoPlugin.cs internal item → flag hasHarpoonDash |
| `Ward_02b / Seal Chit Ward Corpse` | `item.relics.choral-commandment-whiteward` | Exact unique internal item key in canonical rule |
| `Ward_05 / Seal Chit Silk Siphon` | `item.relics.choral-commandment-whiteward-2` | Exact unique internal item key in canonical rule |
| `Weave_03 / Mossberry` | `item.mossberries.mossberry-6` | Exact Mossberry item + canonical mossberry fruit scene record |
| `Weave_08 / Weaver Record Weave_08` | `item.relics.rune-harp-weavernest-atla` | Exact unique internal item key in canonical rule |
| `Wisp_08 / Bone Record Wisp Top` | `item.relics.bone-scroll-wisp-thicket` | Exact unique internal item key in canonical rule |


The reference scenes.json also includes normalized `mapViewer` anchors (for example Tut_02 at 0.184, 0.765 on its labelled raster). These anchors are distinct from measured room outline/scale transforms. They were inspected as research evidence but not copied into this atlas; the reference coordinate dataset/raster remains outside the R02 permitted-input set.
