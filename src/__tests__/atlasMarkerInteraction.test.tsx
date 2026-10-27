import type * as RoomAtlasModule from "../lib/roomAtlas";
import type * as WorldAtlasModule from "../lib/worldAtlas";
import { createContext, useContext, useState, type ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RoomMap } from "../components/RoomMap";
import { uiPreferencesSchema, type UiPreferences } from "../lib/ipc";

const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: true, mapViewport: null, mapVisitedOnly: false, mapCategories: [] });
const preferenceContext = createContext({ value: defaults, update: (value: Partial<UiPreferences>) => { void value; }, loaded: false, error: false });
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => useContext(preferenceContext) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: null, unavailable: false }) }));
function Preferences({ children, selection = [], changed }: { children: ReactNode; selection?: string[]; changed: (value: UiPreferences) => void }) {
  const [value, setValue] = useState({ ...defaults, mapCategories: selection });
  return <preferenceContext.Provider value={{ value, loaded: false, error: false, update: change => setValue(previous => {
    const next = { ...previous, ...change }; changed(next); return next;
  }) }}>{children}</preferenceContext.Provider>;
}

// Interaction fixtures keep two real scenes and their markers. Full source counts
// remain covered independently in atlasMarkerTypes.test.tsx and atlasContent.test.ts.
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
  return { ...actual, worldAtlas: { ...actual.worldAtlas,
    pieces: actual.worldAtlas.pieces.filter(piece => scenes.has(piece.ownerSceneId ?? piece.sceneId)),
  } };
});
vi.mock("../lib/acquisitionGuidance", () => ({
  guidancePack: { families: [] }, guidanceSources: new Map(),
  guidanceForItem: () => undefined, guidanceForLocation: () => undefined, guidanceForFamily: () => undefined,
}));

describe("atlas marker interactions", () => {
  it("shares type toggles across scene and world markers and their accessible lists", () => {
    const changed = vi.fn();
    const { unmount } = render(<Preferences changed={changed}><RoomMap target={{ sceneId: "Tut_02", itemId: "item.mossberries.mossberry-1" }} /></Preferences>);
    const scene = screen.getByRole("group", { name: "Tut_02 scene coordinate diagram" });
    expect(within(scene).getByRole("button", { name: "Mossberry #1: unknown" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: /Mossberries/ }));
    expect(within(scene).queryByRole("button", { name: "Mossberry #1: unknown" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mossberry #1" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Full Pharloom atlas" }));
    const world = screen.getByRole("group", { name: "Pharloom geographical atlas" });
    expect(within(world).queryByRole("button", { name: "Mossberry #1: unknown" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show all types" }));
    expect(within(world).getByRole("button", { name: "Mossberry #1: unknown" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hide all types" }));
    expect(screen.queryByText("Accessible atlas marker list")).not.toBeInTheDocument();
    expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ mapCategories: ["category.none"] }));
    unmount();
    render(<Preferences selection={["category.none"]} changed={changed}><RoomMap target={{ sceneId: "Tut_02", itemId: "item.mossberries.mossberry-1" }} /></Preferences>);
    expect(screen.getByRole("checkbox", { name: /Mossberries/ })).not.toBeChecked();
    expect(screen.queryByRole("button", { name: "Mossberry #1: unknown" })).not.toBeInTheDocument();
  });
});
