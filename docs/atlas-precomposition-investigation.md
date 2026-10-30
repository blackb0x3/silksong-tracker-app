# Precomposed atlas image investigation

30 October 2026. Baseline: `b60bc92`, the world-only Atlas.

**A one-off composition can replace the 733 baseline artwork images with one image.** The prototype preserved source resolution, reduced the image file from 2.63 MB to 1.53 MB, and reduced measured browser main-thread task time by about 19% during whole-map interactions. It did not demonstrate a higher frame rate or faster cold image decoding.

**One fixed baseline image is not a correct replacement for every coverage mode.** The saved unlocked view uses different rough-map and conditional drawings. Clipping the complete image to unlocked rectangles visibly changes those drawings and reveals artwork that the current renderer does not show. A production change must preserve that distinction.

No production renderer or artwork-preparation workflow was changed. The scripts in [atlas-precomposition](atlas-precomposition) are an isolated investigation harness, not another supported content pipeline. Private derived images and screenshots remain outside the repository.

## Composition and alignment

The [current renderer](../src/components/WorldMapLayers.tsx) draws each selected sprite through a nested SVG viewport. The prototype uses the same ordered baseline pieces and cell metadata from [world-atlas.json](../src/content/world-atlas.json): crop the source sheet at `sheetX/sheetY`, alpha-composite at world `x/y`, and retain transparent gaps. Later pieces retain the same draw order as the SVG implementation.

The source is 4096 × 3162 pixels displayed in a 2048 × 1581 logical sheet, so the prototype uses **two pixels per world unit**. All selected cell coordinates are integral. No downsampling, inferred placement or coordinate rounding was needed.

Baseline artwork occupies world bounds `x=106`, `y=141`, `width=2506`, `height=1776`. Cropping unused margins gives a **5012 × 3552** image. One SVG image positioned at those world bounds aligns with existing markers; the overall map extent remains 2744 × 2185. A full-extent image would be 5488 × 4370 and waste transparent pixels.

The one-off operation took about **44 ms to compose**, plus **3.51 seconds to encode lossless WebP**, on this machine. PNG encoding took 2.39 seconds. These are single preparation measurements, not steady-state app costs. Both encodings were decoded and compared byte-for-byte against the composed RGBA bitmap. Synthetic tests also verify crop coordinates, world offset, alpha order, transparent gaps, refusing incompatible scale and preserving existing outputs.

| Artwork | File bytes | Pixel dimensions | RGBA-equivalent bitmap size |
| --- | ---: | --- | ---: |
| Existing packed WebP | 2,628,746 | 4096 × 3162 | 49.41 MiB |
| Composed lossless WebP | 1,531,506 | 5012 × 3552 | 67.91 MiB |
| Composed PNG | 2,471,200 | 5012 × 3552 | 67.91 MiB |
| Uncropped full-world image | Not encoded | 5488 × 4370 | 91.49 MiB |

Lossless WebP is **41.7% smaller on disk**, but its decoded pixel area is **37.5% larger** because geographic layout is less densely packed than a sprite sheet. The smaller file also omits 314 sprite cells not used by the baseline; it is not a lossless repack of every alternative drawing in the original sheet. These bitmap figures are arithmetic estimates, not measured process or GPU memory. If both the original sheet and the new WebP ship for separate modes, artwork grows to **4,160,252 bytes**, and decoding both has a combined RGBA-equivalent size of **117.32 MiB**. The measured 1.53 MB file is not an unconditional bundle saving for that hybrid design.

## Measured interaction performance

The experiment used the same production build, synthetic progress, all available marker types and 1920 × 1080 browser viewport. The original and candidate kept identical marker/UI trees; only the artwork geometry was replaced in a disposable browser DOM. Whole-map markers formed 433 groups at the measured view; the synthetic unlocked view had 44 groups. Replacing DOM artwork after app mount isolates drawing overhead but does not model production startup or React allocation changes.

Environment: Chromium **156.0.8078.4**, Linux/WSL2, device scale factor 1, headless **ANGLE SwiftShader software rendering**. There were five runs per mode/variant, with alternating variant order. Each run dispatched 60 keyboard pans and 60 wheel zooms, waiting for two animation frames after each event. The table shows medians across runs. Full per-run metrics are in [results.json](atlas-precomposition/results.json).

