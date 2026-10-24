import { z } from "zod";
import source from "../content/room-atlas.json";
import { catalog } from "./catalog";
import type { SavedProgress } from "./ipc";
import { gameMode, matchesFilters, type ProgressFilters } from "./progressSelectors";
const dimension = z.number().finite().positive();
export const roomAtlasSchema = z.object({
  version: z.literal(1), sourceRevision: z.string(),
  rooms: z.array(z.object({ id: z.string(), width: dimension, height: dimension, region: z.string().optional() })),
  locations: z.array(z.object({ id: z.string(), sceneId: z.string(), label: z.string(), itemId: z.string().nullable(), x: z.number().finite(), y: z.number().finite() })),
}).superRefine((atlas, ctx) => {
  const rooms = new Set(atlas.rooms.map(room => room.id));
  if (rooms.size !== atlas.rooms.length || new Set(atlas.locations.map(marker => marker.id)).size !== atlas.locations.length || atlas.locations.some(marker => !rooms.has(marker.sceneId) || (marker.itemId !== null && !catalog.entries.some(entry => entry.id === marker.itemId)))) ctx.addIssue({ code: "custom", message: "Invalid atlas identities" });
});
export const roomAtlas = roomAtlasSchema.parse(source);
export type AtlasRoom = typeof roomAtlas.rooms[number];
export type AtlasMarker = typeof roomAtlas.locations[number];
const entries = new Map(catalog.entries.map(entry => [entry.id, entry]));
export function inBounds(marker: AtlasMarker, room: AtlasRoom) {
  return marker.sceneId === room.id && Number.isFinite(marker.x) && Number.isFinite(marker.y) && marker.x >= 0 && marker.y >= 0 && marker.x <= room.width && marker.y <= room.height;
}
export function visitedState(sceneId: string, progress: SavedProgress | null) {
  if (!progress?.visitedScenesKnown) return "unknown";
  return progress.visitedSceneIds.includes(sceneId) ? "yes" : "no";
}
export function markerState(marker: AtlasMarker, progress: SavedProgress | null) {
  return marker.itemId ? progress?.items.find(item => item.id === marker.itemId)?.acquired ?? "unknown" : "unknown";
}
export function visibleMarker(marker: AtlasMarker, progress: SavedProgress | null, filters: ProgressFilters) {
  const state = markerState(marker, progress);
  if (!filters.spoilers && state !== "yes") return false;
  const entry = marker.itemId ? entries.get(marker.itemId) : undefined;
  if (!entry) return (filters.status === "all" || filters.status === "unknown") && (!filters.query.trim() || marker.label.toLowerCase().includes(filters.query.trim().toLowerCase()));
  const mode = gameMode(progress?.summary.permadeathMode);
  if (mode !== "unknown" && entry.mode !== "all" && entry.mode !== mode) return false;
  return matchesFilters(entry, progress?.items.find(item => item.id === entry.id), filters);
}
export type Viewport = { x: number; y: number; width: number; height: number };
export function fitRoom(room: AtlasRoom): Viewport {
  return { x: -room.width * .05, y: -room.height * .05, width: room.width * 1.1, height: room.height * 1.1 };
}
export function zoomViewport(view: Viewport, factor: number, room: AtlasRoom): Viewport {
  if (!Number.isFinite(factor) || factor <= 0) return view;
  const ratio = Math.max(room.width / 20, Math.min(room.width * 3, view.width * factor)) / view.width;
  return { x: view.x + view.width * (1 - ratio) / 2, y: view.y + view.height * (1 - ratio) / 2, width: view.width * ratio, height: view.height * ratio };
}
