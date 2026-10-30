/* global window, document, HTMLElement, getComputedStyle, innerWidth, matchMedia, requestAnimationFrame */
// Optional browser evidence against a built app. Every IPC response is synthetic;
// no native process, real save, filesystem export or persisted preference is used.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const url = process.env.PREVIEW_URL ?? "http://127.0.0.1:8915/";
const output = process.env.PREVIEW_ARTIFACTS ?? "/tmp/interaction-motion";
await mkdir(output, { recursive: true });
const snapshot = {
  selection: { account: "123", slot: 2 }, selectionSource: "explicit", generation: 1, revision: 1,
  loadedSlot: "unknown", freshness: "saved", health: "watching", lastSuccessAt: 1000,
  progress: {
    gameVersion: "1.0.30000", summary: { completionPercentage: 80, playTime: 3600, rosaries: 120, shellShards: 50, permadeathMode: 0 },
    visitedScenesKnown: true, visitedSceneIds: ["Belltown"], rooms: [],
    items: [{ id: "item.mask-shards.mask-shard-18", acquired: "no", quantity: null }, { id: "item.mask-shards.mask-shard-19", acquired: "yes", quantity: null }],
  },
};
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => new URL(route.request().url()).origin === new URL(url).origin ? route.continue() : route.abort());
  await page.addInitScript(({ snapshot }) => {
    let preferences = { version: 1, section: "Main Progress", acts: ["3"], status: "all", spoilers: true, mapVisitedOnly: false, mapUnlockedOnly: false, mapCategories: ["category.mask-shards"], mapViewport: null };
    window.motionAudit = { starts: [], exportResult: "saved", reads: 0, snapshot };
    const animate = HTMLElement.prototype.animate;
    HTMLElement.prototype.animate = function (...args) {
      window.motionAudit.starts.push({ target: this.className, at: performance.now() });
      return animate.apply(this, args);
    };
    window.__TAURI_INTERNALS__ = { invoke: async (command, args) => {
      if (command === "tracking_snapshot" || command === "retry_tracking") {
        window.motionAudit.reads++;
        return window.motionAudit.snapshot;
      }
      if (command === "get_ui_preferences") return preferences;
      if (command === "set_ui_preferences") return preferences = args.value;
      if (command === "discover_saves") return { status: "ready", candidates: [{ account: "123", slot: 2 }] };
      if (command === "inspect_selected") return { selection: { account: "123", slot: 2 }, generation: 1, supported: false, progress: null, json: '{"synthetic":true}' };
      if (command === "export_inspection") {
        if (window.motionAudit.exportResult === "failure") throw new Error("synthetic failure");
        return window.motionAudit.exportResult;
      }
      return null;
    } };
  }, { snapshot });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Atlas", exact: true }).click();
  const palette = page.locator(".atlas-floating-palette");
  const summary = palette.locator(":scope > summary");
  await summary.focus();
  await page.keyboard.press("Space");
  assert.equal(await palette.getAttribute("open"), null);
  const overlap = page.getByRole("button", { name: "2 overlapping locations: 1 completed, 1 missing, 0 unknown", exact: true });
  const open = async () => { await overlap.focus(); await page.keyboard.press("Enter"); };
  const close = async () => { await page.getByRole("button", { name: "Close location preview", exact: true }).click(); };
  const count = () => page.evaluate(() => window.motionAudit.starts.length);
  const active = () => page.evaluate(() => document.getAnimations().filter(animation => animation.playState === "running").length);
  const settled = () => page.waitForFunction(() => document.getAnimations().every(animation => animation.playState !== "running"));
  await open();
  assert(await active() > 0, "Preview entrance runs");
  const choices = page.getByRole("list", { name: "Overlapping locations" });
  const collected = choices.getByRole("button", { name: /Mask Shard #19/ });
  const green = await collected.evaluate(element => getComputedStyle(element).backgroundColor);
  await collected.click();
  assert.equal(await collected.getAttribute("aria-pressed"), "true");
  assert.equal(await collected.evaluate(element => getComputedStyle(element).backgroundColor), green);
  await settled();
  const beforePoll = await count();
  await page.evaluate(() => { window.motionAudit.snapshot.revision++; window.motionAudit.snapshot.progress.summary.rosaries++; });
  const reads = await page.evaluate(() => window.motionAudit.reads);
  await page.waitForFunction(reads => window.motionAudit.reads > reads, reads);
  assert.equal(await count(), beforePoll, "Polling must not replay entrances");
  await page.getByRole("button", { name: "Full details", exact: true }).click();
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("dialog").count(), 0);
  assert(await page.getByRole("button", { name: "Full details", exact: true }).evaluate(element => element === document.activeElement));
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".atlas-location-callout").count(), 0);
  assert(await overlap.evaluate(element => element === document.activeElement));
  await open();
  await page.getByRole("button", { name: "Zoom in", exact: true }).hover();
  assert(await page.evaluate(() => document.getAnimations().some(animation => animation.constructor.name === "CSSTransition")), "A control transition is active before preference change");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => matchMedia("(prefers-reduced-motion: reduce)").matches && document.getAnimations().every(animation => animation.playState !== "running"));
  const beforeReduced = await count();
  await collected.click();
  await page.getByRole("button", { name: "Full details", exact: true }).click();
  assert.equal(await count(), beforeReduced, "Reduced motion suppresses new entrances");
  assert.equal(await active(), 0);
  await page.keyboard.press("Escape");
  await close();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  // Exercise rapid close/reopen before finishing; only the current surface survives.
  await open();
  await close();
  await open();
  assert.equal(await page.locator(".atlas-location-callout").count(), 1);
  await settled();
  await page.screenshot({ path: `${output}/desktop.png` });
  await page.getByRole("button", { name: "View in Progress", exact: true }).click();
  await page.getByRole("button", { name: "Show linked record and clear act/status filters", exact: true }).click();
  await page.getByRole("button", { name: "Close item inspector", exact: true }).click();
  await page.getByRole("button", { name: "Atlas", exact: true }).click();
  if (await palette.getAttribute("open") !== null) await summary.click();
  const frames = [];
  for (const width of [1440, 640, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await open();
    frames.push(await page.evaluate(() => new Promise(resolve => {
      const times = [];
      let previous = performance.now();
      const end = previous + 220;
      const frame = now => {
        times.push(now - previous);
        previous = now;
        if (now < end) requestAnimationFrame(frame);
        else resolve(times.slice(1));
      };
      requestAnimationFrame(frame);
    })));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    if (width === 390) {
      const panel = await page.locator(".atlas-location-callout").boundingBox();
      const dock = await page.locator(".saved-status-dock").boundingBox();
      assert(panel.y + panel.height <= dock.y, "Narrow sheet clears dock");
      await page.screenshot({ path: `${output}/narrow.png` });
    }
    await close();
    await page.getByRole("button", { name: "Fullscreen", exact: true }).click();
    await page.waitForFunction(() => document.fullscreenElement);
    await open();
    assert(await page.locator(".atlas-location-callout").evaluate(element => document.fullscreenElement.contains(element)));
    await page.getByRole("button", { name: "Full details", exact: true }).click();
    await page.keyboard.press("Escape");
    assert.equal(await page.getByRole("dialog").count(), 0);
    await close();
    await page.getByRole("button", { name: "Exit fullscreen", exact: true }).click();
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Save data", exact: true }).click();
  await page.getByRole("button", { name: "Inspect tracked save", exact: true }).click();
  const exportButton = page.getByRole("button", { name: "Export inspected JSON…", exact: true });
  for (const [outcome, text] of [["saved", "Inspected JSON exported."], ["cancelled", "Export cancelled."], ["failure", "Export failed."]]) {
    await page.evaluate(outcome => { window.motionAudit.exportResult = outcome; }, outcome);
    await exportButton.click();
    await page.locator(".inspection-export [role=status]").filter({ hasText: text }).waitFor();
    assert(await exportButton.isEnabled(), "Outcome never waits for animation");
  }
  assert.equal(errors.length, 0, JSON.stringify(errors));
  const sorted = frames.flat().sort((a, b) => a - b);
  const result = { passed: true, widths: [1440, 640, 390], frameSamples: sorted.length, frameMedianMs: sorted[Math.floor(sorted.length / 2)], frameP95Ms: sorted[Math.floor(sorted.length * .95)], errors };
  await writeFile(`${output}/results.json`, JSON.stringify(result, null, 2));
  process.stdout.write(`${JSON.stringify(result)}\n`);
} finally {
  await browser.close();
}
