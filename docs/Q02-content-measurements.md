# Q02 content measurements

24 October 2026. Reproduce after `npm run build` using `node --expose-gc scripts/measure-content.mjs`. This measures deterministic bundled content, not a native WebView or installer.

Runtime: v24.18.0 linux x64. Records: 1488; room dimensions: 565.

| File | Raw bytes | Gzip bytes | SHA-256 |
| --- | ---: | ---: | --- |
| `src/content/catalog.json` | 788269 | 43184 | `ab57065f9e1d6de2b58356665f3bb8777d01b13b677d00c6a396cf7d1d8ff112` |
| `src/content/room-atlas.json` | 71871 | 9377 | `3767038923bd8447a380cb19dd82ecb28c2491b11f19722a3091ebf8429fbb80` |

Content cold parse/validation: 23.41 ms; warm mean over 30 runs: 7.91 ms. Retained heap delta after GC: 2029584 bytes; observed process heap peak during repeats: 85226216 bytes (includes Node, Zod and transient allocations). Atlas parse excludes renderer/schema-validation time.

Built web assets total 1117928 bytes; gzip total 159560 bytes. The larger raw JavaScript chunk is primarily structured local content; compressed content is small and no runtime downloads occur. Project-owned glyphs replace imported game icons. Duplicate catalog records were removed; no game art, raster map, or offline WebView installer is shipped.

Runtime content sources are local imports, tracking uses local IPC/files, and production CSP excludes remote connections and frames. External reference links open only after explicit user action and are optional. Native installed package size, WebView startup/steady memory and complete geographical map budgets remain unmeasured; native E2E remains deferred under issue #6. This room atlas does not establish full map completeness.
