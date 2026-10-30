import "../Details.css";
import { useInteractionAnimation } from "../hooks/useInteractionAnimation";
import { useLayoutEffect, useId, useRef, type ReactNode } from "react";

/** Native modal supplies focus containment and the top layer, including fullscreen. */
export function DetailsDialog({ title, closeLabel, close, children }: {
  title: string; closeLabel: string; close: () => void; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const node = dialog.current;
    const previous = document.activeElement;
    node?.showModal();
    return () => {
      node?.close();
      if ((previous instanceof HTMLElement || previous instanceof SVGElement) && previous.isConnected) previous.focus();
    };
  }, []);
  useInteractionAnimation(dialog, "open", "dialog");
  return <dialog ref={dialog} className="item-dialog" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); close(); }}
    onKeyDown={event => {
      if (event.key !== "Tab") return;
      const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])',
      )].filter(element => element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first?.focus();
      }
    }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <button className="dialog-close" onClick={close} aria-label={closeLabel}>×</button>
    <h2 id={titleId}>{title}</h2>
    {children}
  </dialog>;
}
