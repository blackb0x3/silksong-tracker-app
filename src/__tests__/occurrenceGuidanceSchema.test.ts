import { describe, expect, it } from "vitest";
import { acquisitionGuidanceSchema, validateAcquisitionGuidance } from "../lib/acquisitionGuidanceSchema";

const source = { id: "source.fixture", label: "Fixture", url: "https://example.org", revision: "fixture", license: "MIT" };
const block = { kind: "use", text: "A resource for purchases.", sourceId: source.id, sourcePath: "facts.js", review: "reviewed" };
const pack = { version: 1, sources: [source], records: [], families: [{ familyId: "family.resource", label: "Resource", coverage: "hint", reviewed: true, blocks: [block] }], occurrences: [{ markerId: "fixture:unlinked", familyId: "family.resource", coverage: "hint", reviewed: true, blocks: [{ ...block, kind: "step", text: "Break the resource deposit at the marked chamber." }] }] };

describe("independent occurrence knowledge", () => {
  it("accepts an unlinked collectible and repeatable family without creating completion identities", () => {
    const result = validateAcquisitionGuidance(pack, new Set(), new Set(["fixture:unlinked"]));
    expect(result.records).toEqual([]);
    expect(result.occurrences[0]?.familyId).toBe("family.resource");
    expect(acquisitionGuidanceSchema.parse({ ...pack, families: [{ ...pack.families[0], blocks: [{ ...block, kind: "repeatability" }] }] }).families).toHaveLength(1);
  });
  it("rejects missing families, duplicate occurrences and unknown marker references", () => {
    expect(acquisitionGuidanceSchema.safeParse({ ...pack, families: [] }).success).toBe(false);
    expect(acquisitionGuidanceSchema.safeParse({ ...pack, occurrences: [...pack.occurrences, ...pack.occurrences] }).success).toBe(false);
    expect(() => validateAcquisitionGuidance(pack, new Set(), new Set())).toThrow(/occurrence/);
    expect(acquisitionGuidanceSchema.safeParse({ ...pack, occurrences: [{ ...pack.occurrences[0], familyId: undefined, blocks: [] }] }).success).toBe(false);
  });
  it("keeps source checks out of the runtime knowledge schema", () => {
    expect(acquisitionGuidanceSchema.safeParse({ ...pack, occurrences: [{ ...pack.occurrences[0], check: ["flag", "fixture"] }] }).success).toBe(false);
    expect(() => validateAcquisitionGuidance({ ...pack, families: [{ ...pack.families[0], blocks: [{ ...block, relatedItemIds: ["item.absent"] }] }] }, new Set())).toThrow(/item reference/);
  });
  it("allows useful context without pretending acquisition instructions exist", () => {
    expect(acquisitionGuidanceSchema.safeParse({ ...pack, families: [{ ...pack.families[0], coverage: "missing" }] }).success).toBe(true);
    expect(acquisitionGuidanceSchema.safeParse({ ...pack, families: [{ ...pack.families[0], coverage: "missing", blocks: [{ ...block, kind: "step" }] }] }).success).toBe(false);
  });
});
