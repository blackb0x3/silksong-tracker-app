# Atlas marker image icons

Atlas item markers and the palette key share `src/lib/atlasMarkerIcons.ts`. It
maps marker types to 53 original SVG family images in `src/assets/atlas-icons/`.
Related types deliberately share artwork; the adjacent palette label identifies
the exact type. An explicit generic location image covers future unknown types.

These are original project-owned MIT illustrations, not extracted game artwork
or copies of another icon library. Existing third-party notices remain unchanged.
The source set, including the separate completion badge, is 13,659 bytes. All
assets are imported locally by Vite and currently inlined into the application
bundle. Neither map rendering nor the key requires a network request.

Individual markers keep their image when completed. A separate green check badge
and the existing accessible status label communicate completion without replacing
the item's identity. Overlapping locations continue to show a count and open the
existing chooser; one member's icon never represents an entire group. A failed
item-image load uses the bundled generic image while preserving its named target.

The images scale with the marker radius in both scene and world views. Tiny
zoomed-out markers are intentionally overview indicators; the palette key and
accessible location lists remain available for identification. Transparent hit
circles retain a usable pointer target independently of the visual circle size.

Regression coverage in `src/__tests__/atlasMarkerIcons.test.tsx` checks every
current type has intentional artwork, all shipped images are used and contain no
scripts or external dependencies, completion retains identity, load fallback,
keyboard selection and overlap counts. Existing world rendering tests ensure
panning does not rewrite unchanged marker subtrees.

## Palette completion circles

Palette item images now sit on the same coloured circles as map markers, with a
separate check badge for complete types. The fixed 24px palette sample keeps the
dark icon strokes legible independently of map zoom. Key examples use the same
palette component and bundled image registry, including the image-load fallback.

A type is green only when its nonempty set of **all known atlas locations** has
confirmed acquired evidence. Missing and unknown locations prevent that result;
mixed evidence uses the map's amber fill and green outline. This summary ignores
coverage, scene, region, acts, search, status, type selection and Show collected
items, so hiding incomplete or collected markers cannot change completion.
Duplicate locations still count as locations and use their canonical saved fact;
these totals do not claim every item in the game has an atlas location. The
existing right-hand counts continue to describe the filtered view.

Visible help states this scope. Each type checkbox also has an accessible
description with completed, missing and unknown totals, available as a pointer
tooltip on its circle. Empty and unlinked locations never become complete by
default. Regressions cover all/missing/unknown/mixed states, empty sets, absent
progress, consumed quantities, filtered-out locations, hidden types and local
image fallback without losing the completion badge.

Chromium verification with synthetic IPC checked the completed Mask Shard type
at 1100px and 640px, including fullscreen. The circle retained the map's green
fill and check when the type was disabled or collected markers were hidden;
its visual radius remained 9px. Removing one saved acquisition changed the type
to mixed and removed its check. There were no horizontal overflow or page errors.
No real saved progress or preferences were used or changed.

## Measurements and browser verification

The coordinated marker-size/key/image build increased JavaScript and CSS together
by 28,259 bytes uncompressed and 5,179 bytes gzip against the preceding local
production build. This includes all three changes, not just the SVG assets.
JavaScript totals are 3,984,696 bytes (426,484 gzip); CSS totals are 48,856 bytes
(10,164 gzip). Gzip measurements use Python's default compression with a zero
timestamp. Private map artwork is unchanged and excluded from this delta.

Chromium checks against the production build used synthetic IPC and blocked
external requests. Scene/world, 640px narrow and fullscreen views loaded the
local item images and retained the separate completed badge without page errors.
The fixture's navigation load event was 24.3 ms and reported JavaScript heap was
21.7 MB. These single-run browser observations are not native WebView startup,
retained memory, installed package measurements or performance guarantees.
Contact-sheet inspection checked every image at 48px and 18px; the sizing check
also exercises the smallest overview indicators and largest zoomed-in markers.
