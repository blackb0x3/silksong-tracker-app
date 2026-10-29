import { WorldMapGeometry, WorldMapMarkers } from "./WorldMapLayers";
import { markerTypeVisible } from "../lib/atlasMarkerTypes";
import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { useUiPreferences } from "../hooks/useUiPreferences";
import { MapViewport } from "./MapViewport";
import { AtlasLocationCallout } from "./AtlasLocationCallout";
import { fitRoom, roomAtlas, visibleMarker, type AtlasRoom } from "../lib/roomAtlas";
import { markerInMapPieces } from "../lib/mapReveal";
import { fitWorldRoom, worldAtlas, worldAtlasImageUrl, worldExtent, worldPoint, worldRoom, type WorldPiece } from "../lib/worldAtlas";
import { markerChoiceLabel, markerStatusLabel } from "../lib/atlasMarkerGroups";
import { sceneDisplayName } from "../lib/sceneMap";
import type { SavedProgress } from "../lib/ipc";
import type { ProgressFilters } from "../lib/progressSelectors";

export function WorldMap({ rooms, selectedId, onSelect, progress, filters, categories, showBounds, pieces: unlockedPieces, toolbar, palette }: {
  rooms: AtlasRoom[]; selectedId: string | null; onSelect: (sceneId: string) => void; progress: SavedProgress | null;
  filters: ProgressFilters; categories: string[]; showBounds: boolean; pieces?: WorldPiece[] | undefined; toolbar?: ReactNode; palette?: ReactNode;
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
  const [selectedGroup, setSelectedGroup] = useState<string[]>([]);
  const [selectedMarker, setSelectedMarker] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const clipId = useId();
  const allowed = useMemo(() => new Set(rooms.map(room => room.id)), [rooms]);
  const worldRooms = useMemo(() => rooms.flatMap(room => { const placed = worldRoom(room.id); return placed ? [{ ...placed, localId: room.id }] : []; }), [rooms]);
  const regions = useMemo(() => [...new Set(worldRooms.map(room => room.region))].flatMap(region => {
    const placed = worldRooms.filter(room => room.region === region && room.width > 0 && room.height > 0);
    if (!placed.length) return [];
    const xs = placed.map(room => room.x + room.width / 2).sort((a, b) => a - b);
    const ys = placed.map(room => room.y + room.height / 2).sort((a, b) => a - b);
    return [{ region, x: xs[Math.floor(xs.length / 2)], y: ys[Math.floor(ys.length / 2)] }];
  }), [worldRooms]);
  const selected = selectedId && allowed.has(selectedId) ? worldRoom(selectedId) : undefined;
  // Scene selection intentionally fits the new target without remounting the
  // viewport/toolbar. Query and saved-state changes preserve the current view.
  const [previousSelection, setPreviousSelection] = useState(selectedId);
  if (previousSelection !== selectedId) {
    setPreviousSelection(selectedId);
    if (selected) setView(fitWorldRoom(selected));
  }
  const markers = useMemo(() => {
    const roomById = new Map(rooms.map(room => [room.id, room]));
    return roomAtlas.locations.flatMap(marker => {
      const room = roomById.get(marker.sceneId);
      if (!room || (unlockedPieces && !markerInMapPieces(marker, room, unlockedPieces)) || !markerTypeVisible(marker, categories) || !visibleMarker(marker, progress, filters)) return [];
      const point = worldPoint(marker, room);
      return point ? [{ marker, point }] : [];
    });
  }, [rooms, unlockedPieces, categories, progress, filters]);
  const selectMarker = useCallback((id: string, groupIds: string[] = [id]) => {
    setSelectedMarker(id);
    setSelectedGroup(groupIds);
  }, []);
  const alternatives = markers.filter(({ marker }) => selectedGroup.includes(marker.id)).map(({ marker }) => marker);
  const activeLocation = markers.find(({ marker }) => marker.id === selectedMarker);
  const activeMarker = activeLocation?.marker;
  if (selectedMarker && !activeMarker) setSelectedMarker(null);
  const imageAvailable = worldAtlasImageUrl !== null && !imageFailed;
  // Whole coverage is independent of collectible spoilers and saved visit records.
  const wholeAtlas = !unlockedPieces && rooms.length === roomAtlas.rooms.length;
  const pieces = useMemo(() => (unlockedPieces ?? worldAtlas.pieces).filter(piece => wholeAtlas || (piece.ownerSceneId !== null && allowed.has(piece.ownerSceneId))), [unlockedPieces, wholeAtlas, allowed]);
  const imageError = useCallback(() => setImageFailed(true), []);
  return <div className="room-canvas-panel world-map-panel">
    <h3 className="atlas-surface-title">Pharloom atlas</h3>
    <p className="atlas-map-caption">{worldRooms.length} geographically placed scenes · {markers.length} visible item markers</p>
    {!imageAvailable && <p role="status">Room artwork is unavailable. The overlay shows measured geographical scene bounds, not room outlines.</p>}
    <MapViewport tools={<>    <details><summary>Map help</summary><p className="muted">Atlas uses the baseline world positions. Unlocked sections follow saved map ownership and mapping records; visited filtering is separate. Drag to pan; use arrow keys, +/− and Home.</p></details>
    {selected && <p className="atlas-selected-scene">Selected: {sceneDisplayName(selectedId ?? "")} <button onClick={() => setView(fitWorldRoom(selected))}>Focus selected scene</button></p>}
    {rooms.length !== worldRooms.length && <p className="muted">{rooms.length - worldRooms.length} scenes have no verified world placement; they remain available in individual scene view.</p>}
    {markers.length > 0 && <details onToggle={event => setMarkerListOpen(event.currentTarget.open)}><summary>Accessible atlas marker list</summary>{markerListOpen && <ul>{markers.map(({ marker }) => <li key={marker.id}><button onClick={() => selectMarker(marker.id)}>{markerChoiceLabel(marker)} — {markerStatusLabel(marker, progress)} — {sceneDisplayName(marker.sceneId)}</button></li>)}</ul>}</details>}</>} toolbar={toolbar} palette={palette} extent={worldExtent} label="Pharloom geographical atlas" view={view} setView={setView} overlay={activeMarker && activeLocation && <AtlasLocationCallout key={selectedGroup[0] ?? activeMarker.id} alternatives={alternatives} selectAlternative={setSelectedMarker} point={activeLocation.point} marker={activeMarker} progress={progress} close={() => setSelectedMarker(null)} showScene={() => onSelect(activeMarker.sceneId)} />}>
      <WorldMapGeometry pieces={pieces} rooms={worldRooms} clipId={clipId} clipped={!!unlockedPieces} imageAvailable={imageAvailable} showBounds={showBounds} selectedId={selectedId} selectScene={onSelect} imageError={imageError} />
      {showBounds && view.width < 700 && worldRooms.filter(room => room.width > 20).map(room => <text key={room.localId} x={room.x + room.width / 2} y={room.y + room.height / 2} textAnchor="middle" fontSize={Math.min(view.width / 70, room.width / 8)} className="world-scene-label" pointerEvents="none">{room.localId}</text>)}
      {view.width >= 700 && regions.map(({ region, x, y }) => <text key={region} x={x} y={y} textAnchor="middle" fontSize={view.width / 95} className="world-region-label" pointerEvents="none">{worldAtlas.regions[region]}</text>)}
      <WorldMapMarkers markers={markers} progress={progress} selectMarker={selectMarker} />
    </MapViewport>

  </div>;
}
