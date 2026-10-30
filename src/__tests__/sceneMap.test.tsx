import { fireEvent, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { WorldMapGeometry } from "../components/WorldMapLayers";
import { sceneDisplayName, sceneRegionName } from "../lib/sceneMap";
import type * as WorldAtlasModule from "../lib/worldAtlas";
import { worldAtlas } from "../lib/worldAtlas";

vi.mock("../lib/worldAtlas", async importOriginal => ({
  ...await importOriginal<typeof WorldAtlasModule>(),
  worldAtlasImageUrl: "/test-local-sheet.webp",
}));

it("retains exact jigsaw sprite crops and image error recovery without room hit targets", () => {
  const pieces = worldAtlas.pieces.filter(piece => piece.ownerSceneId === "Tut_02");
  expect(pieces.length).toBeGreaterThan(0);
  const onError = vi.fn();
  const { container } = render(<svg><WorldMapGeometry pieces={pieces} rooms={[]} clipId="map" clipped={false} imageAvailable showBounds={false} imageError={onError} /></svg>);
  const crops = container.querySelectorAll("svg svg");
  expect(crops).toHaveLength(pieces.length);
  pieces.forEach((piece, index) => {
    const cell = worldAtlas.cells[piece.cellIndex]!;
    expect(crops[index]).toHaveAttribute("x", String(cell.x));
    expect(crops[index]).toHaveAttribute("y", String(cell.y));
    expect(crops[index]).toHaveAttribute("viewBox", `${cell.sheetX} ${cell.sheetY} ${cell.width} ${cell.height}`);
  });
  expect(container.querySelector("image")).toHaveAttribute("href", "/test-local-sheet.webp");
  expect(container.querySelector("image")).toHaveAttribute("width", String(worldAtlas.sheetWidth));
  fireEvent.error(container.querySelector("image")!);
  expect(onError).toHaveBeenCalledOnce();
  expect(container.querySelector('[role="button"]')).toBeNull();
});

it("retains map-group names with stable scene IDs without inventing unnamed places", () => {
  expect(sceneRegionName("Tut_02")).toBe("Moss Grotto");
  expect(sceneDisplayName("Tut_02")).toBe("Moss Grotto · Tut_02");
  expect(sceneDisplayName("No_Map_Record")).toBe("No_Map_Record");
});
