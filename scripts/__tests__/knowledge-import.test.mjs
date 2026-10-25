// @vitest-environment node
import { test, expect } from 'vitest';
import { extractLiteralTables } from '../lib/load-pharloom-knowledge.mjs';
import { mergeGuidancePacks } from '../lib/merge-guidance.mjs';

test('extracts only requested literal facts without evaluating upstream wrappers', () => {
  const result = extractLiteralTables('throw new Error("never run"); (() => { const HOW={tool:[{price:42,flag:false,extra:null}]}; const OTHER=fetch("https://example.org"); })();', ['HOW']);
  expect(result.HOW.tool[0]).toEqual({ price: 42, flag: false, extra: null });
});
test('rejects executable fields, duplicate tables, spreads and missing facts', () => {
  for (const input of ['const HOW=fetch("url")', 'const HOW={...other}', 'const HOW={price:call()}', 'const HOW=[];const HOW=[];', 'const OTHER=[];']) expect(() => extractLiteralTables(input, ['HOW'])).toThrow();
});
test('merges independent authors deterministically and refuses conflicting provenance', () => {
  const source = { id: 'source.test', revision: 'one' };
  const base = { sources: [source], records: [{ itemId: 'item.b', blocks: [] }] };
  const canonical = { sources: [source], records: [{ itemId: 'item.a', blocks: [] }] };
  const occurrence = { sources: [], families: [], occurrences: [{ markerId: 'marker.b' }, { markerId: 'marker.a' }] };
  expect(mergeGuidancePacks(base, canonical, occurrence).records.map(item => item.itemId)).toEqual(['item.a', 'item.b']);
  expect(mergeGuidancePacks(base, canonical, occurrence).occurrences.map(item => item.markerId)).toEqual(['marker.a', 'marker.b']);
  expect(() => mergeGuidancePacks(base, { ...canonical, sources: [{ ...source, revision: 'other' }] }, occurrence)).toThrow(/Conflicting/);
  expect(() => mergeGuidancePacks(base, { ...canonical, records: [...canonical.records, ...canonical.records] }, occurrence)).toThrow(/Duplicate/);
});
