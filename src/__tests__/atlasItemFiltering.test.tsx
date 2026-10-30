import type * as RoomAtlasModule from "../lib/roomAtlas";
import { createContext, useContext, useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RoomMap } from "../components/RoomMap";
import { savedProgressSchema, uiPreferencesSchema, type UiPreferences } from "../lib/ipc";
import type * as WorldAtlasModule from "../lib/worldAtlas";

const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: false, mapViewport: null, mapVisitedOnly: false, mapCategories: [] });
const preferences = createContext({ value: defaults, update: (value: Partial<UiPreferences>) => { void value; }, loaded: false, error: false });
const progress = savedProgressSchema.parse({ gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null }, items: [], rooms: [], visitedScenesKnown: true, visitedSceneIds: ["Tut_02"], mapReveal: { mappedSceneIds: ["Tut_02"], hasQuill: true, allRooms: false, values: { HasMossGrottoMap: true } } });
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => useContext(preferences) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: { generation: 1, progress }, unavailable: false }) }));
// Filter interactions need multiple markers and real reveal geometry, not every
// scene. Full atlas identities and coverage remain covered in companion tests.
vi.mock("../lib/roomAtlas", async importOriginal => {
  const actual = await importOriginal<typeof RoomAtlasModule>();
  const scenes = new Set(["Tut_01", "Tut_02"]);
  return { ...actual, roomAtlas: { ...actual.roomAtlas,
    rooms: actual.roomAtlas.rooms.filter(room => scenes.has(room.id)),
    locations: actual.roomAtlas.locations.filter(marker => scenes.has(marker.sceneId)),
  } };
});
vi.mock("../lib/worldAtlas", async importOriginal => {
  const actual = await importOriginal<typeof WorldAtlasModule>();
  const scenes = new Set(["Tut_01", "Tut_02"]);
  return { ...actual, worldAtlasImageUrl: "/synthetic-map-sheet.webp",
    worldAtlas: { ...actual.worldAtlas,
      pieces: actual.worldAtlas.pieces.filter(piece => scenes.has(piece.ownerSceneId ?? piece.sceneId)),
    },
  };
});
vi.mock("../lib/acquisitionGuidance", () => ({
  guidancePack: { families: [] }, guidanceSources: new Map(),
  guidanceForItem: () => undefined, guidanceForLocation: () => undefined, guidanceForFamily: () => undefined,
}));
function Application({ unlocked }: { unlocked: boolean }) {
  const [value, setValue] = useState({ ...defaults, mapUnlockedOnly: unlocked });
  return <preferences.Provider value={{ value, update: change => setValue(previous => ({ ...previous, ...change })), loaded: false, error: false }}><RoomMap target={{ sceneId: "Tut_02", itemId: "item.mossberries.mossberry-1" }} /></preferences.Provider>;
}

it.each([
  { mode: "scene", unlocked: false }, { mode: "world", unlocked: false },
  { mode: "scene", unlocked: true }, { mode: "world", unlocked: true },
])("filters only item markers in $mode with unlocked=$unlocked", ({ mode, unlocked }) => {
  render(<Application unlocked={unlocked} />);
  fireEvent.change(screen.getByRole("combobox", { name: "Map group" }), { target: { value: "Moss Grotto" } });
  if (mode === "world") fireEvent.click(screen.getByRole("radio", { name: "Full Pharloom atlas" }));
  const canvas = screen.getByRole("group", { name: mode === "world" ? "Pharloom geographical atlas" : "Tut_02 scene coordinate diagram" });
  const input = screen.getByRole<HTMLInputElement>("searchbox", { name: "Find item" });
  const images = [...canvas.querySelectorAll(".world-map-geometry image,.scene-map-art image")];
  expect(images.length).toBeGreaterThan(0);
  const bounds = [...canvas.querySelectorAll(".world-scene-hit,.scene-bounds")];
  const scenes = within(screen.getByRole("navigation", { name: "Scenes" })).getAllByRole("button").map(button => button.textContent);
  const types = screen.getByRole("region", { name: "Map item types" });
  const typeNames = [...types.querySelectorAll(".map-type-name")].map(name => name.textContent);
  const allMarkerCount = canvas.querySelectorAll(".room-marker").length;
  expect(allMarkerCount).toBeGreaterThan(1);
  const assertGeometry = () => {
    expect(screen.getByRole("searchbox", { name: "Find item" })).toBe(input);
    expect(canvas.isConnected).toBe(true);
    expect([...canvas.querySelectorAll(".world-map-geometry image,.scene-map-art image")]).toEqual(images);
    expect([...canvas.querySelectorAll(".world-scene-hit,.scene-bounds")]).toEqual(bounds);
    expect(within(screen.getByRole("navigation", { name: "Scenes" })).getAllByRole("button").map(button => button.textContent)).toEqual(scenes);
    expect([...types.querySelectorAll(".map-type-name")].map(name => name.textContent)).toEqual(typeNames);
    expect(screen.getByRole("combobox", { name: "Map group" })).toHaveValue("Moss Grotto");
  };
  input.focus();
  fireEvent.change(input, { target: { value: "Mossberry #1" } });
  assertGeometry();
  expect(input).toHaveFocus();
  expect(within(canvas).getByRole("button", { name: "Mossberry #1: unknown" })).toBeInTheDocument();
  expect(canvas.querySelectorAll(".room-marker")).toHaveLength(1);
  const counts = [...types.querySelectorAll(".map-type-count")].reduce((total, count) => total + Number(count.textContent), 0);
  expect(counts).toBe(1);
  const summary = screen.getByText(mode === "world" ? "Accessible atlas marker list" : "Accessible marker list");
  const list = summary.closest("details")!;
  list.open = true;
  fireEvent(list, new Event("toggle"));
  expect(within(list).getAllByRole("button")).toHaveLength(1);
  input.focus();
  for (const value of ["z", "zz", "zzz-no-item"]) {
    fireEvent.change(input, { target: { value } });
    assertGeometry();
    expect(input).toHaveFocus();
    expect(canvas.querySelectorAll(".room-marker")).toHaveLength(0);
    expect([...types.querySelectorAll(".map-type-count")].every(count => count.textContent === "0")).toBe(true);
    expect(screen.queryByText(mode === "world" ? "Accessible atlas marker list" : "Accessible marker list")).not.toBeInTheDocument();
  }
  fireEvent.change(input, { target: { value: "" } });
  assertGeometry();
  expect(canvas.querySelectorAll(".room-marker")).toHaveLength(allMarkerCount);
});
