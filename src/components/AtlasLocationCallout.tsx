import { useContext, useLayoutEffect, useRef, useState } from "react";
import { MapViewportContext } from "../lib/mapViewportContext";
import { placeAtlasCallout } from "../lib/atlasCallout";
import { useAppNavigation } from "../lib/appNavigation";
import type { AtlasMarker } from "../lib/roomAtlas";
import type { SavedProgress } from "../lib/ipc";
import { LocationDetails } from "./LocationDetails";
import { markerChoiceDetails } from "../lib/atlasMarkerGroups";
import { AtlasLocationSummary } from "./AtlasLocationSummary";
import { AtlasLocationChoices } from "./AtlasLocationChoices";
import { useInteractionAnimation } from "../hooks/useInteractionAnimation";
import { DetailsPanel } from "./DetailsPanel";

export function AtlasLocationCallout({ marker, point, progress, close, alternatives = [], selectAlternative }: {
  marker: AtlasMarker; point: { x: number; y: number }; progress: SavedProgress | null;
  close: () => void;
  alternatives?: AtlasMarker[]; selectAlternative?: ((id: string) => void) | undefined;
}) {
  const viewport = useContext(MapViewportContext);
  const navigation = useAppNavigation();
  const surface = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 12, y: 12 });
  const [expanded, setExpanded] = useState(false);
  const summary = useRef<HTMLDivElement>(null);
  const [choiceRevision, setChoiceRevision] = useState<number | null>(null);
  useInteractionAnimation(summary, choiceRevision, "selection");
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
  return <div ref={surface} className="atlas-location-callout" style={{ left: position.x, top: position.y }}>
    <DetailsPanel title={alternatives.length > 1 ? `Overlapping locations (${alternatives.length})` : marker.label} closeLabel="Close location preview" close={close}>
      {alternatives.length > 1 && <>
        <AtlasLocationChoices markers={alternatives} selectedId={marker.id} progress={progress} select={id => {
          setExpanded(false);
          if (id !== marker.id) setChoiceRevision(revision => (revision ?? 0) + 1);
          selectAlternative?.(id);
        }} />
        <h4 className="atlas-selected-location"><span>Selected location</span>{markerChoiceDetails(marker).title}</h4>
      </>}
      <div ref={summary}><AtlasLocationSummary marker={marker} progress={progress} /></div>
      <div className="atlas-callout-actions">
        <button onClick={() => setExpanded(true)}>Full details</button>
        {marker.itemId && navigation && <button onClick={() => { close(); navigation.showProgress(marker.itemId!); }}>View in Progress</button>}
      </div>
    </DetailsPanel>
    {expanded && <LocationDetails marker={marker} progress={progress} close={() => setExpanded(false)} />}
  </div>;
}
