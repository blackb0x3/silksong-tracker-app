# Atlas marker screen dimensions

## Current zoom responsive sizing

30 October 2026. The world atlas uses `world-map-markers` (individual-scene rendering is retired). Its circle radius grows with zoom instead of staying fixed on screen: `clamp(1, 9 × sqrt(scale), 18)` CSS pixels, where `scale` is the actual SVG screen transform in CSS pixels per map unit. The minimum **1 means radius**, so the smallest visual circle is 2 CSS pixels across. A radius of 9 pixels at 1:1 scale retains the earlier baseline; the 18-pixel maximum prevents very close views from obscuring the map. The square-root curve grows more slowly than the underlying map geometry. Window/fullscreen resizing changes the actual map scale and therefore the visual radius too; panning does not.

The same helper supplies circle, icon/count and overlap dimensions. A transparent hit circle retains at least the previous 18-pixel screen diameter when visual circles shrink; larger visuals expand the hit circle. Overlap grouping uses that actual hit diameter so adjacent tiny markers cannot leave hidden, overlapping click targets. Exact duplicate coordinates remain grouped even if the SVG screen transform is temporarily unavailable. Individual locations remain keyboard-selectable through the map and accessible list.

`useMapMarkerSize` continues to update inherited SVG properties rather than rewriting every marker. Images and numeric group labels scale in proportion to the visual radius. Coordinates, saved preferences and completion facts are unchanged; no marker-size preference existed before this change.

Regression coverage includes remembered/fit aspect ratios, zoom direction, pan/reset, resize/fullscreen, invalid or unavailable screen transforms, min/max visual radius, independent minimum hit radius, and overlap separation at the new zoom threshold. The measurements below describe the superseded fixed-size implementation and are retained as historical evidence, not current size/performance guarantees.

The 30 October checks preceding removal of individual-scene rendering used synthetic IPC with external requests
blocked. All 22 scene/world measurements matched the visual-radius and hit-radius
rules within 0.02 CSS pixels, including remembered views, reset, zoom button/wheel,
pan, resize, fullscreen, and the permitted zoom extremes. At 1,100 × 760, the world
circle diameter changed from 3.97 pixels at the furthest zoom-out to 30.77 pixels
at the closest zoom-in; its hit diameter remained 18 pixels at the small end.
The scene view reached the 36-pixel diameter ceiling. Keyboard activation still
opened location details. These are browser geometry checks, not native WebView
performance or touch-target guarantees.

The coordinated final local gate passed: 280 frontend/importer tests across 69
files with `npm run test -- --maxWorkers=1`, 52 Rust tests, four Python tests,
versions, boundaries, lint, build, Rust formatting and strict Clippy. The first
frontend run exposed ten assertions tied to the old renderer (all SVG images
assumed to be artwork, or completion represented by a text checkmark). They now
check artwork layers and completion-image badges while preserving acquisition,
filter, rollback and focus assertions; the complete rerun passed.

## Previous fixed size implementation

Fit/reset previously changed the visible icon size because marker dimensions were derived from viewBox width (world) or maximum extent (scene). SVG fits the viewBox into the canvas while preserving its aspect ratio. Resetting a remembered wide view to the whole map changes which axis limits the scale; window resizing and fullscreen can change that scale too. The earlier performance check only covered zoom at a constant aspect ratio.

Markers now use an **18 CSS-pixel circle diameter and 14 CSS-pixel font size** in both views. The shared viewport reads the actual SVG screen transform and updates two inherited CSS properties. The existing non-scaling outline remains unchanged. No per-marker attributes, memoized geometry, or marker subtrees are rewritten during zoom. Resize observation and fullscreen changes refresh the dimensions; panning needs no sizing update. The circle hit region follows the same fixed diameter.

## Verification

Headless Chromium, production build, synthetic IPC snapshot, offline requests only. World mode retained 3,213 markers and 733 artwork pieces; Tut_02 scene mode retained 10 markers and one piece. Numeric measurements used the actual rendered circle bounding rectangle and computed font size multiplied by the SVG screen transform.

| World view action | Before: circle diameter | After: circle diameter |
| --- | ---: | ---: |
| Remembered wide view | 33.48 px | 18 px |
| Fit/reset | 17.18 px | 18 px |
| Resize from 1,920 × 1,080 to 1,100 × 760 | 8.26 px | 18 px |

Both modes maintained the same dimensions across remembered view loading, fit/reset, zoom button, wheel zoom, pan, resize, fullscreen, fullscreen reset, and fullscreen exit. Maximum observed circle error was 0.00013 px; computed font size stayed within 0.00005 px of 14 px. Keyboard marker activation still opened the details action, with no page errors. Regression tests cover aspect-ratio changes, unavailable screen transforms, lifecycle cleanup, and unchanged marker child nodes.

Repeating the existing all-markers performance benchmark gave median pan samples of 33.4 ms, zoom samples of 62.2 ms, and JavaScript time of 0.037 s over 48 events across three runs. The prior width-derived sizing build measured 33.3 ms, 51.4 ms, and 0.029 s respectively. Larger readable glyphs and screen-transform measurement add rendering work, while the earlier removal of whole-map React reconciliation remains intact (the pre-optimization JavaScript baseline was 1.497 s). Samples wait two animation frames and are not FPS measurements. Native WebView testing remains deferred.

## Reproduce

With Playwright available in the development environment, serve a production build locally and run `node docs/atlas-marker-sizing/verify.mjs 8783 /tmp/marker-size.json --strict`. This uses no real save and requires no new app dependency. Optional local artwork must be available to reproduce the artwork counts. Raw before/after geometry measurements are in `atlas-marker-sizing/before.json` and `after.json`.
