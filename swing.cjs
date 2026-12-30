const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'],fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
const {createBird,createWorld,validateWorld,parseSave,serializeWorld}=await import('./src/engine.js');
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
for(const width of [320,390])for(const mode of ['normal','missing'])for(let index=0;index<16;index++){
 const errors=[],page=await browser.newPage({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1});
 const w=(await import('./tests/fixtures/color-play.js')).colorPlayWorld();
 const check=[];
 const young=createBird(w,{stage:'juvenile',color:'silver',name:'おもち',home:'resident'});
 for(const b of [w.birds[0],young]){b.needs.energy=90;b.needs.food=90;b.action={kind:'rest',target:null,startedTick:w.tick};}
 w.decor.lifetimePoints=480;
 for(const arr of Object.values(slots)){
   const entry=arr[index]??arr[0];if(!entry)continue;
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


 const t=async s=>{const q=page.locator(s).first();await q.scrollIntoViewIfNeeded();await q.tap()};
 try{
 await t('.game-scene-controls-toggle');await t('#game-open-bird');
 const talk='.game-bird-sheet[open] .game-sheet-talk';
 if(!await page.locator(talk).evaluate(d=>d.open))await t(talk+' > summary');
 await t('[data-home-swing-action="open"]');
 const sel='[data-home-swing] [data-swing-pivot]';
 const verify=async(b,action)=>{
   await page.waitForFunction(sel=>document.querySelector(sel+' [data-photo-image]')&&!document.querySelector(sel+' [data-photo-image=pending]'),sel);
   const el=page.locator(sel);assert.equal(await el.locator('[data-swing-bird]').getAttribute('data-swing-bird'),b.id);
   const im=el.locator('[data-photo-image]');assert((await im.getAttribute('href')).endsWith(w.decor.equipped.swing+(index<8?'-v13.webp':'-v16.webp')));
   assert.equal(await im.getAttribute('data-photo-image'),mode==='normal'?'ready':'failed');
   assert.equal(+(await el.getAttribute('data-swing-pivot'))>0,action==='rock');
   if(action==='still'&&[0,8,15].includes(index))await page.locator('[data-room-scene="swing"]').first().screenshot({path:'swing-'+width+'-'+mode+'-'+index+'-'+b.stage+'.png'});
   seen++;
 };
 for(const bird of [w.birds[0],young]){
   if(bird===young)await t('[data-swing-act="swap"]');
   await verify(bird,'still');await t('[data-swing-act="start"]');await verify(bird,'rock');
   await t('[data-swing-act="stop"]');await verify(bird,'rest');
 }
 assert.deepEqual(await save(),w);assert.deepEqual(errors,[]);
 console.log('SWING PASS',width,mode,index);
 }catch(err){console.log(width,mode,index,errors,await page.locator('body').innerText().then(s=>s.slice(-130)));await page.screenshot({path:'swing-err.png'});throw err}
 await page.close();
}
assert.equal(seen,384);
}finally{await browser.close()}
})();
