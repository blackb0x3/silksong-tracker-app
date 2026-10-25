import { describe, expect, it } from "vitest";
import { trackingSnapshotSchema } from "../lib/ipc";
import empty from "./fixtures/tracking-empty.json";

describe("tracking IPC", () => {
  it("accepts both observed save schemas through tracking and inspection, retaining the version", () => {
    const progress = { visitedScenesKnown: false, visitedSceneIds: [], summary: { completionPercentage: 90.5, playTime: 12345, rosaries: 123, shellShards: 456, permadeathMode: 0 }, items: [], rooms: [] };
    for (const gameVersion of ["1.0.29315", "1.0.30000"]) {
      const input = { ...progress, gameVersion };
      expect(trackingSnapshotSchema.parse({ ...empty, selection: { account: "123", slot: 1 }, selectionSource: "explicit", health: "watching", freshness: "saved", lastSuccessAt: 1000, progress: input }).progress?.gameVersion).toBe(gameVersion);
      expect(inspectionSchema.parse({ selection: null, generation: null, json: "{}", supported: true, progress: input }).progress?.gameVersion).toBe(gameVersion);
    }
    for (const gameVersion of ["1.0.29316", "future", null, 29315]) {
      expect(savedProgressSchema.safeParse({ ...progress, gameVersion }).success).toBe(false);
    }
    expect(savedProgressSchema.safeParse({ ...progress, gameVersion: "1.0.29315", summary: { ...progress.summary, rosaries: "123" } }).success).toBe(false);
  });
  it("accepts unselected and selected saved states without claiming active identity", () => {
    expect(trackingSnapshotSchema.parse(empty)).toEqual(empty);
    expect(trackingSnapshotSchema.parse({ ...empty, selection: { account: "123", slot: 2 }, selectionSource: "remembered", health: "reading" }).selection?.slot).toBe(2);
  });
  it.each([
    { ...empty, loadedSlot: 2 }, { ...empty, generation: -1 }, { ...empty, revision: 1.5 },
    { ...empty, selectionSource: "explicit" }, { ...empty, extra: true },
    { ...empty, selection: { account: "../123", slot: 2 }, selectionSource: "explicit" },
    { ...empty, selection: { account: "123", slot: 5 }, selectionSource: "explicit" },
    { ...empty, progress: {} },
  ])("rejects malformed tracking state", input => {
    expect(trackingSnapshotSchema.safeParse(input).success).toBe(false);
  });
});

import { discoverySchema, saveSelectionSchema, savedProgressSchema } from "../lib/ipc";
it("validates bounded discovery and selection identities", () => {
  expect(discoverySchema.parse({ status: "ready", candidates: [{ account: "123", slot: 2 }] }).candidates).toHaveLength(1);
  expect(discoverySchema.safeParse({ status: "active", candidates: [] }).success).toBe(false);
  expect(discoverySchema.safeParse({ status: "ready", candidates: [{ path: "/tmp/file" }] }).success).toBe(false);
  expect(saveSelectionSchema.safeParse({ account: "123", slot: 2, path: "ignored" }).success).toBe(false);
});
it("keeps absent fields unknown and quantities separate from acquisition", () => {
  const progress = { visitedScenesKnown: true, visitedSceneIds: [], gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: 0, rosaries: 0, shellShards: null, permadeathMode: 1 }, items: [{ id: "item.test", acquired: "unknown", quantity: 0 }], rooms: [{ id: "room.test", visited: "yes", mapOwned: "unknown", revealed: "unknown" }] };
  expect(savedProgressSchema.parse(progress).items[0]?.acquired).toBe("unknown");
  expect(savedProgressSchema.safeParse({ ...progress, gameVersion: "future" }).success).toBe(false);
  expect(savedProgressSchema.safeParse({ ...progress, items: [{ id: "item.test", acquired: false, quantity: -1 }] }).success).toBe(false);
});

import { inspectionSchema } from "../lib/ipc";
it("validates isolated inspection metadata and bounded raw text", () => {
  const input = { selection: null, generation: null, json: '{"playerData":{},"sceneData":{}}', progress: null, supported: false };
  expect(inspectionSchema.parse(input)).toEqual(input);
  expect(inspectionSchema.safeParse({ ...input, generation: 1 }).success).toBe(false);
  expect(inspectionSchema.safeParse({ ...input, supported: true }).success).toBe(false);
  expect(inspectionSchema.safeParse({ ...input, json: {} }).success).toBe(false);
  expect(inspectionSchema.safeParse({ ...input, json: "x".repeat(8 * 1024 * 1024 + 1) }).success).toBe(false);
});

import { exportResultSchema } from "../lib/ipc";
it("validates explicit export acknowledgements", () => {
  expect(exportResultSchema.parse("cancelled")).toBe("cancelled");
  expect(exportResultSchema.parse("saved")).toBe("saved");
  expect(exportResultSchema.safeParse({ path: "private" }).success).toBe(false);
});

import { resetScopeSchema } from "../lib/ipc";
it("restricts reset scopes to app-owned state", () => {
  expect(resetScopeSchema.parse("selected_cache")).toBe("selected_cache");
  expect(resetScopeSchema.parse("all")).toBe("all");
  expect(resetScopeSchema.safeParse("game_save").success).toBe(false);
});

it("accepts decimal completion while rejecting invalid completion and fractional counts", () => {
  const progress = { visitedScenesKnown: false, visitedSceneIds: [], gameVersion: "1.0.30000", summary: { completionPercentage: 12.5, playTime: null, rosaries: 0, shellShards: null, permadeathMode: null }, items: [], rooms: [] };
  expect(savedProgressSchema.parse(progress).summary.completionPercentage).toBe(12.5);
  for (const completionPercentage of [-1, Infinity, NaN, "12.5", true]) {
    expect(savedProgressSchema.safeParse({ ...progress, summary: { ...progress.summary, completionPercentage } }).success).toBe(false);
  }
  expect(savedProgressSchema.safeParse({ ...progress, summary: { ...progress.summary, rosaries: 1.5 } }).success).toBe(false);
});

it("validates journal discovery and active wishes while migrating old cached items", () => {
  const base = { gameVersion: "1.0.30000", summary: { completionPercentage: 0, playTime: 0, rosaries: 0, shellShards: 0, permadeathMode: 0 }, visitedScenesKnown: false, visitedSceneIds: [], rooms: [], items: [{ id: "item.synthetic", acquired: "no", quantity: 2 }] };
  const old = savedProgressSchema.parse(base);
  expect(old.items[0]?.discovered).toBe("unknown");
  const current = { ...base, items: [{ ...base.items[0], discovered: "yes", active: "no" }] };
  expect(savedProgressSchema.parse(current).items[0]?.discovered).toBe("yes");
  expect(savedProgressSchema.safeParse({ ...base, items: [{ ...base.items[0], active: true }] }).success).toBe(false);
});
