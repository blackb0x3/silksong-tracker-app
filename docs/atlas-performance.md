# Atlas interaction performance

Historical measurement: subsequent overlap grouping and zoom-responsive image
markers changed rendering behavior. See [marker sizing](atlas-marker-sizing.md)
and [scene maps](scene-maps.md) for current behavior; the timings below are not
performance guarantees for the current renderer.

Measured in headless Chromium on 2026-10-25 with synthetic saved progress, the bundled catalog, all item types, whole-map coverage, 1,920 × 1,080 viewport, and the same world view. Each of three fresh pages retained **3,213 eligible markers and 733 artwork pieces**. No location limit, clustering or viewport culling was introduced.

| Median across three runs | Before | After |
| --- | ---: | ---: |
| Pan event sample | 65.6 ms | 33.3 ms |
| Wheel zoom event sample | 79.7 ms | 51.4 ms |
| JavaScript time across 48 events | 1.497 s | 0.029 s |
| Browser task time across 48 events | 3.138 s | 1.686 s |

Each event sample waits for two animation frames, so these numbers include a roughly 33 ms frame floor and are not frame-rate measurements. Each run alternates 24 keyboard pan and 24 wheel zoom events. The runs use production builds with mocked IPC, no external network requests, and identical fixture/view conditions. The complete production output grew from 5,075,599 to 5,076,794 bytes (+1,195 bytes, including the sibling search fixes); required artwork is unchanged. Browser layout and paint still dominate zoom with thousands of SVG elements. These are comparative Chromium results, not native WebView guarantees.

The original implementation rebuilt world placements and marker filtering and reconciled every sprite and marker on every view change. Saved item state also repeatedly scanned the complete item array. The optimized version memoizes placement/filtering, isolates static geometry and marker React layers, and indexes immutable saved item snapshots using a WeakMap. Zoom radius and font size inherit from one parent group, keeping screen-space marker sizes stable without rewriting each marker. All keyboard targets and the accessible marker list remain available.

Chromium verification found 3,213 markers before and after zoom; a sample circle remained 17.1796 px wide and its glyph remained 6.875 px wide. Enter on the marker still opened its location callout and details actions. Regression tests verify no subtree mutations during pan/zoom, selection fitting without viewport remount, query-only changes preserving the view, and fresh/rollback/missing snapshot states.

## Reproduction

`atlas-performance/benchmark.mjs` requires Playwright in the development environment (it is not an app/runtime dependency). Serve separate before/after production `dist` copies on local ports, then run the script with the port and JSON output path, for example `node docs/atlas-performance/benchmark.mjs 8780 /tmp/atlas-before.json`. The optional private local artwork must be available in both builds to reproduce the 733 image pieces. The script writes one CPU profile alongside its JSON; profiles are not committed. Raw samples are in `atlas-performance/before.json` and `after.json`. No real save is accessed or modified.
