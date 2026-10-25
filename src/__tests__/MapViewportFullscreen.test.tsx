import { useState } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeaderActionsContext } from "../lib/headerActions";
import { MapViewport } from "../components/MapViewport";

const fullscreenElementDescriptor = Object.getOwnPropertyDescriptor(document, "fullscreenElement");
const exitFullscreenDescriptor = Object.getOwnPropertyDescriptor(document, "exitFullscreen");
afterEach(() => {
  for (const [name, descriptor] of [["fullscreenElement", fullscreenElementDescriptor], ["exitFullscreen", exitFullscreenDescriptor]] as const) {
    if (descriptor) Object.defineProperty(document, name, descriptor);
    else Reflect.deleteProperty(document, name);
  }
  vi.restoreAllMocks();
});
function View() {
  const [view, setView] = useState({ x: 0, y: 0, width: 100, height: 100 });
  return <MapViewport extent={{ id: "scene", width: 100, height: 100 }} label="Test map" view={view} setView={setView}><rect width={100} height={100} /></MapViewport>;
}
function fullscreenApi() {
  const panel = screen.getByRole("group", { name: "Test map" }).closest(".map-viewport-panel");
  if (!panel) throw new Error("Missing viewport panel");
  let active: Element | null = null;
  const change = (element: Element | null) => {
    active = element;
    document.dispatchEvent(new Event("fullscreenchange"));
  };
  const request = vi.fn(() => { change(panel); return Promise.resolve(); });
  const exit = vi.fn(() => { change(null); return Promise.resolve(); });
  Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => active });
  Object.defineProperty(document, "exitFullscreen", { configurable: true, value: exit });
  Object.defineProperty(panel, "requestFullscreen", { configurable: true, value: request });
  return { panel, request, exit, change };
}

describe("atlas fullscreen toggle", () => {
  it("enters fullscreen then exits on the second click", async () => {
    render(<View />);
    const api = fullscreenApi();
    fireEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
    const exitButton = await screen.findByRole("button", { name: "Exit fullscreen" });
    await waitFor(() => expect(exitButton).toBeEnabled());
    expect(exitButton).toHaveAttribute("aria-pressed", "true");
    expect(document.fullscreenElement).toBe(api.panel);
    expect(screen.getByLabelText("Tracked save mode").closest(".map-viewport-panel")).toBe(api.panel);
    fireEvent.click(exitButton);
    await waitFor(() => expect(screen.getByRole("button", { name: "Fullscreen" })).toBeEnabled());
    expect(document.fullscreenElement).toBeNull();
    expect(api.request).toHaveBeenCalledTimes(1);
    expect(api.exit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Fullscreen" })).toHaveAttribute("aria-pressed", "false");
  });
  it("synchronizes after browser Escape or another external fullscreen change", async () => {
    render(<View />);
    const api = fullscreenApi();
    fireEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Exit fullscreen" })).toBeEnabled());
    act(() => api.change(null));
    expect(screen.getByRole("button", { name: "Fullscreen" })).toHaveAttribute("aria-pressed", "false");
    act(() => api.change(document.body));
    expect(screen.getByRole("button", { name: "Fullscreen" })).toHaveAttribute("aria-pressed", "false");
  });
  it("keeps actual state and allows retry after entry or exit rejection", async () => {
    render(<View />);
    const api = fullscreenApi();
    api.request.mockRejectedValueOnce(new Error("Denied"));
    fireEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Could not change fullscreen mode");
    expect(screen.getByRole("button", { name: "Fullscreen" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Exit fullscreen" })).toBeEnabled());
    expect(screen.queryByRole("status")).toBeNull();
    api.exit.mockRejectedValueOnce(new Error("Denied"));
    fireEvent.click(screen.getByRole("button", { name: "Exit fullscreen" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Could not change fullscreen mode");
    expect(screen.getByRole("button", { name: "Exit fullscreen" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Exit fullscreen" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Fullscreen" })).toBeEnabled());
    expect(screen.queryByRole("status")).toBeNull();
  });
  it("guards repeated clicks during a request and removes the change listener on unmount", async () => {
    const remove = vi.spyOn(document, "removeEventListener");
    const { unmount } = render(<View />);
    const api = fullscreenApi();
    let finish: () => void = () => {};
    api.request.mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
    const button = screen.getByRole("button", { name: "Fullscreen" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(api.request).toHaveBeenCalledTimes(1);
    await act(async () => { api.change(api.panel); finish(); await Promise.resolve(); });
    unmount();
    expect(remove).toHaveBeenCalledWith("fullscreenchange", expect.any(Function));
  });
  it("reports unavailable fullscreen without changing the toggle state", () => {
    render(<View />);
    fireEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
    expect(screen.getByRole("status")).toHaveTextContent("Fullscreen is unavailable");
    expect(screen.getByRole("button", { name: "Fullscreen" })).toHaveAttribute("aria-pressed", "false");
  });
});

it("keeps header controls usable inside fullscreen and restores their header location on exit", async () => {
  const header = document.createElement("header");
  document.body.append(header);
  const view = render(<HeaderActionsContext value={header}><View /></HeaderActionsContext>);
  const api = fullscreenApi();
  expect(header).toContainElement(screen.getByRole("button", { name: "Fullscreen" }));
  fireEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Exit fullscreen" })).toBeEnabled());
  expect(api.panel).toContainElement(screen.getByRole("button", { name: "Zoom in" }));
  expect(header).toBeEmptyDOMElement();
  fireEvent.click(screen.getByRole("button", { name: "Exit fullscreen" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Fullscreen" })).toBeEnabled());
  expect(header).toContainElement(screen.getByRole("button", { name: "Zoom in" }));
  view.unmount();
  header.remove();
});
