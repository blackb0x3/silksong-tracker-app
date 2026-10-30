import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AcquisitionGuidance } from "../components/AcquisitionGuidance";
import { ProgressCategory } from "../components/ProgressCategory";
import { WorldMapMarkers } from "../components/WorldMapLayers";
import { catalog } from "../lib/catalog";
import { guidanceForFamily, guidancePack } from "../lib/acquisitionGuidance";
import { savedProgressSchema } from "../lib/ipc";
import { markerState, roomAtlas, visibleMarker } from "../lib/roomAtlas";
import { matchesFilters } from "../lib/progressSelectors";

const pickup = "item.collectibles.crawbell";
const installation = "item.bellhome.crawbell";
const markerIds = ["Room_CrowCourt_02|Crawbell", "pharloom:extra:1397", "pharloom:extra:50"];
const markers = markerIds.map(id => {
  const marker = roomAtlas.locations.find(marker => marker.id === id);
  if (!marker) throw new Error("Missing Crawbell marker");
  return marker;
});

it.each([
  ["unknown", "no"],
  ["yes", "no"],
  ["yes", "yes"],
  ["no", "no"],
])("renders Crawbell pickup %s independently of installation %s", (pickupState, installationState) => {
  const progress = savedProgressSchema.parse({
    gameVersion: "1.0.30000",
    summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null },
    visitedScenesKnown: false, visitedSceneIds: [], rooms: [],
    items: [{ id: pickup, acquired: pickupState, quantity: null }, { id: installation, acquired: installationState, quantity: null }],
  });
  const states = new Map(progress.items.map(item => [item.id, item]));
  const entries = catalog.entries.filter(entry => entry.id === pickup || entry.id === installation);
  expect(entries).toHaveLength(2);
  const view = render(<>
    {entries.map(entry => {
      const category = catalog.categories.find(category => category.id === entry.categoryId);
      if (!category) throw new Error("Missing Crawbell category");
      return <ProgressCategory key={entry.id} category={category} all={[entry]} entries={[entry]} applicable={entries} states={states} spoilers selectedId={null} select={vi.fn()} />;
    })}
    <svg><WorldMapMarkers markers={markers.map(marker => ({ marker, point: { x: marker.x, y: marker.y } }))} progress={progress} selectMarker={vi.fn()} /></svg>
  </>);
  expect(screen.getByRole("button", { name: `Crawbell (pickup): ${pickupState === "yes" ? "Completed" : pickupState === "no" ? "Missing" : "Unknown"}` })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: `Crawbell (installation): ${installationState === "yes" ? "Completed" : "Missing"}` })).toBeInTheDocument();
  for (const [index, marker] of markers.entries()) {
    const expected = index === 2 ? installationState : pickupState;
    expect(marker.itemId).toBe(index === 2 ? installation : pickup);
    expect(markerState(marker, progress)).toBe(expected);
    expect(visibleMarker(marker, progress, { acts: ["1", "2", "3"], status: "yes", spoilers: false, query: "Crawbell" })).toBe(expected === "yes");
  }
  const actOne = entries.filter(entry => matchesFilters(entry, states.get(entry.id), { acts: ["1"], status: "all", spoilers: true, query: "Crawbell" }));
  expect(actOne).toEqual([]);
  view.rerender(<svg><WorldMapMarkers markers={markers.map(marker => ({ marker, point: { x: marker.x, y: marker.y } }))} progress={null} selectMarker={vi.fn()} /></svg>);
  for (const marker of markers) expect(markerState(marker, null)).toBe("unknown");
  expect(screen.getAllByRole("button").some(button => button.querySelector(".atlas-marker-completed") !== null)).toBe(false);
});

it("describes two stages of the same Crawbell rather than multiple pickups", () => {
  const family = guidanceForFamily("inventory.crawbell");
  expect(guidancePack.families.find(family => family.familyId === "inventory.crawbell")?.itemIds).toEqual([pickup, installation]);
  expect(family?.blocks.some(block => block.text.includes("separate goals for the same Crawbell"))).toBe(true);
  expect(family?.blocks.some(block => block.text.includes("multiple pickups or upgrade tiers"))).toBe(false);
});


it.each([
  { acts: ["1"], visible: false },
  { acts: ["2"], visible: false },
  { acts: ["3"], visible: true },
  { acts: ["1", "2", "3"], visible: true },
])("restricts Crawbell tracking to Act 3 with acts $acts", ({ acts, visible }) => {
  const filters = { acts, status: "all", spoilers: true, query: "Crawbell" };
  const entries = catalog.entries.filter(entry => [pickup, installation].includes(entry.id));
  const filtered = entries.filter(entry => matchesFilters(entry, undefined, filters));
  const shownMarkers = markers.filter(marker => visibleMarker(marker, null, filters));
  expect(filtered).toHaveLength(visible ? 2 : 0);
  expect(shownMarkers).toHaveLength(visible ? 3 : 0);
  expect(entries.every(entry => !entry.anyAct && entry.acts.join() === "3")).toBe(true);
  expect(markers.every(marker => marker.acts?.join() === "3")).toBe(true);
  render(<>
    {filtered.map(entry => {
      const category = catalog.categories.find(category => category.id === entry.categoryId);
      if (!category) throw new Error("Missing Crawbell category");
      return <ProgressCategory key={entry.id} category={category} all={[entry]} entries={[entry]} applicable={entries} states={new Map()} spoilers selectedId={null} select={vi.fn()} />;
    })}
    <svg><WorldMapMarkers markers={shownMarkers.map(marker => ({ marker, point: { x: marker.x, y: marker.y } }))} progress={null} selectMarker={vi.fn()} /></svg>
    <AcquisitionGuidance familyId="inventory.crawbell" progress={null} />
  </>);
  expect(screen.queryByRole("button", { name: "Crawbell (pickup): Unknown" }) !== null).toBe(visible);
  expect(screen.queryByRole("button", { name: "Crawbell (installation): Unknown" }) !== null).toBe(visible);
  // The reference is an act-independent knowledge library, not a completion view.
  expect(screen.getByText("Reach Act 3 and use Craw Summons to enter the Court of Craws.")).toBeInTheDocument();
});
