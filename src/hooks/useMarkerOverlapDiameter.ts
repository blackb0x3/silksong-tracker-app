import { useLayoutEffect, useState, type RefObject } from "react";
import { mapMarkerSize } from "../lib/mapMarkerSize";

/** Use the same actual SVG scale as marker sizing, including letterboxing.
 * Without a measurable transform, still group exact duplicate coordinates. */
export function useMarkerOverlapDiameter(layer: RefObject<SVGGElement | null>) {
  const [diameter, setDiameter] = useState(0);
  useLayoutEffect(() => {
    const canvas = layer.current?.ownerSVGElement;
    if (!canvas) return;
    const update = () => {
      const matrix = canvas.getScreenCTM?.();
      const scale = matrix ? Math.hypot(matrix.a, matrix.b) : 0;
      const size = mapMarkerSize(scale);
      setDiameter(size ? 2 * size.hitRadius : 0);
    };
    update();
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    resize?.observe(canvas);
    const changes = new MutationObserver(update);
    changes.observe(canvas, { attributes: true, attributeFilter: ["viewBox", "style"] });
    window.addEventListener("resize", update);
    canvas.ownerDocument.addEventListener("fullscreenchange", update);
    return () => {
      resize?.disconnect();
      changes.disconnect();
      window.removeEventListener("resize", update);
      canvas.ownerDocument.removeEventListener("fullscreenchange", update);
    };
  }, [layer]);
  return diameter;
}
