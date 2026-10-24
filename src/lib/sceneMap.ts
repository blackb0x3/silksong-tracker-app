import { fitRoom, type AtlasRoom, type Viewport } from "./roomAtlas";
import { worldAtlas, worldRoom, type WorldRoom, type WorldPiece } from "./worldAtlas";

export type SceneMapCell = {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  sheetX: number;
  sheetY: number;
  sheetWidth: number;
  sheetHeight: number;
};

/** Convert the game's map placement to the local coordinates used by existing markers.
 * Both the map's Y and SVG's Y point down; the marker layer already flips game Y.
 */
export function localMapCell(
  cell: typeof worldAtlas.cells[number],
  placement: WorldRoom,
  local: AtlasRoom,
): Omit<SceneMapCell, "key"> | null {
  if (placement.sceneId.toLowerCase() !== local.id.toLowerCase()
    || ![placement.width, placement.height, local.width, local.height, cell.width, cell.height].every(value => Number.isFinite(value) && value > 0)
    || ![cell.x, cell.y, placement.x, placement.y, cell.sheetX, cell.sheetY].every(Number.isFinite)) return null;
  const scaleX = local.width / placement.width;
  const scaleY = local.height / placement.height;
  return {
    x: (cell.x - placement.x) * scaleX,
    y: (cell.y - placement.y) * scaleY,
    width: cell.width * scaleX,
    height: cell.height * scaleY,
    sheetX: cell.sheetX,
    sheetY: cell.sheetY,
    sheetWidth: cell.width,
    sheetHeight: cell.height,
  };
}

export function sceneMapCells(room: AtlasRoom, pieces: WorldPiece[] = worldAtlas.pieces): SceneMapCell[] {
  const placement = worldRoom(room.id);
  if (!placement) return [];
  return pieces.flatMap((piece, index) => {
    if (piece.ownerSceneId?.toLowerCase() !== room.id.toLowerCase()) return [];
    const cell = worldAtlas.cells[piece.cellIndex];
    const mapped = cell && localMapCell(cell, placement, room);
    return mapped ? [{ key: `${piece.sceneId}:${index}`, ...mapped }] : [];
  });
}

/** These are map-group names, not invented official names for unnamed rooms. */
export function sceneRegionName(sceneId: string): string | null {
  const placement = worldRoom(sceneId);
  return placement ? worldAtlas.regions[placement.region] ?? null : null;
}
export function sceneDisplayName(sceneId: string): string {
  const region = sceneRegionName(sceneId);
  return region ? `${region} · ${sceneId}` : sceneId;
}

/** Fit complete scene artwork, including mapped subparts outside its compass box. */
export function fitSceneMap(room: AtlasRoom): Viewport {
  const cells = sceneMapCells(room);
  if (!cells.length) return fitRoom(room);
  const left = Math.min(0, ...cells.map(cell => cell.x));
  const top = Math.min(0, ...cells.map(cell => cell.y));
  const right = Math.max(room.width, ...cells.map(cell => cell.x + cell.width));
  const bottom = Math.max(room.height, ...cells.map(cell => cell.y + cell.height));
  const width = right - left, height = bottom - top;
  return { x: left - width * .05, y: top - height * .05, width: width * 1.1, height: height * 1.1 };
}
