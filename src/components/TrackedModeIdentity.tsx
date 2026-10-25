import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { trackedMode } from "../lib/trackedMode";

/** Visible text supplements the palette, including forced-colour and fullscreen views. */
export function TrackedModeIdentity({ compact = false }: { compact?: boolean }) {
  const { snapshot, unavailable } = useTrackingSnapshot();
  const identity = trackedMode(snapshot, unavailable);
  return <p className={`tracked-mode-identity${compact ? " tracked-mode-compact" : ""}`} aria-label="Tracked save mode">
    <strong>{identity.label}</strong>
    <span>{identity.context}{identity.slot !== null && ` · Slot ${identity.slot}`}</span>
  </p>;
}
