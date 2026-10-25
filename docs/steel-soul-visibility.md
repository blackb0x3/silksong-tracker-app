# Steel Soul visibility investigation

25 October 2026. Research/design recommendation only; no production theme, parser or IPC changes. Reviewed the selected Progress/Atlas design language, shared shell, saved-mode projection and snapshot/cache lifecycle. Source baseline includes `f041244`, which already makes completed-card symbols green checks.

## Finding and evidence

This is feasible with existing data. The problem is visibility, not missing save information. [`gameMode`](../src/lib/progressSelectors.ts) explicitly maps normalized `permadeathMode` **0 → Classic**, **1 → Steel Soul**, everything else → Unknown. The [R05 record](R05-prove-freshness-of-item-and-world-discovery-signals.md) records the user's confirmation of the real-save mode-1 interpretation; [R06](R06-verify-save-dependent-tracker-behavior.md) separately records reference UI behavior under synthetic 0/1 values. No additional interpretation of other numbers, death state, or difficulty is justified by this review.

[`decoder.rs`](../src-tauri/src/tracking/decoder.rs) projects the bounded optional integer, [`ipc.ts`](../src/lib/ipc.ts) validates it, and [`cache.rs`](../src-tauri/src/tracking/cache.rs) keeps it within each selected profile's progress. [`TrackingState`](../src-tauri/src/tracking/mod.rs) clears progress on an explicit selection-generation change, restores profile-matched cached progress at launch, and retains last valid progress on later read failure. The mode is already available across tabs from the shared snapshot, without another file read, watcher, command or payload.

[`CompletionTracker`](../src/components/CompletionTracker.tsx) currently shows the small Progress-only badge. [`SavedStatusDock`](../src/components/SavedStatusDock.tsx) already computes mode for goal filtering but does not display it. [`AppMainLayout`](../src/components/AppMainLayout.tsx) can supply one mode presentation to the shell, headers, dock and fullscreen Atlas consumers. Existing mode-specific catalog filtering must remain unchanged; changing a decorative palette is not a reason to change acquisition/count rules.

## Three concrete options

| Option | Appearance | Benefit / cost |
| --- | --- | --- |
| A — prominent identity only | A clear `STEEL SOUL · Tracked save · Slot 2` identity line beside/below each page title, and `Steel Soul · Slot 2` in the persistent dock. Retain current copper/teal colours. | Smallest styling impact, readable without colour, but peripheral recognition relies on reading the label. |
| **B — identity plus steel accents (recommended)** | Option A plus silver/ice-blue accent text, border and selected-navigation treatment for Steel Soul. Preserve dark teal surfaces, typography, map artwork and semantic colours. | Clearly distinguishes modes at a glance while retaining the user's chosen design. Existing token system makes this bounded. |
| C — complete steel palette | Option B plus slate-blue canvas/panels and cooler body text. | Most pervasive difference, but requires more all-tab/overlay contrast and visual regression review; greater departure from selected concepts. |

The [standalone comparison](steel-soul-visibility/preview.html) is an original local HTML design artifact, not a feature or copy of private game artwork. It compares one identical synthetic record/slot in all three options. It needs no network or dependencies. Names and states are illustrative.

Recommendation: **B**, with a clear mode label in every tab's shared heading and dock, plus a small explicit mode label inside the Atlas fullscreen toolbar (the outside shell is not visible in fullscreen). Use the exact words **Steel Soul** and **Classic**, not only an emblem. A small original outline emblem can reinforce the label but is optional; do not import game art or use a green check/red warning icon as the mode icon. Do not use flashing, pulsing, danger-red backgrounds or permanent warning toasts. Steel Soul is a save mode, not a tracker fault.

## Palette and measured contrast

Option B overrides only these identity/accent tokens:

| Token | Classic/current | Steel accents |
| --- | --- | --- |
| `--accent` | `#d0a576` | `#b9d5e5` |
| `--border` | `#8c7863` | `#8099a8` |
| `--focus` | `#f6c88d` | `#dfedff` |
| `--selected` | `#65472e` | `#314958` |

