# Map-first Atlas redesign

## V05 viewport and controls

The Atlas now uses a full-width map surface, compact toolbar and a floating, collapsible item palette. Coverage/group/search and world/scene controls remain in the viewport's own fullscreen container. Secondary status/act/bounds/visit controls, all discovered item types and scene navigation are in the internally scrollable palette. Native non-passive wheel handling still applies only to the SVG; palette and toolbar scrolling does not zoom the map. Both fullscreen directions and Escape remain unchanged.

When there is no remembered viewport or explicit Progress target, Atlas starts on the world map instead of an empty scene picker. Remembered individual scenes and explicit links still open the requested scene. Whole/unlocked rules, coordinate transforms, source records and marker predicates are unchanged. The selected art's broad geography and floating palette are followed without copying generated coordinates, sample counts or assets.

The toolbar/palette are passed as presentation slots to MapViewport, keeping every control inside fullscreen. MapViewport's SVG remains the isolated input target. Atlas-only styles use V01 tokens; no shared shell or detail component ownership was changed. At constrained sizes the toolbar wraps and palette can collapse; page scrolling retains access to the full canvas and supporting marker list.

Verification: 25 focused frontend tests cover existing coverage/group/type invariants, scene navigation, wheel cancellation and fullscreen; production build and focused lint pass. Isolated offline Chromium with synthetic IPC confirms canvas wheel changes viewBox without page scroll, palette wheel does not zoom, coverage controls remain inside fullscreen, second-click exit works, and 640px layout has no document overflow. Temporary visual captures: /tmp/redesign-v05-desktop.png, /tmp/redesign-v05-narrow.png and /tmp/redesign-v05-fullscreen.png. The desktop capture deliberately selects benches/vendors and zooms the map to demonstrate readable geography; no default category preference is changed. No real save, source artwork or private path is part of the evidence.


## V06 anchored previews

Both scene and world markers now open a named, nonmodal location preview. It reuses shared compact detail content and always offers Full details in the native dialog; canonical entries also offer View in Progress, and world locations offer Select scene. Unlinked locations retain their useful metadata without fabricated completion state. Existing filter and selection-generation invalidation remains authoritative.

Positioning uses the SVG's actual screen transform, including viewBox zoom, pan and letterboxing, then clamps within the map stage and prefers positions clear of the open palette. Resize, fullscreen and palette changes recalculate placement. Narrow stages use a scrollable bottom preview. Escape and close restore the marker/list opener; expanded-dialog close returns to Full details. Cross-navigation sends the canonical ID to the shared Progress target contract without enabling spoilers.

The Atlas header gap is reduced, and normal map height reserves the shell's measured fixed dock occlusion. Zero occlusion supports the shell's in-flow enlarged-text dock. Measurement uses document-relative position, so scrolling to a marker list cannot grow the canvas. A 280px minimum preserves a usable map in short windows, where the page can scroll.

Verification: 22 focused tests cover universal scene/world details, canonical navigation, filter/generation invalidation, helper edge/palette/narrow placement, wheel/fullscreen and scroll-stable height. Scoped lint and production build pass. Offline Chromium checks linked/unlinked scene/world and list activation, keyboard/modal focus, transformed preview movement and clamping, fullscreen dialogs, two-way fullscreen, wheel isolation, reset-map clearance above the dock and 640px layout. Evidence: /tmp/redesign-v06-reset.png, /tmp/redesign-v06-Individual-scene.png, /tmp/redesign-v06-Full-Pharloom-atlas.png and /tmp/redesign-v06-narrow.png. The native package gate remains deferred to issue #6; these are mocked browser checks, not live-game or native-window claims.
