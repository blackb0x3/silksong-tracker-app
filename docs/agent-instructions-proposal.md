# Proposed agent instruction changes

Implementation follow-up: [active guardrails and remaining work](repository-guardrails.md).

This is proposed wording for updating the root AGENTS.md, based on [the repository review](repository-quality-review.md). It is not an active replacement. Keep the existing release authorization, licensing/notices, unsigned distribution, credential-store, logging, Rust hygiene and native E2E deferral rules unless explicitly changing their scope.

## Replace the scaffold description

The repository implements an offline Tauri 2, React, TypeScript and Rust companion with remembered Windows Steam slot selection, bounded save decoding, persisted-progress refresh, completion guidance, scene/world atlas views and optional save inspection. Maintenance may extend these existing systems within the requested task.

The selected slot is not proof of the slot loaded in-game. Automatic loaded-slot detection and live player position remain deferred. Do not infer them from modification times or add hooks, memory readers or speculative detection as incidental maintenance. Save-schema support is an explicit allowlist; changes require evidence and deterministic positive/negative fixtures.

Runtime tracking and content remain offline. External reference links are explicit user actions. Builds may download dependencies; content import and private artwork preparation are development operations, never first-run requirements.

## Update the ownership map

- `src/App.tsx` composes the shell; `src/components/AppMainLayout.tsx` owns workspace navigation and app-level composition. `AppDialogs.tsx` is currently empty, not the owner of all dialogs.
- `src/components/` owns presentation and interaction. `src/hooks/` owns focused React lifecycle concerns.
- `src/lib/ipc.ts` owns validated native calls and their Zod contracts. Shared tracking and preference stores in `src/lib/` own polling/reconciliation and serialized preference writes.
- Content services in `src/lib/` validate and interpret bundled data from `src/content/`. Components should consume those services.
- `src-tauri/src/tracking/` owns discovery, bounded acquisition/decoding, normalized snapshots, observations, app-owned storage, reset and inspection/export. Preserve those module boundaries.
- `scripts/` and `scripts/data/` own content transformation and reviewed overrides. `scripts/__tests__/` contains Vitest importer tests; the Python preparation helper has its own unittest suite.
- `docs/` contains dated research and implementation evidence. Local planning directories are not substitutes for durable documentation.

## Preserve tracking semantics

Use the existing normalized snapshot as the source of tracking facts. Do not add component-local polling, save parsing or a second completion state store.

Preserve generation/revision ordering, rejection of stale asynchronous responses, bounded stable reads, cached/stale labels and rollback handling. Missing evidence stays unknown. Current quantities do not establish lifetime acquisition. Recently recorded items describe saved observations, not exact pickup times.

Inspection stays separate from tracking. Copy/export requires an explicit user action; exports create a new file and retain the existing save-directory protections. Reset affects only the documented app-owned state. Tests use synthetic fixtures and temporary directories, never real saves or credentials.

For changes to these semantics, add regression tests demonstrating the relevant success, failure and stale-state behavior. Do not replace an established invariant with a convenient UI assumption.

## Preserve content and map evidence

Before editing generated content, identify its source input or reviewed override and regeneration command. Change the source of truth and regenerate affected outputs; do not patch generated records just to satisfy tests. Preserve stable IDs and relationships unless an explicit migration is part of the task.

New facts, links and coordinates require recorded provenance and review of permitted reuse. Do not invent missing locations, treat room-level hints as exact points, or treat an unlinked marker as evidence of completion. Keep unknown and partial coverage explicit.

Preserve the distinction between scene coordinates, geographic placement, saved map reveal and completion-card spoiler settings. Read the relevant tests before changing shared filtering behavior.

The optional `src/assets/maps/pharloom-pieces.webp` is private game artwork generated locally, gitignored and unsuitable for public redistribution under the project's MIT license. Preserve the geometry-only fallback. A personal build can contain that sheet; public build claims must reflect what is actually bundled. Read `docs/scene-maps.md` before changing preparation or artwork handling.

## Make code easy to review

Use clear names and ordinary multiline control flow. Separate state transitions and asynchronous cleanup into readable statements. Expand complex JSX props and handlers; a short file with very long expressions is not necessarily simple.

Extract a component, function or hook for a cohesive responsibility, not to satisfy a line-count target. Keep business rules in the existing services/selectors. Avoid catch-all hooks and abstractions used only to hide unrelated logic. Comments should explain non-obvious invariants or reasons rather than narrate syntax.

Keep refactors and formatting separate from behavior changes where practical. Do not introduce repository-wide churn while fixing a local issue. Once a formatter is adopted, use its checked-in configuration and documented exclusions.

Default UI copy should explain what users can do and what is known. Put provenance, schema details and coordinate diagnostics in details/help unless essential to interpreting the result. Preserve saved/live and unknown/missing distinctions.

## Keep policy and evidence honest

Read the relevant implementation and tests before editing. State which behavior the change is intended to alter and preserve unrelated working-tree changes. Update maintained scope documentation when behavior changes; identify historical findings as superseded instead of appending contradictory current claims.

Do not remove assertions, weaken schemas, expand capabilities, disable lint rules or change a test baseline solely to make checks pass. Necessary exceptions must be narrow, justified and visible in the change report. A failing check is evidence to investigate, not permission to redefine the requirement.

Keep the existing complete local gate and packaging/dependency conditions. For preparation-helper changes, also run `python3 -m unittest discover -s scripts -p test_prepare_local_map.py` using the available Python 3 command until that suite is integrated into the gate. Importer Vitest tests already run through `npm run test`.

Report exact checks and outcomes, including timeouts and unavailable platform checks. A passing targeted rerun does not make an earlier failing full run green. Browser tests and synthetic saves do not establish native game compatibility. Do not describe newly proposed checks as active until they are wired into the gate and tested.
