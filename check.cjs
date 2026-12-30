const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'],fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
const {createWorld,validateWorld,parseSave,serializeWorld}=await import('./src/engine.js');
const targets=JSON.parse(fs.readFileSync('targets.json'));
const files=fs.readdirSync('public/game-art/furniture').filter(x=>x.endsWith('.webp')&&Object.hasOwn(targets,x.split('-v')[0]));
for(const file of files)assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync('public/game-art/furniture/'+file)).digest('hex'),targets[file.split('-v')[0]]);
assert.equal(files.length,135);
const slots={};
for(const file of files){
 const id=file.split('-v')[0], [slot,color,tier]=id.split('-');
 (slots[slot]??=[]).push({item:{id,slot,color,tier},file});
}
for(const a of Object.values(slots))a.sort((a,b)=>Number(a.file.split('-v')[1].split('.')[0])-Number(b.file.split('-v')[1].split('.')[0]));
const rounds=Math.max(...Object.values(slots).map(a=>a.length));let seen=0;
for(const width of [320,390])for(const mode of ['normal','missing'])for(let index=0;index<rounds;index++){
 const errors=[],page=await browser.newPage({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1});
 const w=(await import('./tests/fixtures/color-play.js')).colorPlayWorld();
 const check=[];
 w.decor.lifetimePoints=480;
 for(const arr of Object.values(slots)){
   const entry=arr[index];if(!entry)continue;
   const {item,file}=entry;
   if(!w.decor.inventory.some(i=>i.id===item.id))w.decor.inventory.push(item);
   w.decor.equipped[item.slot]=item.id;check.push(file);
 }
 validateWorld(w);assert.deepEqual(parseSave(serializeWorld(w)),w);
page.setDefaultTimeout(4000);

page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack.slice(0,400))});
await page.route('**/*',async r=>{
 const url=new URL(r.request().url()),p=url.pathname;
 if(url.hostname!=='synthetic.invalid')return r.abort();
 if(mode==='missing'&&check.includes(p.split('/').pop()))return r.fulfill({status:404,body:''});
 if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><base href="/"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/game.css"><body data-world="buncho" data-game-intro="done"><header class="site-header"><a id="brand"></a><button id="menu-toggle"></button><nav id="menu" hidden></nav></header><header class="game-world-title" data-game-title-slot></header><main class="game-app" id="root"></main><footer class="site-footer"></footer></body></html>'});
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
 (await import('./src/game-chrome.js')).createWorldChrome(document).set(true);
 await (await import('./src/game.js')).mountGame(document.querySelector('#root'));
},w);
const save=()=>page.evaluate(()=>new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onsuccess=()=>{const r=req.result.transaction('world').objectStore('world').get('current');r.onsuccess=()=>ok(r.result);r.onerror=fail;};}));

 await page.waitForFunction(()=>document.querySelector('[data-photo-furniture]')&&!document.querySelector('[data-photo-image=pending]'));
 if(index===0&&width===320&&mode==='normal')console.log('ASSETS',JSON.stringify(await page.evaluate(()=>performance.getEntriesByType("resource").filter(e=>!e.name.includes('/src/')).map(e=>new URL(e.name).pathname))));
 for(const phase of ['closed','open','restored']){
 if(phase!=='closed')await page.locator('.game-scene-controls-toggle').tap();
 assert.equal(await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded'),phase==='open'?'true':'false');
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
 await page.locator(".game-habitat img").evaluate(i=>i.decode());
 const state=await page.evaluate(check=>{
 const controls=Array.from(document.querySelectorAll('button,a')).filter(x=>x.getBoundingClientRect().width&&x.getBoundingClientRect().top>=0&&x.getBoundingClientRect().top<250);
 return check.map(f=>{
  const images=[...document.querySelectorAll('[data-photo-image]')].filter(x=>x.getAttribute('href').endsWith('/'+f));
  return images.map(x=>{
   const r=x.getBoundingClientRect();
   const collisions=controls.filter(c=>{const b=c.getBoundingClientRect();return !c.contains(x)&&r.width&&b.bottom>r.top&&b.top<r.bottom&&b.left<r.right&&b.right>r.left}).map(c=>c.outerHTML.slice(0,66));
   return {f,render:x.dataset.photoImage,v:x.getAttribute('visibility'),fallback:x.previousElementSibling.getAttribute('display'),active:x.nextElementSibling.getAttribute('display'),w:r.width,y:r.top,h:r.height,collisions};
  })
 });
 },check);
 if([0,1,6,7,12,15].includes(index))await page.screenshot({path:'check-'+phase+'-'+width+'-'+mode+'-'+index+'.png'});
 if(!index&&width===320&&mode==='normal')fs.writeFileSync('layout.json',JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('image[data-photo-image]')].map(i=>{let x=i;const a=[];while(x&&x.tagName!=='BODY'){const b=x.getBoundingClientRect();a.push([x.tagName,x.getAttribute('class'),b.x,b.y,b.width,b.height]);x=x.parentElement}return a}))));
 console.log(JSON.stringify({phase,width,mode,index,check,state,errors}));
 assert.deepEqual(errors,[]);
 assert.deepEqual(await save(),w);
 for(const found of state){
  assert(found.length&&found.some(i=>i.w>0));
  for(const i of found){if(phase!=='open')assert.deepEqual(i.collisions,[]);else if(i.collisions.length)assert(/^(swing|toy)-/.test(i.f));assert.equal(i.render,mode==='normal'?'ready':'failed');assert.equal(i.v,mode==='normal'?'visible':'hidden');assert.equal(i.fallback,mode==='normal'?'none':'inline');assert.equal(i.active,mode==='normal'?'inline':'none')}
  seen++;
 }
 }
 await page.close();
}
assert.equal(seen,1620);console.log('ROOM PASS',seen);
}finally{await browser.close()}
})();
