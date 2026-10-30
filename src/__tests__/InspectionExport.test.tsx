import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { InspectionExport } from "../components/InspectionExport";
import { exportInspection } from "../lib/ipc";
vi.mock("../lib/ipc", () => ({ exportInspection: vi.fn() }));
it("does not copy/export until requested and reports cancellation/failure", async () => {
  const writeText = vi.fn().mockRejectedValue(new Error("unavailable"));
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  vi.mocked(exportInspection).mockResolvedValue("cancelled");
  render(<InspectionExport json='{"synthetic":true}' />);
  expect(writeText).not.toHaveBeenCalled(); expect(exportInspection).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Export inspected JSON…" }));
  expect(await screen.findByRole("status")).toHaveTextContent("cancelled");
  fireEvent.click(screen.getByRole("button", { name: "Copy inspected JSON" }));
  expect(await screen.findByText(/Clipboard unavailable/)).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledWith('{"synthetic":true}');
});

it("reports success only after the requested operation resolves and allows another acknowledgement", async () => {
  let finish: ((result: "saved") => void) | undefined;
  vi.mocked(exportInspection).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const view = render(<InspectionExport json='{"synthetic":true}' />);
  const button = screen.getByRole("button", { name: "Export inspected JSON…" });
  fireEvent.click(button);
  expect(button).toBeDisabled();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  finish?.("saved");
  expect(await screen.findByRole("status")).toHaveTextContent("Inspected JSON exported.");
  expect(button).toBeEnabled();
  vi.mocked(exportInspection).mockResolvedValueOnce("cancelled");
  fireEvent.click(button);
  expect(await screen.findByText("Export cancelled.")).toBeInTheDocument();
  view.rerender(<InspectionExport json='{"synthetic":"updated"}' />);
  expect(screen.getByRole("status")).toHaveTextContent("Export cancelled.");
});
