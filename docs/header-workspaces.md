# Header workspaces

The four tabs use the space beside the title for their primary controls. The title
and tracked-save mode remain visible; the main content retains the full window
width. At 1,100 CSS pixels and below, the header stacks in reading order.

- Progress: filters, saved summary, and the summary interpretation note.
- Atlas: coverage, map group, item search, view choice, and viewport controls.
  Fullscreen moves those controls into the fullscreen panel and restores them on
  exit. Canvas sizing also observes the header so wrapping controls cannot hide
  the bottom of the map behind the dock.
- Save data: the existing inspect, format, and file-import controls. Inspection
  state stays in the existing component; moving the controls does not change
  tracking, import, export, or reset semantics.
- Help: links to the existing usage, platform, privacy, and reference headings.
  Anchor targets are keyboard focusable without joining the normal tab order.

The existing stable header portal is reused. Isolated components fall back to
inline rendering when no header host exists. Search fields retain their DOM node
across typing and saved-snapshot updates. Controls only change portal location
when entering or leaving actual fullscreen, not when typing or resizing.

## Validation

- Production build passes.
- 17 focused tests pass: search focus, fullscreen lifecycle, save inspection,
  and Help. Added regression cases cover controls moving into/out of fullscreen,
  retaining import selection in the header, and focusable Help destinations.
- Local headless Chromium checked all four tabs at 2,048, 1,280, and 640 CSS pixel
  widths in both Classic and Steel Soul themes (24 views). No horizontal page
  overflow or browser errors. Searches accept uninterrupted typing. Fullscreen
  entry/exit restores the toolbar and Help jumps focus their destination.
- At 2,048 pixels, the Atlas canvas starts at 188 pixels, with the controls beside
  its title. Progress sections begin at 209 pixels. Help content begins at 168
  pixels. The complete inspection form occupies the Save data header; its reset
  and preview workspace begins at 200 pixels.

Screenshots and the synthetic browser harness are local evidence under
`/tmp/silksong-research/header-layout/` and
`/tmp/silksong-research/browser/check-header-layout.mjs`. No game save data is
used by this harness. Native desktop testing remains outside this validation.

## Follow-up: reduce scrolling

The initial header-workspace design was superseded by the compact header/footer implementation. See [compact-header-footer.md](compact-header-footer.md) for final behavior and measurements. Shared identity and global stats now live in the existing footer; the header contains only local task controls.
