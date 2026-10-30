import { useLayoutEffect, useId, useRef, type ReactNode } from "react";
import "../Details.css";
import { useInteractionAnimation } from "../hooks/useInteractionAnimation";

/** Nonmodal detail surface. It deliberately has no focus trap or modal semantics. */
export function DetailsPanel({ title, closeLabel, close, children }: {
  title: string; closeLabel: string; close: () => void; children: ReactNode;
}) {
  const panel = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const element = panel.current;
    const opener = document.activeElement;
    heading.current?.focus({ preventScroll: true });
    return () => {
      // Restore only when this panel still owns focus. A filter or save update
      // must not steal focus back from a search/control the user has moved to.
      if (!element?.contains(document.activeElement)) return;
      if ((opener instanceof HTMLElement || opener instanceof SVGElement) && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  useInteractionAnimation(panel, "open", "preview");
  return <section ref={panel} className="detail-panel instrument-panel" aria-labelledby={titleId} onKeyDown={event => {
    if (event.target instanceof Element && event.target.closest("dialog")) return;
    if (event.key === "Escape") { event.stopPropagation(); close(); }
  }}>
    <div className="detail-panel-heading"><h3 id={titleId} ref={heading} tabIndex={-1}>{title}</h3><button onClick={close} aria-label={closeLabel}>×</button></div>
    {children}
  </section>;
}
