# Atlas rendering and private artwork

The Atlas renders the full Pharloom map as one world assembled from its factual sprite-cell placements. Individual-room rendering, scene lists, room selection buttons and the map-view switch were removed on 30 October 2026. Scene dimensions, labels, world transforms and piece ownership remain in use for accurate geometry, filters, marker placement and details; they are not navigable room views.

Progress-to-location links focus the item's verified world point. Existing world viewport preferences are retained. Legacy individual-scene viewports are converted to that scene's world bounds once preferences load, then saved through the existing preference store as `world.pharloom`. If no placement exists, the world extent is used; an explicitly requested item without world coordinates is reported as unavailable instead of drawing an invented room.

The optional bounds overlay is noninteractive and does not create room buttons or keyboard stops. Pan, zoom, reset, fullscreen, map coverage, group filters, marker groups, completion indicators and Show collected items remain available. Fit/reset shows the full world.

## Private artwork preparation

**The map artwork is generated from the user's installed copy and is not committed or redistributed by this repository.** The generated `src/assets/maps/pharloom-pieces.webp` is gitignored. A local Vite build embeds that local sheet, so the resulting personal app works offline without fetching images. A fresh checkout without preparation has numerical bounds and markers but no game map drawings. Public CI builds must not be described as containing artwork merely because the personal development build does.

Game files are only read: there are no hooks, mods, memory readers, save writes or game installation changes. Temporary extraction output stays in an isolated temporary directory. The helper only installs a sheet if the generated map registry has the exact checksum of the coordinate registry used by the application. It refuses to overwrite a different local sheet. An incompatible game update therefore fails rather than silently placing markers over the wrong geometry.

Development preparation requires Python 3 and isolated `UnityPy==1.25.4`, `numpy==2.5.4`, and `Pillow==13.0.0`. For example, create a temporary virtual environment, install those dependencies there, and run its Python:

```sh
python -m pip install UnityPy==1.25.4 numpy==2.5.4 Pillow==13.0.0
python scripts/prepare-local-map.py "<installed Hollow Knight Silksong directory>"
```

These commands are intended for that isolated environment, not the system Python. Preparation may download development tools and pinned source metadata. The app itself never performs these downloads. The helper recognises Windows and Linux asset-bundle layouts; the recorded extraction was a Windows installation read from WSL, not a native Linux game compatibility test. macOS layout has not been established.

## Source and extraction evidence

