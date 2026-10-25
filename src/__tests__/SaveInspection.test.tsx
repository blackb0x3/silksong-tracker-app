import { HeaderActionsContext } from "../lib/headerActions";
import { TrackedModeIdentity } from "../components/TrackedModeIdentity";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SaveInspection } from "../components/SaveInspection";
import { inspectFile } from "../lib/inspection";
import { inspectSelected } from "../lib/ipc";
vi.mock("../lib/inspection", () => ({ inspectFile: vi.fn() }));
vi.mock("../lib/ipc", () => ({ inspectSelected: vi.fn(), inspectSave: vi.fn(), exportInspection: vi.fn(), resetTracking: vi.fn() }));
vi.mock("../lib/trackingStore", () => ({ trackingStore: { accept: vi.fn() } }));
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: () => ({ snapshot: { selection: { account: "123", slot: 2 }, generation: 1, health: "watching", freshness: "saved", progress: { summary: { permadeathMode: 1 } } }, unavailable: false }) }));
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

it("keeps explicit JSON drop inspection separate and cancelled selection is a no-op", async () => {
  vi.mocked(inspectFile).mockResolvedValue({ selection: null, generation: null, supported: false, progress: null, json: '{"synthetic":true}' });
  render(<SaveInspection />);
  const input = screen.getByLabelText("Choose or drop a file to inspect");
  fireEvent.change(input, { target: { files: [] } });
  expect(inspectFile).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Import format"), { target: { value: "json" } });
  const file = new File(["{}"], "synthetic.json", { type: "application/json" });
  fireEvent.drop(input, { dataTransfer: { files: [file] } });
  expect(await screen.findByRole("heading", { name: "Imported inspection" })).toBeInTheDocument();
  expect(inspectFile).toHaveBeenCalledWith(file, "json");
});

it("keeps the workbench keyboard actions disabled while reading and bounds only the preview", async () => {
  let finish: ((value: Awaited<ReturnType<typeof inspectSelected>>) => void) | undefined;
  vi.mocked(inspectSelected).mockReturnValue(new Promise(resolve => { finish = resolve; }));
  render(<SaveInspection />);
  expect(screen.getByRole("heading", { name: /Save preview/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Inspect tracked save" }));
  expect(screen.getByLabelText("Import format")).toBeDisabled();
  expect(screen.getByLabelText("Choose or drop a file to inspect")).toBeDisabled();
  const json = JSON.stringify({ fixture: "x".repeat(70000) });
  finish?.({ selection: null, generation: null, supported: false, progress: null, json });
  expect(await screen.findByLabelText("Decoded save JSON")).toHaveValue(json.slice(0, 65536));
  expect(screen.getByText(/Preview limited to/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Copy inspected JSON" })).toBeEnabled();
  expect(screen.getByRole("button", { name: "Clear inspection" })).toBeEnabled();
});

it("keeps tracked Steel Soul identity when an imported file describes Classic mode", async () => {
  const json = '{"playerData":{"permadeathMode":0}}';
  vi.mocked(inspectFile).mockResolvedValue({ selection: null, generation: null, supported: false, progress: null, json });
  render(<><TrackedModeIdentity /><SaveInspection /></>);
  fireEvent.change(screen.getByLabelText("Import format"), { target: { value: "json" } });
  fireEvent.drop(screen.getByLabelText("Choose or drop a file to inspect"), { dataTransfer: { files: [new File([json], "synthetic.json")] } });
  expect(await screen.findByLabelText("Decoded save JSON")).toHaveValue(json);
  expect(screen.getByLabelText("Tracked save mode")).toHaveTextContent("Steel SoulTracked save · Slot 2");
});

it("places the same inspection controls in the header without losing import selection on updates", () => {
  const header = document.createElement("header");
  document.body.append(header);
  const tree = <HeaderActionsContext value={header}><SaveInspection /></HeaderActionsContext>;
  const view = render(tree);
  const format = screen.getByLabelText("Import format");
  expect(header).toContainElement(format);
  expect(header).toContainElement(screen.getByRole("button", { name: "Inspect tracked save" }));
  fireEvent.change(format, { target: { value: "json" } });
  view.rerender(tree);
  expect(screen.getByLabelText("Import format")).toBe(format);
  expect(format).toHaveValue("json");
  expect(screen.getByLabelText("Choose or drop a file to inspect")).toHaveAttribute("accept", ".json");
  view.unmount();
  header.remove();
});
