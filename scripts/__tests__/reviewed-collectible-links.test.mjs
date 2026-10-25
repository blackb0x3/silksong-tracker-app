// @vitest-environment node
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { reviewedCollectibleLinks, reviewedCollectibleItemId } from '../lib/reviewed-collectible-links.mjs';
const catalog = JSON.parse(readFileSync(new URL('../../src/content/catalog.json', import.meta.url), 'utf8'));
const atlas = JSON.parse(readFileSync(new URL('../../src/content/atlas-locations.json', import.meta.url), 'utf8'));
test('reviewed piece identities select reward goals, not the task sharing the quest rule', () => {
  expect(reviewedCollectibleLinks).toHaveLength(9);
  for (const [piece, quest, itemId] of reviewedCollectibleLinks) {
    const markerId = `pharloom:piece:${piece}`;
    expect(reviewedCollectibleItemId(markerId, `piece:${piece}`, ['quest', quest], catalog.entries)).toBe(itemId);
    expect(itemId.startsWith('item.tasks.')).toBe(false);
    expect(atlas.locations.find(location => location.id === markerId)?.itemId).toBe(itemId);
  }
});
test('changed evidence is rejected and unrelated or alternate positions are never guessed', () => {
  expect(() => reviewedCollectibleItemId('pharloom:piece:6', 'piece:6', ['quest', 'Other quest'], catalog.entries)).toThrow('source check changed');
  expect(() => reviewedCollectibleItemId('pharloom:piece:6', 'piece:6', ['quest', 'Beastfly Hunt'], [])).toThrow('catalog rule changed');
  expect(reviewedCollectibleItemId('pharloom:piece:6:other', 'piece:6', ['quest', 'Beastfly Hunt'], catalog.entries)).toBeNull();
  expect(reviewedCollectibleItemId('unknown', 'piece:6', ['quest', 'Beastfly Hunt'], catalog.entries)).toBeNull();
});
