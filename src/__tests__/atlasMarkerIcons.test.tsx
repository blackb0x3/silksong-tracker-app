import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { WorldMapMarkers } from "../components/WorldMapLayers";
import { completedMarkerBadgeUrl, getMarkerTypeIcon, markerIcon } from "../lib/atlasMarkerIcons";
import { atlasMarkerTypes } from "../lib/atlasMarkerTypes";
import { roomAtlas } from "../lib/roomAtlas";
import { savedProgressSchema } from "../lib/ipc";

const marker = roomAtlas.locations.find(location => location.itemId !== null)!;
const placed = [{ marker, point: { x: 10, y: 20 } }];
const sourceImages = import.meta.glob<string>("../assets/atlas-icons/*.svg", {
  eager: true, query: "?raw", import: "default",
});

it("covers every current marker type with original local image art and an explicit future-type fallback", () => {
  const used = new Set(["location", "completed"]);
  for (const type of atlasMarkerTypes) {
    const icon = getMarkerTypeIcon(type.id);
    expect(icon.id, type.id).not.toBe("location");
    expect(icon.src).not.toMatch(/^https?:/);
    expect(icon.label).not.toBe("");
    used.add(icon.id);
  }
  expect(getMarkerTypeIcon("future.type").id).toBe("location");
  for (const [path, source] of Object.entries(sourceImages)) {
    expect(used.has(path.split("/").at(-1)!.replace(".svg", "")), path).toBe(true);
    expect(source).toContain('viewBox="0 0');
    expect(source).not.toMatch(/<script|<foreignObject|<text|(?:href|src)=|url\(/i);
  }
});

it("keeps item identity as an image after completion and exposes status through the target label", () => {
  const progress = savedProgressSchema.parse({
    gameVersion: "1.0.30000",
    summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null },
    visitedScenesKnown: false, visitedSceneIds: [], rooms: [],
    items: [{ id: marker.itemId, acquired: "yes", quantity: null }],
  });
  const select = vi.fn();
  const { rerender } = render(<svg><WorldMapMarkers markers={placed} progress={null} selectMarker={select} /></svg>);
  const unknown = screen.getByRole("button", { name: `${marker.label}: unknown` });
  expect(unknown.querySelector(".atlas-marker-image")).toHaveAttribute("href", markerIcon(marker).src);
  expect(unknown.querySelector("text")).toBeNull();
  expect(unknown.querySelector(".atlas-marker-completed")).toBeNull();
  rerender(<svg><WorldMapMarkers markers={placed} progress={progress} selectMarker={select} /></svg>);
  const completed = screen.getByRole("button", { name: `${marker.label}: yes` });
  expect(completed.querySelector(".atlas-marker-image")).toHaveAttribute("href", markerIcon(marker).src);
  expect(completed.querySelector(".atlas-marker-completed")).toHaveAttribute("href", completedMarkerBadgeUrl);
  fireEvent.keyDown(completed, { key: "Enter" });
  expect(select).toHaveBeenCalledWith(marker.id, [marker.id]);
});

it("uses a bundled fallback image on load failure without removing the accessible marker", () => {
  render(<svg><WorldMapMarkers markers={placed} progress={null} selectMarker={vi.fn()} /></svg>);
  const target = screen.getByRole("button", { name: `${marker.label}: unknown` });
  const image = target.querySelector(".atlas-marker-image")!;
  fireEvent.error(image);
  expect(image).toHaveAttribute("href", getMarkerTypeIcon("future.type").src);
  expect(target).toHaveAttribute("tabindex", "0");
});

it("retains overlap counts instead of implying that one image represents the whole group", () => {
  render(<svg><WorldMapMarkers markers={[...placed, { marker: { ...marker, id: "test.second" }, point: placed[0]!.point }]} progress={null} selectMarker={vi.fn()} /></svg>);
  const target = screen.getByRole("button", { name: "2 overlapping locations: 0 completed, 0 missing, 2 unknown" });
  expect(target.querySelector("text")).toHaveTextContent("2");
  expect(target.querySelector(".atlas-marker-image")).toBeNull();
});
