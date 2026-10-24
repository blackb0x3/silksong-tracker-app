import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SaveInspection } from "../components/SaveInspection";
import { inspectSelected } from "../lib/ipc";
vi.mock("../lib/ipc", () => ({ inspectSelected: vi.fn(), inspectSave: vi.fn() }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: { selection: { account: "123", slot: 2 }, generation: 1 }, unavailable: false }) }));
it("inspects only on request and preserves previous valid inspection after failure", async () => {
  vi.mocked(inspectSelected).mockResolvedValueOnce({ selection: { account: "123", slot: 2 }, generation: 1, supported: false, progress: null, json: '{"test":"original fixture"}' }).mockRejectedValueOnce("invalid_save");
  render(<SaveInspection />);
  expect(inspectSelected).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Inspect tracked save" }));
  expect(await screen.findByLabelText("Decoded save JSON")).toHaveValue('{"test":"original fixture"}');
  await waitFor(() => { expect(screen.getByRole("button", { name: "Inspect tracked save" })).toBeEnabled(); });
  fireEvent.click(screen.getByRole("button", { name: "Inspect tracked save" }));
  await screen.findByRole("alert");
  expect(screen.getByLabelText("Decoded save JSON")).toHaveValue('{"test":"original fixture"}');
  fireEvent.click(screen.getByRole("button", { name: "Clear inspection" }));
  expect(screen.queryByLabelText("Decoded save JSON")).not.toBeInTheDocument();
});
