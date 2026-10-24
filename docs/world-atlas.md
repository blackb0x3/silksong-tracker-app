# Geographic Pharloom atlas

The Room atlas now has an individual-scene mode and a full geographical mode. Both use the same pan, keyboard, zoom, fit/reset, fullscreen, bounds visibility, search, category, saved-state and visited-scene filters. Selecting a world scene focuses its actual location; switching back to individual view retains the selected scene. Map-group names accompany scene IDs without inventing unique names for unnamed rooms.

## Factual placement source

`src/content/world-atlas.json` is a statically extracted numeric subset of [betorzdev/pharloom-calculator](https://github.com/betorzdev/pharloom-calculator/tree/ebcc2e9bda3c84ba3529d982d429a724b94597eb), revision `ebcc2e9bda3c84ba3529d982d429a724b94597eb`. Its MIT software notice is retained in THIRD_PARTY_NOTICES.txt. No upstream JavaScript is executed by the app.

The source [`js/map.js`](https://github.com/betorzdev/pharloom-calculator/blob/ebcc2e9bda3c84ba3529d982d429a724b94597eb/js/map.js) and documented [`js/rooms.js`](https://github.com/betorzdev/pharloom-calculator/blob/ebcc2e9bda3c84ba3529d982d429a724b94597eb/js/rooms.js) provide 827 exact map-placement records, 1,047 sprite-cell rectangles, and world dimensions 2744 × 2185. The subset selects 733 baseline map pieces by evaluating the source FREE configuration and excluding hidden/off/dark/Act-3 variants. These coordinates describe the game's world layout, unlike the previous unrelated list of local scene rectangles.

Local item coordinates map into the scene's exact placement as `worldX = mapX + localX / sceneWidth * mapWidth`, `worldY = mapY + (1 - localY / sceneHeight) * mapHeight`. This is the reference's documented GameMap.GetMapPosition transformation. Zero-size map records represent points, not drawable room geometry: they are selectable, but local item coordinates are not projected through them. No fuzzy suffix fallback is used to place item markers. Coordinates outside local measured bounds remain omitted.

Map pieces carry the longest matching real scene ID for scene filtering, matching the upstream room-piece association convention. Partial pieces without an evidenced scene owner are not exposed by visited-scene filtering. Group labels are readable names for branches of the game map, not assertions that every contained scene belongs to a uniquely named region.

## Artwork and offline operation

The source's MIT license explicitly excludes Team Cherry artwork. Numeric geometry does not grant redistribution rights to its sprite sheet. `worldAtlasImageUrl` includes only a local `src/assets/maps/pharloom-pieces.webp` when it exists at build time; it never fetches a remote map or requires a first-run download. The personal workspace's locally extracted artwork is kept outside version control. See the individual-scene map notes for extraction and validation details. A repository checkout without this private sheet reports its absence and shows measured bounds, never fabricated outlines.

Do not publish a package containing private extracted artwork under the project's MIT license. Public distributable art remains a separate provenance question; the user's personal offline build can render its locally supplied sheet.

## Scope and verification

This is the baseline pre-Act-3 geographical layout, not a dynamic reconstruction of every game-map state. Scene visits filter rooms but do not establish map purchase, quill mapping or explored portions. Existing canonical item markers share the tracker acquisition state and filters; unmapped scenes or unprojectable markers remain explicitly unavailable rather than guessed.

Regression checks validate metadata references, finite coordinates, exact local-to-world mapping and Y orientation, unmappable/zero-size rejection, shared selection, keyboard zoom/reset and filtered-room exclusion. The existing scene controls regression remains applicable to both modes.

## Local validation — 24 October 2026

The installed game's read-only extraction matched the pinned source's entire generated map metadata exactly. The local HD sheet is 4096 × 3162 pixels, 2,628,746 bytes, SHA-256 `2a4eaa6fcff1efddc9d98488970f50c8eb8290e998208169031b66d6e9503ad2`; rendering at logical sheet size 2048 × 1581 preserves all cell coordinates. Vite bundles one shared sheet, not one copy per scene.

The complete project gate passed with 80 frontend tests and 32 Rust tests. After the scene-fit clipping regression and final view-mode integration, all 81 frontend tests passed, alongside the focused atlas checks, lint and build. A Chromium smoke check against the built app, with mocked IPC and every external network request blocked, rendered the real Tut_02 room outline and all 733 world pieces. It verified 520 placed scene overlays, zoom/reset, scene-to-world navigation, and no document overflow at 1100px or 640px widths; no JavaScript errors occurred. Forty-five local scene records lack an exact world-placement record and remain available in individual view. There are 129 projectable location markers before user category/status filters, preserving unknown state for unlinked locations. This is a browser frontend check, not a native package/E2E gate.

Private web-build output measured 2.63 MB for the sheet, 1.38 MB raw JavaScript (213 KB gzip), and 7.1 KB CSS. Full map fit renders the whole kingdom; zoom or fullscreen exposes room detail. Map artwork remains local and excluded from commits.

## Saved unlocked sections

The Map coverage control switches between the original whole-map baseline and saved unlocked sections. It persists independently of the visited-only filter. Unlock rendering uses the same pinned source's `PIECES`, `ZONES`, and rule-field list, stored in `src/content/map-reveal-rules.json`. All 746 rule records retain the original order and sprite-cell references; the additional scene-owner association follows the existing longest real scene-prefix convention. Only the 35 declared player-data fields plus `scenesMapped`, `mapAllRooms`, and `hasQuill` are projected. Raw saves and arbitrary player-data fields are not sent to the UI or retained.

A purchased map can show rough sections that have not been visited. Mapped sections require the game's case-sensitive `scenesMapped` records and the quill; visited records are never substituted. Full/rough/hidden initial states, mapped parent/all-part dependencies, and conditional sprite/tint/hide rules choose the appropriate cells. Missing relevant evidence fails closed. Save replacement/rollback recomputes the drawing rather than accumulating previously unlocked sections. Whole-map mode keeps its original baseline behavior.

Scene navigation, world and scene artwork, bounds overlays, marker lists, searches, and category counts share the unlocked piece set. Marker centers are checked against visible sprite-cell rectangles owned by the same scene; this is conservative cell-boundary filtering, not a per-pixel walkability mask. Scene bounds are clipped to those rectangles. Region movement/scale variants retain the baseline geographical positions; unlocking does not claim a live-position feed or reproduce dynamic Slab relocation.

Regression coverage includes purchased-but-unvisited rough maps, quill transitions, secret subpieces, all-part and parent conditions, hide flags, missing/malformed fields, rollback, IPC, cache compatibility, and scene/marker exclusion. Test saves remain synthetic.

Unlocked-view validation passed 95 frontend tests, 33 Rust tests, lint, production build and strict Clippy. A Chromium check with synthetic IPC and blocked external network requests switched from 733 baseline pieces to 13 purchased/unlocked Moss Grotto pieces and back without errors, including individual-scene rendering. A read-only schema check of the nominated save confirmed map records/boolean inputs and 34 of 35 optional rule fields; the absent `HasWhiteFlower` remains unknown rather than assumed false. No real gameplay values or raw save were retained.
