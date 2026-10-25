# Atlas marker screen dimensions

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
