// @vitest-environment node
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isCollectibleLocation, mergedLocations } from '../lib/collectible-inventory.mjs';

const readContent = name => JSON.parse(readFileSync(new URL(`../../src/content/${name}.json`, import.meta.url), 'utf8'));

test('canonical and inventory reference coverage retains every reconciled identity exactly once', () => {
  const catalog = readContent('catalog');
  const pack = readContent('acquisition-guidance');
  assert.deepEqual(pack.records.map(record => record.itemId).sort(), catalog.entries.map(entry => entry.id).sort());
  const reconciliation = JSON.parse(readFileSync(new URL('../../docs/collectible-source-reconciliation.json', import.meta.url), 'utf8'));
  const inventory = pack.families.filter(family => family.inventory);
  assert.equal(inventory.length, reconciliation.families.length);
  assert.ok(inventory.length >= 47, 'Inventory reference scope must not silently shrink');
  assert.equal(new Set(inventory.map(family => family.familyId)).size, inventory.length);
  assert.ok(inventory.every(family => family.label && family.blocks.length));
});

test('every collectible occurrence has sourced acquisition actions and location facts independent of tracking links', () => {
  const base = readContent('room-atlas');
  const expanded = readContent('atlas-locations');
  const pack = readContent('acquisition-guidance');
  const markers = mergedLocations(base, expanded).filter(marker => isCollectibleLocation(marker, expanded.types));
  const families = new Map(pack.families.map(family => [family.familyId, family]));
  const occurrences = new Map(pack.occurrences.map(occurrence => [occurrence.markerId, occurrence]));
  const sources = new Set(pack.sources.map(source => source.id));
  assert.ok(markers.length >= 881, 'Baseline collectible scope must not silently shrink');
  for (const marker of markers) {
    const occurrence = occurrences.get(marker.id);
    assert.ok(occurrence, `Missing occurrence guidance: ${marker.id}`);
    const family = families.get(occurrence.familyId);
    const blocks = [...(family?.blocks ?? []), ...occurrence.blocks];
    assert.ok(blocks.some(block => block.kind === 'step' || block.kind === 'alternative'), `Missing acquisition action or alternative method: ${marker.id}`);
    assert.ok(blocks.some(block => block.kind === 'location'), `Missing location: ${marker.id}`);
    assert.ok(blocks.every(block => sources.has(block.sourceId) && block.sourcePath), `Missing provenance: ${marker.id}`);
    assert.ok(blocks.every(block => !/work in progress|source-recorded location|no additional description or guidance/i.test(block.text)), `Boilerplate guide: ${marker.id}`);
    assert.notEqual(occurrence.coverage, 'missing', marker.id);
  }
});
