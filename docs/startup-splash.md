# Startup splash and readiness

The initial HTML contains a small, local splash outside React's root. A lightweight entry module gives it a paint opportunity before dynamically importing the application. Vite also awaits the application's stylesheet. Catalog/atlas schemas and the acquisition-guidance pack are eagerly validated in that import, so their failures reach the recovery screen.

Normal reveal requires all of:

- Application import and bundled data validation.
- One shared map-sheet decode, when the optional local sheet exists.
- Initial preferences settled with validated values or their existing error/default state.
- First tracking outcome settled: selected `reading` (including cached startup) waits; missing/unsupported/stale/permission errors remain usable outcomes. No selection waits for initial discovery to settle. IPC failure exposes the existing unavailable state.
- Two animation frames after initial state settlement, allowing React portals, dock measurements and the accepted save theme to commit.
- The finite 800ms entrance animation's completion or cancellation. Then a 180ms exit completes before releasing interaction.

The first settled state/layout is terminal for this launch. Later watcher revisions, slot changes, imports and tab changes do not restart the splash. Existing tracking and preference stores remain the only owners of their workflows. Discovery now shares one in-flight scan between startup and selection, with an explicit rescan when settings mounts or Find saves is pressed. No new IPC/backend commands or persisted startup/theme state were added.

## Recovery and accessibility

The application mounts while `inert` and `aria-hidden`, not display-hidden, so it can measure layout without accepting focus/input. After exit the semantic page heading receives focus. The splash starts in the regular palette; the accepted tracked mode controls the revealed application.

Reduced motion skips both animations. A preference change during animation cancels and settles the finite animation; cleanup removes listeners. A 10-second watchdog offers Retry but never marks unfinished content ready. Pending work may still complete while the user waits. Retry disposes the run and reloads the document, so old unresolved imports/IPC cannot mutate a replacement launch or accumulate within the same run.

Required import/schema failure retains the independent recovery shell. Map decode failure offers Retry or an explicit **Continue without map artwork** choice, which applies the existing geometry-only map fallback before release. An absent private sheet is already a supported optional-artwork state. No raw errors, paths, account values or saves enter splash messages or timing marks.

All presentation is local SVG/CSS; the thread motif is project-authored, with no new third-party art or libraries. CSP and Tauri capabilities are unchanged. Current fonts are system fonts, so there is no font download. The HTML cannot cover operating-system/WebView creation before its first paint; native launch flicker is not claimed solved by browser tests.

## Validation, 25 October 2026

Ten focused tests (including the existing SaveSelection regression) covered content-first and animation-first ordering; entrance/exit separation; recovery without false readiness; fatal imports and late old-run results; explicit artwork fallback; motion cancellation; optional sheet absence/decode rejection; cached/no-save/invalid/recoverable states; deduplicated discovery; and StrictMode frame disposal. The final repository frontend gate is run by the integrating agent.

A production Chromium harness with synthetic IPC ran 21 cases: ordinary/repeated startup, reduced motion, delayed application import, delayed sheet, no saves, unsupported discovery, cached first attempt, stale/read-denied/malformed IPC, failed preferences, failed artwork, failed import, permanently pending tracking, mid-startup reduced motion, widths 2048/1280/640, 640×480 at 200% text and forced colors. All normal reveals followed the recorded prerequisites; no page errors, remote content requests or horizontal overflow were observed. It also opened all four tabs after reveal without replaying the splash. Recovery-only cases remained inert until user action; they were not counted as successful content loading.

An additional same-context cold/warm navigation run recorded:

| Phase (milliseconds from navigation) | Cold | Warm |
| --- | ---: | ---: |
| First contentful paint (splash) | 28 | 16 |
| Application/data ready | 214 | 64 |
| Initial state/layout ready | 267 | 109 |
| Shared artwork decoded | 388 | 184 |
| Entrance complete | 843 | 812 |
| App revealed after exit | 1026 | 995 |

A reduced-motion sample revealed at 364ms. In the delayed-import sample content became ready at 1700ms, artwork at 1874ms and reveal at 2057ms. The cached-read sample correctly waited until the third snapshot, revealing at 2455ms. These are single local headless measurements with mocked IPC, not native startup guarantees or statistical benchmarks. No pre-change native timing exists; the animation deliberately adds roughly 0.6–0.8 seconds to these fast content-ready examples. Slow loads incur only the exit after readiness if the entrance has already finished.

The measured initial entry was approximately 5.0KB JavaScript / 2.4KB gzip and 1.2KB CSS / 0.6KB gzip. The large application chunk remains separate and includes the newly added guidance; do not attribute that content expansion to the splash. The existing 2.6MB sheet is reused, not copied. One 2048×1581 RGBA decode is approximately 12.35MiB before browser/cache overhead; process-memory profiling was not performed. Source-only optional-sheet absence is unit-tested, not a separate native build benchmark.

Local evidence (not packaged):

- `/tmp/silksong-research/startup/measurements.json`
- `/tmp/silksong-research/startup/cold-warm.json`
- `/tmp/silksong-research/startup/holding-splash.png`
- `/tmp/silksong-research/browser/check-startup.mjs`
- `/tmp/silksong-research/browser/check-startup-timing.mjs`

Native Windows WebView launch, package/E2E automation and OS-level memory profiling remain unverified/deferred under the repository policy. No game saves or keychain entries were modified.
