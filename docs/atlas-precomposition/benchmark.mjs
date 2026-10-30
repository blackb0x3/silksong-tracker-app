/* global document, window, Image, requestAnimationFrame, KeyboardEvent, WheelEvent */
// Investigation harness. Run from an external directory with Playwright installed.
// It changes only a disposable browser DOM and writes private screenshots outside the repo.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const [repository, port, output] = process.argv.slice(2);
if (!repository || !port || !output) throw new Error('Usage: benchmark.mjs REPOSITORY PORT EXTERNAL_OUTPUT');
const relativeOutput = relative(resolve(repository), resolve(output));
if (!relativeOutput.startsWith('..')) throw new Error('Private screenshots must stay outside the repository');
const origin = `http://127.0.0.1:${port}`;
const repetitions = Number(process.env.STUDY_REPETITIONS ?? 5);
const eventsPerAction = Number(process.env.STUDY_EVENTS ?? 60);
const read = path => JSON.parse(readFileSync(join(repository, path), 'utf8'));
const catalog = read('src/content/catalog.json');
const composition = JSON.parse(readFileSync(join(output, 'app/study/composition.json'), 'utf8'));
const snapshot = {
  selection: { account: '123', slot: 2 }, selectionSource: 'explicit', generation: 1, revision: 1,
  loadedSlot: 'unknown', freshness: 'saved', health: 'watching', lastSuccessAt: 1000,
  progress: {
    gameVersion: '1.0.30000', summary: { completionPercentage: 12.5, playTime: 1000, rosaries: 10, shellShards: 10, permadeathMode: 0 },
    visitedScenesKnown: true, visitedSceneIds: [], rooms: [],
    items: catalog.entries.map((entry, index) => ({ id: entry.id, acquired: ['yes', 'no', 'unknown'][index % 3], quantity: null, discovered: 'unknown', active: 'unknown' })),
    mapReveal: { mappedSceneIds: [], allRooms: false, hasQuill: true, values: { HasMossGrottoMap: true } },
  },
};
const browser = await chromium.launch({ headless: true });
const results = { browser: browser.version(), viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, composition, decode: [], interactions: [], capability: null };

