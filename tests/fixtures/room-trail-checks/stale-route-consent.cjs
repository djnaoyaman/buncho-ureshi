// C02-HISTORY02: actual app/Studio in a synthetic origin, with an intentionally
// withheld popstate delivery. This is a fault-injection check, not an assertion
// that real Chrome/WebKit naturally exhibit the forced event ordering.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
let engines;try{engines=require('@playwright/test')}catch{engines=require('playwright')}
const repo=path.resolve(process.argv[2]||'.'),project=process.argv[3]||'chrome';
if(!['chrome','webkit'].includes(project))throw Error('choose chrome or webkit');
const host='https://synthetic.invalid',key='buncho-ureshi-studio-v1';
const html=`<!doctype html><html lang="ja"><meta charset="utf-8"><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="canonical"><link rel="manifest"><link rel="apple-touch-icon"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/studio.css">
<body><a class="skip-link"></a><header class="site-header"><a id="brand"></a><button id="menu-toggle"></button><nav id="menu" hidden><form id="site-search"><input id="global-query" name="query" type="search"></form></nav></header>
<div id="links"><a href="/studio/">工房</a> <a href="/help/">設定</a></div><main id="main" tabindex="-1"></main><footer class="site-footer"><div class="footer-bottom"></div></footer><div id="status"></div><script type="module" src="/src/app.js"></script></body></html>`;
(async()=>{
 const engine=project==='chrome'?engines.chromium:engines.webkit;
 const browser=await engine.launch(project==='chrome'?(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN,args:['--no-sandbox']}:{channel:'chrome'}):{});
 let pass=0,fail=0;
 try{for(const width of [320,390])for(const mode of ['title','text','save','quota','delete','changed']){
  const ctx=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  ctx.setDefaultTimeout(8500);
  // Register ahead of the app so that the actual browser updates URL/history,
  // but the app does not yet receive the corresponding popstate.
  await ctx.addInitScript(()=>{window.historyFault={hold:false,event:null};
   window.addEventListener('popstate',e=>{
    if(!window.historyFault.hold)return;
    window.historyFault.event={state:e.state};
    e.stopImmediatePropagation();
   },true);
  });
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
    const st=await import('/src/studio.js'),s=st.makeStudioTemplate(0);s.title='元の作品';
    if(!st.validateStudioState(s,[]))throw Error('bad fixture');
    const raw=JSON.stringify(s);localStorage.setItem(k,raw);localStorage.setItem('c-synthetic-unrelated','keep');return raw;
   },key);
   const raw=()=>keeper.evaluate(k=>localStorage.getItem(k),key);
   const title=p.locator('[data-studio="title"]'),text=p.locator('[data-studio="text"]'),dlg=p.locator('dialog[open]'),undo=p.locator('[data-action="undo"]');
   await p.goto(host+'/help/');await p.locator('#motion-toggle').waitFor({state:'attached'});
   await p.locator('#links a[href="/studio/"]').tap();await title.waitFor({state:'attached'});
   await p.evaluate(()=>{window.fixtureIdentity={title:document.querySelector('[data-studio="title"]'),canvas:document.querySelector('[data-studio="canvas"]')}}); 
   const queued=!['title','text'].includes(mode),phrase='庭で見たあわときび',other=JSON.stringify({...JSON.parse(original),title:'別の絵'});
   if(queued){
    await keeper.evaluate(k=>new Promise(ok=>navigator.locks.request(k,()=>new Promise(done=>{window.release=done;ok()}))),key);
    if(mode==='quota')await p.evaluate(k=>{const put=Storage.prototype.setItem;Storage.prototype.setItem=function(n,v){if(n===k)throw new DOMException('quota','QuotaExceededError');return put.call(this,n,v)}},key);
    await title.fill(phrase);await p.locator('[data-action="title"]').tap();
    await keeper.waitForFunction(async k=>(await navigator.locks.query()).pending.some(x=>x.name===k),key);
   }else await (mode==='title'?title:text).fill(phrase);
   await p.evaluate(()=>history.back());await dlg.waitFor({state:'visible'});assert.equal(p.url(),host+'/help/');
   if(mode==='delete'||mode==='changed'){
    await keeper.evaluate(({key,mode,other})=>mode==='delete'?localStorage.removeItem(key):localStorage.setItem(key,other),{key,mode,other});
    await p.waitForFunction(({key,mode,other})=>localStorage.getItem(key)===(mode==='delete'?null:other),{key,mode,other});
   }
   await p.evaluate(()=>{historyFault.hold=true;history.forward()});
   await p.waitForFunction(()=>historyFault.event!==null);assert.equal(p.url(),host+'/studio/');
   // A delayed click on the now-obsolete dialog must have no authority.
   await dlg.locator('[data-leave]').tap();
   assert.equal(await p.evaluate(()=>!dispatchEvent(new Event('beforeunload',{cancelable:true}))),true,'stale consent removed the existing unload guard');
   await p.evaluate(()=>{const stored=historyFault.event;historyFault.hold=false;historyFault.event=null;dispatchEvent(new PopStateEvent('popstate',stored))});
   assert.equal(await dlg.count(),0);
   assert.equal(await p.evaluate(()=>fixtureIdentity.title===document.querySelector('[data-studio="title"]')&&fixtureIdentity.canvas===document.querySelector('[data-studio="canvas"]')),true);
   if(queued){
    await keeper.evaluate(()=>window.release());
    await keeper.evaluate(k=>navigator.locks.request(k,()=>true),key);
    await keeper.evaluate(k=>navigator.locks.request(k+'-intent',()=>true),key);
    if(mode==='save')await keeper.waitForFunction(({key,phrase})=>JSON.parse(localStorage.getItem(key)).title===phrase,{key,phrase});
    else await p.waitForFunction(()=>/別の画面|自動保存できません/.test(document.querySelector('[data-studio="status"]').textContent));
    assert(await undo.isEnabled());
   }
   assert.equal(await (mode==='text'?text:title).inputValue(),phrase);
   assert.equal(await raw(),mode==='save'?JSON.stringify({...JSON.parse(original),title:phrase}):mode==='delete'?null:mode==='changed'?other:original);
   if(mode!=='save'){await p.evaluate(()=>history.back());await dlg.waitFor({state:'visible'});}
   assert.equal(await keeper.evaluate(()=>localStorage.getItem('c-synthetic-unrelated')),'keep');
   assert.deepEqual(errors,[]);console.log('PASS',project,width,mode);pass++;
  }catch(e){console.log('FAIL',project,width,mode,e.message.replace(/\s+/g,' ').slice(0,400));fail++}
  finally{await ctx.close()}
 }}finally{await browser.close()}
 console.log(JSON.stringify({project,pass,fail}));if(fail)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=2});
