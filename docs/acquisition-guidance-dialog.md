# Acquisition guidance in full details

P09 separates acquisition instructions from saved-state explanations. Full Progress dialogs and linked Atlas location dialogs share `AcquisitionGuidance`; compact inspectors keep a single short hint. The renderer consumes the locally validated guidance pack without fetching pages or embedding remote content.

The full view groups available locations, requirements, steps, costs, alternatives and caveats. Coverage is labeled as partial, location-only, reviewed route or unverified; missing data never becomes a fabricated route or an empty list claiming no prerequisites. Reviewed source facts are not a promise of exhaustive instructions. Source identity, revision and file are available in a collapsed disclosure. Existing save descriptions/rules remain separately collapsed under Save evidence.

Requirement relationships annotate acquired/missing/unknown from the accepted saved progress. These states do not establish that a route is accessible. Listed acts remain the catalog classification; alternatives can describe other supported acts. Known map locations use region/scene display names and preserve scene-level precision notices and existing map navigation.

Progress's existing spoiler preference gates acquisition prose, source metadata, related names and known locations, including for an acquired record with reveal disabled. Atlas callers retain their own established whole/unlocked discovery rules. Unlinked markers retain type, location, precision information and the truthful no-guidance fallback; no completion links are invented.

## Validation

- 21 focused tests passed across AcquisitionGuidance, ItemDetails, AdaptiveDetails and LocationDetails. Seven new cases cover structured costs/alternatives, unknown/no-save evidence, prerequisite acquired/missing/unknown, hidden source/relationship/location text, placeholders, partial coverage, compact content, and linked/unlinked map behavior. Existing tests cover scene/world icon and list entry paths, modal focus return, rollback concealment and generation/filter changes.
- Production build passed with the reviewed C27 pack; no new runtime dependency or network request was added by P09.
- Browser checks used the production build with synthetic IPC, blocked non-local requests and both Classic/Steel palettes at 1440×900 and 640×900. Craftmetal #1 displayed the 60/120 Rosary alternatives; Craftmetal #6's prerequisite updated from acquired to unknown across cached/stale snapshots. Escape and focus return passed. All four dialogs had a 720px viewport with vertical scrolling available; content heights were 1073/1192px, with no dialog/page horizontal overflow or browser errors.
- Local evidence: `/tmp/silksong-research/browser/check-guidance-dialog.mjs` and `/tmp/silksong-research/guidance-dialog/`. These checks are browser mocks, not native package tests or real game save mutations.

The content agent owns coverage/size/parse measurements and C26/C27 provenance. This UI does not claim complete routes for every item or guidance for unlinked map markers.
