import { HeaderActions } from "./PageHeader";
import { TrackedModeIdentity } from "./TrackedModeIdentity";
import { MapViewportContext } from "../lib/mapViewportContext";
import { useMapMarkerSize } from "../hooks/useMapMarkerSize";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { fitRoom, zoomViewport, type AtlasRoom, type Viewport } from "../lib/roomAtlas";

export function MapViewport({ extent, label, view, setView, children, onReset, overlay, toolbar, palette, tools }: {
  extent: AtlasRoom; label: string; view: Viewport; setView: (next: Viewport | ((current: Viewport) => Viewport)) => void;
  children: ReactNode; overlay?: ReactNode; toolbar?: ReactNode; palette?: ReactNode; tools?: ReactNode; onReset?: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<SVGSVGElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [canvasHeight, setCanvasHeight] = useState<number | undefined>(undefined);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  useMapMarkerSize(canvas, view.width, view.height, canvasHeight, fullscreen);
  const viewport = useMemo(() => ({ canvas, stage, view, fullscreen }), [view, fullscreen]);
  useLayoutEffect(() => {
    const element = panel.current;
    if (!element) return;
    const measure = () => {
      const measuredDock = Number.parseFloat(getComputedStyle(element).getPropertyValue("--app-dock-height"));
      const dock = Number.isFinite(measuredDock) ? measuredDock : 112;
      const shell = element.closest(".app-shell");
      const padding = shell ? Number.parseFloat(getComputedStyle(shell).paddingBottom) : NaN;
      const reserve = Number.isFinite(padding) ? padding : dock + 16;
      const top = (canvas.current?.getBoundingClientRect().top ?? element.getBoundingClientRect().top) + window.scrollY;
      const toolsHeight = element.querySelector(".atlas-map-tools")?.getBoundingClientRect().height ?? 0;
      const height = Math.max(280, window.innerHeight - top - toolsHeight - reserve - 2);
      setCanvasHeight(previous => previous === height ? previous : height);
    };
    measure();
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    resize?.observe(element);
    const shell = element.closest(".app-shell");
    const header = shell?.querySelector(".page-header");
    if (header) resize?.observe(header);
    const toolsElement = element.querySelector(".atlas-map-tools");
    if (toolsElement) resize?.observe(toolsElement);
    if (shell) resize?.observe(shell);
    const changes = new MutationObserver(measure);
    if (shell) changes.observe(shell, { attributes: true, attributeFilter: ["style"] });
    window.addEventListener("resize", measure);
    return () => { resize?.disconnect(); changes.disconnect(); window.removeEventListener("resize", measure); };
  }, [fullscreen]);
  const [fullscreenPending, setFullscreenPending] = useState(false);
  const fullscreenRequest = useRef(false);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);
  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const owner = element.ownerDocument;
    const synchronize = () => setFullscreen(owner.fullscreenElement === element);
    owner.addEventListener("fullscreenchange", synchronize);
    return () => owner.removeEventListener("fullscreenchange", synchronize);
  }, []);
  const toggleFullscreen = async () => {
    const element = panel.current;
    if (!element || fullscreenRequest.current) return;
    const owner = element.ownerDocument;
    const exiting = owner.fullscreenElement === element;
    setFullscreenError(null);
    if (exiting ? !owner.exitFullscreen : !element.requestFullscreen) {
      setFullscreenError("Fullscreen is unavailable in this window.");
      return;
    }
    fullscreenRequest.current = true;
    setFullscreenPending(true);
    try {
      if (exiting) await owner.exitFullscreen();
      else await element.requestFullscreen();
    } catch {
      setFullscreenError("Could not change fullscreen mode. Try again.");
    } finally {
      setFullscreen(owner.fullscreenElement === element);
      fullscreenRequest.current = false;
      setFullscreenPending(false);
    }
  };
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.deltaY !== 0) setView(current => zoomViewport(current, event.deltaY > 0 ? 1.1 : 1 / 1.1, extent));
    };
    // React's delegated wheel listener is passive; cancel scrolling only on this map.
    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, [extent, setView]);
  const zoom = (factor: number) => setView(current => zoomViewport(current, factor, extent));
  const pan = (x: number, y: number) => setView(current => ({ ...current, x: Math.max(-1000000, Math.min(1000000, current.x + current.width * x)), y: Math.max(-1000000, Math.min(1000000, current.y + current.height * y)) }));
  const reset = () => onReset ? onReset() : setView(fitRoom(extent));
  const controls = <div className="atlas-toolbar instrument-toolbar">{fullscreen && <TrackedModeIdentity compact />}{toolbar}<div className="room-controls atlas-view-controls" aria-label="Map view controls">
      <button onClick={() => zoom(.8)} aria-label="Zoom in">+</button><button onClick={() => zoom(1.25)} aria-label="Zoom out">−</button>
      <button onClick={reset}>Fit / reset</button>
      <button onClick={() => pan(-.1, 0)} aria-label="Pan left">←</button><button onClick={() => pan(.1, 0)} aria-label="Pan right">→</button>
      <button onClick={() => pan(0, -.1)} aria-label="Pan up">↑</button><button onClick={() => pan(0, .1)} aria-label="Pan down">↓</button>
      <button aria-pressed={fullscreen} disabled={fullscreenPending} onClick={() => { void toggleFullscreen(); }}>{fullscreen ? "Exit fullscreen" : "Fullscreen"}</button>
    </div></div>;
  return <div ref={panel} className="map-viewport-panel">
    {fullscreen ? controls : <HeaderActions inlineFallback>{controls}</HeaderActions>}
    {fullscreenError && <p role="status">{fullscreenError}</p>}
    <div ref={stage} className="atlas-map-stage">
    <svg ref={canvas} className="room-canvas" style={{ height: fullscreen ? "100%" : canvasHeight }} viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} tabIndex={0} role="group" aria-label={label}
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return;
        const actions: Record<string, () => void> = { ArrowLeft: () => pan(-.1, 0), ArrowRight: () => pan(.1, 0), ArrowUp: () => pan(0, -.1), ArrowDown: () => pan(0, .1), "+": () => zoom(.8), "=": () => zoom(.8), "-": () => zoom(1.25), Home: reset };
        const action = actions[event.key]; if (action) { event.preventDefault(); action(); }
      }}
      onPointerDown={event => { if (event.button !== 0 || (event.target instanceof Element && event.target.closest('[role="button"]'))) return; drag.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={event => {
        if (!drag.current) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const scale = Math.min(rect.width / view.width, rect.height / view.height);
        const dx = event.clientX - drag.current.x, dy = event.clientY - drag.current.y;
        if (scale > 0) setView(current => ({ ...current, x: Math.max(-1000000, Math.min(1000000, current.x - dx / scale)), y: Math.max(-1000000, Math.min(1000000, current.y - dy / scale)) }));
        drag.current = { x: event.clientX, y: event.clientY };
      }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
      {children}
    </svg>
    {palette}
    <MapViewportContext value={viewport}>{overlay}</MapViewportContext>
    </div>
    {tools && <div className="atlas-map-tools">{tools}</div>}
  </div>;
}
