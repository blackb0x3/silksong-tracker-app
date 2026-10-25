import { describe, expect, it } from "vitest";
import { emptyRecentItems, recentItemsSchema } from "../lib/ipc";
const row = { itemId: "item.tools.curveclaw", batch: 1, observedAt: 10, evidence: "changed_from_missing", kind: "item" };
const feed = { ...emptyRecentItems, ready: true, segment: 1, sequence: 2, rows: [row, { ...row, itemId: "item.tools.curvesickle", batch: 2, observedAt: 5, kind: "upgrade", evidence: "newly_observed" }] };
describe("recent observation IPC", () => {
  it("validates baseline and batches even when wall clock moves backwards", () => {
    expect(recentItemsSchema.parse(emptyRecentItems)).toEqual(emptyRecentItems);
    expect(recentItemsSchema.parse(feed)).toEqual(feed);
  });
  it("rejects invalid IDs, enums, timestamps, duplicates, ordering and retention overflow", () => {
    for (const invalid of [
      { ...feed, ready: false }, { ...feed, segment: 0 }, { ...feed, sequence: 0 },
      { ...feed, rows: [row, row] }, { ...feed, rows: [...feed.rows].reverse() },
      ...[{ itemId: "../secret" }, { evidence: "picked_up" }, { kind: "boss" }, { observedAt: -1 }, { observedAt: Infinity }, { batch: 0 }, { batch: 1.5 }].map(patch => ({ ...feed, rows: [{ ...row, ...patch }] })),
      { ...feed, rows: Array.from({ length: 101 }, (_, i) => ({ ...row, itemId: `item.test.i${i}` })) },
    ]) expect(recentItemsSchema.safeParse(invalid).success).toBe(false);
  });
});