// A new browser context has no HTTP/image cache inherited from a prior sample.
for (let run = 0; run < repetitions; run++) {
  for (const file of ['sheet.webp', 'baseline.webp', 'baseline.png']) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${origin}/study/blank.html`);
    results.decode.push(await page.evaluate(async ({ file, run }) => {
      const cold = new Image(); const start = performance.now();
      cold.src = `/study/${file}`; await cold.decode();
      const coldMs = performance.now() - start;
      const warm = new Image(); const warmStart = performance.now();
      warm.src = cold.src; await warm.decode();
      return { file, run, coldMs, warmMs: performance.now() - warmStart, width: cold.naturalWidth, height: cold.naturalHeight };
    }, { file, run }));
    if (!results.capability) results.capability = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); const gl = canvas.getContext('webgl2');
      const debug = gl?.getExtension('WEBGL_debug_renderer_info');
      return gl ? { maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE), renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'unavailable' } : { webgl2: false };
    });
    await context.close();
  }
}

for (const coverage of ['whole', 'unlocked']) {
  for (let run = 0; run < repetitions; run++) {
    for (const variant of run % 2 ? ['baked', 'pieces'] : ['pieces', 'baked']) {
      const context = await browser.newContext({ viewport: results.viewport });
      const page = await context.newPage(); const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
      await page.addInitScript(({ snapshot, coverage }) => {
        let preferences = { version: 1, section: 'Main Progress', acts: ['1', '2', '3'], status: 'all', spoilers: true,
          mapVisitedOnly: false, mapUnlockedOnly: coverage === 'unlocked', mapShowCollected: true, mapCategories: [],
          mapViewport: { sceneId: 'world.pharloom', x: -137.2, y: -109.25, width: 3018.4, height: 2403.5 } };
        window.__TAURI_INTERNALS__ = { invoke: async (command, args) => command === 'tracking_snapshot' ? snapshot
          : command === 'get_ui_preferences' ? preferences : command === 'set_ui_preferences' ? (preferences = args.value)
            : command === 'discover_saves' ? { status: 'ready', candidates: [{ account: '123', slot: 2 }] } : null };
      }, { snapshot, coverage });
      await page.goto(origin, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: 'Atlas', exact: true }).click();
      await page.locator('.world-map-geometry image').first().waitFor();
      await page.waitForTimeout(500);
      const original = await page.evaluate(() => [...document.querySelectorAll('.world-map-geometry > svg')].map(node => ({
        x: +node.getAttribute('x'), y: +node.getAttribute('y'), width: +node.getAttribute('width'), height: +node.getAttribute('height'), viewBox: node.getAttribute('viewBox'),
      })));
      if (run === 0 && variant === 'pieces') writeFileSync(join(output, `${coverage}-rectangles.json`), JSON.stringify(original, null, 2));
      const mountMs = await page.evaluate(async ({ variant, coverage, bounds }) => {
        if (variant === 'baked') {
          const preload = new Image(); preload.src = '/study/baseline.webp'; await preload.decode();
        }
        const start = performance.now();
        if (variant === 'baked') {
          const geometry = document.querySelector('.world-map-geometry');
          for (const svg of geometry.querySelectorAll(':scope > svg')) svg.remove();
          const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
          image.setAttribute('href', '/study/baseline.webp');
          for (const [name, value] of Object.entries(bounds)) image.setAttribute(name, String(value));
          if (coverage === 'unlocked') image.setAttribute('clip-path', `url(#${geometry.querySelector('clipPath').id})`);
          else geometry.querySelector('defs')?.remove();
          geometry.append(image);
        }
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return performance.now() - start;
      }, { variant, coverage, bounds: composition.worldBounds });
      // Both candidates keep identical marker/UI trees. This isolates artwork changes.
      const cdp = await context.newCDPSession(page); await cdp.send('Performance.enable');
      const before = (await cdp.send('Performance.getMetrics')).metrics;
      const samples = await page.evaluate(async eventsPerAction => {
        const svg = document.querySelector('svg.room-canvas'); const samples = []; const longTasks = [];
        const observer = new PerformanceObserver(list => longTasks.push(...list.getEntries().map(entry => entry.duration)));
        observer.observe({ type: 'longtask', buffered: false });
        for (const action of ['pan', 'zoom']) {
          for (let index = 0; index < eventsPerAction; index++) {
            const start = performance.now();
            svg.dispatchEvent(action === 'pan'
              ? new KeyboardEvent('keydown', { key: index % 2 ? 'ArrowLeft' : 'ArrowRight', bubbles: true, cancelable: true })
              : new WheelEvent('wheel', { deltaY: index % 2 ? 100 : -100, bubbles: true, cancelable: true }));
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            samples.push({ action, ms: performance.now() - start });
          }
        }
        observer.disconnect(); return { samples, longTasks };
      }, eventsPerAction);
      const after = (await cdp.send('Performance.getMetrics')).metrics;
      const delta = name => (after.find(item => item.name === name)?.value ?? 0) - (before.find(item => item.name === name)?.value ?? 0);
      const nodes = await page.evaluate(() => ({ images: document.querySelectorAll('.world-map-geometry image').length,
        geometry: document.querySelectorAll('.world-map-geometry *').length, markers: document.querySelectorAll('.room-marker').length }));
      results.interactions.push({ coverage, variant, run, originalPieces: original.length, nodes, mountMs, ...samples,
        scriptSeconds: delta('ScriptDuration'), taskSeconds: delta('TaskDuration'), layoutSeconds: delta('LayoutDuration'),
        jsHeapUsed: after.find(item => item.name === 'JSHeapUsedSize')?.value, errors });
      if (run === 0) {
        await page.addStyleTag({ content: '.world-map-markers,.world-region-label,.world-scene-label { visibility: hidden !important; }' });
        const svg = page.locator('svg.room-canvas');
        for (const [name, viewBox] of Object.entries({ fit: '-137.2 -109.25 3018.4 2403.5', close: '1120 1200 160 110', moss: '420 1280 380 330' })) {
          await svg.evaluate((node, value) => node.setAttribute('viewBox', value), viewBox);
          await page.waitForTimeout(150);
          await svg.screenshot({ path: join(output, `${coverage}-${variant}-${name}.png`) });
        }
      }
      await context.close();
      writeFileSync(join(output, 'results.json'), JSON.stringify(results, null, 2));
      process.stdout.write(`${coverage} ${variant} ${run}: ${nodes.images} artwork images; ${delta('TaskDuration').toFixed(3)} task seconds\n`);
    }
  }
}
await browser.close();
