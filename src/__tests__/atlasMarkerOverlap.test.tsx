import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { RoomMap } from "../components/RoomMap";
import { WorldMap } from "../components/WorldMap";
import { WorldMapMarkers } from "../components/WorldMapLayers";
import { groupAtlasMarkers, markerGroupSummary } from "../lib/atlasMarkerGroups";
import { roomAtlas, type AtlasMarker } from "../lib/roomAtlas";
import { savedProgressSchema, uiPreferencesSchema } from "../lib/ipc";

const progress = savedProgressSchema.parse({
  gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null },
  visitedScenesKnown: false, visitedSceneIds: [], rooms: [],
  items: [7, 18, 19].map(number => ({ id: `item.mask-shards.mask-shard-${number}`, acquired: number === 18 ? "no" : "yes", quantity: null })),
});
const preferences = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["3"], status: "all", spoilers: true, mapViewport: null, mapVisitedOnly: false, mapUnlockedOnly: false, mapCategories: ["category.mask-shards"] });
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => ({ value: preferences, update: vi.fn(), loaded: false, error: false }) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: { generation: 1, progress }, unavailable: false }) }));
const room = roomAtlas.rooms.find(room => room.id === "Belltown")!;
const rewards = ["pharloom:piece:17", "pharloom:piece:18"].map(id => roomAtlas.locations.find(marker => marker.id === id)!);
const filters = { acts: ["3"], status: "all", spoilers: true, query: "" };
const originalMatrix = Object.getOwnPropertyDescriptor(SVGSVGElement.prototype, "getScreenCTM");
afterEach(() => {
  if (originalMatrix) Object.defineProperty(SVGSVGElement.prototype, "getScreenCTM", originalMatrix);
  else Reflect.deleteProperty(SVGSVGElement.prototype, "getScreenCTM");
});

