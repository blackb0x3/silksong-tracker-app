import { createContext, useContext } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { RoomMap } from "../components/RoomMap";
import { uiPreferencesSchema } from "../lib/ipc";
import { fitWorldRoom, worldExtent, worldRoom } from "../lib/worldAtlas";
import type * as AtlasModule from "../lib/roomAtlas";

const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: true, mapVisitedOnly: false, mapCategories: [] });
const state = createContext({ value: defaults, loaded: true });
const update = vi.fn();
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => ({ ...useContext(state), update, error: false }) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: null, unavailable: false }) }));
vi.mock("../lib/roomAtlas", async original => {
  const actual = await original<typeof AtlasModule>();
  return { ...actual, roomAtlas: { ...actual.roomAtlas,
    rooms: actual.roomAtlas.rooms.filter(room => room.id === "Tut_02"),
    locations: actual.roomAtlas.locations.filter(marker => marker.sceneId === "Tut_02"),
  } };
});
vi.mock("../lib/acquisitionGuidance", () => ({
  guidancePack: { families: [] }, guidanceSources: new Map(),
  guidanceForItem: () => undefined, guidanceForLocation: () => undefined, guidanceForFamily: () => undefined,
}));
afterEach(() => vi.useRealTimers());

it("shows only the world map and keeps bounds and palette free of room buttons", () => {
  render(<RoomMap />);
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  expect(screen.queryByRole("navigation", { name: "Scenes" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Select .*Tut_02/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Show scene bounds" }));
  const map = screen.getByRole("group", { name: "Pharloom geographical atlas" });
  expect(map.querySelector(".world-scene-bound")).toBeInTheDocument();
  expect(map.querySelector(".world-map-geometry")?.querySelector('[tabindex], [role="button"]')).toBeNull();
  fireEvent.click(within(map).getByRole("button", { name: "Mossberry #1: unknown" }));
  expect(screen.queryByRole("button", { name: "Select scene" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Full details" })).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Show collected items" })).toBeChecked();
});

it("converts asynchronously loaded legacy scene preferences to world bounds and saves only the viewport", async () => {
  vi.useFakeTimers();
  const view = render(<state.Provider value={{ value: defaults, loaded: false }}><RoomMap /></state.Provider>);
  const legacy = { ...defaults, mapViewport: { sceneId: "Tut_02", x: 1, y: 2, width: 10, height: 20 } };
  view.rerender(<state.Provider value={{ value: legacy, loaded: true }}><RoomMap /></state.Provider>);
  const expected = fitWorldRoom(worldRoom("Tut_02")!);
  const map = screen.getByRole("group", { name: "Pharloom geographical atlas" });
  expect(map).toHaveAttribute("viewBox", `${expected.x} ${expected.y} ${expected.width} ${expected.height}`);
  await act(() => vi.advanceTimersByTimeAsync(350));
  expect(update).toHaveBeenLastCalledWith({ mapViewport: { ...expected, sceneId: worldExtent.id } });
  const before = map.getAttribute("viewBox");
  fireEvent.keyDown(map, { key: "ArrowRight" });
  view.rerender(<state.Provider value={{ value: legacy, loaded: true }}><RoomMap /></state.Provider>);
  expect(map.getAttribute("viewBox")).not.toBe(before);
});

it("reports missing placement without inventing an individual-room fallback", () => {
  render(<RoomMap target={{ sceneId: "No_World_Placement", itemId: "item.missing" }} />);
  expect(screen.getByText(/no verified world placement and cannot be shown/)).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Pharloom geographical atlas" })).toBeInTheDocument();
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
});
