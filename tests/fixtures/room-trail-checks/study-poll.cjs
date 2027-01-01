const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'],fs=require('fs'),assert=require('node:assert/strict');
const {isDeepStrictEqual}=require('node:util');
// Only a complete authoritative previous save may appear before the expected
// commit. The gated timer eliminates unsolicited intermediate poll writes;
// the deliberate lagged observation below has its own exact expected save.
async function awaitExactStudyPollSave(readSave,previous,expected,timeoutMs=12000){
 const deadline=performance.now()+timeoutMs;
 let actual=await readSave();
 while(!isDeepStrictEqual(actual,expected)){
  assert.deepEqual(actual,previous,'unexpected intermediate study-poll save');
  if(performance.now()>=deadline)assert.deepEqual(actual,expected,'study-poll did not commit');
  await new Promise(resolve=>setTimeout(resolve,25));
  actual=await readSave();
 }
 assert.deepEqual(actual,expected);
}
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
const {createBird,createWorld,validateWorld,parseSave,serializeWorld}=await import('./src/engine.js');
const targets=JSON.parse(fs.readFileSync('targets.json'));
const files=fs.readdirSync('public/game-art/furniture').filter(x=>x.endsWith('.webp')&&Object.hasOwn(targets,x.split('-v')[0]));
for(const file of files)assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync('public/game-art/furniture/'+file)).digest('hex'),targets[file.split('-v')[0]]);
assert.equal(files.length,143);
const ids=(await import('./src/home-toy-discovery.js')).TOY_DISCOVERY_IDS;
assert.equal(ids.length,15);let seen=0;
for(const paused of [true,false])for(const width of [320,390])for(const mode of ['normal','missing'])for(const [index,id] of ids.slice(0,2).entries()){
 const errors=[],context=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1}),page=await context.newPage();
 const w=(await import('./tests/fixtures/color-play.js')).colorPlayWorld();
 w.paused=paused;
 const young=createBird(w,{stage:'juvenile',color:'silver',name:w.birds[0].name,home:'resident'});
 for(const b of [w.birds[0],young]){b.needs.energy=90;b.needs.food=90;b.action={kind:'rest',target:null,startedTick:w.tick};}
 w.decor.lifetimePoints=480;
 const adult=w.birds[0];
 adult.preference='静かな枝';adult.personality={caution:90,curiosity:40,sociability:35};
 young.preference='探検';young.personality={caution:20,curiosity:85,sociability:40};
 const [slot,color,tier]=id.split('-');
 if(!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot,color,tier});
 w.decor.equipped.toy=id;
 const quiet=(index%2===0)===(width===320);
 if(!quiet){adult.preference='探検';adult.personality={caution:20,curiosity:85,sociability:40};}
 validateWorld(w);assert.deepEqual(parseSave(serializeWorld(w)),w);
page.setDefaultTimeout(12000);