| Measurement | Existing pieces | One composed image | Interpretation |
| --- | ---: | ---: | --- |
| Whole-map artwork images | 733 | 1 | Markers remain separate and interactive |
| Whole-map geometry descendants | 2,201 | 1 | Removes nested viewports and unused clip rectangles |
| Whole-map main-thread task time over 120 events | 1.584 s | 1.288 s | **18.7% lower** in this experiment |
| Whole-map JavaScript time | 0.296 s | 0.304 s | No JavaScript improvement demonstrated |
| Whole-map layout time | 0.360 s | 0.381 s | No layout improvement demonstrated |
| Whole-map median pan sample | 33.3 ms | 33.3 ms | Both hit the two-frame measurement floor |
| Whole-map median zoom sample | 33.3 ms | 33.3 ms | No frame-rate improvement demonstrated |
| Long tasks during measured events | 0 | 0 | Neither produced a task exceeding 50 ms |

The result supports reduced artwork rendering overhead, not a claim of a 19% frame-rate increase. The total task metric includes work beyond JavaScript/layout; it does not isolate GPU time. Existing marker grouping and other app work remain. Native WebView2 hardware rendering may differ substantially from this software-rendered browser.

For the 13-piece synthetic purchased-but-unmapped Moss Grotto view, a clipped baseline prototype reduced geometry descendants from 41 to 16 and median task time from 0.289 s to 0.269 s. **That candidate is visually incorrect**, so its small timing change is not a usable optimization result. A correct retained-piece fallback would keep the existing behavior and costs in this mode.

## Load and decode results

Five independent fresh browser contexts loaded each image over the same local HTTP server and awaited `Image.decode()`. Each then created another image with the same URL to measure warm reuse. This is browser-cache-cold local transfer plus decode, not a cold filesystem test or end-to-end Tauri startup benchmark. [The decode API](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode) establishes when image data is ready for use; it is not a GPU-memory measurement.

| Image | Median cold load and decode | Median warm decode |
| --- | ---: | ---: |
| Packed WebP | 106.0 ms | 0.3 ms |
| Composed lossless WebP | 112.5 ms | 0.2 ms |
| Composed PNG | 93.8 ms | 0.3 ms |

The composed WebP was smaller but did **not** decode faster in this sample. PNG decoded faster here but saved relatively little disk space. The production build was not changed to select either file at startup; its existing source sheet preloader remains untouched. Any implementation needs a separate end-to-end startup measurement with only the intended assets preloaded.

## Visual correctness and coverage limitations

Whole-map before/after screenshots were inspected at fit view, a close Bellhart view and a Moss Grotto detail view. Placement, transparent gaps and drawing order remained consistent. The source pixel density is unchanged, so zooming in does not sacrifice source detail. Browser screenshots are not byte-identical: resampling one large image differs from resampling/clipping many smaller viewports. Mean absolute per-channel error was below 0.58/255 at fit and below 0.042/255 in the inspected close views. Those averages are evidence for the inspected views, not a proof that every pixel at every zoom is equivalent.

The unlocked-view difference is structural, not resampling noise. The existing reveal registry references **281 rough sprite cells**, all absent from the 733-piece baseline, and **33 additional whole/conditional cells** outside that baseline. In the synthetic Moss Grotto view, all 13 selected cells were rough alternatives. The correct renderer showed dashed outlines; the baseline-plus-mask prototype showed filled rooms and neighboring fragments inside the clip rectangles. At the inspected Moss Grotto detail view, mean absolute RGB differences were approximately 4.96/5.41/1.92 per channel, with obvious visible errors.

The same general risk applies to region/visited filtering: a rectangular mask over flattened artwork can retain pixels belonging to an excluded overlapping piece. Exact source piece filtering is not necessarily equivalent to clipping a complete image. Shape semantics, alternative art, saved unlocks and ownership associations must remain in the model even if they no longer produce individual DOM images.

The composed image decoded and rendered successfully in the tested browser. Its reported WebGL maximum texture dimension was 8192; the 5012-pixel width fits that reported limit. This is not certification of SVG compositor limits on every device. Canvas/image size limits and GPU tiling are implementation-dependent; a lower-capability device may require internal tiling or a fallback. No native GPU allocation was measured. CDP JavaScript heap values are retained in raw per-run evidence but are not used as total-memory claims: GC timing differs, and the DOM-replacement prototype retains the original React model.

## Recommended implementation direction

