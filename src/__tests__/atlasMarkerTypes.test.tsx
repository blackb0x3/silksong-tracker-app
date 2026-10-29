import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { atlasMarkerTypes, markerTypeCounts, markerTypeEnabled, markerTypeId, markerTypeVisible, toggleMarkerType } from "../lib/atlasMarkerTypes";
import { roomAtlas } from "../lib/roomAtlas";
import { MapCategoryFilters } from "../components/MapCategoryFilters";
import { uiPreferencesSchema } from "../lib/ipc";

const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: true, mapViewport: null, mapVisitedOnly: false, mapCategories: [] });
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
  it("turns off each current type independently even when a legacy alias is another selected type", () => {
    for (const target of atlasMarkerTypes) {
      const selection = toggleMarkerType(target.id, []);
      const restored = uiPreferencesSchema.parse({ ...defaults, mapCategories: selection }).mapCategories;
      for (const type of atlasMarkerTypes) {
        expect(markerTypeEnabled(type.id, restored), `${target.id} toggled, checking ${type.id}`).toBe(type.id !== target.id);
      }
    }
  });
});
