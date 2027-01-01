const mode=process.argv[3],focus=mode==='water'?'water':'birds',key='buncho-ureshi-studio-v1',errors=[];
const project=process.argv[4],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'],fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
const width=+(process.argv[2]||320),context=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1}),page=await context.newPage();
const w=JSON.parse(fs.readFileSync('world.json'));
page.setDefaultTimeout(10000);
page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack.slice(0,400))});
await page.route(/^https?:/,async r=>{
 const url=new URL(r.request().url()),p=url.pathname;
 if(url.hostname!=='synthetic.invalid')return r.abort();
 if(p==='/studio/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><base href="/"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/studio.css"><main id="root"></main></html>'});
 if(p==='/brand/wordmark-04-transparent.webp'&&mode!=='missing-logo')return r.fulfill({path:'public'+p});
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
 const {stageStudioTransfer}=await import('./src/studio-transfer.js');
 await (await import('./src/game.js')).mountGame(document.querySelector('#root'),{goArt:seed=>{
   if(!stageStudioTransfer(sessionStorage,'/',seed))throw new Error('transfer failed');
   window.ready=true;
 }});
},w);
const save=()=>page.evaluate(()=>new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onsuccess=()=>{const r=req.result.transaction('world').objectStore('world').get('current');r.onsuccess=()=>ok(r.result);r.onerror=fail;};}));
const t=async s=>{const b=page.locator(s).first();await b.scrollIntoViewIfNeeded();await b.tap();};
try{
 if(await page.locator('.game-scene-controls-toggle').count()&&await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await t('.game-scene-controls-toggle');
 await t('#game-open-bird');await t('[data-game-panel="profile"]:visible');await t('[data-diary-bird="b1"][data-game-panel="diary"]');
 const before=await save();
 const prior=await page.evaluate(async({key,mode})=>{
   const st=await import('./src/studio.js'),state=st.makeStudioTemplate(0);
   state.title='前に えがいた 絵';
   if(mode==='layer'||mode==='restored')state.items.push({id:'synthetic-text',kind:'text',text:'元のことば',x:.5,y:.45,w:300,r:0,tint:0,color:'#739681'});
   if(!st.validateStudioState(state,[]))throw new Error('fixture');
   const raw=mode==='invalid'?'{':mode==='empty'?null:JSON.stringify(state);
   if(raw!==null)localStorage.setItem(key,raw);
   localStorage.setItem('buncho-ureshi-room-art-v1','do-not-touch');
   return raw;
 },{key,mode});
 const card='[data-water-diary-card="e3"]';
 await t(card+' > summary');
 const choices=page.locator(card+' [data-water-focus]');
 assert.equal(await choices.count(),2);
 assert.ok(await choices.evaluateAll(bs=>bs.every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth+1})));
 await t(card+' [data-water-focus="'+focus+'"]');
 await page.waitForFunction(()=>window.ready===true);
 assert.deepEqual(await save(),before);
 await page.goto('https://synthetic.invalid/studio/');
 await page.evaluate(async({key,focus})=>{
   const tr=await import('/src/studio-transfer.js'),s=tr.takeStudioTransfer(sessionStorage,'/');
   if(!s||s.selection.focus!==focus||s.selection.eventId!=='e3'||s.selection.subjectId!=='b1'||tr.takeStudioTransfer(sessionStorage,'/'))throw new Error('transfer mismatch');
   const {mountStudio}=await import('/src/studio.js');
   mountStudio(document.querySelector('#root'),{seed:s});
 },{key,focus});
 const box=page.locator('[data-studio="incoming-card"]'),raw=()=>page.evaluate(key=>localStorage.getItem(key),key);
 const status=page.locator('[data-studio="status"]');
 await box.waitFor({state:'visible'});
 assert.equal(await raw(),prior);
 if(mode==='layer'||mode==='restored'){
   const text=page.locator('[data-studio="text"]');
   await page.locator('[data-studio="layers"]').selectOption('synthetic-text');
   assert.equal(await text.inputValue(),'元のことば');
   if(mode==='restored'){
     // Browser form restoration can be silent. Preserve it and leave the offer available.
     await text.evaluate(el=>{el.value='まだ書いているよ'});
     await t('[data-action="use-card"]');
     await page.waitForFunction(()=>document.querySelector('[data-studio="status"]').textContent.includes('書きかけ'));
     assert.equal(await text.inputValue(),'まだ書いているよ');
     assert.equal(await raw(),prior);assert(await box.isVisible());
     assert.equal(await page.locator('[data-water-transcript]').count(),0);
     assert.deepEqual(await save(),before);
     // The same acknowledged layer value opens the normal card route again.
     await text.evaluate(el=>{el.value='元のことば'});
   }
 }
 if(mode==='conflict'){
   const other=await page.context().newPage();await other.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));await other.goto('https://synthetic.invalid/other');
   await other.evaluate(key=>localStorage.setItem(key,'other draft'),key);await other.close();await page.bringToFront();
 }
 if(mode==='stale')await page.evaluate(()=>new Promise((ok,fail)=>{
   const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onsuccess=()=>{
    const tx=req.result.transaction('world','readwrite'),store=tx.objectStore('world'),row=store.get('current');
    row.onsuccess=()=>{const w=row.result;w.revision++;store.put(w,'current')};tx.oncomplete=ok;tx.onabort=fail;
   }
 }));
 if(mode==='quota')await page.evaluate(key=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('synthetic','QuotaExceededError');return set.call(this,k,v)}},key);
 const beforeChoice=await save();
 await t(mode==='keep'?'[data-action="keep-work"]':'[data-action="use-card"]');
 await box.waitFor({state:'hidden'});
 const words=page.locator('[data-water-transcript]');
 if(['keep','conflict','stale'].includes(mode)){
   assert.equal(await raw(),mode==='conflict'?'other draft':prior);assert.equal(await words.count(),0);
   assert.equal(await page.locator('[data-action="undo"]').isDisabled(),true);
 }else{
   await words.waitFor({state:'visible'});
   assert.ok(await words.evaluate(e=>e.clientWidth>0&&e.scrollWidth<=e.clientWidth+1&&[...e.children].every(p=>parseFloat(getComputedStyle(p).fontSize)>=16)));
   if(['invalid','quota'].includes(mode)){
     assert.equal(await raw(),prior);
     assert.match(await status.innerText(),mode==='invalid'?/元の作品/:/自動保存できません/);
   }else{
     const next=JSON.parse(await raw());assert.equal(next.background,focus==='birds'?7:4);
     assert.equal(next.items.filter(i=>i.kind==='bird').length,2);assert.equal('selection' in next,false);
   }
   await page.locator('[data-studio="canvas"]').scrollIntoViewIfNeeded();
   await page.screenshot({path:'water-'+width+'-'+mode+'.png'});
   await t('[data-action="export"]');
   if(mode!=='missing-logo'){
     await page.locator('[data-studio="export-panel"]').waitFor({state:'visible'});
     const png=await page.evaluate(async()=>{
       const im=document.querySelector('[data-studio="export-preview"]');
       const href=document.querySelector('[data-studio="download"]').href;
       if(!href.startsWith('blob:')||im.src!==href)throw Error('unexpected preview');
       const data=new DataView(await (await fetch(href)).arrayBuffer());
       return [data.getUint32(0),data.getUint32(16),data.getUint32(20)];
     });
     assert.deepEqual(png,[0x89504e47,1400,1750]);
     await page.waitForFunction(()=>document.querySelector('[data-studio="export-preview"]').naturalWidth===1400&&document.querySelector('[data-studio="export-preview"]').naturalHeight===1750);
   }else{
     await page.waitForFunction(()=>!document.querySelector('[data-action="export"]').disabled);
     assert.ok(await page.locator('[data-studio="export-panel"]').isHidden());
   }
   const cardRaw=await raw();
   await t('[data-action="undo"]');assert.ok(await words.isHidden());
   await page.evaluate(k=>navigator.locks.request(k,()=>true),key);
   if(mode!=='empty'){
     const immediate=await raw();
     if(immediate!==prior)console.log('UNDO pending after inner-lock barrier',width,mode,project);
     await page.waitForFunction(({key,prior})=>localStorage.getItem(key)===prior,{key,prior},{timeout:5000});
     assert.equal(await raw(),prior);
   }
   if(mode==='missing-logo'){
     await t('[data-action="redo"]');await words.waitFor({state:'visible'});
     await page.waitForFunction(({key,cardRaw})=>localStorage.getItem(key)===cardRaw,{key,cardRaw},{timeout:5000});
     assert.equal(await raw(),cardRaw);
     await t('[data-action="undo"]');assert.ok(await words.isHidden());
     await page.waitForFunction(({key,prior})=>localStorage.getItem(key)===prior,{key,prior},{timeout:5000});
     assert.equal(await raw(),prior);
     await page.reload();
     await page.evaluate(async()=>{(await import('/src/studio.js')).mountStudio(document.querySelector('#root'))});
     assert.equal(await page.locator('[data-studio="title"]').inputValue(),JSON.parse(prior).title);
     assert.equal(await raw(),prior);
   }
 }
 assert.equal(await page.evaluate(()=>localStorage.getItem('buncho-ureshi-room-art-v1')),'do-not-touch');
 assert.deepEqual(await save(),beforeChoice);assert.deepEqual(errors,[]);
 console.log('WATER PASS',width,mode,project);
}catch(e){await page.screenshot({path:'error-water-'+width+'-'+mode+'.png'});console.log((await page.locator('body').innerText()).slice(0,320));throw e}
}finally{await browser.close()}
})()
