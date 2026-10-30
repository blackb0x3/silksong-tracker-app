# silksong-tracker-app

Offline desktop companion built with Tauri 2, React, TypeScript, and Rust.
The app implements remembered Windows Steam slot tracking, bounded save decoding,
completion guidance, a full-world Pharloom atlas and isolated save inspection. Extend
existing systems only within the requested task scope. Do not version-bump, tag,
publish, or create commits without explicit instruction. Read RELEASING.md before release work.

Project-owned code is MIT licensed; retain third-party asset/dependency notices.
Paid code signing and notarization are out of scope unless explicitly requested.
Unsigned distribution is intentional; do not add registration or signing gates.
Native package/E2E testing is deferred to GitHub issue #6. Do not add a native
test framework or make those tests a current gate unless explicitly requested.

## Product direction

The backend normalized snapshot is the single source of tracking facts. The
remembered selected slot is not proof of the slot loaded in-game. Loaded-slot
detection and live player position remain deferred; modification time is not
evidence of either. Do not add hooks, memory readers or speculative detection
as incidental maintenance. Read README.md for current supported scope.

Offline means runtime: loading game content, maps, item icons/descriptions, item
tracking, and progress tracking must not depend on an Internet connection, a CDN,
or a first-run content download. Bundle all required permitted content locally.
Keep bundles compact: include only used assets, deduplicate data, choose suitable
compressed formats, and measure package size alongside load time and memory use.
Use the existing content scripts and reviewed overrides; do not introduce a
parallel content pipeline.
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
- `src/components/AppMainLayout.tsx`: workspace navigation and app-level composition.
  `AppDialogs.tsx` currently returns null; focused components own active dialogs.
- `src/lib/`: validated IPC/content services, shared snapshot/preference stores,
  selectors and navigation contexts.
- `src/content/`: bundled generated catalogs, guidance, geometry and reveal rules.
- `src/hooks/`: narrow state/lifecycle hooks.
- `src/__tests__/`: frontend regression tests; deterministic shared fixtures in
  `src/__tests__/fixtures/`.
- `src-tauri/src/lib.rs`: wires commands/modules, plugins, log targets, and
  keychain-backed Stored Variables IPC.
- `src-tauri/src/main.rs`: binary entrypoint.
- `src-tauri/src/tracking/`: discovery, bounded reads/decoding, snapshots, saved
  observations, app-owned storage, inspection and export.
- `src-tauri/`: backend, config, capabilities, icons, and Rust tests (currently
  module-local unit tests).
- `.github/workflows/`: CI, manual release preparation, dependency audits;
  Dependabot configuration lives in `.github/dependabot.yml`.
- `scripts/`: maintenance, content transformation and safety checks. Reviewed
  source overrides live in `scripts/data/`; importer tests use Vitest.
- `docs/`: dated research and maintained implementation evidence. Local `tasks/`
  planning files are not a required source of durable project instructions.

## Keep App.tsx as composition, not a dumping ground

- Do not add dialog implementations, global event lifecycle code, or broad command
  construction directly to App.tsx.
- Use or extend existing focused components/hooks.
- If App.tsx starts growing significantly, extract a focused component or hook for
  a single concern. Do not create a catch-all hook hiding unrelated app logic.

## Preserve tracking and content semantics

- Use the existing shared tracking/preference stores. Do not add component-local
  polling, save decoding or a second completion state store.
- Preserve generation/revision ordering, stale-response rejection, bounded stable
  reads, rollback handling and cached/stale labels. Missing evidence stays unknown;
  current quantities do not prove lifetime acquisition.
- Decoder support is an explicit save-schema allowlist. Changes require evidence
  and deterministic positive/negative fixtures, not guessed compatibility.
- Inspection stays separate from tracking. Copy/export requires user action and
  creates a new file with existing save-directory protections. Reset affects only
  documented app-owned state.
- Identify source inputs, reviewed overrides and regeneration commands before
  editing generated data. Preserve stable IDs and provenance; do not patch generated
  records merely to satisfy tests. See docs/content-maintenance.md.
- Do not invent coordinates or completion links. Distinguish room-level hints from
  exact points, scene coordinates from world placement, map reveal from visits,
  and atlas coverage from completion-card spoiler settings.
- Private `src/assets/maps/pharloom-pieces.webp` is generated from a local game,
  gitignored and excluded from public distribution. Preserve the geometry-only
  fallback. Read docs/scene-maps.md before changing artwork preparation.

## Keep changes readable and evidence honest

- Use multiline control flow and JSX for complex handlers and state transitions.
  Short files with very long expressions are not a readability goal.
- Extract cohesive responsibilities, not arbitrary line counts or catch-all hooks.
  Keep formatting/refactors separate from behavior changes where practical.
- Explain non-obvious invariants in comments. Put coordinate/schema diagnostics and
  provenance in details/help unless essential to interpreting the main UI.
- Update maintained scope documentation with behavior changes; mark superseded
  research clearly instead of appending contradictory current claims.
- Do not weaken assertions, schemas, lint rules, capabilities or baselines just to
  make checks pass. Justify narrow exceptions visibly in the change report.
- Report exact validation outcomes. A targeted rerun does not erase a full-run
  failure; synthetic/browser tests do not establish native game compatibility.

## Keep IPC structurally validated

- Frontend IPC parsing and native `invoke` calls belong in `src/lib/ipc.ts`.
  Components/hooks consume validated content services, not raw content JSON.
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
- Log safe workflow metadata at implemented boundaries: startup, selected-slot
  changes and saved-progress updates. Saved observations are not live pickup events.
- Never log sensitive data contained in payloads. Unless logging sensitive data is
  absolutely necessary, use redaction helpers where needed. Prefer allowlisted
  metadata; do not pass raw saves, paths, variable names/values, or error objects.
- Preserve contextual errors for callers, but log only safe metadata around them.

## Rust hygiene

`src-tauri/clippy.toml` and Cargo lint settings enforce strict hygiene. Avoid
unwrap/expect, panic, unsafe code, dbg!, todo!, and unimplemented!. Document any
rare startup or test exception with a narrow lint allowance and its reason.
Prefer Result propagation.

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
npm run check:boundaries
npm run test:python
npm run lint
npm run build
npm run test
cargo fmt --check --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml
```

`npm run check` runs this gate plus a read-only version consistency check.
Python 3.10+ is required; safety tests use mocks, not extraction dependencies.
The boundary check uses AST module inspection and fail-closed literal Rust command
lists. Intentional security/registration changes must update its reviewed policy
and tests. It does not prove runtime offline behavior or source-data truth.

For release readiness or packaging changes, also run:

```sh
npx tauri build
```

Before a public package build, also run `npm run check:public` from a clean
checkout without private artwork. Personal builds may intentionally include it.

For dependency work, also run:

```sh
npm audit --audit-level=high
```

Report any unavailable platform checks honestly. Never edit or delete real game
saves or user keychain entries for testing; use deterministic fixtures and mocks.
