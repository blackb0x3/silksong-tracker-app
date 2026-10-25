import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MapViewport } from "../components/MapViewport";
import type { AtlasRoom } from "../lib/roomAtlas";

const scene = { id: "scene", width: 100, height: 100 };
function View({ extent = scene }: { extent?: AtlasRoom }) {
  const [view, setView] = useState({ x: 0, y: 0, width: 100, height: 100 });
  return <MapViewport extent={extent} label="Test atlas" view={view} setView={setView} toolbar={<label>Coverage<input aria-label="Test coverage" /></label>} tools={<details><summary>Map help</summary><p>Map instructions</p></details>} palette={<aside><button>Test palette</button></aside>}><rect width={100} height={100} /></MapViewport>;
}
function wheel(element: Element, deltaY = 100) {
  const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY });
  fireEvent(element, event);
  return event;
}

describe("atlas wheel scrolling", () => {
  it("cancels page scrolling and zooms when wheeling over the map or its artwork", () => {
    const { container } = render(<View />);
    const map = screen.getByRole("group", { name: "Test atlas" });
    expect(wheel(map, -100).defaultPrevented).toBe(true);
    const zoomed = map.getAttribute("viewBox");
    expect(zoomed).not.toBe("0 0 100 100");
    const shape = container.querySelector("rect");
    if (!shape) throw new Error("Missing test map artwork");
    expect(wheel(shape, 100).defaultPrevented).toBe(true);
    expect(map.getAttribute("viewBox")).not.toBe(zoomed);
  });
  it("preserves page scrolling outside the map, including map controls", () => {
    render(<><p>Outside map</p><View /></>);
    const map = screen.getByRole("group", { name: "Test atlas" });
    expect(wheel(screen.getByText("Outside map")).defaultPrevented).toBe(false);
    expect(wheel(screen.getByRole("button", { name: "Zoom in" })).defaultPrevented).toBe(false);
    expect(wheel(document.body).defaultPrevented).toBe(false);
    expect(wheel(screen.getByRole("button", { name: "Test palette" })).defaultPrevented).toBe(false);
    expect(wheel(screen.getByRole("textbox", { name: "Test coverage" })).defaultPrevented).toBe(false);
    expect(map.closest(".map-viewport-panel")).toContainElement(screen.getByRole("button", { name: "Test palette" }));
    expect(map).toHaveAttribute("viewBox", "0 0 100 100");
  });
  it("removes wheel interception when leaving the atlas tab and restores it on return", () => {
    const { rerender } = render(<View />);
    const oldMap = screen.getByRole("group", { name: "Test atlas" });
    rerender(<p>Progress tab</p>);
    expect(wheel(oldMap).defaultPrevented).toBe(false);
    expect(wheel(screen.getByText("Progress tab")).defaultPrevented).toBe(false);
    rerender(<View />);
    expect(wheel(screen.getByRole("group", { name: "Test atlas" })).defaultPrevented).toBe(true);
  });
  it("does not accumulate zoom handlers when the scene changes", () => {
    const { rerender } = render(<View />);
    rerender(<View extent={{ ...scene, id: "world" }} />);
    const map = screen.getByRole("group", { name: "Test atlas" });
    wheel(map, 100);
    expect(Number(map.getAttribute("viewBox")?.split(" ")[2])).toBeCloseTo(110);
  });
});


it("keeps normal map height stable after page scroll and respects zero dock occlusion", () => {
  const { container } = render(<div className="app-shell" style={{ paddingBottom: 32 }}><View /></div>);
  const panel = container.querySelector<HTMLDivElement>(".map-viewport-panel")!;
  panel.style.setProperty("--app-dock-height", "0px");
  const map = screen.getByRole("group", { name: "Test atlas" });
  const rect = vi.spyOn(map, "getBoundingClientRect").mockReturnValue({ top: 100 } as DOMRect);
  const tools = container.querySelector(".atlas-map-tools")!;
  const toolsRect = vi.spyOn(tools, "getBoundingClientRect").mockReturnValue({ height: 30 } as DOMRect);
  fireEvent(window, new Event("resize"));
  const initial = map.style.height;
  vi.stubGlobal("scrollY", 200);
  rect.mockReturnValue({ top: -100 } as DOMRect);
  fireEvent(window, new Event("resize"));
  expect(map.style.height).toBe(initial);
  expect(initial).toBe(`${window.innerHeight - 100 - 30 - 32 - 2}px`);
  toolsRect.mockReturnValue({ height: 130 } as DOMRect);
  fireEvent(window, new Event("resize"));
  expect(map.style.height).toBe(`${Number.parseFloat(initial) - 100}px`);
  toolsRect.mockRestore();
  vi.unstubAllGlobals();
  rect.mockRestore();
});
