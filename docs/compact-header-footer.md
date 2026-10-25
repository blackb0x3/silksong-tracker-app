# Compact headers and saved-statistics footer

The page identity stack and Progress global summary duplicated the persistent dock. Removing those blocks brings task content earlier without enlarging the footer. Each tab retains a semantic H1, and the selected navigation tab identifies the current view. Local search, filters, inspection inputs and Help links remain above their content.

The footer retains explicit save slot, game mode, health and cached/last-read context. The full Steel Soul palette remains selected-save driven. Shell shards join the wide-screen statistics. **Saved stats** opens a native modal with every metric and the explanation distinguishing catalog totals from game completion. This button remains available when inline metrics are hidden or truncated at smaller widths. Escape/close restores focus. Imported inspection data never replaces these tracked-save values.

Atlas controls wrap naturally instead of forcing a second row. Map help and accessible marker lists occupy a compact tools strip within the map container, including fullscreen. Expanded lists scroll within a bounded height. Canvas sizing subtracts that strip and the actual shell bottom reserve; previously the canvas filled space that was also used by below-map paragraphs and shell padding. Selected-scene controls and placement warnings remain available. Short windows retain a usable minimum canvas, so intentional scrolling can remain there.

## Validation

Build, lint and focused shell, stats-dialog, Progress and viewport tests passed. Regression tests cover full metric access, stale/cached/no-save changes in an open dialog, Escape/focus return, stable mode updates, and viewport sizing across scroll and tools height changes. The coordinating agent also passed all 178 frontend tests and the read-only version check. Backend code was unchanged; no native/package validation was added.

Browser checks used synthetic IPC, locally served production assets and headless Chromium, without game-save writes or external content. At 1080px height, all four tabs passed at widths 2048/1280/640 in Classic and Steel Soul. The dock stayed **95px** high, matching the previous layout. No horizontal overflow or browser errors occurred.

| Content start / width | 2048px before → after | 1280px before → after | 640px before → after |
| --- | --- | --- | --- |
| Progress sections | 209 → 102px | 244 → 102px | 534 → 214px |
| Atlas canvas | 188 → 132px | 233 → 176px | 330 → 224px |
| Save preview | 200 → 160px | 200 → 160px | 621 → 458px |
| Help content | 168 → 105px | 168 → 105px | 334 → 148px |

Compared with the investigation baseline, Progress document height fell by 107/142/320px. Atlas document height fell from 1194/1218/1266px to **1080px**, eliminating ordinary page overflow in those windows; its canvas also became larger. Help document height fell by 64/63/186px. Save data already fit at that height, so its improvement is earlier preview access rather than a claim of reduced document scrolling.

Additional checks covered all tabs with no save, cached, stale and long numeric values at 640×540 and at 1280×600 with 200% root text size. No horizontal overflow occurred; at enlarged text the existing dock fallback moved it into document flow (188px height), preserving access instead of covering the viewport. Saved stats remained operable in every case. Interactive checks covered native fullscreen enter/exit and mode identity, uninterrupted Atlas typing, Map help, accessible-list selection and callout close, unlocked individual scenes, scene help inside fullscreen, and stats dialog focus return.

This is browser validation, not native WebView/E2E certification. Text enlargement was root-font scaling, not an OS accessibility setting. Large expanded lists, warnings and deliberately short windows can still require scrolling.

Local reproducible evidence (not bundled):

- `/tmp/silksong-research/browser/check-compact-header.mjs`
- `/tmp/silksong-research/compact-header/{0,1}-{2048,1280,640}-{Progress,Atlas,Save-data,Help}.png`
- `/tmp/compact-header-results.json`
