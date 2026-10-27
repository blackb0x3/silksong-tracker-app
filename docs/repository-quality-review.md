# Repository quality and agent guardrails review

Implementation follow-up: [active guardrails and remaining work](repository-guardrails.md).

Reviewed 27 October 2026 against commit `fce4efd` and the local working tree.

The repository has useful safety boundaries and substantial regression coverage, but its agent instructions still describe an infrastructure scaffold. The most valuable changes are to correct that scope, make frontend and importer code easier to review, and enforce architectural boundaries through the existing gate. A wholesale rewrite or a new application framework is not warranted.

This review covers code readability, organization, documentation, tests and maintenance tooling. It proposes changes; it does not activate new policies or modify application behavior. Suggested instruction text is in [the companion proposal](agent-instructions-proposal.md).

## Findings by priority

### High priority — the documented scope contradicts the implementation

[AGENTS.md](../AGENTS.md) says the repository contains infrastructure only and prohibits save parsing, watchers, map assets and imported datasets as scaffold maintenance. In reality:

| Area | Current evidence | Instruction change needed |
| --- | --- | --- |
| Tracking | [tracking/mod.rs](../src-tauri/src/tracking/mod.rs) owns selected-slot state, refresh, generation/revision handling and caches. [acquisition.rs](../src-tauri/src/tracking/acquisition.rs) compares two bounded reads. | Describe the remembered-slot persisted-save workflow. Preserve the distinction between selected slot and in-game loaded slot. |
| Decoding | [decoder.rs](../src-tauri/src/tracking/decoder.rs) supports save-reported versions `1.0.29315` and `1.0.30000`. | Replace scaffold prohibitions with evidence and regression requirements for changing decoder support. |
| Content | [src/content](../src/content) contains catalogs, guidance, geometry and reveal rules; [scripts](../scripts) contains importers and reviewed overrides. | Document existing regeneration paths, provenance and ID stability. Do not tell agents to design a new pipeline. |
| Maps | [RoomMap.tsx](../src/components/RoomMap.tsx), [WorldMap.tsx](../src/components/WorldMap.tsx) and [SceneMapLayer.tsx](../src/components/SceneMapLayer.tsx) implement scene/world rendering. | Preserve scene coordinates, world transforms, saved reveal rules and the artwork fallback. |
| Private artwork | [worldAtlas.ts](../src/lib/worldAtlas.ts) optionally bundles a local sheet; [scene-maps.md](scene-maps.md) documents preparation and distribution restrictions. | Distinguish permitted factual metadata from private game artwork. Public builds must not accidentally bundle the private sheet. |
| Startup and dialogs | [AppMainLayout.tsx](../src/components/AppMainLayout.tsx) composes settings; [AppDialogs.tsx](../src/components/AppDialogs.tsx) returns null. Startup has dedicated components and services. | Describe actual ownership. Do not imply the empty dialog component is the active dialog boundary. |

Several existing rules remain correct: runtime offline operation, validated IPC, safe logging, OS credential storage, no save mutation, explicit release authorization, and deferred native E2E testing. Retain them.

The drift extends beyond AGENTS.md. [README.md](../README.md) names only one supported save schema and describes 136 map locations. [implementation-status.md](implementation-status.md) starts with older coverage and geographical-map blockers, then appends a section reporting 3,217 locations and existing geographic rendering. [docs/README.md](README.md) still says no real map content pipeline has been added. These conflicting entry points make it easy for an agent to implement obsolete work or remove intentional behavior.

**Recommendation:** keep stable working rules in AGENTS.md, one maintained current-scope summary in README, and dated research as historical evidence. Mark superseded report sections clearly and link to their replacement. Update the affected current summary alongside behavior changes; avoid copying volatile counts into multiple documents.

### High priority — important boundaries are instructions rather than enforced constraints

[eslint.config.js](../eslint.config.js) enforces typed linting, React hooks rules and centralized console logging. [tsconfig.app.json](../tsconfig.app.json) enables strict checking, unchecked-index protection and exact optional properties. [Cargo.toml](../src-tauri/Cargo.toml) prohibits unsafe code and several panic/debug shortcuts. These are meaningful guardrails already.

However, there is no configured import restriction preventing a component from calling Tauri `invoke` directly, importing raw content, or creating a second tracking store. There is also no dedicated gate checking command registration/capability alignment or production security policy. Existing validation in [ipc.ts](../src/lib/ipc.ts) is strong, but a future bypass can evade those schemas.

**Recommendation:** add narrow import restrictions and structural configuration checks, with tests proving both allowed and forbidden examples. Keep semantic review for decisions a parser cannot establish, such as whether an acquisition rule is supported by evidence. Do not equate a passing static check with proof of offline behavior or safe save handling.

### Medium priority — compressed code hides complexity

[App.tsx](../src/App.tsx) remains a genuinely small composition shell. Focused hooks, pure selectors and backend modules are positive architectural choices. The main readability issue is expression density, especially in JSX and content scripts.

Measured from handwritten files, excluding frontend tests:

