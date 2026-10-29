import { useContext, useLayoutEffect, useRef, useState } from "react";
import { MapViewportContext } from "../lib/mapViewportContext";
import { placeAtlasCallout } from "../lib/atlasCallout";
import { useAppNavigation } from "../lib/appNavigation";
import type { AtlasMarker } from "../lib/roomAtlas";
import type { SavedProgress } from "../lib/ipc";
import { LocationDetails, LocationDetailsContent } from "./LocationDetails";
import { markerChoiceLabel, markerStatusLabel } from "../lib/atlasMarkerGroups";
import { DetailsPanel } from "./DetailsPanel";

export function AtlasLocationCallout({ marker, point, progress, close, showScene, alternatives = [], selectAlternative }: {
  marker: AtlasMarker; point: { x: number; y: number }; progress: SavedProgress | null;
  close: () => void; showScene?: (() => void) | undefined;
  alternatives?: AtlasMarker[]; selectAlternative?: ((id: string) => void) | undefined;
}) {
  const viewport = useContext(MapViewportContext);
  const navigation = useAppNavigation();
  const surface = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 12, y: 12 });
  const [expanded, setExpanded] = useState(false);
  useLayoutEffect(() => {
    const canvas = viewport?.canvas.current;
    const stage = viewport?.stage.current;
    const node = surface.current;
    if (!canvas || !stage || !node) return;
    const place = () => {
      const bounds = stage.getBoundingClientRect();
      const transform = canvas.getScreenCTM?.();
      if (!transform || !bounds.width || !bounds.height) return;
      const anchor = { x: transform.a * point.x + transform.c * point.y + transform.e - bounds.left, y: transform.b * point.x + transform.d * point.y + transform.f - bounds.top };
      const palette = stage.querySelector('.atlas-floating-palette[open]')?.getBoundingClientRect();
      const next = placeAtlasCallout(anchor, { width: node.offsetWidth, height: node.offsetHeight }, bounds, palette ? { x: palette.left - bounds.left, y: palette.top - bounds.top, width: palette.width, height: palette.height } : undefined);
      setPosition(previous => previous.x === next.x && previous.y === next.y ? previous : next);
    };
    place();
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    resize?.observe(stage); resize?.observe(node);
    window.addEventListener("resize", place);
    document.addEventListener("fullscreenchange", place);
    const palette = stage.querySelector('.atlas-floating-palette');
    palette?.addEventListener("toggle", place);
    return () => { resize?.disconnect(); window.removeEventListener("resize", place); document.removeEventListener("fullscreenchange", place); palette?.removeEventListener("toggle", place); };
  }, [viewport, point.x, point.y]);
  const selectScene = showScene ? () => { close(); showScene(); } : undefined;
  return <div ref={surface} className="atlas-location-callout" style={{ left: position.x, top: position.y }}>
    <DetailsPanel title={marker.label} closeLabel="Close location preview" close={close}>
      {alternatives.length > 1 && <div className="atlas-location-choices">
        <p>Overlapping locations shown by your current filters. Choose a location:</p>
        <ul aria-label="Overlapping locations">{alternatives.map(choice => <li key={choice.id}>
          <button aria-pressed={choice.id === marker.id} onClick={() => {
            setExpanded(false);
            selectAlternative?.(choice.id);
          }}>{markerChoiceLabel(choice)} — {markerStatusLabel(choice, progress)}</button>
        </li>)}</ul>
      </div>}
      <LocationDetailsContent marker={marker} progress={progress} presentation="compact" />
      <div className="atlas-callout-actions">
        <button onClick={() => setExpanded(true)}>Full details</button>
        {marker.itemId && navigation && <button onClick={() => { close(); navigation.showProgress(marker.itemId!); }}>View in Progress</button>}
        {selectScene && <button onClick={selectScene}>Select scene</button>}
      </div>
    </DetailsPanel>
    {expanded && <LocationDetails marker={marker} progress={progress} close={() => setExpanded(false)} showScene={selectScene} />}
  </div>;
}
