# Interaction motion

Implemented 2026-10-30 after approval of the [interactive proof of concept](interaction-animation-poc/README.md). This is the maintained production behavior; the [earlier review](interaction-animation-review.md) remains the design investigation, including options that have not been implemented.

Motion is enabled when the operating system reports no reduced-motion preference. The app adds no preference, dependency, animation framework or runtime resource. Changing the OS preference to reduced motion stops active effects and leaves their final content usable. Switching it back does not replay existing content.

## Current behavior

| Interaction | Feedback | Ownership |
| --- | --- | --- |
| Hover/focus/press a control | 120 ms border/selection emphasis and a 1 px press; focus outline appears immediately. Completion-card borders and all completion backgrounds change immediately. | `design-system.css` duration/easing tokens and explicit property transitions |
| Open/close Map palette | 120 ms chevron rotation; native disclosure content changes immediately. | `RoomMap.css` |
| Open Atlas preview, narrow sheet or Progress inspector | 160 ms opacity entrance with 4 px translation on the inner detail panel. | `DetailsPanel.tsx` |
| Open full details or another shared native detail dialog | 140 ms opacity entrance with 4 px translation, after native modal opening/focus. | `DetailsDialog.tsx` |
| Choose another overlapping location | 120 ms summary emphasis after immediate selection/text updates. The collected row stays green when hovered or selected. | `AtlasLocationCallout.tsx` |
| Finish a requested inspection copy/export | 200 ms emphasis on the existing outcome message. Success, failure and cancellation reflect the actual resolved operation. Repeating the same outcome is a new acknowledgement. | `InspectionExport.tsx` |

The focused `useInteractionAnimation` hook owns one animation per small target, cancels on replacement/unmount/live reduced motion, and retains no animated styles. Callers supply explicit interaction revisions; summary and export effects have no initial trigger. Detail surfaces animate when opened, not when their content updates. No operation, text update, focus change or dismissal waits for motion to finish. An unavailable animation API falls back to immediate content.

CSS motion is enabled only under `prefers-reduced-motion: no-preference`. Under reduction, `transition: none` and `animation: none` remove active CSS effects, including transitions that began before the preference changed. Focus rings, checked states, selected borders, status text and collected styling remain available.

## Deliberate limits

- Saved snapshot polling, startup, stale/health labels, counters and acquired-state changes do not trigger entrances or celebration effects. Progress completion borders are excluded from decorative border transitions.
- Filters and group checkboxes update directly. There is no per-item/list stagger or animated filter removal.
- The world map, artwork pieces, markers, wheel/drag/keyboard navigation and browser fullscreen transition retain their existing rendering. No map travel, zoom interpolation, geometry tween or broad `will-change` allocation was added.
- Preview positioning belongs to the unchanged outer Atlas callout; only its inner panel moves. This preserves the fixed narrow sheet, dock clearance and fullscreen ancestry. Both screen sizes use a 4 px entrance rather than the prototype's slightly larger narrow offset.
- The prototype's general simulated feedback became real copy/export acknowledgement only. Inspection, reset and slot selection retain their existing feedback; no speculative success message or additional workflow was introduced.
- Dialogs close immediately and restore opener focus. Nonmodal panels keep the existing focus-ownership rule: closing after focus moved to a filter must not steal it back.

## Verification

Unit regressions cover explicit-trigger versus snapshot-driven rendering, replacement/unmount cancellation, reduced motion at entry and during motion, immediate status updates, dialog cancellation/reopen, nonmodal focus restoration, deliberate overlap selection and deferred export outcomes. Existing details/navigation/filter tests remain in the full gate.

An optional browser runner exercises the production build with entirely synthetic IPC and in-memory preferences. It never starts Tauri, reads a save, writes an app preference, uses the clipboard or exports a file:

```sh
npm run build
python3 -m http.server 8915 --bind 127.0.0.1 --directory dist
# In another terminal, using an existing Playwright installation:
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node scripts/verify-interaction-motion.mjs
```

`PREVIEW_URL` overrides the local server address and `PREVIEW_ARTIFACTS` selects the output directory (default `/tmp/interaction-motion`). Do not expose the development server publicly. The runner blocks requests outside that origin. Screenshots may include private local artwork, so they are local evidence and are not committed.

The browser checks keyboard disclosure, overlap selection, native dialog Escape/focus restoration, rapid close/reopen, live reduced-motion cancellation for CSS and Web Animations, no replay on polling, cross-navigation, desktop/narrow/fullscreen layout and actual export outcome handling through synthetic IPC. Frame-interval samples around preview entrances are an observational check, not a comparative benchmark, native WebView result or claim of improved frame rate.

### Recorded result

On 2026-10-30 the complete local gate passed: version and boundary checks, 4 Python tests, lint, production build, 290 frontend tests (one worker), Rust formatting, Clippy and 53 Rust tests. The build retained its existing large-chunk advisory. No native package/E2E claim is made.

The production browser runner passed in headless Chromium at 1440, 640 and 390 pixels, including fullscreen at each size. Local screenshots were inspected for collected-green preservation, focus visibility and narrow-sheet dock clearance. A 220 ms sampling window after opening each preview produced 39 frame intervals: median 16.668 ms, p95 16.800 ms. This small, unthrottled synthetic sample has no baseline and cannot establish native smoothness or an FPS improvement. The runner writes fresh timing summaries alongside local screenshots for reproduction.

The same local build's main application bundle changed from 3,975.65 kB / 437.27 kB gzip to 3,976.65 kB / 437.67 kB gzip; application CSS changed from 46.13 kB / 9.34 kB gzip to 46.97 kB / 9.49 kB gzip. No image or dependency was added. These are Vite output sizes, not an installer-size or memory benchmark.
