import { createContext, useContext, useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RoomMap } from "../components/RoomMap";
import { savedProgressSchema, uiPreferencesSchema, type UiPreferences } from "../lib/ipc";
import type * as RoomAtlasModule from "../lib/roomAtlas";

const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["3"], status: "all", spoilers: true, mapVisitedOnly: false, mapCategories: [] });
const preferences = createContext({ value: defaults, update: (change: Partial<UiPreferences>) => { void change; }, loaded: false, error: false });
const progress = savedProgressSchema.parse({
  gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null },
  visitedScenesKnown: true, visitedSceneIds: ["Belltown"], rooms: [],
  items: [
    { id: "item.mask-shards.mask-shard-18", acquired: "no", quantity: null },
    { id: "item.mask-shards.mask-shard-19", acquired: "yes", quantity: null },
  ],
});
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => useContext(preferences) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: { generation: 1, progress }, unavailable: false }) }));
vi.mock("../lib/roomAtlas", async importOriginal => {
  const actual = await importOriginal<typeof RoomAtlasModule>();
  const rewards = actual.roomAtlas.locations.filter(marker => ["pharloom:piece:17", "pharloom:piece:18"].includes(marker.id));
  return { ...actual, roomAtlas: { ...actual.roomAtlas,
    rooms: actual.roomAtlas.rooms.filter(room => room.id === "Belltown"),
    locations: [...rewards, { ...rewards[0]!, id: "synthetic:unknown", label: "Unverified reward", itemId: null }],
  } };
});

vi.mock("../lib/acquisitionGuidance", () => ({
  guidancePack: { families: [] }, guidanceSources: new Map(),
  guidanceForItem: () => undefined, guidanceForLocation: () => undefined, guidanceForFamily: () => undefined,
}));

function Application({ initial = defaults, changed = () => {} }: { initial?: UiPreferences; changed?: (value: UiPreferences) => void }) {
  const [value, setValue] = useState(initial);
  return <preferences.Provider value={{ value, loaded: false, error: false, update: change => {
    const next = { ...value, ...change };
    setValue(next);
    changed(next);
  } }}><RoomMap target={{ sceneId: "Belltown", itemId: "item.mask-shards.mask-shard-18" }} /></preferences.Provider>;
}

it.each(["scene", "world"])("hides only collected rewards in %s while preserving geometry, filters and unknown choices", mode => {
  const changed = vi.fn();
  render(<Application changed={changed} />);
  if (mode === "world") fireEvent.click(screen.getByRole("radio", { name: "Full Pharloom atlas" }));
  const canvas = screen.getByRole("group", { name: mode === "world" ? "Pharloom geographical atlas" : "Belltown scene coordinate diagram" });
  const geometry = [...canvas.querySelectorAll(".world-map-geometry,.scene-map-art,.scene-bounds")];
  const types = screen.getByRole("region", { name: "Map item types" });
  const typeNames = [...types.querySelectorAll(".map-type-name")].map(node => node.textContent);
  fireEvent.click(screen.getByRole("button", { name: "3 overlapping locations: 1 completed, 1 missing, 1 unknown" }));
  const choices = screen.getByRole("list", { name: "Overlapping locations" });
  fireEvent.click(within(choices).getByRole("button", { name: /Mask Shard #19.*Completed/ }));
  const toggle = screen.getByRole("checkbox", { name: "Show collected items" });
  expect(toggle).toBeChecked();
  toggle.focus();
  fireEvent.click(toggle);
  expect(toggle).toHaveFocus();
  expect(toggle).not.toBeChecked();
  expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ mapShowCollected: false, status: "all" }));
  expect(screen.queryByRole("button", { name: "Close location preview" })).not.toBeInTheDocument();
  expect([...canvas.querySelectorAll(".world-map-geometry,.scene-map-art,.scene-bounds")]).toEqual(geometry);
  expect([...types.querySelectorAll(".map-type-name")].map(node => node.textContent)).toEqual(typeNames);
  fireEvent.click(screen.getByRole("button", { name: "2 overlapping locations: 0 completed, 1 missing, 1 unknown" }));
  expect(within(screen.getByRole("list", { name: "Overlapping locations" })).queryByRole("button", { name: /Completed/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close location preview" }));
  const summary = screen.getByText(mode === "world" ? "Accessible atlas marker list" : "Accessible marker list");
  const list = summary.closest("details")!;
  list.open = true;
  fireEvent(list, new Event("toggle"));
  expect(within(list).getAllByRole("button")).toHaveLength(2);
  expect(within(list).getByRole("button", { name: /The Hidden Hunter.*Missing/ })).toBeInTheDocument();
  expect(within(list).getByRole("button", { name: /Unverified reward.*Unknown/ })).toBeInTheDocument();
  fireEvent.click(toggle);
  expect(screen.getByRole("button", { name: "3 overlapping locations: 1 completed, 1 missing, 1 unknown" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Close location preview" })).not.toBeInTheDocument();
});

it("restores hidden collected preference and combines it with existing status filters", () => {
  render(<Application initial={{ ...defaults, mapShowCollected: false }} />);
  expect(screen.getByRole("checkbox", { name: "Show collected items" })).not.toBeChecked();
  fireEvent.change(screen.getByRole("combobox", { name: "Status" }), { target: { value: "unknown" } });
  expect(screen.getByRole("button", { name: "Unverified reward: unknown" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /overlapping locations/ })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Status" }), { target: { value: "yes" } });
  expect(screen.queryByRole("button", { name: "Mask Shard: yes" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Show collected items" }));
  expect(screen.getByRole("button", { name: "Mask Shard: yes" })).toBeInTheDocument();
});