Pinned reference: [betorzdev/pharloom-calculator](https://github.com/betorzdev/pharloom-calculator/tree/ebcc2e9bda3c84ba3529d982d429a724b94597eb), commit `ebcc2e9bda3c84ba3529d982d429a724b94597eb`.

- `tools/extract-map.py` is MIT-licensed code. The helper fetches it by revision and verifies SHA-256 `c7473d2264c9241ef261f89fd146dc3e960f933eac6127b2d7e12a702a097621` before execution. It adapts the asset-layout folder and removes only the unrelated upstream pin-edit migration step.
- Its supplemental `kb/data/game/pickups.json` supplies factual scene/door measurements for a few pins. SHA-256: `ea7244eeec53129e548555ae19dff316fe45e3b0c2e0d5d79b85427e3b277386`.
- The world sprite renderer and local-to-world marker transformation live in `src/components/WorldMapLayers.tsx` and `src/lib/worldAtlas.ts`. Source drawing placement and compass mapping were checked against `js/map.js` and `js/rooms.js`. No upstream application renderer was copied.
- [The upstream credits](https://github.com/betorzdev/pharloom-calculator/blob/ebcc2e9bda3c84ba3529d982d429a724b94597eb/README.md#credits) explicitly distinguish MIT code from Team Cherry game artwork. The latter is not covered by this project's MIT license. Source code notice is retained in `THIRD_PARTY_NOTICES.txt`.

The read-only extraction on 24 October 2026 produced metadata byte-for-byte identical to the pinned source, not merely visually similar: SHA-256 `980a2bdd0832264c484f6414fc6adefae3e33f74c7cef449164975ec0dd2663d`. It contains 746 pieces, 1,047 sprite drawings, 827 map boxes, 32 groups and 104 source pins. These counts describe source metadata, not the app's verified collectible coverage. The private HD sprite sheet is 4,096 × 3,162 pixels, 2,628,746 bytes, SHA-256 `2a4eaa6fcff1efddc9d98488970f50c8eb8290e998208169031b66d6e9503ad2`. One sheet supplies the world map, with no duplicated per-scene images.

The existing 565 scene dimensions remain independent measured game-space bounds. The baseline atlas does not automatically simulate Act 3 variants, mapped subroom visibility, ownership or moving map groups. See [world atlas](world-atlas.md) for its display scope.

## Verification

- World-only regressions cover removed scene controls, noninteractive bounds, exact jigsaw crops, image-load error reporting, world target navigation, asynchronously loaded legacy preferences and unavailable geometry. Existing marker, filter, reveal, focus and fullscreen tests exercise the retained world view. Tests use synthetic or already attributed metadata, not a real game.
- Four preparation regressions use temporary synthetic files: matching-registry output, unchanged input game files, refusing mismatched geometry, preserving existing different artwork, and bounded platform adaptation.
- Run `npx vitest run src/__tests__/sceneMap.test.tsx` and `python -m unittest discover -s scripts -p test_prepare_local_map.py`.

## Overlapping locations

The world map uses one marker layer. Visible markers with overlapping
hit targets show a count at an existing source position. Hit targets are at least
18 CSS pixels across and expand with larger zoomed-in markers; see
[marker sizing](atlas-marker-sizing.md). A green count
means every visible location in that group is complete; a mixed group never
inherits one member's completed tick. Click or use Enter/Space to open a chooser
with distinct reward names and statuses. Escape closes the preview and restores
focus when it still belongs to that preview. The accessible marker list exposes
each location directly, including its canonical name and status.

Grouping respects existing filters and recalculates proximity from the actual SVG
transform on zoom, resize and fullscreen. It does not change factual coordinates
or combine acquisition facts. Counts refer to visible location records; filtering
can exclude other rewards at the same point. See the Bellhart overlap investigation
in [tracking coverage audit](tracking-coverage-audit.md).

## Marker images and palette key

The palette's grouped item filters double as the icon key: each available type has
the same locally bundled image used on the map beside its readable name. Decorative
images do not change checkbox names or selection behavior. The Map key disclosure
explains completed, missing, unknown, numbered overlap groups and fallback icons.
Hidden or zero-count types remain available according to the existing coverage
rules. Images, status labels and group counts describe separate concepts; an
unknown or unlinked location is not presented as collected.
See [marker image sources and measurements](atlas-marker-icons.md) for the
original artwork registry, offline loading and verification details.

## Atlas preview refresh (29 October 2026)

The Atlas toolbar now aligns destination/coverage, search and view controls in a
responsive grid. Palette headers, filter spacing and accessible-list rows follow
the existing instrument theme; group checkboxes and individual type toggles keep
their existing independent semantics.

Overlapping-location previews have a group heading/count and a completed/missing/
unknown summary. Each choice separates the canonical name, guidance and status.
Completed choices have a green-tinted background and a checkmark with “Completed”
text. Selection uses a border/inset stripe, so selecting or hovering a collected
choice retains its green background; missing and unknown do not inherit it.

The selected-location preview is deliberately brief: completion, scene/act context,
source-specific guidance and any room-level/unsupported-tracking caveat. Repeated
category/type tables, quest/journal evidence and longer acquisition details remain
in the existing Full details dialog. Preview actions stay visible while scrolling.
At widths of 600px or less the same nonmodal preview becomes a bottom sheet above
the navigation dock. In fullscreen it uses viewport bounds without reserving an
external dock. The chooser list and preview remain scrollable for larger groups.
Escape, opener-focus restoration, Progress navigation and full-details access
retain their existing behavior. No coordinates, filters or saved facts changed.

Validation: the complete local gate passed, including `npm run test -- --maxWorkers=1`
(272 tests / 67 files, 89.10 seconds), 52 Rust tests, 4 Python tests, boundary and
version checks, lint, build, Rust formatting and Clippy. Added regressions check
selection versus completion, unknown snapshots/counts, source-specific summary
text and room-level/untracked caveats; existing overlap, Eva/group filtering,
fullscreen and focus tests remain enabled. The final CSS hover correction was
rebuilt and checked in Chromium: a shared button hover rule had initially hidden
the collected tint and was corrected with a scoped status selector.

Visual inspection used a temporary Chromium harness with entirely synthetic IPC
responses; no real save or app preferences were read or written. Before/after
screenshots were retained outside the repository because this personal build
contains private artwork. This is browser presentation verification, not native
Tauri/WebView compatibility or public-package validation. The existing Vite
large-chunk warning remains; no new runtime assets or dependencies were added.

The final Chromium run passed world selection, selected/hovered collected
background equality, missing-row contrast, 390×844 dock clearance, Full details
focus return and Escape, desktop fullscreen, 390×650 fullscreen bounds, and a
28-location unknown group selected by keyboard. Its last row, Full details and
close action remained reachable through scrolling. No page errors or horizontal
overflow were reported. Harness setup initially needed the existing local browser
libraries and a static server; Chromium requires exiting fullscreen before a
viewport resize. Those are harness constraints, not native-app validation.

## Collected item visibility

The Atlas palette's **Show collected items** checkbox controls both individual-scene and world markers. It is enabled by default, including when loading older display preferences. The choice persists through the existing validated app-owned preferences and resets to enabled with the other display defaults.

Disabling it hides only locations whose linked saved acquisition fact is confirmed complete. Missing and unknown locations remain eligible. Existing act, status, search, coverage and type filters still apply; selecting status **Collected** while this checkbox is disabled intentionally yields no markers. It does not change Progress filters, source coordinates, scene geometry, or saved completion facts.

Visible counts, overlap groups, their chooser entries and accessible marker lists all use the filtered locations. Hiding a selected collected location closes its preview without taking focus from the checkbox; showing it again does not reopen the old preview. Type availability and the palette's whole-atlas completion summaries remain independent of this toggle, so hiding completed locations cannot make a type disappear or change its completion badge.

Regression coverage uses a synthetic Bellhart group with completed, missing and unknown rewards in both map modes, plus legacy preference defaults, malformed payload rejection and persistence round trips. Tests never edit real game saves or app preferences.

A synthetic-IPC Chromium check exercised the toggle in world views at 1100px and 640px, reloaded the persisted hidden choice, and used Space to toggle it in fullscreen. Collected markers disappeared, missing markers stayed selectable, geometry/type choices stayed present, and no page errors occurred. This is browser verification, not native desktop certification.
