# Release procedure

Do not version-bump, tag, or publish unless instructed explicitly. The repository
starts at 0.1.0; this does not represent a published release.

## Prepare

1. Review the requested release scope and working tree. Run the complete gate in
   AGENTS.md (`npm run check`), `npm audit --audit-level=high`, and
   `npx tauri build` on the target OS.
2. Smoke-test the desktop bundle offline. Check startup, logs, IPC permissions, and
   graceful behavior when the OS keychain is unavailable. Use disposable test
   credentials only. The scaffold has no tracker or game integration.
3. Test each supported distribution target on native Windows, macOS, and Linux.
   CI builds the runner's native architecture; it does not establish compatibility
   with every OS version or CPU architecture.
4. Replace the Tauri template icons with approved project artwork before a public
   release. Confirm rights and attribution for any future map/game datasets.
5. Set up platform code signing and macOS notarization before public distribution.
   No signing credentials or updater are configured in this scaffold.

## Version changes (only when explicitly requested)

Update package.json, src-tauri/Cargo.toml, and src-tauri/tauri.conf.json together.
Regenerate package-lock.json with `npm install --package-lock-only` and Cargo.lock
with `cargo check --manifest-path src-tauri/Cargo.toml`. Update version-dependent
fixtures as needed. Run `npm run check:versions` and the full gate again.
Do not run broad dependency upgrades as part of a version change.

## Build artifacts

The manually dispatched **Release preparation** workflow runs CI, audits npm
dependencies, builds native bundles, and uploads workflow artifacts. It does not
bump versions, create tags, create GitHub releases, or publish anything.
Artifacts are unsigned test packages until signing is configured.

Local output is under `src-tauri/target/release/bundle/`. Keep generated bundles,
signing keys, and credentials out of Git. Record checksums and test results for
the exact artifacts selected for release.

## Tag and publish (separate explicit instruction required)

After approval of the version, release notes, tested artifacts, and destination,
create the requested tag and release and attach the verified artifacts. There is
no automatic publishing workflow. Never infer approval from a successful build,
a merged PR, or a release-preparation workflow dispatch.
