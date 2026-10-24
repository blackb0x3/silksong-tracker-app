import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SceneMapLayer } from "../components/SceneMapLayer";
import { fitSceneMap, localMapCell, sceneDisplayName, sceneMapCells, sceneRegionName } from "../lib/sceneMap";
import { roomAtlas } from "../lib/roomAtlas";
import type * as WorldAtlasModule from "../lib/worldAtlas";
import { worldAtlas, worldRoom, worldPoint } from "../lib/worldAtlas";

vi.mock("../lib/worldAtlas", async importOriginal => ({
  ...await importOriginal<typeof WorldAtlasModule>(),
  worldAtlasImageUrl: "/test-local-sheet.webp",
}));

describe("individual scene map", () => {
  it("maps a sprite crop into local marker space without flipping its map Y", () => {
    const placement = { sceneId: "Scene", x: 200, y: 100, width: 80, height: 40, region: "test" };
    const room = { id: "Scene", width: 160, height: 120 };
    const cell = { x: 220, y: 110, width: 40, height: 20, sheetX: 7, sheetY: 9 };
    expect(localMapCell(cell, placement, room)).toEqual({ x: 40, y: 30, width: 80, height: 60, sheetX: 7, sheetY: 9, sheetWidth: 40, sheetHeight: 20 });
    expect(localMapCell(cell, { ...placement, width: 0 }, room)).toBeNull();
    expect(localMapCell(cell, { ...placement, sceneId: "Different" }, room)).toBeNull();
    expect(localMapCell({ ...cell, x: NaN }, placement, room)).toBeNull();
  });
  it("keeps real Moss Grotto artwork and canonical pickup in the same coordinate system", () => {
    const room = roomAtlas.rooms.find(room => room.id === "Tut_02");
    const placement = worldRoom("Tut_02");
    const marker = roomAtlas.locations.find(marker => marker.sceneId === "Tut_02");
    expect(room).toBeDefined(); expect(placement).toBeDefined(); expect(marker).toBeDefined();
    if (!room || !placement || !marker) throw new Error("Required factual scene fixture missing");
    expect(sceneMapCells(room).length).toBeGreaterThan(0);
    const point = worldPoint(marker, room);
    expect(point).not.toBeNull();
    if (!point) throw new Error("Expected exact marker transform");
    expect((point.x - placement.x) / placement.width * room.width).toBeCloseTo(marker.x);
    expect((point.y - placement.y) / placement.height * room.height).toBeCloseTo(room.height - marker.y);
    const onError = vi.fn();
    const { container } = render(<svg><SceneMapLayer room={room} onError={onError} /></svg>);
    expect(container.querySelectorAll("image").length).toBe(sceneMapCells(room).length);
    expect(container.querySelector("image")).toHaveAttribute("href", "/test-local-sheet.webp");
    expect(container.querySelector("image")).toHaveAttribute("width", String(worldAtlas.sheetWidth));
    const image = container.querySelector("image");
    if (!image) throw new Error("Expected local map image");
    fireEvent.error(image);
    expect(onError).toHaveBeenCalledOnce();
  });
  it("fits scene subparts that extend beyond the original compass bounds", () => {
    const room = roomAtlas.rooms.find(room => room.id === "Aqueduct_04");
    if (!room) throw new Error("Required factual scene fixture missing");
    const view = fitSceneMap(room);
    for (const cell of sceneMapCells(room)) {
      expect(cell.x).toBeGreaterThanOrEqual(view.x);
      expect(cell.y).toBeGreaterThanOrEqual(view.y);
      expect(cell.x + cell.width).toBeLessThanOrEqual(view.x + view.width);
      expect(cell.y + cell.height).toBeLessThanOrEqual(view.y + view.height);
    }
  });
  it("uses map-group names with stable scene IDs and does not invent unmapped geometry", () => {
    expect(sceneRegionName("Tut_02")).toBe("Moss Grotto");
    expect(sceneDisplayName("Tut_02")).toBe("Moss Grotto · Tut_02");
    expect(sceneDisplayName("No_Map_Record")).toBe("No_Map_Record");
    expect(sceneMapCells({ id: "No_Map_Record", width: 100, height: 100 })).toEqual([]);
  });
});
