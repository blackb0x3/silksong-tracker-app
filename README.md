# silksong-tracker-app

An offline Silksong desktop companion built with Tauri 2, React, TypeScript, and
Rust. This repository is the initial scaffold: a minimal app shell, validated IPC,
safe logging, keychain storage infrastructure, tests, and build automation.

## Development

Install Node.js 24 (see .nvmrc), npm, stable Rust (minimum 1.90), and the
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
  capabilities/               Local main-window permissions
  icons/                      Tauri template icons pending project artwork
  Cargo.toml                  Backend dependencies and lint policy
  clippy.toml                 Strict lint configuration
  tauri.conf.json             Desktop and bundle configuration
.github/workflows/            CI, manual packaging, dependency audits
scripts/                      Quality gate and version consistency checks
AGENTS.md                     Architecture and agent working rules
RELEASING.md                  Explicitly authorized release procedure
```

Frontend services validate every successful IPC response with Zod. Commands use
explicit main-window capabilities; no remote content, filesystem, shell, or opener
permissions are granted. Production CSP restricts connections to local IPC.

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

The complete individual quality commands are in AGENTS.md.
`npm run test:watch` enables frontend watch mode. CI runs the gate on Linux,
Windows, and macOS. Dependabot proposes npm, Cargo, and workflow updates; dependency
audits run weekly. Lockfiles are tracked for reproducible installs.

Release preparation is manual and only produces workflow artifacts. Nothing
bumps versions, tags, or publishes automatically. Read RELEASING.md first.

## Future product direction

Combine the workflows of the
[Silksong Tracker](https://th3r3dfox.github.io/silksong-tracker/) and
[MapGenie's Pharloom map](https://mapgenie.io/hollow-knight-silksong/maps/pharloom)
into one local source of truth. The eventual backend will own the active-save
session and normalized tracker state; map and progress views will consume the
same validated snapshots/events instead of maintaining independent copies.

Save detection, save decoding, item events, map rendering, datasets, and tracking
logic are intentionally unimplemented. The future detector must establish which
slot was actually loaded from the in-game menu without a file picker. Choosing
the newest modified save is not an accepted substitute. The mechanism and game
integration requirements still need investigation and fixtures before design.

No code, maps, or game data from the reference tools are bundled. Review reuse
permissions and attribution before importing any assets or datasets. Development
and packaging fetch dependencies; the packaged shell itself needs no network.
