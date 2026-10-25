import { discoverSaves, type SaveDiscovery } from "./ipc";

/** One in-flight scan shared by the selection UI and initial readiness. */
export function createSaveDiscoveryStore(read = discoverSaves) {
  let state: { result: SaveDiscovery | null; settled: boolean; error: boolean } = { result: null, settled: false, error: false };
  let pending: Promise<void> | null = null;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach(listener => listener());
  const scan = () => {
    if (pending) return pending;
    pending = Promise.resolve().then(read).then(result => {
      state = { result, settled: true, error: false };
    }, () => { state = { ...state, settled: true, error: true }; }).finally(() => {
      pending = null; notify();
    });
    return pending;
  };
  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    ensure: () => state.settled ? Promise.resolve() : scan(),
    scan,
  };
}
export const saveDiscoveryStore = createSaveDiscoveryStore();
