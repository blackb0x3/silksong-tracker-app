import { z } from "zod";

const id = z.string().regex(/^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/).max(96);
const text = z.string().trim().min(1).max(4096).refine(value => !/work in progress/i.test(value), "Placeholder is not guidance");
export const guidanceBlockSchema = z.strictObject({
  kind: z.enum(["summary", "location", "requirement", "step", "cost", "alternative", "caveat"]),
  text, sourceId: id, sourcePath: z.string().min(1).max(240), review: z.enum(["imported", "reviewed"]),
  relatedItemIds: z.array(id).max(20).optional(), acts: z.array(z.enum(["1", "2", "3"])).min(1).optional(),
  mode: z.enum(["all", "classic", "steel"]).optional(),
  amount: z.number().finite().nonnegative().optional(), currency: z.string().min(1).max(80).optional(),
}).superRefine((block, ctx) => {
  if ((block.amount === undefined) !== (block.currency === undefined)) ctx.addIssue({ code: "custom", message: "Cost amount and currency must be paired" });
  if (block.amount !== undefined && block.kind !== "cost" && block.kind !== "alternative") ctx.addIssue({ code: "custom", message: "Amount requires cost or alternative" });
});
export const acquisitionGuidanceSchema = z.strictObject({
  version: z.literal(1),
  sources: z.array(z.strictObject({ id, label: z.string().min(1).max(160), url: z.url().startsWith("https://"), revision: z.string().min(1).max(96), license: z.literal("MIT") })),
  records: z.array(z.strictObject({ itemId: id, coverage: z.enum(["missing", "location-only", "hint", "reviewed-route"]), reviewed: z.boolean(), blocks: z.array(guidanceBlockSchema).min(1).max(40) })),
}).superRefine((pack, ctx) => {
  const sources = new Set(pack.sources.map(source => source.id));
  if (sources.size !== pack.sources.length) ctx.addIssue({ code: "custom", message: "Duplicate source" });
  const ids = new Set<string>();
  for (const record of pack.records) {
    if (ids.has(record.itemId)) ctx.addIssue({ code: "custom", message: "Duplicate guidance item" });
    ids.add(record.itemId);
    for (const block of record.blocks) if (!sources.has(block.sourceId)) ctx.addIssue({ code: "custom", message: "Unknown guidance source" });
    if (record.coverage === "missing" && record.blocks.some(block => block.kind !== "caveat")) ctx.addIssue({ code: "custom", message: "Missing guidance may only explain its limitation" });
    if (record.coverage === "reviewed-route" && (!record.reviewed || !record.blocks.some(block => block.kind === "step") || record.blocks.some(block => block.review !== "reviewed"))) ctx.addIssue({ code: "custom", message: "Route must contain reviewed steps" });
  }
});
export type GuidancePack = z.infer<typeof acquisitionGuidanceSchema>;
export type AcquisitionGuide = GuidancePack["records"][number];
export type GuidanceBlock = z.infer<typeof guidanceBlockSchema>;
export type GuidanceSource = GuidancePack["sources"][number];
export function validateAcquisitionGuidance(input: unknown, itemIds: ReadonlySet<string>): GuidancePack {
  const pack = acquisitionGuidanceSchema.parse(input);
  for (const record of pack.records) {
    if (!itemIds.has(record.itemId) || record.blocks.some(block => block.relatedItemIds?.some(id => !itemIds.has(id)))) throw new Error("Unknown acquisition guidance item reference");
  }
  return pack;
}
