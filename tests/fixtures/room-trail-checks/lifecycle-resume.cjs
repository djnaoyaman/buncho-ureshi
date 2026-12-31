const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium,webkit}=require('@playwright/test');
const project=process.argv[2],key='buncho-ureshi-studio-v1';
(async()=>{
 const browser=await (project==='chrome'?chromium:webkit).launch(project==='chrome'?{channel:'chrome'}:{});
 try{
  for(const mode of ['focus','visibility','focus-aba','pageshow-aba','own-writes','unrelated']){
   const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
   const errors=[];
   try{
    await ctx.route(/^https?:/,async r=>{
     const {hostname,pathname:p}=new URL(r.request().url());
     if(hostname!=='synthetic.invalid')return r.abort();
     if(p==='/keeper')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8">keeper'});
     if(p==='/studio/')return r.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/"><link rel="stylesheet" href="/src/studio.css"><main id="root"></main><script>addEventListener('storage',e=>{if(e.key==='buncho-ureshi-studio-v1'||e.key===null)e.stopImmediatePropagation()},true)</script><script type="module">import {mountStudio} from '/src/studio.js';window.dispose=mountStudio(document.querySelector('#root'));window.ready=true;</script>`});
     if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync('.'+p))return r.fulfill({path:'.'+p});
     if(p==='/brand/wordmark-04-transparent.webp'&&fs.existsSync('public'+p))return r.fulfill({path:'public'+p});
     return r.fulfill({status:404,body:''});
    });
    const keeper=await ctx.newPage(),page=await ctx.newPage();
    page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
    await keeper.goto('https://synthetic.invalid/keeper');
    const original=await keeper.evaluate(async k=>{const {makeStudioTemplate,validateStudioState}=await import('/src/studio.js');const s=makeStudioTemplate(0);s.title='元の作品';if(!validateStudioState(s,[]))throw Error('bad fixture');const raw=JSON.stringify(s);localStorage.setItem(k,raw);localStorage.setItem('synthetic-other','preserve');return raw},key);
    const make=title=>keeper.evaluate(([r,t])=>JSON.stringify({...JSON.parse(r),title:t}),[original,title]);
    const raw=()=>keeper.evaluate(k=>localStorage.getItem(k),key);
    // A setter in the keeper's renderer does not prove that the other
    // renderer's synchronous localStorage view has caught up. Confirm actual
    // bytes in the editor before triggering the resumption boundary. Still
    // suppress remote storage events to exercise the noncooperating old tab.
    const set=async v=>{
     await keeper.evaluate(([k,v])=>v===null?localStorage.removeItem(k):localStorage.setItem(k,v),[key,v]);
     await page.waitForFunction(([k,v])=>localStorage.getItem(k)===v,[key,v],{polling:50});
     assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),v);
    };
    const wait=v=>keeper.waitForFunction(([k,v])=>localStorage.getItem(k)===v,[key,v]);
    const guard=()=>page.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented});
    const calm=()=>page.waitForFunction(()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return !e.defaultPrevented});
    const submit=async title=>{await page.locator('[data-studio="title"]').fill(title);await page.locator('[data-action="title"]').click()};
    const pulse=event=>page.evaluate(event=>{(event==='visibilitychange'?document:window).dispatchEvent(new Event(event))},event);
    await page.goto('https://synthetic.invalid/studio/');await page.waitForFunction(()=>window.ready===true);
    await page.bringToFront();await submit('自分の作品');const own=await make('自分の作品');await wait(own);await calm();
    if(mode==='focus'||mode==='visibility'){
     const next=mode==='visibility'?null:await make('別の作品');
     await set(next);
     if(mode==='visibility')assert.equal(await page.evaluate(()=>document.hidden),false,'visibility must be observed in the visible editor');
     await pulse(mode==='visibility'?'visibilitychange':'focus');
     assert.equal(await guard(),true,mode+' did not protect the observed changed bytes');assert.equal(await raw(),next);
    }else if(mode.endsWith('-aba')){
     await set(await make('別の作品'));await pulse(mode.startsWith('focus')?'focus':'pageshow');
     await set(own);await submit('上書きしない');
     await page.waitForFunction(()=>document.querySelector('[data-studio="status"]').textContent.includes('別の画面'));
     assert.equal(await raw(),own);assert.equal(await guard(),true);
    }else{
     if(mode==='unrelated')await keeper.evaluate(()=>localStorage.setItem('synthetic-other','updated'));
     for(const event of ['focus','pageshow','visibilitychange'])await pulse(event);
     assert.equal(await guard(),false);await submit('二つめ');const next=await make('二つめ');await wait(next);
     await page.locator('[data-action="undo"]').click();await wait(own);
     await page.locator('[data-action="redo"]').click();await wait(next);await calm();
    }
    assert.deepEqual(errors,[]);console.log('LIFECYCLE PASS',project,mode);
   }finally{await ctx.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
