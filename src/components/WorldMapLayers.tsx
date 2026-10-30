import { memo, useMemo, useRef } from "react";
import { AtlasMarkerImage } from "./AtlasMarkerImage";
import { markerState } from "../lib/roomAtlas";
import { sceneDisplayName } from "../lib/sceneMap";
import { worldAtlas, worldAtlasImageUrl, type WorldPiece } from "../lib/worldAtlas";
import type { SavedProgress } from "../lib/ipc";

import { groupAtlasMarkers, markerGroupSummary, type PlacedMarker } from "../lib/atlasMarkerGroups";
import { useMarkerOverlapDiameter } from "../hooks/useMarkerOverlapDiameter";
export type { PlacedMarker } from "../lib/atlasMarkerGroups";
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

/** Shared scene/world hit targets. Counts describe filtered visible locations,
 * and a mixed group can never inherit one completed member's green tick. */
export const WorldMapMarkers = memo(function WorldMapMarkers({ markers, progress, selectMarker }: {
  markers: PlacedMarker[]; progress: SavedProgress | null;
  selectMarker: (id: string, groupIds?: string[]) => void;
}) {
  const layer = useRef<SVGGElement>(null);
  const diameter = useMarkerOverlapDiameter(layer);
  const groups = useMemo(() => groupAtlasMarkers(markers, diameter), [markers, diameter]);
  return <g ref={layer} className="world-map-markers">
    {groups.map(group => {
      const { marker, point } = group[0]!;
      const summary = markerGroupSummary(group, progress);
      const multiple = group.length > 1;
      const state = multiple ? summary.state : markerState(marker, progress);
      const label = multiple ? summary.label : `${marker.label}: ${state}`;
      const select = () => selectMarker(marker.id, group.map(({ marker }) => marker.id));
      return <g key={marker.id} role="button" tabIndex={0} aria-label={label} onClick={select} onKeyDown={event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          select();
        }
      }}>
        <circle cx={point.x} cy={point.y} r={1} style={{ r: "var(--atlas-marker-radius)" }} className={`room-marker state-${state}`} />
        <circle cx={point.x} cy={point.y} r={1} className="atlas-marker-hit" pointerEvents="all" />
        {multiple
          ? <text x={point.x} y={point.y} dominantBaseline="central" textAnchor="middle" className={`marker-glyph${group.length > 9 ? " marker-count-wide" : ""}`}>{group.length > 99 ? "99+" : group.length}</text>
          : <g transform={`translate(${point.x} ${point.y})`} aria-hidden="true" pointerEvents="none">
            <AtlasMarkerImage marker={marker} completed={state === "yes"} />
          </g>}
        <title>{label}</title>
      </g>;
    })}
  </g>;
});
