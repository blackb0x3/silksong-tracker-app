import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { ItemDetailsContent, ItemDetailsPanel } from "../components/ItemDetails";
import { LocationDetailsContent } from "../components/LocationDetails";
import { DetailsPanel } from "../components/DetailsPanel";
import { catalog } from "../lib/catalog";
import { roomAtlas } from "../lib/roomAtlas";
import { savedProgressSchema } from "../lib/ipc";

vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => ({ value: { spoilers: false } }) }));
const entry = catalog.entries.find(entry => entry.id === "item.tools.straight-pin")!;
const linked = roomAtlas.locations.find(marker => marker.itemId === "item.mossberries.mossberry-1")!;
const unlinked = roomAtlas.locations.find(marker => !marker.itemId)!;
const progress = savedProgressSchema.parse({ gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null }, visitedScenesKnown: false, visitedSceneIds: [], rooms: [], items: [{ id: entry.id, acquired: "yes", quantity: null }] });
const showModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
const closeDialog = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } });
});
afterEach(() => {
  if (showModal) Object.defineProperty(HTMLDialogElement.prototype, "showModal", showModal); else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  if (closeDialog) Object.defineProperty(HTMLDialogElement.prototype, "close", closeDialog); else Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});

it("offers compact content without removing expanded guidance or map access", () => {
  const showLocation = vi.fn();
  const record = catalog.entries.find(candidate => candidate.id === linked.itemId)!;
  const view = render(<ItemDetailsContent entry={record} progress={null} spoilers presentation="compact" showLocation={showLocation} />);
  expect(screen.queryByText("Save evidence")).not.toBeInTheDocument();
  expect(screen.getByText(record.guidance ?? record.description!, { selector: "p.detail-guidance" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "View on map" }));
  expect(showLocation).toHaveBeenCalledWith(expect.any(String), record.id);
  view.rerender(<ItemDetailsContent entry={record} progress={null} spoilers />);
  expect(screen.getByText("Save evidence")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Known locations" })).toBeInTheDocument();
});
it("keeps map compact details useful for linked and unlinked markers regardless of Progress concealment", () => {
  const view = render(<LocationDetailsContent marker={linked} progress={null} presentation="compact" />);
  expect(screen.getByText("Location type")).toBeInTheDocument();
  expect(screen.queryByText("Undiscovered")).not.toBeInTheDocument();
  const record = catalog.entries.find(candidate => candidate.id === linked.itemId)!;
  expect(screen.getByText(record.guidance ?? record.description!, { selector: "p.detail-guidance" })).toBeInTheDocument();
  view.rerender(<LocationDetailsContent marker={unlinked} progress={null} presentation="compact" />);
  expect(screen.getByText("Scene")).toBeInTheDocument();
  expect(screen.getByText(/Completion tracking is not available for this location\./)).toBeInTheDocument();
});
it("opens full details from the embedded inspector and masks data after acquisition evidence disappears", () => {
  const view = render(<ItemDetailsPanel entry={entry} progress={progress} close={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Open full item details" }));
  expect(screen.getByRole("dialog", { name: entry.label })).toBeInTheDocument();
  const dialog = screen.getByRole("dialog", { name: entry.label });
  fireEvent.keyDown(dialog, { key: "Escape" });
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("region", { name: entry.label })).toBeInTheDocument();
  view.rerender(<ItemDetailsPanel entry={entry} progress={null} close={vi.fn()} />);
  expect(screen.queryByText(entry.label)).not.toBeInTheDocument();
  expect(screen.getByText("Undiscovered")).toBeInTheDocument();
});
it("uses a nonmodal heading focus, allows normal tabbing and restores the opener", () => {
  const opener = document.createElement("button");
  document.body.append(opener); opener.focus();
  const close = vi.fn();
  const view = render(<DetailsPanel title="Selected record" closeLabel="Close inspector" close={close}><button>Related action</button></DetailsPanel>);
  expect(screen.getByRole("heading", { name: "Selected record" })).toHaveFocus();
  const action = screen.getByRole("button", { name: "Related action" });
  const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
  action.dispatchEvent(tab); expect(tab.defaultPrevented).toBe(false);
  fireEvent.keyDown(action, { key: "Escape" }); expect(close).toHaveBeenCalledOnce();
  view.unmount(); expect(opener).toHaveFocus(); opener.remove();
});
