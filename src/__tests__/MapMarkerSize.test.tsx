import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MapViewport } from "../components/MapViewport";
import { mapMarkerSize } from "../lib/mapMarkerSize";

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
  const radius = screenRadius(svg);
  const hitRadius = parseFloat(svg.style.getPropertyValue("--atlas-marker-hit-radius")) * scale(svg);
  expect(radius).toBeGreaterThanOrEqual(1);
  expect(radius).toBeLessThanOrEqual(18);
  expect(hitRadius).toBeCloseTo(Math.max(9, radius));
  expect(parseFloat(svg.style.getPropertyValue("--atlas-marker-font-size")) * scale(svg)).toBeCloseTo(radius * 14 / 9);
}
function screenRadius(svg: SVGSVGElement) {
  return parseFloat(svg.style.getPropertyValue("--atlas-marker-radius")) * scale(svg);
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
  it("grows on zoom in, shrinks on zoom out and preserves size on pan across view aspect ratios", () => {
    const { container } = render(<Example />);
    const svg = container.querySelector<SVGSVGElement>("svg.room-canvas")!;
    assertScreenSize(svg);
    fireEvent.click(screen.getByRole("button", { name: "Fit / reset" }));
    assertScreenSize(svg);
    const fitted = screenRadius(svg);
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    assertScreenSize(svg);
    expect(screenRadius(svg)).toBeGreaterThan(fitted);
    const zoomed = screenRadius(svg);
    fireEvent.wheel(svg, { deltaY: 100 });
    assertScreenSize(svg);
    expect(screenRadius(svg)).toBeLessThan(zoomed);
    const beforePan = svg.style.getPropertyValue("--atlas-marker-radius");
    fireEvent.keyDown(svg, { key: "ArrowRight" });
    assertScreenSize(svg);
    expect(svg.style.getPropertyValue("--atlas-marker-radius")).toBe(beforePan);
    fireEvent.keyDown(svg, { key: "Home" });
    assertScreenSize(svg);
    expect(screenRadius(svg)).toBeCloseTo(fitted);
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
    const narrow = screenRadius(svg);
    viewport = { width: 1920, height: 1080 };
    fireEvent(document, new Event("fullscreenchange"));
    assertScreenSize(svg);
    expect(screenRadius(svg)).toBeGreaterThan(narrow);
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
  it("bounds visual radius at one to eighteen CSS pixels while keeping an eighteen-pixel minimum hit diameter", () => {
    for (const [scale, visualPixels, hitPixels] of [[.0001, 1, 9], [.25, 4.5, 9], [1, 9, 9], [4, 18, 18], [100, 18, 18]] as const) {
      const size = mapMarkerSize(scale);
      expect(size).not.toBeNull();
      expect(size!.radius * scale).toBeCloseTo(visualPixels);
      expect(size!.hitRadius * scale).toBeCloseTo(hitPixels);
    }
    for (const invalid of [0, -1, NaN, Infinity]) expect(mapMarkerSize(invalid)).toBeNull();
  });
});
