const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'],fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
const {createBird,createWorld,validateWorld,parseSave,serializeWorld}=await import('./src/engine.js');
const targets=JSON.parse(fs.readFileSync('targets.json'));
const files=fs.readdirSync('public/game-art/furniture').filter(x=>x.endsWith('.webp')&&Object.hasOwn(targets,x.split('-v')[0]));
for(const file of files)assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync('public/game-art/furniture/'+file)).digest('hex'),targets[file.split('-v')[0]]);
assert.equal(files.length,143);
const ids=(await import('./src/home-swing-invitation.js')).SWING_INVITATION_IDS;
assert.equal(ids.length,7);let seen=0;
for(const width of [320,390])for(const mode of ['normal','furniture','missing'])for(const [index,id] of ids.entries()){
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
 await t('[data-home-swing-action="ask"]');
 const box='[data-home-swing] ',pivot=box+'[data-swing-pivot]',branch=box+'[data-swing-wait]';
 const stage=async key=>{
   await page.locator(box+'[data-swing-turn-stage="'+key+'"]').waitFor({state:'visible'});
   assert.equal(await page.locator(box+'[data-swing-act]').count(),0);
   assert.equal(await page.locator(pivot).getAttribute('data-swing-pivot'),'0');
   assert(await page.locator(box+'button').evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=43.99&&b.getBoundingClientRect().right<=innerWidth+.1)));
 };
 const act=key=>t(box+'[data-swing-turn-action="'+key+'"]');
 const resume=async()=>{
   await page.waitForFunction(()=>document.activeElement?.matches('[data-home-swing-action="ask"]'));
   await page.keyboard.press('Enter');await stage('offer');await who(pivot,null);
   await act('close');await page.waitForFunction(()=>document.activeElement?.matches('[data-home-swing-action="ask"]'));
 };
 const who=async(pos,bird)=>assert.deepEqual(await page.locator(pos+' [data-swing-bird]').evaluateAll(es=>es.map(x=>x.dataset.swingBird)),bird?[bird.id]:[]);
 const open=async()=>{await t('[data-home-swing-action="ask"]');await stage('offer');};
 await stage('offer');assert.equal(await page.locator('[data-home-swing-action="open"]').count(),0);await who(pivot,null);await who(branch,adult);
 await act('invite');await stage('finish');await who(branch,adult);await act('close');await resume();
 await open();await act('gentle');await stage('gentle');await act('rest');await stage('finish');await act('close');
 await open();await act('gentle');await stage('gentle');await act('wait');await stage('boarded');await who(pivot,adult);await who(branch,young);
 const asset=page.locator(pivot+' [data-photo-image]');
 const expected=['arch-swing-v2','lantern-swing-v6','sunset-swing-v6','wicker-swing-v6','berry-swing-v6','swing-cream-cozy-v9','swing-aqua-cozy-v9'][index];
 await page.locator(pivot+' [data-photo-image="'+(mode==='normal'?'ready':'failed')+'"]').waitFor({state:'attached'});
 assert((await asset.getAttribute('href')).endsWith('/'+expected+'.webp'));
 assert.equal(await asset.evaluate(el=>el.previousElementSibling.getAttribute('display')),mode==='normal'?'none':'inline');
 assert.equal(await page.locator(pivot+' [data-swing-bird]').evaluate(el=>el.parentElement.style.top),mode==='normal'&&index===5?'69%':'73%');
 const actors=page.locator(box+'[data-swing-bird]');
 assert.equal(await actors.count(),2);
 for(const actor of await actors.all()){
   const badge=actor.locator('[data-swing-label]');
   if(mode==='missing'){
     await badge.waitFor({state:'visible'});
     assert.equal(await badge.innerText(),adult.name);
     assert.equal(await actor.locator('.game-sprite').isVisible(),false);
   }else{
     await actor.locator('img').evaluate(async img=>{await img.decode();if(!img.naturalWidth)throw Error('missing actor')});
     assert(await actor.locator('.game-sprite').isVisible());assert(!await badge.isVisible());
   }
 }
 if(index===5)await page.locator(box+'[data-room-scene]').first().screenshot({path:'swing-gentle-'+width+'-'+mode+'.png'});
 await act('rock');await page.locator(box+'[data-swing-act="stop"]').waitFor();await who(pivot,adult);
 await t(box+'[data-swing-act="stop"]');await t(box+'[data-swing-act="swap"]');
 await stage('offer');await who(branch,young);await who(pivot,adult);
 await act('invite');await stage('boarded');await who(pivot,young);await who(branch,adult);
 await act('rock');await page.locator(box+'[data-swing-act="stop"]').waitFor();await who(pivot,young);
 await t(box+'[data-swing-act="stop"]');await t(box+'[data-swing-act="swap"]');
 await stage('offer');await who(branch,adult);await act('watch');await stage('finish');
 await act('close');await resume();await open();await stage('offer');
 assert.deepEqual(await save(),w);assert.deepEqual(errors,[]);
 if(index===0){
   const other=await page.context().newPage();await other.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<body>test</body>'}));
   await other.goto('https://synthetic.invalid/other');
   await other.evaluate(async()=>new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onsuccess=()=>{
     const tx=req.result.transaction('world','readwrite'),s=tx.objectStore('world'),r=s.get('current');
     r.onsuccess=()=>{const next=r.result;next.revision++;s.put(next,'current')};tx.oncomplete=ok;tx.onabort=fail;
   }}));
   await act('gentle');await page.locator(box+'[data-swing-turn-stage]').waitFor({state:'detached'});
   assert.equal(await page.locator(box+'[data-swing-act]').count(),0);
   assert.deepEqual(await save(),{...w,revision:w.revision+1});await other.close();
 }
 seen++;console.log('INVITATION PASS',width,mode,id);
 }catch(err){console.log(width,mode,index,errors,await page.locator('body').innerText().then(s=>s.slice(-130)));await page.screenshot({path:'swing-err.png'});throw err}
 await context.close();
}
assert.equal(seen,42);
}finally{await browser.close()}
})();
