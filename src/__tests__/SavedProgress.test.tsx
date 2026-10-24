import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SavedProgress } from "../components/SavedProgress";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { trackingSnapshotSchema } from "../lib/ipc";
import empty from "./fixtures/tracking-empty.json";
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: vi.fn() }));
it("labels previous good data stale and preserves unknown scene coverage", () => {
  const snapshot = trackingSnapshotSchema.parse({ ...empty, selection: { account: "123", slot: 2 }, selectionSource: "explicit", health: "stale", freshness: "saved", lastSuccessAt: 1000,
    progress: { gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: 0, shellShards: null, permadeathMode: null }, items: [], rooms: [], visitedScenesKnown: false, visitedSceneIds: [] } });
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot, unavailable: false });
  render(<SavedProgress />);
  expect(screen.getByRole("status")).toHaveTextContent("last valid saved progress");
  expect(screen.getByText("Visited scene records").nextElementSibling).toHaveTextContent("Unknown");
  expect(screen.getByText("Rosaries").nextElementSibling).toHaveTextContent("0");
});
it("reports connection failure without discarding displayed snapshot", () => {
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot: trackingSnapshotSchema.parse(empty), unavailable: true });
  render(<SavedProgress />);
  expect(screen.getByRole("status")).toHaveTextContent("connection unavailable");
});

it("does not claim previous saved progress exists after an initial read failure", () => {
  const snapshot = trackingSnapshotSchema.parse({ ...empty, selection: { account: "123", slot: 2 }, selectionSource: "explicit", health: "stale" });
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot, unavailable: false });
  render(<SavedProgress />);
  expect(screen.getByRole("status")).toHaveTextContent("No saved progress is available yet");
  expect(screen.getByRole("status")).not.toHaveTextContent("Showing the last valid");
});
