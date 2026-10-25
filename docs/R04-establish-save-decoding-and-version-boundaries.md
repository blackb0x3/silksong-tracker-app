# R04 — Save decoding and version boundaries

Date: 24 October 2026. [Ticket](../tasks/00-research/R04-establish-save-decoding-and-version-boundaries.md).

## Decision

The initial bounded format investigation established **synthetic compatibility**; the follow-up below now adds real-save decoding and user validation. No actual game/store/platform version is approved for production decoding. A05 must not treat these fixtures or a matching `.dat` extension as a supported game build. A `.json` synthetic fixture can support R06 reference-UI experiments independently of automatic game integration.

## Follow-up — real slot-2 snapshot validated by the user

During the authorized read-only experiment on 24 October 2026, the candidate envelope decoded multiple real snapshots from the user's nominated Windows slot 2, with save-reported version 1.0.30000. The user confirmed the detailed gameplay summary was factually correct. See the [R05 live observation and validation](R05-prove-freshness-of-item-and-world-discovery-signals.md) for evidence and limitations.

This advances the result beyond synthetic compatibility: real envelope decoding and the reported early-game state are now evidenced on this installation. Store and executable build have not been independently identified, so this is not a blanket platform/version support claim. No raw save was retained or used as a checked-in fixture. Earlier source analysis, synthetic test results and proposed safety limits below remain applicable; statements about no real testing describe the initial investigation.

## Slot-1 compatibility follow-up — 25 October 2026

The user's older casual slot could not load because it reports `playerData.version` **1.0.29315**. The decoder, cached-progress validator and frontend IPC schema each accepted only **1.0.30000**. The failure was the version boundary, not the amount of completed progress or a damaged file.

An authorized one-shot, read-only inspection found the same envelope and compatible consumed structures. The older snapshot had 290,526 decoded bytes, 17,723 JSON nodes and depth 8, comfortably inside existing limits. All 193 distinct direct player/map fields referenced by the catalog and reveal rules had the same types in the older and newer saves. Tools, crests, collectables, relics, materium, deposits, quests, journal and scene-persistence containers retained the expected shapes. This is structural compatibility evidence for the observed schema, not gameplay validation of every catalog entry.

The allowlist now explicitly includes both versions across decoding, cache and IPC. The projection retains the actual version, so a version change still starts a new recent-items baseline. Missing or malformed optional item evidence remains unknown; size, strict JSON, field checks and unknown-version rejection are unchanged. The independent Node-encrypted `tracking-save-1.0.29315.base64` fixture is entirely synthetic (including its 90.5% summary), exercises classic mode, mapping and deduplicated visits, and is not a copy or subset of the user's save. Regression tests cover binary-to-projection, both cache versions, IPC tracking/inspection and rejection of unreviewed versions and malformed counts. No raw player content or personal path is retained in this report or fixtures. A one-shot diagnostic using the actual Rust decoder successfully decoded the older real save after the change and projected 1,488 catalog items and 565 rooms; the temporary diagnostic was removed. Validation: 42 Rust tests, 17 focused tracking IPC tests, Rust formatting and strict Clippy passed.

## Current implementation scope — 24 October 2026

The user confirmed Windows Steam and authorized the remembered-slot MVP. A05 now enables only the observed envelope and save-reported `playerData.version` 1.0.30000, with explicit unknown-version rejection. This is compatibility with the user-validated persisted schema; it is not independent executable-build certification. The earlier empty production allowlist and R03 prerequisite below describe the original investigation and are superseded for this narrow MVP.

