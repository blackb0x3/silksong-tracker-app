// Original, isolated research model. Not imported by the application.
import assert from 'node:assert/strict';
import test from 'node:test';

function observer(limit = 100) {
  let identity = null;
  let baseline = null;
  let revision = -1;
  let sequence = 0;
  let entries = [];
  let seen = new Set();
  const seed = value => {
    baseline = value;
    seen = new Set(value.items.filter(item => item.eligible && item.acquired === 'yes').map(item => item.id));
    entries = [];
  };
  return {
    apply(snapshot) {
      const key = snapshot.selection && `${snapshot.selection.account}/${snapshot.selection.slot}/${snapshot.generation}`;
      if (key !== identity) { identity = key; baseline = null; revision = -1; entries = []; seen = new Set(); }
      if (!key || snapshot.revision <= revision) return [];
      revision = snapshot.revision;
      if (snapshot.health !== 'watching' || snapshot.freshness !== 'saved' || !snapshot.progress) return [];
      const next = snapshot.progress;
      if (!baseline) { seed(next); return []; }
      const previous = new Map(baseline.items.map(item => [item.id, item]));
      const current = new Map(next.items.map(item => [item.id, item]));
      const backwards = (baseline.playTime !== null && next.playTime !== null && next.playTime < baseline.playTime)
        || next.mode !== baseline.mode
        || baseline.items.some(item => item.eligible && item.acquired === 'yes' && current.get(item.id)?.acquired !== 'yes');
      if (backwards) { seed(next); return []; }
      const candidates = next.items.filter(item => item.eligible && item.acquired === 'yes'
        && previous.get(item.id)?.acquired !== 'yes' && !seen.has(item.id));
      // A newly recorded concrete variant subsumes its aggregate family record.
      const expandedFamilies = new Set(candidates.map(item => item.variantOf).filter(Boolean));
      const batch = candidates.filter(item => !expandedFamilies.has(item.id)).map(item => ({
        id: item.id,
        evidence: previous.get(item.id)?.acquired === 'no' ? 'changed_from_missing' : 'newly_observed',
        batch: sequence + 1,
        observedAt: snapshot.observedAt,
      }));
      if (batch.length) { sequence++; entries = [...batch, ...entries].slice(0, limit); }
      for (const item of next.items) if (item.eligible && item.acquired === 'yes') seen.add(item.id);
      baseline = next;
      return batch;
    },
    entries: () => entries,
  };
}
const item = (id, acquired, extra = {}) => ({ id, acquired, eligible: true, quantity: null, ...extra });
const snapshot = (revision, items, extra = {}) => ({
  selection: { account: 'synthetic', slot: 2 }, generation: 1, revision,
  health: 'watching', freshness: 'saved', observedAt: revision * 1000,
  progress: { playTime: revision, mode: 'classic', items }, ...extra,
});

