const html=`<!doctype html><html lang="ja"><meta charset="utf-8"><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="canonical"><link rel="manifest"><link rel="apple-touch-icon"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/game.css">
<body><a class="skip-link"></a><header class="site-header"><a id="brand"></a><button id="menu-toggle"></button><nav id="menu" hidden><form id="site-search"><input id="global-query" name="query" type="search"></form></nav></header>
<div id="links"><a href="/studio/">工房</a> <a href="/help/">設定</a></div><main id="main" tabindex="-1"></main><footer class="site-footer"><div class="footer-bottom"></div></footer><div id="status"></div><script type="module" src="/src/app.js"></script></body></html>`;
const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'],fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
const {createWorld,validateWorld,parseSave,serializeWorld}=await import('./src/engine.js');
const targets=JSON.parse(fs.readFileSync('targets.json'));
const files=fs.readdirSync('public/game-art/furniture').filter(x=>x.endsWith('.webp')&&Object.hasOwn(targets,x.split('-v')[0]));
for(const file of files)assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync('public/game-art/furniture/'+file)).digest('hex'),targets[file.split('-v')[0]]);
assert.equal(files.length,143);
const slots={};
for(const file of files){
 const id=file.split('-v')[0], [slot,color,tier]=id.split('-');
 (slots[slot]??=[]).push({item:{id,slot,color,tier},file});
}
for(const a of Object.values(slots))a.sort((a,b)=>Number(a.file.split('-v')[1].split('.')[0])-Number(b.file.split('-v')[1].split('.')[0]));
const rounds=Math.max(...Object.values(slots).map(a=>a.length));let seen=0;
for(const swap of [false,true])for(const width of [320,390])for(const mode of ['normal','missing'])for(const tier of ['lovely','special']){
 const quiet=(width===320)!==swap;
 const errors=[],page=await browser.newPage({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1});
 const w=(await import('./tests/fixtures/color-play.js')).colorPlayWorld(),b=w.birds[0];
 b.needs.energy=90;b.needs.food=90;b.action={kind:'rest',target:null,startedTick:w.tick};
 b.preference=quiet?'静かな枝':'おしゃべり';b.personality={curiosity:quiet?20:90,sociability:65,caution:quiet?75:30};
 const check=[],entries=[...slots.water,...slots.feed].filter(e=>e.item.tier===tier);
 assert.equal(entries.length,16);
 w.decor.lifetimePoints=480;
 for(const entry of entries){
   const {item,file}=entry;
   if(!w.decor.inventory.some(i=>i.id===item.id))w.decor.inventory.push(item);
   check.push(file);
 }
 validateWorld(w);assert.deepEqual(parseSave(serializeWorld(w)),w);
page.setDefaultTimeout(12000);

page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack.slice(0,400))});
await page.route('**/*',async r=>{
 const url=new URL(r.request().url()),p=url.pathname;
 if(url.hostname!=='synthetic.invalid')return r.abort();
 if(mode==='missing'&&check.includes(p.split('/').pop()))return r.fulfill({status:404,body:''});
 if(p==='/game/')return r.fulfill({contentType:'text/html',body:html});
 if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html>'});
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
} ,w);
await page.goto('https://synthetic.invalid/game/');
await page.locator("[data-game-device-continue]").tap();
const save=()=>page.evaluate(()=>new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onsuccess=()=>{const r=req.result.transaction('world').objectStore('world').get('current');r.onsuccess=()=>ok(r.result);r.onerror=fail;};}));

 await page.waitForFunction(()=>document.querySelector('[data-photo-furniture]')&&!document.querySelector('[data-photo-image=pending]'));

 const tap=async sel=>{const q=page.locator(sel).first();await q.scrollIntoViewIfNeeded();await q.tap()};
 try{
 await tap('.game-scene-controls-toggle');
 await tap('.game-bottom-dock [data-game-panel="decorate"]');
 for(const slot of ['water','feed']){
  await tap('[data-decor-slot="'+slot+'"]');
  await tap('[data-decor-tier="'+tier+'"]');
  for(const {item,file} of entries.filter(e=>e.item.slot===slot).slice(-1)){
   await tap('[data-decor-preview="'+item.id+'"]');
   const box=page.locator('[data-bowl-preview]'),scene=box.locator('[data-wish-scene]');
   assert.equal(await scene.getAttribute('data-wish-scene'),item.id);
   assert.equal(await scene.getAttribute('data-pose'),'rest');
   await page.locator('[data-bowl="near"]').evaluate(e=>window.stale=e);
   for(const action of ['near','far']){
    await tap('[data-bowl="'+action+'"]');
    const peck=quiet===(action==='far');
    await page.waitForFunction(action=>document.querySelector('[data-bowl="'+action+'"]')?.getAttribute('aria-pressed')==='true'&&document.querySelector('[data-bowl-preview] [data-photo-image]:not([data-photo-image=pending])'),action);
    const image=scene.locator('[data-photo-image]');
    assert((await image.getAttribute('href')).endsWith('/'+file));
    assert.equal(await image.getAttribute('data-photo-image'),mode==='normal'?'ready':'failed');
    assert.equal(await scene.getAttribute('data-pose'),peck?'peck':quiet?'tilt':'right');
    assert.equal(await box.locator('[data-drink-perch]').count(),Number(peck));
    assert.equal(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    assert.equal(await box.locator('[data-bowl]').evaluateAll(bs=>bs.every(x=>x.getBoundingClientRect().height>=44)),true);
    if(!swap&&peck&&['mint','cream','aqua'].includes(item.color))await box.screenshot({path:'start-'+width+'-'+mode+'-'+item.id+'.png'});
    assert.deepEqual(await save(),w);seen++;
    if(action==='far'){
      await page.evaluate(()=>window.stale.click());
      assert.equal(await box.locator('[data-bowl="far"]').getAttribute('aria-pressed'),'true');
      assert.deepEqual(await save(),w);
    }
   }
  }
 }
 await tap('[data-decor-cancel]');assert.equal(await page.locator('[data-bowl-preview]').count(),0);
 assert.deepEqual(errors,[]);assert.deepEqual(await save(),w);
 console.log('BOWL PASS',width,tier,mode,seen);
 }catch(e){console.log('FAIL',width,mode,tier,seen,errors,(await page.locator('body').innerText()).slice(-320));await page.screenshot({path:'start-error.png'});throw e}
 finally{await page.close()}
}
assert.equal(seen,64);
}finally{await browser.close()}
})();
