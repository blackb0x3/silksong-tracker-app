import { describe, expect, it } from "vitest";
import { guidanceForFamily, guidanceForItem, guidanceForLocation, guidancePack } from "../lib/acquisitionGuidance";

describe("reviewed inventory references", () => {
  it("includes all 47 inventory references and links only evidenced acquisition goals", () => {
    const families = guidancePack.families.filter(family => family.inventory);
    expect(families).toHaveLength(47);
    for (const id of ["plasmium-gland", "hunters-journal", "growstone", "craw-summons"]) {
      const family = families.find(family => family.familyId === `inventory.${id}`);
      const itemId = id === "hunters-journal" ? "item.collectibles.hunter-s-journal" : `item.collectibles.${id}`;
      expect(family?.itemIds).toEqual(id === "craw-summons" ? [] : [itemId]);
      expect(guidanceForFamily(`inventory.${id}`)?.blocks.some(block => block.kind === "step")).toBe(true);
    }
  });
  it("preserves resource values and meaningful late inventory instructions", () => {
    const families = guidancePack.families.filter(family => family.inventory);
    expect(families.find(family => family.familyId === "inventory.bellhome-key")?.itemIds).toEqual(["item.keys.bellhome-key"]);
    expect(families.find(family => family.familyId === "inventory.farsight")?.itemIds).toEqual(["item.collectibles.farsight", "item.bellhome.farsight"]);
    expect(guidanceForFamily("inventory.beast-shard")?.blocks.some(block => block.text.includes("140 Shell Shards"))).toBe(true);
    expect(guidanceForFamily("inventory.craw-summons")?.blocks.some(block => block.text.includes("chance event"))).toBe(true);
    expect(guidanceForFamily("inventory.plasmium-gland")?.blocks.some(block => block.text.includes("ten Plasmified Blood"))).toBe(true);
    expect(guidanceForFamily("inventory.unknown")).toBeUndefined();
  });
  it("resolves shared resource facts for canonical entries and linked occurrences", () => {
    const entry = guidancePack.records.find(record => record.familyIds?.length);
    expect(entry).toBeDefined();
    if (!entry) return;
    const resolved = guidanceForItem(entry.itemId);
    expect(resolved?.blocks.length).toBeGreaterThan(entry.blocks.length);
    const occurrence = guidancePack.occurrences.find(record => record.familyId === entry.familyIds?.[0]);
    expect(occurrence).toBeDefined();
    if (!occurrence) return;
    const combined = guidanceForLocation(occurrence.markerId, entry.itemId);
    expect(combined?.blocks.some(block => block.kind === "use")).toBe(true);
    expect(new Set(combined?.blocks.map(block => JSON.stringify(block))).size).toBe(combined?.blocks.length);
  });
});
