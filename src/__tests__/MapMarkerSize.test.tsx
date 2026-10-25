import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MapViewport } from "../components/MapViewport";

const extent = { id: "marker-sizing", width: 1000, height: 2000 };
let viewport = { width: 1200, height: 500 };
let invalidMatrix = false;
let notifyResize: (() => void) | undefined;
const disconnect = vi.fn();
const original = Object.getOwnPropertyDescriptor(SVGSVGElement.prototype, "getScreenCTM");
function scale(svg: SVGSVGElement) {
  const dimensions = svg.getAttribute("viewBox")?.split(" ").map(Number);
  if (!dimensions?.[2] || !dimensions[3]) throw new Error("Missing viewBox");
  return Math.min(viewport.width / dimensions[2], viewport.height / dimensions[3]);
}
function Example() {
  // A remembered wide view differs substantially from the tall fit extent.
  const [view, setView] = useState({ x: 0, y: 0, width: 800, height: 200 });
  return <MapViewport extent={extent} label="Sizing test" view={view} setView={setView}>
    <g><circle className="room-marker" r={1} /><text className="marker-glyph">◇</text></g>
  </MapViewport>;
}
function assertScreenSize(svg: SVGSVGElement) {
  expect(parseFloat(svg.style.getPropertyValue("--atlas-marker-radius")) * scale(svg) * 2).toBeCloseTo(18);
  expect(parseFloat(svg.style.getPropertyValue("--atlas-marker-font-size")) * scale(svg)).toBeCloseTo(14);
}
beforeEach(() => {
  viewport = { width: 1200, height: 500 };
  invalidMatrix = false;
  disconnect.mockClear();
  Object.defineProperty(SVGSVGElement.prototype, "getScreenCTM", { configurable: true, value: function (this: SVGSVGElement) {
    return invalidMatrix ? null : { a: scale(this), b: 0 };
  } });
  vi.stubGlobal("ResizeObserver", class {
    callback: () => void;
    constructor(callback: () => void) { this.callback = callback; }
    observe(element: Element) { if (element instanceof SVGSVGElement) notifyResize = this.callback; }
    disconnect = disconnect;
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  if (original) Object.defineProperty(SVGSVGElement.prototype, "getScreenCTM", original);
  else Reflect.deleteProperty(SVGSVGElement.prototype, "getScreenCTM");
});
describe("screen-space map marker sizes", () => {
  it("preserves diameter and glyph size across remembered views, fit, zoom, pan and reset aspect ratios", () => {
    const { container } = render(<Example />);
    const svg = container.querySelector<SVGSVGElement>("svg.room-canvas")!;
    assertScreenSize(svg);
    fireEvent.click(screen.getByRole("button", { name: "Fit / reset" }));
    assertScreenSize(svg);
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    assertScreenSize(svg);
    fireEvent.wheel(svg, { deltaY: 100 });
    assertScreenSize(svg);
    const beforePan = svg.style.getPropertyValue("--atlas-marker-radius");
    fireEvent.keyDown(svg, { key: "ArrowRight" });
    assertScreenSize(svg);
    expect(svg.style.getPropertyValue("--atlas-marker-radius")).toBe(beforePan);
    fireEvent.keyDown(svg, { key: "Home" });
    assertScreenSize(svg);
  });
  it("resizes inherited dimensions on layout/fullscreen changes without mutating marker children", () => {
    const { container, unmount } = render(<Example />);
    const svg = container.querySelector<SVGSVGElement>("svg.room-canvas")!;
    const marker = svg.querySelector("g")!;
    const mutations = new MutationObserver(() => {});
    mutations.observe(marker, { attributes: true, subtree: true, childList: true });
    viewport = { width: 300, height: 900 };
    act(() => notifyResize?.());
    assertScreenSize(svg);
    viewport = { width: 1920, height: 1080 };
    fireEvent(document, new Event("fullscreenchange"));
    assertScreenSize(svg);
    expect(mutations.takeRecords()).toHaveLength(0);
    mutations.disconnect();
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
  it("retains valid sizing when a hidden canvas temporarily has no screen transform", () => {
    const { container } = render(<Example />);
    const svg = container.querySelector<SVGSVGElement>("svg.room-canvas")!;
    const initial = svg.style.getPropertyValue("--atlas-marker-radius");
    invalidMatrix = true;
    fireEvent(window, new Event("resize"));
    expect(svg.style.getPropertyValue("--atlas-marker-radius")).toBe(initial);
    invalidMatrix = false;
    viewport = { width: 640, height: 480 };
    act(() => notifyResize?.());
    assertScreenSize(svg);
  });
});
