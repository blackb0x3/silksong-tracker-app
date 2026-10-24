import { describe, expect, it } from "vitest";
import original from "../content/room-atlas.json";
import { atlasExpansion as expansion, roomAtlas, roomAtlasSchema, visibleMarker } from "../lib/roomAtlas";
import { atlasMarkerTypes, markerTypeId } from "../lib/atlasMarkerTypes";
import { atlasCoverageMarkers } from "../lib/atlasMarkerDiscovery";
import { unlockedMapPieces, pieceRooms } from "../lib/mapReveal";
import { savedProgressSchema } from "../lib/ipc";
import { worldPoint } from "../lib/worldAtlas";

const save = (purchased: boolean) => savedProgressSchema.parse({ gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null }, items: [], rooms: [], visitedScenesKnown: true, visitedSceneIds: [], mapReveal: { mappedSceneIds: [], hasQuill: true, allRooms: false, values: { HasMossGrottoMap: purchased } } });
describe("complete attributed map location inventory", () => {
  it("imports every source map record once and retains legacy marker identities without duplicates", () => {
    expect(expansion.sourceCount).toBe(3216);
    expect(expansion.omissions).toEqual([]);
    expect(expansion.locations).toHaveLength(expansion.sourceCount);
    expect(new Set(expansion.locations.map(marker => marker.sourceKey)).size).toBe(expansion.sourceCount);
    expect(new Set(roomAtlas.locations.map(marker => marker.id)).size).toBe(roomAtlas.locations.length);
    expect(roomAtlas.locations).toHaveLength(3217);
    for (const marker of original.locations) expect(roomAtlas.locations.some(location => location.id === marker.id)).toBe(true);
    const types = new Set(atlasMarkerTypes.map(type => type.id));
    for (const marker of roomAtlas.locations) expect(types.has(markerTypeId(marker))).toBe(true);
    for (const id of ["map-type.bench", "map-type.shop", "map-type.npc", "category.bosses", "category.hunter-s-journal", "map-type.wishwall", "map-type.lever", "map-type.silk-cocoon"]) expect(types.has(id)).toBe(true);
  });
  it("keeps the mode-dependent tool pickup visible in both game modes", () => {
    const marker = roomAtlas.locations.find(marker => marker.id === "Crawl_01|Dead Mans Purse");
    if (!marker) throw new Error("Expected mode-dependent pickup");
    expect(marker.itemId).toBe("item.tools.dead-bug-s-purse-shell-satchel");
    for (const mode of [0, 1]) {
      const progress = save(true);
      progress.summary.permadeathMode = mode;
      expect(visibleMarker(marker, progress, { acts: ["1", "2", "3"], status: "all", query: "", spoilers: true })).toBe(true);
    }
  });
  it("retains exact world anchors, distinguishes room-level hints and rejects malformed coordinates", () => {
    const rooms = new Map(roomAtlas.rooms.map(room => [room.id, room]));
    for (const marker of roomAtlas.locations.filter(marker => marker.sourceKey)) {
      const room = rooms.get(marker.sceneId);
      if (!room) throw new Error("Missing referenced room");
      expect(worldPoint(marker, room)).toEqual(marker.worldPosition);
      expect(marker.precision === "point" || marker.precision === "scene").toBe(true);
    }
    const bench = roomAtlas.locations.find(marker => marker.sourceKey === "pin:0");
    expect(bench?.worldPosition).toEqual({ x: 1183, y: 1215 });
    expect(roomAtlasSchema.safeParse({ ...roomAtlas, locations: [{ ...bench, worldPosition: { x: Infinity, y: 1 } }] }).success).toBe(false);
  });
  it("uses map coverage for type discovery, independent of acquisition and scene visits", () => {
    const all = atlasCoverageMarkers();
    expect(all.length).toBeGreaterThan(3200);
    const pieces = unlockedMapPieces(save(true));
    const unlocked = atlasCoverageMarkers(pieces);
    expect(unlocked.length).toBeGreaterThan(10);
    expect(unlocked.length).toBeLessThan(all.length);
    const owners = pieceRooms(pieces);
    expect(unlocked.every(marker => owners.has(marker.sceneId))).toBe(true);
    expect(new Set(unlocked.map(markerTypeId)).has("map-type.bench")).toBe(true);
    expect(atlasCoverageMarkers(unlockedMapPieces(save(false)))).toEqual([]);
    expect(atlasCoverageMarkers(unlockedMapPieces(null))).toEqual([]);
    expect(atlasCoverageMarkers()).toHaveLength(all.length); // rollback/unreadable save never changes whole mode
  });
});
