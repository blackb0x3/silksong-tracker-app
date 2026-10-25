import { z } from "zod";

const id = z.string().regex(/^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/).max(96);
const text = z.string().trim().min(1).max(4096).refine(value => !/work in progress/i.test(value), "Placeholder is not guidance");
export const guidanceBlockSchema = z.strictObject({
  kind: z.enum(["summary", "location", "requirement", "step", "cost", "alternative", "caveat", "use", "reward", "repeatability"]),
  text, sourceId: id, sourcePath: z.string().min(1).max(240), review: z.enum(["imported", "reviewed"]),
  relatedItemIds: z.array(id).max(20).optional(), acts: z.array(z.enum(["1", "2", "3"])).min(1).optional(),
  mode: z.enum(["all", "classic", "steel"]).optional(),
  amount: z.number().finite().nonnegative().optional(), currency: z.string().min(1).max(80).optional(),
}).superRefine((block, ctx) => {
  if ((block.amount === undefined) !== (block.currency === undefined)) ctx.addIssue({ code: "custom", message: "Cost amount and currency must be paired" });
  if (block.amount !== undefined && block.kind !== "cost" && block.kind !== "alternative") ctx.addIssue({ code: "custom", message: "Amount requires cost or alternative" });
});
const coverage = z.enum(["missing", "location-only", "hint", "reviewed-route"]);
const fields = { coverage, reviewed: z.boolean(), blocks: z.array(guidanceBlockSchema).max(80) };
export const acquisitionGuidanceSchema = z.strictObject({
  version: z.literal(1),
  sources: z.array(z.strictObject({ id, label: z.string().min(1).max(160), url: z.url().startsWith("https://"), revision: z.string().min(1).max(96), license: z.enum(["MIT", "Original factual annotations"]) })),
  records: z.array(z.strictObject({ itemId: id, familyIds: z.array(id).max(10).optional(), ...fields, blocks: fields.blocks.min(1) })),
  families: z.array(z.strictObject({ familyId: id, label: z.string().min(1).max(160), inventory: z.boolean().optional(), itemIds: z.array(id).max(100).optional(), ...fields, blocks: fields.blocks.min(1) })).default([]),
  occurrences: z.array(z.strictObject({ markerId: z.string().min(1).max(200), familyId: id.optional(), ...fields })).default([]),
}).superRefine((pack, ctx) => {
  const sources = new Set(pack.sources.map(source => source.id));
  if (sources.size !== pack.sources.length) ctx.addIssue({ code: "custom", message: "Duplicate source" });
  for (const [label, ids] of [["item", pack.records.map(record => record.itemId)], ["family", pack.families.map(record => record.familyId)], ["occurrence", pack.occurrences.map(record => record.markerId)]] as const) {
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", message: `Duplicate guidance ${label}` });
  }
  const families = new Set(pack.families.map(family => family.familyId));
  for (const record of pack.records) if (record.familyIds?.some(id => !families.has(id))) ctx.addIssue({ code: "custom", message: "Unknown canonical guidance family" });
  for (const occurrence of pack.occurrences) {
    if (occurrence.familyId && !families.has(occurrence.familyId)) ctx.addIssue({ code: "custom", message: "Unknown guidance family" });
    if (!occurrence.familyId && !occurrence.blocks.length) ctx.addIssue({ code: "custom", message: "Empty occurrence guidance" });
  }
  for (const record of [...pack.records, ...pack.families, ...pack.occurrences]) {
    for (const block of record.blocks) if (!sources.has(block.sourceId)) ctx.addIssue({ code: "custom", message: "Unknown guidance source" });
    if (record.coverage === "missing" && record.blocks.some(block => !["caveat", "use", "reward", "repeatability"].includes(block.kind))) ctx.addIssue({ code: "custom", message: "Missing acquisition guidance may only provide use or limitation context" });
    if (record.coverage === "reviewed-route" && (!record.reviewed || !record.blocks.some(block => block.kind === "step") || record.blocks.some(block => block.review !== "reviewed"))) ctx.addIssue({ code: "custom", message: "Route must contain reviewed steps" });
  }
});
export type GuidancePack = z.infer<typeof acquisitionGuidanceSchema>;
export type AcquisitionGuide = GuidancePack["records"][number];
export type GuidanceBlock = z.infer<typeof guidanceBlockSchema>;
export type GuidanceSource = GuidancePack["sources"][number];
export type GuidanceFamily = GuidancePack["families"][number];
export type OccurrenceGuide = GuidancePack["occurrences"][number];
export type ResolvedGuidance = Pick<AcquisitionGuide, "coverage" | "reviewed" | "blocks">;
export function validateAcquisitionGuidance(input: unknown, itemIds: ReadonlySet<string>, markerIds?: ReadonlySet<string>): GuidancePack {
  const pack = acquisitionGuidanceSchema.parse(input);
  for (const record of pack.records) if (!itemIds.has(record.itemId)) throw new Error("Unknown acquisition guidance item reference");
  for (const record of [...pack.records, ...pack.families, ...pack.occurrences]) {
    if (record.blocks.some(block => block.relatedItemIds?.some(id => !itemIds.has(id)))) throw new Error("Unknown acquisition guidance item reference");
  }
  if (pack.families.some(family => family.itemIds?.some(id => !itemIds.has(id)))) throw new Error("Unknown family item reference");
  if (markerIds && pack.occurrences.some(record => !markerIds.has(record.markerId))) throw new Error("Unknown acquisition guidance occurrence reference");
  return pack;
}
