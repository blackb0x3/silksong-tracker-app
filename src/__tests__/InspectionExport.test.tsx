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
