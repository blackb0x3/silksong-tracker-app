import { matchesAtlasItemSearch } from "./atlasSearch";
import { z } from "zod";
import source from "../content/room-atlas.json";
import expansionSource from "../content/atlas-locations.json";
import { catalog } from "./catalog";
import type { SavedProgress } from "./ipc";
import { gameMode, matchesFilters, type ProgressFilters } from "./progressSelectors";
const dimension = z.number().finite().positive();
export const atlasMarkerSchema = z.object({ id: z.string(), sceneId: z.string(), label: z.string(), itemId: z.string().nullable(), x: z.number().finite(), y: z.number().finite(), worldPosition: z.object({ x: z.number().finite(), y: z.number().finite() }).optional(), localPosition: z.boolean().optional(), typeId: z.string().optional(), precision: z.enum(["point", "scene"]).optional(), sourceSceneId: z.string().optional(), sourceKey: z.string().optional(), acts: z.array(z.enum(["1", "2", "3"])).optional(), population: z.number().int().nonnegative().optional() });
export const roomAtlasSchema = z.object({
  version: z.literal(1), sourceRevision: z.string(),
  rooms: z.array(z.object({ id: z.string(), width: dimension, height: dimension, region: z.string().optional() })),
  locations: z.array(atlasMarkerSchema),
}).superRefine((atlas, ctx) => {
  const rooms = new Set(atlas.rooms.map(room => room.id));
  if (rooms.size !== atlas.rooms.length || new Set(atlas.locations.map(marker => marker.id)).size !== atlas.locations.length || atlas.locations.some(marker => !rooms.has(marker.sceneId) || (marker.itemId !== null && !catalog.entries.some(entry => entry.id === marker.itemId)))) ctx.addIssue({ code: "custom", message: "Invalid atlas identities" });
});
export const atlasExpansion = z.object({
  version: z.literal(1), sourceRevision: z.string(), sourceCount: z.number().int().nonnegative(),
  locations: z.array(atlasMarkerSchema), replacedIds: z.array(z.string()),
  types: z.array(z.object({ id: z.string(), label: z.string(), group: z.enum(["Points of interest", "Collectibles", "Items", "Equipment", "Enemies", "Quests", "Other"]), aliases: z.array(z.string()) })),
  omissions: z.array(z.object({ key: z.string(), scene: z.string(), reason: z.string() })),
}).parse(expansionSource);
const replacedIds = new Set(atlasExpansion.replacedIds);
export const roomAtlas = roomAtlasSchema.parse({ ...source, locations: [
  ...source.locations.filter(marker => !replacedIds.has(marker.id)), ...atlasExpansion.locations,
] });
export type AtlasRoom = typeof roomAtlas.rooms[number];
export type AtlasMarker = typeof roomAtlas.locations[number];
const entries = new Map(catalog.entries.map(entry => [entry.id, entry]));
const exclusiveGroups = new Map<string, string[]>();
for (const entry of catalog.entries) {
  if (entry.exclusiveGroup) {
    const group = exclusiveGroups.get(entry.exclusiveGroup) ?? [];
    group.push(entry.id);
    exclusiveGroups.set(entry.exclusiveGroup, group);
  }
}
export function inBounds(marker: AtlasMarker, room: AtlasRoom) {
  return marker.localPosition !== false && marker.sceneId === room.id && Number.isFinite(marker.x) && Number.isFinite(marker.y) && marker.x >= 0 && marker.y >= 0 && marker.x <= room.width && marker.y <= room.height;
}
export function visitedState(sceneId: string, progress: SavedProgress | null) {
  if (!progress?.visitedScenesKnown) return "unknown";
  return progress.visitedSceneIds.includes(sceneId) ? "yes" : "no";
}
// Snapshots are immutable; rebuild only for a new saved item array. A WeakMap
// lets discarded profile revisions be collected without retaining player data.
const progressIndexes = new WeakMap<SavedProgress["items"], ReadonlyMap<string, SavedProgress["items"][number]>>();
function savedItem(progress: SavedProgress | null, id: string) {
  if (!progress) return undefined;
  let index = progressIndexes.get(progress.items);
  if (!index) {
    const next = new Map<string, SavedProgress["items"][number]>();
    for (const item of progress.items) if (!next.has(item.id)) next.set(item.id, item);
    index = next;
    progressIndexes.set(progress.items, index);
  }
  return index.get(id);
}
export function markerState(marker: AtlasMarker, progress: SavedProgress | null) {
  if (markerCompletedViaAlternative(marker, progress)) return "yes";
  return marker.itemId ? savedItem(progress, marker.itemId)?.acquired ?? "unknown" : "unknown";
}
/** Clear an unavailable choice without claiming that its repair/pickup happened.
 * A shared parent alone is insufficient: upgrades and repeatable pickups differ. */
export function markerCompletedViaAlternative(marker: AtlasMarker, progress: SavedProgress | null) {
  if (!marker.itemId || savedItem(progress, marker.itemId)?.acquired === "yes") return false;
  const group = entries.get(marker.itemId)?.exclusiveGroup;
  return !!group && (exclusiveGroups.get(group) ?? []).some(id =>
    id !== marker.itemId && savedItem(progress, id)?.acquired === "yes",
  );
}
export type AtlasFilters = ProgressFilters & { showCollected?: boolean };
export function visibleMarker(marker: AtlasMarker, progress: SavedProgress | null, filters: AtlasFilters) {
  if (!matchesAtlasItemSearch(marker, filters.query)) return false;
  if (marker.acts && !marker.acts.some(act => filters.acts.includes(act))) return false;
  const state = markerState(marker, progress);
  if (filters.showCollected === false && state === "yes") return false;
  if (!filters.spoilers && state !== "yes") return false;
  const entry = marker.itemId ? entries.get(marker.itemId) : undefined;
  if (!entry) return (filters.status === "all" || filters.status === "unknown") && (!filters.query.trim() || marker.label.toLowerCase().includes(filters.query.trim().toLowerCase()));
  const mode = gameMode(progress?.summary.permadeathMode);
  if (mode !== "unknown" && entry.mode !== "all" && entry.mode !== mode) return false;
  return matchesFilters(marker.acts ? { ...entry, acts: marker.acts } : entry,
    { id: entry.id, acquired: state, quantity: savedItem(progress, entry.id)?.quantity ?? null },
    { ...filters, query: "" });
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
