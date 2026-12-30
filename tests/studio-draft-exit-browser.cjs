// Isolated native Studio UI harness. Run AFTER the already-existing C02
// C-water.patch + safe-draft.patch have been applied by the maintainer.
// This does not test app.js routing, alter World or contact the live game.
const playwright=require('playwright');
const project=process.argv[2]||'chrome';
if(!['chrome','webkit'].includes(project))throw Error('Use chrome or webkit');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),key='buncho-ureshi-studio-v1';
const original='\n'+JSON.stringify({version:1,format:'square',background:0,palette:0,title:'元の絵',
 items:[{id:'fixture-bird',kind:'bird',x:.5,y:.4,w:300,r:0,tint:0,color:'#739681',birdColor:'white',birdStage:'adult',birdName:'おもち'}]})+'\n';
const next=JSON.stringify({...JSON.parse(original),title:'庭の思い出'});
const legacy=JSON.stringify({...JSON.parse(original),title:'別の画面の絵'});
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X8xkAAAAASUVORK5CYII=','base64');
(async()=>{
 const options=project==='chrome'?(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}):{};
 const browser=await playwright[project==='chrome'?'chromium':'webkit'].launch(options);
 try{
  for(const width of [320,390])for(const mode of ['baseline-dispose','guard-wait','legacy-before','legacy-after','explicit-leave','untouched-input']){
   const ctx=await browser.newContext({viewport:{width,height:720},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   const errs=[];ctx.on('page',p=>p.on('pageerror',e=>errs.push(e.message)));ctx.setDefaultTimeout(10000);
   await ctx.route('**/*',async r=>{
    const u=new URL(r.request().url());
    if(u.hostname!=='synthetic.invalid')return r.abort();
    if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/studio.css"><main id="root"></main></html>'});
    if(u.pathname.includes('/brand/'))return r.fulfill({contentType:'image/png',body:png});
    if(/^\/src\/[\w.-]+\.(js|css)$/.test(u.pathname)&&fs.existsSync(root+u.pathname))return r.fulfill({path:root+u.pathname});
    return r.fulfill({status:404,body:''});
   });
   try{
    const keeper=await ctx.newPage(),editor=await ctx.newPage();
    await keeper.goto('https://synthetic.invalid/');await editor.goto('https://synthetic.invalid/');
    await keeper.evaluate(({key,original})=>{localStorage.setItem(key,original);window.writes=[];
     addEventListener('storage',e=>{if(e.key===key)window.writes.push(e.newValue);});
    },{key,original});
    await editor.evaluate(async()=>{
     const {mountStudio,validateStudioState}=await import('./src/studio.js');
     window.exitModule=await import('./src/studio-draft-exit.js');
     window.validateDraft=validateStudioState;
     window.disposeStudio=mountStudio(document.querySelector('#root'));
    });
    const input=editor.locator('[data-studio="title"]');
    await input.fill('庭の思い出');
    const plan=async(pendingWrites,extra={})=>editor.evaluate(({key,next,pendingWrites,extra})=>
     window.exitModule.planStudioExit({requestId:1,revision:1,authored:true,draftValid:window.validateDraft(JSON.parse(next)),
       currentRaw:next,storedRaw:localStorage.getItem(key),pendingWrites,inputPending:false,dragPending:false,applyingCard:false,...extra}),
     {key,next,pendingWrites,extra});
    const read=()=>keeper.evaluate(key=>localStorage.getItem(key),key);
    const dispose=()=>editor.evaluate(()=>{window.disposeStudio();document.querySelector('#root').replaceChildren();});
    if(mode==='untouched-input'){
     assert.equal((await plan(0,{authored:false,inputPending:true})).reason,'unfinished-edit');
     assert.equal(await read(),original);assert.equal(await input.inputValue(),'庭の思い出');
    }else{
     await keeper.evaluate(key=>new Promise(ok=>{navigator.locks.request(key,()=>new Promise(done=>{window.release=done;ok();}));}),key);
     await editor.locator('[data-action="title"]').tap();
     await keeper.waitForFunction(key=>navigator.locks.query().then(v=>v.pending.some(l=>l.name===key)),key);
     assert.equal(await read(),original);
     const pending=await plan(1);assert.equal(pending.kind,'wait');
     if(mode==='baseline-dispose')await dispose();
     if(mode==='explicit-leave'){
      const decision=await editor.evaluate(({key,next,pending})=>window.exitModule.chooseStudioExit(
       {requestId:1,revision:1,authored:true,draftValid:true,currentRaw:next,storedRaw:localStorage.getItem(key),pendingWrites:1,inputPending:false,dragPending:false,applyingCard:false},
       {action:'leave-without-confirmed-save',requestId:pending.requestId,revision:pending.revision,reason:pending.reason}),{key,next,pending});
      assert.equal(decision.reason,'explicit-unconfirmed-save');await dispose();
     }
     if(mode==='legacy-before')await keeper.evaluate(({key,legacy})=>localStorage.setItem(key,legacy),{key,legacy});
     await keeper.evaluate(()=>window.release());
     await keeper.evaluate(key=>navigator.locks.request(key,()=>true),key);
     if(['baseline-dispose','explicit-leave'].includes(mode)){
      assert.equal(await read(),original);
      assert.equal(await keeper.evaluate(()=>window.writes.length),0);
     }else if(mode==='legacy-before'){
      await editor.waitForFunction(()=>document.querySelector('[data-studio="status"]').textContent.includes('別の画面'));
      assert.equal(await read(),legacy);assert.equal((await plan(0)).reason,'draft-differs');
      assert.equal(await input.inputValue(),'庭の思い出');
      assert.equal(await keeper.evaluate(()=>window.writes.length),0);
     }else{
      await editor.waitForFunction(({key,next})=>localStorage.getItem(key)===next,{key,next});
      assert.equal(await read(),next);assert.equal((await plan(0)).reason,'exact-draft-present');
      if(mode==='legacy-after'){
       await keeper.evaluate(({key,legacy})=>localStorage.setItem(key,legacy),{key,legacy});
       await editor.waitForFunction(({key,legacy})=>localStorage.getItem(key)===legacy,{key,legacy});
       assert.equal((await plan(0)).reason,'draft-differs');
       assert.equal(await input.inputValue(),'庭の思い出');
       assert.equal(await read(),legacy);
      }else{await dispose();assert.equal(await read(),next);}
     }
    }
    assert.deepEqual(errs,[]);
    console.log(project.toUpperCase()+' PASS',width,mode);
   }finally{await ctx.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
