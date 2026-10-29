import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AtlasLocationChoices } from "../components/AtlasLocationChoices";
import { AtlasLocationSummary } from "../components/AtlasLocationSummary";
import { roomAtlas } from "../lib/roomAtlas";
import { savedProgressSchema } from "../lib/ipc";

const markers = ["pharloom:piece:17", "pharloom:piece:18"].map(id => roomAtlas.locations.find(marker => marker.id === id)!);
const progress = savedProgressSchema.parse({
  gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null },
  visitedScenesKnown: false, visitedSceneIds: [], rooms: [],
  items: markers.map((marker, index) => ({ id: marker.itemId, acquired: index === 0 ? "no" : "yes", quantity: null })),
});

it("keeps saved completion separate from choice selection and clears counts for unknown snapshots", () => {
  const select = vi.fn();
  const view = render(<AtlasLocationChoices markers={markers} selectedId={markers[0]!.id} progress={progress} select={select} />);
  expect(screen.getByText("1 completed · 1 missing · 0 unknown")).toBeInTheDocument();
  const choices = screen.getByRole("list", { name: "Overlapping locations" });
  const completed = within(choices).getByRole("button", { name: /Mask Shard #19.*Dark Hearts.*Completed/ });
  expect(completed).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(completed);
  expect(select).toHaveBeenCalledWith(markers[1]!.id);
  view.rerender(<AtlasLocationChoices markers={markers} selectedId={markers[1]!.id} progress={progress} select={select} />);
  expect(completed).toHaveAttribute("aria-pressed", "true");
  expect(completed).toHaveTextContent("Completed");
  expect(within(choices).getByRole("button", { name: /Mask Shard #18.*Missing/ })).toHaveAttribute("aria-pressed", "false");
  view.rerender(<AtlasLocationChoices markers={markers} selectedId={markers[1]!.id} progress={null} select={select} />);
  expect(screen.getByText("0 completed · 0 missing · 2 unknown")).toBeInTheDocument();
  expect(within(choices).getAllByRole("button", { name: /Unknown/ })).toHaveLength(2);
  expect(screen.queryByText("Completed")).not.toBeInTheDocument();
});

it("keeps source-specific guidance and precision caveats in the brief location summary", () => {
  const view = render(<AtlasLocationSummary marker={markers[0]!} progress={progress} />);
  expect(screen.getByText("Missing")).toBeInTheDocument();
  expect(screen.getByText(/The Hidden Hunter/)).toBeInTheDocument();
  expect(screen.getByText(/Bellhart · Belltown · Act 3/)).toBeInTheDocument();
  view.rerender(<AtlasLocationSummary marker={{ ...markers[0]!, itemId: null, precision: "scene" }} progress={null} />);
  expect(screen.getByText("Room-level hint, not an exact object position.")).toBeInTheDocument();
  expect(screen.getByText("Completion tracking is not available for this location.")).toBeInTheDocument();
  expect(screen.getByText("Unknown")).toBeInTheDocument();
});
