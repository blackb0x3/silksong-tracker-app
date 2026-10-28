import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { WorldMapMarkers } from "../components/WorldMapLayers";
import { roomAtlas, markerState, visibleMarker } from "../lib/roomAtlas";
import { savedProgressSchema } from "../lib/ipc";
import { catalog } from "../lib/catalog";
import { guidanceForItem } from "../lib/acquisitionGuidance";

const identities = [
  ["Song_Enclave|Ward Key", "item.keys.white-key"],
  ["pharloom:piece:44", "item.memory-lockets.memory-locket-bone-bottom"],
  ["pharloom:piece:44:found", "item.memory-lockets.memory-locket-bone-bottom"],
  ["pharloom:piece:104", "item.upgrades.tool-pouch-upgrade-2"],
  ["pharloom:piece:26", "item.spool-fragments.spool-fragment-7"],
  ["pharloom:piece:117", "item.collectibles.conjoined-heart"],
  ["pharloom:arts:beastling-call", "item.abilities.beastling-call"],
  ["pharloom:arts:elegy-of-the-deep", "item.abilities.elegy-of-the-deep"],
  ["pharloom:extra:1395", "item.keys.diving-bell-key"],
  ["pharloom:extra:1396", "item.keys.bellhome-key"],
  ["pharloom:extra:1397", "item.collectibles.crawbell"],
  ["Room_CrowCourt_02|Crawbell", "item.collectibles.crawbell"],
  ["Abyss_08|Farsight", "item.collectibles.farsight"],
  ["Arborium_07|Materium", "item.collectibles.materium"],
  ["pharloom:extra:1404", "item.silkeaters.silkeater-underworks"],
] as const;

it("joins reviewed pickups and alternate reward routes without conflating acquisition with installation or deposit", () => {
  for (const [markerId, itemId] of identities) {
    expect(roomAtlas.locations.find(marker => marker.id === markerId)?.itemId).toBe(itemId);
    expect(guidanceForItem(itemId)?.blocks.length).toBeGreaterThan(0);
  }
  expect(catalog.entries.find(entry => entry.id === "item.bellhome.farsight")?.rules)
    .toEqual([{ kind: "flag", args: ["ConstructedFarsight"] }]);
  expect(catalog.entries.find(entry => entry.id === "item.mementos.conjoined-heart")?.rules)
    .toEqual([{ kind: "mementoDeposit", args: ["Clover Heart"] }]);
});

it("ticks and filters White Key and both Memory Locket routes using the shared saved facts", () => {
  const markers = identities.slice(0, 3).map(([id]) => {
    const marker = roomAtlas.locations.find(marker => marker.id === id);
    if (!marker) throw new Error("Missing reviewed marker");
    return { marker, point: { x: marker.x, y: marker.y } };
  });
  const progress = savedProgressSchema.parse({
    gameVersion: "1.0.30000",
    summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null },
    visitedScenesKnown: false, visitedSceneIds: [], rooms: [],
    items: [...new Set(identities.slice(0, 3).map(([, id]) => id))].map(id => ({ id, acquired: "yes", quantity: null })),
  });
  const { rerender } = render(<svg><WorldMapMarkers markers={markers} progress={progress} selectMarker={vi.fn()} /></svg>);
  const filters = { spoilers: true, acts: ["1", "2", "3"], status: "yes", query: "" };
  for (const { marker } of markers) {
    expect(markerState(marker, progress)).toBe("yes");
    expect(visibleMarker(marker, progress, filters)).toBe(true);
  }
  expect(screen.getAllByRole("button").every(button => button.querySelector("text")?.textContent === "✓")).toBe(true);
  rerender(<svg><WorldMapMarkers markers={markers} progress={null} selectMarker={vi.fn()} /></svg>);
  for (const { marker } of markers) {
    expect(markerState(marker, null)).toBe("unknown");
    expect(visibleMarker(marker, null, filters)).toBe(false);
  }
});
