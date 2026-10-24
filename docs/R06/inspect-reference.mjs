// Isolated reference-site research; no production/native E2E dependency.
// Pass an absolute path to a separately installed Playwright package directory.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
const require = createRequire(import.meta.url);
const { chromium } = require(process.argv[2]);
const fixture = JSON.parse(readFileSync(new URL('../../src/__tests__/fixtures/research/reference-ui.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await context.newPage();
page.setDefaultTimeout(10000);
const observations = [];
const evidence = { date: '2026-10-24', browser: browser.version(), fixtureSha256: createHash('sha256').update(JSON.stringify(fixture)).digest('hex'), observations };
const record = (step, data) => { observations.push({ step, ...data }); writeFileSync(new URL('./observations.json', import.meta.url), JSON.stringify(evidence, null, 2) + '\n'); };
const summary = async () => page.locator('#completionValue, #playtimeValue, #rosariesValue, #shardsValue').allTextContents();
const state = async () => ({ summary: await summary(), keyClass: await page.locator('#-key-simple-1').count() ? await page.locator('#-key-simple-1').getAttribute('class') : null, journal: await page.locator('#-mossgrub').count() ? await page.locator('#-mossgrub').innerText() : null });
const importData = async (data, name = 'synthetic.json') => {
  await page.locator('#fileInput').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)) });
  await page.waitForTimeout(400);
};
const step = async (name, fn) => {
  try { await fn(); } catch (error) { record(name, { outcome: 'interaction-failed', errorType: error.name, detail: error.message.slice(0, 700) }); }
};
try {
  await page.goto('https://th3r3dfox.github.io/silksong-tracker/', { waitUntil: 'networkidle' });
  record('deployment', { scripts: await page.locator('script[src]').evaluateAll(es => es.map(e => e.getAttribute('src'))) });
  record('before-import', await state());
  await importData(fixture);
  record('successful-import', { ...await state(), normalBanner: await page.getByText('NORMAL SAVE LOADED', { exact: true }).isVisible() });
  await step('missing-only', async () => {
    await page.locator('#show-only-missing').check();
    record('missing-only', { keyCount: await page.locator('#-key-simple-1').count(), missingKeyCount: await page.locator('#-key-simple-2').count() });
    await page.locator('#show-only-missing').uncheck();
  });
  await step('act-spoiler-matrix', async () => {
    await page.getByText('Acts', { exact: true }).click();
    for (let mask = 0; mask < 8; mask++) {
      for (let act = 1; act <= 3; act++) { const control = page.locator(`input[type=checkbox][value="${act}"]`); if (!await control.isVisible()) await page.getByText('Acts', { exact: true }).click(); await control.check(); }
      for (let act = 1; act <= 3; act++) if (!(mask & (1 << (act - 1)))) await page.locator(`input[type=checkbox][value="${act}"]`).click();
      for (const spoilers of [false, true]) {
        await page.locator('#show-spoilers').setChecked(spoilers);
        record('act-spoiler-matrix', { requestedMask: mask, selectedActs: await page.locator('#acts-dropdown-menu input:checked').evaluateAll(es => es.map(e => e.value)), spoilers, lockedCards: await page.locator('.boss.locked').count(), cards: await page.locator('.boss:visible').count(), key: await page.locator('#-key-simple-1:visible').count(), missingKeyClass: await page.locator('#-key-simple-2').count() ? await page.locator('#-key-simple-2').getAttribute('class') : null });
      }
    }
    for (let act = 1; act <= 3; act++) { const control = page.locator(`input[type=checkbox][value="${act}"]`); if (!await control.isVisible()) await page.getByText('Acts', { exact: true }).click(); await control.check(); }
    await page.getByText('Acts', { exact: true }).click();
    await page.locator('#show-spoilers').uncheck();
  });
  await step('map-search-detail', async () => {
    await page.getByRole('link', { name: 'Interactive Map', exact: true }).click();
    record('populated-map', { pins: await page.locator('.map-pin').count() });
    await page.getByText('Show Filters', { exact: true }).click();
    await page.locator('#map-search').fill('Simple Key');
    await page.waitForTimeout(400);
    record('map-search', { resultText: (await page.locator('body').innerText()).match(/\d+ results?/)?.[0], pins: await page.locator('.map-pin').count() });
    await page.locator('.map-pin').first().click({ force: true });
    record('marker-detail', { overlay: await page.locator('#info-overlay').isVisible(), hasKeyLabel: (await page.locator('#info-overlay').innerText()).toLowerCase().includes('simple key'), wikiLinks: await page.locator('#info-overlay a').count() });
    await page.locator('#info-overlay button').click();
  });
  await step('raw-controls', async () => {
    await page.getByRole('link', { name: 'Raw Save Data', exact: true }).click();
    await page.locator('.monaco-editor').waitFor({ state: 'visible' });
    await page.waitForTimeout(500);
    await page.locator('#raw-save-data-copy').click();
    const copied = await page.evaluate(() => globalThis.navigator.clipboard.readText());
    record('copy-json', { equalsFixture: isDeepStrictEqual(JSON.parse(copied), fixture) });
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#raw-save-json-data-download').click();
    const download = await downloadPromise;
    const exported = JSON.parse(readFileSync(await download.path(), 'utf8'));
    record('download-json', { name: download.suggestedFilename(), equalsFixture: isDeepStrictEqual(exported, fixture) });
  });
  await step('failed-import', async () => {
    await page.getByRole('link', { name: 'Progress', exact: true }).click();
    for (const [id, value, name] of [['invalid-json', '{', 'broken.json'], ['schema-invalid', {}, 'broken.json'], ['unsupported-dat', 'not a save', 'broken.dat']]) {
      await importData(value, name);
      record(id, { ...await state(), uploadVisible: await page.locator('#uploadOverlay').isVisible() });
      await page.locator('#closeUploadModal').click();
    }
  });
  await step('reload-persistence', async () => {
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('link', { name: 'Progress', exact: true }).click();
    record('reload-persistence', { ...await state(), spoilers: await page.locator('#show-spoilers').isChecked(), selectedActs: await page.locator('#acts-dropdown-menu input:checked').evaluateAll(es => es.map(e => e.value)), normalBanner: await page.getByText('NORMAL SAVE LOADED', { exact: true }).isVisible() });
  });
  await step('steel-mode', async () => {
    const steel = structuredClone(fixture); steel.playerData.permadeathMode = 1;
    await importData(steel);
    record('steel-mode', { banner: await page.getByText('STEEL SOUL SAVE LOADED', { exact: true }).isVisible() });
  });
  await step('reset', async () => {
    let dialogs = 0;
    page.on('dialog', async dialog => { dialogs++; await dialog.dismiss(); });
    await page.locator('#clearDataBtn').click();
    await page.waitForTimeout(400);
    record('reset', { ...await state(), confirmationDialogs: dialogs, steelBanner: await page.getByText('STEEL SOUL SAVE LOADED', { exact: true }).isVisible() });
  });
} finally {
  writeFileSync(new URL('./observations.json', import.meta.url), JSON.stringify(evidence, null, 2) + '\n');
  await browser.close();
}
