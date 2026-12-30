const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'];
const fs=require('fs'),assert=require('node:assert/strict'),key='buncho-ureshi-studio-v1';
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
 for(const mode of ['ime-water','ime-cancel-water','ordinary-ordinary','ordinary-water','water-ordinary','water-water','cancel','dispose','burst','reset-conflict',...Array(6).fill(['ordinary-ordinary','water-ordinary']).flat()]){
 const ctx=await browser.newContext({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const {world:w,selection}= (await import('./fixtures/studio-native-fixture.js')).nativeFixture();
 const errors=[];ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));ctx.setDefaultTimeout(6500);
 await ctx.route(/^https?:/,async r=>{
  const u=new URL(r.request().url()),p=u.pathname;
  if(u.hostname!=='synthetic.invalid')return r.abort();
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/studio.css"><main id="root"></main></html>'});
  if(p==='/brand/wordmark-04-transparent.webp')return r.fulfill({path:'public'+p});
  if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync('.'+p))return r.fulfill({path:'.'+p});
  return r.fulfill({status:404,body:''});
 });
 try{
 const [keeper,a,b]=await Promise.all([0,1,2].map(async()=>{let p=await ctx.newPage();await p.goto('https://synthetic.invalid/');return p}));
 const prior=await keeper.evaluate(async({key,w})=>{
  await new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('world');req.onsuccess=()=>{const tx=req.result.transaction('world','readwrite');tx.objectStore('world').add(w,'current');tx.oncomplete=ok;tx.onabort=fail;}});
  const st=await import('./src/studio.js'),state=st.makeStudioTemplate(0);state.title='元の絵';
  const raw=JSON.stringify(state);localStorage.setItem(key,raw);window.writes=[];
  window.addEventListener('storage',e=>{if(e.key===key)window.writes.push(e.newValue)});return raw;
 },{key,w});
 const raw=()=>keeper.evaluate(k=>localStorage.getItem(k),key);
 const kinds=mode.split('-');if(mode.startsWith('ime-')||['cancel','dispose'].includes(mode))kinds[0]='water';
 for(const [i,p] of [a,b].entries()){
  const water=kinds[i]==='water';
  await p.evaluate(async({water,selection})=>{
    const {mountStudio}=await import('./src/studio.js');
    window.disposeStudio=mountStudio(document.querySelector('#root'),{seed:water?{source:'game',event:'pair-water-card',selection}:undefined});
  },{water,selection});
  if(water)await p.locator('[data-studio="incoming-card"]').waitFor({state:'visible'});
 }
 await keeper.evaluate(k=>new Promise(ok=>{navigator.locks.request(k,()=>new Promise(done=>{window.releaseDraft=done;ok()}))}),key);
 const waitForQueue=n=>keeper.waitForFunction(async({key,n})=>(await navigator.locks.query()).pending.filter(l=>l.name===key).length>=n,{key,n});
 const act=async(p,i)=>{
   await p.bringToFront();
   if(kinds[i]==='water')await p.locator('[data-action="use-card"]').tap();
   else{
     await p.locator('[data-studio="title"]').fill(i?'あと':'さき');
     await p.locator('[data-action="title"]').tap();
   }
 };
 await act(a,0);await waitForQueue(1);
 const composition=type=>a.locator('[data-studio="title"]').evaluate((el,type)=>el.dispatchEvent(new CompositionEvent(type,{bubbles:true})),type);
 if(mode.startsWith('ime-')){
   await composition('compositionstart');
   if(mode==='ime-cancel-water')await composition('compositionend');
 }else if(mode==='cancel')await a.locator('[data-action="keep-work"]').tap();
 else if(mode==='dispose')await a.evaluate(()=>window.disposeStudio());
 else if(mode==='burst'){
   await act(a,1);await a.locator('[data-action="undo"]').tap();
 }else if(mode==='reset-conflict'){
   b.once('dialog',d=>d.accept());await b.locator('[data-action="reset"]').tap();
 }else await act(b,1);
 if(!mode.startsWith('ime-')&&!['cancel','dispose','burst'].includes(mode))await waitForQueue(2);
 assert.equal(await raw(),prior);
 await keeper.evaluate(()=>window.releaseDraft());
 await keeper.evaluate(k=>navigator.locks.request(k,()=>true),key);
 if(mode.startsWith('ime-')){
   await keeper.evaluate(k=>navigator.locks.request(k+'-intent',()=>true),key);
   assert.equal(await raw(),prior);
   assert.equal(await keeper.evaluate(()=>window.writes.length),0);
   assert.equal(await a.locator('[data-water-transcript]').count(),0);
   if(mode==='ime-water')await composition('compositionend');
   await act(a,0);await a.locator('[data-water-transcript]').waitFor({state:'visible'});
   await keeper.waitForFunction(()=>window.writes.length===1);
   assert.equal(JSON.parse(await raw()).background,4);
 }else if(mode==='cancel'||mode==='dispose')assert.equal(await raw(),prior);
 else{
   const count=mode==='burst'?3:1;
   await keeper.waitForFunction(n=>window.writes.length>=n,count);
   if(mode!=='burst'){
     console.log('sync',mode,await keeper.evaluate(()=>window.writes.map(r=>JSON.parse(r).title)),JSON.parse(await raw()).title);
     await b.waitForFunction(()=>/別の画面|作品か 日記/.test(document.querySelector('[data-studio="status"]').textContent));
     if(kinds[1]==='water')assert.equal(await b.locator('[data-water-transcript]').count(),0);
     else{
       assert.equal(await b.locator('[data-action="undo"]').isDisabled(),false);
       await b.screenshot({path:'water-tabs-'+mode+'.png'});
       await b.locator('[data-action="export"]').tap();
       await b.waitForFunction(()=>document.querySelector('[data-studio="export-preview"]').naturalWidth===1400);
     }
   }
   const result=JSON.parse(await raw());
   if(kinds[0]==='water')assert.equal(result.background,4);
   else assert.equal(result.title,'さき');
   assert.equal(await keeper.evaluate(()=>window.writes.length),count);
 }
 const saved=await keeper.evaluate(()=>new Promise((ok,fail)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onsuccess=()=>{const t=r.result.transaction('world').objectStore('world').get('current');t.onsuccess=()=>ok(t.result);t.onerror=fail}}));
 assert.deepEqual(saved,w);assert.deepEqual(errors,[]);console.log('TABS PASS',project,mode);
 }catch(e){console.log('keeper',await ctx.pages()[0].evaluate(()=>window.writes?.map(r=>JSON.parse(r)?.title)));console.log('TABS FAIL',project,mode);for(let p of ctx.pages())console.log((await p.locator('[data-studio="status"]').allTextContents()).join(' ').slice(0,120));throw e}
 finally{await ctx.close()}
 }
}finally{await browser.close()}
})()
