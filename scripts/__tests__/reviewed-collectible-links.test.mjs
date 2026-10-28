// @vitest-environment node
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { reviewedCollectibleLinks, reviewedCollectibleItemId, reviewedAtlasLinks, reviewedAtlasItemId, equivalentSourceRules, sourceToolCheck, reviewedAtlasActs } from '../lib/reviewed-collectible-links.mjs';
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


test('tool repair markers retain their exact variant and reject changed scene identities', () => {
  const tools = { silkshot: ['WebShot Forge', 'WebShot Architect', 'WebShot Weaver'] };
  const at = [
    ['forge', 'WebShot Forge', 'Room_Forge'],
    ['architect', 'WebShot Architect', 'Under_17'],
    ['original', 'WebShot Weaver', 'Peak_12'],
  ];
  const variants = { 'tools:silkshot': { at } };
  for (const [variant, name, scene] of at) {
    const key = variant === 'forge' ? 'tools:silkshot' : `tools:silkshot:${variant}`;
    expect(sourceToolCheck({ key, scene }, tools, variants)).toEqual(['tool', name]);
    expect(atlas.locations.find(marker => marker.id === `pharloom:${key}`)?.itemId)
      .toBe(`item.tools.silkshot-${variant === 'original' ? 'weaver' : variant}`);
    expect(() => sourceToolCheck({ key, scene: 'Wrong_Scene' }, tools, variants)).toThrow('variant source identity');
  }
  expect(() => sourceToolCheck({ key: 'tools:silkshot:architect', scene: 'Peak_12' }, tools, variants)).toThrow('variant source identity');
  expect(sourceToolCheck({ key: 'tools:missing', scene: 'Room' }, tools, variants)).toBeNull();
  expect(sourceToolCheck({ key: 'tools:family', scene: 'Room' }, { family: ['A', 'B'] }, {})).toEqual(['tool', 'A', 'B']);
});

test('every reviewed equipment identity has a canonical rule and map joins retain that identity', () => {
  const source = JSON.parse(readFileSync(new URL('../data/reviewed-equipment-identities.json', import.meta.url), 'utf8'));
  const hasRule = (entry, kind, name) => entry.rules.some(rule => rule.kind === kind && rule.args.includes(name));
  const checks = [
    ...Object.values(source.tools).flat().map(name => ['tool', name]),
    ...Object.values(source.crests).map(name => ['crest', name]),
    ...Object.values(source.skills).map(name => ['flag', name]),
    ...Object.values(source.arts).map(name => ['flag', name]),
  ];
  for (const [kind, name] of checks) {
    expect(catalog.entries.some(entry => hasRule(entry, kind, name)), `${kind}:${name}`).toBe(true);
  }
  for (const marker of atlas.locations) {
    const [group, id] = (marker.sourceKey ?? '').split(':');
    let check;
    if (group === 'tools') check = sourceToolCheck({ key: marker.sourceKey, scene: marker.sourceSceneId ?? marker.sceneId }, source.tools, source.variants);
    if (group === 'crests') check = ['crest', source.crests[id]];
    if (group === 'skills') check = ['flag', source.skills[id]];
    if (group === 'arts') check = ['flag', source.arts[id]];
    if (!check?.[1]) continue;
    const entry = catalog.entries.find(entry => entry.id === marker.itemId);
    expect(entry, marker.id).toBeDefined();
    expect(check.slice(1).some(name => hasRule(entry, check[0], name)), marker.id).toBe(true);
  }
});


test('reviewed Crawbell act fills missing source metadata without accepting contradictory acts', () => {
  const marker = atlas.locations.find(marker => marker.id === 'pharloom:extra:1397');
  expect(marker.acts).toEqual(['3']);
  expect(reviewedAtlasActs({ ...marker, acts: undefined })).toEqual(['3']);
  expect(reviewedAtlasActs(marker)).toEqual(['3']);
  expect(() => reviewedAtlasActs({ ...marker, acts: ['1'] })).toThrow('contradicts source metadata');
  const link = reviewedAtlasLinks.find(link => link.markerId === marker.id);
  const changed = catalog.entries.map(entry => entry.id === marker.itemId ? { ...entry, acts: ['1', '2', '3'] } : entry);
  expect(() => reviewedAtlasItemId(marker, link.sourceCheck, changed)).toThrow('catalog rule changed');
});
