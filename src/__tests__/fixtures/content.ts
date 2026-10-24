import { contentPackSchema } from "../../lib/content";

// Original synthetic relationships. These are not Pharloom locations or game facts.
export const contentFixture = contentPackSchema.parse({
  version: 1,
  provenance: [{ id: "source.synthetic", author: "Project", license: "MIT", evidence: "Original test fixture" }],
  assets: [{ id: "asset.region", path: "test/region.svg", provenanceId: "source.synthetic" }],
  categories: [{ id: "category.test", label: "Test category" }],
  regions: [{ id: "region.test", label: "Test region", geometryAssetId: "asset.region" }],
  rooms: [{ id: "room.a", label: "Test room A", regionId: "region.test" }, { id: "room.b", label: "Test room B", regionId: "region.test" }],
  entries: [{ id: "item.test", label: "Test item", categoryId: "category.test", acts: ["1", "2"], upgrades: [], provenanceId: "source.synthetic" }],
  placements: [
    { id: "placement.a", entryId: "item.test", roomId: "room.a", acts: ["1"], point: { x: 1, y: 2 }, provenanceId: "source.synthetic" },
    { id: "placement.b", entryId: "item.test", roomId: "room.b", acts: ["2"], point: { x: 3, y: 4 }, provenanceId: "source.synthetic" },
  ],
});
