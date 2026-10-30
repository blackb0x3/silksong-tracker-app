import { getUiPreferences, setUiPreferences, type UiPreferences } from "./ipc";
const defaults: UiPreferences = { version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: false, mapViewport: null, mapVisitedOnly: false, mapUnlockedOnly: false, mapShowCollected: true, mapCategories: [] };
export function createUiPreferenceStore() {
  let state = { value: defaults, error: false, loaded: false };
  let initialized = false;
  let edited = false;
  let writes = Promise.resolve();
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach(listener => listener());
  return {
    getSnapshot: () => state,
    flush: () => writes,
    reset: () => { edited = true; state = { value: defaults, error: false, loaded: true }; emit(); },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (!initialized) {
        initialized = true;
        void getUiPreferences().then(value => {
          state = { ...state, value: edited ? state.value : value, loaded: true }; emit();
        }).catch(() => { state = { ...state, error: true, loaded: true }; emit(); });
      }
      return () => { listeners.delete(listener); };
    },
    update: (change: Partial<UiPreferences>) => {
      edited = true;
      const value = { ...state.value, ...change };
      state = { ...state, value }; emit();
      writes = writes.then(async () => {
        try { await setUiPreferences(value); state = { ...state, error: false }; }
        catch { state = { ...state, error: true }; }
        emit();
      });
    },
  };
}
export const uiPreferenceStore = createUiPreferenceStore();
