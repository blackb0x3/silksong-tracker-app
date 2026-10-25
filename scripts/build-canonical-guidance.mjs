import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadPharloomKnowledge, PHARLOOM_REVISION } from './lib/load-pharloom-knowledge.mjs';
import { extractGuidance, makeImportedRecord } from './lib/import-guidance.mjs';
import { buildCanonicalGuidance } from './lib/canonical-guidance.mjs';

const argument = name => process.argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const source = argument('source'), completionist = argument('completionist');
if (!source || !completionist) throw new Error('Usage: node scripts/build-canonical-guidance.mjs --source=PHARLOOM --completionist=COMPLETIONIST [--write]');
const completionistRevision = '7f85ff6146516f913065143c67e3402247557e8c';
if (execFileSync('git', ['-C', completionist, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() !== completionistRevision) throw new Error('Completionist revision mismatch');
execFileSync('git', ['-C', completionist, 'diff', '--exit-code', 'HEAD', '--', 'LICENSE', 'src/dictionary/categories'], { stdio: 'pipe' });
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const catalog = read('src/content/catalog.json');
const baseAtlas = read('src/content/room-atlas.json'), expansion = read('src/content/atlas-locations.json');
const replaced = new Set(expansion.replacedIds);
const locations = [...baseAtlas.locations.filter(marker => !replaced.has(marker.id)), ...expansion.locations];
const tables = loadPharloomKnowledge(source);
const labels = new Set(read('scripts/data/guidance-location-labels.json'));
const categoryDirectory = join(completionist, 'src/dictionary/categories');
const imported = readdirSync(categoryDirectory).filter(name => /\.tsx?$/.test(name)).sort().flatMap(name => extractGuidance(readFileSync(join(categoryDirectory, name), 'utf8'), name)).map(entry => makeImportedRecord(entry, labels)).filter(Boolean);
const existing = new Map(imported.map(record => [record.itemId, record]));
for (const record of read('scripts/data/acquisition-guidance-overrides.json')) existing.set(record.itemId, record);
const families = read('scripts/data/occurrence-guidance-overrides.json').families;
const result = buildCanonicalGuidance({ catalog, baseRecords: [...existing.values()], tables, locations, world: read('src/content/world-atlas.json'), families });
const sources = [{ id: 'source.pharloom', label: 'Pharloom Calculator', url: 'https://github.com/betorzdev/pharloom-calculator', revision: PHARLOOM_REVISION, license: 'MIT' }];
const counts = {};
for (const row of result.audit) counts[row.disposition] = (counts[row.disposition] ?? 0) + 1;
const report = { version: 1, sourceRevision: PHARLOOM_REVISION, completionistRevision, counts, records: result.audit };
if (process.argv.includes('--write')) {
  writeFileSync('scripts/data/canonical-guidance-overrides.json', JSON.stringify({ sources, records: result.records }) + '\n');
  writeFileSync('docs/canonical-guidance-review.json', JSON.stringify(report, null, 2) + '\n');
}
process.stdout.write(JSON.stringify({ write: process.argv.includes('--write'), records: result.records.length, counts, sourceMethods: result.audit.filter(row => row.sourceTargets.length).length, structuredActions: result.audit.filter(row => row.hasStructuredAction).length, locations: result.audit.filter(row => row.hasLocation).length, missing: result.audit.filter(row => row.coverage === 'missing').length }) + '\n');
