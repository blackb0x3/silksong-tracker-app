# silksong-tracker-app

An offline Silksong desktop companion built with Tauri 2, React, TypeScript, and
Rust. It remembers a Windows Steam save slot, refreshes persisted progress, and
provides completion guidance with shared filters and a full-world Pharloom atlas.
Map geometry and factual metadata are bundled; optional game artwork is prepared
locally for personal builds and is not distributed by this repository.

## Current tracking scope

- Choose a discovered account/slot once; the choice is restored on relaunch.
  Switching slots in-game does not change the tracker selection automatically.
- The decoder recognizes the observed save envelope and save-reported versions
  `1.0.29315` and `1.0.30000`. Unknown formats/versions are reported explicitly.
  This is observed
  schema compatibility, not independent certification of an executable build.
- Saved resources, play time, game completion, mapped items, wishes, journal
  research and 565 canonical scene visit records refresh automatically. Missing
  evidence remains unknown; current quantities are separate from acquisition.
- Ruined Tool and the three Cogheart Piece locations use persistent pickup
  records, so using them does not erase completion. Missing pickup evidence
  remains unknown; activating Second Sentinel is separate from defeating it.
- Atlas markers share recorded acquisition with Progress, including White Key,
  both Bone Bottom Memory Locket routes, travel-station unlocks and reviewed
  quest rewards. Pickups remain separate from Bellhome installation or memento
  deposit. See the [tracking coverage audit](docs/tracking-coverage-audit.md)
  for the complete review and remaining unknowns.
- Browse 27 categories with multi-act/status filters, spoiler-safe search,
  alternative/upgrade relationships and offline acquisition hints. Catalog goal
  counts are separate from the game’s completion percentage.
- Atlas locations for mutually exclusive choices clear when another variant is
  acquired, with a "Completed via alternative" label. This does not claim the
  unchosen repair or pickup occurred; ordinary upgrades remain separate.
- Explore attributed map locations in searchable scene and geographic atlas views.
  Pan/zoom, category visibility, saved-map coverage and display preferences persist
  locally. Unknown or room-level placements remain distinct from exact points;
  an unlinked marker does not establish completion. See the
  [atlas audit](docs/atlas-content-audit.md) and [map scope](docs/world-atlas.md).
- Reads are bounded and require two matching reads. Partial/unavailable saves
  retain the previous valid progress with a visible status. Cached progress from
  a prior launch is labelled separately from a fresh read.
- Optional binary/JSON inspection is read-only and isolated from tracking.
  Copy/export requires an explicit action. Export creates a new JSON file outside
  the known save folder; it cannot overwrite an existing file.
- Reset affects only selected app-owned caches/preferences or the current
  inspection. Actual saves and OS Stored Variables are not changed.

Discovery is implemented for native Windows Steam only. Linux/WSL and macOS
report automatic discovery as unsupported; compatible files can still be
inspected explicitly. The user confirmed the Windows app reads their selected slot. Automated checks
run on Linux/WSL; native dialog and package checks remain separate. Automatic active-slot
identification and live position are deferred. See
[implementation status](docs/implementation-status.md) for evidence and blockers.

Only one tracker instance can hold its app-data storage lock at a time. Close the
existing instance before starting another against the same application directory.

## Development

