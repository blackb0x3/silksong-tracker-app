import { expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { getUiPreferences, setUiPreferences, uiPreferencesSchema, openReference, referenceIdSchema } from "../lib/ipc";
import { createUiPreferenceStore } from "../lib/uiPreferences";
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const initial = { version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: false, mapViewport: null, mapVisitedOnly: false, mapUnlockedOnly: false, mapShowCollected: true, mapCategories: [] };
it("validates both preference IPC directions and malformed payloads", async () => {
  vi.mocked(invoke).mockResolvedValue(initial);
  expect(await getUiPreferences()).toEqual(initial);
  expect(await setUiPreferences(uiPreferencesSchema.parse(initial))).toEqual(initial);
  for (const value of [{ ...initial, version: 2 }, { ...initial, acts: ["1", "1"] }, { ...initial, spoilers: "yes" }, { ...initial, mapShowCollected: "false" }, { ...initial, mapShowCollected: null }, { ...initial, status: "missing" }, { ...initial, mapCategories: ["../file"] }]) expect(uiPreferencesSchema.safeParse(value).success).toBe(false);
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
it("bounds saved viewport", () => {
  expect(uiPreferencesSchema.safeParse({ ...initial, mapViewport: { sceneId: "Tut_02", x: 0, y: 0, width: 120, height: 50 } }).success).toBe(true);
  for (const width of [0, -1, Infinity, 1000001]) expect(uiPreferencesSchema.safeParse({ ...initial, mapViewport: { sceneId: "Tut_02", x: 0, y: 0, width, height: 50 } }).success).toBe(false);
});

it("opens only symbolic reference IDs and validates the response", async () => {
  vi.mocked(invoke).mockResolvedValue(null);
  await expect(openReference("wiki")).resolves.toBeUndefined();
  expect(invoke).toHaveBeenCalledWith("open_reference", { id: "wiki" });
  expect(referenceIdSchema.safeParse("https://example.com").success).toBe(false);
  vi.mocked(invoke).mockResolvedValue("opened");
  await expect(openReference("wiki")).rejects.toThrow();
});


it("defaults legacy preferences to showing collected items and restores an explicit hidden choice", async () => {
  const legacy = { ...initial, mapShowCollected: undefined };
  expect(uiPreferencesSchema.parse(legacy).mapShowCollected).toBe(true);
  vi.mocked(invoke).mockResolvedValue({ ...initial, mapShowCollected: false });
  expect((await getUiPreferences()).mapShowCollected).toBe(false);
  const saved = await setUiPreferences(uiPreferencesSchema.parse({ ...initial, mapShowCollected: false }));
  expect(saved.mapShowCollected).toBe(false);
  expect(invoke).toHaveBeenLastCalledWith("set_ui_preferences", { value: saved });
  const store = createUiPreferenceStore();
  const unsubscribe = store.subscribe(() => {});
  await vi.waitFor(() => expect(store.getSnapshot().loaded).toBe(true));
  expect(store.getSnapshot().value.mapShowCollected).toBe(false);
  store.reset();
  expect(store.getSnapshot().value.mapShowCollected).toBe(true);
  unsubscribe();
});
