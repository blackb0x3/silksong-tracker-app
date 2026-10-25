import type { StartupState } from "./startupReadiness";

type Application = {
  mountApplication: (root: HTMLElement, report: (state: StartupState) => void) => () => void;
  loadSharedArtwork: () => Promise<void>;
  disableWorldAtlasImage: () => void;
};
type Options = {
  root: HTMLElement; splash: HTMLElement; load: () => Promise<Application>;
  reload?: () => void; recoveryAfterMs?: number;
};

/** Explicit animation completion, including cancellation and motion preference changes. */
export async function playStartupAnimation(element: HTMLElement, exit: boolean, signal: AbortSignal) {
  if (signal.aborted) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches || !element.animate) return;
  const animation = element.animate(exit ? [{ opacity: 1 }, { opacity: 0 }] : [
    { opacity: 0, transform: "translateY(12px) scale(.94)" }, { opacity: 1, transform: "translateY(0) scale(1)" },
  ], { duration: exit ? 180 : 800, easing: "ease-out", fill: "both" });
  const cancel = () => animation.cancel();
  const reduced = () => { if (motion.matches) cancel(); };
  signal.addEventListener("abort", cancel, { once: true });
  motion.addEventListener("change", reduced);
  try { await animation.finished; } catch { /* Cancellation settles this finite animation. */ }
  finally { signal.removeEventListener("abort", cancel); motion.removeEventListener("change", reduced); }
}

/** Small bootstrap: deliberately imports no React, catalog, IPC or game assets. */
export function startSplash({ root, splash, load, reload = () => location.reload(), recoveryAfterMs = 10_000 }: Options) {
  const status = splash.querySelector<HTMLElement>("[data-startup-status]");
  const retry = splash.querySelector<HTMLButtonElement>("[data-startup-retry]");
  const proceed = splash.querySelector<HTMLButtonElement>("[data-startup-continue]");
  const emblem = splash.querySelector<HTMLElement>("[data-startup-emblem]") ?? splash;
  const cancellation = new AbortController();
  let disposed = false, revealed = false, exiting = false, fatal = false;
  let stateReady = false, assetsReady = false, entranceReady = false;
  let app: Application | undefined;
  let unmount: (() => void) | undefined;
  const mark = (name: string) => performance.mark(`startup:${name}`);
  const say = (message: string) => { if (status && !disposed) status.textContent = message; };
  const recover = (message: string) => {
    say(message);
    if (retry) retry.hidden = false;
  };
  root.inert = true;
  root.setAttribute("aria-hidden", "true");
  mark("shell");
  const finish = async () => {
    if (disposed || fatal || exiting || !stateReady || !assetsReady || !entranceReady) return;
    exiting = true;
    clearTimeout(timer);
    if (retry) retry.hidden = true;
    if (proceed) proceed.hidden = true;
    say("Ready");
    mark("exit-start");
    await playStartupAnimation(splash, true, cancellation.signal);
    if (disposed) return;
    root.inert = false;
    root.removeAttribute("aria-hidden");
    splash.remove();
    retry?.removeEventListener("click", retryLaunch);
    proceed?.removeEventListener("click", continueWithoutArtwork);
    revealed = true;
    mark("revealed");
    const heading = root.querySelector<HTMLElement>("h1");
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  };
  const retryLaunch = () => {
    if (disposed) return;
    dispose();
    // A new document owns a new startup run; unresolved IPC/import results cannot leak across it.
    reload();
  };
  const continueWithoutArtwork = () => {
    if (disposed || !app || fatal) return;
    app.disableWorldAtlasImage();
    assetsReady = true;
    if (proceed) proceed.hidden = true;
    say(stateReady ? "Preparing your workspace" : "Waiting for saved progress");
    void finish();
  };
  retry?.addEventListener("click", retryLaunch);
  proceed?.addEventListener("click", continueWithoutArtwork);
  const timer = setTimeout(() => {
    if (!disposed && !revealed) recover("Startup is taking longer than expected. You can retry; loading will continue while you wait.");
  }, recoveryAfterMs);
  void playStartupAnimation(emblem, false, cancellation.signal).then(() => {
    entranceReady = true; if (!disposed) mark("entrance-finished"); void finish();
  });
  let frame = requestAnimationFrame(() => {
    // Let the lightweight shell paint before evaluating the application chunk.
    frame = requestAnimationFrame(() => {
      void load().then(application => {
        if (disposed) return;
        app = application;
        mark("content-ready");
        say("Preparing saved progress");
        unmount = app.mountApplication(root, state => {
          if (disposed || revealed || exiting) return;
          if (assetsReady || !proceed || proceed.hidden) say(state.phase);
          if (state.status !== "pending") { stateReady = true; mark("state-layout-ready"); void finish(); }
        });
        void app.loadSharedArtwork().then(() => {
          if (disposed) return;
          assetsReady = true; mark("artwork-ready"); void finish();
        }, () => {
          if (disposed) return;
          recover("The local map artwork could not be loaded. Retry, or continue with map outlines and item locations.");
          if (proceed) proceed.hidden = false;
        });
      }).catch(() => {
        if (disposed) return;
        fatal = true;
        clearTimeout(timer);
        recover("The application content could not be loaded. Retry to reopen the tracker.");
      });
    });
  });
  function dispose() {
    disposed = true;
    clearTimeout(timer); cancelAnimationFrame(frame); cancellation.abort();
    retry?.removeEventListener("click", retryLaunch); proceed?.removeEventListener("click", continueWithoutArtwork);
    unmount?.();
  }
  return dispose;
}
