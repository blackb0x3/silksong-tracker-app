import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AppMainLayout } from "../components/AppMainLayout";
import { HeaderActions } from "../components/PageHeader";
import { useAppNavigation } from "../lib/appNavigation";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { trackingSnapshotSchema } from "../lib/ipc";
import empty from "./fixtures/tracking-empty.json";
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: vi.fn() }));
vi.mock("../components/CompletionTracker", () => ({ CompletionTracker: ({ showLocation }: { showLocation: (scene: string, id: string) => void }) => {
  const navigation = useAppNavigation();
  return <><HeaderActions><button>Progress filters</button></HeaderActions><button onClick={() => showLocation("Tut_02", "item.test")}>View on map</button><p>{navigation?.progressTarget?.itemId}</p><span aria-label="Target request">{navigation?.progressTarget?.requestId}</span><button onClick={() => navigation?.clearProgressTarget()}>Dismiss target</button></>;
} }));
vi.mock("../components/RoomMap", () => ({ RoomMap: ({ target }: { target: { sceneId: string } | null }) => { const navigation = useAppNavigation(); return <><p>Map target: {target?.sceneId}</p><button onClick={() => navigation?.showProgress("item.test")}>View in Progress</button></>; } }));
vi.mock("../components/SaveInspection", () => ({ SaveInspection: () => <p>Inspection content</p> }));
vi.mock("../components/SaveHelp", () => ({ SaveHelp: () => <p>Help content</p> }));
vi.mock("../components/SaveSelection", () => ({ SaveSelection: () => <p>Account and slot controls</p> }));
vi.mock("../components/SavedProgress", () => ({ SavedProgress: () => <p>Last successful update and retry controls</p> }));
vi.mock("../components/TrackingPanel", () => ({ TrackingPanel: () => <p>First selection controls</p> }));

it("keeps navigation, target callbacks and header action ownership across tabs", () => {
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot: trackingSnapshotSchema.parse(empty), unavailable: false });
  render(<AppMainLayout />);
  expect(screen.getByRole("heading", { name: "Progress overview" })).toBeInTheDocument();
  expect(screen.getByText("First selection controls")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Progress filters" }).closest("header")).not.toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "View on map" }));
  expect(screen.getByText("Map target: Tut_02")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Progress filters" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "View in Progress" }));
  expect(screen.getByText("item.test")).toBeInTheDocument();
  expect(screen.getByLabelText("Target request")).toHaveTextContent("1");
  fireEvent.click(screen.getByRole("button", { name: "Dismiss target" }));
  fireEvent.click(screen.getByRole("button", { name: "View on map" }));
  fireEvent.click(screen.getByRole("button", { name: "View in Progress" }));
  expect(screen.getByLabelText("Target request")).toHaveTextContent("2");
  fireEvent.click(screen.getByRole("button", { name: "Dismiss target" }));
  for (const [tab, text] of [["Save data", "Inspection content"], ["Help", "Help content"]] as const) {
    fireEvent.click(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("button", { name: tab }));
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save settings" })).toBeInTheDocument();
  }
});
it("labels cached, stale and disconnected data without claiming active-slot detection", () => {
  const snapshot = trackingSnapshotSchema.parse({ ...empty, selection: { account: "123", slot: 2 }, selectionSource: "remembered", health: "stale" });
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot, unavailable: false });
  const view = render(<AppMainLayout />);
  expect(screen.getByRole("status")).toHaveTextContent("Slot 2 · Read failed · retrying");
  expect(screen.queryByText("First selection controls")).not.toBeInTheDocument();
  expect(screen.getByText("Game").nextElementSibling).toHaveTextContent("Unknown");
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot, unavailable: true });
  view.rerender(<AppMainLayout />);
  expect(screen.getByRole("status")).toHaveTextContent("connection unavailable");
  expect(screen.getByRole("status")).not.toHaveTextContent("active");
});
it("retains cached labelling while saved summary values change", () => {
  const snapshot = trackingSnapshotSchema.parse({ ...empty, selection: { account: "123", slot: 2 }, selectionSource: "remembered", health: "reading", freshness: "cached", lastSuccessAt: 1000, progress: { gameVersion: "1.0.30000", summary: { completionPercentage: 12.5, playTime: 60, rosaries: 12, shellShards: null, permadeathMode: 0 }, visitedScenesKnown: false, visitedSceneIds: [], items: [], rooms: [] } });
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot, unavailable: false });
  const view = render(<AppMainLayout />);
  expect(screen.getByRole("status")).toHaveTextContent("Cached progress");
  expect(screen.getByText("Game").nextElementSibling).toHaveTextContent("12.5%");
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot: { ...snapshot, health: "watching", freshness: "saved", revision: 2 }, unavailable: false });
  view.rerender(<AppMainLayout />);
  expect(screen.getByRole("status")).not.toHaveTextContent("Cached");
  expect(screen.getByRole("status")).toHaveTextContent("Watching saved progress");
});

it("moves an oversized dock into document flow and restores fixed space after resizing", () => {
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot: trackingSnapshotSchema.parse(empty), unavailable: false });
  let measure = () => {};
  const disconnect = vi.fn();
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { measure = callback; }
    observe() {}
    disconnect = disconnect;
  });
  let height = 424;
  const bounds = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ height, width: 1100, top: 0, left: 0, right: 1100, bottom: height, x: 0, y: 0, toJSON() {} }));
  const view = render(<AppMainLayout />);
  expect(screen.getByRole("contentinfo")).toHaveClass("saved-status-dock-in-flow");
  expect(screen.getByRole("contentinfo").nextElementSibling).toBe(screen.getByRole("main"));
  expect(screen.getByRole("main").style.getPropertyValue("--app-dock-height")).toBe("0px");
  expect(screen.getByRole("navigation")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Save settings" })).toBeInTheDocument();
  height = 96;
  act(() => measure());
  expect(screen.getByRole("contentinfo")).not.toHaveClass("saved-status-dock-in-flow");
  expect(screen.getByRole("main").style.getPropertyValue("--app-dock-height")).toBe("96px");
  expect(document.documentElement.style.getPropertyValue("--dock-reserve")).toBe("120px");
  view.unmount();
  expect(disconnect).toHaveBeenCalled();
  expect(document.documentElement.style.getPropertyValue("--dock-reserve")).toBe("");
  bounds.mockRestore();
  vi.unstubAllGlobals();
});
