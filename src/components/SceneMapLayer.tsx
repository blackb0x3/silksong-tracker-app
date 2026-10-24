import type { AtlasRoom } from "../lib/roomAtlas";
import { sceneMapCells } from "../lib/sceneMap";
import { worldAtlas, worldAtlasImageUrl, type WorldPiece } from "../lib/worldAtlas";

/** Reuses the world atlas sheet; scene views never duplicate or download artwork. */
export function SceneMapLayer({ room, onError, pieces }: { room: AtlasRoom; onError?: () => void; pieces?: WorldPiece[] | undefined }) {
  const imageUrl = worldAtlasImageUrl;
  if (!imageUrl) return null;
  const cells = sceneMapCells(room, pieces);
  if (!cells.length) return null;
  return <g className="scene-map-art" aria-hidden="true" pointerEvents="none">
    {cells.map(cell => <svg key={cell.key} x={cell.x} y={cell.y} width={cell.width} height={cell.height}
      viewBox={`${cell.sheetX} ${cell.sheetY} ${cell.sheetWidth} ${cell.sheetHeight}`}
      preserveAspectRatio="none" overflow="hidden">
      <image onError={onError} href={imageUrl} width={worldAtlas.sheetWidth} height={worldAtlas.sheetHeight} />
    </svg>)}
  </g>;
}
