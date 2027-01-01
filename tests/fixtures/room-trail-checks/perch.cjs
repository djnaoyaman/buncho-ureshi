const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'],fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
const {perchWorld}=await import('./tests/fixtures/perch-discovery.js');
const {PERCH_DISCOVERY_IDS,startPerchDiscovery}=await import('./src/home-perch-discovery.js');
let passed=0,failed=0;
for(const [index,id] of PERCH_DISCOVERY_IDS.entries())for(const mode of ['resting','furniture','missing']){
const width=mode==='furniture'?390:320,errors=[];
const page=await browser.newPage({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1});
const profile=mode==='furniture'?'quiet':['curious','quiet','calm','social'][index%4];
const {world:w,bird,resting}=perchWorld(id,profile);
const plan=startPerchDiscovery(w,bird,resting);
const stem='perch-'+id+'-'+mode;
page.setDefaultTimeout(4000);

page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack.slice(0,400))});
await page.route('**/*',async r=>{
 const url=new URL(r.request().url()),p=url.pathname;
 if(url.hostname!=='synthetic.invalid')return r.abort();
 if(mode==='missing'&&p.endsWith('/'+plan.asset))return r.fulfill({status:404,body:''});
 if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/game.css"><body data-world="buncho" data-game-intro="done"><main class="game-app" id="root"></main></body></html>'});
 if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync('.'+p))return r.fulfill({path:'.'+p});
 if(/^\/game-art\/(?:[\w-]+\/)*[\w.-]+\.(png|webp|svg|jpg)$/.test(p)&&fs.existsSync('public'+p))return r.fulfill({path:'public'+p});
 if(/\.js$/.test(p))console.error('MISSING',p);
 return r.fulfill({status:404,body:''});
});
await page.clock.setFixedTime(new Date(w.lastUpdated));
await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},w.lastUpdated);
await page.goto('https://synthetic.invalid/');
await page.evaluate(async w=>{
 await new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('world');req.onsuccess=()=>{const tx=req.result.transaction('world','readwrite');tx.objectStore('world').add(w,'current');tx.oncomplete=ok;tx.onabort=fail;}});
 await (await import('./src/game.js')).mountGame(document.querySelector('#root'));
},w);
const save=()=>page.evaluate(()=>new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onsuccess=()=>{const r=req.result.transaction('world').objectStore('world').get('current');r.onsuccess=()=>ok(r.result);r.onerror=fail;};}));
const t=async s=>{const b=page.locator(s).first();await b.scrollIntoViewIfNeeded();await b.tap();};
try{
 if(await page.locator('.game-scene-controls-toggle').count()&&await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await t('.game-scene-controls-toggle');
 const before=await save();
 await t('#game-open-bird');
 const talk='.game-bird-sheet[open] .game-sheet-talk';
 if(!await page.locator(talk).evaluate(d=>d.open))await t(talk+' > summary');
 if(mode==='furniture'){
   await t('[data-home-furniture-action="open"]');
   await t('[data-home-furniture-item="'+id+'"]');
   await t('[data-home-furniture-item="'+w.decor.equipped.toy+'"]');
   assert.equal(await page.locator('[data-home-furniture-action="follow"],[data-home-furniture-natural]').count(),0);
   await t('[data-perch-source="furniture"][data-perch-action="open"]');
 }else{
   assert.equal(await page.locator('[data-perch-action="open"]').count(),1);
   await t('[data-perch-action="open"]');
 }
 const sel='[data-perch-discovery="'+id+'"]',panel=page.locator(sel);
 const ready=async()=>{
   await page.waitForFunction(({sel,state})=>document.querySelector(sel)?.dataset.perchPhotoState===state,{sel,state:mode==='missing'?'failed':'ready'});
   assert.equal(await panel.locator('[data-perch-photo-actor]').isVisible(),mode!=='missing');
   assert.equal(await panel.locator('[data-perch-fallback]').isVisible(),mode==='missing');
   assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1&&[...el.querySelectorAll('button')].every(x=>x.getBoundingClientRect().height>=44)));
 };
 await ready();assert.equal(await panel.locator('[data-perch-action="choice"]').count(),2);
 const labels=[];
 for(const o of plan.options){
   const name=sel+' [data-perch-choice="'+o.id+'"]';
   await t(name);
   assert.equal(await page.locator(name).getAttribute('aria-pressed'),'true');
   await ready();
   if(mode==='missing')assert.ok(await panel.evaluate(el=>{
     const bird=el.querySelector('[data-perch-side]'),furniture=bird.nextElementSibling;
     const facing=el.querySelector('[data-perch-pose]').dataset.perchPose;
     return facing==='left'?bird.getBoundingClientRect().left>furniture.getBoundingClientRect().right:bird.getBoundingClientRect().right<furniture.getBoundingClientRect().left;
   }));
   labels.push(await panel.locator('[role=status]').innerText());
   assert.deepEqual(await save(),before);
   await panel.scrollIntoViewIfNeeded();
   await page.screenshot({path:stem+'-'+o.id+'.png'});
 }
 assert.notEqual(labels[0],labels[1]);
 await t('[data-perch-action="close"]');assert.equal(await panel.count(),0);
 assert.equal(await page.locator(mode==='furniture'?'[data-home-furniture-result]':'[data-perch-action="open"]').count(),1);
 assert.deepEqual(await save(),before);
 assert.deepEqual(errors,[]);passed++;console.log('PERCH PASS',project,id,mode,profile);
}catch(e){
 failed++;console.log('PERCH FAIL',id,mode,e.message.slice(0,190),e.stack.split('\n').filter(x=>x.includes('perch.cjs')).join(' '));
 await page.screenshot({path:'error-'+stem+'.png'});
 console.log(await page.evaluate(()=>[...document.querySelectorAll('.game-room,[data-equipped-slot=perch],[data-game-scene-select],.game-sheet-talk,[data-perch-discovery],[data-perch-photo]')].slice(0,8).map(el=>[el.className,el.dataset.perchPhotoState,el.dataset.equippedItem,el.dataset.birdId,el.naturalWidth,el.naturalHeight])));
}finally{await page.close()}
}
console.log({passed,failed});assert.equal(passed,21);assert.equal(failed,0);
}finally{await browser.close()}
})()
