import { z } from "zod";
import source from "../content/map-categories.json";
import { contentIdSchema } from "./content";

// Factual taxonomy transcribed from the user's planning evidence. No coordinates,
// artwork, completion weights, save mappings or expanded truncated names inferred.
const categorySchema = z.strictObject({
  id: contentIdSchema,
  group: z.enum(["Points of interest", "Collectibles", "Items", "Equipment", "Enemies", "Quests", "Other"]),
  label: z.string().min(1), expandedLabel: z.string().nullable(),
  kind: z.enum(["collectible", "location", "encounter", "objective", "world_interaction"]),
  completion: z.literal("unsupported"), canonicalCategoryId: contentIdSchema,
  coverageTickets: z.array(z.string().regex(/^C\d{2}$/)).min(1),
  referenceLocationCount: z.number().int().nonnegative(),
});
export const mapCategoryCrosswalkSchema = z.array(categorySchema).superRefine((entries, context) => {
  const ids = new Set<string>();
  const labels = new Set<string>();
  for (const entry of entries) {
    const alias = `${entry.group}:${entry.label.toLowerCase()}`;
    if (ids.has(entry.id) || labels.has(alias)) context.addIssue({ code: "custom", message: "Duplicate map category alias" });
    if (entry.label.endsWith("...") && entry.expandedLabel !== null) context.addIssue({ code: "custom", message: "Unverified truncated label expansion" });
    ids.add(entry.id); labels.add(alias);
  }
});
export const mapCategories = mapCategoryCrosswalkSchema.parse(source);
/** Location multiplicity must not increase the number of canonical progress facts. */
export function uniqueProgressIds(placements: readonly { entryId: string }[]): ReadonlySet<string> {
  return new Set(placements.map(placement => placement.entryId));
}
