import { ItemDetails } from "./ItemDetails";
import { useEffect, useRef, useState } from "react";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { fitRoom, inBounds, markerState, roomAtlas, visibleMarker, visitedState, zoomViewport, type AtlasRoom } from "../lib/roomAtlas";
import "../RoomMap.css";
import { useUiPreferences } from "../hooks/useUiPreferences";
import { catalog } from "../lib/catalog";

function RoomCanvas({ room, spoilers, status, acts }: { room: AtlasRoom; spoilers: boolean; status: string; acts: string[] }) {
  const { snapshot } = useTrackingSnapshot();
  const progress = snapshot?.progress ?? null;
  const { value: preferences, update, loaded } = useUiPreferences();
  const [view, setView] = useState(() => preferences.mapViewport?.sceneId === room.id ? preferences.mapViewport : fitRoom(room));
  useEffect(() => {
    if (!loaded) return;
    const previous = preferences.mapViewport;
    if (previous?.sceneId === room.id && previous.x === view.x && previous.y === view.y && previous.width === view.width && previous.height === view.height) return;
    const timer = setTimeout(() => update({ mapViewport: { ...view, sceneId: room.id } }), 350);
    return () => clearTimeout(timer);
  }, [view, room.id, preferences.mapViewport, update, loaded]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const detailsEntry = catalog.entries.find(entry => entry.id === detailsId);
  const [fullscreenError, setFullscreenError] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const records = roomAtlas.locations.filter(marker => marker.sceneId === room.id);
  const markers = records.filter(marker => inBounds(marker, room) && (!preferences.mapCategories.length || preferences.mapCategories.includes(marker.itemId ? catalog.entries.find(entry => entry.id === marker.itemId)?.categoryId ?? "category.unknown" : "category.unknown")) && visibleMarker(marker, progress, { spoilers, status, acts, query: "" }));
  const selected = markers.find(marker => marker.id === selectedId);
  const zoom = (factor: number) => setView(current => zoomViewport(current, factor, room));
  const pan = (x: number, y: number) => setView(current => ({ ...current, x: Math.max(-1000000, Math.min(1000000, current.x + current.width * x)), y: Math.max(-1000000, Math.min(1000000, current.y + current.height * y)) }));
  return <div ref={panel} className="room-canvas-panel">
    <h3>{room.id}</h3><p>Scene bounds: {room.width} × {room.height}. Visit record: {visitedState(room.id, progress) === "yes" ? "Visited" : visitedState(room.id, progress) === "no" ? "Not recorded as visited" : "Unknown"}.</p>
    <div className="room-controls"><button onClick={() => zoom(.8)} aria-label="Zoom in">+</button><button onClick={() => zoom(1.25)} aria-label="Zoom out">−</button><button onClick={() => setView(fitRoom(room))}>Fit / reset</button><button onClick={() => pan(-.1, 0)} aria-label="Pan left">←</button><button onClick={() => pan(.1, 0)} aria-label="Pan right">→</button><button onClick={() => pan(0, -.1)} aria-label="Pan up">↑</button><button onClick={() => pan(0, .1)} aria-label="Pan down">↓</button><button onClick={() => { const result = panel.current?.requestFullscreen?.(); if (result) void result.catch(() => setFullscreenError(true)); else setFullscreenError(true); }}>Fullscreen</button></div>
    {fullscreenError && <p role="status">Fullscreen is unavailable in this window.</p>}
    <svg className="room-canvas" viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} tabIndex={0} role="group" aria-label={`${room.id} scene coordinate diagram`} onWheel={event => { event.preventDefault(); zoom(event.deltaY > 0 ? 1.1 : 1 / 1.1); }} onKeyDown={event => {
      const action: Record<string, () => void> = { ArrowLeft: () => pan(-.1, 0), ArrowRight: () => pan(.1, 0), ArrowUp: () => pan(0, -.1), ArrowDown: () => pan(0, .1), "+": () => zoom(.8), "=": () => zoom(.8), "-": () => zoom(1.25), Home: () => setView(fitRoom(room)) };
      const perform = action[event.key]; if (perform) { event.preventDefault(); perform(); }
    }} onPointerDown={event => { if (event.button !== 0 || (event.target instanceof Element && !!event.target.closest('[role="button"]'))) return; drag.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={event => { if (!drag.current) return; const rect = event.currentTarget.getBoundingClientRect(); const pixelsPerUnit = Math.min(rect.width / view.width, rect.height / view.height); const dx = event.clientX - drag.current.x; const dy = event.clientY - drag.current.y; if (pixelsPerUnit > 0) setView(current => ({ ...current, x: Math.max(-1000000, Math.min(1000000, current.x - dx / pixelsPerUnit)), y: Math.max(-1000000, Math.min(1000000, current.y - dy / pixelsPerUnit)) })); drag.current = { x: event.clientX, y: event.clientY }; }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <rect x={0} y={0} width={room.width} height={room.height} className="scene-bounds" />
      {markers.map(marker => <g key={marker.id} role="button" tabIndex={0} aria-label={`${marker.label}: ${markerState(marker, progress)}`} onClick={() => setSelectedId(marker.id)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedId(marker.id); } }}><circle cx={marker.x} cy={room.height - marker.y} r={Math.max(view.width, view.height) / 80} className={`room-marker state-${markerState(marker, progress)}`} /><text x={marker.x} y={room.height - marker.y} textAnchor="middle" dominantBaseline="central" fontSize={Math.max(view.width, view.height) / 85} className="marker-glyph">{markerState(marker, progress) === "yes" ? "✓" : markerState(marker, progress) === "no" ? "◇" : "?"}</text><title>{marker.label}</title></g>)}
    </svg>
    <p className="muted">Rectangle shows scene bounds, not platforms or room outlines. Drag the background to pan; use arrow keys, +/− and Home. Coordinates use the game’s upward Y axis.</p>
    <p>{markers.length} visible markers. {records.filter(marker => !inBounds(marker, room)).length > 0 && "An upstream coordinate outside the recorded scene bounds is omitted."}</p>
    {detailsEntry && <ItemDetails entry={detailsEntry} progress={progress} close={() => setDetailsId(null)} />}
    {selected && <section aria-label="Location details"><h4>{selected.label}</h4><p>Scene: <code>{selected.sceneId}</code> · X {selected.x}, Y {selected.y}</p><p>{selected.itemId ? `Linked item state: ${markerState(selected, progress)}. This does not establish the exact pickup occurrence.` : "Unlinked location: collection state unknown."}</p>{selected.itemId && <button onClick={() => setDetailsId(selected.itemId)}>Open item details</button>}</section>}
    {markers.length > 0 && <details><summary>Accessible marker list</summary><ul>{markers.map(marker => <li key={marker.id}><button onClick={() => setSelectedId(marker.id)}>{marker.label}</button></li>)}</ul></details>}
  </div>;
}

export function RoomMap({ target = null }: { target?: { sceneId: string; itemId: string } | null }) {
  const { snapshot } = useTrackingSnapshot();
  const progress = snapshot?.progress ?? null;
  const [query, setQuery] = useState("");
  const { value: preferences, update } = useUiPreferences();
  const { mapVisitedOnly: visitedOnly, spoilers, status, acts } = preferences;
  const [selectedId, setSelectedId] = useState<string | null>(target?.sceneId ?? null);
  const rooms = roomAtlas.rooms.filter(room => (spoilers || visitedState(room.id, progress) === "yes") && (room.id.toLowerCase().includes(query.trim().toLowerCase()) || roomAtlas.locations.some(marker => marker.sceneId === room.id && visibleMarker(marker, progress, { spoilers, status, acts, query }))) && (!visitedOnly || visitedState(room.id, progress) === "yes"));
  const categories = [...catalog.categories, { id: "category.unknown", label: "Unlinked locations" }];
  const toggleCategory = (id: string) => {
    const current = preferences.mapCategories.length ? preferences.mapCategories.filter(value => value !== "category.none") : categories.map(category => category.id);
    const next = current.includes(id) ? current.filter(value => value !== id) : [...current, id];
    update({ mapCategories: next.length ? next : ["category.none"] });
  };
  const selected = rooms.find(room => room.id === (selectedId ?? preferences.mapViewport?.sceneId));
  return <section className="room-atlas"><h2>Room atlas</h2><p>Explore measured scene coordinates and linked collectibles. These are individual room schematics, not a geographical world map of Pharloom.</p><div className="room-controls"><label>Find scene or visible item<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label><label><input type="checkbox" checked={visitedOnly} onChange={event => update({ mapVisitedOnly: event.target.checked })} />Visited rooms only</label><label><input type="checkbox" checked={spoilers} onChange={event => update({ spoilers: event.target.checked })} />Reveal unvisited rooms and uncollected markers</label><label>Status<select value={status} onChange={event => update({ status: event.target.value === "yes" || event.target.value === "no" || event.target.value === "unknown" ? event.target.value : "all" })}><option value="all">All</option><option value="yes">Collected</option><option value="no">Missing</option><option value="unknown">Unknown</option></select></label><fieldset><legend>Linked item acts</legend>{(["1", "2", "3"] as const).map(act => <label key={act}><input type="checkbox" checked={acts.includes(act)} onChange={event => update({ acts: event.target.checked ? [...acts, act] : acts.filter(value => value !== act) })} />{act}</label>)}</fieldset><details className="map-category-panel"><summary>Marker categories</summary><button onClick={() => update({ mapCategories: [] })}>Show all categories</button><button onClick={() => update({ mapCategories: ["category.none"] })}>Hide all categories</button>{categories.map(category => <label key={category.id}><input type="checkbox" checked={!preferences.mapCategories.length || preferences.mapCategories.includes(category.id)} onChange={() => toggleCategory(category.id)} />{category.label}</label>)}</details></div>
    {target && !rooms.some(room => room.id === target.sceneId) && <p role="status">The selected location is hidden by the current room filters.</p>}
    {rooms.length === 0 && <p role="status">No scenes or visible items match the current search and filters.</p>}
    {!spoilers && rooms.length === 0 && <p role="status">No visited rooms match. Enable the reveal option to browse unvisited scene names.</p>}
    {!progress?.visitedScenesKnown && <p role="status">Visited rooms are unknown until a supported save supplies scene records.</p>}
    <div className="room-atlas-layout"><nav className="room-list" aria-label="Scenes"><p>{rooms.length} scenes</p>{rooms.map(room => <button key={room.id} aria-pressed={selectedId === room.id} onClick={() => setSelectedId(room.id)}>{room.id}{visitedState(room.id, progress) === "yes" ? " ✓" : visitedState(room.id, progress) === "unknown" ? " ?" : ""}</button>)}</nav>{selected ? <RoomCanvas key={selected.id} room={selected} spoilers={spoilers} status={status} acts={acts} /> : <p>Select a scene to view its coordinate diagram. Scene IDs are retained where display names have not been established.</p>}</div>
  </section>;
}