| File | Lines | Lines longer than 160 characters | Longest line |
| --- | ---: | ---: | ---: |
| `src/components/RoomMap.tsx` | 105 | 21 | 826 |
| `src/components/CompletionTracker.tsx` | 70 | 12 | 846 |
| `src/components/WorldMap.tsx` | 83 | 11 | 733 |
| `scripts/lib/canonical-guidance.mjs` | 202 | 29 | 732 |
| `scripts/import-atlas-locations.mjs` | 141 | 14 | 979 |

These are readability indicators, not defect counts or proposed hard limits. RoomMap combines coverage selection, region filtering, marker counting, preference persistence and rendering. CompletionTracker combines target reconciliation, filters, selection and sidebar construction. Long lines often contain meaningful state transitions or accessibility handlers that deserve separate review.

[trackingStore.ts](../src/lib/trackingStore.ts) and [uiPreferences.ts](../src/lib/uiPreferences.ts) also compress lifecycle operations into single lines. Their ordering matters: stale responses, disposal and serialized writes are precisely where accidental edits can change behavior. The tests in [trackingStore.test.ts](../src/__tests__/trackingStore.test.ts) demonstrate useful behavioral coverage worth preserving.

**Recommendation:** adopt a pinned formatter for handwritten JS/TS/TSX/CSS and introduce it in a separate mechanical change. Exclude generated content and evidence artifacts explicitly. Then extract only cohesive responsibilities where formatting exposes genuine complexity: for example, viewport persistence shared by RoomCanvas and WorldMap, or named progress-filter controls. Do not split components solely to satisfy a line limit or move unrelated logic into a catch-all hook.

### Medium priority — the standard gate omits Python preparation safety tests

[scripts/check.mjs](../scripts/check.mjs) runs version consistency, lint, build, Vitest, Rust formatting, Clippy and Rust tests. [CI](../.github/workflows/ci.yml) invokes it on three operating systems.

The six `scripts/__tests__/*.test.mjs` files use Vitest and are included in the normal test run. They do not need a second Node test runner. Conversely, [test_prepare_local_map.py](../scripts/test_prepare_local_map.py) is absent from the gate. Its four synthetic tests protect geometry compatibility, preservation of existing artwork, extraction adaptation and unchanged game inputs. They passed independently during this review.

**Recommendation:** include this existing Python unittest suite in the gate and provision Python explicitly in CI. A runner should support the platform's Python executable and fail clearly if it is unavailable. The tests mock extraction and downloads; running them should not require installing game-extraction dependencies or accessing a game installation. This is not native package/E2E testing and does not change the issue #6 deferral.

### Medium priority — content checks are strong but regeneration and budgets need clearer ownership

[load-pharloom-knowledge.mjs](../scripts/lib/load-pharloom-knowledge.mjs) pins reviewed revisions, verifies selected source files are unchanged, and extracts literal data through an AST instead of executing upstream JavaScript. [collectible-completeness.test.mjs](../scripts/__tests__/collectible-completeness.test.mjs) checks identity coverage, provenance and missing guidance. These are useful patterns to extend.

The remaining maintenance risk is that many scripts, override files, generated packs and audit reports participate in one output. An agent can edit a generated JSON record directly, leave its source override unchanged, and still pass schema checks. Structural provenance also cannot establish that a factual claim is correct.

[measure-content.mjs](../scripts/measure-content.mjs) measures three content inputs and built assets, but its content-load benchmark excludes newer atlas/reveal inputs. It reports measurements without enforcing budgets and explicitly does not measure native WebView startup or installed memory. Existing performance reports should remain dated evidence rather than standing guarantees.

**Recommendation:** document a source-to-output manifest with exact commands, pinned inputs, override ownership and expected audit outputs. Add a read-only regeneration comparison that writes into a temporary directory and compares bytes. External-source verification should use explicitly supplied pinned checkouts; do not silently fetch changing upstream sources during normal tests. Broaden measurements to the actual runtime content set before choosing numeric budgets. Keep separate measurements for public builds and personal builds containing private artwork.

### Medium priority — test reliability needs investigation before expanding the gate

The full Vitest run during this review passed 225 tests and timed out in two tests: the atlas-search focus test in [SearchFocus.test.tsx](../src/__tests__/SearchFocus.test.tsx) at 5 seconds, and the scene/world type-toggle test in [atlasMarkerTypes.test.tsx](../src/__tests__/atlasMarkerTypes.test.tsx) at 20 seconds. Lint ran concurrently. All seven tests in those two files passed in a targeted rerun with `--maxWorkers=1`; the affected tests took approximately 0.44 and 10.59 seconds respectively. Both tests render the real atlas, so fixture size and worker contention are plausible contributors; these results alone do not establish a product regression or a passing full gate.

**Recommendation:** measure the failing tests in isolation and under the normal gate. Use small deterministic fixtures for focus and filter behavior while retaining a separate full-catalog integration check. Preserve assertions about focus, stable DOM identity and accessible marker lists. Do not resolve timeouts by deleting assertions or raising all timeouts without measurements.

## Writing quality beyond formatting

