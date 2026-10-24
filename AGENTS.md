# silksong-tracker-app

Offline desktop companion built with Tauri 2, React, TypeScript, and Rust.
This repository currently contains infrastructure only. Do not implement game logic
unless asked. Do not version-bump, tag, publish, or create commits without explicit
instruction. Read RELEASING.md before release work.

Project-owned code is MIT licensed; retain third-party asset/dependency notices.
Paid code signing and notarization are out of scope unless explicitly requested.
Unsigned distribution is intentional; do not add registration or signing gates.
Native package/E2E testing is deferred to GitHub issue #6. Do not add a native
test framework or make those tests a current gate unless explicitly requested.

## Product direction

Unify progress tracking and an interactive Pharloom map in a single source of truth.
Eventually detect the save actually loaded from the Silksong in-game menu, without
asking the user to select a file. Detection is not implemented or proven yet:
file modification time alone must not be treated as evidence of the loaded slot.
Do not add game hooks, save parsing, watchers, map assets, or imported datasets as
part of scaffold maintenance.

Offline means runtime: loading game content, maps, item icons/descriptions, item
tracking, and progress tracking must not depend on an Internet connection, a CDN,
or a first-run content download. Bundle all required permitted content locally.
Keep bundles compact: include only used assets, deduplicate data, choose suitable
compressed formats, and measure package size alongside load time and memory use.
Do not implement a content pipeline before the data and requirements are known.
Development, builds, and installation may download dependencies/prerequisites;
fully offline installation is not required. Do not embed an offline WebView2
installer solely to meet the runtime-offline requirement.

The app icon uses Tabler's needle-thread. Keep its attribution in
THIRD_PARTY_NOTICES.txt and regenerate desktop assets with `npm run icons` from
the local `src-tauri/icons/app-icon.svg` source; never fetch icon assets at runtime.

## Layout

- `src/App.tsx`: thin app shell composing focused hooks, dialogs, layout, command
  context, and high-level state only.
- `src/components/`: reusable display components.
- `AppMainLayout.tsx` and `AppDialogs.tsx`: app-level layout/dialog composition.
- `src/lib/`: reusable non-React services and IPC schemas.
- `src/hooks/`: narrow state/lifecycle hooks.
- `src/__tests__/`: frontend regression tests; deterministic shared fixtures in
  `src/__tests__/fixtures/`.
- `src-tauri/src/lib.rs`: wires commands/modules, plugins, log targets, and
  keychain-backed Stored Variables IPC.
- `src-tauri/src/main.rs`: binary entrypoint.
- `src-tauri/`: backend, config, capabilities, icons, and Rust tests (currently
  module-local unit tests).
- `.github/workflows/`: CI, manual release preparation, dependency audits;
  Dependabot configuration lives in `.github/dependabot.yml`.
- `scripts/`: repository maintenance scripts.

## Keep App.tsx as composition, not a dumping ground

- Do not add dialog implementations, global event lifecycle code, or broad command
  construction directly to App.tsx.
- Use or extend existing focused components/hooks.
- If App.tsx starts growing significantly, extract a focused component or hook for
  a single concern. Do not create a catch-all hook hiding unrelated app logic.

## Keep IPC structurally validated

- Frontend IPC parsing belongs in `src/lib/ipc.ts`.
- Validate IPC results with Zod schemas before use.
- Do not introduce unsafe post-parse casts or broad `unknown as Type` patterns.
- For every new IPC payload:
  1. Add or extend a Zod schema.
  2. Derive or align the TypeScript type with that schema.
  3. Add positive and malformed-payload tests in `src/__tests__/ipc.test.ts` or a
     focused companion test.
  4. Keep serialized field names compatible unless a migration is explicitly planned.
- Register new commands in lib.rs and build.rs, then grant only the necessary
  permissions to the local main window. Never grant remote pages IPC access.
- Stored Variables use the OS credential store, never plaintext fallback.
  Names and values must not appear in logs.

## Use structured logging without leaking data

- Frontend workflow logs go through `src/lib/logger.ts`; backend logs use the
  Rust `log` facade configured by `tauri-plugin-log`.
- Avoid direct `console.*` calls outside the centralized logger. Tests may spy on
  console sinks to verify the logger, but must not emit workflow logs themselves.
- Log safe workflow metadata at boundaries: startup/init, save game loaded into
  the tracker, in-game item pickup events, etc., when those workflows are implemented.
- Never log sensitive data contained in payloads. Unless logging sensitive data is
  absolutely necessary, use redaction helpers where needed. Prefer allowlisted
  metadata; do not pass raw saves, paths, variable names/values, or error objects.
- Preserve contextual errors for callers, but log only safe metadata around them.

## Rust hygiene

`src-tauri/clippy.toml` and Cargo lint settings enforce strict hygiene. Avoid
unwrap/expect, panic, unsafe code, dbg!, todo!, and unimplemented!. Document any
rare startup or test exception with a narrow lint allowance and its reason.
Prefer Result propagation. No unwrap/expect exceptions exist in the scaffold.

## How to implement changes

1. Read relevant files before editing; do not rely on stale assumptions.
2. Keep changes small and logical. Prefer one concern per commit when commits are
   explicitly requested.
3. Add regression tests for behavior changes. A bug fix without a test should be
   the exception, not the default.
4. Avoid broad rewrites, formatting churn, and unrelated dependency upgrades.
5. Preserve user changes in the working tree. Leave unrelated local modifications alone.
6. Use the existing structure rather than adding parallel abstractions.
7. For performance changes, create or reuse deterministic fixtures and measure
   the behavior being optimized.

## Required local quality gate

Before pushing a change, run the complete local gate:

```sh
npm run lint
npm run build
npm run test
cargo fmt --check --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml
```

`npm run check` runs this gate plus a read-only version consistency check.

For release readiness or packaging changes, also run:

```sh
npx tauri build
```

For dependency work, also run:

```sh
npm audit --audit-level=high
```

Report any unavailable platform checks honestly. Never edit or delete real game
saves or user keychain entries for testing; use deterministic fixtures and mocks.
