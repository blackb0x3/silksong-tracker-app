import { useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { TrackedModeIdentity } from "./TrackedModeIdentity";
import { HeaderActionsContext } from "../lib/headerActions";

/** Active tabs can place their own controls beside the shared title. */
export function HeaderActions({ children, inlineFallback = false }: { children: ReactNode; inlineFallback?: boolean }) {
  const host = useContext(HeaderActionsContext);
  return host ? createPortal(children, host) : inlineFallback ? children : null;
}

export function PageHeader({ title, subtitle, actionsRef }: {
  title: string; subtitle: string; actionsRef: (node: HTMLDivElement | null) => void;
}) {
  return <header className="page-header">
    <div className="page-heading"><h1 id="app-page-title">{title}</h1><p className="eyebrow">{subtitle}</p><TrackedModeIdentity /></div>
    <div className="page-header-actions" ref={actionsRef} />
  </header>;
}
