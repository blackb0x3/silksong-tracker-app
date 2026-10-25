import { expect, it, vi } from "vitest";
import { decodeStartupArtwork } from "../lib/startupArtwork";
import { initialReadiness } from "../lib/startupReadiness";
import { createSaveDiscoveryStore } from "../lib/saveDiscoveryStore";
import { trackingSnapshotSchema } from "../lib/ipc";
import fixture from "./fixtures/tracking-empty.json";
const empty = trackingSnapshotSchema.parse(fixture);
const base = { preferences: { loaded: true, error: false }, snapshot: empty, unavailable: false, discovery: { settled: true, error: false } };
it("settles empty/no-save and recoverable failures while waiting for selected cached reads", () => {
  expect(initialReadiness(base).status).toBe("ready");
  expect(initialReadiness({ ...base, preferences: { loaded: false, error: false } }).status).toBe("pending");
  expect(initialReadiness({ ...base, discovery: { settled: false, error: false } }).status).toBe("pending");
  expect(initialReadiness({ ...base, snapshot: null }).status).toBe("pending");
  expect(initialReadiness({ ...base, snapshot: null, unavailable: true }).status).toBe("degraded");
  expect(initialReadiness({ ...base, preferences: { loaded: true, error: true } }).status).toBe("degraded");
  expect(initialReadiness({ ...base, discovery: { settled: true, error: true } }).status).toBe("degraded");
  const selected = { ...empty, selection: { account: "123", slot: 1 }, health: "reading" as const, freshness: "cached" as const };
  expect(initialReadiness({ ...base, snapshot: selected }).status).toBe("pending");
  for (const health of ["missing", "unsupported", "permission_denied", "stale", "preferences_error"] as const) {
    expect(initialReadiness({ ...base, snapshot: { ...selected, health } }).status).toBe("degraded");
  }
  expect(initialReadiness({ ...base, snapshot: { ...selected, health: "watching" } }).status).toBe("ready");
});
it("shares discovery across subscribers/StrictMode remounts and exposes errors as settled outcomes", async () => {
  const read = vi.fn().mockResolvedValue({ status: "unsupported", candidates: [] });
  const store = createSaveDiscoveryStore(read); const listener = vi.fn();
  const stop = store.subscribe(listener); const first = store.ensure(); stop();
  const stopAgain = store.subscribe(listener); expect(store.ensure()).toBe(first);
  await first; expect(read).toHaveBeenCalledOnce(); expect(store.getSnapshot().settled).toBe(true);
  await store.ensure(); expect(read).toHaveBeenCalledOnce();
  read.mockRejectedValue(new Error("failed")); await store.scan();
  expect(store.getSnapshot()).toMatchObject({ error: true, settled: true }); stopAgain();
});

it("treats absent optional artwork as geometry-only and waits for shared image decoding", async () => {
  const decode = vi.fn().mockResolvedValue(undefined);
  const image = vi.fn(function () { return { src: "", decode }; });
  vi.stubGlobal("Image", image);
  try {
    await decodeStartupArtwork(null); expect(image).not.toHaveBeenCalled();
    await decodeStartupArtwork("/local-map.webp"); expect(image).toHaveBeenCalledOnce(); expect(decode).toHaveBeenCalledOnce();
    decode.mockRejectedValue(new Error("decode failed"));
    await expect(decodeStartupArtwork("/local-map.webp")).rejects.toThrow("decode failed");
  } finally { vi.unstubAllGlobals(); }
});
