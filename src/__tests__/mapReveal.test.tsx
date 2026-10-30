import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { mapRevealSchema, savedProgressSchema } from "../lib/ipc";
import { markerInMapPieces, pieceRooms, unlockedMapPieces } from "../lib/mapReveal";
import { roomAtlas } from "../lib/roomAtlas";
import { worldAtlas, type WorldPiece } from "../lib/worldAtlas";
import { WorldMapGeometry } from "../components/WorldMapLayers";
import type * as WorldAtlasModule from "../lib/worldAtlas";
vi.mock("../lib/worldAtlas", async importOriginal => ({ ...await importOriginal<typeof WorldAtlasModule>(), worldAtlasImageUrl: "/test-local-sheet.webp" }));
const reveal = { mappedSceneIds: [], allRooms: false, hasQuill: true, values: { HasMossGrottoMap: true } };
function progress(mapReveal: unknown = reveal) {
  return savedProgressSchema.parse({ gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null }, items: [], rooms: [], visitedScenesKnown: true, visitedSceneIds: ["Tut_01_chest"], mapReveal });
}
describe("saved map unlocks", () => {
  it("distinguishes purchased rough maps, quill mapping and visited-only records", () => {
    const rough = unlockedMapPieces(progress());
    expect(rough.find(piece => piece.sceneId === "Tut_02")?.cellIndex).toBe(142);
    expect(rough.some(piece => piece.sceneId === "Tut_01_chest")).toBe(false);
    const mapped = { ...reveal, mappedSceneIds: ["Tut_02", "Tut_01_chest"] };
    const full = unlockedMapPieces(progress(mapped));
    expect(full.find(piece => piece.sceneId === "Tut_02")?.cellIndex).toBe(141);
    expect(full.some(piece => piece.sceneId === "Tut_01_chest")).toBe(true);
    const noQuill = unlockedMapPieces(progress({ ...mapped, hasQuill: false }));
    expect(noQuill.find(piece => piece.sceneId === "Tut_02")?.cellIndex).toBe(142);
    expect(noQuill.some(piece => piece.sceneId === "Tut_01_chest")).toBe(false);
    expect(unlockedMapPieces(progress({ ...mapped, values: { HasMossGrottoMap: false } }))).toEqual([]);
    expect(unlockedMapPieces(progress()).some(piece => piece.sceneId === "Tut_01_chest")).toBe(false); // rollback
  });
  it("fails closed for unknown data and does not apply case-insensitive mapping guesses", () => {
    expect(unlockedMapPieces(null)).toEqual([]);
    expect(unlockedMapPieces(progress(null))).toEqual([]);
    expect(unlockedMapPieces(progress({ ...reveal, values: {} }))).toEqual([]);
    expect(unlockedMapPieces(progress({ ...reveal, mappedSceneIds: null, hasQuill: null }))).toEqual([]);
    expect(unlockedMapPieces(progress({ ...reveal, mappedSceneIds: ["tut_01_chest"] })).some(piece => piece.sceneId === "Tut_01_chest")).toBe(false);
  });
  it("honors all-parts dependencies and saved hidden-piece conditions", () => {
    const base = { ...reveal, values: { HasDustpensMap: true, HasAbyssMap: true, HasWhiteFlower: false, SeenDivingBellGoneAbyss: false }, mappedSceneIds: ["Dust_05", "Abyss_03"] };
    expect(unlockedMapPieces(progress(base)).some(piece => piece.sceneId === "Dust_05_2")).toBe(false);
    const complete = unlockedMapPieces(progress({ ...base, mappedSceneIds: [...base.mappedSceneIds, "Dust_Maze_08_completed"] }));
    expect(complete.some(piece => piece.sceneId === "Dust_05_2")).toBe(true);
    expect(complete.find(piece => piece.sceneId === "Abyss_03_bell_broken")?.cellIndex).toBe(132);
    expect(unlockedMapPieces(progress({ ...base, values: { ...base.values, SeenDivingBellGoneAbyss: true } })).some(piece => piece.sceneId === "Abyss_03_bell_broken")).toBe(false);
  });
  it("shares piece filtering between world artwork and marker disclosure", () => {
    const room = roomAtlas.rooms.find(room => room.id === "Tut_02");
    const marker = roomAtlas.locations.find(marker => marker.sceneId === "Tut_02");
    if (!room || !marker) throw new Error("Expected independent factual scene fixture");
    const pieces = unlockedMapPieces(progress({ ...reveal, mappedSceneIds: ["Tut_02"] }));
    expect(pieceRooms(pieces).has(room.id)).toBe(true);
    expect(markerInMapPieces(marker, room, [])).toBe(false);
    expect(markerInMapPieces(marker, room, pieces)).toBe(true);
    const { container, rerender } = render(<svg><WorldMapGeometry pieces={pieces} rooms={[]} clipId="test" clipped imageAvailable showBounds={false} imageError={vi.fn()} /></svg>);
    expect(container.querySelectorAll("image")).toHaveLength(pieces.length);
    rerender(<svg><WorldMapGeometry pieces={[]} rooms={[]} clipId="test" clipped imageAvailable showBounds={false} imageError={vi.fn()} /></svg>);
    expect(container.querySelectorAll("image")).toHaveLength(0);
    const unrelated: WorldPiece[] = [{ sceneId: "other", ownerSceneId: "other", region: "Tut", cellIndex: pieces[0]?.cellIndex ?? 0 }];
    expect(markerInMapPieces(marker, room, unrelated)).toBe(false);
    expect(worldAtlas.pieces.length).toBe(733); // Whole-map baseline remains intact.
  });
  it("validates map IPC without allowing malformed records or unbounded values", () => {
    expect(mapRevealSchema.parse(reveal)).toEqual(reveal);
    for (const value of [{ ...reveal, hasQuill: 1 }, { ...reveal, mappedSceneIds: [4] }, { ...reveal, values: { flag: [] } }, { ...reveal, values: { crest: "x".repeat(257) } }, { ...reveal, extra: true }]) {
      expect(mapRevealSchema.safeParse(value).success).toBe(false);
    }
  });
});
