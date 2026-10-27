import type * as WorldAtlasModule from "../lib/worldAtlas";
import { createContext, useContext, useState, type ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RoomMap } from "../components/RoomMap";
import { DetailsPanel } from "../components/DetailsPanel";
import { CompletionTracker } from "../components/CompletionTracker";
import { catalog } from "../lib/catalog";
import type * as RoomAtlasModule from "../lib/roomAtlas";
import { HeaderActionsContext } from "../lib/headerActions";
import { uiPreferencesSchema, type UiPreferences } from "../lib/ipc";

const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: true, mapViewport: { sceneId: "Tut_02", x: 0, y: 0, width: 100, height: 100 }, mapVisitedOnly: false, mapCategories: ["category.none"] });
const prefsContext = createContext({ value: defaults, update: (change: Partial<UiPreferences>) => { void change; }, loaded: false, error: false });
const revisionContext = createContext(1);
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => useContext(prefsContext) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: { generation: 1, revision: useContext(revisionContext), progress: null }, unavailable: false }) }));
vi.mock("../hooks/useWideInspector", () => ({ useWideInspector: () => true }));
// This reduced atlas deliberately omits most source identities. Guidance joins
// are tested separately against the full inventory; keep this focus fixture local.
vi.mock("../lib/acquisitionGuidance", () => ({
  guidancePack: { families: [] }, guidanceSources: new Map(),
  guidanceForItem: () => undefined, guidanceForLocation: () => undefined, guidanceForFamily: () => undefined,
}));
// Focus lifecycle needs a selected scene and an alternative, not the entire
// game dataset. Keep real map components and marker/search behavior intact.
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
function Preferences({ children }: { children: ReactNode }) {
  const [value, setValue] = useState(defaults);
  return <prefsContext.Provider value={{ value, update: change => setValue(previous => ({ ...previous, ...change })), loaded: false, error: false }}>{children}</prefsContext.Provider>;
}
function enterText(input: HTMLInputElement, text: string) {
  for (const character of text) {
    fireEvent.change(input, { target: { value: input.value + character } });
    expect(input).toHaveFocus();
    expect(screen.getByRole("searchbox")).toBe(input);
  }
}
it("keeps the same focused atlas search input through query and snapshot updates", () => {
  const view = render(<Preferences><revisionContext.Provider value={1}><RoomMap /></revisionContext.Provider></Preferences>);
  fireEvent.click(screen.getByRole("radio", { name: "Full Pharloom atlas" }));
  const input = screen.getByRole<HTMLInputElement>("searchbox");
  input.focus();
  enterText(input, "zzzz");
  view.rerender(<Preferences><revisionContext.Provider value={2}><RoomMap /></revisionContext.Provider></Preferences>);
  expect(input).toHaveFocus();
  expect(screen.getByRole("searchbox")).toBe(input);
  fireEvent.change(input, { target: { value: "zzz" } });
  expect(input).toHaveFocus();
  fireEvent.change(input, { target: { value: "" } });
  expect(input).toHaveFocus();
});
it("does not restore an invalidated Progress inspector's opener over the search field", () => {
  function Application() {
    const [host, setHost] = useState<HTMLDivElement | null>(null);
    return <HeaderActionsContext value={host}><div ref={setHost} /><Preferences><CompletionTracker /></Preferences></HeaderActionsContext>;
  }
  render(<Application />);
  const category = catalog.categories.find(entry => entry.id === "category.abilities")!;
  const card = within(screen.getByRole("region", { name: category.label })).getAllByRole("button")[0]!;
  card.focus(); fireEvent.click(card);
  expect(screen.getByRole("button", { name: "Close item inspector" })).toBeInTheDocument();
  const input = screen.getByRole<HTMLInputElement>("searchbox");
  input.focus();
  // Filtering may close a selected inspector; uninterrupted input must survive.
  enterText(input, "zzzz");
  expect(screen.queryByRole("button", { name: "Close item inspector" })).not.toBeInTheDocument();
});

it("keeps external search focus when a nonmodal panel is removed by an update", () => {
  function Application({ open }: { open: boolean }) {
    return <><button>Location opener</button><input type="search" aria-label="Search" />{open && <DetailsPanel title="Location" closeLabel="Close" close={() => {}}>Details</DetailsPanel>}</>;
  }
  const view = render(<Application open={false} />);
  screen.getByRole("button", { name: "Location opener" }).focus();
  view.rerender(<Application open />);
  const input = screen.getByRole("searchbox");
  input.focus();
  view.rerender(<Application open={false} />);
  expect(input).toHaveFocus();
});
