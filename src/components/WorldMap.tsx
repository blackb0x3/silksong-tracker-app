import { markerGlyph, markerTypeVisible } from "../lib/atlasMarkerTypes";
import { useEffect, useId, useState } from "react";
import { useUiPreferences } from "../hooks/useUiPreferences";
import { MapViewport } from "./MapViewport";
import { ItemDetails } from "./ItemDetails";
import { catalog } from "../lib/catalog";
import { fitRoom, markerState, roomAtlas, visibleMarker, type AtlasRoom } from "../lib/roomAtlas";
import { markerInMapPieces } from "../lib/mapReveal";
import { fitWorldRoom, worldAtlas, worldAtlasImageUrl, worldExtent, worldPoint, worldRoom, type WorldPiece } from "../lib/worldAtlas";
import { sceneDisplayName } from "../lib/sceneMap";
import type { SavedProgress } from "../lib/ipc";
import type { ProgressFilters } from "../lib/progressSelectors";

export function WorldMap({ rooms, selectedId, onSelect, progress, filters, categories, showBounds, pieces: unlockedPieces }: {
  rooms: AtlasRoom[]; selectedId: string | null; onSelect: (sceneId: string) => void; progress: SavedProgress | null;
  filters: ProgressFilters; categories: string[]; showBounds: boolean; pieces?: WorldPiece[] | undefined;
}) {
  const { value: preferences, update, loaded } = useUiPreferences();
  const [view, setView] = useState(() => {
    const room = selectedId ? worldRoom(selectedId) : undefined;
    return room ? fitWorldRoom(room) : preferences.mapViewport?.sceneId === worldExtent.id ? preferences.mapViewport : fitRoom(worldExtent);
  });
  useEffect(() => {
    if (!loaded) return;
    const previous = preferences.mapViewport;
    if (previous?.sceneId === worldExtent.id && previous.x === view.x && previous.y === view.y && previous.width === view.width && previous.height === view.height) return;
    const timer = setTimeout(() => update({ mapViewport: { ...view, sceneId: worldExtent.id } }), 350);
    return () => clearTimeout(timer);
  }, [view, preferences.mapViewport, update, loaded]);
  const [markerListOpen, setMarkerListOpen] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const clipId = useId();
  const allowed = new Set(rooms.map(room => room.id));
  const worldRooms = rooms.flatMap(room => { const placed = worldRoom(room.id); return placed ? [{ ...placed, localId: room.id }] : []; });
  const regions = [...new Set(worldRooms.map(room => room.region))].flatMap(region => {
    const placed = worldRooms.filter(room => room.region === region && room.width > 0 && room.height > 0);
    if (!placed.length) return [];
    const xs = placed.map(room => room.x + room.width / 2).sort((a, b) => a - b);
    const ys = placed.map(room => room.y + room.height / 2).sort((a, b) => a - b);
    return [{ region, x: xs[Math.floor(xs.length / 2)], y: ys[Math.floor(ys.length / 2)] }];
  });
  const selected = selectedId && allowed.has(selectedId) ? worldRoom(selectedId) : undefined;
  const roomById = new Map(rooms.map(room => [room.id, room]));
  const markers = roomAtlas.locations.flatMap(marker => {
    const room = roomById.get(marker.sceneId);
    if (!room || (unlockedPieces && !markerInMapPieces(marker, room, unlockedPieces)) || !markerTypeVisible(marker, categories) || !visibleMarker(marker, progress, filters)) return [];
    const point = worldPoint(marker, room);
    return point ? [{ marker, point }] : [];
  });
  const detailsEntry = catalog.entries.find(entry => entry.id === detailsId);
  const activeMarker = markers.find(({ marker }) => marker.id === selectedMarker)?.marker;
  const imageAvailable = worldAtlasImageUrl !== null && !imageFailed;
  // Whole coverage is independent of collectible spoilers and saved visit records.
  const wholeAtlas = !unlockedPieces && rooms.length === roomAtlas.rooms.length;
  const pieces = (unlockedPieces ?? worldAtlas.pieces).filter(piece => wholeAtlas || (piece.ownerSceneId !== null && allowed.has(piece.ownerSceneId)));
  return <div className="room-canvas-panel world-map-panel">
    <h3>Pharloom atlas</h3>
    <p>{worldRooms.length} geographically placed scenes · {markers.length} visible item markers</p>
    {!imageAvailable && <p role="status">Room artwork is unavailable. The overlay shows measured geographical scene bounds, not room outlines.</p>}
    <MapViewport extent={worldExtent} label="Pharloom geographical atlas" view={view} setView={setView}>
      <defs><clipPath id={clipId}>{pieces.map((piece, i) => { const cell = worldAtlas.cells[piece.cellIndex]; return cell ? <rect key={i} x={cell.x} y={cell.y} width={cell.width} height={cell.height} /> : null; })}</clipPath></defs>
      {imageAvailable && pieces.map((piece, index) => {
        const cell = worldAtlas.cells[piece.cellIndex];
        if (!cell) return null;
        return <svg key={`${piece.sceneId}-${index}`} x={cell.x} y={cell.y} width={cell.width} height={cell.height} viewBox={`${cell.sheetX} ${cell.sheetY} ${cell.width} ${cell.height}`} overflow="hidden" aria-hidden="true" pointerEvents="none">
          <image href={worldAtlasImageUrl ?? undefined} width={worldAtlas.sheetWidth} height={worldAtlas.sheetHeight} onError={() => setImageFailed(true)} />
        </svg>;
      })}
      {worldRooms.map(room => <g key={room.localId} role="button" tabIndex={0} aria-label={`Select ${sceneDisplayName(room.localId)}`} onClick={() => onSelect(room.localId)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(room.localId); } }}>
        <rect clipPath={unlockedPieces ? `url(#${clipId})` : undefined} x={room.x} y={room.y} width={Math.max(room.width, 3)} height={Math.max(room.height, 3)} className={`world-scene-hit ${showBounds || !imageAvailable ? "show-bounds" : ""} ${selectedId === room.localId ? "selected" : ""}`} />
        <title>{sceneDisplayName(room.localId)}</title>
        {showBounds && view.width < 700 && room.width > 20 && <text x={room.x + room.width / 2} y={room.y + room.height / 2} textAnchor="middle" fontSize={Math.min(view.width / 70, room.width / 8)} className="world-scene-label">{room.localId}</text>}
      </g>)}
      {view.width >= 700 && regions.map(({ region, x, y }) => <text key={region} x={x} y={y} textAnchor="middle" fontSize={view.width / 95} className="world-region-label" pointerEvents="none">{worldAtlas.regions[region]}</text>)}
      {markers.map(({ marker, point }) => <g key={marker.id} role="button" tabIndex={0} aria-label={`${marker.label}: ${markerState(marker, progress)}`} onClick={() => setSelectedMarker(marker.id)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedMarker(marker.id); } }}>
        <circle cx={point.x} cy={point.y} r={view.width / 110} className={`room-marker state-${markerState(marker, progress)}`} />
        <text x={point.x} y={point.y} dominantBaseline="central" textAnchor="middle" fontSize={view.width / 115} className="marker-glyph">{markerState(marker, progress) === "yes" ? "✓" : markerGlyph(marker)}</text><title>{marker.label}</title>
      </g>)}
    </MapViewport>
    <p className="muted">Atlas uses the baseline world positions. Unlocked sections follow saved map ownership and mapping records; visited filtering is separate. Drag to pan; use arrow keys, +/− and Home.</p>
    {selected && <p>Selected: {sceneDisplayName(selectedId ?? "")} <button onClick={() => setView(fitWorldRoom(selected))}>Focus selected scene</button></p>}
    {rooms.length !== worldRooms.length && <p className="muted">{rooms.length - worldRooms.length} scenes have no verified world placement; they remain available in individual scene view.</p>}
    {activeMarker && <section aria-label="Location details"><h4>{activeMarker.label}</h4><p>{activeMarker.precision === "scene" ? "Scene-level location: this marks the room, not an exact object position." : "Source-recorded location."} Locations may vary by act or quest state.</p><p>{sceneDisplayName(activeMarker.sceneId)}</p><button onClick={() => onSelect(activeMarker.sceneId)}>Select scene</button>{activeMarker.itemId && <button onClick={() => setDetailsId(activeMarker.itemId)}>Open item details</button>}</section>}
    {detailsEntry && <ItemDetails entry={detailsEntry} progress={progress} close={() => setDetailsId(null)} />}
    {markers.length > 0 && <details onToggle={event => setMarkerListOpen(event.currentTarget.open)}><summary>Accessible atlas marker list</summary>{markerListOpen && <ul>{markers.map(({ marker }) => <li key={marker.id}><button onClick={() => { setSelectedMarker(marker.id); onSelect(marker.sceneId); }}>{marker.label} — {sceneDisplayName(marker.sceneId)}</button></li>)}</ul>}</details>}
  </div>;
}
