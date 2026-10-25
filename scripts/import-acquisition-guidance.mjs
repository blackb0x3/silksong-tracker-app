import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { extractGuidance, classifyGuidance, makeImportedRecord } from './lib/import-guidance.mjs';
import { mergeGuidancePacks } from './lib/merge-guidance.mjs';
import { validateAcquisitionGuidance } from '../src/lib/acquisitionGuidanceSchema.ts';

const revision = '7f85ff6146516f913065143c67e3402247557e8c';
const checkout = process.argv.find(value => value.startsWith('--source='))?.slice(9);
if (!checkout) throw new Error('Usage: node scripts/import-acquisition-guidance.mjs --source=/path/to/pinned/checkout [--write]');
if (execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() !== revision) throw new Error('Source revision differs from approved pin');
execFileSync('git', ['-C', checkout, 'diff', '--exit-code', 'HEAD', '--', 'LICENSE', 'src/dictionary/categories'], { stdio: 'pipe' });
const license = readFileSync(join(checkout, 'LICENSE'), 'utf8');
if (!license.includes('MIT License') || !license.includes('Permission is hereby granted')) throw new Error('Expected permitted MIT source');
const catalog = JSON.parse(readFileSync('src/content/catalog.json', 'utf8'));
const locations = new Set(JSON.parse(readFileSync('scripts/data/guidance-location-labels.json', 'utf8')));
const overrides = JSON.parse(readFileSync('scripts/data/acquisition-guidance-overrides.json', 'utf8'));
const directory = join(checkout, 'src/dictionary/categories');
const extracted = readdirSync(directory).filter(name => /\.tsx?$/.test(name)).sort().flatMap(name => extractGuidance(readFileSync(join(directory, name), 'utf8'), name));
const imported = new Map(extracted.map(entry => [entry.itemId, entry]));
// The pinned cache source repeats one placeholder-only identity; never merge factual guides.
if (imported.size !== extracted.length) {
  const seen = new Map();
  for (const entry of extracted) {
    if (seen.has(entry.itemId) && !(classifyGuidance(entry.guidance, locations) === 'placeholder' && seen.get(entry.itemId) === entry.guidance)) throw new Error('Duplicate factual item identifiers');
    seen.set(entry.itemId, entry.guidance);
  }
}
const ids = new Set(catalog.entries.map(entry => entry.id));
const records = new Map(extracted.filter(entry => ids.has(entry.itemId)).map(entry => makeImportedRecord(entry, locations)).filter(Boolean).map(record => [record.itemId, record]));
if (new Set(overrides.map(record => record.itemId)).size !== overrides.length) throw new Error('Duplicate override identifiers');
for (const record of overrides) records.set(record.itemId, record);
const basePack = { version: 1, sources: [
  { id: 'source.completionist', label: 'Silksong Completionist', url: 'https://github.com/Br3zzly/silksong-completionist', revision, license: 'MIT' },
  { id: 'source.project', label: 'Project guidance review', url: 'https://github.com/blackb0x3/silksong-tracker-app', revision: 'acquisition-review-2026-10-25', license: 'MIT' },
], records: [...records.values()].sort((a, b) => a.itemId.localeCompare(b.itemId, 'en')) };
const canonicalOverrides = JSON.parse(readFileSync('scripts/data/canonical-guidance-overrides.json', 'utf8'));
const inventoryFamilies = JSON.parse(readFileSync('scripts/data/inventory-family-guidance.json', 'utf8'));
const occurrenceOverrides = JSON.parse(readFileSync('scripts/data/occurrence-guidance-overrides.json', 'utf8'));
const baseAtlas = JSON.parse(readFileSync('src/content/room-atlas.json', 'utf8'));
const atlasExpansion = JSON.parse(readFileSync('src/content/atlas-locations.json', 'utf8'));
const removed = new Set(atlasExpansion.replacedIds);
const markerIds = new Set([...baseAtlas.locations.filter(marker => !removed.has(marker.id)), ...atlasExpansion.locations].map(marker => marker.id));
const pack = validateAcquisitionGuidance(mergeGuidancePacks(basePack, canonicalOverrides, occurrenceOverrides, inventoryFamilies), ids, markerIds);
records.clear();
for (const record of pack.records) records.set(record.itemId, record);
const categories = catalog.categories.map(category => {
  const entries = catalog.entries.filter(entry => entry.categoryId === category.id);
  const counts = { missing: 0, placeholder: 0, 'location-only': 0, hint: 0, 'reviewed-route': 0 };
  for (const entry of entries) {
    const original = classifyGuidance(imported.get(entry.id)?.guidance ?? entry.guidance, locations);
    const record = records.get(entry.id);
    counts[record && record.coverage !== 'missing' ? record.coverage : original]++;
  }
  return { categoryId: category.id, total: entries.length, ...counts, reviewed: entries.filter(entry => records.get(entry.id)?.reviewed).length };
});
const atlas = JSON.parse(readFileSync('src/content/room-atlas.json', 'utf8'));
const expansion = JSON.parse(readFileSync('src/content/atlas-locations.json', 'utf8'));
const replaced = new Set(expansion.replacedIds);
const world = JSON.parse(readFileSync('src/content/world-atlas.json', 'utf8'));
const roomRegions = new Map(world.rooms.map(room => [room.sceneId, room.region ?? 'Unknown']));
const unlinkedMarkers = [...atlas.locations.filter(marker => !replaced.has(marker.id)), ...expansion.locations].filter(marker => !marker.itemId).map(marker => ({ markerId: marker.id, sceneId: marker.sceneId, region: roomRegions.get(marker.sceneId) ?? 'Unknown', coverage: 'missing' }));
const report = { version: 1, sourceRevision: revision, categories, unlinkedMarkers, reviewedBatch: overrides.map(record => ({ itemId: record.itemId, coverage: record.coverage })), remaining: catalog.entries.filter(entry => !overrides.some(record => record.itemId === entry.id)).map(entry => ({ itemId: entry.id, categoryId: entry.categoryId, coverage: classifyGuidance(imported.get(entry.id)?.guidance ?? entry.guidance, locations) })) };
const output = JSON.stringify(pack) + '\n';
if (process.argv.includes('--write')) {
  writeFileSync('src/content/acquisition-guidance.json', output);
  writeFileSync('docs/acquisition-guidance-coverage.json', JSON.stringify(report, null, 2) + '\n');
}
process.stdout.write(JSON.stringify({ mode: process.argv.includes('--write') ? 'write' : 'dry-run', sourceRevision: revision, records: pack.records.length, reviewed: overrides.length, bytes: Buffer.byteLength(output), categories }, null, 2) + '\n');
