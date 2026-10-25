import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RecentItems } from "../components/RecentItems";
import { catalog } from "../lib/catalog";
import { emptyRecentItems, trackingSnapshotSchema, type TrackingSnapshot } from "../lib/ipc";
import empty from "./fixtures/tracking-empty.json";
const progress = { gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: 0 }, items: [], rooms: [], visitedScenesKnown: false, visitedSceneIds: [] };
const entries = catalog.entries.filter(entry => entry.categoryId === "category.tools").slice(0, 7);
const first = entries[0]; const newest = entries[3];
if (!first || !newest) throw new Error("Missing catalog test entries");
function snapshot(): TrackingSnapshot {
  return trackingSnapshotSchema.parse({ ...empty, selection: { account: "123", slot: 2 }, selectionSource: "explicit", health: "watching", freshness: "saved", lastSuccessAt: 1, progress,
    recentItems: { ...emptyRecentItems, ready: true, segment: 1, sequence: 2, rows: entries.map((entry, index) => ({ itemId: entry.id, batch: index < 3 ? 1 : 2, observedAt: index < 3 ? 100 : 50, evidence: index === 0 ? "newly_observed" : "changed_from_missing", kind: index === 6 ? "upgrade" : "item" })) },
  });
}
describe("recently recorded items", () => {
  it("shows truthful initial, cached, waiting and baseline states", () => {
    const select = vi.fn();
    const view = render(<RecentItems snapshot={null} visibleEntries={entries} select={select} />);
    expect(screen.getByText(/Select a save/)).toBeInTheDocument();
    const value = snapshot();
    view.rerender(<RecentItems snapshot={{ ...value, recentItems: emptyRecentItems, freshness: "cached" }} visibleEntries={entries} select={select} />);
    expect(screen.getByText(/Showing cached progress/)).toBeInTheDocument();
    view.rerender(<RecentItems snapshot={{ ...value, recentItems: emptyRecentItems, freshness: "none" }} visibleEntries={entries} select={select} />);
    expect(screen.getByText(/Waiting for the first valid/)).toBeInTheDocument();
    view.rerender(<RecentItems snapshot={{ ...value, recentItems: { ...value.recentItems, rows: [] } }} visibleEntries={entries} select={select} />);
    expect(screen.getByText(/Baseline established/)).toBeInTheDocument();
  });
  it("groups newest batches, expands a bounded list and opens canonical entries", () => {
    const select = vi.fn();
    const value = snapshot();
    const view = render(<RecentItems snapshot={value} visibleEntries={entries} select={select} />);
    expect(screen.getAllByRole("button")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: /Show all 7/ }));
    expect(screen.getAllByRole("button")).toHaveLength(8);
    expect(screen.getByText("Newly observed")).toBeInTheDocument();
    expect(screen.getByText("Recorded · Upgrade")).toBeInTheDocument();
    view.rerender(<RecentItems snapshot={{ ...value, revision: value.revision + 1 }} visibleEntries={entries} select={select} />);
    expect(screen.getAllByRole("button")).toHaveLength(8);
    fireEvent.click(screen.getByRole("button", { name: `${first.label} Newly observed` }));
    expect(select).toHaveBeenCalledWith(entries[0]);
    const lists = screen.getAllByRole("list");
    const list = lists[0]; if (!list) throw new Error("Missing observations list");
    expect(within(list).getAllByRole("button")[0]).toHaveTextContent(newest.label);
  });
  it("respects concealment and filters, clears on reset and reports stale gaps", () => {
    const value = snapshot(); const select = vi.fn();
    const view = render(<RecentItems snapshot={{ ...value, health: "stale", recentItems: { ...value.recentItems, gap: true, truncated: true } }} visibleEntries={[]} select={select} />);
    expect(screen.getByText(/No recorded items match/)).toBeInTheDocument();
    expect(screen.queryByText(first.label)).not.toBeInTheDocument();
    expect(screen.getByText(/Save updates unavailable/)).toBeInTheDocument();
    expect(screen.getByText(/gap in reading saves/)).toBeInTheDocument();
    expect(screen.getByText(/latest 100/)).toBeInTheDocument();
    view.rerender(<RecentItems snapshot={value} visibleEntries={entries} select={select} />);
    expect(screen.queryByText(/Save updates unavailable/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(6);
    view.rerender(<RecentItems snapshot={{ ...value, generation: 2, recentItems: emptyRecentItems }} visibleEntries={entries} select={select} />);
    expect(screen.queryByText(first.label)).not.toBeInTheDocument();
    expect(screen.queryByText(/gap in reading saves/)).not.toBeInTheDocument();
  });
});
