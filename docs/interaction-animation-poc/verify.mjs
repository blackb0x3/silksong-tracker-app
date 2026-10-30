/* global document, getComputedStyle, innerWidth */
// Optional browser verification. Uses an existing Playwright installation;
// the PoC itself has no package dependencies and works as a local HTML file.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const url = process.env.PREVIEW_URL ?? "http://127.0.0.1:8905/docs/interaction-animation-poc/";
const output = process.env.PREVIEW_ARTIFACTS ?? "/tmp/interaction-animation-poc";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 1050 }, reducedMotion: "no-preference" });
const errors = [];
const external = [];
page.on("pageerror", error => errors.push(error.message));
await page.route("**/*", route => {
  const request = new URL(route.request().url());
  if (request.origin !== new URL(url).origin) { external.push(request.href); return route.abort(); }
  return route.continue();
});

try {
  await page.goto(url, { waitUntil: "networkidle" });
  assert.equal(await page.evaluate(() => [...document.images].every(image => image.complete && image.naturalWidth > 0)), true, "Original local icons load");
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--surface").trim()), "#16292f", "Production tokens load");
  const marker = page.locator("#marker");
  await page.locator("#speed").selectOption("3");
  await marker.click();
  assert.equal(await page.locator("#preview-title").evaluate(node => node === document.activeElement), true);
  assert.equal(await page.locator(".preview-inner").evaluate(node => node.getAnimations().length > 0), true);
  await page.locator("#motion").selectOption("reduced");
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0, "Motion change cancels active entrances");
  await page.locator("#collected-choice").click();
  const green = await page.locator("#collected-choice").evaluate(node => getComputedStyle(node).backgroundColor);
  await page.locator("#missing-choice").click();
  assert.equal(await page.locator("#collected-choice").evaluate(node => getComputedStyle(node).backgroundColor), green);
  assert.notEqual(await page.locator("#missing-choice").evaluate(node => getComputedStyle(node).backgroundColor), green);
  await page.locator("#collected-choice").click();
  await page.locator("#full-details").click();
  assert.equal(await page.locator("#details-dialog").evaluate(node => node.open), true);
  assert.equal(await page.locator("#dialog-title").textContent(), "Mask Shard #19");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#details-dialog").evaluate(node => node.open), false);
  assert.equal(await page.locator("#full-details").evaluate(node => node === document.activeElement), true);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#preview").isHidden(), true);
  assert.equal(await marker.evaluate(node => node === document.activeElement), true);
  await page.locator("#show-collected").uncheck();
  await marker.click();
  assert.equal(await page.locator("#collected-row").isHidden(), true);
  assert.equal(await page.locator("#selection-name").textContent(), "Mask Shard #18");
  await page.locator("#type").uncheck();
  assert.equal(await page.locator("#preview").isHidden(), true);
  assert.equal(await page.locator("#type").evaluate(node => node === document.activeElement), true, "Filtering does not steal focus");
  await page.locator("#group").check();
  await page.locator("#show-collected").check();

  await page.locator(".palette summary").focus();
  await page.keyboard.press("Space");
  assert.equal(await page.locator(".palette").evaluate(node => node.open), false);
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".palette").evaluate(node => node.open), true);
  for (const outcome of ["success", "error", "cancelled"]) {
    await page.locator("#outcome").selectOption(outcome);
    await page.locator("#run-action").click();
    assert.equal(await page.locator("#result").getAttribute("data-result"), outcome);
    assert.equal(await page.locator("#result").evaluate(node => node.getAnimations().length), 0);
  }
  await page.locator("[data-tab=progress]").click();
  await page.locator(".progress-card.collected").focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#details-dialog").evaluate(node => node.open), true);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".progress-card.collected").evaluate(node => node === document.activeElement), true);

  await page.locator("#motion").selectOption("on");
  await page.locator("#replay").click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => document.documentElement.dataset.motion === "off");
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0, "OS preference changes cancel active motion");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(() => document.documentElement.dataset.motion === "on");
  await page.locator("#close-preview").click();
  await page.locator("#replay").click();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#preview").isHidden(), true, "Close during entrance is immediate");
  await page.locator("#speed").selectOption("1");
  await page.locator("#replay").click();
  await page.locator("#collected-choice").click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(output, "desktop.png"), fullPage: true });
  for (const width of [640, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    if (width === 390) {
      const preview = await page.locator("#preview").boundingBox();
      const dock = await page.locator(".demo-dock").boundingBox();
      assert(preview && dock && preview.y + preview.height <= dock.y, "Narrow preview clears dock");
      await page.screenshot({ path: join(output, "narrow.png") });
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#replay").click();
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  assert.match(await page.locator("#motion-status").textContent(), /System reduced motion/);
  await page.locator("#full-details").click();
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator("#motion").selectOption("off");
  await page.locator("#replay").click();
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  process.stdout.write("PoC checks passed: animation cancellation, focus, selection, reduced motion, disclosures, filtering, outcomes, desktop/narrow layout and local-only requests.\n");
} finally {
  await browser.close();
}
