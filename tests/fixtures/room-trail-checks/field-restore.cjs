const {chromium,webkit}=require('playwright'), fs=require('node:fs'),assert=require('node:assert/strict');
const project=process.env.ENGINE||'chrome', origin='https://synthetic.invalid', key='buncho-ureshi-studio-v1';
const modeList=['title-redraw','title-undo','text-layer','text-exit','text-canvas','change-only','normal-selection','normal-add','quota-text','normal-undo','stale-consent','pageshow'];
(async()=>{
 const browser=project==='webkit'?await webkit.launch():await chromium.launch(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE,args:['--no-sandbox']}:{channel:'chrome'});
 let pass=0,fail=0;
 try{
  for(const width of [320,390])for(const mode of modeList){
   const context=await browser.newContext({viewport:{width,height:width===320?568:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const page=await context.newPage();page.setDefaultTimeout(3500);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await context.route(/^https?:/,async r=>{
    const u=new URL(r.request().url()),p=u.pathname;if(u.origin!==origin)return r.abort();
    if(p==='/')return r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><html lang="ja"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/studio.css"><main id="root"></main></html>'});
    if(p==='/brand/wordmark-04-transparent.webp')return r.fulfill({contentType:'image/webp',path:'public'+p});
    if(/^\/src\/[\w.-]+\.(?:js|css)$/.test(p)&&fs.existsSync('.'+p))return r.fulfill({path:'.'+p});
    return r.fulfill({status:404,body:''});
   });
   try{
    await page.goto(origin);
    const prior=await page.evaluate(async k=>{
      const {mountStudio,makeStudioTemplate,validateStudioState}=await import('/src/studio.js');
      const state=makeStudioTemplate(0);state.title='元の作品';
      state.items.push({id:'synthetic-text',kind:'text',text:'元のことば',x:.5,y:.45,w:300,r:0,tint:0,color:'#739681'});
      if(!validateStudioState(state,[]))throw Error('invalid synthetic fixture');
      const raw=JSON.stringify(state);localStorage.setItem(k,raw);localStorage.setItem('synthetic-unrelated','keep');
      window.studio=mountStudio(document.querySelector('#root'));window.outcome=[];return raw;
    },key);
    const l=n=>page.locator('[data-studio="'+n+'"]'),b=n=>page.locator('[data-action="'+n+'"]'),title=l('title'),txt=l('text'),dlg=page.locator('dialog[open]');
    const settle=()=>page.evaluate(async k=>{await navigator.locks.request(k,()=>true);await new Promise(r=>setTimeout(r,0));await navigator.locks.request(k+'-intent',()=>true);},key);
    const raw=()=>page.evaluate(k=>localStorage.getItem(k),key);
    const request=()=>page.evaluate(()=>studio.requestExit(()=>outcome.push('leave'),()=>outcome.push('stay')));
    const stay=async()=>{await request();await dlg.waitFor({state:'visible'});await dlg.locator('[data-stay]').tap();assert.deepEqual(await page.evaluate(()=>outcome),['stay']);};
    const leave=async()=>{await request();assert.deepEqual(await page.evaluate(()=>outcome),['leave']);assert.equal(await dlg.count(),0);};
    const restore=(field,value)=>field.evaluate((el,v)=>{el.value=v},value); // model a native-restored form value with no input event
    const phrase='庭で見つけたことば';
    if(mode==='title-redraw'||mode==='title-undo'){
      if(mode==='title-undo'){await title.fill('保存済みの題名');await b('title').tap();await settle();}
      await restore(title,'戻ってきた題名');
      if(mode==='title-redraw')await l('background').selectOption('1');else await b('undo').tap();
      await settle();
      assert.equal(await title.inputValue(),'戻ってきた題名','restored title survives redraw');
      await stay();await b('title').tap();await settle();
      assert.equal(JSON.parse(await raw()).title,'戻ってきた題名');
    }else if(['text-layer','text-exit','text-canvas','quota-text'].includes(mode)){
      await restore(txt,phrase);
      if(mode==='text-layer')await l('layers').selectOption('synthetic-text');
      if(mode==='text-canvas'){
       await l('canvas').evaluate(canvas=>{
         const r=canvas.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.537;
         canvas.setPointerCapture=()=>{};canvas.hasPointerCapture=()=>false;
         canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:77,button:0,clientX:x,clientY:y,bubbles:true}));
         canvas.dispatchEvent(new PointerEvent('pointercancel',{pointerId:77,bubbles:true}));
       });
       assert.equal(await l('layers').inputValue(),'synthetic-text');
      }
      assert.equal(await txt.inputValue(),phrase,'restored phrase survives selection');
      await stay();assert.equal(await txt.inputValue(),phrase);assert.equal(await raw(),prior);
      if(mode==='quota-text')await page.evaluate(k=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(n,v){if(n===k)throw new DOMException('quota','QuotaExceededError');return original.call(this,n,v)}},key);
      await b('text').tap();await settle();
      if(mode==='quota-text'){
       assert.equal(await raw(),prior);assert(await b('undo').isEnabled());await request();await dlg.locator('[data-png]').waitFor({state:'visible'});
      }else assert(JSON.parse(await raw()).items.some(x=>x.kind==='text'&&x.text===phrase));
    }else if(mode==='change-only'){
      await txt.evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));},phrase);
      assert.equal(await page.evaluate(()=>!dispatchEvent(new Event('beforeunload',{cancelable:true}))),true);
      await stay();assert.equal(await raw(),prior);
    }else if(mode==='stale-consent'){
      await txt.fill('はじめのことば');await request();await dlg.waitFor({state:'visible'});
      await restore(txt,'あとから戻ったことば');await dlg.locator('[data-leave]').tap();
      await dlg.waitFor({state:'visible'});assert.deepEqual(await page.evaluate(()=>outcome),[]);
      assert.equal(await txt.inputValue(),'あとから戻ったことば');assert.equal(await raw(),prior);
      await dlg.locator('[data-leave]').tap();assert.deepEqual(await page.evaluate(()=>outcome),['leave']);assert.equal(await raw(),prior);
    }else if(mode==='pageshow'){
      await l('layers').selectOption('synthetic-text');
      await txt.evaluate(el=>{
       const emit=(type,value)=>{el.value=value;el.dispatchEvent(type==='input'?new InputEvent(type,{bubbles:true,data:value,isComposing:true}):new CompositionEvent(type,{bubbles:true,data:value}));};
       emit('compositionstart','元のことば');emit('input','未確定');emit('input','元のことば');emit('compositionend','元のことば');
      });
      assert.equal(await page.evaluate(()=>!dispatchEvent(new Event('beforeunload',{cancelable:true}))),false);
      await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
      await restore(txt,'復帰したことば');
      await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
      assert.equal(await page.evaluate(()=>!dispatchEvent(new Event('beforeunload',{cancelable:true}))),true);
      await stay();assert.equal(await txt.inputValue(),'復帰したことば');assert.equal(await raw(),prior);
    }else if(mode==='normal-undo'){
      await title.fill('いちど保存');await b('title').tap();await settle();
      await b('undo').tap();await settle();assert.equal(await title.inputValue(),'元の作品');await leave();
    }else if(mode==='normal-selection'){
      await l('layers').selectOption('synthetic-text');assert.equal(await txt.inputValue(),'元のことば');await leave();assert.equal(await raw(),prior);
    }else{
      await txt.fill(phrase);await b('text').tap();await settle();
      assert(JSON.parse(await raw()).items.some(x=>x.kind==='text'&&x.text===phrase));await leave();
    }
    assert.equal(await page.evaluate(()=>localStorage.getItem('synthetic-unrelated')),'keep');assert.deepEqual(errors,[]);
    console.log('PASS',width,mode);pass++;
   }catch(e){console.log('FAIL',width,mode,e.message.replace(/\s+/g,' ').slice(0,350));fail++}
   finally{await context.close()}
  }
 }finally{await browser.close()}
 console.log(JSON.stringify({project,pass,fail}));if(fail)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=2});
