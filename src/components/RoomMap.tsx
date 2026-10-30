import { useState } from "react";
import { AtlasControls, AtlasPalette } from "./AtlasControls";
import { MapCategoryFilters } from "./MapCategoryFilters";
import { WorldMap } from "./WorldMap";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { useUiPreferences } from "../hooks/useUiPreferences";
import { atlasCoverageMarkers } from "../lib/atlasMarkerDiscovery";
import { availableMapGroups, effectiveMapGroup } from "../lib/atlasGroups";
import { markerInMapPieces, pieceRooms, unlockedMapPieces } from "../lib/mapReveal";
import { roomAtlas, visibleMarker, visitedState } from "../lib/roomAtlas";
import { sceneRegionName } from "../lib/sceneMap";
import { worldPoint } from "../lib/worldAtlas";
import "../RoomMap.css";

export function RoomMap({ target = null }: { target?: { sceneId: string; itemId: string } | null }) {
  const { snapshot } = useTrackingSnapshot();
  const progress = snapshot?.progress ?? null;
  const [query, setQuery] = useState("");
  const [showBounds, setShowBounds] = useState(false);
  const [region, setRegion] = useState("");
  const { value: preferences, update } = useUiPreferences();
  const { mapVisitedOnly: visitedOnly, mapUnlockedOnly: unlockedOnly, status, acts } = preferences;
  // Atlas discovery follows map coverage, independently of completion-card spoilers.
  const spoilers = true;
  const pieces = unlockedOnly ? unlockedMapPieces(progress) : undefined;
  const unlockedRooms = pieces ? pieceRooms(pieces) : null;
  const groups = availableMapGroups(roomAtlas.rooms, unlockedRooms);
  const activeRegion = effectiveMapGroup(region, groups);
  if (region !== activeRegion) setRegion(activeRegion);
  const rooms = roomAtlas.rooms.filter(room => (!unlockedRooms || unlockedRooms.has(room.id)) && (!unlockedOnly || !visitedOnly || visitedState(room.id, progress) === "yes") && (!activeRegion || sceneRegionName(room.id) === activeRegion));
  const availableMarkers = atlasCoverageMarkers(pieces);
  const countRooms = new Map(rooms.map(room => [room.id, room]));
  const countMarkers = roomAtlas.locations.filter(marker => {
    const room = countRooms.get(marker.sceneId);
    return room && (!pieces || markerInMapPieces(marker, room, pieces)) && worldPoint(marker, room) !== null && visibleMarker(marker, progress, { spoilers, status, acts, query, showCollected: preferences.mapShowCollected });
  });
  const toolbar = <AtlasControls>
    <label>Map coverage<select value={unlockedOnly ? "unlocked" : "whole"} onChange={event => update({ mapUnlockedOnly: event.target.value === "unlocked" })}><option value="whole">Whole map</option><option value="unlocked">Unlocked sections</option></select></label>
    <label>Map group<select value={activeRegion} onChange={event => setRegion(event.target.value)}><option value="">All groups</option>{groups.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
    <label>Find item<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search items…" /></label>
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
  </AtlasPalette>;
  return <section className="room-atlas" aria-label="Room atlas">
    {unlockedOnly && <p role="status">{progress?.mapReveal ? "Showing saved map unlocks, including purchased rough maps and quill-mapped sections. Other filters still apply." : "Map unlocks are unknown until a supported save is read. No sections are revealed."}</p>}
    {rooms.length === 0 && <p role="status">No scenes match the current map coverage and room filters.</p>}
    {!progress?.visitedScenesKnown && <p role="status">Visited rooms are unknown until a supported save supplies scene records.</p>}
    <div className="room-atlas-layout">
      <WorldMap
        key={snapshot?.generation ?? 0}
        rooms={rooms}
        target={target}
        progress={progress}
        filters={{ spoilers, status, acts, query, showCollected: preferences.mapShowCollected }}
        categories={preferences.mapCategories}
        showBounds={showBounds}
        pieces={pieces}
        toolbar={toolbar}
        palette={palette}
      />
    </div>
  </section>;
}
