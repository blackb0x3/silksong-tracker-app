# Research and spike results

Store the results of every research or spike ticket in this repository-root directory, including inconclusive findings and no-go decisions.

## Output convention

- Write the main report as `docs/<ticket-id>-<topic>.md`, using the ticket filename where practical.
- Put supporting research evidence (screenshots, measurements, sanitized transcripts and exploratory artifacts) in `docs/<ticket-id>/` and link it from the report.
- Include the question, methods, sources, tested platform/game versions, findings, reproducible evidence, limitations, decision and follow-up work. Clearly separate observations from assumptions.
- Explain the scope independently of local planning files. Link back to a task when available, but do not make untracked `tasks/` files the only durable source of requirements.
- Keep reusable automated-test fixtures in the established test fixture locations and link them from the report; do not duplicate them just for documentation.
- Do not include personal saves, credentials or sensitive raw logs. Record unavailable evidence honestly.

Create reports when results exist; this directory guide does not indicate that any research ticket has been completed. Future research/spike tickets must follow the same convention.

## Research results — 24–25 October 2026

| Ticket | Report | Decision |
| --- | --- | --- |
| R01 | [Retired scope record](../tasks/00-research/R01-complete-the-blocked-mapgenie-feature-audit.md) | Remains retired; full-site audit not reopened |
| R02 | [Content provenance](R02-establish-content-provenance-and-reuse-permissions.md) | Complete; restricted permitted inputs, reference assets/data blocked |
| R03 | [Active-slot identification](R03-prove-active-in-game-slot-identification.md) | Complete no-go; no supported runtime identity proof |
| R04 | [Decoding boundaries](R04-establish-save-decoding-and-version-boundaries.md) | Complete; 21 synthetic checks plus user-validated real snapshot; store/build scope limited |
| R05 | [Freshness](R05-prove-freshness-of-item-and-world-discovery-signals.md) | Complete for scoped persisted MVP; real snapshots plus four deterministic robustness checks, production timing unmeasured |
| R06 | [Reference behavior](R06-verify-save-dependent-tracker-behavior.md) | Complete synthetic browser inspection; real game compatibility unproven |
| R07 | [Recently recorded items](R07-recent-saved-item-observations.md) | Feasible as bounded in-session saved observations; nine synthetic policy checks; implementation proposed, not added |

Negative research results do not satisfy positive downstream support prerequisites. The initial reports predate production integration. The subsequent authorized implementation adds remembered Windows Steam selection, bounded decoding and persisted refresh for the observed save schema; see the project README for current scope. Subsequent content importers and scene/world geometry are documented in [content maintenance](content-maintenance.md). Optional private artwork is documented in [scene maps](scene-maps.md); it is not committed or publicly redistributed.

## Repository maintenance

- [Repository quality review](repository-quality-review.md) records the original findings.
- [Implemented guardrails](repository-guardrails.md) distinguishes active checks from remaining work.
- [Content maintenance](content-maintenance.md) records source and output ownership.
- [Interaction animation review](interaction-animation-review.md) proposes restrained feedback, accessibility rules and a measured rollout; production animations are unchanged.
