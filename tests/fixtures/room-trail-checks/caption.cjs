const project=process.argv.includes('webkit')?'webkit':'chrome';
const engine=require('@playwright/test')[project==='webkit'?'webkit':'chromium'],fs=require('fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const strict=true,out=process.env.EVIDENCE_DIR||'caption-evidence';fs.mkdirSync(out,{recursive:true});
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
const {validateWorld}=await import('./src/engine.js');
const results=[];
for(const width of [320,390,414])for(const mode of ['normal','missing']){
 const context=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const w=(await import('./tests/fixtures/color-play.js')).colorPlayWorld();
 w.decor.lifetimePoints=480;
 const id='toy-aqua-lovely',file='toy-aqua-lovely-v13.webp';
 if(!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot:'toy',color:'aqua',tier:'lovely'});
 w.decor.equipped.toy=id;
 const targets=JSON.parse(fs.readFileSync('targets.json'));
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync('public/game-art/furniture/'+file)).digest('hex'),targets[id]);
 validateWorld(w);
 await page.route('**/*',async r=>{
 const url=new URL(r.request().url()),p=url.pathname;
 if(url.hostname!=='synthetic.invalid')return r.abort();
 if(mode==='missing'&&p.endsWith('/'+file))return r.fulfill({status:404,body:''});
 if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><base href="/"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/game.css"><body data-world="buncho" data-game-intro="done"><header class="site-header"><a id="brand"></a><button id="menu-toggle"></button><nav id="menu" hidden></nav></header><header class="game-world-title" data-game-title-slot></header><main class="game-app" id="root"></main><footer class="site-footer"></footer></body></html>'});
 if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync('.'+p)){
   return r.fulfill({path:'.'+p});
 }
 if(/^\/game-art\/(?:[\w-]+\/)*[\w.-]+\.(png|webp|svg|jpg)$/.test(p)&&fs.existsSync('public'+p))return r.fulfill({path:'public'+p});
 return r.fulfill({status:404,body:''});
 });
 await page.clock.setFixedTime(new Date(w.lastUpdated));
 await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},w.lastUpdated);
 await page.goto('https://synthetic.invalid/');
 await page.evaluate(async w=>{
 await new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('world');req.onsuccess=()=>{const tx=req.result.transaction('world','readwrite');tx.objectStore('world').add(w,'current');tx.oncomplete=ok;tx.onabort=fail;}});
 (await import('./src/game-chrome.js')).createWorldChrome(document).set(true);
 await (await import('./src/game.js')).mountGame(document.querySelector('#root'));
 },w);
 const get=()=>page.evaluate(()=>{const c=document.querySelector('.game-main>.game-scene-caption'),nav=document.querySelector('.game-field-nav button[data-game-panel=outdoors]'),t=document.querySelector('.game-scene-controls-toggle');
 const rect=e=>{if(!e?.getClientRects().length||getComputedStyle(e).visibility==='hidden')return null;const {left,top,right,bottom,width,height}=e.getBoundingClientRect();return {left,top,right,bottom,width,height}};
 const a=rect(c),b=rect(nav),d=rect(t),tail=a?{...a,bottom:a.bottom+9}:null,overlap=(x,y)=>x&&y?Math.max(0,Math.min(x.right,y.right)-Math.max(x.left,y.left))*Math.max(0,Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)):0;
 const toy=[...document.querySelectorAll('image[data-photo-image]')].find(x=>x.getAttribute('href')?.endsWith('toy-aqua-lovely-v13.webp'));
 return {caption:a,garden:b,hand:d,gardenOverlap:overlap(a,b),handOverlap:overlap(a,d),tailGardenOverlap:overlap(tail,b),tailHandOverlap:overlap(tail,d),text:c?.innerText,inlineTop:c?.style.top,inlineBottom:c?.style.bottom,render:toy?.dataset.photoImage,controls:document.body.dataset.sceneControls};
 });
 await page.waitForFunction(()=>document.querySelector('[data-photo-furniture]')&&!document.querySelector('[data-photo-image=pending]'));
 for(const phase of ['initial','settled','open','restored']){
  if(phase==='settled')await page.waitForTimeout(1000);
  if(phase==='open'||phase==='restored')await page.locator('.game-scene-controls-toggle').tap();
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  await page.locator('.game-habitat img').evaluate(i=>i.decode());
  const state=await get();results.push({width,mode,phase,...state}); console.log(JSON.stringify({width,mode,phase,...state}));
  assert.equal(state.render,mode==='normal'?'ready':'failed');
  if(width===390&&phase!=='open'){
    const {caption:c,garden:g,hand:h}=state;
    assert(c&&g&&h,'caption, garden and hand must all be visible');
    for(const r of [g,h])assert(c.right+4<=r.left||r.right+4<=c.left||c.bottom+9+4<=r.top||r.bottom+4<=c.top,'keep four pixels clear');
    const nav=page.locator('.game-field-nav button[data-game-panel=outdoors]');
    for(const x of [10,g.width/2])await nav.tap({position:{x,y:g.height/2},trial:true,timeout:4000});
  }
  if(width===390)await page.screenshot({path:path.join(out,project+'-'+mode+'-'+phase+'.png')});
 }
 assert.deepEqual(errors,[]);
 const save=await page.evaluate(()=>new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onsuccess=()=>{const r=req.result.transaction('world').objectStore('world').get('current');r.onsuccess=()=>ok(r.result);r.onerror=fail;};}));assert.deepEqual(save,w);
 if(width===390){
   await page.locator('.game-field-nav button[data-game-panel=outdoors]').tap({timeout:4500});
   await page.locator('.game-panel-overlay[open]').waitFor({state:'visible',timeout:4500});
 }
 await context.close();
}
fs.writeFileSync(path.join(out,project+'.json'),JSON.stringify(results,null,2));
if(strict){const collisions=results.filter(r=>r.gardenOverlap>1||r.handOverlap>1||r.tailGardenOverlap>1||r.tailHandOverlap>1);assert.deepEqual(collisions,[],'Caption and its tail must not obscure either control.');}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
