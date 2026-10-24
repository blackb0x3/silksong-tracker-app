# Q02 content measurements

24 October 2026. Reproduce after `npm run build` using `node --expose-gc scripts/measure-content.mjs`. This measures deterministic bundled content, not a native WebView or installer.

Runtime: v24.18.0 linux x64. Records: 1488; room dimensions: 565.

| File | Raw bytes | Gzip bytes | SHA-256 |
| --- | ---: | ---: | --- |
| `src/content/catalog.json` | 856491 | 56016 | `1bd0224f7920320a75cf1109e31da37592db87f9c099e8fc3e08920cc84e6a8e` |
| `src/content/room-atlas.json` | 73167 | 9994 | `729175e51a494269723fc5c5e89e8e59e0945cd5b376c72d56e32fe276849579` |

Content cold parse/validation: 22.20 ms; warm mean over 30 runs: 8.01 ms. Retained heap delta after GC: 2123424 bytes; observed process heap peak during repeats: 89014328 bytes (includes Node, Zod and transient allocations). Atlas parse excludes renderer/schema-validation time.

Built web assets total 1188637 bytes; gzip total 173844 bytes. The raw JavaScript chunk includes local structured content and guidance; no runtime content downloads occur. Original glyphs replace imported game icons. Thirteen duplicate source catalog records were removed.

Runtime content sources are local imports, tracking uses local IPC/files, and production CSP excludes remote connections and frames. External reference links open only after explicit user action and are optional. Native installed package size, WebView startup/steady memory and complete geographical map budgets remain unmeasured. Native E2E remains deferred under issue #6; this room atlas does not establish full map completeness.
