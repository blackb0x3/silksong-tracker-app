import { expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { getUiPreferences, setUiPreferences, uiPreferencesSchema } from "../lib/ipc";
import { createUiPreferenceStore } from "../lib/uiPreferences";
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const initial = { version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: false, mapVisitedOnly: false, mapCategories: [] };
it("validates both preference IPC directions and malformed payloads", async () => {
  vi.mocked(invoke).mockResolvedValue(initial);
  expect(await getUiPreferences()).toEqual(initial);
  expect(await setUiPreferences(uiPreferencesSchema.parse(initial))).toEqual(initial);
  for (const value of [{ ...initial, version: 2 }, { ...initial, acts: ["1", "1"] }, { ...initial, spoilers: "yes" }, { ...initial, status: "missing" }, { ...initial, mapCategories: ["../file"] }]) expect(uiPreferencesSchema.safeParse(value).success).toBe(false);
  vi.mocked(invoke).mockResolvedValue({ ...initial, extra: true });
  await expect(getUiPreferences()).rejects.toThrow();
});
it("keeps user edits during hydration and serializes writes", async () => {
  let resolveRead: ((value: unknown) => void) | undefined;
  const saved: unknown[] = [];
  vi.mocked(invoke).mockImplementation((command, args) => command === "get_ui_preferences" ? new Promise(resolve => { resolveRead = resolve; }) : Promise.resolve(saved.push(args)));
  const store = createUiPreferenceStore(); const unsubscribe = store.subscribe(() => {});
  store.update({ spoilers: true });
  resolveRead?.(initial);
  await Promise.resolve(); await Promise.resolve();
  expect(store.getSnapshot().value.spoilers).toBe(true);
  store.update({ status: "no" });
  await vi.waitFor(() => expect(saved).toHaveLength(2));
  expect(store.getSnapshot().value.status).toBe("no");
  unsubscribe();
});
