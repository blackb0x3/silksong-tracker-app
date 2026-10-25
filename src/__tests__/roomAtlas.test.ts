import { createElement } from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { RoomMap } from "../components/RoomMap";
import { describe, expect, it, vi } from "vitest";
import { fitRoom, inBounds, markerState, roomAtlas, roomAtlasSchema, visibleMarker, visitedState, zoomViewport } from "../lib/roomAtlas";
import type { SavedProgress } from "../lib/ipc";
const progress: SavedProgress = { gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: 0 }, visitedScenesKnown: true, visitedSceneIds: ["Bone_12"], items: [{ id: "item.tools.straight-pin", acquired: "yes", quantity: null, discovered: "yes", active: "unknown" }], rooms: [] };
const marker = { id: "Bone_12|Straight Pin", sceneId: "Bone_12", label: "Straight Pin", itemId: "item.tools.straight-pin", x: 5, y: 10 };
const filters = { acts: ["1", "2", "3"], status: "all", query: "", spoilers: false };
describe("room atlas", () => {
  it("retains source measurements and culls the documented anomalous point", () => {
    const rooms = new Map(roomAtlas.rooms.map(room => [room.id, room]));
    expect(roomAtlas.rooms).toHaveLength(565);
    expect(roomAtlas.locations).toHaveLength(3217);
    expect(roomAtlas.locations.some(point => point.id === "Belltown_Shrine|ability_Needolin" && !inBounds(point, rooms.get(point.sceneId)!))).toBe(true);
  });
  it("rejects nonfinite coordinates and broken identities", () => {
    expect(roomAtlasSchema.safeParse({ ...roomAtlas, locations: [{ ...marker, itemId: "item.missing" }] }).success).toBe(false);
    expect(roomAtlasSchema.safeParse({ ...roomAtlas, rooms: [{ id: "x", width: Infinity, height: 2 }] }).success).toBe(false);
    expect(roomAtlasSchema.safeParse({ ...roomAtlas, locations: [marker, marker] }).success).toBe(false);
    expect(roomAtlasSchema.safeParse({ ...roomAtlas, locations: [{ ...marker, x: NaN }] }).success).toBe(false);
    expect(roomAtlasSchema.safeParse({ ...roomAtlas, locations: [{ ...marker, sceneId: "missing" }] }).success).toBe(false);
  });
  it("distinguishes unavailable visit records from unvisited scenes", () => {
    expect(visitedState("Bone_12", null)).toBe("unknown");
    expect(visitedState("Bone_12", { ...progress, visitedScenesKnown: false })).toBe("unknown");
    expect(visitedState("Bone_12", progress)).toBe("yes");
    expect(visitedState("Tut_01", progress)).toBe("no");
  });
  it("conceals unknown and missing markers until explicit reveal and shares status filtering", () => {
    expect(visibleMarker(marker, null, filters)).toBe(false);
    expect(visibleMarker(marker, progress, filters)).toBe(true);
    expect(visibleMarker(marker, progress, { ...filters, status: "no" })).toBe(false);
    const unlinked = { ...marker, itemId: null };
    expect(markerState(unlinked, progress)).toBe("unknown");
    expect(visibleMarker(unlinked, progress, filters)).toBe(false);
    expect(visibleMarker(unlinked, progress, { ...filters, spoilers: true, status: "unknown" })).toBe(true);
    expect(visibleMarker(unlinked, progress, { ...filters, spoilers: true, status: "yes" })).toBe(false);
    expect(visibleMarker(marker, progress, { ...filters, acts: [] })).toBe(false);
  });
  it("keeps zoom finite, bounded and centered", () => {
    const room = { id: "test", width: 120, height: 60 };
    const fitted = fitRoom(room);
    expect(fitted).toEqual({ x: -6, y: -3, width: 132, height: 66 });
    const zoomed = zoomViewport(fitted, .5, room);
    expect(zoomed.x + zoomed.width / 2).toBeCloseTo(60);
    expect(zoomed.y + zoomed.height / 2).toBeCloseTo(30);
    expect(zoomViewport(fitted, Infinity, room)).toEqual(fitted);
    expect(zoomViewport(fitted, 0, room)).toEqual(fitted);
    expect(zoomViewport(fitted, 100, room).width).toBe(360);
    expect(zoomViewport(fitted, .0001, room).width).toBeCloseTo(6);
    expect(inBounds({ ...marker, x: -1 }, { id: "Bone_12", width: 100, height: 100 })).toBe(false);
  });
});

vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: { progress: { ...progress, items: [] } } }) }));
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => ({ value: { spoilers: false, status: "all", acts: ["1", "2", "3"], mapViewport: { sceneId: "Tut_02", x: 0, y: 0, width: 100, height: 100 }, mapVisitedOnly: false, mapCategories: [] }, update: vi.fn() }) }));
it("opens a real scene diagram and resets keyboard zoom and shows uncollected markers in whole coverage", () => {
  render(createElement(RoomMap));
  expect(screen.getByRole("radio", { name: "Individual scene" })).toBeChecked();
  fireEvent.change(screen.getByRole("searchbox", { name: "Find scene or visible item" }), { target: { value: "Bone_12" } });
  fireEvent.click(screen.getByRole("button", { name: "The Marrow · Bone_12 ✓" }));
  const diagram = screen.getByRole("group", { name: "Bone_12 scene coordinate diagram" });
  const original = diagram.getAttribute("viewBox");
  fireEvent.keyDown(diagram, { key: "+" });
  expect(diagram.getAttribute("viewBox")).not.toBe(original);
  fireEvent.keyDown(diagram, { key: "Home" });
  expect(diagram.getAttribute("viewBox")).toBe(original);
  expect(screen.queryByText("0 visible markers.")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Straight Pin: unknown" })).toBeInTheDocument();
  cleanup();
});

it("searches the canonical item name even when its internal marker label differs", () => {
  const pin = roomAtlas.locations.find(marker => marker.itemId === "item.tools.threefold-pin")!;
  const saved = { ...progress, items: [{ id: "item.tools.threefold-pin", acquired: "yes" as const, quantity: null, discovered: "unknown" as const, active: "unknown" as const }] };
  expect(visibleMarker(pin, saved, { ...filters, query: "Threefold Pin" })).toBe(true);
});
