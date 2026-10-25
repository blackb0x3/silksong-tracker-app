import source from "../content/acquisition-guidance.json";
import { catalog } from "./catalog";
import { roomAtlas } from "./roomAtlas";
import { validateAcquisitionGuidance, type ResolvedGuidance } from "./acquisitionGuidanceSchema";
export type { AcquisitionGuide, GuidanceBlock, GuidanceSource, GuidanceFamily, OccurrenceGuide, ResolvedGuidance } from "./acquisitionGuidanceSchema";

/** Eager, local validation is included in startup readiness. No remote content requests. */
export const guidancePack = validateAcquisitionGuidance(source, new Set(catalog.entries.map(entry => entry.id)), new Set(roomAtlas.locations.map(marker => marker.id)));
export const guidanceSources = new Map(guidancePack.sources.map(source => [source.id, source]));
const byItem = new Map(guidancePack.records.map(record => [record.itemId, record]));
const byFamily = new Map(guidancePack.families.map(record => [record.familyId, record]));
const byOccurrence = new Map(guidancePack.occurrences.map(record => [record.markerId, record]));
export function guidanceForItem(itemId: string) {
  const record = byItem.get(itemId);
  if (!record?.familyIds?.length) return record;
  const blocks = [...new Map([...record.familyIds.flatMap(id => byFamily.get(id)?.blocks ?? []), ...record.blocks].map(block => [JSON.stringify(block), block])).values()];
  return { ...record, blocks };
}

/** Knowledge identity never creates or changes a saved-completion relationship. */
export function guidanceForLocation(markerId: string, itemId?: string | null): ResolvedGuidance | undefined {
  const occurrence = byOccurrence.get(markerId);
  const canonical = itemId ? guidanceForItem(itemId) : undefined;
  if (!occurrence) return canonical;
  const family = occurrence.familyId ? byFamily.get(occurrence.familyId) : undefined;
  const parts = [family, canonical, occurrence].filter(part => part !== undefined);
  const blocks = [...new Map(parts.flatMap(part => part.blocks).map(block => [JSON.stringify(block), block])).values()];
  return { coverage: occurrence.coverage, reviewed: parts.every(part => part.reviewed), blocks };
}

/** Inventory references describe knowledge, not an extra required completion goal. */
export function guidanceForFamily(familyId: string): ResolvedGuidance | undefined {
  const family = byFamily.get(familyId);
  if (!family) return undefined;
  const canonical = family.itemIds?.length === 1 ? guidanceForItem(family.itemIds[0] ?? "") : undefined;
  if (!canonical) return family;
  const blocks = [...new Map([...family.blocks, ...canonical.blocks].map(block => [JSON.stringify(block), block])).values()];
  return { coverage: canonical.coverage === "missing" ? family.coverage : canonical.coverage, reviewed: family.reviewed && canonical.reviewed, blocks };
}
