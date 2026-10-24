import { describe, expect, it } from "vitest";
import { availableMapGroups, effectiveMapGroup } from "../lib/atlasGroups";
import { roomAtlas } from "../lib/roomAtlas";
import { pieceRooms, unlockedMapPieces } from "../lib/mapReveal";
import { savedProgressSchema } from "../lib/ipc";

const progress = savedProgressSchema.parse({ gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null }, items: [], rooms: [], visitedScenesKnown: true, visitedSceneIds: [], mapReveal: { mappedSceneIds: [], hasQuill: true, allRooms: false, values: { HasMossGrottoMap: true } } });

describe("Atlas groups follow map coverage", () => {
  it("includes a purchased rough map group even without visits or fully mapped scenes", () => {
    const groups = availableMapGroups(roomAtlas.rooms, pieceRooms(unlockedMapPieces(progress)));
    expect(groups).toEqual(["Bone Bottom surroundings", "Moss Grotto"]);
    expect(availableMapGroups(roomAtlas.rooms, null)).toContain("Moss Grotto");
    expect(availableMapGroups(roomAtlas.rooms, null).length).toBeGreaterThan(groups.length);
  });
  it("has no unlocked options for unknown or absent reveal data", () => {
    expect(availableMapGroups(roomAtlas.rooms, pieceRooms(unlockedMapPieces(null)))).toEqual([]);
    expect(availableMapGroups(roomAtlas.rooms, pieceRooms(unlockedMapPieces({ ...progress, mapReveal: null })))).toEqual([]);
  });
  it("retains available selections and resolves removed selections to all groups", () => {
    expect(effectiveMapGroup("Moss Grotto", ["Moss Grotto"])).toBe("Moss Grotto");
    expect(effectiveMapGroup("Moss Grotto", [])).toBe("");
    expect(effectiveMapGroup("", ["Moss Grotto"])).toBe("");
  });
});
