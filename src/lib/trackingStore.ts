import { getTrackingSnapshot } from "./ipc";
import type { TrackingSnapshot } from "./ipc";

/** Polls full snapshots: every successful response also repairs missed revisions. */
export function createTrackingStore(read = getTrackingSnapshot, intervalMs = 1000) {
  let current: TrackingSnapshot | null = null;
  let failure = false;
  let epoch = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const notify = () => { for (const listener of listeners) listener(); };
  const accept = (next: TrackingSnapshot) => {
    if (current && (next.generation < current.generation || next.revision <= current.revision)) return;
    current = next;
    notify();
  };
  const poll = async (run: number) => {
    try {
      const next = await read();
      if (run !== epoch) return;
      if (failure) { failure = false; notify(); }
      accept(next);
    } catch {
      if (run !== epoch) return;
      if (!failure) { failure = true; notify(); }
    } finally {
      if (run === epoch && listeners.size > 0) timer = setTimeout(() => { void poll(run); }, intervalMs);
    }
  };
  return {
    getSnapshot: () => current,
    hasFailure: () => failure,
    accept,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (listeners.size === 1) { epoch++; void poll(epoch); }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) { epoch++; clearTimeout(timer); }
      };
    },
  };
}
export const trackingStore = createTrackingStore();
