import { expect, it } from "vitest";
import { atlasTargetView, restoreAtlasViewport } from "../lib/atlasViewport";
import { fitRoom, roomAtlas } from "../lib/roomAtlas";
import { fitWorldRoom, worldExtent, worldPoint, worldRoom } from "../lib/worldAtlas";

it("retains world preferences and migrates legacy local views using verified world bounds", () => {
  const saved = { sceneId: worldExtent.id, x: 12, y: 34, width: 500, height: 300 };
  expect(restoreAtlasViewport(saved)).toBe(saved);
  expect(restoreAtlasViewport({ ...saved, sceneId: "Tut_02" })).toEqual(fitWorldRoom(worldRoom("Tut_02")!));
  expect(restoreAtlasViewport({ ...saved, sceneId: "unmapped" })).toEqual(fitRoom(worldExtent));
  expect(restoreAtlasViewport(null)).toEqual(fitRoom(worldExtent));
});

it("focuses an item's exact world point and refuses invented coordinates", () => {
  const target = { sceneId: "Tut_02", itemId: "item.mossberries.mossberry-1" };
  const room = roomAtlas.rooms.find(room => room.id === target.sceneId)!;
  const marker = roomAtlas.locations.find(marker => marker.itemId === target.itemId && marker.sceneId === target.sceneId)!;
  const point = worldPoint(marker, room)!;
  const view = atlasTargetView(target)!;
  expect(view.x + view.width / 2).toBeCloseTo(point.x);
  expect(view.y + view.height / 2).toBeCloseTo(point.y);
  expect(atlasTargetView({ ...target, sceneId: "unmapped" })).toBeNull();
  expect(atlasTargetView({ ...target, itemId: "item.missing" })).toBeNull();
});
