// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildCanonicalGuidance, canonicalSourceTargets, checkMatchesRule } from '../lib/canonical-guidance.mjs';

const tables = () => ({
  how: { HOW: {}, NEEDS: {}, TRAPS: [] },
  collectibles: { TOOLS: {}, CRESTS: {}, PIECES: [], WHERE: {}, AREAS: {}, WISHES: [], PURSE: [] },
  data: { TOOLS: [], CRESTS: [], SKILLS: [], NEEDLES: [], ITEMS: [] },
  shop: { SHOP: [], REWARDS: {} },
});
const entry = (overrides = {}) => ({ id: 'item.test.pickup', label: 'Pickup', categoryId: 'category.keys', rules: [], ...overrides });
const build = (entries, source = tables()) => buildCanonicalGuidance({ catalog: { entries }, baseRecords: [], tables: source, locations: [], world: { rooms: [], regions: {} } });

describe('canonical factual guidance', () => {
  it('joins exact source predicates, without treating a composite constituent as the entire pickup', () => {
    expect(checkMatchesRule(['bool', 'Room_A', 'Pickup'], { kind: 'sceneDataBool', args: ['Room_A', 'Pickup'] })).toBe(true);
    expect(checkMatchesRule(['bool', 'Room_A', 'Pickup'], { kind: 'sceneDataBool', args: ['Room_A', 'Another pickup'] })).toBe(false);
    const source = tables();
    source.collectibles.PIECES = [['key', 1, ['flag', 'hasKey'], 'TEST']];
    expect(canonicalSourceTargets(entry({ rules: [{ kind: 'flag', args: ['hasKey'] }, { kind: 'flag', args: ['other'] }] }), source, [])).toEqual([]);
  });
  it('keeps unknown acquisition unknown even when non-acquisition numeric facts exist', () => {
    const source = tables(); source.data.NEEDLES = [{ level: 0, damage: 5 }];
    const result = build([entry({ rules: [{ kind: 'flagMin', args: ['nailUpgrades', 0] }] })], source);
    expect(result.records[0].coverage).toBe('missing');
    expect(result.records[0].blocks).toEqual([expect.objectContaining({ kind: 'use', text: expect.stringContaining('damage') })]);
    expect(result.audit[0].hasStructuredAction).toBe(false);
  });
  it('classifies breakable walls separately and does not manufacture a route from a source object name', () => {
    const result = build([entry({ categoryId: 'category.caches-secrets', section: 'Breakable Walls', rules: [{ kind: 'sceneDataBool', args: ['Room_A', 'Breakable Wall'] }] })]);
    expect(result.audit[0].disposition).toBe('world-interaction');
    expect(result.audit[0].hasStructuredAction).toBe(false);
    expect(result.audit[0].unresolved).toContain('approach');
    expect(result.records[0].blocks.some(block => block.kind === 'step')).toBe(false);
  });
  it('shares source-backed resource methods without duplicating family text or claiming a complete route', () => {
    const pickup = entry({ categoryId: 'category.caches-secrets', section: 'Rosary Caches', rules: [{ kind: 'sceneDataGeo', args: ['Room_A', 'Geo Rock'] }] });
    const result = buildCanonicalGuidance({ catalog: { entries: [pickup] }, baseRecords: [], tables: tables(), locations: [], world: { rooms: [{ sceneId: 'Room_A', region: 'test' }], regions: { test: 'Example region' } }, families: [{ familyId: 'family.rosary-cache', blocks: [{ kind: 'step', text: 'Collect the Rosaries from this cache.' }] }] });
    expect(result.records[0].familyIds).toEqual(['family.rosary-cache']);
    expect(result.records[0].blocks.some(block => block.kind === 'step')).toBe(false);
    expect(result.audit[0].hasStructuredAction).toBe(true);
    expect(result.audit[0].unresolved).toContain('approach');
    expect(result.records[0].coverage).toBe('hint');
  });
  it('keeps Silkshot construction costs distinct and excludes placeholders from the reviewed pack', () => {
    const pack = JSON.parse(readFileSync(new URL('../data/canonical-guidance-overrides.json', import.meta.url), 'utf8'));
    const byId = new Map(pack.records.map(record => [record.itemId, record]));
    const forge = byId.get('item.tools.silkshot-forge');
    const architect = byId.get('item.tools.silkshot-architect');
    expect(forge.blocks.filter(block => block.currency === 'Rosaries').map(block => block.amount)).toEqual([240]);
    expect(architect.blocks.filter(block => block.currency === 'Rosaries').map(block => block.amount)).toEqual([130]);
    expect(JSON.stringify(pack)).not.toMatch(/work in progress/i);
    expect(new Set(pack.records.map(record => record.itemId)).size).toBe(pack.records.length);
  });
});
