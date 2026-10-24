/* global window, document */
import assert from "node:assert/strict";
// Isolated web smoke evidence. No native E2E framework or production dependency.
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.argv[2]);
import {readFileSync,writeFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('../../src/content/catalog.json', import.meta.url),'utf8'));
const berry=catalog.entries.find(e=>e.categoryId==='category.mossberries'&&e.rules.some(r=>r.args[0]==='Tut_02'));
const snapshot={selection:{account:'123',slot:2},selectionSource:'explicit',generation:1,revision:1,loadedSlot:'unknown',freshness:'saved',health:'watching',lastSuccessAt:1000,progress:{gameVersion:'1.0.30000',summary:{completionPercentage:1.5,playTime:3600,rosaries:12,shellShards:20,permadeathMode:1},visitedScenesKnown:true,visitedSceneIds:['Tut_02'],rooms:[],items:catalog.entries.map(e=>({id:e.id,acquired:e.id===berry.id?'yes':'unknown',quantity:null,discovered:'unknown',active:'unknown'}))}};
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1100,height:760}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:8765/')?route.continue():route.abort());
await page.addInitScript(({snapshot})=>{let prefs={version:1,section:'Main Progress',acts:['1','2','3'],status:'all',spoilers:false,mapVisitedOnly:false,mapCategories:[],mapViewport:null};window.__TAURI_INTERNALS__={invoke:async(command,args)=>command==='tracking_snapshot'||command==='retry_tracking'?snapshot:command==='get_ui_preferences'?prefs:command==='set_ui_preferences'?(prefs=args.value):command==='discover_saves'?{status:'ready',candidates:[{account:'123',slot:2}]}:null};},{snapshot});
await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});
await page.getByRole('searchbox').fill('Mossberry #1');
const card=page.getByRole('button',{name:'Mossberry #1: Completed',exact:true});await card.click();
await page.getByRole('dialog').waitFor();
await page.keyboard.press('Escape');
const restored=await card.evaluate(el=>el===document.activeElement);
await card.click();await page.getByRole('button',{name:'Show on room atlas',exact:true}).click();
await page.getByRole('heading',{name:'Room atlas',exact:true}).waitFor();
const markers=await page.locator('svg [role=button]').count();
await page.getByRole('button',{name:'Zoom in',exact:true}).click();
await page.getByRole('button',{name:'Fit / reset',exact:true}).click();
const overflow=[];
for(const width of [1100,640]){await page.setViewportSize({width,height:760});overflow.push({width,scroll:await page.evaluate(()=>document.documentElement.scrollWidth),client:await page.evaluate(()=>document.documentElement.clientWidth)});}

writeFileSync(new URL('./browser-check.json', import.meta.url),JSON.stringify({browser:browser.version(),focusRestored:restored,visiblePersistedBerryMarkers:markers,overflow,errors},null,2));
await browser.close();
assert.equal(restored, true, "Dialog must restore opener focus");
assert.equal(markers, 1, "Persisted Mossberry must appear exactly once");
assert.deepEqual(errors, []);
assert.ok(overflow.every(size => size.scroll === size.client), "No horizontal page overflow");
