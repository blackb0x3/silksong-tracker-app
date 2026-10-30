/* global window, document, requestAnimationFrame */
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const strict=process.argv.includes('--strict');
const origin=`http://127.0.0.1:${process.argv[2] || '8783'}/`;
const snapshot={selection:{account:'123',slot:2},selectionSource:'explicit',generation:1,revision:1,loadedSlot:'unknown',freshness:'saved',health:'watching',lastSuccessAt:1000,progress:{gameVersion:'1.0.30000',summary:{completionPercentage:0,playTime:60,rosaries:0,shellShards:0,permadeathMode:0},visitedScenesKnown:true,visitedSceneIds:[],rooms:[],items:[],mapReveal:{mappedSceneIds:[],allRooms:false,hasQuill:true,values:{HasMossGrottoMap:true}}}};
const browser=await chromium.launch({headless:true}); const results=[];
for(const mode of ['world','scene']){
 const page=await browser.newPage({viewport:{width:1920,height:1080}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await page.addInitScript(({snapshot,mode})=>{let prefs={version:1,section:'Main Progress',acts:['1','2','3'],status:'all',spoilers:true,mapVisitedOnly:false,mapUnlockedOnly:false,mapCategories:[],mapViewport:{sceneId:mode==='world'?'world.pharloom':'Tut_02',x:0,y:0,width:800,height:200}};window.__TAURI_INTERNALS__={invoke:async(c,a)=>c==='tracking_snapshot'||c==='retry_tracking'?snapshot:c==='get_ui_preferences'?prefs:c==='set_ui_preferences'?(prefs=a.value):null};},{snapshot,mode});
 await page.goto(origin,{waitUntil:'networkidle'});await page.getByRole('navigation',{name:'Main navigation'}).getByRole('button',{name:'Atlas',exact:true}).click();await page.locator('.room-marker').first().waitFor();
 async function measure(action){await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const item=await page.evaluate(()=>{const svg=document.querySelector('svg.room-canvas'), circle=svg.querySelector('.room-marker'),hit=svg.querySelector('.atlas-marker-hit'),r=circle.getBoundingClientRect(),matrix=svg.getScreenCTM();return {width:r.width,height:r.height,hitWidth:hit?.getBoundingClientRect().width,scale:Math.hypot(matrix.a,matrix.b),markers:svg.querySelectorAll('.room-marker').length,pieces:svg.querySelectorAll('image:not(.atlas-marker-image):not(.atlas-marker-completed)').length,view:svg.getAttribute('viewBox')};});results.push({mode,action,...item});const expected=2*Math.max(1,Math.min(18,9*Math.sqrt(item.scale)));if(strict && (Math.abs(item.width-expected)>.02 || Math.abs(item.height-expected)>.02 || !Number.isFinite(item.hitWidth) || Math.abs(item.hitWidth-Math.max(18,expected))>.02))throw Error(JSON.stringify(results.at(-1)));}
 await measure('remembered');await page.getByRole('button',{name:'Fit / reset'}).click();await measure('reset');await page.getByRole('button',{name:'Zoom in',exact:true}).click();await measure('button zoom');
 await page.locator('svg.room-canvas').dispatchEvent('wheel',{deltaY:-100});await measure('wheel zoom');await page.getByRole('button',{name:'Pan right'}).click();await measure('pan');
 await page.setViewportSize({width:1100,height:760});await measure('resize');await page.getByRole('button',{name:'Fullscreen',exact:true}).click();await page.waitForFunction(()=>document.fullscreenElement!==null);await measure('fullscreen');
 await page.getByRole('button',{name:'Fit / reset'}).click();await measure('fullscreen reset');await page.getByRole('button',{name:'Exit fullscreen'}).click();await measure('exit fullscreen');
 for(let i=0;i<30;i++)await page.getByRole('button',{name:'Zoom out',exact:true}).click();await measure('furthest zoom out');await page.screenshot({path:`/tmp/atlas-marker-${mode}-zoom-out.png`});
 for(let i=0;i<30;i++)await page.getByRole('button',{name:'Zoom in',exact:true}).click();await measure('closest zoom in');await page.screenshot({path:`/tmp/atlas-marker-${mode}-zoom-in.png`});
 const sizes=results.filter(result=>result.mode===mode);if(strict && sizes.find(result=>result.action==='closest zoom in').width<=sizes.find(result=>result.action==='furthest zoom out').width)throw Error('Markers did not grow on zoom');
 await page.locator('.room-marker').first().locator('..').dispatchEvent('keydown',{key:'Enter'});await page.getByRole('button',{name:'Full details',exact:true}).waitFor();
 if(errors.length)throw Error(JSON.stringify(errors));await page.close();
}
const path=process.argv[3] || '/tmp/marker-size.json';writeFileSync(path,JSON.stringify(results,null,2));console.log(JSON.stringify(results));await browser.close();
