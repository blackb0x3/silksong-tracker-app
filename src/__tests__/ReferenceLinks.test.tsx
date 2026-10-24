import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReferenceLinks } from "../components/ReferenceLinks";
import { openReference } from "../lib/ipc";
vi.mock("../lib/ipc", () => ({ openReference: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("optional references", () => {
  it("renders local help without requesting external navigation", () => {
    render(<ReferenceLinks />);
    expect(openReference).not.toHaveBeenCalled();
    expect(screen.getByText(/tracker remains usable offline/)).toBeInTheDocument();
    expect(screen.getByText(/not this application’s support channels/)).toBeInTheDocument();
  });
  it("sends only the symbolic destination after a click and handles failure", async () => {
    vi.mocked(openReference).mockRejectedValueOnce(new Error("unavailable"));
    render(<ReferenceLinks />);
    fireEvent.click(screen.getByRole("button", { name: "Open Silksong wiki" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Could not open your browser"));
    expect(openReference).toHaveBeenCalledExactlyOnceWith("wiki");
    expect(screen.getByRole("button", { name: "Open Silksong wiki" })).toBeEnabled();
  });
});
