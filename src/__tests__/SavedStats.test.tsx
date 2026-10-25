import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SavedStatusDock } from "../components/SavedStatusDock";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
import { trackingSnapshotSchema } from "../lib/ipc";
import empty from "./fixtures/tracking-empty.json";
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: vi.fn() }));
const snapshot = trackingSnapshotSchema.parse({ ...empty, selection: { account: "123", slot: 2 }, selectionSource: "explicit", health: "watching", freshness: "saved", lastSuccessAt: 1000,
  progress: { gameVersion: "1.0.30000", summary: { completionPercentage: 90.5, playTime: 3661, rosaries: 55, shellShards: 207, permadeathMode: 1 }, visitedScenesKnown: true, visitedSceneIds: [], rooms: [], items: [] } });
const descriptors = ["showModal", "close"].map(name => [name, Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name)] as const);
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } });
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot, unavailable: false });
});
afterEach(() => { cleanup(); for (const [name, descriptor] of descriptors) { if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor); else Reflect.deleteProperty(HTMLDialogElement.prototype, name); } vi.restoreAllMocks(); });
const view = () => <SavedStatusDock active="Progress" navigate={vi.fn()} openSettings={vi.fn()} onHeightChange={vi.fn()} />;
it("keeps complete saved statistics reachable through a modal and returns focus on dismissal", () => {
  render(view());
  const trigger = screen.getByRole("button", { name: "Saved stats" });
  trigger.focus(); fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog", { name: "Saved stats" });
  expect(within(dialog).getByText("90.5%")).toBeInTheDocument();
  expect(within(dialog).getByText("207")).toBeInTheDocument();
  expect(within(dialog).getByText("1h 1m")).toBeInTheDocument();
  expect(dialog).toHaveTextContent("Slot 2 · Steel Soul");
  expect(dialog).toHaveTextContent("independently of Progress filters");
  fireEvent(dialog, new Event("cancel", { bubbles: true, cancelable: true }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});
it("updates open stats with cached, stale and cleared selections without presenting unknown values as zero", () => {
  const rendered = render(view());
  fireEvent.click(screen.getByRole("button", { name: "Saved stats" }));
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot: { ...snapshot, health: "stale", freshness: "cached" }, unavailable: false });
  rendered.rerender(view());
  expect(screen.getByRole("dialog")).toHaveTextContent("Cached progress");
  expect(screen.getByRole("dialog")).toHaveTextContent("Read failed · retrying");
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot: trackingSnapshotSchema.parse(empty), unavailable: false });
  rendered.rerender(view());
  const dialog = screen.getByRole("dialog");
  expect(dialog).toHaveTextContent("No tracked save");
  expect(within(dialog).queryByText("207")).not.toBeInTheDocument();
  expect(within(dialog).getAllByText("Unknown")).toHaveLength(4);
});
