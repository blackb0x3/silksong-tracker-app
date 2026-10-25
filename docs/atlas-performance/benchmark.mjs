/* global window, document, KeyboardEvent, WheelEvent, requestAnimationFrame */
import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('../../src/content/catalog.json', import.meta.url)));
const snapshot={selection:{account:'123',slot:2},selectionSource:'explicit',generation:1,revision:1,loadedSlot:'unknown',freshness:'saved',health:'watching',lastSuccessAt:1000,progress:{gameVersion:'1.0.30000',summary:{completionPercentage:12.5,playTime:32460,rosaries:4493,shellShards:207,permadeathMode:0},visitedScenesKnown:true,visitedSceneIds:[],rooms:[],items:catalog.entries.map((e,i)=>({id:e.id,acquired:i%3===0?'yes':i%3===1?'no':'unknown',quantity:null,discovered:'unknown',active:'unknown'})),mapReveal:{mappedSceneIds:[],allRooms:false,hasQuill:true,values:{HasMossGrottoMap:true}}}};
const port=process.argv[2]||'8780', out=process.argv[3]||'/tmp/atlas-before.json';
const browser=await chromium.launch({headless:true});const results=[];
for(let run=0;run<3;run++){
 const page=await browser.newPage({viewport:{width:1920,height:1080}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(`http://127.0.0.1:${port}/`)?r.continue():r.abort());
 await page.addInitScript(({snapshot})=>{let prefs={version:1,section:'Main Progress',acts:['1','2','3'],status:'all',spoilers:true,mapVisitedOnly:false,mapUnlockedOnly:false,mapCategories:[],mapViewport:{sceneId:'world.pharloom',x:-137.2,y:-109.25,width:3018.4,height:2403.5}};window.__TAURI_INTERNALS__={invoke:async(c,a)=>c==='tracking_snapshot'||c==='retry_tracking'?snapshot:c==='get_ui_preferences'?prefs:c==='set_ui_preferences'?(prefs=a.value):null};},{snapshot});
 await page.goto(`http://127.0.0.1:${port}/`);await page.getByRole('navigation',{name:'Main navigation'}).getByRole('button',{name:'Atlas',exact:true}).click();
 await page.locator('.room-marker').first().waitFor();await page.waitForTimeout(800);
 const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');await cdp.send('Profiler.enable');await cdp.send('Profiler.start');
 const before=(await cdp.send('Performance.getMetrics')).metrics;
 const samples=await page.evaluate(async()=>{
  const svg=document.querySelector('svg.room-canvas');const results=[];
  for (const action of ['pan','zoom']) for(let i=0;i<24;i++) {
   const start=performance.now();
   if(action==='pan') svg.dispatchEvent(new KeyboardEvent('keydown',{key:i%2?'ArrowLeft':'ArrowRight',bubbles:true,cancelable:true}));
   else svg.dispatchEvent(new WheelEvent('wheel',{deltaY:i%2?100:-100,bubbles:true,cancelable:true}));
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   results.push({action,ms:performance.now()-start});
  }return results;
 });
 const after=(await cdp.send('Performance.getMetrics')).metrics;const profile=(await cdp.send('Profiler.stop')).profile;
 const metric=name=>(after.find(m=>m.name===name)?.value??0)-(before.find(m=>m.name===name)?.value??0);
 results.push({run,markers:await page.locator('.room-marker').count(),pieces:await page.locator('.room-canvas image').count(),samples,scriptSeconds:metric('ScriptDuration'),taskSeconds:metric('TaskDuration'),layoutSeconds:metric('LayoutDuration'),errors});
 if(run===0)writeFileSync(out+'.cpuprofile',JSON.stringify(profile));await page.close();
}
writeFileSync(out,JSON.stringify(results,null,2));console.log(JSON.stringify(results.map(({samples,...r})=>({...r,...Object.fromEntries(['pan','zoom'].map(action=>{const s=samples.filter(x=>x.action===action).map(x=>x.ms).sort((a,b)=>a-b);return[action,{median:s[Math.floor(s.length/2)],p95:s[Math.floor(s.length*.95)]}]}))})),null,2));await browser.close();
