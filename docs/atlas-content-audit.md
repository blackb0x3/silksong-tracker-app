# Atlas location coverage and discovery

The earlier atlas contained 136 pickup coordinates. It omitted most benches, travel stations, vendors, NPCs, encounters, quests and world interactions even though the reference sources already supplied them. Its completion-card spoiler switch also hid most uncollected and unlinked locations, while the type panel listed locked types with zero counts.

## Source and reproducibility

The expanded factual inventory is derived from [Pharloom Calculator](https://github.com/betorzdev/pharloom-calculator/tree/ebcc2e9bda3c84ba3529d982d429a724b94597eb), pinned revision `ebcc2e9bda3c84ba3529d982d429a724b94597eb`, the same MIT source already used for exact world geometry and reveal rules. Its `js/app-map.js` assembles locations from `spots.js`, `map.js`, `people.js`, `collectibles.js`, journal/encounter records, and the game's extracted object coordinates. We reuse its complete no-save guide inventory as factual input, rather than scrape MapGenie or redistribute an undocumented coordinate database. The software notice is retained in THIRD_PARTY_NOTICES.txt. No artwork, descriptions or upstream application JavaScript is included in this import.

Run `node scripts/import-atlas-locations.mjs /path/to/pinned/source/checkout` to reproduce `src/content/atlas-locations.json`. The importer checks the exact Git revision, evaluates the source in an isolated development VM with no filesystem/network API, and retains only names, source identities, coordinates, placement precision, type and canonical linkage. This is a development operation; the app bundles validated static JSON and has no runtime fetch or download requirement.

The source emits **3,216 static guide locations across 66 types**. All are retained, with no unresolved placement omissions. Matching source object identifiers, exact single-rule catalog identities and reviewed original object aliases reconcile 135 earlier markers while retaining their stable IDs. One original Crawbell location remains additional, yielding **3,217 records**. Existing legacy selection IDs remain available. Canonical progress is linked for **1,889 imported locations**; unsupported acquisition facts remain unknown. Multiple locations or variants can refer to the same canonical item: location counts are never completion totals.

Included families cover benches, Bellways, Ventrica, vendors, Shakra, NPCs and wish givers; bosses, arena battles, journal enemies and Void Masses; equipment and upgrades; all source collectible families; maps, resource pickups and caches; quest items/objectives and Wishwalls; levers, pressure plates, gates, locks, shortcuts, breakable walls, silk barriers, lifts and hidden corners. The MapGenie screenshot is a taxonomy/interaction reference, not the authority for counts: its point-of-interest totals can differ from this source's granularity and alternate-location coverage.

## Placement fidelity and state limits

Exact source world anchors are retained directly. Scene coordinates are obtained by the inverse of the existing verified scene-to-world transform; original independently recorded local coordinates are kept for reconciled markers. Subpiece pins use the pinned source's scene/graph ownership. Interiors and zero-size map records may have a verified world anchor but no meaningful local transform: those records appear in the world view and are omitted from the individual coordinate diagram unless original local measurements exist.

The source distinguishes explicit object/pin coordinates from room-level location hints. The latter are labelled as scene-level in location details, not presented as measured object positions. Alternate-act vendors/NPCs and conditional events are guide locations, not a live claim that the character/event is currently there; details state this limitation. This work does not introduce memory hooks or new save reads. Current canonical progress still comes from the existing normalized saved snapshot.

## Discovery and filters

- **Whole map:** all supported map location types are available, regardless of saved visits, item acquisition, or the Progress tab's spoiler setting.
- **Unlocked sections:** options are derived from the same saved map-piece unlock rules as scenes and map groups. Both the owning scene and anchor must be within the revealed piece set. Missing/unknown save reveal data exposes no unlocked types.
- Options are independent of their own toggles and transient search, status, act or group filters. A disabled type remains available to turn back on. A save rollback or slot change immediately recomputes discovered types without clearing remembered checkbox choices.
- Counts remain locations within the current view and explicit filters, before type toggles. Options follow map discovery, so a discovered type can show zero in a narrower selected scene/search.
- Each item-type group has a native checkbox: checked when all displayed child types are enabled, unchecked when none are enabled, and mixed when only some are enabled. Selecting a mixed group enables its displayed children. Group changes preserve other groups and types outside the current map coverage, including their remembered choices. Search/status filters can reduce counts to zero without removing these controls.
- World/scene markers, accessible lists, searches and type counts share the same reveal predicate. The redundant Atlas acquisition-spoiler checkbox was removed; Progress-tab spoiler preferences remain intact.

Original generic symbols distinguish location families without adding game icons. The world marker list is created only when expanded to keep the larger dataset responsive. Private map artwork remains gitignored and unchanged.

## Verification

Deterministic tests cover complete source-key coverage and deduplication, preserved legacy IDs, valid canonical references, exact anchors including zero-size source scenes, finite coordinates, distinct room hints, whole/unlocked/no-save/rollback discovery, checkbox persistence, and scene/world consistency. No real save or keychain entries are test fixtures. Runtime/browser checks and final gate results are recorded with the implementation handoff.

The final complete local gate passes **111 frontend tests and 33 Rust tests**, plus lint, frontend production build, Rust formatting and strict Clippy. Offline Chromium against the built app (synthetic IPC, external requests blocked) rendered 3,213 mode-appropriate world markers and 66 types; a synthetic purchased Moss Grotto map reduced this to 104 markers/28 types. It verified hide/show all, turning an unchecked discovered type back on, whole-map restoration, scene-mode content and a 640px layout without horizontal overflow or JavaScript errors. The full-world tab rendered in approximately 0.3 seconds on this host; this is a smoke measurement, not a native WebView latency guarantee.

The new static location JSON is 1,041,904 bytes raw and 111,563 bytes gzip. It contains 1,885 explicit point/pin anchors and 1,331 room-level hints; 246 imported records have only a verified world anchor. The source record total includes alternate locations and enemy populations, not 3,216 unique collectibles. Game-mode-specific markers and explicit act/status filters can reduce visible counts. Native package testing remains deferred under the repository's existing policy; no artwork was added to Git.

## Details for every map location — 25 October 2026

All map icons and accessible marker-list entries now open a location dialog directly, in both individual scenes and the full atlas. A completion-catalog link is optional: every location shows its available name, type, map group, scene, act/population evidence and placement precision. Linked records additionally reuse the existing saved-progress and offline guidance content. Unlinked locations explicitly state that completion tracking/additional guidance is unavailable rather than suppressing the dialog or inventing facts. Atlas details follow the visible map selection, not the separate Progress-tab spoiler setting; Progress-card details retain their original spoiler behavior.

Dialogs are mounted inside the map viewport so they remain usable in fullscreen. Native modal behavior is shared with Progress details, with keyboard focus wrapping, Escape/backdrop dismissal, and restoration to either SVG icons or accessible-list buttons. Removing a marker through filters closes its dialog without reopening it when filters are restored; changing save generation clears open map details. Saved status updates remain live while a visible location is open.

Eight focused regression tests cover linked/unlinked icons, both views, keyboard/list activation, focus restoration, filter removal, save-generation changes, rollback of saved completion, and approximate placement metadata. Offline Chromium against the production build (synthetic IPC and external requests blocked) verified direct details, keyboard/escape, fullscreen visibility, focus wrapping/restoration and list actions in both views with no JavaScript errors. Native installed-window testing remains outside this web smoke check.