it.each(["scene", "world"])("exposes both Bellhart rewards through %s overlap chooser and accessible list", mode => {
  expect(rewards.map(marker => [marker.x, marker.y])).toEqual([[49.303769, 6.07438], [49.303769, 6.07438]]);
  expect(rewards.map(marker => marker.worldPosition)).toEqual([{ x: 1169, y: 1239.2 }, { x: 1169, y: 1239.2 }]);
  render(mode === "scene"
    ? <RoomMap target={{ sceneId: "Belltown", itemId: "item.mask-shards.mask-shard-18" }} />
    : <WorldMap rooms={[room]} selectedId={room.id} onSelect={vi.fn()} progress={progress} filters={filters} categories={["category.mask-shards"]} showBounds={false} />);
  const group = screen.getByRole("button", { name: "2 overlapping locations: 1 completed, 1 missing, 0 unknown" });
  expect(group.querySelector("circle")).toHaveClass("state-mixed");
  expect(group.querySelector("text")).toHaveTextContent("2");
  group.focus();
  fireEvent.keyDown(group, { key: "Enter" });
  const choices = screen.getByRole("list", { name: "Overlapping locations" });
  const missing = within(choices).getByRole("button", { name: /Mask Shard #18.*The Hidden Hunter.*Missing/ });
  const completed = within(choices).getByRole("button", { name: /Mask Shard #19.*Dark Hearts.*Completed/ });
  completed.focus();
  fireEvent.click(completed);
  expect(completed).toHaveAttribute("aria-pressed", "true");
  expect(completed).toHaveFocus();
  fireEvent.click(missing);
  expect(missing).toHaveAttribute("aria-pressed", "true");
  fireEvent.keyDown(missing, { key: "Escape" });
  expect(screen.queryByRole("list", { name: "Overlapping locations" })).not.toBeInTheDocument();
  expect(group).toHaveFocus();
  fireEvent.click(group);
  expect(screen.getByRole("list", { name: "Overlapping locations" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close location preview" }));
  const listSummary = screen.getByText(mode === "scene" ? "Accessible marker list" : "Accessible atlas marker list");
  const details = listSummary.closest("details")!;
  details.open = true;
  fireEvent(details, new Event("toggle"));
  const listed = within(details).getByRole("button", { name: /Mask Shard #18.*The Hidden Hunter.*Missing/ });
  fireEvent.click(listed);
  expect(screen.getByRole("heading", { name: "Mask Shard" })).toBeInTheDocument();
  expect(screen.queryByRole("list", { name: "Overlapping locations" })).not.toBeInTheDocument();
});

it("applies status and act filters before grouping and clears hidden alternatives", () => {
  const props = { rooms: [room], selectedId: room.id, onSelect: vi.fn(), progress, categories: ["category.mask-shards"], showBounds: false };
  const view = render(<WorldMap {...props} filters={filters} />);
  fireEvent.click(screen.getByRole("button", { name: /2 overlapping locations/ }));
  view.rerender(<WorldMap {...props} filters={{ ...filters, status: "no" }} />);
  expect(screen.queryByRole("list", { name: "Overlapping locations" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Mask Shard: no" })).toBeInTheDocument();
  view.rerender(<WorldMap {...props} filters={{ ...filters, acts: ["2"] }} />);
  expect(screen.getByRole("button", { name: "Mask Shard: yes" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /overlapping locations/ })).not.toBeInTheDocument();
  view.rerender(<WorldMap {...props} filters={{ ...filters, acts: ["1", "2", "3"] }} />);
  expect(screen.getByRole("button", { name: "3 overlapping locations: 2 completed, 1 missing, 0 unknown" })).toBeInTheDocument();
});

it("groups near hit targets by measured screen scale and separates them after zoom or resize", async () => {
  let scale = 1;
  Object.defineProperty(SVGSVGElement.prototype, "getScreenCTM", { configurable: true, value: () => ({ a: scale, b: 0 }) });
  const select = vi.fn();
  const markers = rewards.map((marker, index) => ({ marker, point: { x: index * 10, y: 5 } }));
  const view = render(<svg viewBox="0 0 100 100"><WorldMapMarkers markers={markers} progress={progress} selectMarker={select} /></svg>);
  const group = screen.getByRole("button", { name: /2 overlapping locations/ });
  fireEvent.keyDown(group, { key: " " });
  expect(select).toHaveBeenLastCalledWith(rewards[0]!.id, rewards.map(marker => marker.id));
  scale = 4;
  await act(async () => {
    view.container.querySelector("svg")!.setAttribute("viewBox", "0 0 25 25");
    await Promise.resolve(); // Flush the transform observer before checking hit targets.
  });
  expect(screen.queryByRole("button", { name: /overlapping locations/ })).not.toBeInTheDocument();
  expect(screen.getAllByRole("button")).toHaveLength(2);
  scale = .5;
  fireEvent(window, new Event("resize"));
  expect(screen.getByRole("button", { name: /2 overlapping locations/ })).toBeInTheDocument();
  scale = 4;
  fireEvent(document, new Event("fullscreenchange"));
  expect(screen.getAllByRole("button")).toHaveLength(2);
  expect(markers.map(placed => placed.point)).toEqual([{ x: 0, y: 5 }, { x: 10, y: 5 }]);
});

it("preserves every distinct identity and unknown state in other coordinate groups", () => {
  const groups = groupAtlasMarkers(roomAtlas.locations.map(marker => ({ marker, point: { x: marker.x, y: marker.y } })), 0);
  expect(groups.flat().map(({ marker }) => marker.id).sort()).toEqual(roomAtlas.locations.map(marker => marker.id).sort());
  const unlinked: AtlasMarker = { ...rewards[0]!, id: "synthetic:unlinked", itemId: null };
  const placed = [rewards[1]!, unlinked].map(marker => ({ marker, point: { x: 1, y: 2 } }));
  expect(markerGroupSummary(placed, progress)).toEqual({ state: "mixed", label: "2 overlapping locations: 1 completed, 0 missing, 1 unknown" });
  expect(markerGroupSummary(placed, null).state).toBe("unknown");
  expect(groupAtlasMarkers(placed, 0)[0]).toHaveLength(2);
});
