import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WorldMap } from "../components/WorldMap";
import { worldAtlas, worldAtlasSchema, worldPoint, worldRoom } from "../lib/worldAtlas";
import { roomAtlas } from "../lib/roomAtlas";
import type { SavedProgress } from "../lib/ipc";

vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => ({ value: { mapViewport: null }, update: vi.fn(), loaded: false }) }));
const filters = { spoilers: true, acts: ["1", "2", "3"], status: "all", query: "" };
const progress: SavedProgress = { gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: 0 }, visitedScenesKnown: true, visitedSceneIds: ["Tut_02"], items: [], rooms: [] };

describe("geographic atlas", () => {
  it("retains exact source placement and maps local points with upward game Y", () => {
    const room = worldRoom("Abyss_01");
    expect(room).toMatchObject({ x: 1177.2, y: 1804.1, width: 37, height: 126.7 });
    expect(worldRoom("abyss_01")).toEqual(room);
    const local = { id: "Abyss_01", width: 100, height: 200 };
    const marker = { id: "test", itemId: null, label: "Test", sceneId: local.id, x: 25, y: 150 };
    expect(worldPoint(marker, local)?.x).toBeCloseTo(1186.45);
    expect(worldPoint(marker, local)?.y).toBeCloseTo(1835.775);
    expect(worldPoint({ ...marker, x: -1 }, local)).toBeNull();
    expect(worldPoint({ ...marker, sceneId: "missing" }, local)).toBeNull();
    expect(worldPoint({ ...marker, sceneId: "Bone_12" }, { ...local, id: "Bone_12" })).toBeNull();
  });
  it("rejects unsafe or mismatched sheet references", () => {
    expect(worldAtlasSchema.safeParse({ ...worldAtlas, rooms: [...worldAtlas.rooms, worldAtlas.rooms[0]] }).success).toBe(false);
    expect(worldAtlasSchema.safeParse({ ...worldAtlas, cells: [{ x: 0, y: 0, width: Infinity, height: 10, sheetX: 0, sheetY: 0 }] }).success).toBe(false);
    expect(worldAtlasSchema.safeParse({ ...worldAtlas, pieces: [{ sceneId: "x", ownerSceneId: null, region: "Tut", cellIndex: worldAtlas.cells.length }] }).success).toBe(false);
    expect(worldAtlasSchema.safeParse({ ...worldAtlas, cells: [{ x: 0, y: 0, width: 10, height: 10, sheetX: worldAtlas.sheetWidth, sheetY: 0 }] }).success).toBe(false);
  });
  it("shares selection and keyboard map controls, and omits filtered scenes", () => {
    const select = vi.fn();
    const rooms = roomAtlas.rooms.filter(room => room.id === "Tut_02");
    render(<WorldMap rooms={rooms} selectedId={null} onSelect={select} progress={progress} filters={filters} categories={["category.none"]} showBounds />);
    const map = screen.getByRole("group", { name: "Pharloom geographical atlas" });
    const original = map.getAttribute("viewBox");
    fireEvent.keyDown(map, { key: "+" });
    expect(map.getAttribute("viewBox")).not.toBe(original);
    fireEvent.keyDown(map, { key: "Home" });
    expect(map.getAttribute("viewBox")).toBe(original);
    fireEvent.click(screen.getByRole("button", { name: /Select Moss Grotto · Tut_02/ }));
    expect(select).toHaveBeenCalledWith("Tut_02");
    expect(screen.queryByRole("button", { name: /Select.*Abyss/ })).not.toBeInTheDocument();
    expect(screen.getByText(/0 visible item markers/)).toBeInTheDocument();
  });
});
