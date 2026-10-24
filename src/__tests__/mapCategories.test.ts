import { expect, it } from "vitest";
import { mapCategories, mapCategoryCrosswalkSchema, uniqueProgressIds } from "../lib/mapCategories";
import { contentFixture } from "./fixtures/content";
it("covers 49 observed labels in seven groups without inventing completion weights", () => {
  expect(mapCategories).toHaveLength(49);
  expect(new Set(mapCategories.map(c => c.group)).size).toBe(7);
  expect(mapCategories.filter(c => c.expandedLabel === null).map(c => c.label)).toEqual(["Point of Inter...", "Choral Comman...", "Breakable Su..."]);
  expect(mapCategories.every(c => c.completion === "unsupported" && c.coverageTickets.length > 0)).toBe(true);
});
it("rejects duplicate aliases and counts canonical entities independently of locations", () => {
  expect(mapCategoryCrosswalkSchema.safeParse([...mapCategories, ...mapCategories]).success).toBe(false);
  expect(uniqueProgressIds(contentFixture.placements).size).toBe(1);
  expect(contentFixture.placements).toHaveLength(2);
  expect(uniqueProgressIds(contentFixture.entries.map(entry => ({ entryId: entry.id })))).toEqual(uniqueProgressIds(contentFixture.placements));
});
