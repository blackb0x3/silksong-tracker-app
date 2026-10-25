import { createContext, type RefObject } from "react";
import type { Viewport } from "./roomAtlas";

/** Overlay consumers read the actual SVG transform, including aspect-ratio letterboxing. */
export const MapViewportContext = createContext<{
  canvas: RefObject<SVGSVGElement | null>;
  stage: RefObject<HTMLDivElement | null>;
  view: Viewport;
  fullscreen: boolean;
} | null>(null);
