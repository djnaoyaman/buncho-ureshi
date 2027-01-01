const {chromium,webkit}=(()=>{try{return require('@playwright/test')}catch{return require('playwright')}})();
const fs=require('node:fs');
const assert=require('node:assert/strict');
const key='buncho-ureshi-studio-v1',origin='https://synthetic.invalid';
const project=process.argv[2];
const cases=['discard','discard-queued','stay','hide-show','hide-resume-locked','hide-overwrite','discard-reedit'];
const brand='/brand/wordmark-04-transparent.webp';
const logo=fs.readFileSync('public'+brand);
assert.equal(require('node:crypto').createHash('sha256').update(logo).digest('hex'),'76358acafbdb86ee214823d9778b2babef812caf6de9034a9c1f9794a62c0fec');
(async()=>{
 const browser=project==='webkit'?await webkit.launch():await chromium.launch(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE,args:['--no-sandbox']}:{channel:'chrome'});
 let passed=0,failed=0;
 try{
  for(const width of [320,390])for(const mode of cases){
   const ctx=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   ctx.setDefaultTimeout(6000);
   const errors=[];ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
   // Only HTTP(S) is mocked. The browser must resolve Studio's local blob:
   // preview itself. No new network origins are allowed.
   await ctx.route(/^https?:/,async r=>{
    const url=new URL(r.request().url()),p=url.pathname;
    if(url.origin!==origin)return r.abort();
    if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/studio.css"><main id="root"></main></html>'});
    if(/^\/src\/[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync('.'+p))return r.fulfill({path:'.'+p});
    if(p===brand)return r.fulfill({contentType:'image/webp',body:logo});
    return r.fulfill({status:404,body:''});
   });
   const keeper=await ctx.newPage(),editor=await ctx.newPage();
   try{
    await keeper.goto(origin);await editor.goto(origin);
    const before=await keeper.evaluate(async ({key,mode})=>{
     const {makeStudioTemplate,validateStudioState}=await import('/src/studio.js');
     const state=makeStudioTemplate(0);state.title='合成の元作品';if(!validateStudioState(state,[]))throw Error('invalid synthetic fixture');
     const initial=mode==='absent-clear'?null:JSON.stringify(state);if(initial!==null)localStorage.setItem(key,initial);
     const sentinel='unchanged-world-sentinel';localStorage.setItem('synthetic-world-sentinel',sentinel);
     return initial;
    }, {key,mode});
    await keeper.evaluate(k=>new Promise(ok=>{navigator.locks.request(k,()=>new Promise(done=>{window.release=done;ok()}))}),key);
    await editor.evaluate(async key=>{
     const {mountStudio}=await import('/src/studio.js');
     window.studio=mountStudio(document.querySelector('#root'));
     window.outcome=[];window.observed=[];
     window.addEventListener('storage',e=>{if(e.storageArea===localStorage&&(e.key===key||e.key===null))observed.push([e.key,e.oldValue,e.newValue]);});
    },key);
    const title=editor.locator('[data-studio="title"]'),dlg=editor.locator('dialog[open]');
    assert.equal(await title.inputValue(),mode==='absent-clear'?'文鳥と、花のある日':'合成の元作品');
    await editor.bringToFront();
    await editor.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();if(!img.naturalWidth)throw Error('brand decode failed')},brand);
    await title.fill('書き残したい合成作品');
    await editor.locator('[data-action="title"]').tap();
    await keeper.waitForFunction(async key=>(await navigator.locks.query()).pending.some(x=>x.name===key),key);
    if(mode==='discard-queued'){
     await title.fill('もうひとつの編集');await editor.locator('[data-action="title"]').tap();
    }
    await keeper.evaluate(k=>{window.writes=[];addEventListener('storage',e=>{if(e.key===k)writes.push(e.newValue)})},key);
    await editor.evaluate(()=>studio.requestExit(()=>outcome.push('leave'),()=>outcome.push('stay')));
    await dlg.waitFor({state:'visible'});
    const hidden=mode.startsWith('hide');
    const read=()=>keeper.evaluate(k=>localStorage.getItem(k),key);
    assert.equal(await read(),before);
    if(hidden){
      await editor.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
      if(mode==='hide-overwrite')await keeper.evaluate(k=>localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)),title:'友だちの絵'})),key);
      await editor.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    }else await dlg.locator(mode==='stay'?'[data-stay]':'[data-leave]').tap();
    await dlg.waitFor({state:'hidden'});
    if(mode==='hide-resume-locked'){
      await editor.evaluate(()=>studio.requestExit(()=>outcome.push('leave'),()=>outcome.push('stay')));
      await dlg.locator('[data-png]').waitFor({state:'visible'});
      assert.equal(await title.inputValue(),'書き残したい合成作品');
      assert.equal(await read(),before);
      await dlg.locator('[data-stay]').tap();
      assert.deepEqual(await editor.evaluate(()=>outcome),['stay']);
    }
    const guard=await read();if(mode!=='hide-overwrite')assert.equal(guard,before);
    await keeper.evaluate(()=>window.release());
    await keeper.evaluate(k=>navigator.locks.request(k,()=>true),key);
    await editor.evaluate(()=>new Promise(ok=>setTimeout(ok,100)));
    await keeper.evaluate(k=>navigator.locks.request(k,()=>true),key);
    const outcome=await editor.evaluate(()=>window.outcome);
    assert.deepEqual(outcome,mode==='hide-resume-locked'?['stay']:hidden?[]:mode==='stay'?['stay']:['leave']);
    if(mode==='stay'){
      await keeper.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).title==='書き残したい合成作品',key);
    }else{
      assert.equal(await read(),guard);
      assert.deepEqual(await keeper.evaluate(()=>writes),[]);
    }
    if(mode==='discard-reedit'||hidden){
      await title.fill('戻ってからの新しい編集');await editor.locator('[data-action="title"]').tap();
      if(mode==='hide-overwrite'){
        await editor.evaluate(()=>studio.requestExit(()=>outcome.push('leave'),()=>outcome.push('stay')));
        await dlg.locator('[data-png]').waitFor({state:'visible'});
        assert.equal(await read(),guard);assert.equal(JSON.parse(guard).title,'友だちの絵');
        await dlg.locator('[data-stay]').tap();
      }else await keeper.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).title==='戻ってからの新しい編集',key);
    }
    assert.equal(await keeper.evaluate(()=>localStorage.getItem('synthetic-world-sentinel')),'unchanged-world-sentinel');
    assert.deepEqual(errors,[]);
    passed++;console.log('PASS',project,width,mode);
   }catch(e){failed++;console.log('FAIL',project,width,mode,e.stack.slice(0,1400),errors,await editor.locator('body').innerText().then(t=>t.slice(-230)).catch(()=>null));}
   finally{await ctx.close();}
  }
 }finally{await browser.close()}
 console.log(JSON.stringify({project,passed,failed,total:passed+failed}));
 assert.equal(passed,14);assert.equal(failed,0);
})().catch(e=>{console.error(e);process.exitCode=2});
