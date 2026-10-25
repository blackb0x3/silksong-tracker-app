import { memo } from "react";
import { markerGlyph } from "../lib/atlasMarkerTypes";
import { markerState, type AtlasMarker } from "../lib/roomAtlas";
import { sceneDisplayName } from "../lib/sceneMap";
import { worldAtlas, worldAtlasImageUrl, type WorldPiece } from "../lib/worldAtlas";
import type { SavedProgress } from "../lib/ipc";

export type PlacedMarker = { marker: AtlasMarker; point: { x: number; y: number } };
export type PlacedRoom = { localId: string; x: number; y: number; width: number; height: number; region: string };

/** Panning changes the SVG viewBox, not the underlying artwork or scene targets. */
export const WorldMapGeometry = memo(function WorldMapGeometry({ pieces, rooms, clipId, clipped, imageAvailable, showBounds, selectedId, selectScene, imageError }: {
  pieces: WorldPiece[]; rooms: PlacedRoom[]; clipId: string; clipped: boolean;
  imageAvailable: boolean; showBounds: boolean; selectedId: string | null;
  selectScene: (id: string) => void; imageError: () => void;
}) {
  return <g className="world-map-geometry">
    <defs><clipPath id={clipId}>{pieces.map((piece, i) => { const cell = worldAtlas.cells[piece.cellIndex]; return cell ? <rect key={i} x={cell.x} y={cell.y} width={cell.width} height={cell.height} /> : null; })}</clipPath></defs>
    {imageAvailable && pieces.map((piece, index) => {
      const cell = worldAtlas.cells[piece.cellIndex];
      return cell ? <svg key={`${piece.sceneId}-${index}`} x={cell.x} y={cell.y} width={cell.width} height={cell.height} viewBox={`${cell.sheetX} ${cell.sheetY} ${cell.width} ${cell.height}`} overflow="hidden" aria-hidden="true" pointerEvents="none">
        <image href={worldAtlasImageUrl ?? undefined} width={worldAtlas.sheetWidth} height={worldAtlas.sheetHeight} onError={imageError} />
      </svg> : null;
    })}
    {rooms.map(room => <g key={room.localId} role="button" tabIndex={0} aria-label={`Select ${sceneDisplayName(room.localId)}`} onClick={() => selectScene(room.localId)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectScene(room.localId); } }}>
      <rect clipPath={clipped ? `url(#${clipId})` : undefined} x={room.x} y={room.y} width={Math.max(room.width, 3)} height={Math.max(room.height, 3)} className={`world-scene-hit ${showBounds || !imageAvailable ? "show-bounds" : ""} ${selectedId === room.localId ? "selected" : ""}`} />
      <title>{sceneDisplayName(room.localId)}</title>
    </g>)}
  </g>;
});

/** All eligible markers remain mounted and keyboard accessible. Zoom sizing is
 * inherited from one parent group rather than rewriting every marker's props. */
export const WorldMapMarkers = memo(function WorldMapMarkers({ markers, progress, selectMarker }: {
  markers: PlacedMarker[]; progress: SavedProgress | null; selectMarker: (id: string) => void;
}) {
  return <g className="world-map-markers">
    {markers.map(({ marker, point }) => {
      const state = markerState(marker, progress);
      return <g key={marker.id} role="button" tabIndex={0} aria-label={`${marker.label}: ${state}`} onClick={() => selectMarker(marker.id)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectMarker(marker.id); } }}>
        <circle cx={point.x} cy={point.y} r={1} style={{ r: "var(--atlas-marker-radius)" }} className={`room-marker state-${state}`} />
        <text x={point.x} y={point.y} dominantBaseline="central" textAnchor="middle" className="marker-glyph">{state === "yes" ? "✓" : markerGlyph(marker)}</text><title>{marker.label}</title>
      </g>;
    })}
  </g>;
});
