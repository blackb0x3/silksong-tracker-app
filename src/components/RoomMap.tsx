import { AtlasControls, AtlasPalette } from "./AtlasControls";
import { atlasCoverageMarkers } from "../lib/atlasMarkerDiscovery";
import { availableMapGroups, effectiveMapGroup } from "../lib/atlasGroups";
import { MapCategoryFilters } from "./MapCategoryFilters";
import { markerTypeVisible } from "../lib/atlasMarkerTypes";
import { markerInMapPieces, pieceRooms, unlockedMapPieces } from "../lib/mapReveal";
import { worldPoint, type WorldPiece } from "../lib/worldAtlas";
import { WorldMapMarkers } from "./WorldMapLayers";
import { markerChoiceLabel, markerStatusLabel } from "../lib/atlasMarkerGroups";
import { AtlasLocationCallout } from "./AtlasLocationCallout";
import { useEffect, useId, useState, type ReactNode } from "react";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { inBounds, roomAtlas, visibleMarker, visitedState, type AtlasRoom } from "../lib/roomAtlas";
import "../RoomMap.css";
import { useUiPreferences } from "../hooks/useUiPreferences";
import { MapViewport } from "./MapViewport";
import { WorldMap } from "./WorldMap";
import { worldAtlasImageUrl, worldExtent } from "../lib/worldAtlas";
import { SceneMapLayer } from "./SceneMapLayer";
import { sceneDisplayName, sceneRegionName, sceneMapCells, fitSceneMap } from "../lib/sceneMap";

