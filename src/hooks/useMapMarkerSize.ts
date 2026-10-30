import { useLayoutEffect, type RefObject } from "react";
import { mapMarkerSize } from "../lib/mapMarkerSize";

/** SVG viewBox aspect-ratio fitting can letterbox on either axis. Measure its
 * actual screen transform rather than assuming width determines the scale.
 * Updating inherited properties keeps memoized marker subtrees untouched. */
function synchronize(element: SVGSVGElement) {
  const matrix = element.getScreenCTM?.();
  if (!matrix) return;
  const size = mapMarkerSize(Math.hypot(matrix.a, matrix.b));
  if (!size) return;
  for (const [property, units] of [
    ["--atlas-marker-radius", size.radius],
    ["--atlas-marker-hit-radius", size.hitRadius],
    ["--atlas-marker-font-size", size.fontSize],
  ] as const) {
    const value = `${units}px`;
    if (element.style.getPropertyValue(property) !== value) element.style.setProperty(property, value);
  }
}

export function useMapMarkerSize(canvas: RefObject<SVGSVGElement | null>, width: number, height: number, canvasHeight: number | undefined, fullscreen: boolean) {
  useLayoutEffect(() => {
    if (canvas.current) synchronize(canvas.current);
  }, [canvas, width, height, canvasHeight, fullscreen]);

  useLayoutEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const update = () => synchronize(element);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(element);
    window.addEventListener("resize", update);
    element.ownerDocument.addEventListener("fullscreenchange", update);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", update);
      element.ownerDocument.removeEventListener("fullscreenchange", update);
    };
  }, [canvas]);
}
