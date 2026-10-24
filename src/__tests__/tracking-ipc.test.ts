import { describe, expect, it } from "vitest";
import { trackingSnapshotSchema } from "../lib/ipc";
import empty from "./fixtures/tracking-empty.json";

describe("tracking IPC", () => {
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
