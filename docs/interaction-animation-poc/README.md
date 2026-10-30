# Interactive animation proof of concept

A standalone preview of the [interaction animation proposal](../interaction-animation-review.md), using the app's design tokens and original mask icon. It is synthetic demo content, not a game map or connected tracker. It does not read saves, contact native IPC, use the clipboard, persist preferences or load external resources. This standalone artifact does not modify production components. The approved effects have since been integrated; see [current production behavior](../interaction-motion.md).

## Open the preview

Open [index.html](index.html) directly in a browser from the checkout. The CSS, script and icon are relative local files, so no build or package installation is needed. Keep the checkout's `src/` directory alongside `docs/`.

Alternatively, from the repository root:

```sh
python3 -m http.server 8905 --bind 127.0.0.1
```

On Windows, use `py -3` in place of `python3` if needed. Visit [the local preview](http://127.0.0.1:8905/docs/interaction-animation-poc/). Stop the server with Ctrl+C when finished. The server is local-only and serves the checkout; do not expose it publicly.

## Try these interactions

1. Click the numbered marker or **Replay preview entrance**. The Atlas preview appears with a short entrance; on a narrow viewport it becomes a sheet above the dock.
2. Select the collected reward, then the missing reward. The summary changes immediately with a slight fade. The collected row stays green regardless of selection or hover.
3. Open **Full details**, then press Escape. The dialog uses native modality, immediate focus and immediate dismissal. Focus returns to Full details; another Escape closes the nonmodal preview and returns to its opener.
4. Open/close **Map palette** using the mouse or Space/Enter. Watch the chevron; disclosure content opens immediately. Toggle the equipment group or Show collected to confirm filters remain immediate.
5. Switch to **Progress** in the bottom dock and hover/press its cards. Both cards open the same native detail surface with the appropriate synthetic status.
6. Choose success, failure or cancellation and click **Simulate export result**. The message changes immediately; nothing is exported. Feedback animates once and stays readable afterward.

Use **Motion off** for a direct comparison, or **Reduced-motion preview** to see the non-animated behavior. The OS reduced-motion preference takes precedence even when On is selected. Changing preferences during motion cancels active entrances; controls and content remain usable. **3× slower** is for inspecting the effect, not a proposed production duration. The normal timings are 120 ms for control emphasis, 160 ms for preview entrance, 140 ms for dialog entrance and 200 ms for operation feedback.

No map movement, loading delay, completion-count interpolation, exit delay, background polling or looping animation is simulated. The demonstration is intended to judge feel and accessibility before any production integration.

Static captures show the [desktop preview](screenshots/desktop.png) and [narrow sheet](screenshots/narrow.png). Open the HTML preview to judge motion; screenshots cannot demonstrate timing.

## Browser verification

`verify.mjs` runs optional Playwright checks against the local server. It uses an existing installation rather than adding an app dependency:

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node docs/interaction-animation-poc/verify.mjs
```

If `playwright` is already resolvable, omit `PLAYWRIGHT_MODULE`. `PREVIEW_URL` overrides the server address and `PREVIEW_ARTIFACTS` sets the screenshot output directory (default `/tmp/interaction-animation-poc`). The runner requires a working Playwright Chromium browser and its OS libraries. Screenshots contain only synthetic original illustration and demo records.

Checks cover selected/hovered collected styling, immediate close during entrance, replacement animation cancellation, OS and explicit reduced-motion behavior, native-dialog focus restoration, keyboard disclosures, filtering without focus theft, all three simulated outcomes, local-only network requests, and layouts at 1280, 640 and 390 pixels. This is browser PoC verification, not native Tauri or screen-reader certification.

Verified on 2026-10-30 in headless Chromium, including direct local-file loading. The complete repository gate passed: boundary and version checks, Python tests (4), lint, production build, frontend tests (284, one worker), Rust formatting, Clippy and Rust tests (53). These checks establish a functioning isolated preview; they do not measure production animation performance or approve integration.

## Implementation boundaries

- `index.html`: semantic demo controls, native disclosure/dialog and original illustrative SVG.
- `preview.css`: isolated layout and transitions; imports production design tokens through the HTML stylesheet link.
- `preview.js`: synthetic UI state and bounded Web Animations. Only one entrance per element is retained; replacement, close or motion preference changes cancel it. No state change waits for animation completion.
- `verify.mjs`: optional browser regression script, with external requests blocked.

This intentionally duplicates a small amount of presentation for review instead of modifying real components or adding a general animation framework. It should inform a later implementation, not become a second application UI.
