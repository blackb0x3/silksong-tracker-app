// Original isolated research experiment. Never import this into application code.
// Uses in-memory synthetic bytes only; no game directories, logs or write API.
import { createCipheriv, createDecipheriv } from 'node:crypto';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const fixtures = JSON.parse(readFileSync(new URL('../../src/__tests__/fixtures/research/save-candidates.json', import.meta.url), 'utf8'));
const header = Buffer.from('0001000000ffffffff01000000000000000601000000', 'hex');
const key = Buffer.from('UKu52ePUBwetZ9wNX88o54dnfKRu0T1l', 'ascii');
const maxEncoded = 8 * 1024 * 1024;
const maxDecoded = 4 * 1024 * 1024;
const fail = (code) => { throw new Error(code); };
function prefix(length) {
  const bytes = [];
  do {
    const next = length % 128;
    length = Math.floor(length / 128);
    bytes.push(next + (length ? 128 : 0));
  } while (length);
  return Buffer.from(bytes);
}
function envelope(payload) {
  return Buffer.concat([header, prefix(payload.length), payload, Buffer.from([11])]);
}
function encodeText(text) {
  const cipher = createCipheriv('aes-256-ecb', key, null);
  return envelope(Buffer.from(Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]).toString('base64')));
}
function decode(bytes) {
  if (bytes.length > maxEncoded) fail('size');
  if (bytes.length < 24) fail('truncated');
  if (!bytes.subarray(0, 22).equals(header)) fail('unsupported-envelope');
  let length = 0;
  let count = 0;
  for (; count < 5; count++) {
    const b = bytes[22 + count];
    if (b === undefined) fail('truncated');
    length += (b & 127) * 128 ** count;
    if (b < 128) break;
  }
  if (count === 5 || length > 0x7fffffff) fail('length');
  const width = count + 1;
  if (!bytes.subarray(22, 22 + width).equals(prefix(length))) fail('length');
  if (bytes.length !== 22 + width + length + 1) fail('length');
  if (bytes.at(-1) !== 11) fail('terminator');
  const payload = bytes.subarray(22 + width, -1);
  if (payload.some((b) => b > 127)) fail('base64');
  const text = payload.toString('ascii');
  if (!text.length || text.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(text)) fail('base64');
  const encrypted = Buffer.from(text, 'base64');
  if (encrypted.toString('base64') !== text) fail('base64');
  if (!encrypted.length || encrypted.length % 16) fail('cipher-size');
  if (encrypted.length > maxDecoded + 16) fail('decoded-size');
  let plain;
  try {
    const cipher = createDecipheriv('aes-256-ecb', key, null);
    plain = Buffer.concat([cipher.update(encrypted), cipher.final()]);
  } catch { fail('padding'); }
  if (plain.length > maxDecoded) fail('decoded-size');
  let json;
  try { json = new TextDecoder('utf-8', { fatal: true }).decode(plain); }
  catch { fail('utf8'); }
  try { return JSON.parse(json); } catch { fail('json'); }
}
function project(value) {
  const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  if (!object(value) || !object(value.playerData) || !object(value.sceneData)) fail('schema');
  const p = value.playerData;
  // This synthetic experiment has no approved real-game version allowlist.
  if ('version' in p) fail('unsupported-version');
  const result = {};
  for (const name of ['completionPercentage', 'playTime', 'geo', 'ShellShards']) {
    const v = p[name];
    if (v !== undefined && (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || (name !== 'playTime' && !Number.isInteger(v)))) fail('schema');
    result[name] = v ?? null;
  }
  const item = p.PurchasedBonebottomFaithToken;
  if (item !== undefined && typeof item !== 'boolean') fail('schema');
  result.item = item === undefined ? 'unknown' : String(item);
  return result;
}
for (const fixture of fixtures.cases) {
  test(fixture.id, () => {
    const decoded = decode(encodeText(JSON.stringify(fixture.decoded)));
    assert.deepEqual(decoded, fixture.decoded);
    if (fixture.expectedError) assert.throws(() => project(decoded), { message: fixture.expectedError });
    else assert.deepEqual(project(decoded), fixture.expected);
  });
}
const valid = encodeText(JSON.stringify(fixtures.cases[0].decoded));
const malformed = [
  ['empty', Buffer.alloc(0), 'truncated'],
  ['short-header', valid.subarray(0, 21), 'truncated'],
  ['truncated-payload', valid.subarray(0, -5), 'length'],
  ['extra-trailing-data', Buffer.concat([valid, Buffer.from([0])]), 'length'],
  ['plain-json-is-not-dat', Buffer.from(JSON.stringify(fixtures.cases[0].decoded)), 'unsupported-envelope'],
  ['invalid-base64', envelope(Buffer.from('!!!!')), 'base64'],
  ['invalid-cipher-size', envelope(Buffer.from('YQ==')), 'cipher-size'],
  ['invalid-json', encodeText('{'), 'json'],
  ['encoded-size-cap', Buffer.alloc(maxEncoded + 1), 'size'],
  ['decoded-size-cap', encodeText(' '.repeat(maxDecoded + 1)), 'decoded-size'],
  ['unterminated-length', Buffer.concat([header, Buffer.from([128,128,128,128,128,11])]), 'length'],
];
const badHeader = Buffer.from(valid); badHeader[0] = 1;
const badTerminator = Buffer.from(valid); badTerminator[badTerminator.length - 1] = 0;
malformed.push(['wrong-header', badHeader, 'unsupported-envelope'], ['wrong-terminator', badTerminator, 'terminator']);
// Encrypt deliberately invalid PKCS#7 bytes, independent of the normal encoder.
const noPadding = createCipheriv('aes-256-ecb', key, null); noPadding.setAutoPadding(false);
malformed.push(['invalid-padding', envelope(Buffer.from(Buffer.concat([noPadding.update(Buffer.alloc(16)), noPadding.final()]).toString('base64'))), 'padding']);
for (const [name, input, error] of malformed) test(name, () => assert.throws(() => decode(input), { message: error }));