Keep canvas `#091a20`, surface `#16292f`, raised surface `#20343b`, inset `#0d2026`, hover `#29424a`, body `#eee3cc`, muted text `#b8c5c5`, success **`#b3d39b`**, and danger `#f0a398`. In particular, the completed-card check remains green. Do not colour-shift or recolour map sprites/region outlines or category marker types to communicate save mode.

Option C additionally uses canvas `#101820`, surface `#1b2835`, raised `#243747`, inset `#14212c`, hover `#2b4354`, body `#e7eef4`, and muted `#bbcbd8`. The proposed accent tokens stay as B.

The reproducible [contrast experiment](steel-soul-visibility/contrast.mjs) calculates WCAG sRGB relative-luminance ratios for opaque token pairs, minimum over canvas/surface/raised/inset/selected/hover. [Full results](steel-soul-visibility/contrast.json):

| Foreground or boundary | B minimum | C minimum |
| --- | ---: | ---: |
| Body text | 7.42:1 | 8.06:1 |
| Muted text | 5.32:1 | 5.69:1 |
| Accent text | 6.16:1 | 6.16:1 |
| Unchanged success green | 5.71:1 | 5.71:1 |
| Unchanged danger text | 4.67:1 | 4.67:1 |
| Focus | 7.95:1 | 7.95:1 |
| Panel border against ordinary panel surfaces | 4.36:1 | 4.11:1 |

These are palette calculations, not whole-app accessibility certification. Transparency, sprites, disabled opacity and non-token hardcoded backgrounds need rendered checks. The current Classic palette also has a pre-existing low-contrast edge case: danger text on selected brown measures 4.17:1, and accent text on that same background measures 3.74:1. This research does not change Classic; implementation should check actual selected-card/error usage and fix the relevant local treatment if these combinations render ordinary text, without weakening semantic colours. Standard body text remains 6.61:1 minimum; existing green check remains 5.10:1 minimum in Classic.

## State and lifecycle contract

| Snapshot condition | Mode presentation |
| --- | --- |
| Fresh selected progress, 1 | Steel Soul label and chosen Steel Soul accents. |
| Fresh selected progress, 0 | Classic label and current copper theme. |
| Same selected profile restored from cache | Retain its known mode, explicitly labelled `Cached mode/progress`; do not imply a successful current read. |
| Read failure, missing file, unsupported replacement or disconnected IPC with last valid progress | Retain **last read** known mode only with the existing stale/error/cached context visible. No claim that the currently unreadable file still has that mode. |
| Selecting another slot/account or forgetting selection | Old mode/theme clears with existing generation reset; never carry Steel Soul identity into the newly selected unknown profile. |
| Selected save has missing/unsupported numeric mode | `Mode unknown`, neutral base styling; do not interpret unknown as Classic. |
| No selected save | `No tracked save`, neutral styling; no claim about in-game mode. |
| Explicit Save data inspection/import | Show inspected mode only within inspection if already supported; never change the tracked shell theme from imported JSON. |
| Reading a valid different mode in same selected slot | Update mode and styling atomically from the accepted snapshot; no animation, focus reset or remount. |

The explicit text must survive high contrast/forced colours, 640×480 and 200% text size, and the dock's oversized in-flow fallback. It must not be tucked into the statistics that disappear below 800 px. Announce actual mode/selection changes once through a suitable shared status message, not on every polling tick, tab switch or CSS change. Keep the current read-health message visible alongside mode and avoid multiple competing live regions.

## Bounded implementation plan

One local follow-up ticket **V10** is enough after choosing the option. Use the existing `gameMode` selector (or a narrow derived presentation helper), not a new state owner or separately persisted mode/theme preference. A common ancestor or explicitly propagated `data-save-mode` provides inheritance to the dock, main content, settings/details dialogs and nested fullscreen map; putting overrides only on `<main>` would miss the sibling dock/settings dialog. Do not change React keys when mode changes, or restart polling.

The existing token architecture supports this without a broad stylesheet rewrite. Component consumers may need a few hardcoded visual treatments changed to token references, but backend decoding and IPC schema need no change. Avoid overriding success/danger tokens. Scope this work to the shared shell/header/dock, fullscreen mode indicator, small Progress badge cleanup, and focused mode lifecycle/contrast tests.

