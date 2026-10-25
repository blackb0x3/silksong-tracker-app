import { createContext, useContext, useState, type ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RoomMap } from "../components/RoomMap";
import { savedProgressSchema, uiPreferencesSchema, type SavedProgress, type UiPreferences } from "../lib/ipc";

// These exercise shared discovery controls; start in a remembered scene to avoid
// mounting the entire world marker tree before narrowing each control.
const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: true, mapViewport: { sceneId: "Tut_02", x: 0, y: 0, width: 100, height: 100 }, mapVisitedOnly: false, mapCategories: [] });
const preferenceContext = createContext({ value: defaults, update: (value: Partial<UiPreferences>) => { void value; }, loaded: false, error: false });
const progressContext = createContext<SavedProgress | null>(null);
const purchased = savedProgressSchema.parse({ gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null }, items: [], rooms: [], visitedScenesKnown: true, visitedSceneIds: [], mapReveal: { mappedSceneIds: [], hasQuill: true, allRooms: false, values: { HasMossGrottoMap: true } } });
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => useContext(preferenceContext) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: { progress: useContext(progressContext) }, unavailable: false }) }));
function Preferences({ children }: { children: ReactNode }) {
  const [value, setValue] = useState(defaults);
  return <preferenceContext.Provider value={{ value, loaded: false, error: false, update: change => setValue(previous => ({ ...previous, ...change })) }}>{children}</preferenceContext.Provider>;
}
function Application({ progress }: { progress: SavedProgress | null }) {
  return <Preferences><progressContext.Provider value={progress}><RoomMap /></progressContext.Provider></Preferences>;
}
const groups = () => screen.getByRole("combobox", { name: "Map group" });
const optionNames = () => within(groups()).getAllByRole("option").map(option => option.textContent);
const coverage = (value: "whole" | "unlocked") => fireEvent.change(screen.getByRole("combobox", { name: "Map coverage" }), { target: { value } });

it("limits group options to unlocked pieces and keeps them independent of search and item filters", () => {
  render(<Application progress={purchased} />);
  const wholeGroups = optionNames();
  expect(wholeGroups.length).toBeGreaterThan(2);
  coverage("unlocked");
  expect(optionNames()).toEqual(["All groups", "Bone Bottom surroundings", "Moss Grotto"]);
  fireEvent.change(groups(), { target: { value: "Moss Grotto" } });
  fireEvent.change(screen.getByRole("searchbox", { name: "Find scene or visible item" }), { target: { value: "no matching scene" } });
  fireEvent.change(screen.getByRole("combobox", { name: "Status" }), { target: { value: "yes" } });
  expect(optionNames()).toEqual(["All groups", "Bone Bottom surroundings", "Moss Grotto"]);
  expect(groups()).toHaveValue("Moss Grotto");
  coverage("whole");
  expect(optionNames()).toEqual(wholeGroups);
});

it("clears unavailable selected groups across coverage changes and saved-profile loss", () => {
  const { rerender } = render(<Application progress={purchased} />);
  const otherGroup = optionNames().find(name => name !== "All groups" && name !== "Moss Grotto" && name !== "Bone Bottom surroundings");
  if (!otherGroup) throw new Error("Expected another known map group");
  fireEvent.change(groups(), { target: { value: otherGroup } });
  coverage("unlocked");
  expect(groups()).toHaveValue("");
  expect(within(screen.getByRole("navigation", { name: "Scenes" })).getAllByRole("button").length).toBeGreaterThan(0);
  coverage("whole");
  expect(groups()).toHaveValue("");
  coverage("unlocked");
  fireEvent.change(groups(), { target: { value: "Moss Grotto" } });
  rerender(<Application progress={null} />);
  expect(optionNames()).toEqual(["All groups"]);
  expect(groups()).toHaveValue("");
  rerender(<Application progress={purchased} />);
  expect(optionNames()).toEqual(["All groups", "Bone Bottom surroundings", "Moss Grotto"]);
  expect(groups()).toHaveValue("");
});

it("discovers item types from unlocked pieces and restores all types in whole coverage", () => {
  const { rerender } = render(<Application progress={purchased} />);
  const types = () => screen.getByRole("region", { name: "Map item types" });
  const wholeTypes = within(types()).getAllByRole("checkbox").map(box => box.closest("label")?.querySelector(".map-type-name")?.textContent);
  expect(wholeTypes).toContain("Benches");
  expect(wholeTypes).toContain("Ventrica stations");
  coverage("unlocked");
  const discoveredTypes = within(types()).getAllByRole("checkbox").map(box => box.closest("label")?.querySelector(".map-type-name")?.textContent);
  expect(discoveredTypes.length).toBeLessThan(wholeTypes.length);
  expect(discoveredTypes).toContain("Benches");
  expect(discoveredTypes).not.toContain("Ventrica stations");
  const benches = within(types()).getByRole("checkbox", { name: /Benches/ });
  fireEvent.click(benches);
  expect(benches).not.toBeChecked();
  expect(within(types()).getByRole("checkbox", { name: /Benches/ })).toBeInTheDocument();
  fireEvent.click(within(types()).getByRole("button", { name: "Hide all types" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Status" }), { target: { value: "yes" } });
  fireEvent.change(screen.getByRole("searchbox", { name: "Find scene or visible item" }), { target: { value: "nothing matches" } });
  expect(within(types()).getAllByRole("checkbox")).toHaveLength(discoveredTypes.length);
  rerender(<Application progress={null} />);
  expect(within(types()).queryAllByRole("checkbox")).toHaveLength(0);
  coverage("whole");
  expect(within(types()).getAllByRole("checkbox")).toHaveLength(wholeTypes.length);
  expect(within(types()).getByRole("checkbox", { name: /Benches/ })).not.toBeChecked();
});
