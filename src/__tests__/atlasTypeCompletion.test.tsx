import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { atlasTypeCompletion, atlasTypeCompletionLabel } from "../lib/atlasTypeCompletion";
import { savedProgressSchema } from "../lib/ipc";
import { markerTypeId } from "../lib/atlasMarkerTypes";
import { roomAtlas, type AtlasMarker } from "../lib/roomAtlas";
import { MapCategoryFilters } from "../components/MapCategoryFilters";
import { PaletteMarker } from "../components/PaletteMarker";
import { completedMarkerBadgeUrl, getMarkerTypeIcon } from "../lib/atlasMarkerIcons";

function progress(items: { id: string; acquired: "yes" | "no" | "unknown"; quantity?: number | null }[]) {
  return savedProgressSchema.parse({
    gameVersion: "1.0.30000",
    summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null },
    visitedScenesKnown: false, visitedSceneIds: [], rooms: [],
    items: items.map(item => ({ quantity: null, ...item })),
  });
}

const markers: AtlasMarker[] = [
  { id: "one", sceneId: "test", label: "One", itemId: "item.one", typeId: "map-type.test", x: 1, y: 1 },
  { id: "two", sceneId: "test", label: "Two", itemId: "item.two", typeId: "map-type.test", x: 2, y: 2 },
];

it("requires a nonempty, entirely confirmed type and keeps missing, unknown and mixed evidence distinct", () => {
  for (const [first, second, expected] of [
    ["yes", "yes", "yes"], ["no", "no", "no"], ["unknown", "unknown", "unknown"],
    ["yes", "no", "mixed"], ["yes", "unknown", "mixed"], ["no", "unknown", "mixed"],
  ] as const) {
    const saved = progress([{ id: "item.one", acquired: first }, { id: "item.two", acquired: second }]);
    expect(atlasTypeCompletion(markers, saved).get("map-type.test")?.state).toBe(expected);
  }
  expect(atlasTypeCompletion([], progress([])).size).toBe(0);
  expect(atlasTypeCompletionLabel(undefined)).toMatch(/completion unknown/);
  const unlinked = [...markers, { ...markers[0]!, id: "unlinked", itemId: null }];
  const totals = atlasTypeCompletion(unlinked, progress(markers.map(marker => ({ id: marker.itemId!, acquired: "yes" }))));
  expect(totals.get("map-type.test")).toEqual({ completed: 2, missing: 0, unknown: 1, state: "mixed" });
  expect(atlasTypeCompletion(markers, null).get("map-type.test")?.state).toBe("unknown");
});

it("summarizes the full atlas type even when only a completed location is available or every marker is hidden", () => {
  const berries = roomAtlas.locations.filter(marker => markerTypeId(marker) === "category.mossberries");
  const berry = berries[0]!;
  expect(berries.length).toBeGreaterThan(1);
  expect(berries.every(marker => marker.itemId !== null)).toBe(true);
  const incomplete = progress([{ id: berry.itemId!, acquired: "yes" }]);
  const view = render(<MapCategoryFilters selection={[]} markers={[berry]} availableMarkers={[berry]} progress={incomplete} onChange={() => {}} />);
  const checkbox = screen.getByRole("checkbox", { name: /^Mossberries 1 locations$/ });
  expect(checkbox).toHaveAccessibleDescription(/All known atlas locations of this type:.*unknown/);
  expect(checkbox.closest("label")?.querySelector("circle")).toHaveClass("state-mixed");
  expect(checkbox.closest("label")?.querySelector(`image[href="${completedMarkerBadgeUrl}"]`)).toBeNull();

  const collected = progress(berries.map(marker => ({ id: marker.itemId!, acquired: "yes", quantity: 0 })));
  view.rerender(<MapCategoryFilters selection={["category.none"]} markers={[]} availableMarkers={[berry]} progress={collected} onChange={() => {}} />);
  const hidden = screen.getByRole("checkbox", { name: /^Mossberries 0 locations$/ });
  expect(hidden).not.toBeChecked();
  expect(hidden).toHaveAccessibleDescription(`All known atlas locations of this type: ${berries.length} completed, 0 missing, 0 unknown.`);
  expect(hidden.closest("label")?.querySelector("circle")).toHaveClass("state-yes");
  expect(hidden.closest("label")?.querySelector(`image[href="${completedMarkerBadgeUrl}"]`)).toBeInTheDocument();

  view.rerender(<MapCategoryFilters selection={[]} markers={[]} availableMarkers={[berry]} progress={null} onChange={() => {}} />);
  expect(screen.getByRole("checkbox", { name: /^Mossberries 0 locations$/ }).closest("label")?.querySelector("circle")).toHaveClass("state-unknown");
});

it("keeps a completed palette circle and badge when its item image needs the local fallback", () => {
  const view = render(<PaletteMarker typeId="category.mossberries" state="yes" />);
  const icon = view.container.querySelector("image")!;
  fireEvent.error(icon);
  expect(icon).toHaveAttribute("href", getMarkerTypeIcon("unknown").src);
  expect(view.container.querySelector("circle")).toHaveClass("state-yes");
  expect(view.container.querySelector(`image[href="${completedMarkerBadgeUrl}"]`)).toBeInTheDocument();
});
