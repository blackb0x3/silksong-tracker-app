/** Deterministic merge of independently owned knowledge packs; completion identities stay untouched. */
export function mergeGuidancePacks(base, canonical, location, inventory = { sources: [], families: [] }) {
  const sources = new Map(base.sources.map(source => [source.id, source]));
  for (const source of [...canonical.sources, ...location.sources, ...inventory.sources]) {
    if (sources.has(source.id) && JSON.stringify(sources.get(source.id)) !== JSON.stringify(source)) throw new Error(`Conflicting guidance source: ${source.id}`);
    sources.set(source.id, source);
  }
  const records = new Map(base.records.map(record => [record.itemId, record]));
  const authored = new Set();
  for (const record of canonical.records) {
    if (authored.has(record.itemId)) throw new Error('Duplicate canonical override');
    authored.add(record.itemId);
    records.set(record.itemId, record);
  }
  const sorted = (values, field) => [...values].sort((a, b) => a[field].localeCompare(b[field], 'en'));
  return { version: 1, sources: sorted(sources.values(), 'id'), records: sorted(records.values(), 'itemId'), families: sorted([...location.families, ...inventory.families], 'familyId'), occurrences: sorted(location.occurrences, 'markerId') };
}