The original Rust decoder uses RustCrypto aes 0.8.4/ecb 0.1.2 and base64 0.22.1 for interoperability, following their published APIs ([ECB](https://docs.rs/ecb/0.1.2/ecb/), [Base64](https://docs.rs/base64/0.22.1/base64/)). ECB is the game's observed format, not authenticated encryption or a new storage design. No reference implementation is copied. Production parsing rejects duplicate JSON keys, bounds input/decrypted size, depth and node count, and validates projected field types. A Node-generated synthetic encrypted fixture verifies cross-language decoding. It contains invented scene names and numbers, not captured player data.

Only observed summary and visited-scene fields are projected. Raw visitedSceneIds are separate from canonical room entities, which remain empty until mapping evidence exists. Unknown map ownership/reveal and absent fields stay unknown; no canonical collectible mapping is assumed from the empty synthetic Collectables container. Broader content semantics remain gated separately.

## Sources and method

Inspected on the report date:

- [Reference decoder](https://github.com/th3r3dfox/silksong-tracker/blob/3a2e568020cc19ee02cb85a7a0c72089b8f96f5f/src/save-decoder.ts), [parser](https://github.com/th3r3dfox/silksong-tracker/blob/3a2e568020cc19ee02cb85a7a0c72089b8f96f5f/src/save-parser.ts), [summary rendering](https://github.com/th3r3dfox/silksong-tracker/blob/3a2e568020cc19ee02cb85a7a0c72089b8f96f5f/src/save-data.ts), and one field association in `src/data/essentials.json`, all at `3a2e568020cc19ee02cb85a7a0c72089b8f96f5f`.
- [Stagstation converter](https://github.com/dizzyfrogs/stagstation/blob/475357523442333586ed4c80a96216340903c7ac/converter.js), revision `475357523442333586ed4c80a96216340903c7ac`. Its implementation uses AES-256-ECB; its README's AES-128 wording is inconsistent with that implementation and the 32-byte key. We use the implementation as candidate evidence, not the prose label.

An original, isolated Node crypto experiment implements the documented candidate envelope with stricter validation. No third-party implementation or dataset was vendored. See [R02](R02-establish-content-provenance-and-reuse-permissions.md) for reuse restrictions. No game installation, real save, IPC, watcher or production parser was used. Tests ran on Node v24.18.0 / Linux WSL2, not inside the game.

## Candidate binary format

The observed code expects a 22-byte prefix (`0001000000ffffffff01000000000000000601000000`), a 7-bit continuation length for an ASCII Base64 string, encrypted bytes encoded by that string, and a final byte `0b`. Candidate encryption is AES-256-ECB with PKCS#7 padding and the shared 32-byte ASCII format key present in the linked implementations. Decrypted content is UTF-8 JSON. This is an interoperability format fact, not an authentication mechanism; valid padding does not establish authenticity, semantic validity or active-session ownership.

The spike recognizes only this specific envelope; it does not deserialize arbitrary .NET objects. Raw JSON is a separately selected reference import path, never an automatic fallback after failed binary decoding. Console/WGS containers, alternate headers, encryption variants and unknown versions are unsupported here. Matching this envelope alone cannot identify store or game version.

## Proposed safety boundaries

These are conservative implementation proposals verified against synthetic inputs, **not measured maximum real-save sizes**:

| Boundary | Policy / result |
| --- | --- |
| Encoded input | At most 8 MiB; inspect size before allocation/read in a future reader |
| Decrypted JSON | At most 4 MiB; preflight ciphertext size and recheck plaintext |
| Envelope | Exact prefix, canonical bounded length (at most five bytes / signed 31-bit length), exact payload length and terminator; no trailing bytes |
| Base64 / cipher | Strict alphabet and canonical encoding; nonempty ciphertext multiple of 16; reject bad padding |
| Text / schema | Fatal UTF-8 decoding, valid JSON object, expected container/field types; absent remains unknown |
| Future production hardening | Bound nesting (proposed 64 levels), collection counts (proposed 100,000) and decode time; reject duplicate keys; these are not implemented/proven in this small spike |
| Corrupt / partial write | Publish no partial replacement. Preserve a last-good snapshot only for the same independently confirmed session and label stale; retry a bounded stable read under A06 |
| Unsupported version | No guessing defaults. Reject or expose explicitly unsupported diagnostics; version allowlist currently empty |

The spike accepts only versionless synthetic projections for experimentation; a versionless real save is **not** production-approved. Buffer caps bound this experiment but it is intentionally not a production security parser.

## Field evidence

| Candidate field | Source observation | Experiment semantics / limitation |
| --- | --- | --- |
| playerData.completionPercentage | Reference parser requires integer; summary renders percent | Preserve 12 and 0; absent unknown. Formula and completion weights unverified |
| playerData.playTime | Reference summary treats number as seconds | 3661 corresponds to 1h 1m in that UI; absent unknown; game update cadence unknown |
| playerData.geo | Integer rendered as Rosaries | Preserve 123 or 0; absent unknown; not acquisition history |
| playerData.ShellShards | Integer rendered as Shell Shards | Preserve 45 or 0; absent unknown; not lifetime pickups |
| playerData.PurchasedBonebottomFaithToken | Parser boolean; essentials entry key-simple-1 associates it with Simple Key #1 | true/false/absent remain distinct; candidate purchase flag, not proof of current inventory or game-version behavior |
| playerData.scenesVisited | Parser array of strings | Candidate room visits only; not proof of purchased maps, reveal masks or sub-room exploration |

The item association is a single research fact, not an imported catalog, coordinate or description. Independent in-game validation is still required. No item default is inferred from a missing field or container.

## Fixtures, expected results and reproduction

[Original fixture cases](../src/__tests__/fixtures/research/save-candidates.json) contain seven cases: present true, present false/zero, absent, wrong number type, wrong boolean type, wrong root and future version. Each includes expected normalized values or rejection. They contain no player IDs, actual paths or captured save content. Synthetic numeric values were chosen by this project; field names derive from the cited schema. Project MIT applies to the newly authored fixture and experiment.

Run `node --test docs/R04/verify.mjs` from repository root. [Experiment](R04/verify.mjs) creates deterministic encrypted envelopes entirely in memory, verifies decoded equality and independently stated projections, and checks fourteen malformed/limit cases. **21 tests passed** on the report date. No binary fixtures need checking in: the fixed key, padding, JSON values and envelope generation reproduce them without random inputs. This round-trip is evidence of internal format consistency, not an independent real-game compatibility test.

## Platform/version matrix and handoff

| Platform/store | Tested actual build | Decision |
| --- | --- | --- |
| Windows Steam / GOG / other standalone | None | Candidate envelope only; not supported yet |
| Windows Microsoft Store / WGS | None | Container discovery and inner format unverified |
| macOS native | None | Not supported yet |
| Linux native / Proton / Steam Deck | None | Not supported yet |
| Console exports | None | Out of desktop scope; no support claim |
| Node synthetic candidate envelope | Versionless authored data only | 21 tests passed; research only |

Before A05, obtain a permitted sanitized specimen or controlled disposable profile for each claimed build/store/platform; record provenance, envelope, field types, expected decoded values and corruption behavior. Verify limits against real sizes without retaining sensitive logs. Unknown builds must remain unsupported until reviewed. A07 still also needs R03's missing active identity evidence. R06 may test the reference's explicit JSON importer using an original schema-shaped fixture, but must not call that a verified game save.

Changed files: this report, isolated verifier, shared fixture and ticket. No dependency or application behavior change. The verifier is not wired into the application's test/build commands.

## Decimal completion validation correction

A read-only follow-up on the nominated Windows Steam slot confirmed that `playerData.completionPercentage` uses decimal JSON number encoding, including whole-number values with a fractional suffix. The production integer-only projection rejected this valid field and marked the entire snapshot stale. Completion now remains a finite nonnegative floating-point value through decoding, IPC and the app-owned cache; inventory counts retain integer validation. Synthetic regression tests cover decimal zero, fractional values, integer encoding, malformed values and cache round-tripping. The updated production decoder successfully accepted the nominated save in a temporary read-only diagnostic; no raw save, personal path or gameplay values were retained. This does not expand the supported version or platform claims.
