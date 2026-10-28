import { describe, expect, it } from "vitest";
import { contentPackSchema, validateContentPack } from "../lib/content";
import { contentFixture } from "./fixtures/content";

describe("canonical content", () => {
  it("supports stable identity across labels and act-dependent placements", () => {
    const pack = validateContentPack(contentFixture, new Set(["test/region.svg"]));
    expect(pack.placements.map(p => p.entryId)).toEqual(["item.test", "item.test"]);
    expect(contentPackSchema.parse({ ...pack, entries: pack.entries.map(e => ({ ...e, label: "Renamed" })) }).entries[0]?.id).toBe("item.test");
  });
  it("rejects duplicate identities and dangling references", () => {
    expect(contentPackSchema.safeParse({ ...contentFixture, rooms: [...contentFixture.rooms, ...contentFixture.rooms] }).success).toBe(false);
    expect(contentPackSchema.safeParse({ ...contentFixture, categories: [] }).success).toBe(false);
    expect(contentPackSchema.safeParse({ ...contentFixture, assets: [] }).success).toBe(false);
    expect(contentPackSchema.safeParse({ ...contentFixture, provenance: [] }).success).toBe(false);
  });
  it("rejects remote/traversal assets, nonfinite coordinates and missing bundles", () => {
    for (const path of ["../region.svg", "https://example.com/map.svg"]) {
      expect(contentPackSchema.safeParse({ ...contentFixture, assets: contentFixture.assets.map(a => ({ ...a, path })) }).success).toBe(false);
    }
    expect(contentPackSchema.safeParse({ ...contentFixture, placements: contentFixture.placements.map(p => ({ ...p, point: { x: Infinity, y: 0 } })) }).success).toBe(false);
    expect(() => validateContentPack(contentFixture, new Set())).toThrow("Missing bundled");
  });
});

describe("bundled completion catalog", () => {
  it("validates all bundled identities, rules and relationships", async () => {
    const { catalog } = await import("../lib/catalog");
    // Eleven reviewed acquisitions from the comprehensive tracking coverage audit.
    expect(catalog.entries).toHaveLength(1503);
    expect(catalog.categories).toHaveLength(27);
    expect(catalog.entries.every(entry => entry.rules.length > 0)).toBe(true);
    expect(catalog.entries.filter(entry => entry.categoryId === "category.mossberries")).toHaveLength(7);
  });
});