function RoomCanvas({ room, spoilers, status, acts, query, showBounds, pieces, toolbar, palette }: { room: AtlasRoom; spoilers: boolean; status: string; acts: string[]; query: string; showBounds: boolean; pieces?: WorldPiece[] | undefined; toolbar?: ReactNode; palette?: ReactNode }) {
  const { snapshot } = useTrackingSnapshot();
  const progress = snapshot?.progress ?? null;
  const { value: preferences, update, loaded } = useUiPreferences();
  const [view, setView] = useState(() => preferences.mapViewport?.sceneId === room.id ? preferences.mapViewport : fitSceneMap(room));
  useEffect(() => {
    if (!loaded) return;
    const previous = preferences.mapViewport;
    if (previous?.sceneId === room.id && previous.x === view.x && previous.y === view.y && previous.width === view.width && previous.height === view.height) return;
    const timer = setTimeout(() => update({ mapViewport: { ...view, sceneId: room.id } }), 350);
    return () => clearTimeout(timer);
  }, [view, room.id, preferences.mapViewport, update, loaded]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string[]>([]);
  const selectMarker = (id: string, groupIds: string[] = [id]) => {
    setSelectedId(id);
    setSelectedGroup(groupIds);
  };
  const clipId = useId();
  const cells = sceneMapCells(room, pieces);
  const records = roomAtlas.locations.filter(marker => marker.sceneId === room.id);
  const markers = records.filter(marker => inBounds(marker, room) && (!pieces || markerInMapPieces(marker, room, pieces)) && markerTypeVisible(marker, preferences.mapCategories) && visibleMarker(marker, progress, { spoilers, status, acts, query, showCollected: preferences.mapShowCollected }));
  const [artworkFailed, setArtworkFailed] = useState(false);
  const artworkAvailable = !artworkFailed && worldAtlasImageUrl !== null && cells.length > 0;
  const selected = markers.find(marker => marker.id === selectedId);
  if (selectedId && !selected) setSelectedId(null);
  return <div className="room-canvas-panel">
    <h3 className="atlas-surface-title">{sceneDisplayName(room.id)}</h3><p className="atlas-map-caption">Scene bounds: {room.width} × {room.height}. Visit record: {visitedState(room.id, progress) === "yes" ? "Visited" : visitedState(room.id, progress) === "no" ? "Not recorded as visited" : "Unknown"}.</p>
    {!artworkAvailable && <p role="status">No map artwork is available for this scene. Showing its measured bounds and verified item coordinates.</p>}
    <MapViewport tools={<>    <details><summary>Map help</summary><p className="muted">Drag the background to pan; use arrow keys, +/− and Home. The bounds overlay marks measured scene dimensions; markers use the game’s upward Y axis.</p></details>
    <p>{markers.length} visible markers. {records.filter(marker => !inBounds(marker, room)).length > 0 && "An upstream coordinate outside the recorded scene bounds is omitted."}</p>
    {markers.length > 0 && <details><summary>Accessible marker list</summary><ul>{markers.map(marker => <li key={marker.id}><button onClick={() => selectMarker(marker.id)}>{markerChoiceLabel(marker)} — {markerStatusLabel(marker, progress)}</button></li>)}</ul></details>}</>} toolbar={toolbar} palette={palette} extent={room} label={`${room.id} scene coordinate diagram`} view={view} setView={setView} onReset={() => setView(fitSceneMap(room))} overlay={selected && <AtlasLocationCallout key={selectedGroup[0] ?? selected.id} alternatives={markers.filter(marker => selectedGroup.includes(marker.id))} selectAlternative={setSelectedId} point={{ x: selected.x, y: room.height - selected.y }} marker={selected} progress={progress} close={() => setSelectedId(null)} />}>
      <defs><clipPath id={clipId}>{cells.map(cell => <rect key={cell.key} x={cell.x} y={cell.y} width={cell.width} height={cell.height} />)}</clipPath></defs>
      <SceneMapLayer room={room} pieces={pieces} onError={() => setArtworkFailed(true)} />
      {(showBounds || !artworkAvailable) && <rect clipPath={pieces ? `url(#${clipId})` : undefined} x={0} y={0} width={room.width} height={room.height} className="scene-bounds" />}
      <WorldMapMarkers markers={markers.map(marker => ({ marker, point: { x: marker.x, y: room.height - marker.y } }))} progress={progress} selectMarker={selectMarker} />
    </MapViewport>

  </div>;
}

export function RoomMap({ target = null }: { target?: { sceneId: string; itemId: string } | null }) {
  const { snapshot } = useTrackingSnapshot();
  const progress = snapshot?.progress ?? null;
  const [query, setQuery] = useState("");
  const [chosenMode, setMode] = useState<"scene" | "world" | null>(null);
  const [showBounds, setShowBounds] = useState(false);
  const [region, setRegion] = useState("");
  const { value: preferences, update } = useUiPreferences();
  const mode = chosenMode ?? (target || (preferences.mapViewport?.sceneId && preferences.mapViewport.sceneId !== worldExtent.id) ? "scene" : "world");
  const { mapVisitedOnly: visitedOnly, mapUnlockedOnly: unlockedOnly, status, acts } = preferences;
  // Atlas discovery follows map coverage, independently of completion-card spoilers.
  const spoilers = true;
  const pieces = unlockedOnly ? unlockedMapPieces(progress) : undefined;
  const unlockedRooms = pieces ? pieceRooms(pieces) : null;
  const groups = availableMapGroups(roomAtlas.rooms, unlockedRooms);
  const activeRegion = effectiveMapGroup(region, groups);
  if (region !== activeRegion) setRegion(activeRegion);
  const [selectedId, setSelectedId] = useState<string | null>(target?.sceneId ?? null);
  const rooms = roomAtlas.rooms.filter(room => (!unlockedRooms || unlockedRooms.has(room.id)) && (!unlockedOnly || !visitedOnly || visitedState(room.id, progress) === "yes") && (!activeRegion || sceneRegionName(room.id) === activeRegion));
  const availableMarkers = atlasCoverageMarkers(pieces);
  const selected = rooms.find(room => room.id === (selectedId ?? preferences.mapViewport?.sceneId));
  const countRooms = new Map(rooms.filter(room => mode === "world" || room.id === selected?.id).map(room => [room.id, room]));
  const countMarkers = roomAtlas.locations.filter(marker => {
    const room = countRooms.get(marker.sceneId);
    return room && (!pieces || markerInMapPieces(marker, room, pieces)) && (mode === "world" ? worldPoint(marker, room) !== null : inBounds(marker, room)) && visibleMarker(marker, progress, { spoilers, status, acts, query, showCollected: preferences.mapShowCollected });
  });
  const toolbar = <AtlasControls>
    <label>Map coverage<select value={unlockedOnly ? "unlocked" : "whole"} onChange={event => update({ mapUnlockedOnly: event.target.value === "unlocked" })}><option value="whole">Whole map</option><option value="unlocked">Unlocked sections</option></select></label>
    <label>Map group<select value={activeRegion} onChange={event => setRegion(event.target.value)}><option value="">All groups</option>{groups.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
    <label>Find item<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search items…" /></label>
    <fieldset><legend>Map view</legend><label><input type="radio" name="atlas-view" checked={mode === "scene"} onChange={() => setMode("scene")} />Individual scene</label><label><input type="radio" name="atlas-view" checked={mode === "world"} onChange={() => setMode("world")} />Full Pharloom atlas</label></fieldset>
  </AtlasControls>;
  const palette = <AtlasPalette>
    <div className="atlas-secondary-controls">
      <label><input type="checkbox" checked={preferences.mapShowCollected} onChange={event => update({ mapShowCollected: event.target.checked })} />Show collected items</label>
      <label><input type="checkbox" checked={showBounds} onChange={event => setShowBounds(event.target.checked)} />Show scene bounds</label>
      <label><input type="checkbox" disabled={!unlockedOnly} checked={unlockedOnly && visitedOnly} onChange={event => update({ mapVisitedOnly: event.target.checked })} />Visited rooms only</label>
      <label>Status<select value={status} onChange={event => update({ status: event.target.value === "yes" || event.target.value === "no" || event.target.value === "unknown" ? event.target.value : "all" })}><option value="all">All</option><option value="yes">Collected</option><option value="no">Missing</option><option value="unknown">Unknown</option></select></label>
      <fieldset><legend>Linked item acts</legend>{(["1", "2", "3"] as const).map(act => <label key={act}><input type="checkbox" checked={acts.includes(act)} onChange={event => update({ acts: event.target.checked ? [...acts, act] : acts.filter(value => value !== act) })} />{act}</label>)}</fieldset>
    </div>
    <MapCategoryFilters progress={progress} selection={preferences.mapCategories} markers={countMarkers} availableMarkers={availableMarkers} onChange={mapCategories => update({ mapCategories })} />
    <nav className="room-list" aria-label="Scenes"><h3>Scenes <span>({rooms.length})</span></h3>{rooms.map(room => <button key={room.id} aria-pressed={selected?.id === room.id} onClick={() => setSelectedId(room.id)}>{sceneDisplayName(room.id)}{visitedState(room.id, progress) === "yes" ? " ✓" : visitedState(room.id, progress) === "unknown" ? " ?" : ""}</button>)}</nav>
  </AtlasPalette>;
  return <section className="room-atlas" aria-label="Room atlas">
    {unlockedOnly && <p role="status">{progress?.mapReveal ? "Showing saved map unlocks, including purchased rough maps and quill-mapped sections. Other filters still apply." : "Map unlocks are unknown until a supported save is read. No sections are revealed."}</p>}
    {target && !rooms.some(room => room.id === target.sceneId) && <p role="status">The selected location is hidden by the current room filters.</p>}
    {rooms.length === 0 && <p role="status">No scenes match the current map coverage and room filters.</p>}
    {!progress?.visitedScenesKnown && <p role="status">Visited rooms are unknown until a supported save supplies scene records.</p>}
    <div className="room-atlas-layout">{mode === "world" ? <WorldMap key={`world:${snapshot?.generation ?? 0}`} rooms={rooms} selectedId={selected?.id ?? null} onSelect={setSelectedId} progress={progress} filters={{ spoilers, status, acts, query, showCollected: preferences.mapShowCollected }} categories={preferences.mapCategories} showBounds={showBounds} pieces={pieces} toolbar={toolbar} palette={palette} /> : selected ? <RoomCanvas key={`${snapshot?.generation ?? 0}:${selected.id}`} room={selected} spoilers={spoilers} status={status} acts={acts} query={query} showBounds={showBounds} pieces={pieces} toolbar={toolbar} palette={palette} /> : <div className="atlas-empty"><div className="atlas-toolbar instrument-toolbar">{toolbar}</div>{palette}<p>Select a scene to view its map. Scene IDs distinguish rooms that do not have individual place names.</p></div>}</div>
  </section>;
}
