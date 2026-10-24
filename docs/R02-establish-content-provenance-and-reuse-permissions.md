# R02 — Content provenance and reuse decision

Date: 24 October 2026. [Ticket](../tasks/00-research/R02-establish-content-provenance-and-reuse-permissions.md).

## Decision

Research complete with a **restricted go** for original project material and the already attributed Tabler icon. No reference map, game artwork, description collection or location dataset is cleared for bundling. This is an input-selection decision, not a claim that all content dependencies are available. F01 can define original identifiers; C01 must obtain permitted geometry and one evidenced location before shipping game content. No assets or reference datasets were imported and no pipeline was built.

## Method and source revisions

Inspected the local inventory, map requirements, license and THIRD_PARTY_NOTICES.txt; queried public repository metadata and recursive trees; read source README/package/license files. External pages accessed on the report date. No game version or platform was tested for this rights review.

- **T**: [tracker tree](https://github.com/th3r3dfox/silksong-tracker/tree/3a2e568020cc19ee02cb85a7a0c72089b8f96f5f), revision `3a2e568020cc19ee02cb85a7a0c72089b8f96f5f`. Its [package metadata](https://github.com/th3r3dfox/silksong-tracker/blob/3a2e568020cc19ee02cb85a7a0c72089b8f96f5f/package.json) declares MIT. No license-named file was present in the recursive tree; GitHub's license metadata was null. This is incomplete notice/provenance evidence, not evidence that the author explicitly prohibited reuse.
- **S**: [Stagstation license](https://github.com/dizzyfrogs/stagstation/blob/475357523442333586ed4c80a96216340903c7ac/LICENSE), revision `475357523442333586ed4c80a96216340903c7ac`, MIT, copyright 2025 AJB. Its README credits bloodorca/hollow for conversion logic; that upstream's inspected revision `489b2d313953a6b54e49b9b8633657c9baee7bd0` has no license-named file. Do not assume a downstream license resolves upstream provenance.
- **TC**: [Team Cherry FAQ](https://www.teamcherry.com.au/faq), unversioned, accessed on the report date. Its media and merchandise policies do not establish a desktop companion's right to redistribute extracted game assets. No broader prohibition or permission is inferred.
- **TB**: [Tabler license](https://github.com/tabler/tabler-icons/blob/a4ce1404bc6d24d3c365afe7b258d6bf6f48d62d/LICENSE), revision `a4ce1404bc6d24d3c365afe7b258d6bf6f48d62d`, MIT, copyright 2020–2026 Paweł Kuna.
- **MG**: [MapGenie](https://mapgenie.io/hollow-knight-silksong/maps/pharloom) and the user-supplied [sidebar screenshot](../tasks/evidence/mapgenie-sidebar.png), dated by the existing inventory, not a versioned dataset. Attempt to inspect `https://mapgenie.io/terms-and-conditions` failed; permission remains unestablished.
- **W**: [Hollow Knight Wiki copyright page](https://hollowknight.wiki/w/Hollow_Knight_Wiki:Copyrights), inaccessible in this inspection. No license, page revision or image permission assumed.

## Input register

“Blocked” means not approved as a distributable input in this repository. It does not prohibit viewing reference behavior. Allowed transformations below apply only to rights actually established.

| Input / coverage | Source / revision | Permission and notice | Allowed transformations / disposition | Replacement or release condition |
| --- | --- | --- | --- | --- |
| World/region/room map images, geometry and explored masks (M01/M02/M09/M10) | T, MG; TC underlying art | No asset-specific grant established; required notices unknown | Blocked: no cropping, tracing, compression or tiling for distribution authorized by this review | Original schematic geometry from independently recorded measurements, with contributor permission and coordinate evidence; otherwise obtain explicit asset grant |
| Item, tool, boss, journal, quest and map marker artwork (C02–C16, C22–C25) | T/public assets; TC | Code metadata is not artwork permission | Blocked, including resized/recolored derivatives | Original generic symbols or selected TB icons with per-file provenance and MIT notice; these do not supply game artwork |
| Descriptions and acquisition guidance (P05, all content families) | T; W | Authorship and source license unresolved | Blocked bulk copying, translation or paraphrase of a copied collection | Write original concise guidance from independently verified observations; record author and review evidence |
| Coordinates, rooms, regions, act metadata, category crosswalks, POIs (C17–C25) | T, MG, inventory screenshot | No distributable dataset permission established | Screenshot labels are planning evidence, not a licensed coordinate database | Independently measure one bounded location slice and record method/version; no coordinate extraction from reference maps |
| Save-format facts, summary/item field candidates (R04) | T/src/save-decoder.ts and save-parser.ts; S/converter.js | Viewable technical evidence; T notice incomplete, S upstream provenance unresolved | Independent experiments and factual format notes may inform a new implementation; do not vendor these implementations | Original synthetic fixtures and original bounded experiment; obtain full attribution chain before any code reuse |
| Reference tracker code, probe mod and third-party utilities | T (MIT package declaration); S (MIT license with upstream credit) | Retain applicable copyright/license if later incorporated; no game asset rights implied | No code imported; copying held pending complete notices/provenance | Original implementation from a documented contract, or select a fully evidenced dependency |
| Existing desktop icon and generated variants | TB; local src-tauri/icons/app-icon.svg | Full MIT notice already in THIRD_PARTY_NOTICES.txt | Permitted color/padding/format adaptation with notice retained | Continue using local source and npm run icons |
| Newly authored diagrams, synthetic fixtures, original generic UI artwork | This project; revision is the eventual separately authorized commit | Project MIT; retain contributor attribution where required | Permitted original work; do not label a synthetic map as actual Pharloom geometry | Record files and authorship when created |
| Existing application dependencies | package-lock.json, src-tauri/Cargo.lock | Preserve dependency license files/notices; no new dependency selected here | Unchanged; this review is not a full transitive dependency license audit | Reassess exact locked package and notices when adding/reusing code |

## Verification and handoff

Coverage checked against every intended family in INVENTORY.md and all seven map sidebar groups: maps/rooms, images/icons, prose, location/data mappings, save facts and code are represented above. Compared TB revision, copyright and transformations to THIRD_PARTY_NOTICES.txt; the current notice already contains the required MIT text. No new third-party material is distributed, so no notice was added speculatively.

For each future input record its exact file/revision/hash, original author, upstream sources, explicit grant, notice destination, transformation and game-version evidence. An MIT label at repository level must not erase a separate artwork/dataset provenance gap. GitHub's [licensing guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) explains why public visibility alone is insufficient.

Remaining work: secure a permitted one-room/one-item slice for C01, resolve tracker notices before code reuse, and verify wiki licensing per text/image revision if selected. No permission requests were sent to third parties. Changed files: this report and its ticket. Verification was documentary; no runtime code, dependencies or packaging changed.

## Subsequent permitted inputs — 24 October 2026

The initial restricted-go input register is extended by concrete permissive sources, not by treating all reference assets as cleared:

- [Br3zzly/silksong-completionist at 7f85ff6146516f913065143c67e3402247557e8c](https://github.com/Br3zzly/silksong-completionist/tree/7f85ff6146516f913065143c67e3402247557e8c) includes a full MIT license naming Br3zzly and Sai Kishore Komanduri. Factual catalog metadata and authored acquisition hints are bundled with that notice. Game flavour descriptions, artwork, JSX and remote embeds remain excluded. See the [catalog report](C01-completion-catalog.md).
- [timothymarriott/Silksong-Rando at 90bf61d44d634f85aa4c2b8ebb58336f4b9c6f41](https://github.com/timothymarriott/Silksong-Rando/tree/90bf61d44d634f85aa4c2b8ebb58336f4b9c6f41) includes a full MIT license naming Timothy Marriott and records its own measured scene bounds/local locations. Only used factual dimensions, coordinates and exact field crosswalks are incorporated, with the notice retained. See [atlas provenance](M01-room-atlas-provenance.md).
- Original code, glyphs, relationship metadata and independently implemented field evaluation remain project-authored. th3r3dfox is consulted as factual parsing evidence; its code and artwork are not copied. Its scenes.json normalized view anchors do exist, but this does not clear the reference coordinate dataset or raster artwork for bundling and does not provide navigable room outlines.

Current content hashes and compactness measurements are recorded in [Q02](Q02-content-measurements.md). Actual geographic world-map redistribution inputs remain outstanding; no external permission requests were sent.
