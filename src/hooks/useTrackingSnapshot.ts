import { useSyncExternalStore } from "react";
import { trackingStore } from "../lib/trackingStore";

export function useTrackingSnapshot() {
  const snapshot = useSyncExternalStore(trackingStore.subscribe, trackingStore.getSnapshot);
  const unavailable = useSyncExternalStore(trackingStore.subscribe, trackingStore.hasFailure);
  return { snapshot, unavailable };
}
