import { createContext, useContext, useState, type ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RoomMap } from "../components/RoomMap";
import { savedProgressSchema, uiPreferencesSchema, type UiPreferences } from "../lib/ipc";
const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: true, mapViewport: null, mapVisitedOnly: false, mapCategories: [] });
const preferenceContext = createContext({ value: defaults, update: (value: Partial<UiPreferences>) => { void value; }, loaded: false, error: false });
const progress = savedProgressSchema.parse({ gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null }, items: [], rooms: [], visitedScenesKnown: true, visitedSceneIds: ["Tut_02"], mapReveal: { mappedSceneIds: ["Tut_02"], hasQuill: true, allRooms: false, values: { HasMossGrottoMap: false } } });
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => useContext(preferenceContext) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: { progress }, unavailable: false }) }));
function Preferences({ children, changed }: { children: ReactNode; changed: (value: UiPreferences) => void }) {
  const [value, setValue] = useState(defaults);
  return <preferenceContext.Provider value={{ value, loaded: false, error: false, update: change => setValue(previous => {
    const next = { ...previous, ...change }; changed(next); return next;
  }) }}>{children}</preferenceContext.Provider>;
}
it("toggles whole versus saved unlocked map without leaking visited-but-unowned rooms or marker counts", () => {
  const changed = vi.fn();
  const { rerender } = render(<Preferences changed={changed}><RoomMap target={{ sceneId: "Tut_02", itemId: "item.mossberries.mossberry-1" }} /></Preferences>);
  expect(screen.getByRole("group", { name: "Tut_02 scene coordinate diagram" })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Map coverage" }), { target: { value: "unlocked" } });
  expect(screen.queryByRole("group", { name: "Tut_02 scene coordinate diagram" })).not.toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: /Mossberries/ }).closest("label")).toHaveTextContent("0");
  expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ mapUnlockedOnly: true }));
  fireEvent.click(screen.getByRole("radio", { name: "Full Pharloom atlas" }));
  const world = screen.getByRole("group", { name: "Pharloom geographical atlas" });
  expect(within(world).queryByRole("button", { name: /Select Moss Grotto/ })).not.toBeInTheDocument();
  if (!progress.mapReveal) throw new Error("Expected test map state");
  progress.mapReveal.values.HasMossGrottoMap = true;
  rerender(<Preferences changed={changed}><RoomMap target={{ sceneId: "Tut_02", itemId: "item.mossberries.mossberry-1" }} /></Preferences>);
  expect(within(screen.getByRole("group", { name: "Pharloom geographical atlas" })).getByRole("button", { name: "Mossberry #1: unknown" })).toBeInTheDocument();
  progress.mapReveal.values.HasMossGrottoMap = false;
  rerender(<Preferences changed={changed}><RoomMap target={{ sceneId: "Tut_02", itemId: "item.mossberries.mossberry-1" }} /></Preferences>);
  expect(screen.queryByRole("button", { name: "Mossberry #1: unknown" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Map coverage" }), { target: { value: "whole" } });
  expect(screen.getByRole("button", { name: "Mossberry #1: unknown" })).toBeInTheDocument();
});
