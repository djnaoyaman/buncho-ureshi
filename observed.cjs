const {chromium,webkit}=(()=>{try{return require('@playwright/test')}catch{return require('playwright')}})();
const fs=require('node:fs');
const assert=require('node:assert/strict');
const key='buncho-ureshi-studio-v1',origin='https://synthetic.invalid';
const project=process.env.ENGINE||'chrome';
const cases=['write-restore','delete-restore','clear-restore','unrelated-change','ordinary','absent-clear'];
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
    await editor.evaluate(()=>studio.requestExit(()=>outcome.push('leave'),()=>outcome.push('stay')));
    await dlg.waitFor({state:'visible'});
    if(mode!=='ordinary'){
     await keeper.evaluate(({key,mode,before})=>{
      if(mode==='write-restore')localStorage.setItem(key,JSON.stringify({...JSON.parse(before),title:'別画面の合成作品'}));
      else if(mode==='delete-restore')localStorage.removeItem(key);
      else if(mode==='clear-restore'||mode==='absent-clear'){localStorage.clear();localStorage.setItem('synthetic-world-sentinel','unchanged-world-sentinel');}
      else localStorage.setItem('unrelated-test-key','other change');
      if(mode!=='unrelated-change'&&mode!=='absent-clear')localStorage.setItem(key,before);
     },{key,mode,before});
    }
    const conflict=mode.endsWith('-restore');
    if(conflict)await editor.waitForFunction(()=>observed.length>=2);
    if(mode==='absent-clear')await editor.waitForFunction(()=>observed.some(e=>e[0]===null));
    assert.equal(await keeper.evaluate(k=>localStorage.getItem(k),key),before);
    await keeper.evaluate(()=>window.release());
    await keeper.evaluate(k=>navigator.locks.request(k,()=>true),key);
    if(conflict){
      // A proven observed external change makes this editor's original token stale,
      // even though the old client restored the exact original bytes.
      await editor.waitForFunction(()=>!document.querySelector('dialog[open]')||!document.querySelector('[data-png]').hidden);
      assert.equal(await keeper.evaluate(k=>localStorage.getItem(k),key),before,'observed stale editor must not write after ABA');
      assert.deepEqual(await editor.evaluate(()=>outcome),[]);
      assert.equal(await title.inputValue(),'書き残したい合成作品');
      assert(await editor.locator('[data-action="undo"]').isEnabled());
      await dlg.locator('[data-png]').tap();
      await editor.locator('[data-studio="export-panel"]').waitFor({state:'visible'});
      const preview=editor.locator('[data-studio="export-preview"]');
      await preview.evaluate(async img=>{
        if(!img.src.startsWith('blob:'+location.origin+'/'))throw Error('expected local studio blob');
        await img.decode();
        if(img.naturalWidth!==1400)throw Error('wrong width '+img.naturalWidth);
        const download=document.querySelector('[data-studio="download"]');
        if(download.href!==img.src)throw Error('preview and download differ');
        const data=await (await fetch(download.href)).blob();
        const bytes=new Uint8Array(await data.slice(0,24).arrayBuffer());
        if(data.type!=='image/png'||bytes.length!==24||bytes[0]!==137||bytes[1]!==80||bytes[2]!==78||bytes[3]!==71||new DataView(bytes.buffer).getUint32(16)!==1400)throw Error('bad PNG header');
      });
      await editor.waitForFunction(()=>document.querySelector('[data-studio="export-preview"]').naturalWidth===1400);
      assert.equal(await keeper.evaluate(k=>localStorage.getItem(k),key),before);
      assert.deepEqual(await editor.evaluate(()=>outcome),['stay']);
      assert(await editor.evaluate(()=>!dispatchEvent(new Event('beforeunload',{cancelable:true}))));
      await editor.locator('[data-action="undo"]').tap();
      await keeper.evaluate(k=>navigator.locks.request(k,()=>true),key);
      assert.equal(await keeper.evaluate(k=>localStorage.getItem(k),key),before);
      // A fresh editor is permitted to save from the latest bytes after conflict.
      await editor.evaluate(async()=>{studio();const {mountStudio}=await import('/src/studio.js');window.studio=mountStudio(document.querySelector('#root'));});
      await title.fill('開き直した合成作品');await editor.locator('[data-action="title"]').tap();
      await keeper.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).title==='開き直した合成作品',key);
    }else{
      await editor.waitForFunction(()=>outcome.includes('leave'));
      assert.equal(JSON.parse(await keeper.evaluate(k=>localStorage.getItem(k),key)).title,'書き残したい合成作品');
      assert(!await editor.locator('dialog[open]').count());
    }
    assert.equal(await keeper.evaluate(()=>localStorage.getItem('synthetic-world-sentinel')),'unchanged-world-sentinel');
    assert.deepEqual(errors,[]);
    passed++;console.log('PASS',project,width,mode);
   }catch(e){failed++;console.log('FAIL',project,width,mode,e.stack.slice(0,1400),errors,await editor.locator('body').innerText().then(t=>t.slice(-230)).catch(()=>null));}
   finally{await ctx.close();}
  }
 }finally{await browser.close()}
 console.log(JSON.stringify({project,passed,failed,total:passed+failed}));
 if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=2});
