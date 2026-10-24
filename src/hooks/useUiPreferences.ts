import { useSyncExternalStore } from "react";
import { uiPreferenceStore } from "../lib/uiPreferences";
export function useUiPreferences() {
  return { ...useSyncExternalStore(uiPreferenceStore.subscribe, uiPreferenceStore.getSnapshot), update: uiPreferenceStore.update };
}
