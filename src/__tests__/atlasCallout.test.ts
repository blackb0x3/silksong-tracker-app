import { describe, expect, it } from "vitest";
import { placeAtlasCallout } from "../lib/atlasCallout";

describe("atlas callout placement", () => {
  it("clamps an offscreen marker to keep close/details actions inside the map", () => {
    const result = placeAtlasCallout({ x: -300, y: 1200 }, { width: 360, height: 200 }, { width: 1100, height: 600 });
    expect(result.x).toBeGreaterThanOrEqual(12);
    expect(result.y).toBeGreaterThanOrEqual(12);
    expect(result.x + 360).toBeLessThanOrEqual(1088);
    expect(result.y + 200).toBeLessThanOrEqual(588);
  });
  it("avoids the floating palette when space exists", () => {
    const result = placeAtlasCallout({ x: 60, y: 80 }, { width: 360, height: 200 }, { width: 1100, height: 600 }, { x: 12, y: 12, width: 304, height: 500 });
    expect(result.x).toBeGreaterThanOrEqual(316);
  });
  it("uses a readable bottom panel on constrained widths", () => {
    expect(placeAtlasCallout({ x: 100, y: 50 }, { width: 576, height: 220 }, { width: 600, height: 400 })).toEqual({ x: 12, y: 168 });
  });
});
