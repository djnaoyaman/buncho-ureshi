// C02-HISTORY01 full app/Studio native-history browser regression.
// Run from (or point at) the assembled isolated copy, AFTER integration.patch
// and history-return.patch. No network, real users, or real saves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
let engines;try{engines=require('@playwright/test')}catch{engines=require('playwright')}
const {chromium,webkit}=engines;
const repo=path.resolve(process.argv[2]||'.'),project=process.argv[3]||'chrome';
if(!['chrome','webkit'].includes(project))throw Error('choose chrome or webkit');
const host='https://synthetic.invalid',key='buncho-ureshi-studio-v1';
const html=`<!doctype html><html lang="ja"><meta charset="utf-8"><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="canonical"><link rel="manifest"><link rel="apple-touch-icon"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/studio.css">
<body><a class="skip-link"></a><header class="site-header"><a id="brand"></a><button id="menu-toggle"></button><nav id="menu" hidden><form id="site-search"><input id="global-query" name="query" type="search"></form></nav></header>
<div id="links"><a href="/studio/">工房</a> <a href="/help/">設定</a></div><main id="main" tabindex="-1"></main><footer class="site-footer"><div class="footer-bottom"></div></footer><div id="status"></div><script type="module" src="/src/app.js"></script></body></html>`;
(async()=>{
 const engine=project==='chrome'?chromium:webkit;
 const browser=await engine.launch(project==='chrome'?(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN,args:['--no-sandbox']}:{channel:'chrome'}):{});
 const modes=['input-return','burst-return','hash-return','hash-stay','queued-return','quota-return','delete-return','true-leave','ordinary-stay'];
 let pass=0,fail=0;
 try{
 for(const width of [320,390])for(const mode of modes){
  const ctx=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  ctx.setDefaultTimeout(8500);
  await ctx.route(/^https?:/,async r=>{
   const u=new URL(r.request().url()),p=u.pathname;
   if(u.origin!==host)return r.abort();
   if(p==='/keeper')return r.fulfill({contentType:'text/html',body:'<!doctype html><body>'});
   if(['/','/studio/','/help/'].includes(p))return r.fulfill({contentType:'text/html',body:html});
   if(p==='/brand/wordmark-04-transparent.webp')return r.fulfill({path:path.join(repo,'public',p.slice(1))});
   if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync(path.join(repo,p.slice(1))))return r.fulfill({path:path.join(repo,p.slice(1))});
   return r.fulfill({status:404,body:''});
  });
  const keeper=await ctx.newPage(),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  try{
   await keeper.goto(host+'/keeper');
   const original=await keeper.evaluate(async k=>{
    const {makeStudioTemplate,validateStudioState}=await import('/src/studio.js');
    const state=makeStudioTemplate(0);state.title='元の作品';if(!validateStudioState(state,[]))throw Error('bad fixture');
    const raw=JSON.stringify(state);localStorage.setItem(k,raw);localStorage.setItem('c-synthetic-unrelated','keep');return raw;
   },key);
   const title=p.locator('[data-studio="title"]'),dlg=p.locator('dialog[open]'),undo=p.locator('[data-action="undo"]');
   const enter=async()=>{await p.locator('#links a[href="/studio/"]').tap();await title.waitFor({state:'attached'})};
   const leave=async()=>{await p.locator('#links a[href="/help/"]').tap();await p.locator('#motion-toggle').waitFor({state:'attached'})};
   await p.goto(host+'/help/');await p.locator('#motion-toggle').waitFor({state:'attached'});
   // Distinct entries with an identical route exercise step matching on a burst.
   await enter();await leave();await enter();
   const identity=await p.evaluate(()=>{
    const input=document.querySelector('[data-studio="title"]'),canvas=document.querySelector('[data-studio="canvas"]');
    window.fixtureIdentity={input,canvas,events:0};
    addEventListener('popstate',()=>window.fixtureIdentity.events++);
    return {step:history.state.bunchoStep,length:history.length};
   });
   const raw=()=>keeper.evaluate(k=>localStorage.getItem(k),key);
   const travel=async(method,url)=>{
    const event=await p.evaluate(()=>window.fixtureIdentity.events);
    await p.evaluate(m=>history[m](),method);
    await p.waitForFunction(n=>window.fixtureIdentity.events>n,event);
    assert.equal(p.url(),host+url);
   };
   const back=url=>travel('back',url),forward=url=>travel('forward',url);
   const queued=mode==='queued-return'||mode==='delete-return';
   if(queued)await keeper.evaluate(k=>new Promise(ok=>navigator.locks.request(k,()=>new Promise(done=>{window.release=done;ok()}))),key);
   const phrase='庭で見たあわときび';
   await title.fill(phrase);
   if(mode==='quota-return')await p.evaluate(k=>{const put=Storage.prototype.setItem;Storage.prototype.setItem=function(n,v){if(n===k)throw new DOMException('quota','QuotaExceededError');return put.call(this,n,v)}},key);
   if(queued||mode==='quota-return'){
    await p.locator('[data-action="title"]').tap();
    if(queued)await keeper.waitForFunction(async k=>(await navigator.locks.query()).pending.some(x=>x.name===k),key);
    else await p.waitForFunction(()=>document.querySelector('[data-studio="status"]').textContent.includes('自動保存できません'));
   }
   const hash=mode.startsWith('hash-')?'#studio-materials':'';
   if(hash){await p.locator('.studio-steps a[href$="'+hash+'"]').tap();assert.equal(p.url(),host+'/studio/'+hash);}
   await back('/help/');await dlg.waitFor({state:'visible'});
   if(mode==='burst-return'){
    await back('/studio/');await dlg.waitFor({state:'visible'});
    assert.notEqual(await p.evaluate(()=>history.state.bunchoStep),identity.step);
    await forward('/help/');await dlg.waitFor({state:'visible'});
   }
   if(mode==='delete-return'){
    await keeper.evaluate(k=>localStorage.removeItem(k),key);
    await p.waitForFunction(k=>localStorage.getItem(k)===null,key);
   }
   if(mode==='true-leave'){
    await dlg.locator('[data-leave]').tap();await p.locator('#motion-toggle').waitFor({state:'attached'});
    assert.equal(await raw(),original);assert.equal(await title.count(),0);
   }else{
    if(mode.endsWith('-stay')){
     const event=await p.evaluate(()=>window.fixtureIdentity.events);
     await dlg.locator('[data-stay]').tap();
     await p.waitForFunction(n=>window.fixtureIdentity.events>n,event);
     assert.equal(p.url(),host+'/studio/'+hash);
    }else await forward('/studio/'+hash);
    const openAtReturn=await dlg.count();
    if(queued){
     await keeper.evaluate(()=>window.release());
     await keeper.evaluate(k=>navigator.locks.request(k,()=>true),key);
     await keeper.evaluate(k=>navigator.locks.request(k+'-intent',()=>true),key);
     if(mode==='queued-return')await keeper.waitForFunction(({key,phrase})=>JSON.parse(localStorage.getItem(key)).title===phrase,{key,phrase});
     else await p.waitForFunction(()=>/別の画面/.test(document.querySelector('[data-studio="status"]').textContent));
    }
    assert.equal(openAtReturn,0,'return must dismiss the obsolete exit dialog');
    assert.equal(await p.evaluate(()=>fixtureIdentity.input===document.querySelector('[data-studio="title"]')&&fixtureIdentity.canvas===document.querySelector('[data-studio="canvas"]')),true,'no remount even after save settles');
    assert.equal(await p.evaluate(()=>history.length),identity.length);assert.equal(await p.evaluate(()=>history.state.bunchoStep),identity.step);
    assert.equal(await title.inputValue(),phrase);
    if(queued||mode==='quota-return')assert(await undo.isEnabled(),'undo history is preserved');
    const shouldSave=mode==='queued-return';
    assert.equal(await raw(),mode==='delete-return'?null:shouldSave?JSON.stringify({...JSON.parse(original),title:phrase}):original);
    // The actual next departure still requires explicit consent for unconfirmed work.
    if(!shouldSave){await back('/help/');await dlg.waitFor({state:'visible'});}
   }
   assert.equal(await keeper.evaluate(()=>localStorage.getItem('c-synthetic-unrelated')),'keep');
   assert.deepEqual(errors,[]);console.log('PASS',project,width,mode);pass++;
  }catch(e){console.log('FAIL',project,width,mode,e.message.replace(/\s+/g,' ').slice(0,400));fail++}
  finally{await ctx.close()}
 }
 }finally{await browser.close()}
 console.log(JSON.stringify({project,pass,fail}));if(fail)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=2});
