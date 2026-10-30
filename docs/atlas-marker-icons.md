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
