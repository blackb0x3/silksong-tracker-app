import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { playStartupAnimation, startSplash } from "../lib/startupSplash";
import type { StartupState } from "../lib/startupReadiness";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function setup() {
  document.body.innerHTML = '<section id="splash"><div data-startup-emblem></div><p data-startup-status></p><button data-startup-retry hidden>Retry</button><button data-startup-continue hidden>Continue</button></section><div id="root"><h1>Workspace</h1></div>';
  const root = document.getElementById("root")!;
  const splash = document.getElementById("splash")!;
  const entrance = deferred<void>(), exit = deferred<void>(), assets = deferred<void>();
  let report: (state: StartupState) => void = () => {};
  const unmount = vi.fn();
  const app = { mountApplication: vi.fn((_root: HTMLElement, callback: typeof report) => { report = callback; return unmount; }), loadSharedArtwork: vi.fn(() => assets.promise), disableWorldAtlasImage: vi.fn() };
  const animate = vi.fn().mockReturnValueOnce({ finished: entrance.promise, cancel: () => entrance.reject() }).mockReturnValueOnce({ finished: exit.promise, cancel: () => exit.reject() });
  HTMLElement.prototype.animate = animate;
  const load = vi.fn().mockResolvedValue(app), reload = vi.fn();
  const dispose = startSplash({ root, splash, load, reload, recoveryAfterMs: 100 });
  return { root, splash, entrance, exit, assets, app, report: (state: StartupState) => report(state), load, reload, dispose, animate, unmount };
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.stubGlobal("performance", { mark: vi.fn(), now: () => 0 });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.body.innerHTML = ""; });
it("keeps fast content inert until entrance AND exit complete, then focuses the workspace once", async () => {
  const s = setup();
  await vi.advanceTimersByTimeAsync(40);
  s.assets.resolve(); s.report({ status: "ready", phase: "Ready" });
  await vi.advanceTimersByTimeAsync(0);
  expect(s.root.inert).toBe(true); expect(s.animate).toHaveBeenCalledTimes(1);
  s.entrance.resolve(); await vi.advanceTimersByTimeAsync(0);
  expect(s.animate).toHaveBeenCalledTimes(2); expect(s.root).toHaveAttribute("aria-hidden", "true");
  s.exit.resolve(); await vi.advanceTimersByTimeAsync(0);
  expect(s.root.inert).toBe(false); expect(s.root).not.toHaveAttribute("aria-hidden");
  expect(document.querySelector("#splash")).toBeNull(); expect(document.activeElement).toBe(s.root.querySelector("h1"));
  s.report({ status: "pending", phase: "New revision" }); await vi.advanceTimersByTimeAsync(200);
  expect(s.animate).toHaveBeenCalledTimes(2); s.dispose();
});
it("holds the final animation frame for delayed state AND artwork, without revealing on a watchdog", async () => {
  const s = setup(); s.entrance.resolve(); await vi.advanceTimersByTimeAsync(120);
  expect(s.root.inert).toBe(true); expect(s.splash).toHaveTextContent("taking longer");
  s.report({ status: "degraded", phase: "Read failed" }); await vi.advanceTimersByTimeAsync(0);
  expect(s.animate).toHaveBeenCalledTimes(1);
  s.assets.resolve(); await vi.advanceTimersByTimeAsync(0);
  expect(s.animate).toHaveBeenCalledTimes(2); s.exit.resolve(); await vi.advanceTimersByTimeAsync(0); s.dispose();
});
it("keeps fatal import recovery independent of the application and ignores late old-run results", async () => {
  const s = setup(); const late = deferred<typeof s.app>(); s.load.mockReturnValue(late.promise);
  await vi.advanceTimersByTimeAsync(120);
  s.splash.querySelector<HTMLButtonElement>("[data-startup-retry]")!.click();
  expect(s.reload).toHaveBeenCalledTimes(1);
  late.resolve(s.app); await vi.advanceTimersByTimeAsync(0);
  expect(s.app.mountApplication).not.toHaveBeenCalled();
  const failed = setup(); failed.load.mockRejectedValue(new Error("private details must never appear"));
  await vi.advanceTimersByTimeAsync(40);
  expect(failed.splash).toHaveTextContent("content could not be loaded");
  expect(failed.splash).not.toHaveTextContent("private details"); expect(failed.root.inert).toBe(true); failed.dispose();
});
it("requires explicit artwork fallback and retains a readiness report received after its failure", async () => {
  const s = setup(); s.entrance.resolve(); await vi.advanceTimersByTimeAsync(40);
  s.assets.reject(); await vi.advanceTimersByTimeAsync(0);
  s.report({ status: "ready", phase: "Ready" });
  expect(s.splash).toHaveTextContent("artwork could not be loaded"); expect(s.animate).toHaveBeenCalledTimes(1);
  s.splash.querySelector<HTMLButtonElement>("[data-startup-continue]")!.click();
  await vi.advanceTimersByTimeAsync(0);
  expect(s.app.disableWorldAtlasImage).toHaveBeenCalledOnce(); expect(s.animate).toHaveBeenCalledTimes(2);
  s.exit.resolve(); await vi.advanceTimersByTimeAsync(0); s.dispose();
});
it("settles reduced motion immediately and cleans up cancellation listeners", async () => {
  const controller = new AbortController(); const animation = deferred<void>();
  const cancel = vi.fn(() => animation.reject()); const remove = vi.fn();
  let changed: (() => void) | undefined;
  const motion = { matches: true, addEventListener: vi.fn((_name, listener: () => void) => { changed = listener; }), removeEventListener: remove };
  vi.stubGlobal("matchMedia", () => motion);
  const element = document.createElement("div"); const animate = vi.fn().mockReturnValue({ finished: animation.promise, cancel }); element.animate = animate;
  await playStartupAnimation(element, false, controller.signal); expect(animate).not.toHaveBeenCalled();
  motion.matches = false; const done = playStartupAnimation(element, false, controller.signal);
  motion.matches = true; changed?.(); await done;
  expect(cancel).toHaveBeenCalledOnce(); expect(remove).toHaveBeenCalledOnce();
});
