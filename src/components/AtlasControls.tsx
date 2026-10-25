import type { ReactNode } from "react";

/** Map controls stay inside its fullscreen container, outside the SVG input surface. */
export function AtlasControls({ children }: { children: ReactNode }) {
  return <div className="atlas-primary-controls">{children}</div>;
}
export function AtlasPalette({ children }: { children: ReactNode }) {
  return <details className="atlas-floating-palette" open>
    <summary>Map palette <span aria-hidden="true">⌄</span></summary>
    <div className="atlas-palette-content">{children}</div>
  </details>;
}
