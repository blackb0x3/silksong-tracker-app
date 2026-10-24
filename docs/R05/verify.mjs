// Original persisted-save research model. Only synthetic app-owned temporary data.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { test } from 'node:test';

class Observer {
  generation = 0;
  previous = null;
  bytes = null;
  revision = 0;
  health = 'waiting';
  select() { this.generation++; this.previous = null; this.bytes = null; }
  apply(first, second, generation = this.generation) {
    if (generation !== this.generation) return;
    if (first === null || first !== second) { this.health = 'stale'; return; }
    let next;
    try {
      next = JSON.parse(second);
      assert.ok(Number.isSafeInteger(next.quantity) && next.quantity >= 0);
      assert.ok(Array.isArray(next.visited) && next.visited.every(v => typeof v === 'string'));
    } catch { this.health = 'stale'; return; }
    this.health = 'saved';
    if (second === this.bytes) return;
    this.bytes = second;
    this.previous = next;
    this.revision++;
  }
}
const baseline = JSON.stringify({ quantity: 2, visited: ['room-a'] });
const changed = JSON.stringify({ quantity: 1, visited: ['room-a', 'room-b'] });
test('duplicates, consumption, discovery and rollback replace persisted state', () => {
  const observer = new Observer();
  observer.apply(baseline, baseline);
  observer.apply(baseline, baseline);
  assert.equal(observer.revision, 1);
  observer.apply(changed, changed);
  assert.deepEqual(observer.previous, JSON.parse(changed));
  observer.apply(baseline, baseline);
  assert.deepEqual(observer.previous, JSON.parse(baseline));
  assert.equal(observer.revision, 3);
});
test('missing, partial, corrupt and changing bytes retain the previous valid state', () => {
  const observer = new Observer();
  observer.apply(baseline, baseline);
  for (const [first, second] of [[null,null], ['{','{'], [baseline,changed], ['{}','{}']]) {
    observer.apply(first, second);
    assert.deepEqual(observer.previous, JSON.parse(baseline));
    assert.equal(observer.health, 'stale');
  }
  observer.apply(baseline, baseline);
  assert.equal(observer.health, 'saved');
  assert.equal(observer.revision, 1);
});
test('old selection results cannot populate a new selection', () => {
  const observer = new Observer();
  observer.apply(baseline, baseline);
  const old = observer.generation;
  observer.select();
  observer.apply(changed, changed, old);
  assert.equal(observer.previous, null);
  observer.apply(baseline, baseline);
  assert.deepEqual(observer.previous, JSON.parse(baseline));
});
test('canonical path reopen observes replacement and same-length changes', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'silksong-r05-'));
  try {
    const file = join(directory, 'synthetic.dat');
    const observer = new Observer();
    await writeFile(file, baseline);
    observer.apply(await readFile(file, 'utf8'), await readFile(file, 'utf8'));
    const sameLength = baseline.replace('2', '3');
    await writeFile(`${file}.new`, sameLength);
    await rename(file, `${file}.bak`);
    await rename(`${file}.new`, file);
    const changedAt = performance.now();
    observer.apply(await readFile(file, 'utf8'), await readFile(file, 'utf8'));
    assert.equal(observer.previous.quantity, 3);
    assert.equal(observer.revision, 2);
    const elapsed = performance.now() - changedAt;
    assert.ok(elapsed >= 0);
    // Diagnostic is latency for this temporary filesystem experiment, not game timing.
    process.stdout.write(`Synthetic replacement-to-read: ${elapsed.toFixed(3)} ms\n`);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
