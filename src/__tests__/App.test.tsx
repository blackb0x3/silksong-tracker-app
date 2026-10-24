import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import App from "../App";

vi.mock("../lib/logger", () => ({ logger: { info: vi.fn() } }));

it("renders the scaffold without claiming to detect a running game", () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: "Silksong Tracker" })).toBeInTheDocument();
  expect(screen.getByText(/automatic save detection are coming later/)).toBeInTheDocument();
});