Names such as `stable_snapshot`, `createTrackingStore`, `selectionSource`, `freshness` and `loadedSlot` communicate useful domain distinctions. Comments explaining missed-revision recovery and rejecting executable importer input explain intent well. Rust's consistent formatting makes error paths substantially easier to inspect than the compressed frontend expressions.

The product also makes important distinctions in its copy: saved progress versus current gameplay, unknown versus missing, and room bounds versus actual outlines. Preserve those distinctions when simplifying prose. Avoid presenting recently observed saved changes as exact pickup events.

There is room to move implementation detail out of the main UI. RoomMap's default caption includes measured dimensions and its help discusses the game's upward Y axis; those details serve diagnostics better than normal navigation. Default text should explain available behavior and limitations; keep scene IDs, transform details and source evidence reachable in details/help. The existing acquisition-guidance dialog tests already protect separation of readable instructions from provenance.

For documentation, the largest quality problem is contradictory status rather than grammar. [docs/README.md](README.md) assumes reports link back to local `tasks/`, while `tasks/` is currently untracked. Durable reports should explain their scope independently and should not rely on local planning files as the only source of requirements or decisions.

## Proposed mechanical guardrails

These checks should run from `npm run check` once implemented, use existing tooling where possible, and report the exact file and violated rule. Each new checker needs a deliberately failing fixture so an inert checker cannot appear effective.

| Priority | Mechanism | What it should enforce | Limits and exceptions |
| --- | --- | --- | --- |
| First | ESLint import restrictions | `invoke` is owned by `src/lib/ipc.ts`; UI components consume validated content services rather than importing `src/content/*.json`. Cover re-exports and dynamic imports where relevant. | Permit deliberate test mocks and existing non-IPC startup/window APIs. Avoid banning every Tauri import. |
| First | Python test integration | Run the four existing synthetic preparation tests through the local gate and CI. | No real installation, downloads or native E2E dependency. |
| First | Formatter check | Consistent handwritten source formatting; explicit generated-file exclusions. | Separate initial formatting from behavioral changes. Do not auto-rewrite source in CI. |
| Next | `check-boundaries.mjs` | Compare command names across `generate_handler!`, build registration and custom capability permissions; reject remote IPC grants and broadened production CSP unless explicitly reviewed. | Parse relevant structures or use a small authoritative command manifest; avoid brittle broad regex matching and duplicated command lists. Review intentional exceptions. |
| Next | Content verification | Stable IDs, valid references, provenance and temporary-directory regeneration comparison. Extend existing content tests. | Structural checks cannot certify source truth or redistribution rights. Offline unit tests must not depend on an external checkout. |
| Next | Public-artifact check | Detect private artwork accidentally tracked or included in public release inputs/artifacts; ensure notices remain bundled. | A gitignore check alone is insufficient: Vite bundles an ignored sheet if it exists locally. Personal offline builds intentionally differ. |
| Later | Documentation and measurement checks | Check local links in maintained docs; derive volatile counts from content; record content/bundle sizes against reviewed budgets. | Historical reports need explicit exclusions or archival labels. Node heap figures are not WebView memory measurements. |

AGENTS.md should handle judgment: scope discipline, evidence for game semantics, understandable names, cohesive extraction and honest validation reporting. Avoid automatic hard file-size or test-coverage targets, blanket bans on casts, and rules requiring permission for every routine edit. Those encourage workarounds without protecting the important behavior.

## Suggested rollout

1. Reconcile AGENTS.md, README and the current implementation summary. Preserve historical research and link superseded claims to current evidence.
2. Investigate the two test timeouts; integrate the existing Python safety tests and narrow IPC/content import restrictions.
3. Introduce formatting separately, then review dense components and scripts for small, behavior-preserving extractions.
4. Add command/security checks and document content regeneration. Follow with public-artifact checks and measured budgets.

Do not weaken existing checks to make this rollout pass. Policy changes, exceptions and baseline updates should be explicit in the diff and explained in the completion report.

## Review evidence and limitations

The review inspected repository instructions, package/compiler/linter configuration, CI and the local gate; sampled frontend composition, stores, IPC, map views and tests; and inspected backend tracking, acquisition, decoding, export, import tooling and documentation. It is a maintenance review, not an exhaustive correctness or security audit.

- `npm run lint`: passed.
- `npm run test`: 225 passed, two timeouts across 58 files; details above.
- `python3 -m unittest discover -s scripts -p test_prepare_local_map.py`: four passed.
- `npm run test -- src/__tests__/SearchFocus.test.tsx src/__tests__/atlasMarkerTypes.test.tsx --maxWorkers=1`: seven passed across two files.
- No build, Cargo gate, package build or native UI/game compatibility test was run for this documentation-only change. No dependency or release work was performed.

The shell is WSL, with Node reporting `v24.18.0` and npm `12.2.1`; Vitest printed a Windows-style repository path. These results should not be described as native packaged-app validation. Pre-existing untracked `concept-art/` and `tasks/` were left untouched. No real saves, game installations or keychain entries were used or changed.
