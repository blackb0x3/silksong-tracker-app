# Release procedure

Do not version-bump, tag, or publish unless instructed explicitly. The repository
starts at 0.1.0; this does not represent a published release.

## Prepare

1. Review the requested release scope and working tree. Run the complete gate in
   AGENTS.md (`npm run check`), `npm audit --audit-level=high`,
   `npm run check:public`, and `npx tauri build` on the target OS. Public
   packages must be built from a clean checkout without the private map sheet;
   the check refuses it without deleting local artwork.
2. Native package smoke tests and desktop E2E testing are deferred to
   [GitHub issue #6](https://github.com/blackb0x3/silksong-tracker-app/issues/6).
   They are not a current gate. Do not claim installer/runtime compatibility from
   a successful build alone. CI builds the runner's native architecture, not every
   OS version or CPU architecture.
3. Keep generated icons in sync with `src-tauri/icons/app-icon.svg` using
   `npm run icons`. Preserve the Tabler notice in THIRD_PARTY_NOTICES.txt.
   Confirm rights and attribution before importing any future map/game datasets.
4. Distribution is intentionally unsigned: paid code signing and notarization are
   out of scope. No signing credentials or updater are configured. OS trust
   prompts are an expected limitation, not a signing registration gate.
5. Include the project MIT LICENSE and THIRD_PARTY_NOTICES.txt (both bundled as
   resources), and retain notices required by any additional dependencies/assets.

## Offline requirement

Runtime game content, maps, item icons/descriptions, item tracking, and progress
tracking must work without Internet access. Bundle all required permitted content;
do not rely on CDNs, remote APIs, or first-run content downloads. Keep packages
compact by selecting appropriate formats, deduplicating assets/data, and measuring
download and installed size alongside runtime performance.

Fully offline installation is not required. Installers may download WebView2 or
other prerequisites. Do not embed an offline runtime installer solely to meet the
offline-operation requirement. Public builds include factual content and geometry;
private local game artwork is not a public release input.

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
Artifacts are unsigned packages. Successful packaging alone does not establish
installation, launch, or uninstall compatibility.

Local output is under `src-tauri/target/release/bundle/`. Keep generated bundles,
signing keys, and credentials out of Git. Record checksums and validation results
for the exact artifacts selected for release, including any deferred checks.

## Tag and publish (separate explicit instruction required)

After approval of the version, release notes, artifacts, validation scope, and
destination, create the requested tag and release and attach the verified
artifacts. There is no automatic publishing workflow. Never infer approval from a
successful build, a merged PR, or a release-preparation workflow dispatch.
