# Repository guardrails implemented

27 October 2026. Follow-up to [the quality review](repository-quality-review.md).
AGENTS.md now describes the implemented tracker and current ownership boundaries.
README is the maintained support summary; the original implementation-status
report is explicitly historical. The proposed instruction document remains design
history, not a second active policy file.

## Active checks

- `npm run check:boundaries` checks TypeScript module syntax for direct `invoke`
  imports outside `src/lib/ipc.ts`, including aliases, namespace imports,
  re-exports and literal dynamic imports. It also rejects raw content imports in
  components/hooks. Non-IPC Tauri APIs and test mocks remain allowed.
- The same command compares literal Rust command lists with capability grants,
  requires local main-window IPC, and checks the reviewed production CSP and
  bundled notices. Unsupported command-list syntax fails explicitly. Intentional
  policy changes require changing the checker and its negative tests visibly.
- `npm run test:python` locates Python 3.10+ and runs the existing four synthetic
  preparation safety tests. CI provisions Python 3.12. No extraction dependencies,
  installed game or network download are needed by these tests.
- Both commands run through `npm run check`. Seven new Vitest tests exercise
  permitted cases and deliberately forbidden import/configuration changes.
- `npm run check:public` additionally refuses a local private map sheet. The release
  preparation workflow runs it immediately before building; normal personal builds
  can retain their ignored artwork. The check never removes a user's sheet.

These are maintenance checks, not a hostile-code security sandbox. Computed module
names, deliberate manual IPC construction, arbitrary assets under new names and
post-check artifact modifications still require review. The public check protects
known build inputs, not forensic inspection of every installer. The existing CSP,
capability system and Rust file protections remain the runtime boundaries.

## Test reliability

The marker interaction test is now separate from full-catalog type/count tests.
It keeps two real scenes and their markers, with matching world pieces, while
using the real rendering and filtering components. Its original scene/world,
accessibility and persisted-selection assertions remain intact. The special
20-second timeout was removed. The focus test already reduced the room set; its
world-piece set is now reduced too, avoiding full-world artwork when the reduced
fixture is treated as whole coverage. A subsequent pre-push gate exposed the
same five-second timeout in the item-filtering test. That fixture now uses the
same two scenes, retaining real reveal rules/cells and every geometry, focus,
marker-count and accessible-list assertion; no timeout was increased.

Before this change, the isolated marker interaction took about 10.59 seconds in
the review. The first targeted run after the change took 0.30 seconds; all 14
selected tests passed. These runs are diagnostic evidence on this machine, not a
stable performance budget. Full source coverage remains tested separately.

## Remaining work

- A repository-wide formatter needs a separate mechanical rollout and explicit
  generated-data exclusions. New maintenance code uses readable multiline control
  flow; AGENTS.md now requires the same discipline for future changes.
- Cohesive component extraction and simplifying diagnostic UI copy remain targeted
  follow-ups, not incidental behavior changes in this maintenance patch.
- [Content maintenance](content-maintenance.md) now records commands and ownership.
  Complete regeneration verification needs missing base-input generators and a
  temporary-output contract. The legacy VM atlas importer also needs separate
  review before expansion.
- Complete content-load measurement, public/personal package baselines and numeric
  budgets are not yet established. Existing dated measurements are not guarantees.
- A maintained-document link checker and deep public-artifact inspection remain
  proposals. Historical documents need an explicit archival/link policy first.

## Validation

- `npm run check`: passed, including version consistency, boundary checks, four
  Python safety tests, lint, production web build, 234 Vitest tests across 60 files,
  Rust format, strict Clippy and 42 Rust tests.
- The first gate attempt found forbidden inline type imports in the new test
  fixtures; those were corrected before the successful complete rerun.
- `npm run check:public`: correctly failed on the existing private sheet in this
  personal checkout. The sheet was preserved. Unit tests cover both absent/present
  inputs; no public package was produced or approved here.
- `git diff --check` and local links in the new maintenance documents passed.
- `npm audit --audit-level=high`: passed, zero vulnerabilities.
- `npx tauri build`: passed using the Windows toolchain from WSL, producing x64
  MSI (5.56 MiB) and NSIS (4.71 MiB) personal bundles. They contain the existing
  private artwork and are not public release artifacts. No installer/runtime
  testing was performed; Linux/macOS packages were not built in this session.
  The web build emits its existing large-chunk warning; this change does not
  establish bundle budgets.

No version changes, release publishing or changes to real saves/keychain entries
are part of this work. Commits and a normal branch push were subsequently authorized. Pre-existing `concept-art/` and `tasks/` remain untouched.
