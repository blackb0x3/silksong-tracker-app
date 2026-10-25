import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AcquisitionGuidance } from "../components/AcquisitionGuidance";
import { ItemDetailsContent } from "../components/ItemDetails";
import { LocationDetailsContent } from "../components/LocationDetails";
import { catalog } from "../lib/catalog";
import { roomAtlas } from "../lib/roomAtlas";
import { sceneDisplayName } from "../lib/sceneMap";
import type { AcquisitionGuide, GuidanceBlock } from "../lib/acquisitionGuidance";
import { savedProgressSchema } from "../lib/ipc";

const state = vi.hoisted(() => ({ guide: undefined as AcquisitionGuide | undefined, locationGuide: undefined as AcquisitionGuide | undefined }));
vi.mock("../lib/acquisitionGuidance", () => ({
  guidanceForItem: () => state.guide,
  guidanceForLocation: () => state.locationGuide,
  guidanceSources: new Map([["fixture", { label: "Reviewed factual source", revision: "abc123", license: "MIT" }]]),
}));
const entry = catalog.entries.find(entry => entry.id === "item.craftmetals.craftmetal-1")!;
const prerequisiteId = "item.abilities.faydown-cloak-double-jump";
const block = (kind: GuidanceBlock["kind"], text: string, extra: Partial<GuidanceBlock> = {}): GuidanceBlock => ({ kind, text, sourceId: "fixture", sourcePath: "categories/example.ts", review: "reviewed", ...extra });
function progress(acquired: "yes" | "no" | "unknown") {
  return savedProgressSchema.parse({ gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null }, visitedScenesKnown: false, visitedSceneIds: [], rooms: [], items: [{ id: prerequisiteId, acquired, quantity: null }] });
}
beforeEach(() => { state.locationGuide = undefined; state.guide = { itemId: entry.id, coverage: "hint", reviewed: true, blocks: [
  block("summary", "Buy the material from the seller."), block("location", "Bone Bottom"),
  block("cost", "Pebb's stock", { amount: 60, currency: "Rosaries" }),
  block("alternative", "Buy the unpurchased material from Grindle", { acts: ["3"], amount: 120, currency: "Rosaries" }),
  block("requirement", "Requires the cloak", { relatedItemIds: [prerequisiteId] }),
] }; });
afterEach(cleanup);

