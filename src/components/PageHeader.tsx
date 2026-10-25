import { useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { HeaderActionsContext } from "../lib/headerActions";

/** Active tabs place their local controls at the top of the shared shell. */
export function HeaderActions({ children, inlineFallback = false }: { children: ReactNode; inlineFallback?: boolean }) {
  const host = useContext(HeaderActionsContext);
  return host ? createPortal(children, host) : inlineFallback ? children : null;
}

export function PageHeader({ title, actionsRef }: {
  title: string; actionsRef: (node: HTMLDivElement | null) => void;
}) {
  return <header className="page-header">
    <h1 id="app-page-title" className="sr-only">{title}</h1>
    <div className="page-header-actions" ref={actionsRef} />
  </header>;
}
