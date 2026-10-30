import { worldAtlas, worldRoom } from "./worldAtlas";

/** These are map-group names, not invented official names for unnamed rooms. */
export function sceneRegionName(sceneId: string): string | null {
  const placement = worldRoom(sceneId);
  return placement ? worldAtlas.regions[placement.region] ?? null : null;
}
export function sceneDisplayName(sceneId: string): string {
  const region = sceneRegionName(sceneId);
  return region ? `${region} · ${sceneId}` : sceneId;
}
