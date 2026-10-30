import { StrictMode } from "react";
import { act, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { StartupReadiness } from "../components/StartupReadiness";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { useUiPreferences } from "../hooks/useUiPreferences";
import { saveDiscoveryStore } from "../lib/saveDiscoveryStore";
import { trackingSnapshotSchema } from "../lib/ipc";
import fixture from "./fixtures/tracking-empty.json";
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: vi.fn() }));
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: vi.fn() }));
vi.mock("../lib/saveDiscoveryStore", () => {
  const state = { result: null, settled: true, error: false };
  return { saveDiscoveryStore: { subscribe: () => () => {}, getSnapshot: () => state, ensure: vi.fn() } };
});
afterEach(() => vi.useRealTimers());
it("reports only after layout frames and cancels StrictMode's obsolete frame", async () => {
  vi.useFakeTimers();
  vi.mocked(useUiPreferences).mockReturnValue({ loaded: true, error: false, value: { version: 1, section: "Main Progress", acts: [], status: "all", spoilers: false, mapViewport: null, mapVisitedOnly: false, mapUnlockedOnly: false, mapShowCollected: true, mapCategories: [] }, update: vi.fn() });
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot: trackingSnapshotSchema.parse(fixture), unavailable: false });
  const report = vi.fn();
  const view = render(<StrictMode><StartupReadiness report={report} /></StrictMode>);
  expect(report).not.toHaveBeenCalled();
  await act(() => vi.advanceTimersByTimeAsync(40));
  expect(report).toHaveBeenCalledExactlyOnceWith({ status: "ready", phase: "Preparing your workspace" });
  expect(saveDiscoveryStore.ensure).toHaveBeenCalled();
  view.unmount(); await act(() => vi.advanceTimersByTimeAsync(40));
  expect(report).toHaveBeenCalledOnce();
});
