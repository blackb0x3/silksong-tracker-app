// @vitest-environment node
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { reviewedCollectibleLinks, reviewedCollectibleItemId, reviewedAtlasLinks, reviewedAtlasItemId, equivalentSourceRules } from '../lib/reviewed-collectible-links.mjs';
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

test('reviewed atlas identities retain compound rewards, keys and station unlock links', () => {
  expect(reviewedAtlasLinks).toHaveLength(28);
  expect(new Set(reviewedAtlasLinks.map(link => link.markerId)).size).toBe(reviewedAtlasLinks.length);
  for (const link of reviewedAtlasLinks) {
    const marker = atlas.locations.find(location => location.id === link.markerId);
    expect(marker?.itemId).toBe(link.itemId);
    expect(reviewedAtlasItemId(marker, link.sourceCheck, catalog.entries)).toBe(link.itemId);
    expect(() => reviewedAtlasItemId({ ...marker, sceneId: 'Wrong_Scene' }, link.sourceCheck, catalog.entries)).toThrow('source identity changed');
    expect(() => reviewedAtlasItemId(marker, ['flag', 'Unreviewed'], catalog.entries)).toThrow('source identity changed');
    expect(() => reviewedAtlasItemId(marker, link.sourceCheck, [])).toThrow('catalog rule changed');
  }
  expect(reviewedAtlasItemId({ id: 'not-reviewed' }, null, catalog.entries)).toBeNull();
});

test('only equivalent any-of source checks become catalog alternatives', () => {
  const translations = { flag: 'flag', bool: 'sceneDataBool', min: 'flagMin' };
  expect(equivalentSourceRules(['any', ['min', 'pinGalleriesCompleted', 1], ['bool', 'Bone_12', 'Ladybug Craft Pickup']], translations)).toEqual([
    { kind: 'flagMin', args: ['pinGalleriesCompleted', 1] },
    { kind: 'sceneDataBool', args: ['Bone_12', 'Ladybug Craft Pickup'] },
  ]);
  for (const check of [null, ['any'], ['all', ['flag', 'A'], ['flag', 'B']], ['any', ['flag', 'A'], ['held', 'Key']]]) {
    expect(equivalentSourceRules(check, translations)).toBeNull();
  }
});
