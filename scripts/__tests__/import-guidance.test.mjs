// @vitest-environment node
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { extractGuidance, classifyGuidance, makeImportedRecord } from '../lib/import-guidance.mjs';

test('extracts allowed literal guidance without evaluating code or flavour JSX', () => {
  const input = `throw new Error('never execute'); export const category = { name: 'Tools', description: <Dangerous />, sections: [{ items: [{name:'Needle',completionDetails:'Buy from a seller.',prereqs:['Cloak'],description: dangerous()}] }] };`;
  const [entry] = extractGuidance(input, 'tools.tsx');
  assert.equal(entry.itemId, 'item.tools.needle');
  assert.equal(entry.guidance, 'Buy from a seller.');
  assert.deepEqual(entry.prerequisites, ['Cloak']);
});
test('refuses executable expressions in approved fields', () => {
  assert.throws(() => extractGuidance(`export const category={name:'Tools', sections:[{items:[{name:'A',completionDetails:run()}]}]};`, 'tools.ts'), /Non-literal/);
});
test('distinguishes missing, placeholders, reviewed location labels and factual hints', () => {
  const locations = new Set(['Deep Docks']);
  assert.equal(classifyGuidance(undefined, locations), 'missing');
  assert.equal(classifyGuidance('🚧 Work in Progress', locations), 'placeholder');
  assert.equal(classifyGuidance('Deep Docks', locations), 'location-only');
  assert.equal(classifyGuidance('Speak to the vendor.', locations), 'hint');
  assert.equal(makeImportedRecord({itemId:'item.a',guidance:'Work in Progress'}, locations), null);
});
