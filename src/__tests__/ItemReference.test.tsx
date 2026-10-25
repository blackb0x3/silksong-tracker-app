import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { ItemReference } from "../components/ItemReference";

vi.mock("../lib/acquisitionGuidance", () => ({
  guidancePack: { families: [{ familyId: "family.book", label: "Reference book", inventory: true }, { familyId: "family.helper", label: "Internal helper", inventory: false }] },
  guidanceSources: new Map(),
  guidanceForFamily: () => ({ coverage: "hint", reviewed: true, blocks: [{ kind: "step", text: "Collect the book from the listed source.", sourceId: "source.fixture", sourcePath: "fixture", review: "reviewed" }] }),
  guidanceForItem: () => undefined,
  guidanceForLocation: () => undefined,
}));
afterEach(cleanup);
const descriptors = ["showModal", "close"].map(name => [name, Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name)] as const);
beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } });
});
afterAll(() => { for (const [name, descriptor] of descriptors) { if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor); else Reflect.deleteProperty(HTMLDialogElement.prototype, name); } });

it("keeps knowledge-only inventory available without changing completion or requiring a save", () => {
  render(<ItemReference spoilers progress={null} />);
  const trigger = screen.getByRole("button", { name: "Item reference" });
  trigger.focus();
  fireEvent.click(trigger);
  expect(screen.getByText(/do not add to your completion totals/)).toBeInTheDocument();
  expect(screen.queryByText("Internal helper")).not.toBeInTheDocument();
  const search = screen.getByRole("searchbox");
  search.focus();
  fireEvent.change(search, { target: { value: "book" } });
  expect(search).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Reference book" }));
  expect(screen.getByText("Collect the book from the listed source.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close item reference" }));
  expect(trigger).toHaveFocus();
});

it("conceals inventory names and selected instructions when Progress spoiler visibility is disabled", () => {
  const view = render(<ItemReference spoilers progress={null} />);
  fireEvent.click(screen.getByRole("button", { name: "Item reference" }));
  fireEvent.click(screen.getByRole("button", { name: "Reference book" }));
  view.rerender(<ItemReference spoilers={false} progress={null} />);
  expect(screen.getByText(/Enable Reveal uncollected names/)).toBeInTheDocument();
  expect(screen.queryByText("Reference book")).not.toBeInTheDocument();
  expect(screen.queryByText("Collect the book from the listed source.")).not.toBeInTheDocument();
});
