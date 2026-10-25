import { HeaderActionsContext } from "../lib/headerActions";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SaveHelp } from "../components/SaveHelp";
it("copies only an explicitly requested template and distinguishes unsupported platforms", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  render(<SaveHelp />);
  expect(writeText).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Copy location template" }));
  expect(await screen.findByRole("status")).toHaveTextContent("copied");
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining("%USERPROFILE%"));
  fireEvent.change(screen.getByLabelText("Platform and store"), { target: { value: "linux" } });
  expect(screen.getByText(/Automatic discovery for this configuration is not verified/)).toBeInTheDocument();
});
it("explains current map coverage and leaves a selectable template after clipboard failure", async () => {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error("unavailable")) } });
  render(<SaveHelp />);
  expect(screen.getByText(/Unlocked sections uses saved map purchases/)).toBeInTheDocument();
  expect(screen.getByText(/Select any icon/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Copy location template" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Clipboard unavailable");
  expect(screen.getByText(/%USERPROFILE%/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Platform and store"), { target: { value: "macos" } });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Copy location template" })).not.toBeInTheDocument();
});

it("provides header topic links to focusable headings", () => {
  const header = document.createElement("header");
  document.body.append(header);
  const view = render(<HeaderActionsContext value={header}><SaveHelp /></HeaderActionsContext>);
  const topics = screen.getByRole("navigation", { name: "Help topics" });
  expect(header).toContainElement(topics);
  for (const link of topics.querySelectorAll("a")) {
    const target = document.querySelector(link.hash);
    expect(target).toBeInTheDocument();
    expect(target).toHaveAttribute("tabindex", "-1");
  }
  view.unmount();
  header.remove();
});
