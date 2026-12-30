const {chromium,webkit}=(()=>{try{return require('@playwright/test')}catch{return require('playwright')}})(),fs=require('fs'),assert=require('node:assert/strict');
const key='buncho-ureshi-studio-v1',site='https://synthetic.invalid';
// All network requests are confined to a synthetic origin and fulfilled in memory.
const html=`<!doctype html><html lang="ja"><meta charset="utf-8"><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="canonical"><link rel="manifest"><link rel="apple-touch-icon"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/studio.css">
<body><a class="skip-link"></a><header class="site-header"><a id="brand"></a><button id="menu-toggle"></button><nav id="menu" hidden><form id="site-search"><input id="global-query" name="query" type="search"></form></nav></header>
<div id="links"><a href="/credits/">出典</a><a href="/studio/">工房</a> <a href="/help/">設定</a></div><main id="main" tabindex="-1"></main><footer class="site-footer"><div class="footer-bottom"></div></footer><div id="status"></div><script type="module" src="/src/app.js"></script></body></html>`;
const cases=process.argv[2]?process.argv[2].split(','):['title-background','title-layer','text-layer','text-cap','back-burst','back-forward','legacy-delete','legacy-clear','delete-after-save','quota-drag','drag-cancel','quota-text','title-undo','text-canvas','cap-retry','title-drag-apply','ime','ime229','ime-event','ime-cancel','ime-repeat','ime-text'];
(async()=>{
 const browser=process.env.ENGINE==='webkit'?await webkit.launch():await chromium.launch(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE,args:['--no-sandbox']}:{channel:'chrome'});
 let failed=0,total=0;
 for(const width of [320,390])for(const mode of cases){
  total++;
  const ctx=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  ctx.setDefaultTimeout(5000);
  await ctx.route('**/*',async r=>{
   const u=new URL(r.request().url()),p=u.pathname;
   if(u.origin!==site)return r.abort();
   if(p==='/keeper')return r.fulfill({contentType:'text/html',body:'<!doctype html><body>'});
   if(['/', '/studio/','/help/','/credits/'].includes(p))return r.fulfill({contentType:'text/html',body:html});
   if(p==='/brand/wordmark-04-transparent.webp')return r.fulfill({path:'public'+p});
   if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync('.'+p))return r.fulfill({path:'.'+p});
   return r.fulfill({status:404,body:''});
  });
  const keeper=await ctx.newPage(),p=await ctx.newPage();let errs=[];p.on('pageerror',e=>errs.push(e.message));
  const l=(n)=>p.locator('[data-studio="'+n+'"]'),b=n=>p.locator('[data-action="'+n+'"]'),dlg=p.locator('dialog[open]'),
  title=l('title'),txt=l('text'),raw=()=>keeper.evaluate(k=>localStorage.getItem(k),key),
  state=async()=>JSON.parse(await raw()),prompt=()=>p.evaluate(()=>!dispatchEvent(new Event('beforeunload',{cancelable:true}))),
  leave=()=>p.locator('#links a[href="/help/"]').tap(),
  settle=()=>keeper.evaluate(k=>navigator.locks.request(k,()=>true),key),
  startHold=()=>keeper.evaluate(k=>new Promise(ok=>{navigator.locks.request(k,()=>new Promise(done=>{window.release=done;ok()}))}),key),
  release=()=>keeper.evaluate(()=>window.release()),
  waitQueued=()=>keeper.waitForFunction(async k=>(await navigator.locks.query()).pending.some(x=>x.name===k),key),
  editTitle=async t=>{await title.fill(t);await b('title').tap()},
  waitTitle=t=>keeper.waitForFunction(({k,t})=>JSON.parse(localStorage.getItem(k))?.title===t,{k:key,t}),
  waitModal=()=>dlg.waitFor({state:'visible'});
  let prior;
  try{
   await keeper.goto(site+'/keeper');
   prior=await keeper.evaluate(async ({key,mode})=>{
     const st=await import('/src/studio.js'),s=st.makeStudioTemplate(0);s.title='元の絵';
     const base={id:'synthetic-text',kind:'text',text:'もとのことば',x:.5,y:.45,w:300,r:0,tint:0,color:'#739681'};
     s.items.push(base);
     if(['text-cap','cap-retry'].includes(mode))while(s.items.length<36)s.items.push({...base,id:'cap-'+s.items.length});
     if(!st.validateStudioState(s,[]))throw Error('invalid fixture');
     const raw=JSON.stringify(s);localStorage.setItem(key,raw);return raw;
   },{key,mode});
   await p.goto(site+'/credits/');await p.locator('#links a[href="/help/"]').tap();
   await p.locator('#links a[href="/studio/"]').tap();await title.waitFor();
   assert.equal(await title.inputValue(),'元の絵');
   const n=await p.evaluate(()=>history.length);
   if(mode.startsWith('ime')){
     const field=mode==='ime-text'?txt:title;
     if(mode==='ime-text')await l('layers').selectOption('synthetic-text');
     const original=await field.inputValue();
     await field.focus();
     const compose=(type,value)=>field.evaluate((el,{type,value})=>{
       if(type==='input'){el.value=value;el.dispatchEvent(new InputEvent(type,{data:value,bubbles:true,isComposing:true}));}
       else el.dispatchEvent(new CompositionEvent(type,{data:value,bubbles:true}));
     },{type,value});
     if(['ime-event','ime-cancel','ime-text'].includes(mode))await compose('compositionstart','');
     await compose('input','麦のほ');
     await field.evaluate((el,m)=>el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:m==='ime',keyCode:m==='ime229'?229:13,repeat:m==='ime-repeat',bubbles:true})),mode);
     await settle();assert.equal(await raw(),prior);assert(await b('undo').isDisabled());assert(await prompt());
     if(mode==='ime-text')await l('layers').selectOption('synthetic-text');
     assert.equal(await field.inputValue(),'麦のほ');
     const end=mode==='ime-cancel'?original:'麦の穂';
     await compose('input',end);await compose('compositionend',end);
     await settle();assert.equal(await raw(),prior);assert.equal(await prompt(),mode!=='ime-cancel');
     if(mode==='ime-text'){
       await b('apply-text').tap();await keeper.waitForFunction(({key,end})=>JSON.parse(localStorage.getItem(key)).items.find(x=>x.id==='synthetic-text').text===end,{key,end});await settle();
       assert.equal((await state()).items.find(x=>x.id==='synthetic-text').text,end);
     }else if(mode!=='ime-cancel'){
       if(mode==='ime229')await b('title').tap();else await title.press('Enter');
       await waitTitle(end);
     }
     if(mode!=='ime-cancel'){await b('undo').tap();await settle();assert(await b('undo').isDisabled());}
   }else if(mode==='title-background'||mode==='title-layer'){
     await title.fill('書きかけの題名');
     if(mode==='title-background'){await l('background').selectOption('1');await settle()}
     else await l('layers').selectOption('synthetic-text');
     assert.equal(await title.inputValue(),'書きかけの題名','書きかけ題名は他操作で消えない');
     assert(await prompt());await leave();await waitModal();await dlg.locator('[data-stay]').tap();
     assert.equal(await title.inputValue(),'書きかけの題名');
     await b('title').tap();await waitTitle('書きかけの題名');
   }else if(mode==='text-layer'||mode==='text-cap'){
     await txt.fill('書きかけのことば');
     if(mode==='text-layer')await l('layers').selectOption('synthetic-text');
     else await b('text').tap();
     assert.equal(await txt.inputValue(),'書きかけのことば','未反映テキストを他操作で消さない');
     assert(await prompt(),'未反映テキストは離脱警告が必要');
     await leave();await waitModal();await dlg.locator('[data-stay]').tap();assert.equal(await txt.inputValue(),'書きかけのことば');assert.equal(await raw(),prior);
   }else if(mode==='back-burst'||mode==='back-forward'){
     await startHold();await editTitle('行き帰りの絵');await waitQueued();
     await p.evaluate(()=>history.back());await waitModal();await p.waitForURL(site+'/help/');
     await p.evaluate(()=>history.back());await p.waitForURL(site+'/credits/');
     if(mode==='back-forward'){await p.evaluate(()=>history.forward());await p.waitForURL(site+'/help/')}
     await dlg.locator('[data-stay]').tap();await p.waitForURL(site+'/studio/');
     assert.equal(await title.inputValue(),'行き帰りの絵');assert.equal(await p.evaluate(()=>history.length),n);
     await release();await waitTitle('行き帰りの絵');await p.waitForFunction(()=>!document.querySelector('dialog[open]'));assert(!await prompt());
   }else if(mode==='legacy-delete'||mode==='legacy-clear'){
     await startHold();await editTitle('保存したい絵');await waitQueued();
     await leave();await waitModal();
     await keeper.evaluate(({key,mode})=>{if(mode==='legacy-clear')localStorage.clear();else localStorage.removeItem(key)},{key,mode});
     await p.waitForFunction(k=>localStorage.getItem(k)===null,key);
     await release();await dlg.locator('[data-png]').waitFor();assert.equal(await raw(),null);
     await dlg.locator('[data-stay]').tap();assert.equal(await title.inputValue(),'保存したい絵');assert(await b('undo').isEnabled());assert(await prompt());
     await b('undo').tap();assert.equal(await title.inputValue(),'元の絵');assert.equal(await raw(),null);
   }else if(mode==='delete-after-save'){
     await editTitle('保存したい絵');await waitTitle('保存したい絵');
     await keeper.evaluate(k=>localStorage.removeItem(k),key);await p.waitForFunction(k=>localStorage.getItem(k)===null,key);
     await leave();await waitModal();await dlg.locator('[data-stay]').tap();assert.equal(await title.inputValue(),'保存したい絵');assert(await prompt());assert.equal(await raw(),null);
   }else if(mode==='quota-drag'||mode==='drag-cancel'){
     await p.evaluate(k=>{const old=Storage.prototype.setItem;Storage.prototype.setItem=function(n,v){if(n===k)throw new DOMException('quota','QuotaExceededError');return old.call(this,n,v)}},key);
     const can=l('canvas');await can.scrollIntoViewIfNeeded();
     await can.evaluate(canvas=>{
       const r=canvas.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.537;
       canvas.setPointerCapture=()=>{};canvas.hasPointerCapture=()=>false;
       canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:77,button:0,clientX:x,clientY:y,bubbles:true}));
       canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:77,clientX:x+40,clientY:y+30,bubbles:true}));
     });
     assert.equal(await l('layers').inputValue(),'synthetic-text');assert(await prompt(),'ドラッグ途中で警告');
     if(mode==='quota-drag'){
       await leave();await waitModal();assert(await dlg.locator('[data-png]').isHidden());
       await dlg.locator('[data-stay]').tap();
       await can.evaluate(canvas=>canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:77,bubbles:true})));
       await settle();await leave();await waitModal();await dlg.locator('[data-png]').waitFor();
       await dlg.locator('[data-stay]').tap();assert(await b('undo').isEnabled());assert.equal(await raw(),prior);
     }else{
       await can.evaluate(canvas=>canvas.dispatchEvent(new PointerEvent('pointercancel',{pointerId:77,bubbles:true})));
       assert(!await prompt());assert.equal(await raw(),prior);await leave();await p.waitForURL(site+'/help/');
     }
   }else if(mode==='title-undo'){
     await editTitle('いったん保存');await waitTitle('いったん保存');await title.fill('まだ書いているよ');
     await b('undo').tap();await settle();assert.equal(await title.inputValue(),'まだ書いているよ');assert(await prompt());
     await leave();await waitModal();await dlg.locator('[data-stay]').tap();await b('title').tap();await waitTitle('まだ書いているよ');
   }else if(mode==='text-canvas'||mode==='title-drag-apply'){
     const can=l('canvas');await can.scrollIntoViewIfNeeded();
     if(mode==='text-canvas')await txt.fill('選んでも 消えない言葉');else await title.fill('ドラッグ中の題名');
     await can.evaluate((canvas,mode)=>{
       const r=canvas.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.537;
       canvas.setPointerCapture=()=>{};canvas.hasPointerCapture=()=>false;
       canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:77,button:0,clientX:x,clientY:y,bubbles:true}));
       if(mode==='title-drag-apply')canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:77,clientX:x+40,clientY:y+30,bubbles:true}));
     },mode);
     assert.equal(await l('layers').inputValue(),'synthetic-text');
     if(mode==='text-canvas'){
       assert.equal(await txt.inputValue(),'選んでも 消えない言葉');
       await can.evaluate(c=>c.dispatchEvent(new PointerEvent('pointercancel',{pointerId:77,bubbles:true})));
       assert(await prompt());await leave();await waitModal();await dlg.locator('[data-stay]').tap();assert.equal(await txt.inputValue(),'選んでも 消えない言葉');
     }else{
       // Second input while the pointer is captured, e.g. multitouch or keyboard.
       await b('title').evaluate(el=>el.click());await waitTitle('ドラッグ中の題名');assert.equal(await title.inputValue(),'ドラッグ中の題名');
     }
   }else if(mode==='cap-retry'){
     await txt.fill('消えない新しいことば');await b('text').tap();assert(await prompt());
     await l('layers').selectOption('synthetic-text');await b('delete').tap();
     assert.equal(await txt.inputValue(),'消えない新しいことば');await b('text').tap();
     await keeper.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).items.some(x=>x.text==='消えない新しいことば'),key);
     await p.waitForFunction(()=>dispatchEvent(new Event('beforeunload',{cancelable:true})));
     assert.equal((await state()).items.length,36);assert.equal((await state()).items.filter(x=>x.text==='消えない新しいことば').length,1);
   }else if(mode==='quota-text'){
     await p.evaluate(k=>{const old=Storage.prototype.setItem;Storage.prototype.setItem=function(n,v){if(n===k)throw new DOMException('quota','QuotaExceededError');return old.call(this,n,v)}},key);
     await txt.fill('作品に残したい言葉');await b('text').tap();await settle();
     await leave();await waitModal();await dlg.locator('[data-png]').waitFor();await dlg.locator('[data-stay]').tap();
     assert(await b('undo').isEnabled());assert.equal(await raw(),prior);assert(await prompt());
   }
   assert.deepEqual(errs,[]);
   console.log('PASS',width,mode);
  }catch(e){failed++;console.log('FAIL',width,mode,e.message.slice(0,500), 'url',p.url());}
  finally{await ctx.close()}
 }
 console.log(JSON.stringify({total,failed,passed:total-failed}));
 await browser.close();if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=2});
