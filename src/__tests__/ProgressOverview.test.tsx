import { createContext, useContext, useState, type ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { CompletionTracker } from "../components/CompletionTracker";
import { catalog } from "../lib/catalog";
import { AppNavigationContext } from "../lib/appNavigation";
import { trackingSnapshotSchema, uiPreferencesSchema, type TrackingSnapshot, type UiPreferences } from "../lib/ipc";
import empty from "./fixtures/tracking-empty.json";
const defaults = uiPreferencesSchema.parse({ version: 1, section: "Main Progress", acts: ["1", "2", "3"], status: "all", spoilers: true, mapViewport: null, mapVisitedOnly: false, mapCategories: [] });
const prefsContext = createContext<{ value: UiPreferences; update: (change: Partial<UiPreferences>) => void }>({ value: defaults, update: () => {} });
const trackingContext = createContext<TrackingSnapshot | null>(null);
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => ({ ...useContext(prefsContext), error: false, loaded: true }) }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: useContext(trackingContext), unavailable: false }) }));
vi.mock("../hooks/useWideInspector", () => ({ useWideInspector: () => true }));
function Preferences({ initial = defaults, children }: { initial?: UiPreferences; children: ReactNode }) {
  const [value, setValue] = useState(initial);
  return <prefsContext.Provider value={{ value, update: change => setValue(previous => ({ ...previous, ...change })) }}>{children}</prefsContext.Provider>;
}
const ability = catalog.entries.find(entry => entry.categoryId === "category.abilities" && !entry.variantOf)!;
const abilityCategory = catalog.categories.find(category => category.id === ability.categoryId)!;
const snapshot = trackingSnapshotSchema.parse({ ...empty, generation: 1, revision: 1, selection: { account: "123", slot: 2 }, selectionSource: "explicit", health: "watching", freshness: "saved", lastSuccessAt: 1000,
  progress: { gameVersion: "1.0.30000", summary: { completionPercentage: 12.5, playTime: 3661, rosaries: 55, shellShards: 20, permadeathMode: 0 }, visitedScenesKnown: true, visitedSceneIds: [], rooms: [], items: [{ id: ability.id, acquired: "yes", quantity: null }] } });
const showModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
const closeDialog = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } });
});
afterEach(() => {
  if (showModal) Object.defineProperty(HTMLDialogElement.prototype, "showModal", showModal); else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  if (closeDialog) Object.defineProperty(HTMLDialogElement.prototype, "close", closeDialog); else Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});
