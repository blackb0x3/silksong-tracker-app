import { afterEach, describe, expect, it, vi } from "vitest";
import { createTrackingStore } from "../lib/trackingStore";
import { trackingSnapshotSchema } from "../lib/ipc";
import fixture from "./fixtures/tracking-empty.json";
const empty = trackingSnapshotSchema.parse(fixture);
afterEach(() => vi.useRealTimers());
describe("shared snapshot subscription", () => {
  it("replaces selection atomically, rejects stale revisions and accepts full gaps", () => {
    const store = createTrackingStore();
    store.accept({ ...empty, revision: 1 });
    store.accept({ ...empty, revision: 4, generation: 2, selection: { account: "123", slot: 2 }, selectionSource: "explicit" });
    store.accept({ ...empty, revision: 3 });
    store.accept({ ...empty, revision: 5, generation: 1 });
    expect(store.getSnapshot()?.selection?.slot).toBe(2);
    expect(store.getSnapshot()?.revision).toBe(4);
    store.accept({ ...empty, revision: 8, generation: 3 });
    expect(store.getSnapshot()?.selection).toBeNull();
  });
  it("shares polling, recovers failure and stops after disposal", async () => {
    vi.useFakeTimers();
    const read = vi.fn().mockResolvedValueOnce(empty).mockRejectedValueOnce(new Error("unavailable")).mockResolvedValue({ ...empty, revision: 3 });
    const store = createTrackingStore(read, 1000);
    const stop = store.subscribe(vi.fn());
    const stopSecond = store.subscribe(vi.fn());
    await vi.advanceTimersByTimeAsync(0);
    expect(read).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(store.hasFailure()).toBe(true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(store.hasFailure()).toBe(false);
    expect(store.getSnapshot()?.revision).toBe(3);
    stop(); stopSecond();
    await vi.advanceTimersByTimeAsync(5000);
    expect(read).toHaveBeenCalledTimes(3);
  });
  it("ignores a response from a disposed subscription", async () => {
    let resolve: ((value: typeof empty) => void) | undefined;
    const store = createTrackingStore(() => new Promise(r => { resolve = r; }));
    const stop = store.subscribe(vi.fn()); stop();
    resolve?.(empty);
    await Promise.resolve();
    expect(store.getSnapshot()).toBeNull();
  });
});
