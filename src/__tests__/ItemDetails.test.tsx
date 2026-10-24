import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ItemDetails } from "../components/ItemDetails";
import { catalog } from "../lib/catalog";
import { savedProgressSchema } from "../lib/ipc";
vi.mock("../hooks/useUiPreferences", () => ({ useUiPreferences: () => ({ value: { spoilers: false } }) }));
it("masks an open detail view when rollback or slot change removes its acquisition evidence", () => {
  const show = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
  const close = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: vi.fn() });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: vi.fn() });
  const entry = catalog.entries.find(entry => entry.id === "item.tools.straight-pin")!;
  const progress = savedProgressSchema.parse({ gameVersion: "1.0.30000", summary: { completionPercentage: null, playTime: null, rosaries: null, shellShards: null, permadeathMode: null }, visitedScenesKnown: false, visitedSceneIds: [], rooms: [], items: [{ id: entry.id, acquired: "yes", quantity: null }] });
  const view = render(<ItemDetails entry={entry} progress={progress} close={vi.fn()} />);
  try {
    expect(screen.getByText("Straight Pin")).toBeInTheDocument();
    view.rerender(<ItemDetails entry={entry} progress={null} close={vi.fn()} />);
    expect(screen.queryByText("Straight Pin")).not.toBeInTheDocument();
    expect(screen.getByText("Undiscovered")).toBeInTheDocument();
  } finally {
    view.unmount();
    if (show) Object.defineProperty(HTMLDialogElement.prototype, "showModal", show); else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    if (close) Object.defineProperty(HTMLDialogElement.prototype, "close", close); else Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
  }
});