it("keeps game percentage separate from catalog counts and expands desktop inspector to full details", () => {
  render(<Preferences><trackingContext.Provider value={snapshot}><CompletionTracker /></trackingContext.Provider></Preferences>);
  expect(within(screen.getByRole("region", { name: "Summary and stats" })).getByText("12.5%")).toBeInTheDocument();
  const card = within(screen.getByRole("region", { name: abilityCategory.label })).getByRole("button", { name: `${ability.label}: Completed` });
  card.focus(); fireEvent.click(card);
  const panel = screen.getByRole("region", { name: ability.label });
  expect(within(panel).getByRole("heading", { name: ability.label })).toHaveFocus();
  fireEvent.click(within(panel).getByRole("button", { name: "Open full item details" }));
  expect(screen.getByRole("dialog", { name: ability.label })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close item details" }));
  fireEvent.click(screen.getByRole("button", { name: "Close item inspector" }));
  expect(card).toHaveFocus();
});
it("invalidates an inspector on filter removal and selected-save generation changes", () => {
  const view = render(<Preferences><trackingContext.Provider value={snapshot}><CompletionTracker /></trackingContext.Provider></Preferences>);
  fireEvent.click(screen.getByRole("button", { name: `${ability.label}: Completed` }));
  fireEvent.change(screen.getByRole("combobox", { name: "Status" }), { target: { value: "no" } });
  expect(screen.queryByRole("region", { name: ability.label })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "Status" }), { target: { value: "all" } });
  expect(screen.queryByRole("region", { name: ability.label })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: `${ability.label}: Completed` }));
  view.rerender(<Preferences><trackingContext.Provider value={{ ...snapshot, generation: 2 }}><CompletionTracker /></trackingContext.Provider></Preferences>);
  expect(screen.queryByRole("region", { name: ability.label })).not.toBeInTheDocument();
});
it("updates same-profile inspector facts without remounting or losing full details access", () => {
  const view = render(<Preferences><trackingContext.Provider value={snapshot}><CompletionTracker /></trackingContext.Provider></Preferences>);
  fireEvent.click(screen.getByRole("button", { name: `${ability.label}: Completed` }));
  const changed = trackingSnapshotSchema.parse({ ...snapshot, revision: 2, progress: { ...snapshot.progress, items: [{ id: ability.id, acquired: "no", quantity: null }] } });
  view.rerender(<Preferences><trackingContext.Provider value={changed}><CompletionTracker /></trackingContext.Provider></Preferences>);
  expect(within(screen.getByRole("region", { name: ability.label })).getByText("Missing")).toBeInTheDocument();
});
it("offers an explicit linked-record reveal without silently disabling Progress spoilers", () => {
  const target = catalog.entries.find(entry => entry.id === "item.tools.straight-pin")!;
  render(<Preferences initial={{ ...defaults, spoilers: false }}><AppNavigationContext value={{ showLocation: vi.fn(), showProgress: vi.fn(), clearProgressTarget: vi.fn(), progressTarget: { itemId: target.id, requestId: 1 } }}><CompletionTracker /></AppNavigationContext></Preferences>);
  expect(screen.getByRole("region", { name: "Linked atlas record" })).not.toHaveTextContent(target.label);
  expect(screen.getByRole("checkbox", { name: "Reveal uncollected names" })).not.toBeChecked();
  fireEvent.click(screen.getByRole("checkbox", { name: "Reveal uncollected names" }));
  fireEvent.click(screen.getByRole("button", { name: "Show linked record and clear act/status filters" }));
  expect(screen.getByRole("region", { name: target.label })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Linked atlas record" })).not.toBeInTheDocument();
});
it("keeps every section reachable and expands bounded category lists on request", () => {
  render(<Preferences><CompletionTracker /></Preferences>);
  const sections = screen.getByRole("navigation", { name: "Progress sections" });
  for (const section of [...new Set(catalog.categories.map(category => category.section))]) expect(within(sections).getByRole("button", { name: section })).toBeInTheDocument();
  fireEvent.click(within(sections).getByRole("button", { name: "Journal" }));
  const more = screen.getAllByRole("button", { name: /^Show more/ })[0]!;
  const category = more.closest("section")!;
  const before = within(category).getAllByRole("button").length;
  fireEvent.click(more);
  expect(within(category).getAllByRole("button").length).toBeGreaterThan(before);
});
it("uses actual wish and journal categories rather than treating quest rewards or bosses as sidebar entries", () => {
  const reward = catalog.entries.find(entry => entry.rules.some(rule => rule.kind === "quest") && catalog.categories.find(category => category.id === entry.categoryId)?.section !== "Wishes")!;
  const wish = catalog.entries.find(entry => entry.rules.some(rule => rule.kind === "quest") && catalog.categories.find(category => category.id === entry.categoryId)?.section === "Wishes")!;
  const journal = catalog.entries.find(entry => entry.rules.some(rule => rule.kind === "journal") && catalog.categories.find(category => category.id === entry.categoryId)?.section === "Journal")!;
  const changed = trackingSnapshotSchema.parse({ ...snapshot, progress: { ...snapshot.progress, items: [
    { id: reward.id, acquired: "no", active: "yes", quantity: null },
    { id: wish.id, acquired: "no", active: "yes", quantity: null },
    { id: journal.id, acquired: "no", discovered: "yes", quantity: null },
  ] } });
  render(<Preferences><trackingContext.Provider value={changed}><CompletionTracker /></trackingContext.Provider></Preferences>);
  const sidebar = screen.getByRole("complementary", { name: "Quests, journal and detailed view" });
  expect(within(sidebar).getByText(wish.label)).toBeInTheDocument();
  expect(within(sidebar).getByText(journal.label)).toBeInTheDocument();
  expect(within(sidebar).queryByText(reward.label)).not.toBeInTheDocument();
});
it("expires pending Atlas targets when the saved profile changes", () => {
  const clearProgressTarget = vi.fn();
  const navigation = { showLocation: vi.fn(), showProgress: vi.fn(), clearProgressTarget, progressTarget: { itemId: ability.id, requestId: 1 } };
  const view = render(<Preferences><AppNavigationContext value={navigation}><trackingContext.Provider value={snapshot}><CompletionTracker /></trackingContext.Provider></AppNavigationContext></Preferences>);
  expect(screen.getByRole("region", { name: "Linked atlas record" })).toBeInTheDocument();
  view.rerender(<Preferences><AppNavigationContext value={navigation}><trackingContext.Provider value={{ ...snapshot, generation: 2 }}><CompletionTracker /></trackingContext.Provider></AppNavigationContext></Preferences>);
  expect(screen.queryByRole("region", { name: "Linked atlas record" })).not.toBeInTheDocument();
  expect(clearProgressTarget).toHaveBeenCalledOnce();
});
