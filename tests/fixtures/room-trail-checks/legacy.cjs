const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'];
const fs=require('fs'),assert=require('node:assert/strict'),key='buncho-ureshi-studio-v1';
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
 for(const mode of ['ordinary-legacy','water-legacy','ordinary-remove','water-remove','ordinary-exit','water-exit','ordinary-openexit','water-openexit']){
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
 const op=kinds[1];
 const before=op==='remove'?null:op==='legacy'?JSON.stringify({...JSON.parse(prior),title:'別の画面に残した絵'}):prior;
 if(op==='exit'||op==='openexit'){
   if(op==='openexit')await a.reload();
   else await a.close();
 }else{
   await b.evaluate(({k,value})=>{if(value===null)localStorage.removeItem(k);else localStorage.setItem(k,value)},{k:key,value:before});
   await keeper.waitForFunction(()=>window.writes.length===1);
 }
 await keeper.evaluate(()=>window.releaseDraft());
 await keeper.evaluate(k=>navigator.locks.request(k,()=>true),key);
 await keeper.evaluate(k=>navigator.locks.request(k+'-intent',()=>true),key);
 if(op==='remove'||op==='legacy'){
   await a.waitForFunction(()=>/別の画面|作品か 日記/.test(document.querySelector('[data-studio="status"]').textContent));
   if(kinds[0]==='water')assert.equal(await a.locator('[data-water-transcript]').count(),0);
   else{
     assert.equal(await a.locator('[data-action="undo"]').isDisabled(),false);
     await a.locator('[data-action="export"]').tap();
     await a.waitForFunction(()=>document.querySelector('[data-studio="export-preview"]').naturalWidth===1400);
   }
 }
 assert.equal(await raw(),before);
 assert.equal(await keeper.evaluate(()=>window.writes.length),op==='remove'||op==='legacy'?1:0);
 const saved=await keeper.evaluate(()=>new Promise((ok,fail)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onsuccess=()=>{const t=r.result.transaction('world').objectStore('world').get('current');t.onsuccess=()=>ok(t.result);t.onerror=fail}}));
 assert.deepEqual(saved,w);assert.deepEqual(errors,[]);console.log('TABS PASS',project,mode);
 }catch(e){console.log('keeper',await ctx.pages()[0].evaluate(()=>window.writes?.map(r=>JSON.parse(r)?.title)));console.log('TABS FAIL',project,mode);for(let p of ctx.pages())console.log((await p.locator('[data-studio="status"]').allTextContents()).join(' ').slice(0,120));throw e}
 finally{await ctx.close()}
 }
}finally{await browser.close()}
})()
