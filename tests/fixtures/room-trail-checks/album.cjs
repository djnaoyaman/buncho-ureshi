const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'],fs=require('fs'),assert=require('node:assert/strict');
// Optional single width/mode slice; no arguments still exercise all 164 cases.
const selection=process.argv.slice(3);
assert.ok(selection.length===0||selection.length===2,'album requires both width and mode');
assert.ok(!selection.length||['320','390'].includes(selection[0]),'invalid album width');
assert.ok(!selection.length||['normal','missing'].includes(selection[1]),'invalid album mode');
const widths=selection.length?[Number(selection[0])]:[320,390];
const modes=selection.length?[selection[1]]:['normal','missing'];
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
for(const width of widths)for(const mode of modes)for(let v=-24;v<=16;v++){
 const paperOnly=v<-16||v>=10;
 const index=v<-16?-17-v:v<0?-1-v:0;
 const expected=v<0?4:v>=13?3:0;
 const errors=[],page=await browser.newPage({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1});
 const w=(await import('./tests/fixtures/color-play.js')).colorPlayWorld();
 const check=[];
 w.decor.lifetimePoints=480;
 for(const arr of Object.values(slots)){
   const entry=arr[0].item.slot==='paper'?arr[paperOnly?8+index:index>=8?0:index]:arr[0].item.slot==='toy'?arr[index===7?0:index>=8?index-1:index]:arr[index]??arr[0];if(!entry)continue;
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

 const b=w.birds[0],key=JSON.stringify([w.worldId,b.id,b.bornTick]);
 const pieces=Object.fromEntries(['perch','toy','paper','swing'].map(k=>[k,w.decor.equipped[k]]));
 const old={...pieces,bird:key,stage:b.stage,color:b.color,pose:'rest',action:null,tick:w.tick,gap:null,...v?{finishVersion:v}:{}};
 const read=()=>page.evaluate(async()=>new Promise((ok,fail)=>{const q=indexedDB.open('buncho-room-photos-v1',1);q.onsuccess=()=>{const r=q.result.transaction('branch').objectStore('branch').getAll();r.onsuccess=()=>ok(r.result);r.onerror=fail;};q.onerror=fail}));
 if(v>=0)await page.evaluate(({old,key})=>new Promise((ok,fail)=>{
 const req=indexedDB.open('buncho-room-photos-v1',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('branch');
 req.onsuccess=()=>{const tx=req.result.transaction('branch','readwrite');tx.objectStore('branch').add(old,key+'/'+old.stage);tx.oncomplete=ok;tx.onabort=fail;};
 }),{old,key});
 const t=async s=>{const q=page.locator(s).first();await q.scrollIntoViewIfNeeded();await q.tap()};
 try{
 await t('.game-scene-controls-toggle');await t('#game-open-bird');await t('[data-game-panel="profile"]:visible');await t('[data-diary-bird="b1"][data-game-panel="diary"]');
 await t('[data-branch-photo="open"]');
 if(v<0)await t('[data-branch-photo="keep"]');
 const photo='[data-photo-frame]';
 await page.locator(photo).first().waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('[data-photo-frame] [data-photo-image=pending]'));
 const saved=await read();
 assert.equal(saved.length,1);
 if(v>=0)assert.deepEqual(saved,[old]);else assert.equal(saved[0].finishVersion,paperOnly?17:index<8?13:16);
 await page.locator('[data-branch-photo="visit"]').waitFor({state:'visible'});
 const images=await (await page.waitForFunction(expected=>{
   const frame=document.querySelector('[data-photo-frame]');
   if(!frame||frame.querySelectorAll('[data-photo-piece]').length!==4)return false;
   const imgs=[...frame.querySelectorAll('[data-photo-image]')];
   if(imgs.length!==expected||imgs.some(i=>i.dataset.photoImage==='pending'))return false;
   return imgs.map(i=>[i.getAttribute('href').split('/').pop(),i.dataset.photoImage]);
 },expected)).jsonValue();
 assert.equal(images.length,expected);
 assert.equal(await page.locator(photo+' [data-photo-piece]').count(),4);
 for(const [f,status] of images){assert(check.includes(f));if(v>=0)assert(!f.startsWith("paper-"));assert.equal(status,mode==='missing'?'failed':'ready')}
 assert.equal(await page.locator(photo+' [data-photo-subject]').evaluate(el=>el.style.top), expected>=3&&mode==='normal'?'58%':'56%');
 assert.deepEqual(await page.locator('[data-photo-frame] [data-photo-piece^="swing-"],[data-photo-frame] [data-photo-piece^="toy-"]').evaluateAll(els=>els.map(el=>el.style.top)),Array(2).fill(expected>=3&&mode==='normal'?'0.5%':'-4%'));
 if(v<=0)await page.locator(photo).first().screenshot({path:'photo-'+width+'-'+mode+'-'+v+'.png'});
 await t('[data-branch-photo="visit"]');
 await t('[data-branch-photo="close"]');await t('[data-branch-photo="open"]');
 await page.locator(photo).first().waitFor({state:'visible'});
 assert.deepEqual(await read(),saved);assert.deepEqual(await save(),w);assert.deepEqual(errors,[]);
 seen++;console.log('PHOTO PASS',width,mode,v);
 }catch(err){console.log(width,mode,v,errors,await page.locator('body').innerText().then(s=>s.slice(-160)));await page.screenshot({path:'photo-err.png'});throw err}
 await page.close();
}
assert.equal(seen,widths.length*modes.length*41);
}finally{await browser.close()}
})();
