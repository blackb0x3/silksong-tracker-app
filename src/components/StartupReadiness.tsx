import { useEffect, useSyncExternalStore } from "react";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { useUiPreferences } from "../hooks/useUiPreferences";
import { saveDiscoveryStore } from "../lib/saveDiscoveryStore";
import { initialReadiness, type StartupState } from "../lib/startupReadiness";

/** Mounted only by the initial bootstrap; never owns another polling loop. */
export function StartupReadiness({ report }: { report: (state: StartupState) => void }) {
  const preferences = useUiPreferences();
  const { snapshot, unavailable } = useTrackingSnapshot();
  const discovery = useSyncExternalStore(saveDiscoveryStore.subscribe, saveDiscoveryStore.getSnapshot);
  const { status, phase } = initialReadiness({ preferences, snapshot, unavailable, discovery });
  useEffect(() => {
    if (snapshot && !snapshot.selection && !unavailable) void saveDiscoveryStore.ensure();
  }, [snapshot, unavailable]);
  useEffect(() => {
    if (status === "pending") { report({ status, phase }); return; }
    // Wait through React's layout/portal/dock updates and a paint opportunity.
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => report({ status, phase })); });
    return () => cancelAnimationFrame(frame);
  }, [status, phase, report]);
  return null;
}
