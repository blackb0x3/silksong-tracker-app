import { describe, expect, it } from "vitest";
import { acquisitionGuidanceSchema, validateAcquisitionGuidance } from "../lib/acquisitionGuidanceSchema";
import { catalog } from "../lib/catalog";
import { guidancePack, guidanceForItem } from "../lib/acquisitionGuidance";

const source = { id: "source.fixture", label: "Synthetic source", url: "https://example.org/source", revision: "fixture-1", license: "MIT" };
const block = { kind: "alternative", text: "An alternate seller in Act 3.", sourceId: source.id, sourcePath: "fixture.ts", review: "reviewed", acts: ["3"], amount: 120, currency: "Rosaries" };
const fixture = { version: 1, sources: [source], records: [{ itemId: "item.fixture", coverage: "hint", reviewed: true, blocks: [block] }] };
describe("acquisition guidance", () => {
  it("validates vendor alternatives without claiming a complete route", () => {
    expect(validateAcquisitionGuidance(fixture, new Set(["item.fixture"])).records[0]?.coverage).toBe("hint");
    expect(acquisitionGuidanceSchema.safeParse({ ...fixture, records: [{ ...fixture.records[0], coverage: "reviewed-route" }] }).success).toBe(false);
  });
  it("rejects placeholders, duplicate IDs, malformed amounts and dangling references", () => {
    expect(acquisitionGuidanceSchema.safeParse({ ...fixture, records: [...fixture.records, ...fixture.records] }).success).toBe(false);
    for (const change of [{ text: "Work in Progress" }, { amount: -1 }, { currency: undefined }, { sourceId: "source.absent" }]) {
      expect(acquisitionGuidanceSchema.safeParse({ ...fixture, records: [{ ...fixture.records[0], blocks: [{ ...block, ...change }] }] }).success).toBe(false);
    }
    expect(() => validateAcquisitionGuidance(fixture, new Set())).toThrow();
    expect(() => validateAcquisitionGuidance({ ...fixture, records: [{ ...fixture.records[0], blocks: [{ ...block, relatedItemIds: ["item.absent"] }] }] }, new Set(["item.fixture"]))).toThrow();
  });
  it("retains reviewed alternatives, prerequisites and honest partial coverage", () => {
    const metal = guidanceForItem("item.craftmetals.craftmetal-1");
    expect(metal?.blocks.find(block => block.kind === "cost")).toMatchObject({ amount: 60, currency: "Rosaries" });
    expect(metal?.blocks.find(block => block.kind === "alternative")).toMatchObject({ amount: 120, currency: "Rosaries", acts: ["3"] });
    expect(guidanceForItem("item.craftmetals.craftmetal-6")?.blocks.find(block => block.kind === "requirement")?.relatedItemIds).toEqual(["item.abilities.faydown-cloak-double-jump"]);
    expect(guidancePack.records.filter(record => record.reviewed).length).toBeGreaterThanOrEqual(42);
    for (const key of ["swift-step-dash-sprint", "cling-grip-wall-jump", "silk-soar-super-jump"]) expect(guidanceForItem(`item.abilities.${key}`)?.coverage).not.toBe("reviewed-route");
    expect(guidanceForItem("item.upgrades.base-needle")?.coverage).toBe("missing");
  });
  it("joins the bundled pack and retains honest missing evidence", () => {
    expect(guidancePack.records.every(record => catalog.entries.some(entry => entry.id === record.itemId))).toBe(true);
    expect(JSON.stringify(guidancePack)).not.toMatch(/work in progress/i);
    expect(guidanceForItem("item.nonexistent")).toBeUndefined();
    expect(guidanceForItem("item.abilities.swift-step-dash-sprint")?.coverage).not.toBe("reviewed-route");
  });
});