Suggested verification: synthetic 0/1/null/future mode fixtures; cached/stale/unsupported-with-previous-progress; unknown → Steel Soul → Classic; selection switch and reset; all four tabs; imported JSON isolation; fullscreen; colour-independent labels; 640×480/200% dock fallback; changed mode does not remount active controls or alter item counts beyond existing mode selector behavior. Use existing test/browser infrastructure. No real save/keychain writes or native test framework is needed.

## Verification performed

`node docs/steel-soul-visibility/contrast.mjs` passes its proposed-palette assertions and reproduces the committed JSON results. Report/ticket relative links and whitespace pass. The standalone preview was rendered in isolated Chromium at 1500 px and 640 px widths with no script errors or horizontal overflow; the local capture `/tmp/steel-soul-options.png` was visually inspected. It uses only original HTML/CSS, no game art or real save data. No application code, dependency or production runtime behavior changed, so the application gate was not repeated for this documentation-only investigation.

## Outcome

The existing data can support this immediately; there is no new game-research blocker. **The outstanding choice is visual: A, B or C, with B recommended.** The request was to investigate, so no production mode indicator/theme was changed. This report, original palette experiment, and local follow-up ticket make the implementation decision reviewable.

## Implemented choice: full steel palette (V10)

The user selected **Option C**, superseding the earlier Option B recommendation.
Known mode `1` now applies the full slate/silver palette through the shared shell
ancestor. Mode `0`, unknown/future mode and no selected progress retain the existing
copper/teal tokens. The page heading, persistent dock and fullscreen Atlas include
explicit mode text. The redundant Progress-only badge has been removed.

`trackedMode` derives presentation directly from the existing accepted snapshot;
there is no additional mode state, persistence, watcher or IPC command. Cached and
last-read progress are explicitly qualified. Selection clearing clears the theme,
and imported inspection cannot change it. Settings/detail dialogs inherit the same
ancestor tokens; fullscreen Atlas carries its own text indicator. Green completed
checks, danger colours, map-region and marker colours retain their meaning.

Validation on 2026-10-25 used synthetic snapshots in headless Chromium, with no
real saves or credential-store changes. Four-tab screenshots were checked for Steel
Soul, Classic and unknown mode, plus no-save, settings, fullscreen, 640×480 with
200% text and forced colours. At narrow/large-text sizing the existing dock moves
into document flow; its mode text remains visible. The desktop and fullscreen
screens were also reviewed by the coordinating agent. No browser page errors were
reported. Local screenshots and computed-style evidence are in
`/tmp/silksong-research/steel-mode/`; they are intentionally not bundled.

Computed production tokens were measured over canvas, panel, raised, inset,
selected and hover surfaces using WCAG relative luminance:

| Foreground | Steel minimum | Classic minimum |
| --- | ---: | ---: |
| Body | 8.06:1 | 6.61:1 |
| Muted | 5.69:1 | 4.74:1 |
| Completion green | 5.71:1 | 5.10:1 |
| Danger/missing text | 4.67:1 | 4.81:1 |
| Accent | 6.16:1 | 3.74:1 |
| Focus | 7.95:1 | 5.44:1 |

Classic's existing accent-on-selected combination occurs on the large item symbol
(24.8 CSS pixels), which exceeds 3:1; ordinary selected text uses body/muted tokens.
The pre-existing small red Missing label on selected Classic brown did fall below
4.5:1, so only that rendered state now uses a brighter red (`#ffb0a4`). Classic's
base palette remains unchanged. Steel selected Missing uses the original danger
colour. Disabled item text uses muted on inset, without reduced opacity.

Seventeen focused regressions cover shell navigation, settings inheritance,
Classic/Steel/unknown/future mode, selection clearing, cached/disconnected data,
focus/caret preservation on mode changes, stable live text on repeated polls,
fullscreen toggling and imported opposite-mode inspection isolation. Production
build and scoped ESLint pass. The complete integrated gate is run after the
parallel recent-items implementation is assembled; native E2E remains deferred.