describe("full acquisition guidance", () => {
  it("shows occurrence instructions and resource information independently of completion support", () => {
    const marker = roomAtlas.locations.find(marker => !marker.itemId)!;
    state.locationGuide = { itemId: entry.id, coverage: "hint", reviewed: true, blocks: [
      block("summary", "Open the marked container beside the station."),
      block("use", "Spend the contents at a vendor."),
      block("reward", "Contains a bundle of currency."),
      block("repeatability", "The source records a single container; respawning is unverified."),
    ] };
    const view = render(<LocationDetailsContent marker={marker} progress={null} />);
    expect(screen.getByText("Open the marked container beside the station.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Rewards" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Repeatability" })).toBeInTheDocument();
    expect(screen.getByText(/Completion tracking is not available/)).toBeInTheDocument();
    expect(screen.queryByText(/No additional description/)).not.toBeInTheDocument();
    view.rerender(<LocationDetailsContent marker={marker} progress={progress("yes")} presentation="compact" />);
    expect(screen.getByText("Open the marked container beside the station.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Rewards" })).not.toBeInTheDocument();
    expect(screen.getByText(/Completion tracking is not available/)).toBeInTheDocument();
  });
  it("separates partial instructions, costs and alternatives from collapsed provenance and save explanations", () => {
    render(<ItemDetailsContent entry={{ ...entry, description: "Tracks a persisted material record." }} progress={null} spoilers />);
    expect(screen.getByRole("heading", { name: "How to obtain" })).toBeInTheDocument();
    expect(screen.getByText(/Partial acquisition guidance/)).toBeInTheDocument();
    expect(screen.getByText("60 Rosaries")).toBeInTheDocument();
    expect(screen.getByText("120 Rosaries")).toBeInTheDocument();
    expect(screen.getByText("Act 3")).toBeInTheDocument();
    expect(screen.getByText("Guidance sources").closest("details")).not.toHaveAttribute("open");
    const save = screen.getByText("Save evidence").closest("details")!;
    expect(save).not.toHaveAttribute("open");
    expect(save).toHaveTextContent("Tracks a persisted material record.");
  });
  it.each(["yes", "no", "unknown"] as const)("labels %s prerequisite evidence without claiming route access", acquired => {
    render(<AcquisitionGuidance itemId={entry.id} progress={progress(acquired)} />);
    expect(screen.getByText(new RegExp(`Faydown Cloak.*${acquired === "yes" ? "Acquired in saved progress" : acquired === "no" ? "Missing in saved progress" : "Saved state unknown"}`))).toBeInTheDocument();
    expect(screen.getByText(/do not establish that the route is currently accessible/)).toBeInTheDocument();
  });
  it("conceals all guidance, prerequisites, sources and location names in Progress when reveal is off", () => {
    render(<ItemDetailsContent entry={entry} progress={null} spoilers={false} showLocation={vi.fn()} />);
    expect(screen.queryByText("Bone Bottom")).not.toBeInTheDocument();
    expect(screen.queryByText(/Faydown Cloak/)).not.toBeInTheDocument();
    expect(screen.queryByText("60 Rosaries")).not.toBeInTheDocument();
    expect(screen.queryByText("Guidance sources")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Known locations" })).not.toBeInTheDocument();
    expect(screen.getByText(/Enable uncollected-name visibility/)).toBeInTheDocument();
  });
  it("renders no fabricated route for missing and location-only records, and keeps compact details brief", () => {
    state.guide = undefined;
    const view = render(<ItemDetailsContent entry={{ ...entry, guidance: "Work in Progress" }} progress={null} spoilers />);
    expect(screen.getByText(/Acquisition instructions have not been verified/)).toBeInTheDocument();
    expect(screen.queryByText("Work in Progress")).not.toBeInTheDocument();
    state.guide = { itemId: entry.id, reviewed: true, coverage: "location-only", blocks: [block("location", "Deep Docks")] };
    view.rerender(<ItemDetailsContent entry={entry} progress={null} spoilers />);
    expect(screen.getByText(/A route and its requirements have not been verified/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Steps" })).not.toBeInTheDocument();
    view.rerender(<ItemDetailsContent entry={entry} progress={null} spoilers presentation="compact" />);
    expect(screen.getByText("Deep Docks")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "How to obtain" })).not.toBeInTheDocument();
    expect(screen.queryByText("Guidance sources")).not.toBeInTheDocument();
  });
  it("retains human-readable map actions and Atlas guidance independently of Progress concealment", () => {
    const marker = roomAtlas.locations.find(marker => marker.itemId === entry.id)!;
    const showLocation = vi.fn();
    const view = render(<ItemDetailsContent entry={entry} progress={null} spoilers showLocation={showLocation} />);
    expect(screen.getAllByText(sceneDisplayName(marker.sceneId), { exact: false }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole("button", { name: "Show on room atlas" })[0]!);
    expect(showLocation).toHaveBeenCalledWith(marker.sceneId, entry.id);
    view.rerender(<LocationDetailsContent marker={marker} progress={null} />);
    expect(screen.getByText("60 Rosaries")).toBeInTheDocument();
    const unlinked = roomAtlas.locations.find(marker => !marker.itemId)!;
    view.rerender(<LocationDetailsContent marker={unlinked} progress={null} />);
    expect(screen.getByText(/No additional description or guidance/)).toBeInTheDocument();
    expect(screen.queryByText("60 Rosaries")).not.toBeInTheDocument();
  });
});