page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack.slice(0,400))});
await page.route('**/*',async r=>{
 const url=new URL(r.request().url()),p=url.pathname;
 if(url.hostname!=='synthetic.invalid')return r.abort();
 if((mode==='missing'||mode==='furniture'&&p.startsWith('/game-art/furniture/'))&&p.endsWith('.webp'))return r.fulfill({status:404,body:''});
 if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><base href="/"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/game.css"><body data-world="buncho" data-game-intro="done"><header class="site-header"><a id="brand"></a><button id="menu-toggle"></button><nav id="menu" hidden></nav></header><header class="game-world-title" data-game-title-slot></header><main class="game-app" id="root"></main><footer class="site-footer"></footer></body></html>'});
 if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync('.'+p))return r.fulfill({path:'.'+p});
 if(/^\/game-art\/(?:[\w-]+\/)*[\w.-]+\.(png|webp|svg|jpg)$/.test(p)&&fs.existsSync('public'+p))return r.fulfill({path:'public'+p});
 if(/\.js$/.test(p))console.error('MISSING',p);
 return r.fulfill({status:404,body:''});
});
await page.clock.setFixedTime(new Date(w.lastUpdated));
await page.addInitScript(now=>{
 Date.now=()=>now;Math.random=()=>.99;
 localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
 // Like ladder-poll, gate only the real registered 3s game poll.  Otherwise
 // a prior interval can capture observedAt=18s, then advance at our new
 // fixed Date.now=21s before the explicit BroadcastChannel has run.
 const original=globalThis.setInterval.bind(globalThis),clock={registered:0,runs:0,next:null};
 window.studyPollClock=clock;
 globalThis.setInterval=(callback,delay,...args)=>{
  if(delay!==3000||callback.name!=='poll')return original(callback,delay,...args);
  clock.registered++;
  clock.manual=async(observedAt,processedAt)=>{
   Date.now=()=>observedAt;
   const pending=callback(...args); // the real poll captures observedAt before native IDB
   Date.now=()=>processedAt;
   await pending;
   clock.runs++;
  };
  clock.scheduled=instant=>new Promise((resolve,reject)=>{
   if(clock.next){reject(new Error('study poll already scheduled'));return;}
   clock.next={instant,resolve,reject};
  });
  return original(()=>{
   const next=clock.next;if(!next)return;clock.next=null;
   clock.manual(next.instant,next.instant).then(next.resolve,next.reject);
  },delay);
 };
},w.lastUpdated);
await page.goto('https://synthetic.invalid/');
await page.evaluate(async w=>{
 await new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('world');req.onsuccess=()=>{const tx=req.result.transaction('world','readwrite');tx.objectStore('world').add(w,'current');tx.oncomplete=ok;tx.onabort=fail;}});
 (await import('./src/game-chrome.js')).createWorldChrome(document).set(true);
 await (await import('./src/game.js')).mountGame(document.querySelector('#root'));
},w);
const save=()=>page.evaluate(()=>new Promise((ok,fail)=>{
 const req=indexedDB.open('buncho-ureshi-garden-v1',1);
 req.onerror=()=>fail(req.error);
 req.onsuccess=()=>{
  const db=req.result,tx=db.transaction('world','readonly'),r=tx.objectStore('world').get('current');let actual;
  r.onsuccess=()=>{actual=r.result;};
  tx.oncomplete=()=>{db.close();ok(actual);};
  tx.onabort=()=>{db.close();fail(tx.error??new Error('study readonly transaction aborted'));};
 };
}));

 await page.waitForSelector('.game-scene-controls-toggle');


 const t=async s=>{const q=page.locator(s).first();await q.scrollIntoViewIfNeeded();await q.tap()};
 try{
 await t('.game-scene-controls-toggle');await t('#game-open-bird');
 const talk='.game-bird-sheet[open] .game-sheet-talk';
 if(!await page.locator(talk).evaluate(d=>d.open))await t(talk+' > summary');
 const controls='[data-toy-study]';
 const clickStudy=async a=>{
   const old=await page.locator(controls).elementHandle();
   await t('[data-study-action="'+a+'"]');
   await page.waitForFunction(n=>!n.isConnected,old);
 };
 const target=(await import('./src/home-toy-discovery-targets.js')).TOY_DISCOVERY_TARGETS[id];
 const ready=async()=>{
  await page.locator(controls+'[data-decoded="'+(mode==='normal'?'yes':'no')+'"]').waitFor();
  assert.equal(await page.locator(controls).count(),1);
  assert(await page.locator(controls+' button').evaluateAll(bs=>bs.length>0&&bs.every(b=>b.getBoundingClientRect().height>=43.99&&b.getBoundingClientRect().right<=innerWidth+.1&&b.getBoundingClientRect().left>=-.1)));
 };
 const part=async i=>{
  await ready();
  const p=target.parts[i],line=await page.locator('[data-study-line]').innerText();
  assert(line.includes(mode==='normal'?p.observation:p.fallback),line);
  assert.equal(await page.locator('[data-study-ring]').isVisible(),mode==='normal');
  assert.equal(await page.locator('[data-study-photo]').isVisible(),mode==='normal');
  const [l,r,x,y,z,g]=await page.locator(controls).evaluate(box=>{
   const rect=k=>box.querySelector(k).getBoundingClientRect(),pic=rect('img[data-study-photo]'),actor=rect('[data-study-actor]'),ring=rect('[data-study-ring]');
   return [actor.right<=pic.left,actor.left>=pic.right,(ring.x+ring.width/2-pic.x)/pic.width,(ring.y+ring.height/2-pic.y)/pic.height,actor.bottom-rect('[data-study-actor]').top,actor.bottom-rect('div>span').top]
  });
  assert(l||r);assert(z>0&&g>=-1&&g<19);
  if(mode==='normal'){assert(Math.abs(x-p.focus[0])<.01);assert(Math.abs(y-p.focus[1])<.01)}
  if(mode==='missing'){
    await page.locator('[data-study-name]').waitFor();
    assert.equal(await page.locator('[data-study-name]').textContent(),adult.name);
    assert(await page.locator('[data-study-label]').isVisible());
  }
  if(index===0&&i===0)await page.locator(controls).screenshot({path:'study-'+width+'-'+mode+'.png'});
 };
 const {advanceObservedWorld}=await import('./src/away-session.js');
 const {syncCollectionEndings}=await import('./src/collection-endings.js');
 let expectedSave=structuredClone(w);
 assert.equal(await page.evaluate(()=>window.studyPollClock.registered),1,'real game poll must register its 3s interval');
 async function tick(seconds,{observedSeconds=seconds,via='broadcast',expectRefresh=true,expectAdvance=true}={}){
   const instant=w.lastUpdated+seconds*1000,observedAt=w.lastUpdated+observedSeconds*1000;
   const previous=structuredClone(expectedSave),revision=expectedSave.revision;
   advanceObservedWorld(expectedSave,instant,{observedAt,active:true});
   syncCollectionEndings(expectedSave);
   if(expectAdvance)assert(expectedSave.revision>revision);
   assert(!isDeepStrictEqual(previous,expectedSave),'a no-op poll cannot prove a commit');
   const old=await page.locator('[data-home-furniture-key]').elementHandle();
   try{
     if(via==='broadcast'){
       // Retain the original real BroadcastChannel refresh path. The native
       // readonly transaction may see the entire previous save until commit.
       await page.evaluate(instant=>{
         Date.now=()=>instant;
         const channel=new BroadcastChannel('buncho-garden-updates');channel.postMessage('refresh');channel.close();
       },instant);
     }else{
       const count=await page.evaluate(()=>window.studyPollClock.runs);
       await page.evaluate(({observedAt,instant,via})=>via==='interval'
         ?window.studyPollClock.scheduled(instant)
         :window.studyPollClock.manual(observedAt,instant),{observedAt,instant,via});
       assert.equal(await page.evaluate(()=>window.studyPollClock.runs),count+1);
     }
     // A new DOM can reflect an earlier tap or image callback. Require a
     // full exact save, including during waits. A manual/interval callback
     // has completed, so even the complete previous save is a failure there.
     if(via==='broadcast')await awaitExactStudyPollSave(save,previous,expectedSave);
     else assert.deepEqual(await save(),expectedSave);
     if(expectRefresh)await page.waitForFunction(n=>!n.isConnected,old);
     const actual=await save();
     assert.equal(actual.away.seenAt,observedAt);
     assert.equal(actual.lastUpdated,expectedSave.lastUpdated);
     assert.deepEqual(actual,expectedSave);
   }finally{await old.dispose();}
 }
 await clickStudy('open');await ready();
 await clickStudy('bird-choice');await part(quiet?1:0);
 const first=await page.locator('[data-study-line]').innerText();
 for(const seconds of [3,6,9,12,15]){
   await tick(seconds);await ready();
   assert.equal(await page.locator('[data-study-line]').innerText(),first);
 }
 // In the first (quiet) case retain all original broadcast ticks and
 // additionally reproduce 18s observation -> 21s processing, then verify
 // the next real 3s interval transaction changes seenAt from 18s to 21s.
 // The entire world must equal the authoritative lagged and recovered
 // oracles; callback invocation alone is not sufficient.
 if(seen===0){
   assert(quiet);
   await tick(18);await ready();assert.equal(await page.locator('[data-study-line]').innerText(),first);
   await tick(21,{observedSeconds:18,via:'manual'});
   await ready();assert.equal(await page.locator('[data-study-line]').innerText(),first);
   const lagged=structuredClone(await save());
   assert.equal(lagged.away.seenAt,w.lastUpdated+18000);
   assert.equal(lagged.lastUpdated,w.lastUpdated+21000);
   await tick(21,{via:'interval',expectRefresh:false,expectAdvance:false});
   const recovered=await save();
   assert.equal(recovered.away.seenAt,w.lastUpdated+21000);
   assert(!isDeepStrictEqual(recovered,lagged));
   await ready();assert.equal(await page.locator('[data-study-line]').innerText(),first);
 }
 await clickStudy(quiet?'part-1':'part-2');await part(quiet?0:1);
 await clickStudy('close');
 if(!quiet){
    await t('[data-home-furniture-action="open"]');
    await t('[data-home-furniture-item="'+id+'"]');
    await tick(18);
    assert.equal(await page.locator('[data-home-furniture-item="'+id+'"]').getAttribute('aria-pressed'),'true');
    await t('[data-home-furniture-item="'+w.decor.equipped.bath+'"]');
    await tick(21);
    await page.locator('[data-home-furniture-result="toy"] [data-toy-study="furniture"]').waitFor();
    await clickStudy('open');await ready();await clickStudy('part-2');await part(1);
    await tick(24);await part(1);await clickStudy('close');
 }
 assert.deepEqual(await save(),expectedSave);assert.deepEqual(errors,[]);
 seen++;console.log('POLL PASS',paused,width,mode,id,quiet);
 }catch(err){console.log(width,mode,index,errors,await page.locator('body').innerText().then(s=>s.slice(-330)));await page.screenshot({path:'error-poll.png'});throw err}
 await context.close();
}
assert.equal(seen,16);
}finally{await browser.close()}
})();
