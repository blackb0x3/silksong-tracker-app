import { createContext, useContext } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppNavigationContext } from "../lib/appNavigation";
import { RoomMap } from "../components/RoomMap";
import { LocationDetails } from "../components/LocationDetails";
import empty from "./fixtures/tracking-empty.json";
import { catalog } from "../lib/catalog";
import { roomAtlas, type AtlasMarker } from "../lib/roomAtlas";
import { worldPoint } from "../lib/worldAtlas";
import { uiPreferencesSchema, trackingSnapshotSchema, savedProgressSchema, type TrackingSnapshot } from "../lib/ipc";

const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: false, mapViewport: null, mapVisitedOnly: false, mapCategories: [] });
const preferences = createContext(defaults);
const tracking = createContext<TrackingSnapshot | null>(null);
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => ({ value: useContext(preferences), update: vi.fn(), loaded: false }) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: useContext(tracking), unavailable: false }) }));

const showModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
const closeDialog = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } });
});
afterEach(() => {
  cleanup();
  if (showModal) Object.defineProperty(HTMLDialogElement.prototype, "showModal", showModal); else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  if (closeDialog) Object.defineProperty(HTMLDialogElement.prototype, "close", closeDialog); else Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});

const unlinked = roomAtlas.locations.find(marker => marker.sceneId === "Tut_02" && marker.label === "Hidden corner" && !marker.itemId && marker.localPosition !== false)!;
const linked = roomAtlas.locations.find(marker => marker.sceneId === "Tut_02" && marker.itemId === "item.mossberries.mossberry-1")!;
const target = { sceneId: "Tut_02", itemId: linked.itemId! };

// A whole region has several locations sharing a label. Select this fixture's
// recorded point rather than relying on the removed scene-search narrowing.
function locationIcon(canvas: HTMLElement, marker: AtlasMarker, mode: string) {
  const matches = within(canvas).getAllByRole("button", { name: `${marker.label}: unknown` });
  if (mode === "scene") return matches[0]!;
  const room = roomAtlas.rooms.find(room => room.id === marker.sceneId)!;
  const point = worldPoint(marker, room)!;
  const match = matches.find(button => {
    const circle = button.querySelector("circle");
    return Number(circle?.getAttribute("cx")) === point.x && Number(circle?.getAttribute("cy")) === point.y;
  });
  if (!match) throw new Error("Expected fixture location icon");
  return match;
}


