const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'],fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
const {createBird,createWorld,validateWorld,parseSave,serializeWorld}=await import('./src/engine.js');
const targets=JSON.parse(fs.readFileSync('targets.json'));
const files=fs.readdirSync('public/game-art/furniture').filter(x=>x.endsWith('.webp')&&Object.hasOwn(targets,x.split('-v')[0]));
for(const file of files)assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync('public/game-art/furniture/'+file)).digest('hex'),targets[file.split('-v')[0]]);
assert.equal(files.length,143);
const ids=['swing-sky-cozy','swing-sky-cozy'];let seen=0;
for(const width of [320,390])for(const mode of ['normal','missing','leaf','water'])for(const [index,id] of ids.entries()){
 const errors=[],context=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1}),page=await context.newPage();
 const w=(await import('./tests/fixtures/color-play.js')).colorPlayWorld();
 const check=[];
 const young=createBird(w,{stage:'juvenile',color:'silver',name:w.birds[0].name,home:'resident'});
 for(const b of [w.birds[0],young]){b.needs.energy=90;b.needs.food=90;b.action={kind:'rest',target:null,startedTick:w.tick};}
 w.decor.lifetimePoints=480;
 const adult=w.birds[0];
 adult.preference='静かな枝';adult.personality={caution:90,curiosity:40,sociability:35};
 young.preference='探検';young.personality={caution:20,curiosity:85,sociability:40};
 const [slot,color,tier]=id.split('-');
 if(!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot,color,tier});
 w.decor.equipped.swing=id;
 const quiet=(index%2===0)===(width===320);
 if(!quiet){adult.preference='探検';adult.personality={caution:20,curiosity:85,sociability:40};}
 validateWorld(w);assert.deepEqual(parseSave(serializeWorld(w)),w);
page.setDefaultTimeout(12000);

page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack.slice(0,400))});
await page.route('**/*',async r=>{
 const url=new URL(r.request().url()),p=url.pathname;
 if(url.hostname!=='synthetic.invalid')return r.abort();
 if((mode==='leaf'&&p.endsWith('bird-garden-03.webp'))||(mode==='water'&&p.endsWith('bird-garden-05.webp')))return r.fulfill({status:404,body:''});
 if((mode==='missing'||mode==='furniture'&&p.startsWith('/game-art/furniture/'))&&p.endsWith('.webp'))return r.fulfill({status:404,body:''});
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

 await page.waitForSelector('.game-scene-controls-toggle');


 const t=async s=>{const q=page.locator(s).first();await q.scrollIntoViewIfNeeded();await q.tap()};
 try{
 await t('.game-scene-controls-toggle');await t('#game-open-bird');
 const talk='.game-bird-sheet[open] .game-sheet-talk';
 if(!await page.locator(talk).evaluate(d=>d.open))await t(talk+' > summary');
 const {advanceObservedWorld}=await import('./src/away-session.js');
 const {syncCollectionEndings}=await import('./src/collection-endings.js');
 let expectedSave=structuredClone(w);
 async function tick(seconds){
   const instant=w.lastUpdated+seconds*1000;
   advanceObservedWorld(expectedSave,instant,{observedAt:instant,active:true});
   syncCollectionEndings(expectedSave);
   const old=await page.locator('[data-dew-play=home]').elementHandle();
   await page.evaluate(instant=>{
     Date.now=()=>instant;
     const channel=new BroadcastChannel('buncho-garden-updates');channel.postMessage('refresh');channel.close();
   },instant);
   await page.waitForFunction(n=>!n.isConnected,old);
   assert.deepEqual(await save(),expectedSave);
 }
 const act=key=>'[data-dew-action="'+key+'"]';
 const reply=page.locator('[data-dew-play=home] [role=status]');
 const tap=async key=>{
    const old=await page.locator(act(key)).elementHandle();
    await t(act(key));await page.waitForFunction(n=>!n.isConnected,old);
 };
 await tap('open');
 const box=page.locator('[data-dew-play=home]');
 const stale=await page.locator(act('ask-bird')).elementHandle();
 assert.equal(await page.locator(act('ask-bird')).count(),1);
 const stage=k=>page.locator(act(k)).getAttribute('data-dew-stage');
 for(const seconds of [3,6,9]){await tick(seconds);assert.equal(await stage('leaf'),'0');assert.equal(await stage('water'),'0');}
 await stale.evaluate(el=>el.click());
 assert.equal(await page.locator(act('ask-bird')).count(),1);
 await tap('ask-bird');
 const result=await reply.innerText(),side=quiet?'leaf':'water',other=quiet?'water':'leaf';
 assert(result.includes(quiet?'木のは':'水べ'),result);
 assert.equal(await stage(side),quiet?'0':'1');
 assert.equal(await box.locator('[data-room-pose]').getAttribute('data-room-pose'),quiet?'left':'right');
 for(const seconds of [12,15]){
    await tick(seconds);assert.equal(await reply.innerText(),result);
    assert.equal(await page.locator(act('ask-bird')).count(),0);
 }
 for(const expected of [quiet?'1':'2','2','2']){
   await tap('watch');
   assert.equal(await stage(side),expected);assert.equal(await stage(other),'0');
   assert((await reply.innerText()).includes(quiet?'木のは':'水べ'));
 }
 await tap(other);assert.equal(await stage(other),'1');await tap(other);assert.equal(await stage(other),'2');
 await tap('close');assert.deepEqual(await save(),expectedSave);
 await tap('open');
 const changed=structuredClone(expectedSave);
 if(!changed.decor.inventory.some(i=>i.id==='swing-peach-cozy'))changed.decor.inventory.push({id:'swing-peach-cozy',slot:'swing',color:'peach',tier:'cozy'});
 changed.decor.equipped.swing='swing-peach-cozy';
 const {bumpRevision}=await import('./src/engine.js');
 bumpRevision(changed);validateWorld(changed);
 // Schedule the external write at capture, before the game's snapshot read.
 // A timer cannot detach the target between the write and the actual tap.
 await page.evaluate(world=>new Promise((ok,fail)=>{
   const open=indexedDB.open('buncho-ureshi-garden-v1',1);
   open.onerror=()=>fail(open.error);
   open.onsuccess=()=>{
     const db=open.result;
     document.addEventListener('click',event=>{
       if(!event.isTrusted||!event.target.closest('[data-dew-action="ask-bird"]'))return;
       const tx=db.transaction('world','readwrite');
       tx.objectStore('world').put(world,'current');
       tx.oncomplete=()=>{window.externalWindowWrite=true;db.close();};
     },{capture:true,once:true});
     ok();
   };
 }),changed);
 await page.locator(act('ask-bird')).tap();
 await page.waitForFunction(()=>window.externalWindowWrite===true);
 await page.waitForFunction(()=>!document.querySelector('[data-dew-action]'));
 assert.deepEqual(await save(),changed);
 assert.deepEqual(errors,[]);
 seen++;console.log('WINDOW POLL PASS',width,mode,id,quiet);
 }catch(err){console.log(width,mode,index,errors,await page.locator('body').innerText().then(s=>s.slice(-330)));await page.screenshot({path:'error-window.png'});throw err}
 await context.close();
}
assert.equal(seen,16);
}finally{await browser.close()}
})();
