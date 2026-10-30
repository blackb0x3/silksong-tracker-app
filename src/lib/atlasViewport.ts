import { fitRoom, roomAtlas, type Viewport } from "./roomAtlas";
import { fitWorldRoom, worldExtent, worldPoint, worldRoom } from "./worldAtlas";

export type AtlasTarget = { sceneId: string; itemId: string };

/** Keep item navigation in world space; never reuse a saved local-scene viewBox. */
export function atlasTargetView(target: AtlasTarget): Viewport | null {
  const local = roomAtlas.rooms.find(room => room.id === target.sceneId);
  const point = local && roomAtlas.locations
    .filter(location => location.sceneId === target.sceneId && location.itemId === target.itemId)
    .map(location => worldPoint(location, local))
    .find(point => point !== null);
  if (!point) return null;
  const placement = worldRoom(target.sceneId);
  const size = placement ? fitWorldRoom(placement) : { width: 80, height: 80 };
  return { x: point.x - size.width / 2, y: point.y - size.height / 2, width: size.width, height: size.height };
}

export function restoreAtlasViewport(saved: (Viewport & { sceneId: string }) | null): Viewport {
  if (saved?.sceneId === worldExtent.id) return saved;
  const placement = saved ? worldRoom(saved.sceneId) : undefined;
  return placement ? fitWorldRoom(placement) : fitRoom(worldExtent);
}
