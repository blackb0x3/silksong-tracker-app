import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WorldMapMarkers } from "../components/WorldMapLayers";
import { catalog } from "../lib/catalog";
import { guidanceForItem } from "../lib/acquisitionGuidance";
import { savedProgressSchema } from "../lib/ipc";
import { markerState, roomAtlas, visibleMarker } from "../lib/roomAtlas";

const pickups = [
  ["pharloom:extra:1044", "item.collectibles.cogheart-piece-memorium", "Arborium_10"],
  ["pharloom:extra:1045", "item.collectibles.cogheart-piece-whispering-vaults", "Library_16"],
  ["pharloom:extra:1046", "item.collectibles.cogheart-piece-citadel-halls", "Song_26"],
  ["Shadow_Weavehome|Broken SilkShot", "item.collectibles.ruined-tool", "Shadow_Weavehome"],
] as const;
const markers = pickups.map(([markerId]) => {
  const marker = roomAtlas.locations.find(location => location.id === markerId);
  if (!marker) throw new Error(`Missing pickup marker: ${markerId}`);
  return marker;
});
const empty = savedProgressSchema.parse({
  gameVersion: "1.0.30000",
  summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null },
  visitedScenesKnown: false,
  visitedSceneIds: [],
  items: [],
  rooms: [],
});
const filters = { spoilers: true, acts: ["1", "2", "3"], status: "yes", query: "" };

describe("consumed quest pickup completion", () => {
  it("links each existing marker to its own persistent pickup and offline guidance", () => {
    for (const [markerId, itemId, scene] of pickups) {
      const marker = roomAtlas.locations.find(location => location.id === markerId);
      expect(marker?.itemId).toBe(itemId);
      expect(marker?.sceneId).toBe(scene);
      expect(catalog.entries.find(entry => entry.id === itemId)?.rules).toEqual([
        { kind: "sceneDataBool", args: [scene, "Collectable Item Pickup"] },
      ]);
      expect(guidanceForItem(itemId)?.blocks.some(block => block.kind === "step")).toBe(true);
    }
  });

  it("ticks the four locations from normalized pickup facts and clears them on rollback or unavailable evidence", () => {
    const acquired = savedProgressSchema.parse({
      ...empty,
      items: pickups.map(([, id]) => ({ id, acquired: "yes", quantity: null })),
    });
    const placed = markers.map(marker => ({ marker, point: marker.worldPosition ?? { x: marker.x, y: marker.y } }));
    const { rerender } = render(
      <svg><WorldMapMarkers markers={placed} progress={acquired} selectMarker={vi.fn()} /></svg>,
    );
    for (const marker of markers) {
      expect(screen.getByRole("button", { name: `${marker.label}: yes` }).querySelector(".atlas-marker-completed")).toBeInTheDocument();
      expect(visibleMarker(marker, acquired, filters)).toBe(true);
    }
    const rollback = savedProgressSchema.parse({
      ...empty,
      items: pickups.map(([, id]) => ({ id, acquired: "no", quantity: null })),
    });
    for (const progress of [rollback, empty, null]) {
      rerender(<svg><WorldMapMarkers markers={placed} progress={progress} selectMarker={vi.fn()} /></svg>);
      for (const marker of markers) {
        const state = progress === rollback ? "no" : "unknown";
        expect(markerState(marker, progress)).toBe(state);
        expect(screen.getByRole("button", { name: `${marker.label}: ${state}` }).querySelector(".atlas-marker-completed")).not.toBeInTheDocument();
        expect(visibleMarker(marker, progress, filters)).toBe(false);
      }
    }
  });
});