Install Node.js 24 (see .nvmrc), npm, Python 3.10+ for safety tests, stable Rust
(minimum 1.90), and the
[Tauri platform prerequisites](https://v2.tauri.app/start/prerequisites/).
Windows builds require the MSVC toolchain and WebView2; macOS requires Xcode
command-line tools. Linux requires GTK/WebKit development packages.

On Ubuntu/Debian:

```sh
sudo apt-get update
sudo apt-get install -y libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

From the repository root:

```sh
npm ci
npm run tauri dev
```

`npm run dev` starts a browser-only UI preview at http://127.0.0.1:1420.
Native IPC requires the desktop app. Logs fall back to the browser console in
preview. React StrictMode may produce two initialization logs during development.
WSL builds Linux binaries; use Windows Node/Rust tooling to build Windows binaries.

## Architecture

```text
src/
  App.tsx                     Thin composition shell
  components/
    AppMainLayout.tsx          App-level layout
    AppDialogs.tsx             Dialog composition boundary (empty for now)
  hooks/                      Focused lifecycle/state hooks
  lib/
    ipc.ts                    Zod schemas and validated native calls
    logger.ts                 Allowlisted structured workflow logging
  __tests__/                  Frontend boundary and shell tests
    fixtures/                 Shared deterministic test data
src-tauri/
  src/
    lib.rs                    Tauri setup, plugins, commands, log targets
    main.rs                   Binary entrypoint
    commands.rs               App metadata IPC
    stored_variables.rs       OS keychain IPC and validation tests
    tracking/                 Discovery, decoding, snapshots, storage and inspection
  capabilities/               Local main-window permissions
  icons/                      Local Tabler-based source and generated app icons
  Cargo.toml                  Backend dependencies and lint policy
  clippy.toml                 Strict lint configuration
  tauri.conf.json             Desktop and bundle configuration
.github/workflows/            CI, manual packaging, dependency audits
scripts/                      Quality gate, content importers and safety checks
AGENTS.md                     Architecture and agent working rules
RELEASING.md                  Explicitly authorized release procedure
```

Frontend services validate every successful IPC response with Zod. Commands use
explicit main-window capabilities; no remote content or general-purpose frontend
filesystem, shell, or opener permissions are granted. Production CSP restricts connections to local IPC.

Stored Variables are small named strings in the OS credential store (Windows
Credential Manager, macOS Keychain, Linux Secret Service). Names are 1–64 ASCII
letters, digits, dots, underscores, or hyphens; values are at most 1,024 UTF-16
code units. Missing entries return null; deletion is idempotent. Errors return
stable safe codes and never include names or values. Linux requires an unlocked
Secret Service and session D-Bus; unavailable keychains fail without plaintext
fallback. The shell does not access credentials on startup or expose a storage UI.

Backend logs go to stdout and the platform app-log directory through
tauri-plugin-log, with a 1 MB file-size limit. Frontend logs use logger.ts.
Keep payloads, secrets, paths, and raw errors out of logs. Tests use mocks and
validation fixtures without touching a real user keychain.

## Checks and packaging

```sh
npm run check
npm audit --audit-level=high
npx tauri build
```

The complete individual quality commands are in AGENTS.md. The gate includes
AST import boundaries, command/security configuration checks and synthetic Python
preparation tests. Run `npm run check:public` before building public packages; it
refuses local private artwork. See [guardrail status](docs/repository-guardrails.md).
`npm run test:watch` enables frontend watch mode. CI runs the gate on Linux,
Windows, and macOS. Dependabot proposes npm, Cargo, and workflow updates; dependency
audits run weekly. Lockfiles are tracked for reproducible installs.

Release preparation is manual and only produces workflow artifacts. Nothing
bumps versions, tags, or publishes automatically. Read RELEASING.md first.

Native package and desktop E2E testing are deferred to
[GitHub issue #6](https://github.com/blackb0x3/silksong-tracker-app/issues/6).
No native test framework is installed, and these tests are not a current
development/release gate. Existing unit tests and package builds remain required.
Distribution is intentionally unsigned; paid signing and notarization are out
of scope.

## License and app icon

Project-owned code is licensed under the [MIT License](LICENSE). Third-party
dependencies and artwork retain their own licenses and notices.

The app icon is based on
[Tabler's needle-thread](https://github.com/tabler/tabler-icons/blob/a4ce1404bc6d24d3c365afe7b258d6bf6f48d62d/icons/outline/needle-thread.svg),
with ivory strokes, a dark rounded background, and padding. The original path
geometry is preserved. The upstream MIT notice, pinned revision, and adaptation
details are retained in [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt).
Both license files are included in desktop bundles.

The editable source is `src-tauri/icons/app-icon.svg`, also used as the browser
favicon. Regenerate the desktop PNG/ICO/ICNS assets with:

```sh
npm run icons
```

The script uses the installed Tauri CLI and local SVG, retains only desktop
outputs, and requires no icon-library dependency or runtime asset download.
Check the generated icon at small sizes when editing the source.

## Offline runtime and content size

The app must load game content and track items/progress without Internet access.
All required maps, item icons, descriptions, and other game content must ship
locally; no CDN, remote API, or first-run content download may be needed for these
workflows. Tracking, inspection and bundled guidance/geometry work locally.
Private artwork
is optional; fresh checkouts render the documented geometry fallback. Coverage
limitations are recorded in the linked atlas reports.

Keep the content bundle as small as practical: include only needed
assets, remove duplicate content, use suitable compressed image/data formats,
and measure download size, installed size, load time, and memory usage. Use the
existing
[content maintenance workflow](docs/content-maintenance.md).

Installation does not need to work entirely offline. Installers may download
prerequisites such as WebView2, and development/build tools may fetch dependencies.
No offline WebView2 installer or fixed runtime is added for this requirement.

### Interaction motion

Controls, opened detail surfaces and inspection copy/export outcomes use restrained motion by default, respecting the operating system's reduced-motion preference, including live changes. State updates and keyboard focus remain immediate; saved polling updates and map movement do not trigger decorative animation. See [interaction motion](docs/interaction-motion.md) for scope and verification.

## Future product direction

Combine the workflows of the
[Silksong Tracker](https://th3r3dfox.github.io/silksong-tracker/) and
[MapGenie's Pharloom map](https://mapgenie.io/hollow-knight-silksong/maps/pharloom)
into one local source of truth. The backend now owns the selected account/slot,
tracking generation and normalized saved progress. Future map and category views
must consume those same snapshots.

The remembered-slot workflow is the personal MVP adaptation. A future detector
must establish which slot was actually loaded from the in-game menu. Choosing
the newest modified save remains an invalid substitute. Per-location completion
evidence, source coverage and world-state geometry still
have limitations; do not infer them from the presence of a map marker.

No code, maps, or game data from the reference tools are bundled. Review reuse
permissions and attribution before importing any assets or datasets. Development
and packaging fetch dependencies; the packaged shell itself needs no network.
