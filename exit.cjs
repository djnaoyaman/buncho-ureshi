const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'];
const fs=require('fs'),assert=require('node:assert/strict'),key='buncho-ureshi-studio-v1',site='https://synthetic.invalid';
const html=`<!doctype html><html lang="ja"><meta charset="utf-8"><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="canonical"><link rel="manifest"><link rel="apple-touch-icon"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/studio.css">
<body><a class="skip-link"></a><header class="site-header"><a id="brand"></a><button id="menu-toggle"></button><nav id="menu" hidden><form id="site-search"><input id="global-query" name="query" type="search"></form></nav></header>
<div id="links"><a href="/studio/">工房</a> <a href="/help/">設定</a></div><main id="main" tabindex="-1"></main><footer class="site-footer"><div class="footer-bottom"></div></footer><div id="status"></div><script type="module" src="/src/app.js"></script></body></html>`;
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
let seen=0;
try{
for(const width of [320,390])for(const mode of ['search','png','forward','tap','back','cancel','legacy','quota','burst','discard','input','game']){
 const ctx=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const errors=[];ctx.setDefaultTimeout(8500);
 await ctx.route('**/*',async r=>{
  const u=new URL(r.request().url()),p=u.pathname;
  if(u.origin!==site)return r.abort();
  if(p==='/keeper')return r.fulfill({contentType:'text/html',body:'<!doctype html><body>'});
  if(p==='/game/')return r.fulfill({contentType:'text/html',body:'<!doctype html><body>Game route'});
  if(['/', '/studio/','/help/'].includes(p))return r.fulfill({contentType:'text/html',body:html});
  if(p==='/brand/wordmark-04-transparent.webp')return r.fulfill({path:'public'+p});
  if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync('.'+p))return r.fulfill({path:'.'+p});
  if(/\.js$/.test(p))console.log('MISSING',p);
  return r.fulfill({status:404,body:''});
 });
 const keeper=await ctx.newPage(),p=await ctx.newPage();
 p.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack?.slice(0,320))});
 try{
 await keeper.goto(site+'/keeper');
 const prior=await keeper.evaluate(async key=>{
  const st=await import('/src/studio.js'),state=st.makeStudioTemplate(0);state.title='元の絵';
  const raw=JSON.stringify(state);localStorage.setItem(key,raw);window.writes=[];
  window.addEventListener('storage',e=>{if(e.key===key)window.writes.push(e.newValue)});return raw;
 },key);
 const raw=()=>keeper.evaluate(k=>localStorage.getItem(k),key);
 const title=p.locator('[data-studio="title"]'),dlg=p.locator('dialog[open]'),undo=p.locator('[data-action="undo"]');
 const act=async text=>{await title.fill(text);await p.locator('[data-action="title"]').tap()};
 const leave=()=>p.locator('#links a[href="/help/"]').tap();
 const prompt=()=>p.evaluate(()=>!dispatchEvent(new Event('beforeunload',{cancelable:true})));
 await p.goto(site+'/help/');await p.locator('#motion-toggle').waitFor({state:'attached'});
 await p.locator('#links a[href="/studio/"]').tap();await title.waitFor({state:'attached'});
 assert.equal(await title.inputValue(),'元の絵');assert(!await prompt());
 if(mode==='forward'){await leave();await p.goBack();await title.waitFor({state:'attached'})}
 const historyLength=await p.evaluate(()=>history.length);
 if(mode==='quota'||mode==='png')await p.evaluate(k=>{const put=Storage.prototype.setItem;Storage.prototype.setItem=function(n,v){if(n===k)throw new DOMException('quota','QuotaExceededError');return put.call(this,n,v)}},key);
 await keeper.evaluate(k=>new Promise(ok=>{navigator.locks.request(k,()=>new Promise(done=>{window.releaseDraft=done;ok()}))}),key);
 if(mode==='input')await title.fill('書きかけ');
 else{
  await act('きびとあわ');
  await keeper.waitForFunction(async key=>(await navigator.locks.query()).pending.some(l=>l.name===key),key);
  if(mode==='burst'){await act('二枚目');await undo.tap()}
 }
 assert(await prompt());
 if(mode==='back'||mode==='cancel')await p.evaluate(()=>history.back());
 else if(mode==='forward')await p.evaluate(()=>history.forward());
 else if(mode==='search')await p.evaluate(()=>{document.querySelector('#global-query').value='文鳥';document.querySelector('#site-search').requestSubmit()});
 else if(mode==='game')await p.locator('.studio-page-heading a').tap();
 else await leave();
 await dlg.waitFor({state:'visible'});assert.equal(await raw(),prior);
 const alt=JSON.stringify({...JSON.parse(prior),title:'もう一枚'});
 if(mode==='legacy'){
   await keeper.evaluate(({key,alt})=>localStorage.setItem(key,alt),{key,alt});
   await p.waitForFunction(({key,alt})=>localStorage.getItem(key)===alt,{key,alt});
 }
 if(mode==='cancel'||mode==='input'){
  await dlg.locator('[data-stay]').tap();await p.waitForURL(site+'/studio/');
  assert.equal(await p.evaluate(()=>history.length),historyLength);
  assert.equal(await title.inputValue(),mode==='input'?'書きかけ':'きびとあわ');
 }
 if(mode==='discard'){await dlg.locator('[data-leave]').tap();await p.locator('#motion-toggle').waitFor({state:'attached'})}
 await keeper.evaluate(()=>window.releaseDraft());
 if(['quota','legacy','png'].includes(mode)){
  await dlg.locator('[data-png]').waitFor({state:'visible'});
  assert.equal(await raw(),mode==='legacy'?alt:prior);
  if(mode==='png'){
    await dlg.locator('[data-png]').tap();await p.locator('[data-studio="export-panel"]').waitFor({state:'visible'});
    assert(await prompt());
  }else await dlg.locator('[data-stay]').tap();
  assert.equal(await title.inputValue(),'きびとあわ');assert(await undo.isEnabled());
  await undo.tap();assert.equal(await title.inputValue(),'元の絵');
 }else if(mode==='discard'||mode==='input'){assert.equal(await raw(),prior);assert.deepEqual(await keeper.evaluate(()=>writes),[])}
 else{
  await keeper.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).title==='きびとあわ',key);
  if(mode==='game')await p.waitForURL(site+'/game/');
  else if(mode==='search')await p.waitForURL(/\?q=/);
  else if(mode==='cancel'){assert(await undo.isEnabled());await p.waitForFunction(()=>!document.querySelector('dialog[open]'));assert(!await prompt())}
  else await p.locator('#motion-toggle').waitFor({state:'attached'});
  if(['back','forward'].includes(mode))assert.equal(await p.evaluate(()=>history.length),historyLength);
  const expected=JSON.stringify({...JSON.parse(prior),title:'きびとあわ'});assert.equal(await raw(),expected);
  await p.goto(site+'/studio/');await title.waitFor({state:'attached'});assert.equal(await title.inputValue(),'きびとあわ');
 }
 assert.deepEqual(errors,[]);seen++;console.log('EXIT PASS',mode,width);
 }catch(e){console.log('EXIT FAIL',mode,width,p.url(),(await p.locator('body').innerText()).slice(-140));await p.screenshot({path:'error-exit.png'});throw e}
 finally{await ctx.close()}
}
assert.equal(seen,24);
}finally{await browser.close()}
})();
