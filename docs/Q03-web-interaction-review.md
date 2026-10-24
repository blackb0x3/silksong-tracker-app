# Q03 web interaction review

24 October 2026. Chromium 156.0.8078.4 exercised the production web build with synthetic mocked IPC and all external network requests blocked. This is an isolated web check, not native package/E2E certification or a new project dependency.

The check searched a persisted collected Mossberry, opened its native HTML details dialog, closed it with Escape, verified focus returned to the original card, reopened it and followed its verified room-atlas location. The same canonical berry appeared as one acquired marker. Zoom/reset worked. At 1100px and 640px viewport widths, document width equalled viewport width; no horizontal overflow or page JavaScript errors occurred. The room view was visually inspected. A focus-restoration issue found in the first pass was corrected by restoring the connected opener explicitly during dialog cleanup.

The app uses keyboard-focusable section/category navigation, labelled native inputs, native dialog focus containment, explicit map keyboard pan/zoom/home and an accessible marker list. Status symbols supplement colour. Unvisited room names and uncollected markers are hidden until explicit spoiler opt-in; missing and unknown remain distinct. Browser findings do not certify screen-reader behaviour on all desktop WebViews.

Reproduce after `npm run build`: serve `dist` on 127.0.0.1:8765, then run `node docs/Q03/check-web.mjs /absolute/path/to/an/isolated/playwright/package`. The separately installed browser/prerequisites are external research tooling; nothing is added to package.json or the native quality gate. [Machine-readable results](Q03/browser-check.json) and [check script](Q03/check-web.mjs) retain the evidence. No real save, account data or keychain entries are used.
