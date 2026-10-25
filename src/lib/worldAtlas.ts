import { z } from "zod";
import source from "../content/world-atlas.json";
import { inBounds, type AtlasMarker, type AtlasRoom, type Viewport } from "./roomAtlas";

const finite = z.number().finite();
const size = finite.nonnegative();
export const worldAtlasSchema = z.strictObject({
  version: z.literal(1), sourceRevision: z.string(),
  width: finite.positive(), height: finite.positive(), sheetWidth: finite.positive(), sheetHeight: finite.positive(),
  regions: z.record(z.string(), z.string()),
  rooms: z.array(z.strictObject({ sceneId: z.string(), x: finite, y: finite, width: size, height: size, region: z.string() })),
  cells: z.array(z.strictObject({ x: finite, y: finite, width: finite.positive(), height: finite.positive(), sheetX: size, sheetY: size })),
  pieces: z.array(z.strictObject({ sceneId: z.string(), ownerSceneId: z.string().nullable(), region: z.string(), cellIndex: size.int() })),
}).superRefine((atlas, context) => {
  if (new Set(atlas.rooms.map(room => room.sceneId.toLowerCase())).size !== atlas.rooms.length || atlas.pieces.some(piece => piece.cellIndex >= atlas.cells.length || !atlas.regions[piece.region]) || atlas.cells.some(cell => cell.sheetX + cell.width > atlas.sheetWidth || cell.sheetY + cell.height > atlas.sheetHeight)) {
    context.addIssue({ code: "custom", message: "Invalid world map geometry" });
  }
});
export const worldAtlas = worldAtlasSchema.parse(source);
export type WorldRoom = typeof worldAtlas.rooms[number];
export type WorldPiece = typeof worldAtlas.pieces[number];
const roomsById = new Map(worldAtlas.rooms.map(room => [room.sceneId.toLowerCase(), room]));
export function worldRoom(sceneId: string): WorldRoom | undefined { return roomsById.get(sceneId.toLowerCase()); }
// A locally generated sprite sheet, when present, is bundled by Vite. No remote fetch or fallback.
const localSheets = import.meta.glob<string>("../assets/maps/pharloom-pieces.webp", { eager: true, query: "?url", import: "default" });
export let worldAtlasImageUrl: string | null = Object.values(localSheets)[0] ?? null;
/** Explicit startup recovery uses the established geometry-only fallback. */
export function disableWorldAtlasImage() { worldAtlasImageUrl = null; }
export const worldExtent = { id: "world.pharloom", width: worldAtlas.width, height: worldAtlas.height };

export function worldPoint(marker: AtlasMarker, local: AtlasRoom): { x: number; y: number } | null {
  if (marker.worldPosition && marker.sceneId === local.id) return marker.worldPosition;
  const room = worldRoom(marker.sceneId);
  if (!room || room.width <= 0 || room.height <= 0 || !inBounds(marker, local)) return null;
  return { x: room.x + marker.x / local.width * room.width, y: room.y + (1 - marker.y / local.height) * room.height };
}
export function fitWorldRoom(room: WorldRoom): Viewport {
  const width = Math.max(room.width, 40), height = Math.max(room.height, 40);
  return { x: room.x + room.width / 2 - width * .65, y: room.y + room.height / 2 - height * .65, width: width * 1.3, height: height * 1.3 };
}
