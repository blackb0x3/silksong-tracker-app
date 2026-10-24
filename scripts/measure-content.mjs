import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { contentPackSchema } from '../src/lib/content.ts';
const files = ['src/content/catalog.json', 'src/content/room-atlas.json'];
const sources = files.map(path => ({ path, text: readFileSync(path, 'utf8') }));
const load = () => {
  const catalog = contentPackSchema.parse(JSON.parse(sources[0].text));
  const atlas = JSON.parse(sources[1].text);
  return { catalog, atlas };
};
globalThis.gc?.();
const heapBefore = process.memoryUsage().heapUsed;
const start = performance.now();
const retained = load();
const coldMs = performance.now() - start;
globalThis.gc?.();
const retainedHeapBytes = process.memoryUsage().heapUsed - heapBefore;
let peakHeapBytes = process.memoryUsage().heapUsed;
const warmStart = performance.now();
for (let i = 0; i < 30; i++) { load(); peakHeapBytes = Math.max(peakHeapBytes, process.memoryUsage().heapUsed); }
const warmMeanMs = (performance.now() - warmStart) / 30;
const assets = readdirSync('dist/assets').map(name => { const path = `dist/assets/${name}`; const bytes = readFileSync(path); return { path, bytes: statSync(path).size, gzipBytes: gzipSync(bytes).length }; });
process.stdout.write(JSON.stringify({ runtime: process.version, platform: process.platform, architecture: process.arch, records: retained.catalog.entries.length, rooms: retained.atlas.rooms.length, files: sources.map(({ path, text }) => ({ path, bytes: Buffer.byteLength(text), gzipBytes: gzipSync(text).length, sha256: createHash('sha256').update(text).digest('hex') })), coldMs, warmMeanMs, retainedHeapBytes, peakHeapBytes, assets, note: 'Content parse/validation microbenchmark, not native WebView startup or package installed memory. Atlas parse excludes renderer and schema validation.' }, null, 2) + '\n');
