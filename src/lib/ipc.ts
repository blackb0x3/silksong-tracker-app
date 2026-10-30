import { invoke } from "@tauri-apps/api/core";
import { z } from "zod";
import { contentIdSchema } from "./content";

export const appInfoSchema = z.strictObject({
  name: z.literal("silksong-tracker-app"),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
});
export type AppInfo = z.infer<typeof appInfoSchema>;

export const storedVariableNameSchema = z.string().regex(/^[a-zA-Z0-9_.-]{1,64}$/);
export const storedVariableValueSchema = z.string().max(1024);
export const storedVariableSchema = z.string().nullable();
export const mutationResultSchema = z.null();
export const ipcErrorSchema = z.enum([
  "invalid_name",
  "invalid_value",
  "keychain_unavailable",
]);
export type IpcErrorCode = z.infer<typeof ipcErrorSchema>;

export async function getAppInfo(): Promise<AppInfo> {
  return appInfoSchema.parse(await invoke<unknown>("app_info"));
}

export async function getStoredVariable(name: string): Promise<string | null> {
  const validName = storedVariableNameSchema.parse(name);
  return storedVariableSchema.parse(
    await invoke<unknown>("get_stored_variable", { name: validName }),
  );
}

export async function setStoredVariable(name: string, value: string): Promise<void> {
  const validName = storedVariableNameSchema.parse(name);
  const validValue = storedVariableValueSchema.parse(value);
  mutationResultSchema.parse(
    await invoke<unknown>("set_stored_variable", { name: validName, value: validValue }),
  );
}

export async function deleteStoredVariable(name: string): Promise<void> {
  const validName = storedVariableNameSchema.parse(name);
  mutationResultSchema.parse(
    await invoke<unknown>("delete_stored_variable", { name: validName }),
  );
}

export const saveSelectionSchema = z.strictObject({
  account: z.string().regex(/^[0-9]{1,20}$/),
  slot: z.number().int().min(1).max(4),
});
export type SaveSelection = z.infer<typeof saveSelectionSchema>;
export const factSchema = z.enum(["yes", "no", "unknown"]);
const optionalCount = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).nullable();
export const mapRevealSchema = z.strictObject({
  mappedSceneIds: z.array(z.string().min(1).max(128)).max(10000).nullable(),
  allRooms: z.boolean().nullable(), hasQuill: z.boolean().nullable(),
  values: z.record(z.string().min(1).max(128), z.union([z.boolean(), z.number().finite(), z.string().max(256)]))
    .refine(values => Object.keys(values).length <= 64),
});
export type MapReveal = z.infer<typeof mapRevealSchema>;
export const savedProgressSchema = z.strictObject({
  gameVersion: z.enum(["1.0.29315", "1.0.30000"]),
  summary: z.strictObject({
    completionPercentage: z.number().finite().nonnegative().nullable(),
    playTime: z.number().finite().nonnegative().nullable(),
    rosaries: optionalCount,
    shellShards: optionalCount,
    permadeathMode: optionalCount,
  }),
  mapReveal: mapRevealSchema.nullable().optional(),
  visitedScenesKnown: z.boolean(),
  visitedSceneIds: z.array(z.string().min(1).max(128)).max(10000),
  items: z.array(z.strictObject({ id: contentIdSchema, acquired: factSchema, quantity: optionalCount, discovered: factSchema.default("unknown"), active: factSchema.default("unknown") })).max(10000),
  rooms: z.array(z.strictObject({ id: contentIdSchema, visited: factSchema, mapOwned: factSchema, revealed: factSchema })).max(10000),
});
export type SavedProgress = z.infer<typeof savedProgressSchema>;
const observationSequence = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
export const recentItemsSchema = z.strictObject({
  ready: z.boolean(), segment: observationSequence, sequence: observationSequence,
  reset: z.boolean(), gap: z.boolean(), truncated: z.boolean(),
  rows: z.array(z.strictObject({
    itemId: contentIdSchema, batch: observationSequence.positive(),
    observedAt: z.number().int().nonnegative().max(8_640_000_000_000_000),
    evidence: z.enum(["changed_from_missing", "newly_observed"]), kind: z.enum(["item", "upgrade"]),
  })).max(100),
}).superRefine((feed, context) => {
  const ids = new Set<string>();
  let batch = 0;
  let batchTime: number | null = null;
  for (const row of feed.rows) {
    if (!feed.ready || row.batch < batch || row.batch > feed.sequence || ids.has(row.itemId) || (row.batch === batch && batchTime !== row.observedAt)) {
      context.addIssue({ code: "custom", message: "Invalid observation sequence" });
    }
    batch = row.batch; batchTime = row.observedAt; ids.add(row.itemId);
  }
  if ((!feed.ready && (feed.segment !== 0 || feed.sequence !== 0 || feed.reset || feed.gap || feed.truncated)) || (feed.ready && feed.segment === 0)) {
    context.addIssue({ code: "custom", message: "Invalid observation baseline" });
  }
});
export type RecentItemsFeed = z.infer<typeof recentItemsSchema>;
export const emptyRecentItems: RecentItemsFeed = { ready: false, segment: 0, sequence: 0, reset: false, gap: false, truncated: false, rows: [] };
export const trackingSnapshotSchema = z.strictObject({
  selection: saveSelectionSchema.nullable(),
  selectionSource: z.enum(["none", "explicit", "remembered"]),
  generation: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  revision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  loadedSlot: z.literal("unknown"),
  freshness: z.enum(["none", "saved", "cached"]),
  health: z.enum(["choose_slot", "reading", "watching", "missing", "stale", "unsupported", "permission_denied", "preferences_error"]),
  lastSuccessAt: z.number().int().nonnegative().max(8_640_000_000_000_000).nullable(),
  progress: savedProgressSchema.nullable(),
  recentItems: recentItemsSchema.default(emptyRecentItems),
}).superRefine((snapshot, context) => {
  if (snapshot.recentItems.ready && (snapshot.selection === null || snapshot.freshness !== "saved")) {
    context.addIssue({ code: "custom", message: "Observations require a fresh baseline" });
  }
  if ((snapshot.progress === null) !== (snapshot.freshness === "none") || (snapshot.progress === null) !== (snapshot.lastSuccessAt === null)) {
    context.addIssue({ code: "custom", message: "Progress freshness mismatch" });
  }
  if ((snapshot.selection === null) !== (snapshot.selectionSource === "none")) {
    context.addIssue({ code: "custom", message: "Selection source mismatch" });
  }
  if (snapshot.progress !== null && (snapshot.selection === null || snapshot.lastSuccessAt === null)) {
    context.addIssue({ code: "custom", message: "Progress requires selected save and timestamp" });
  }
});
export type TrackingSnapshot = z.infer<typeof trackingSnapshotSchema>;

