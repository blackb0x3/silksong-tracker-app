import { ProgressCategory } from "../components/ProgressCategory";
import { goalCounts, unavailableAlternative, matchesFilters } from "../lib/progressSelectors";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { WorldMapMarkers } from "../components/WorldMapLayers";
import { roomAtlas, markerState, visibleMarker } from "../lib/roomAtlas";
import { savedProgressSchema } from "../lib/ipc";
import { catalog } from "../lib/catalog";
import { guidanceForItem } from "../lib/acquisitionGuidance";
import { markerStatusLabel } from "../lib/atlasMarkerGroups";
import { AtlasLocationSummary } from "../components/AtlasLocationSummary";
import { LocationDetailsContent } from "../components/LocationDetails";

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
  expect(screen.getAllByRole("button").every(button => button.querySelector(".atlas-marker-completed") !== null)).toBe(true);
  rerender(<svg><WorldMapMarkers markers={markers} progress={null} selectMarker={vi.fn()} /></svg>);
  for (const { marker } of markers) {
    expect(markerState(marker, null)).toBe("unknown");
    expect(visibleMarker(marker, null, filters)).toBe(false);
  }
});

it.each([
  ["forge", "pharloom:tools:silkshot"],
  ["architect", "pharloom:tools:silkshot:architect"],
  ["weaver", "pharloom:tools:silkshot:original"],
])("shows the owned %s repair on the atlas and the aggregate in Progress", (variant, ownedMarkerId) => {
  const entries = catalog.entries.filter(entry => entry.id === "item.tools.silkshot" || entry.variantOf === "item.tools.silkshot");
  const items = entries.map(entry => ({
    id: entry.id,
    acquired: entry.id === "item.tools.silkshot" || entry.id === `item.tools.silkshot-${variant}` ? "yes" : "unknown",
    quantity: null,
  }));
  const progress = savedProgressSchema.parse({
    gameVersion: "1.0.30000",
    summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null },
    visitedScenesKnown: false, visitedSceneIds: [], rooms: [], items,
  });
  const states = new Map(progress.items.map(item => [item.id, item]));
  const category = catalog.categories.find(category => category.id === "category.tools");
  if (!category) throw new Error("Missing tools category");
  const markers = roomAtlas.locations.filter(marker => marker.id.startsWith("pharloom:tools:silkshot"));
  expect(markers).toHaveLength(3);
  render(<>
    <ProgressCategory category={category} all={entries} entries={entries} applicable={entries} states={states} spoilers={false} selectedId={null} select={vi.fn()} />
    <svg><WorldMapMarkers markers={markers.map(marker => ({ marker, point: { x: marker.x, y: marker.y } }))} progress={progress} selectMarker={vi.fn()} /></svg>
  </>);
  expect(screen.getByRole("button", { name: "Silkshot: Completed" })).toHaveTextContent("✓");
  expect(goalCounts(entries, states)).toEqual({ total: 1, yes: 1, no: 0, unknown: 0 });
  expect(entries.filter(entry => unavailableAlternative(entry, entries, states))).toHaveLength(2);
  const act = variant === "forge" ? "1" : "2";
  const visible = entries.filter(entry => matchesFilters(entry, states.get(entry.id), { acts: [act], status: "yes", query: "", spoilers: false }));
  expect(visible.map(entry => entry.id).sort()).toEqual(["item.tools.silkshot", `item.tools.silkshot-${variant}`].sort());
  for (const marker of markers) {
    const owned = marker.id === ownedMarkerId;
    expect(markerState(marker, progress)).toBe("yes");
    expect(markerStatusLabel(marker, progress)).toBe(owned ? "Completed" : "Completed via alternative");
    expect(visibleMarker(marker, progress, { acts: ["1", "2", "3"], status: "yes", query: "", spoilers: false })).toBe(true);
    expect(visibleMarker(marker, progress, { acts: ["1", "2", "3"], status: "all", query: "", spoilers: true, showCollected: false })).toBe(false);
    const button = screen.getByRole("button", { name: `${marker.label}: yes` });
    expect(button.querySelector(".atlas-marker-completed")).not.toBeNull();
    expect(progress.items.find(item => item.id === marker.itemId)?.acquired).toBe(owned ? "yes" : "unknown");
  }
});

it("explains a cleared alternative in both the map preview and full details", () => {
  const marker = roomAtlas.locations.find(marker => marker.itemId === "item.tools.silkshot-forge");
  if (!marker) throw new Error("Missing Forge marker");
  const progress = savedProgressSchema.parse({
    gameVersion: "1.0.30000",
    summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null },
    visitedScenesKnown: false, visitedSceneIds: [], rooms: [],
    items: [{ id: "item.tools.silkshot-weaver", acquired: "yes", quantity: null }],
  });
  render(<><AtlasLocationSummary marker={marker} progress={progress} /><LocationDetailsContent marker={marker} progress={progress} /></>);
  expect(screen.getAllByText("Completed via alternative")).toHaveLength(2);
  expect(screen.getByText(/this specific variant was not recorded as acquired/)).toBeInTheDocument();
  const rollback = { ...progress, items: progress.items.map(item => ({ ...item, acquired: "unknown" as const })) };
  expect(markerState(marker, rollback)).toBe("unknown");
  expect(markerState(marker, null)).toBe("unknown");
  expect(markerState(marker, { ...progress, items: [{ ...progress.items[0]!, id: "item.tools.silkshot" }] })).toBe("unknown");
});

it("clears exclusive quills but not upgrade variants from a shared parent", () => {
  const template = roomAtlas.locations[0]!;
  const progress = savedProgressSchema.parse({
    gameVersion: "1.0.30000",
    summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null },
    visitedScenesKnown: false, visitedSceneIds: [], rooms: [],
    items: ["item.mapping-supplies.quill-white", "item.tools.curveclaw", "item.tools.curveclaw-curvesickle"].map(id => ({ id, acquired: "yes", quantity: null })),
  });
  expect(markerState({ ...template, itemId: "item.mapping-supplies.quill-red" }, progress)).toBe("yes");
  expect(markerState({ ...template, itemId: "item.tools.curvesickle" }, progress)).toBe("unknown");
  expect(markerState({ ...template, itemId: null }, progress)).toBe("unknown");
});