test('startup and cached restoration do not invent recent acquisitions', () => {
  const feed = observer();
  assert.deepEqual(feed.apply(snapshot(1, [item('a', 'yes')], { freshness: 'cached' })), []);
  assert.deepEqual(feed.apply(snapshot(2, [item('a', 'yes'), item('b', 'yes')])), []);
  assert.equal(feed.entries().length, 0);
});
test('known false and absent evidence have distinct observations; duplicate revisions do nothing', () => {
  const feed = observer();
  feed.apply(snapshot(1, [item('a', 'no'), item('b', 'unknown')]));
  const next = snapshot(2, [item('a', 'yes'), item('b', 'yes')]);
  assert.deepEqual(feed.apply(next).map(entry => entry.evidence), ['changed_from_missing', 'newly_observed']);
  assert.deepEqual(feed.apply(next), []);
  assert.deepEqual(feed.apply(snapshot(3, next.progress.items)), []);
  assert.equal(feed.entries().length, 2);
});
test('quantities, quest completion and journal research do not become item pickups', () => {
  const feed = observer();
  feed.apply(snapshot(1, [item('resource', 'unknown', { quantity: 0 }), item('quest', 'no', { eligible: false })]));
  assert.deepEqual(feed.apply(snapshot(2, [item('resource', 'unknown', { quantity: 9 }), item('quest', 'yes', { eligible: false })])), []);
  feed.apply(snapshot(3, [item('persistent-pickup', 'no')]));
  assert.equal(feed.apply(snapshot(4, [item('persistent-pickup', 'yes', { quantity: 2 })])).length, 1);
  assert.deepEqual(feed.apply(snapshot(5, [item('persistent-pickup', 'yes', { quantity: 0 })])), []);
});
test('partial/error reads retain history; recovered changes are observed only at valid read', () => {
  const feed = observer();
  feed.apply(snapshot(1, [item('a', 'no')]));
  assert.deepEqual(feed.apply(snapshot(2, [item('a', 'no')], { health: 'stale' })), []);
  assert.equal(feed.apply(snapshot(3, [item('a', 'yes')])).length, 1);
});
test('selection generation including same-slot reset clears list and seeds new baseline', () => {
  const feed = observer();
  feed.apply(snapshot(1, [item('a', 'no')]));
  feed.apply(snapshot(2, [item('a', 'yes')]));
  assert.deepEqual(feed.apply(snapshot(3, [item('a', 'yes')], { generation: 2 })), []);
  assert.equal(feed.entries().length, 0);
  assert.deepEqual(feed.apply(snapshot(4, [item('b', 'yes')], { selection: { account: 'other', slot: 1 } })), []);
});
test('backwards evidence resets whole batch, not false reacquisition or partial new list', () => {
  const feed = observer();
  feed.apply(snapshot(1, [item('a', 'no'), item('b', 'no')]));
  feed.apply(snapshot(2, [item('a', 'yes'), item('b', 'no')]));
  assert.deepEqual(feed.apply(snapshot(3, [item('a', 'no'), item('b', 'yes')])), []);
  assert.equal(feed.entries().length, 0);
  assert.equal(feed.apply(snapshot(4, [item('a', 'yes'), item('b', 'yes')])).length, 1);
});
test('playtime rollback, mode change and lost positive evidence rebaseline conservatively', () => {
  for (const next of [
    { playTime: 0, mode: 'classic', items: [item('a', 'yes'), item('b', 'yes')] },
    { playTime: 4, mode: 'steel', items: [item('a', 'yes'), item('b', 'yes')] },
    { playTime: 4, mode: 'classic', items: [item('a', 'unknown'), item('b', 'yes')] },
  ]) {
    const feed = observer();
    feed.apply(snapshot(1, [item('a', 'no'), item('b', 'no')]));
    feed.apply(snapshot(2, [item('a', 'yes'), item('b', 'no')]));
    assert.deepEqual(feed.apply(snapshot(3, [], { progress: next })), []);
    assert.equal(feed.entries().length, 0);
  }
});
test('one read groups simultaneous items; variant family is not a duplicate pickup', () => {
  const feed = observer();
  feed.apply(snapshot(1, [item('family', 'no'), item('base', 'no', { variantOf: 'family' }), item('berry', 'no')]));
  const batch = feed.apply(snapshot(2, [item('family', 'yes'), item('base', 'yes', { variantOf: 'family' }), item('berry', 'yes')]));
  assert.deepEqual(batch.map(entry => entry.id), ['base', 'berry']);
  assert.equal(new Set(batch.map(entry => entry.batch)).size, 1);
  assert.equal(new Set(batch.map(entry => entry.observedAt)).size, 1);
});
test('feed is bounded and local clock reversal does not determine order', () => {
  const feed = observer(2);
  feed.apply(snapshot(1, [item('a', 'no'), item('b', 'no'), item('c', 'no')]));
  feed.apply(snapshot(2, [item('a', 'yes'), item('b', 'no'), item('c', 'no')]));
  feed.apply(snapshot(3, [item('a', 'yes'), item('b', 'yes'), item('c', 'yes')], { observedAt: 1 }));
  assert.deepEqual(feed.entries().map(entry => entry.id), ['b', 'c']);
  assert.equal(feed.entries()[0].batch, 2);
});