For **whole-map, unfiltered baseline artwork**, the measured result justifies a one-image fast path. Generate the private lossless WebP during explicit local artwork preparation, then render it as one SVG image under the existing interactive marker layer. Keep pan/zoom, markers, overlap handling and saved facts unchanged.

Do not regenerate it at every launch. A companion manifest should record the sprite-sheet hash, geometry hash, ordered piece selection, source revision, world bounds, resolution, composer version and output hash. Reuse only a matching artifact. On a stale/missing artifact, use a truthful fallback or require explicit regeneration; never silently combine a new sheet with old geometry. The prototype records source hashes and bounds but is not a complete production stale-artifact validator.

If **every mode must avoid per-piece DOM rendering**, use a separate investigation of a cached composite for the actual selected piece set: draw the selected source crops onto a canvas only when reveal/region/visit state changes, then reuse that single canvas/image during pan and zoom. That can preserve alternate drawings while removing individual SVG artwork nodes, but it is not one immutable file for all possible saved states. It also retains the sprite sheet and needs measured recomposition latency, memory and rollback invalidation. This experiment does not establish those costs.

A simple fixed image plus reveal rectangles should **not** ship: the visual comparison demonstrated incorrect unlocked information. Prebaking all reveal combinations is also unsuitable because the selection depends on many independent saved fields. Tiling the composed map is a fallback for size/memory limits, not the first choice when one image works; it would trade some DOM/asset complexity for smaller resident surfaces and requires its own benchmark.

Any new private derived asset must be gitignored and covered by the public-build artwork guard. Composition does not change Team Cherry's artwork ownership. No generated map images or screenshots belong in public commits or public bundles under the project's MIT license.

## Reproduction

Prerequisites: the existing private local sheet, a current production `dist`, Python with Pillow/WebP support, and an external development directory with Playwright/Chromium. No new project runtime or build dependency was added. The measured environment reused its existing Pillow 13.0.0 and Playwright installations. All outputs containing artwork must be outside the repository.

1. Create a fresh external study directory and copy `dist` into its `app/` child. Copy the private source sheet to `app/study/sheet.webp` **after** the next command creates `study/`.
2. Run `python docs/atlas-precomposition/compose.py src/content/world-atlas.json src/assets/maps/pharloom-pieces.webp /tmp/atlas-study/app/study`. This creates the private PNG/WebP and composition manifest and refuses to overwrite existing artifacts.
3. Add a minimal blank HTML page at `app/study/blank.html`. Serve the external `app/` directory on a local port: `python -m http.server 8921 --bind 127.0.0.1 --directory /tmp/atlas-study/app`.
4. Copy `docs/atlas-precomposition/benchmark.mjs` into the external directory where Playwright is installed. Run `node benchmark.mjs /absolute/path/to/repository 8921 /tmp/atlas-study`. It uses synthetic IPC, blocks external requests, records five alternating runs and writes private screenshots and measurements. It does not change application source, preferences or saves. `STUDY_REPETITIONS=1 STUDY_EVENTS=0` runs only the shorter visual/decode probe.
5. Run `python docs/atlas-precomposition/summarize.py /tmp/atlas-study /tmp/atlas-study /tmp/atlas-study/summary.json`. The two directory arguments allow a separate visual rerun; the recorded study used one after correcting the Moss Grotto screenshot's framing. The summary contains numbers and hashes, not artwork.
6. Run synthetic composition checks with `PYTHONDONTWRITEBYTECODE=1 python -m unittest discover -s docs/atlas-precomposition -p test_compose.py` in the Pillow environment. Stop the local server after inspection.

The measurement harness replaces the artwork DOM after mounting the unchanged app. It is intentionally not a production renderer patch; it cannot establish end-to-end startup, installed-package size, long-session native memory or alternate-state rendering correctness. The whole-map result is promising, and the unlocked-view counterexample is conclusive for the simple fixed-image mask approach.

## Validation

Three synthetic composition tests passed. The complete local gate passed: version and boundary checks, four Python safety tests, lint, production build, **284 frontend/importer tests across 73 files**, Rust formatting, strict Clippy and **53 Rust tests**. Vitest used `npm run test -- --maxWorkers=1`. An initial lint run caught redundant browser-global declarations in the research harness; those declarations were corrected and the complete gate rerun passed. The existing production-build large-chunk advisory remains.

The production renderer remains unchanged. No dependency was added, and no package/native E2E validation was introduced. No real save, game installation, credentials or app-owned state was accessed or modified. Existing `concept-art/` and `tasks/` remain untouched.
