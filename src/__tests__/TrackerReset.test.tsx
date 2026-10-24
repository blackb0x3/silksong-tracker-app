import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { TrackerReset } from "../components/TrackerReset";
import { resetTracking } from "../lib/ipc";
vi.mock("../lib/ipc", () => ({ resetTracking: vi.fn() }));
vi.mock("../lib/trackingStore", () => ({ trackingStore: { accept: vi.fn() } }));
it("cancellation is a no-op and inspection reset needs explicit confirmation", () => {
  const clearInspection = vi.fn();
  render(<TrackerReset selection={{ account: "123", slot: 2 }} generation={1} clearInspection={clearInspection} />);
  fireEvent.click(screen.getByRole("button", { name: "Reset…" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(clearInspection).not.toHaveBeenCalled(); expect(resetTracking).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Reset…" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm reset" }));
  expect(clearInspection).toHaveBeenCalledTimes(1); expect(resetTracking).not.toHaveBeenCalled();
});

it("binds a confirmed cache reset to the generation displayed when opened", async () => {
  vi.mocked(resetTracking).mockRejectedValue("selection_changed");
  const clearInspection = vi.fn();
  const { rerender } = render(<TrackerReset selection={{ account: "123", slot: 2 }} generation={1} clearInspection={clearInspection} />);
  fireEvent.change(screen.getByLabelText("Reset scope"), { target: { value: "selected_cache" } });
  fireEvent.click(screen.getByRole("button", { name: "Reset…" }));
  rerender(<TrackerReset selection={{ account: "456", slot: 2 }} generation={2} clearInspection={clearInspection} />);
  fireEvent.click(screen.getByRole("button", { name: "Confirm reset" }));
  await screen.findByRole("alert");
  expect(resetTracking).toHaveBeenCalledWith("selected_cache", 1);
  expect(clearInspection).not.toHaveBeenCalled();
});
