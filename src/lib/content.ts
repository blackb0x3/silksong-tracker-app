import { z } from "zod";

export const contentIdSchema = z.string().regex(/^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/).max(96);
const label = z.string().trim().min(1).max(160);
const act = z.enum(["1", "2", "3"]);
const assetPath = z.string().regex(/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.[a-zA-Z0-9]+$/);
const entity = { id: contentIdSchema, label };
const point = z.strictObject({ x: z.number().finite(), y: z.number().finite() });

export const contentPackSchema = z.strictObject({
  version: z.literal(1),
  provenance: z.array(z.strictObject({ id: contentIdSchema, author: label, license: label, evidence: z.string().min(1).max(1024) })),
  assets: z.array(z.strictObject({ id: contentIdSchema, path: assetPath, provenanceId: contentIdSchema })),
  categories: z.array(z.strictObject({ ...entity, section: label.default("Progress"), symbol: z.string().max(8).default("◇") })),
  regions: z.array(z.strictObject({ ...entity, geometryAssetId: contentIdSchema.optional() })),
  rooms: z.array(z.strictObject({ ...entity, regionId: contentIdSchema, sceneId: z.string().min(1).max(128).optional(), geometryAssetId: contentIdSchema.optional() })),
  entries: z.array(z.strictObject({
    ...entity, categoryId: contentIdSchema, acts: z.array(act).min(1),
    section: z.string().max(160).default(""), anyAct: z.boolean().default(false), spoiler: z.boolean().default(false),
    rules: z.array(z.strictObject({ kind: z.enum(["quillVariant", "tool", "sceneVisited", "flag", "collectable", "journal", "sceneDataGeo", "sceneDataBool", "sceneDataIntRosaries", "sceneDataIntShards", "crest", "flagAnyOf", "quill", "quest", "materium", "mementoDeposit", "relic", "flagMin", "flagReturn", "sceneDataInt"]), args: z.array(z.union([z.string(), z.number().finite()])) })).default([]),
    prerequisites: z.array(z.string()).default([]), killTarget: z.number().nonnegative().nullable().default(null),
    completedBy: z.string().nullable().default(null), completes: z.array(z.string()).default([]),
    mode: z.enum(["all", "classic", "steel"]).default("all"),
    description: z.string().max(4096).optional(), guidance: z.string().max(4096).optional(), iconAssetId: contentIdSchema.optional(),
    missable: z.boolean().default(false), variants: z.array(contentIdSchema).default([]), variantOf: contentIdSchema.optional(),
    upgrades: z.array(contentIdSchema), exclusiveGroup: contentIdSchema.optional(), provenanceId: contentIdSchema,
  })),
  placements: z.array(z.strictObject({
    id: contentIdSchema, entryId: contentIdSchema, roomId: contentIdSchema,
    acts: z.array(act).min(1), point, provenanceId: contentIdSchema,
  })),
}).superRefine((pack, context) => {
  const issue = (message: string) => context.addIssue({ code: "custom", message });
  const ids = new Set<string>();
  for (const list of [pack.provenance, pack.assets, pack.categories, pack.regions, pack.rooms, pack.entries, pack.placements]) {
    for (const item of list) {
      if (ids.has(item.id)) issue(`Duplicate identifier: ${item.id}`);
      ids.add(item.id);
    }
  }
  const reference = (id: string | undefined, collection: readonly { id: string }[]) => {
    if (id !== undefined && !collection.some(item => item.id === id)) issue(`Dangling relationship: ${id}`);
  };
  for (const asset of pack.assets) reference(asset.provenanceId, pack.provenance);
  for (const region of pack.regions) reference(region.geometryAssetId, pack.assets);
  for (const room of pack.rooms) {
    reference(room.regionId, pack.regions);
    reference(room.geometryAssetId, pack.assets);
  }
  for (const entry of pack.entries) {
    reference(entry.categoryId, pack.categories);
    reference(entry.provenanceId, pack.provenance);
    reference(entry.iconAssetId, pack.assets);
    reference(entry.variantOf, pack.entries);
    for (const variant of entry.variants) reference(variant, pack.entries);
    for (const upgrade of entry.upgrades) {
      reference(upgrade, pack.entries);
      if (upgrade === entry.id) issue("Self upgrade");
    }
  }
  for (const placement of pack.placements) {
    reference(placement.entryId, pack.entries);
    reference(placement.roomId, pack.rooms);
    reference(placement.provenanceId, pack.provenance);
  }
});
export type ContentPack = z.infer<typeof contentPackSchema>;

/** Assets must be explicitly bundled by the caller; no remote or first-run fetch. */
export function validateContentPack(input: unknown, bundledAssets: ReadonlySet<string>): ContentPack {
  const pack = contentPackSchema.parse(input);
  if (pack.assets.some(asset => !bundledAssets.has(asset.path))) throw new Error("Missing bundled content asset");
  return pack;
}
