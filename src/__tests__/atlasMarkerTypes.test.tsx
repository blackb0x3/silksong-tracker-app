import { createContext, useContext, useState, type ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { atlasMarkerTypes, markerTypeCounts, markerTypeEnabled, markerTypeId, markerTypeVisible, toggleMarkerType } from "../lib/atlasMarkerTypes";
import { roomAtlas } from "../lib/roomAtlas";
import { RoomMap } from "../components/RoomMap";
import { MapCategoryFilters } from "../components/MapCategoryFilters";
import { uiPreferencesSchema, type UiPreferences } from "../lib/ipc";

const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: true, mapViewport: null, mapVisitedOnly: false, mapCategories: [] });
const preferenceContext = createContext({ value: defaults, update: (value: Partial<UiPreferences>) => { void value; }, loaded: false, error: false });
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => useContext(preferenceContext) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: null, unavailable: false }) }));
function Preferences({ children, selection = [], changed }: { children: ReactNode; selection?: string[]; changed: (value: UiPreferences) => void }) {
  const [value, setValue] = useState({ ...defaults, mapCategories: selection });
  return <preferenceContext.Provider value={{ value, loaded: false, error: false, update: change => setValue(previous => {
    const next = { ...previous, ...change }; changed(next); return next;
  }) }}>{children}</preferenceContext.Provider>;
}

describe("atlas marker type selection", () => {
  it("counts real locations and gives unlinked source types independent toggles", () => {
    const totals = markerTypeCounts(roomAtlas.locations);
    expect([...totals.values()].reduce((sum, count) => sum + count, 0)).toBe(3217);
    expect(totals.get("category.mossberries")).toBe(8);
    expect(atlasMarkerTypes.some(type => type.label === "Bosses")).toBe(true);
    const rosary = roomAtlas.locations.find(marker => marker.id === "Tut_01|Rosary_Set_Frayed")!;
    const map = roomAtlas.locations.find(marker => marker.id === "Abyss_12|Abyss Map")!;
    expect(markerTypeId(rosary)).toBe("map-type.rosaries");
    expect(markerTypeVisible(rosary, ["map-type.rosaries"])).toBe(true);
    expect(markerTypeVisible(map, ["map-type.rosaries"])).toBe(false);
  });
  it("preserves all, none, remembered canonical categories and legacy unlinked preferences", () => {
    expect(atlasMarkerTypes.every(type => markerTypeEnabled(type.id, []))).toBe(true);
    expect(atlasMarkerTypes.every(type => !markerTypeEnabled(type.id, ["category.none"]))).toBe(true);
    expect(markerTypeEnabled("map-type.tools-red", ["category.tools"])).toBe(true);
    expect(markerTypeEnabled("map-type.rosaries", ["category.unknown"])).toBe(true);
    const toggled = toggleMarkerType("map-type.rosaries", ["category.unknown"]);
    expect(markerTypeEnabled("map-type.rosaries", toggled)).toBe(false);
    expect(markerTypeEnabled("map-type.maps", toggled)).toBe(true);
    expect(markerTypeEnabled("category.tools", toggled)).toBe(false);
    expect(toggleMarkerType("map-type.tools-red", ["map-type.tools-red"])).toEqual(["category.none"]);
    expect(uiPreferencesSchema.parse({ ...defaults, mapCategories: toggled }).mapCategories).toEqual(toggled);
  });
  it("shows scoped counts instead of reference totals and exposes bulk controls", () => {
    const changed = vi.fn();
    render(<MapCategoryFilters selection={[]} markers={roomAtlas.locations.filter(marker => marker.sceneId === "Tut_02")} onChange={changed} />);
    const berry = screen.getByRole("checkbox", { name: /Mossberries/ });
    expect(berry).toBeChecked();
    expect(berry.closest("label")).toHaveTextContent("1");
    fireEvent.click(screen.getByRole("button", { name: "Hide all types" }));
    expect(changed).toHaveBeenLastCalledWith(["category.none"]);
    fireEvent.click(screen.getByRole("button", { name: "Show all types" }));
    expect(changed).toHaveBeenLastCalledWith([]);
  });
  it("shares type toggles across scene and world markers and their accessible lists", () => {
    const changed = vi.fn();
    const { unmount } = render(<Preferences changed={changed}><RoomMap target={{ sceneId: "Tut_02", itemId: "item.mossberries.mossberry-1" }} /></Preferences>);
    const scene = screen.getByRole("group", { name: "Tut_02 scene coordinate diagram" });
    expect(within(scene).getByRole("button", { name: "Mossberry #1: unknown" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /Mossberries/ }));
    expect(within(scene).queryByRole("button", { name: "Mossberry #1: unknown" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mossberry #1" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Full Pharloom atlas" }));
    const world = screen.getByRole("group", { name: "Pharloom geographical atlas" });
    expect(within(world).queryByRole("button", { name: "Mossberry #1: unknown" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show all types" }));
    expect(within(world).getByRole("button", { name: "Mossberry #1: unknown" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hide all types" }));
    expect(screen.queryByText("Accessible atlas marker list")).not.toBeInTheDocument();
    expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ mapCategories: ["category.none"] }));
    unmount();
    render(<Preferences selection={["category.none"]} changed={changed}><RoomMap target={{ sceneId: "Tut_02", itemId: "item.mossberries.mossberry-1" }} /></Preferences>);
    expect(screen.getByRole("checkbox", { name: /Mossberries/ })).not.toBeChecked();
    expect(screen.queryByRole("button", { name: "Mossberry #1: unknown" })).not.toBeInTheDocument();
  }, 20000);
});
