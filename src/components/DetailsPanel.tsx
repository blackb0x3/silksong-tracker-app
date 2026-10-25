import { useEffect, useId, useRef, type ReactNode } from "react";
import "../Details.css";

/** Nonmodal detail surface. It deliberately has no focus trap or modal semantics. */
export function DetailsPanel({ title, closeLabel, close, children }: {
  title: string; closeLabel: string; close: () => void; children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  useEffect(() => {
    const opener = document.activeElement;
    heading.current?.focus({ preventScroll: true });
    return () => {
      if ((opener instanceof HTMLElement || opener instanceof SVGElement) && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return <section className="detail-panel instrument-panel" aria-labelledby={titleId} onKeyDown={event => {
    if (event.target instanceof Element && event.target.closest("dialog")) return;
    if (event.key === "Escape") { event.stopPropagation(); close(); }
  }}>
    <div className="detail-panel-heading"><h3 id={titleId} ref={heading} tabIndex={-1}>{title}</h3><button onClick={close} aria-label={closeLabel}>×</button></div>
    {children}
  </section>;
}