export async function getTrackingSnapshot(): Promise<TrackingSnapshot> {
  return trackingSnapshotSchema.parse(await invoke<unknown>("tracking_snapshot"));
}

export const discoverySchema = z.strictObject({
  status: z.enum(["ready", "unsupported", "missing", "permission_denied", "unavailable"]),
  candidates: z.array(saveSelectionSchema).max(1024),
});
export type SaveDiscovery = z.infer<typeof discoverySchema>;
export async function discoverSaves(): Promise<SaveDiscovery> {
  return discoverySchema.parse(await invoke<unknown>("discover_saves"));
}
export async function selectSave(selection: SaveSelection | null): Promise<TrackingSnapshot> {
  const validated = saveSelectionSchema.nullable().parse(selection);
  return trackingSnapshotSchema.parse(await invoke<unknown>("select_save", { selection: validated }));
}

export const inspectionSchema = z.strictObject({
  selection: saveSelectionSchema.nullable(),
  generation: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).nullable(),
  json: z.string().max(8 * 1024 * 1024),
  progress: savedProgressSchema.nullable(),
  supported: z.boolean(),
}).superRefine((value, context) => {
  if ((value.selection === null) !== (value.generation === null) || value.supported !== (value.progress !== null)) {
    context.addIssue({ code: "custom", message: "Inspection metadata mismatch" });
  }
});
export type SaveInspection = z.infer<typeof inspectionSchema>;
export async function inspectSave(bytes: Uint8Array, format: "binary" | "json"): Promise<SaveInspection> {
  if (bytes.byteLength > (format === "binary" ? 8 : 4) * 1024 * 1024) throw new Error("save_too_large");
  return inspectionSchema.parse(await invoke<unknown>("inspect_save", { bytes: Array.from(bytes), format }));
}
export async function inspectSelected(): Promise<SaveInspection> {
  return inspectionSchema.parse(await invoke<unknown>("inspect_selected"));
}

export const exportResultSchema = z.enum(["saved", "cancelled"]);
export async function exportInspection(json: string): Promise<z.infer<typeof exportResultSchema>> {
  const bounded = z.string().max(4 * 1024 * 1024).parse(json);
  return exportResultSchema.parse(await invoke<unknown>("export_inspection", { json: bounded }));
}

export const resetScopeSchema = z.enum(["selected_cache", "all"]);
export async function resetTracking(scope: z.infer<typeof resetScopeSchema>, expectedGeneration: number): Promise<TrackingSnapshot> {
  return trackingSnapshotSchema.parse(await invoke<unknown>("reset_tracking", { scope: resetScopeSchema.parse(scope), expectedGeneration: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).parse(expectedGeneration) }));
}

export async function retryTracking(): Promise<TrackingSnapshot> {
  return trackingSnapshotSchema.parse(await invoke<unknown>("retry_tracking"));
}

export const uiPreferencesSchema = z.strictObject({
  version: z.literal(1), section: z.string().min(1).max(64),
  acts: z.array(z.enum(["1", "2", "3"])).max(3).refine(values => new Set(values).size === values.length),
  status: z.enum(["all", "yes", "no", "unknown"]), spoilers: z.boolean(),
  mapViewport: z.strictObject({ sceneId: z.string().min(1).max(128), x: z.number().finite().min(-1000000).max(1000000), y: z.number().finite().min(-1000000).max(1000000), width: z.number().finite().positive().max(1000000), height: z.number().finite().positive().max(1000000) }).nullable().default(null),
  mapUnlockedOnly: z.boolean().default(false),
  mapShowCollected: z.boolean().default(true),
  mapVisitedOnly: z.boolean(), mapCategories: z.array(contentIdSchema).max(100).refine(values => new Set(values).size === values.length),
});
export type UiPreferences = z.infer<typeof uiPreferencesSchema>;
export async function getUiPreferences(): Promise<UiPreferences> {
  return uiPreferencesSchema.parse(await invoke("get_ui_preferences"));
}
export async function setUiPreferences(value: UiPreferences): Promise<UiPreferences> {
  return uiPreferencesSchema.parse(await invoke("set_ui_preferences", { value: uiPreferencesSchema.parse(value) }));
}

export const referenceIdSchema = z.enum(["project", "issues", "wiki", "catalog"]);
export async function openReference(id: z.infer<typeof referenceIdSchema>): Promise<void> {
  mutationResultSchema.parse(await invoke("open_reference", { id: referenceIdSchema.parse(id) }));
}
