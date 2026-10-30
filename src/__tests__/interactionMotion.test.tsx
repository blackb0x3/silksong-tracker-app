import { useRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useInteractionAnimation } from "../hooks/useInteractionAnimation";
import { DetailsDialog } from "../components/DetailsDialog";
import { DetailsPanel } from "../components/DetailsPanel";
import { AtlasLocationCallout } from "../components/AtlasLocationCallout";
import { roomAtlas } from "../lib/roomAtlas";

class Preference extends EventTarget {
  matches = false;
  change(reduced: boolean) {
    this.matches = reduced;
    this.dispatchEvent(new Event("change"));
  }
}
const preference = new Preference();
const running: { cancel: ReturnType<typeof vi.fn> }[] = [];
const animate = vi.fn(function (this: HTMLElement) {
  if (this instanceof HTMLDialogElement) expect(this.open).toBe(true);
  const animation = { cancel: vi.fn() };
  running.push(animation);
  return animation;
});
const originalAnimate = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "animate");
const originalShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");
beforeEach(() => {
  preference.matches = false;
  running.length = 0;
  animate.mockClear();
  vi.stubGlobal("matchMedia", vi.fn(() => preference));
  Object.defineProperty(HTMLElement.prototype, "animate", { configurable: true, value: animate });
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  for (const [prototype, key, descriptor] of [
    [HTMLElement.prototype, "animate", originalAnimate],
    [HTMLDialogElement.prototype, "showModal", originalShow],
    [HTMLDialogElement.prototype, "close", originalClose],
  ] as const) {
    if (descriptor) Object.defineProperty(prototype, key, descriptor);
    else Reflect.deleteProperty(prototype, key);
  }
});
function Feedback({ revision, text }: { revision: number | null; text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useInteractionAnimation(ref, revision, "feedback");
  return <p ref={ref} role="status">{text}</p>;
}

it("updates text immediately, animates only explicit revisions and cancels replacement/unmount", () => {
  const view = render(<Feedback revision={null} text="Initial snapshot" />);
  expect(animate).not.toHaveBeenCalled();
  view.rerender(<Feedback revision={1} text="Export succeeded" />);
  expect(screen.getByRole("status")).toHaveTextContent("Export succeeded");
  expect(animate).toHaveBeenCalledTimes(1);
  view.rerender(<Feedback revision={1} text="Refreshed snapshot" />);
  expect(animate).toHaveBeenCalledTimes(1);
  view.rerender(<Feedback revision={2} text="Export cancelled" />);
  expect(running[0]!.cancel).toHaveBeenCalledOnce();
  expect(animate).toHaveBeenCalledTimes(2);
  view.unmount();
  expect(running[1]!.cancel).toHaveBeenCalledOnce();
});

it("respects reduced motion at entry and cancels a live change without replaying or hiding text", () => {
  preference.matches = true;
  const view = render(<Feedback revision={1} text="Export cancelled" />);
  expect(animate).not.toHaveBeenCalled();
  act(() => preference.change(false));
  expect(animate).not.toHaveBeenCalled();
  view.rerender(<Feedback revision={2} text="Export succeeded" />);
  expect(animate).toHaveBeenCalledOnce();
  act(() => preference.change(true));
  expect(running[0]!.cancel).toHaveBeenCalledOnce();
  expect(screen.getByRole("status")).toHaveTextContent("Export succeeded");
  act(() => preference.change(false));
  expect(animate).toHaveBeenCalledOnce();
});

it("keeps immediate nonmodal focus restoration and does not reclaim an external control", () => {
  const opener = document.createElement("button");
  document.body.append(opener);
  opener.focus();
  const view = render(<DetailsPanel title="Location" closeLabel="Close" close={vi.fn()}>Content</DetailsPanel>);
  expect(screen.getByRole("heading", { name: "Location" })).toHaveFocus();
  view.unmount();
  expect(opener).toHaveFocus();
  expect(running[0]!.cancel).toHaveBeenCalledOnce();
  const second = render(<DetailsPanel title="Location" closeLabel="Close" close={vi.fn()}>Content</DetailsPanel>);
  const external = document.createElement("input");
  document.body.append(external);
  external.focus();
  second.unmount();
  expect(external).toHaveFocus();
  opener.remove();
  external.remove();
});

it("opens dialogs before animating and closes/reopens without waiting for entrance", () => {
  function Example() {
    const [open, setOpen] = useState(false);
    return <><button onClick={() => setOpen(true)}>Open</button>{open && <DetailsDialog title="Details" closeLabel="Close" close={() => setOpen(false)}>Content</DetailsDialog>}</>;
  }
  render(<Example />);
  const opener = screen.getByRole("button", { name: "Open" });
  opener.focus();
  fireEvent.click(opener);
  expect(screen.getByRole("dialog")).toHaveAttribute("open");
  fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(opener).toHaveFocus();
  expect(running[0]!.cancel).toHaveBeenCalledOnce();
  fireEvent.click(opener);
  expect(animate).toHaveBeenCalledTimes(2);
});

it("animates deliberate overlap choice, but not a new snapshot or programmatic selection", () => {
  const markers = ["pharloom:piece:17", "pharloom:piece:18"].map(id => roomAtlas.locations.find(marker => marker.id === id)!);
  const select = vi.fn();
  const view = render(<AtlasLocationCallout marker={markers[0]!} point={{ x: 0, y: 0 }} progress={null} close={vi.fn()} alternatives={markers} selectAlternative={select} />);
  expect(animate).toHaveBeenCalledTimes(1); // Preview entrance only.
  view.rerender(<AtlasLocationCallout marker={markers[1]!} point={{ x: 0, y: 0 }} progress={null} close={vi.fn()} alternatives={markers} selectAlternative={select} />);
  expect(animate).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: /Mask Shard #18.*Unknown/ }));
  expect(select).toHaveBeenCalledWith(markers[0]!.id);
  expect(animate).toHaveBeenCalledTimes(2);
});
