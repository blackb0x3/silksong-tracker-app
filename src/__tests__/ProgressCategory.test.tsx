import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ProgressCategory } from "../components/ProgressCategory";
import { catalog } from "../lib/catalog";
import type { SavedProgress } from "../lib/ipc";

const entry = catalog.entries.find(item => item.categoryId === "category.abilities" && item.spoiler && !item.variantOf)!;
const category = catalog.categories.find(item => item.id === entry.categoryId)!;
type Item = SavedProgress["items"][number];
const fact = (acquired: Item["acquired"], extra: Partial<Item> = {}): Item => ({
  id: entry.id, acquired, quantity: null, active: "unknown", discovered: "unknown", ...extra,
});
function Category({ item, spoilers = true }: { item?: Item; spoilers?: boolean }) {
  return <ProgressCategory category={category} all={[entry]} entries={[entry]} applicable={[entry]}
    states={new Map(item ? [[entry.id, item]] : [])} spoilers={spoilers} selectedId={null} select={vi.fn()} />;
}

it("moves the completion check to the main symbol and keeps state text free of repeated symbols", () => {
  const view = render(<Category item={fact("no")} />);
  const card = screen.getByRole("button", { name: `${entry.label}: Missing` });
  expect(card.querySelector(".progress-item-symbol")).toHaveTextContent(category.symbol);
  expect(card.querySelector(".progress-item-state")?.textContent).toBe("Missing");
  view.rerender(<Category item={fact("yes")} />);
  expect(card).toHaveClass("state-yes");
  expect(card.querySelector(".progress-item-symbol")?.textContent).toBe("✓");
  expect(card.querySelector(".progress-item-symbol")).toHaveAttribute("aria-hidden", "true");
  expect(card.querySelector(".progress-item-state")?.textContent).toBe("Completed");
  expect(card).toHaveAccessibleName(`${entry.label}: Completed`);
  view.rerender(<Category />);
  expect(card.querySelector(".progress-item-symbol")).toHaveTextContent(category.symbol);
  expect(card.querySelector(".progress-item-state")?.textContent).toBe("Unknown");
});

it.each([
  [fact("no", { active: "yes" }), "Active"],
  [fact("no", { discovered: "yes" }), "Encountered"],
  [fact("yes", { quantity: 2 }), "Completed · 2"],
] as const)("retains supported state and quantity labels without a leading glyph", (item, text) => {
  render(<Category item={item} />);
  expect(screen.getByRole("button").querySelector(".progress-item-state")?.textContent).toBe(text);
});

it("keeps uncollected spoiler records concealed and reveals the completed check only for saved completion", () => {
  const view = render(<Category item={fact("unknown")} spoilers={false} />);
  const hidden = screen.getByRole("button", { name: `Hidden ${category.label} item` });
  expect(hidden).toBeDisabled();
  expect(hidden.querySelector(".progress-item-symbol")?.textContent).toBe("?");
  expect(hidden.querySelector(".progress-item-state")?.textContent).toBe("Unknown");
  expect(screen.queryByText(entry.label)).not.toBeInTheDocument();
  view.rerender(<Category item={fact("yes")} spoilers={false} />);
  const completed = screen.getByRole("button", { name: `${entry.label}: Completed` });
  expect(completed).toBeEnabled();
  expect(completed.querySelector(".progress-item-symbol")?.textContent).toBe("✓");
  expect(completed.querySelector(".progress-item-state")?.textContent).toBe("Completed");
});
