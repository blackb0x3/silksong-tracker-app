# Progress overview presentation

The overview uses existing catalog and save selectors; it introduces no progress rules or IPC. Goal counts remain distinct from the game-reported percentage. Header controls retain preference storage and concealed-search semantics. Every catalog section remains reachable through the section navigation and global search.

Category panels render at most 24 records initially, with Show more in increments of 24. Filtering occurs before pagination so searching later records works without expanding every category. The representative Classic Main Progress browser fixture renders 69 cards across four category panels rather than all 108 matching entries. There is only one selected detail tree. This is a DOM-volume bound, not a measured CPU improvement claim.

At widths of at least 1100 CSS pixels, selection opens the V03 nonmodal inspector in the secondary column. Narrower windows use the existing native full dialog. Changing the tracked generation or filtering/concealing the selected record clears it; same-generation saved-state updates refresh it in place. Full details retain all guidance, alternate requirements, locations and evidence. Escape from that nested full dialog leaves the desktop inspector open.

Atlas navigation provides a pending record target. Progress respects its own spoiler setting and requires an explicit reveal action before clearing matching filters; it never enables spoilers implicitly. Dismissal, reveal and generation changes clear the shared target.

Active wishes are actual Wishes records with saved active state; journal observations are actual Journal records with saved discovered state. Neither panel uses reward records as substitutes. Empty/unknown states are labelled without inventing facts.

Validation: ProgressOverview (7), AdaptiveDetails (4), CompletionTracker (1), progressSelectors (4) pass; focused ESLint and production build pass. The offline mocked Chromium fixture shows mixed completed/missing/unknown records, desktop inspector, full-dialog Escape, narrow modal, and no horizontal overflow at 2560, 1920, 1100 and 640 pixels. Temporary evidence lives at `/tmp/redesign-v04-desktop.png`, `/tmp/redesign-v04-narrow.png`, `/tmp/redesign-v04-narrow-details.png`; browser script `/tmp/silksong-research/browser/check-redesign-progress.mjs`. No real saves are read or written. Native E2E remains deferred to issue #6.
