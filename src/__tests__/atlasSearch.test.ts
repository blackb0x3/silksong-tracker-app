import { describe, expect, it } from "vitest";
import { matchesAtlasItemSearch } from "../lib/atlasSearch";

describe("Atlas item search", () => {
  const linked = { label: "Straight Pin pickup", itemId: "item.tools.straight-pin", sceneId: "Bone_12", group: "The Marrow" };
  it("matches item labels case-insensitively, trims input and keeps empty search inclusive", () => {
    expect(matchesAtlasItemSearch(linked, "  STRAIGHT PIN  ")).toBe(true);
    expect(matchesAtlasItemSearch(linked, "pickup")).toBe(true);
    expect(matchesAtlasItemSearch(linked, "   ")).toBe(true);
    expect(matchesAtlasItemSearch(linked, "Mossberry")).toBe(false);
  });
  it("matches canonical item names when the source marker uses an internal label", () => {
    expect(matchesAtlasItemSearch({ label: "Needle Throw", itemId: "item.tools.threefold-pin" }, "Threefold Pin")).toBe(true);
  });
  it("does not match scene IDs, group names or catalog sections", () => {
    for (const query of ["Bone_12", "The Marrow", "Main Progress"]) {
      expect(matchesAtlasItemSearch(linked, query)).toBe(false);
    }
  });
  it("keeps unlinked map locations searchable without inventing catalog membership", () => {
    const location = { label: "Bench", itemId: null, sceneId: "Tut_02" };
    expect(matchesAtlasItemSearch(location, "bench")).toBe(true);
    expect(matchesAtlasItemSearch(location, "Tut_02")).toBe(false);
  });
});
