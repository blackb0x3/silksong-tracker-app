import { useSyncExternalStore } from "react";
const query = "(min-width: 1100px)";
const subscribe = (listener: () => void) => {
  const media = window.matchMedia?.(query);
  media?.addEventListener("change", listener);
  return () => media?.removeEventListener("change", listener);
};
const getSnapshot = () => window.matchMedia?.(query).matches ?? false;
/** Keep one detail tree mounted: embedded desktop inspector, native modal when constrained. */
export function useWideInspector() { return useSyncExternalStore(subscribe, getSnapshot, () => false); }
