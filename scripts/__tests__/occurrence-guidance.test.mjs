// @vitest-environment node
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { acquisitionWays, acquisitionNeeds } from '../lib/occurrence-guidance.mjs';
import { mergedLocations, isCollectibleLocation } from '../lib/collectible-inventory.mjs';
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const pack = read('../data/occurrence-guidance-overrides.json');
const expanded = read('../../src/content/atlas-locations.json');
const base = read('../../src/content/room-atlas.json');
test('all collectible occurrences have unique sourced knowledge independent of completion links', () => {
  const markers = mergedLocations(base, expanded).filter(marker => isCollectibleLocation(marker, expanded.types));
  expect(markers).toHaveLength(881);
  expect(new Set(pack.occurrences.map(row => row.markerId))).toEqual(new Set(markers.map(marker => marker.id)));
  expect(pack.occurrences).toHaveLength(markers.length);
  for (const row of pack.occurrences) {
    const blocks = [...row.blocks, ...(pack.families.find(family => family.familyId === row.familyId)?.blocks ?? [])];
    expect(blocks.some(block => block.kind === 'location')).toBe(true);
    expect(blocks.some(block => ['step', 'alternative'].includes(block.kind))).toBe(true);
    expect(row.coverage).toBe('hint'); // Source facts do not prove complete traversal routes.
    expect(blocks.every(block => block.sourcePath && block.sourceId && !/source-recorded|work in progress/i.test(block.text))).toBe(true);
  }
});
test('alternate vendor prices, prerequisites and resource quantities survive import', () => {
  const alternate = pack.occurrences.find(row => row.markerId === 'pharloom:piece:0:grindle');
  expect(alternate?.blocks.some(block => block.amount === 320 && block.currency === 'Rosaries')).toBe(true);
  expect(pack.families.find(family => family.familyId === 'family.frayed-rosary-string')?.blocks.some(block => block.text.includes('30 Rosaries'))).toBe(true);
  expect(pack.occurrences.some(row => row.blocks.some(block => block.kind === 'requirement' && block.text.includes('White Key')))).toBe(true);
  expect(pack.occurrences.find(row => row.markerId === 'Room_CrowCourt_02|Crawbell')?.blocks.some(block => block.kind === 'use' && block.text.includes('Bellhome'))).toBe(true);
});
test('structured methods use source names and preserve unknown requirements without evaluating flags', () => {
  const tables = { how: { NPCS: { vendor: { en: 'Vendor' } }, KEYS: { white: { name: { en: 'White Key' } } } }, collectibles: { WISHES: [] } };
  const blocks = acquisitionWays([{ kind: 'shop', vendor: 'vendor', price: 60, craftmetal: 1, needs: ['unknownFlag'] }], tables, { label: 'Example' });
  expect(blocks.some(block => block.amount === 60 && block.currency === 'Rosaries')).toBe(true);
  expect(blocks.some(block => block.amount === 1 && block.currency === 'Craftmetal')).toBe(true);
  expect(blocks.some(block => block.text.includes('unknownFlag'))).toBe(false);
  expect(acquisitionNeeds({ keys: ['white'], or: 'clawline' }, tables)[0].text).toContain('Clawline provides an alternative');
  expect(() => acquisitionWays([{ kind: 'script' }], tables)).toThrow('Unreviewed acquisition method');
});
test('source evidence audit never promotes quantity or composite checks to runtime collection state', () => {
  const audit = read('../../docs/collectible-occurrence-evidence.json');
  expect(audit.entries).toHaveLength(881);
  expect(audit.entries.filter(row => !row.itemId)).toHaveLength(502);
  expect(audit.entries.filter(row => row.disposition === 'composite-or-held-evidence-not-pickup-proof')).not.toHaveLength(0);
  expect(audit.entries.every(row => !('acquired' in row))).toBe(true);
});


test('Silkshot occurrence guidance contains only its own repair method and price', () => {
  for (const [id, name, cost] of [
    ['pharloom:tools:silkshot', 'Forge Daughter', 240],
    ['pharloom:tools:silkshot:architect', 'Twelfth Architect', 130],
    ['pharloom:tools:silkshot:original', 'crafting table', null],
  ]) {
    const blocks = pack.occurrences.find(row => row.markerId === id)?.blocks ?? [];
    const actions = blocks.filter(block => ['step', 'alternative'].includes(block.kind));
    expect(actions).toHaveLength(1);
    expect(actions[0].text).toContain(name);
    expect(blocks.filter(block => block.currency === 'Rosaries').map(block => block.amount)).toEqual(cost == null ? [] : [cost]);
    expect(blocks.filter(block => block.currency === 'Craftmetal').map(block => block.amount)).toEqual([1]);
  }
});
