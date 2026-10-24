import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CompletionTracker } from "../components/CompletionTracker";
import { useTrackingSnapshot } from "../hooks/useTrackingSnapshot";
vi.mock("../hooks/useTrackingSnapshot", () => ({ useTrackingSnapshot: vi.fn() }));
it("shows unknown catalog records and keeps concealed content out of search", () => {
  vi.mocked(useTrackingSnapshot).mockReturnValue({ snapshot: null, unavailable: false });
  render(<CompletionTracker />);
  expect(screen.getByText("Mode unknown")).toBeInTheDocument();
  expect(screen.getAllByText("Undiscovered").length).toBeGreaterThan(0);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Moss Mother" } });
  expect(screen.getByRole("status")).toHaveTextContent("No records match");
  fireEvent.click(screen.getByLabelText("Reveal uncollected names"));
  expect(screen.getAllByText("Moss Mother").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "None", exact: true }));
  expect(screen.getByRole("status")).toHaveTextContent("No records match");
});
