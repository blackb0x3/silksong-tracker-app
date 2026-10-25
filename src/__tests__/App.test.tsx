import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import App from "../App";

vi.mock("../lib/logger", () => ({ logger: { info: vi.fn() } }));

it("renders remembered-slot tracking without claiming active-slot detection", () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: "Progress overview" })).toBeInTheDocument();
  expect(screen.getByText(/Change it here when you switch slots in-game/)).toBeInTheDocument();
  expect(screen.getByLabelText("Account and slot")).toBeInTheDocument();
});
