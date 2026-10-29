import { createContext, useContext, useState, type ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type * as RoomAtlasModule from "../lib/roomAtlas";
import { RoomMap } from "../components/RoomMap";
import { atlasMarkerTypes, markerTypeEnabled, toggleMarkerType } from "../lib/atlasMarkerTypes";
import { savedProgressSchema, uiPreferencesSchema, type UiPreferences } from "../lib/ipc";

const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: true, mapVisitedOnly: false, mapCategories: [] });
const context = createContext({ value: defaults, update: (change: Partial<UiPreferences>) => { void change; }, loaded: false, error: false });
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => useContext(context) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: { generation: 1, progress: savedProgressSchema.parse({
  gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: 1 },
  visitedScenesKnown: true, visitedSceneIds: ["Weave_10"], rooms: [],
  items: ["hunter-crest-upgrade-1", "vesticrest-1-extra-yellow-slot", "vesticrest-2-extra-blue-slot", "hunter-crest-upgrade-2"].map(id => ({ id: `item.crests.${id}`, acquired: "yes", quantity: null })),
}) }, unavailable: false }) }));
vi.mock("../lib/roomAtlas", async importOriginal => {
  const actual = await importOriginal<typeof RoomAtlasModule>();
  const ids = new Set(["pharloom:extra:1391", "pharloom:extra:1392", "pharloom:extra:1393", "pharloom:extra:1394", "pharloom:crests:reaper"]);
  return { ...actual, roomAtlas: { ...actual.roomAtlas,
    rooms: actual.roomAtlas.rooms.filter(room => ["Weave_10", "Greymoor_20c"].includes(room.id)),
    locations: actual.roomAtlas.locations.filter(marker => ids.has(marker.id)),
  } };
});
vi.mock("../lib/acquisitionGuidance", () => ({
  guidancePack: { families: [] }, guidanceSources: new Map(),
  guidanceForItem: () => undefined, guidanceForLocation: () => undefined, guidanceForFamily: () => undefined,
}));

function Preferences({ children, initial = defaults, changed }: { children: ReactNode; initial?: UiPreferences; changed: (value: UiPreferences) => void }) {
  const [value, setValue] = useState(initial);
  return <context.Provider value={{ value, loaded: false, error: false, update: change => setValue(previous => {
    const next = { ...previous, ...change };
    changed(next);
    return next;
  }) }}>{children}</context.Provider>;
}

it("edits legacy crest aliases into independent type choices without changing other types", () => {
  const legacy = ["category.crests"];
  expect(markerTypeEnabled("map-type.eva", legacy)).toBe(true);
  const changed = toggleMarkerType("map-type.eva", legacy);
  expect(markerTypeEnabled("map-type.eva", changed)).toBe(false);
  expect(markerTypeEnabled("category.crests", changed)).toBe(true);
  for (const type of atlasMarkerTypes.filter(type => type.id !== "map-type.eva")) {
    expect(markerTypeEnabled(type.id, changed)).toBe(markerTypeEnabled(type.id, legacy));
  }
  const restored = uiPreferencesSchema.parse(JSON.parse(JSON.stringify({ ...defaults, mapCategories: changed })));
  expect(markerTypeEnabled("map-type.eva", restored.mapCategories)).toBe(false);
  expect(markerTypeEnabled("map-type.eva", toggleMarkerType("map-type.eva", changed))).toBe(true);
});

it.each(["scene", "world"])("keeps Eva unticked after preference reload and hides its collected %s markers and accessible entries", mode => {
  let saved = defaults;
  const changed = (value: UiPreferences) => { saved = uiPreferencesSchema.parse(JSON.parse(JSON.stringify(value))); };
  const app = (initial: UiPreferences) => <Preferences initial={initial} changed={changed}><RoomMap target={{ sceneId: "Weave_10", itemId: "item.crests.hunter-crest-upgrade-1" }} /></Preferences>;
  const view = render(app(defaults));
  const switchMode = () => {
    if (mode === "world") fireEvent.click(screen.getByRole("radio", { name: "Full Pharloom atlas" }));
  };
  switchMode();
  const listName = mode === "world" ? "Accessible atlas marker list" : "Accessible marker list";
  const openList = () => {
    const list = screen.getByText(listName).closest("details")!;
    list.open = true;
    fireEvent(list, new Event("toggle"));
    return list;
  };
  expect(within(openList()).getByRole("button", { name: /Hunter Crest Upgrade #1.*Completed/ })).toBeInTheDocument();
  const canvas = screen.getByRole("group", { name: mode === "world" ? "Pharloom geographical atlas" : "Weave_10 scene coordinate diagram" });
  const markerCount = canvas.querySelectorAll(".room-marker").length;
  const eva = screen.getByRole("checkbox", { name: /What Eva gives/ });
  fireEvent.click(eva);
  expect(eva).not.toBeChecked();
  expect(screen.getByRole("checkbox", { name: /^Crests/ })).toBeChecked();
  expect(canvas.querySelectorAll(".room-marker").length).toBeLessThan(markerCount);
  expect(screen.queryByRole("button", { name: /Hunter Crest Upgrade #1.*Completed/ })).not.toBeInTheDocument();
  view.unmount();
  render(app(saved));
  switchMode();
  expect(screen.getByRole("checkbox", { name: /What Eva gives/ })).not.toBeChecked();
  expect(screen.getByRole("checkbox", { name: /^Crests/ })).toBeChecked();
  fireEvent.click(screen.getByRole("checkbox", { name: /What Eva gives/ }));
  expect(within(openList()).getByRole("button", { name: /Hunter Crest Upgrade #1.*Completed/ })).toBeInTheDocument();
});
