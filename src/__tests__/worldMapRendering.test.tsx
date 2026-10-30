import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { WorldMap } from "../components/WorldMap";
import { markerState, roomAtlas, visibleMarker } from "../lib/roomAtlas";
import type { SavedProgress } from "../lib/ipc";

vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => ({ value: { mapViewport: null }, update: vi.fn(), loaded: false }) }));
const filters = { spoilers: true, acts: ["1", "2", "3"], status: "all", query: "" };
const progress: SavedProgress = { gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: 0 }, visitedScenesKnown: true, visitedSceneIds: [], items: [], rooms: [] };
const rooms = roomAtlas.rooms.filter(room => room.id === "Tut_02" || room.id === "Tut_01");

it("pans and zooms without rewriting static marker or artwork subtrees", () => {
  const { container } = render(<WorldMap rooms={rooms} progress={progress} filters={filters} categories={[]} showBounds={false} />);
  const map = screen.getByRole("group", { name: "Pharloom geographical atlas" });
  const geometry = container.querySelector(".world-map-geometry")!;
  const markers = container.querySelector(".world-map-markers")!;
  const markerCount = markers.querySelectorAll('[role="button"]').length;
  expect(markerCount).toBeGreaterThan(0);
  const observer = new MutationObserver(() => {});
  observer.observe(geometry, { subtree: true, childList: true, attributes: true, characterData: true });
  observer.observe(markers, { subtree: true, childList: true, attributes: true, characterData: true });
  const initial = map.getAttribute("viewBox");
  fireEvent.keyDown(map, { key: "ArrowRight" });
  expect(map.getAttribute("viewBox")).not.toBe(initial);
  fireEvent.wheel(map, { deltaY: -100 });
  expect(observer.takeRecords()).toHaveLength(0);
  expect(markers.querySelectorAll('[role="button"]')).toHaveLength(markerCount);
  observer.disconnect();
});

it("focuses an explicitly requested item without replacing the viewport or resetting subsequent pans", () => {
  const props = { rooms, progress, filters, categories: [], showBounds: false };
  const { rerender } = render(<WorldMap {...props} target={null} />);
  const map = screen.getByRole("group", { name: "Pharloom geographical atlas" });
  const wholeView = map.getAttribute("viewBox");
  rerender(<WorldMap {...props} target={{ sceneId: "Tut_02", itemId: "item.mossberries.mossberry-1" }} />);
  expect(screen.getByRole("group", { name: "Pharloom geographical atlas" })).toBe(map);
  expect(map.getAttribute("viewBox")).not.toBe(wholeView);
  fireEvent.keyDown(map, { key: "ArrowRight" });
  const panned = map.getAttribute("viewBox");
  rerender(<WorldMap {...props} target={{ sceneId: "Tut_02", itemId: "item.mossberries.mossberry-1" }} filters={{ ...filters, query: "Mossberry" }} />);
  expect(map.getAttribute("viewBox")).toBe(panned);
  rerender(<WorldMap {...props} target={null} />);
  expect(map.getAttribute("viewBox")).toBe(panned);
});

it("refreshes indexed marker facts for rollback, new profiles and missing fields", () => {
  const marker = roomAtlas.locations.find(item => item.itemId !== null)!;
  const yes = { ...progress, items: [{ id: marker.itemId!, acquired: "yes" as const, quantity: null, discovered: "unknown" as const, active: "unknown" as const }] };
  const rollback = { ...yes, items: [{ ...yes.items[0]!, acquired: "no" as const }] };
  expect(markerState(marker, yes)).toBe("yes");
  expect(visibleMarker(marker, yes, { ...filters, status: "yes" })).toBe(true);
  expect(markerState(marker, rollback)).toBe("no");
  expect(visibleMarker(marker, rollback, { ...filters, status: "yes" })).toBe(false);
  expect(markerState(marker, progress)).toBe("unknown");
  expect(markerState(marker, null)).toBe("unknown");
  expect(markerState(marker, yes)).toBe("yes");
});
