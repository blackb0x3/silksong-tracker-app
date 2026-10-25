import source from "../content/acquisition-guidance.json";
import { catalog } from "./catalog";
import { validateAcquisitionGuidance } from "./acquisitionGuidanceSchema";
export type { AcquisitionGuide, GuidanceBlock, GuidanceSource } from "./acquisitionGuidanceSchema";

/** Eager, local validation is included in startup readiness. No remote content requests. */
export const guidancePack = validateAcquisitionGuidance(source, new Set(catalog.entries.map(entry => entry.id)));
export const guidanceSources = new Map(guidancePack.sources.map(source => [source.id, source]));
const byItem = new Map(guidancePack.records.map(record => [record.itemId, record]));
export const guidanceForItem = (itemId: string) => byItem.get(itemId);