describe("map location details", () => {
  it("navigates linked previews to their canonical Progress target while unlinked previews retain details", () => {
    const showProgress = vi.fn();
    render(<AppNavigationContext.Provider value={{ showProgress, showLocation: vi.fn(), progressTarget: null, clearProgressTarget: vi.fn() }}><RoomMap target={target} /></AppNavigationContext.Provider>);
    const canvas = screen.getByRole("group", { name: "Tut_02 scene coordinate diagram" });
    fireEvent.click(within(canvas).getByRole("button", { name: `${unlinked.label}: unknown` }));
    let preview = screen.getByRole("region", { name: unlinked.label });
    expect(within(preview).queryByRole("button", { name: "View in Progress" })).not.toBeInTheDocument();
    expect(within(preview).getByRole("button", { name: "Full details" })).toBeInTheDocument();
    fireEvent.click(within(preview).getByRole("button", { name: "Close location preview" }));
    fireEvent.click(within(canvas).getByRole("button", { name: `${linked.label}: unknown` }));
    preview = screen.getByRole("region", { name: linked.label });
    fireEvent.click(within(preview).getByRole("button", { name: "View in Progress" }));
    expect(showProgress).toHaveBeenCalledWith(linked.itemId);
    expect(screen.queryByRole("region", { name: linked.label })).not.toBeInTheDocument();
  });

  it.each(["scene", "world"])("opens both linked and unlinked %s icons directly, restoring SVG focus", mode => {
    render(<RoomMap target={target} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Map group" }), { target: { value: "Moss Grotto" } });
    if (mode === "world") fireEvent.click(screen.getByRole("radio", { name: "Full Pharloom atlas" }));
    const canvas = screen.getByRole("group", { name: mode === "world" ? "Pharloom geographical atlas" : "Tut_02 scene coordinate diagram" });
    for (const marker of [unlinked, linked]) {
      const icon = locationIcon(canvas, marker, mode);
      icon.focus();
      fireEvent.click(icon);
      const preview = screen.getByRole("region", { name: marker.label });
      expect(canvas.closest(".map-viewport-panel")).toContainElement(preview);
      const expand = within(preview).getByRole("button", { name: "Full details" });
      expand.focus();
      fireEvent.click(expand);
      const dialog = screen.getByRole("dialog", { name: marker.label });
      expect(canvas.closest(".map-viewport-panel")).toContainElement(dialog);
      expect(within(dialog).getByText("Scene")).toBeInTheDocument();
      expect(within(dialog).queryByText("Undiscovered")).not.toBeInTheDocument();
      if (marker.itemId) {
        const entry = catalog.entries.find(entry => entry.id === marker.itemId)!;
        expect(within(dialog).getByText(entry.guidance ?? entry.description!, { selector: "p" })).toBeInTheDocument();
      } else {
        expect(within(dialog).getByText(/Completion tracking is not available for this location\./)).toBeInTheDocument();
      }
      fireEvent.click(within(dialog).getByRole("button", { name: "Close location details" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(within(preview).getByRole("button", { name: "Full details" })).toHaveFocus();
      fireEvent.click(within(preview).getByRole("button", { name: "Close location preview" }));
      expect(icon).toHaveFocus();
    }
  }, 20000);
  it.each(["scene", "world"])("opens %s keyboard icons and accessible list entries without navigating away", mode => {
    render(<RoomMap target={target} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Map group" }), { target: { value: "Moss Grotto" } });
    if (mode === "world") fireEvent.click(screen.getByRole("radio", { name: "Full Pharloom atlas" }));
    const canvas = screen.getByRole("group", { name: mode === "world" ? "Pharloom geographical atlas" : "Tut_02 scene coordinate diagram" });
    const icon = locationIcon(canvas, unlinked, mode);
    icon.focus();
    fireEvent.keyDown(icon, { key: " " });
    const preview = screen.getByRole("region", { name: unlinked.label });
    fireEvent.keyDown(preview, { key: "Escape" });
    expect(screen.queryByRole("region", { name: unlinked.label })).not.toBeInTheDocument();
    expect(icon).toHaveFocus();
    const summary = screen.getByText(mode === "world" ? "Accessible atlas marker list" : "Accessible marker list");
    const list = summary.closest("details")!;
    list.open = true;
    fireEvent(list, new Event("toggle"));
    const button = within(list).getByRole("button", { name: mode === "world" ? `${unlinked.label} — Unknown — Moss Grotto · Tut_02` : `${unlinked.label} — Unknown` });
    button.focus();
    fireEvent.click(button);
    expect(screen.getByRole("region", { name: unlinked.label })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close location preview" }));
    expect(button).toHaveFocus();
  }, 20000);
  it("closes filtered details and does not reopen them when the filter is restored", () => {
    const view = render(<preferences.Provider value={defaults}><RoomMap target={target} /></preferences.Provider>);
    fireEvent.click(screen.getByRole("button", { name: `${unlinked.label}: unknown` }));
    expect(screen.getByRole("region", { name: unlinked.label })).toBeInTheDocument();
    view.rerender(<preferences.Provider value={{ ...defaults, mapCategories: ["category.none"] }}><RoomMap target={target} /></preferences.Provider>);
    expect(screen.queryByRole("region", { name: unlinked.label })).not.toBeInTheDocument();
    view.rerender(<preferences.Provider value={defaults}><RoomMap target={target} /></preferences.Provider>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: unlinked.label })).not.toBeInTheDocument();
  });
  it("closes details when the selected save generation changes", () => {
    const snapshot = trackingSnapshotSchema.parse(empty);
    const view = render(<tracking.Provider value={snapshot}><RoomMap target={target} /></tracking.Provider>);
    fireEvent.click(screen.getByRole("button", { name: `${unlinked.label}: unknown` }));
    expect(screen.getByRole("region", { name: unlinked.label })).toBeInTheDocument();
    view.rerender(<tracking.Provider value={{ ...snapshot, generation: snapshot.generation + 1 }}><RoomMap target={target} /></tracking.Provider>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: unlinked.label })).not.toBeInTheDocument();
  });
  it("updates optional saved progress without hiding location details after rollback", () => {
    const progress = savedProgressSchema.parse({ gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null }, visitedScenesKnown: false, visitedSceneIds: [], rooms: [], items: [{ id: linked.itemId, acquired: "yes", quantity: null }] });
    const view = render(<LocationDetails marker={linked} progress={progress} close={vi.fn()} />);
    expect(within(screen.getByRole("dialog")).getByText("Completed")).toBeInTheDocument();
    view.rerender(<LocationDetails marker={linked} progress={null} close={vi.fn()} />);
    const dialog = screen.getByRole("dialog", { name: linked.label });
    expect(within(dialog).getByText("Unknown", { exact: true })).toBeInTheDocument();
    expect(within(dialog).queryByText("Completed")).not.toBeInTheDocument();
  });
  it("labels approximate locations and keeps population and act evidence", () => {
    render(<LocationDetails marker={{ ...unlinked, precision: "scene", population: 3, acts: ["2", "3"] }} progress={null} close={vi.fn()} />);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/not an exact object position/)).toBeInTheDocument();
    expect(within(dialog).getByText("Act 2, Act 3")).toBeInTheDocument();
    expect(within(dialog).getByText("3")).toBeInTheDocument();
  });
});
