const project=process.argv[2],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'],fs=require('fs'),assert=require('node:assert/strict');
// The official wrappers run each width/missing mode independently so WebKit
// never has to complete all 60 scenarios inside the single-process limit.
const [widthArg,modeArg]=process.argv.slice(3);
assert((widthArg===undefined&&modeArg===undefined)||
       (['320','390'].includes(widthArg)&&['normal','missing'].includes(modeArg)),
       'discovery expects both width and mode, or neither');
const widths=widthArg===undefined?[320,390]:[Number(widthArg)];
const modes=modeArg===undefined?['normal','missing']:[modeArg];
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
const {createBird,createWorld,validateWorld,parseSave,serializeWorld}=await import('./src/engine.js');
const targets=JSON.parse(fs.readFileSync('targets.json'));
const files=fs.readdirSync('public/game-art/furniture').filter(x=>x.endsWith('.webp')&&Object.hasOwn(targets,x.split('-v')[0]));
for(const file of files)assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync('public/game-art/furniture/'+file)).digest('hex'),targets[file.split('-v')[0]]);
assert.equal(files.length,143);
const ids=(await import('./src/home-toy-discovery.js')).TOY_DISCOVERY_IDS;
assert.equal(ids.length,15);let seen=0;
for(const width of widths)for(const mode of modes)for(const [index,id] of ids.entries()){
 const errors=[],context=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1}),page=await context.newPage();
 const w=(await import('./tests/fixtures/color-play.js')).colorPlayWorld();
 const check=[];
 const young=createBird(w,{stage:'juvenile',color:'silver',name:w.birds[0].name,home:'resident'});
 for(const b of [w.birds[0],young]){b.needs.energy=90;b.needs.food=90;b.action={kind:'rest',target:null,startedTick:w.tick};}
 w.decor.lifetimePoints=480;
 const adult=w.birds[0];
 adult.preference='静かな枝';adult.personality={caution:90,curiosity:40,sociability:35};
 young.preference='探検';young.personality={caution:20,curiosity:85,sociability:40};
 const [slot,color,tier]=id.split('-');
 if(!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot,color,tier});
 w.decor.equipped.toy=id;
 const quiet=(index%2===0)===(width===320);
 if(!quiet){adult.preference='探検';adult.personality={caution:20,curiosity:85,sociability:40};}
 validateWorld(w);assert.deepEqual(parseSave(serializeWorld(w)),w);
page.setDefaultTimeout(12000);

page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack.slice(0,400))});
await page.route('**/*',async r=>{
 const url=new URL(r.request().url()),p=url.pathname;
 if(url.hostname!=='synthetic.invalid')return r.abort();
 if((mode==='missing'||mode==='furniture'&&p.startsWith('/game-art/furniture/'))&&p.endsWith('.webp'))return r.fulfill({status:404,body:''});
 if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><base href="/"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/game.css"><body data-world="buncho" data-game-intro="done"><header class="site-header"><a id="brand"></a><button id="menu-toggle"></button><nav id="menu" hidden></nav></header><header class="game-world-title" data-game-title-slot></header><main class="game-app" id="root"></main><footer class="site-footer"></footer></body></html>'});
 if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync('.'+p))return r.fulfill({path:'.'+p});
 if(/^\/game-art\/(?:[\w-]+\/)*[\w.-]+\.(png|webp|svg|jpg)$/.test(p)&&fs.existsSync('public'+p))return r.fulfill({path:'public'+p});
 if(/\.js$/.test(p))console.error('MISSING',p);
 return r.fulfill({status:404,body:''});
});
await page.clock.setFixedTime(new Date(w.lastUpdated));
await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},w.lastUpdated);
await page.goto('https://synthetic.invalid/');
await page.evaluate(async w=>{
 await new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('world');req.onsuccess=()=>{const tx=req.result.transaction('world','readwrite');tx.objectStore('world').add(w,'current');tx.oncomplete=ok;tx.onabort=fail;}});
 (await import('./src/game-chrome.js')).createWorldChrome(document).set(true);
 await (await import('./src/game.js')).mountGame(document.querySelector('#root'));
},w);
const save=()=>page.evaluate(()=>new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onsuccess=()=>{const r=req.result.transaction('world').objectStore('world').get('current');r.onsuccess=()=>ok(r.result);r.onerror=fail;};}));

 await page.waitForSelector('.game-scene-controls-toggle');


 const t=async s=>{await page.locator(s).first().tap()};
 try{
 await t('.game-scene-controls-toggle');await t('#game-open-bird');
 const talk='.game-bird-sheet[open] .game-sheet-talk';
 if(!await page.locator(talk).evaluate(d=>d.open))await t(talk+' > summary');
 const controls='[data-toy-study]';
 const clickStudy=async a=>{
   const old=await page.locator(controls).elementHandle();
   const current=page.locator(controls+' [data-study-action="'+a+'"]');
   assert.equal(await page.locator('.game-bird-sheet[open]').getAttribute('data-bird-id'),adult.id);
   await current.tap();
   await page.waitForFunction(n=>!n.isConnected,old);
 };
 const target=(await import('./src/home-toy-discovery-targets.js')).TOY_DISCOVERY_TARGETS[id];
 const ready=async()=>{
  await page.locator(controls+'[data-decoded="'+(mode==='normal'?'yes':'no')+'"]').waitFor();
  assert.equal(await page.locator(controls).count(),1);
  assert(await page.locator(controls+' button').evaluateAll(bs=>bs.length>0&&bs.every(b=>b.getBoundingClientRect().height>=43.99&&b.getBoundingClientRect().right<=innerWidth+.1&&b.getBoundingClientRect().left>=-.1)));
 };
 const part=async i=>{
  await ready();
  const p=target.parts[i],line=await page.locator('[data-study-line]').innerText();
  assert(line.includes(mode==='normal'?p.observation:p.fallback),line);
  assert.equal(await page.locator('[data-study-ring]').isVisible(),mode==='normal');
  assert.equal(await page.locator('[data-study-photo]').isVisible(),mode==='normal');
  const [l,r,x,y,z,g]=await page.locator(controls).evaluate(box=>{
   const rect=k=>box.querySelector(k).getBoundingClientRect(),pic=rect('img[data-study-photo]'),actor=rect('[data-study-actor]'),ring=rect('[data-study-ring]');
   return [actor.right<=pic.left,actor.left>=pic.right,(ring.x+ring.width/2-pic.x)/pic.width,(ring.y+ring.height/2-pic.y)/pic.height,actor.bottom-rect('[data-study-actor]').top,actor.bottom-rect('div>span').top]
  });
  assert(l||r);assert(z>0&&g>=-1&&g<19);
  if(mode==='normal'){assert(Math.abs(x-p.focus[0])<.01);assert(Math.abs(y-p.focus[1])<.01)}
  if(mode==='missing'){
    await page.locator('[data-study-name]').waitFor();
    assert.equal(await page.locator('[data-study-name]').textContent(),adult.name);
    assert(await page.locator('[data-study-label]').isVisible());
  }
  if(index===0&&i===0)await page.locator(controls).screenshot({path:'study-'+width+'-'+mode+'.png'});
 };
 await clickStudy('open');await ready();
 assert.equal(await page.locator('[data-study-ring]').isVisible(),false);
 await clickStudy('bird-choice');await part(quiet?1:0);
 assert((await page.locator('[data-study-line]').innerText()).includes('この子が えらんだよ'));
 await clickStudy(quiet?'part-1':'part-2');await part(quiet?0:1);
 assert.equal(await page.locator(controls+' button').count(),1);
 await clickStudy('close');await clickStudy('open');await ready();
 await clickStudy('part-1');await part(0);await clickStudy('close');
 await t('[data-home-furniture-action="open"]');
 await t('[data-home-furniture-item="'+id+'"]');
 await t('[data-home-furniture-item="'+w.decor.equipped.bath+'"]');
 const expected=(await import('./src/home-care-response.js')).homeFurnitureChoice(w,adult,[id,w.decor.equipped.bath]);
 if(quiet)assert.equal(expected.slot,null);
 else assert.equal(expected.slot,'toy');
 if(expected.slot===null){
   await page.locator('[data-home-furniture-result="rest"]').waitFor();
   assert.equal(await page.locator(controls).count(),0);
 }else{
 await page.locator('[data-home-furniture-result="toy"] [data-toy-study="furniture"]').waitFor();
 await clickStudy('open');await ready();await clickStudy('part-2');await part(1);
 await clickStudy('close');
 }
 assert.deepEqual(await save(),w);assert.deepEqual(errors,[]);
 if(index===1){
   await t('[data-home-furniture-action="close"]');
   await clickStudy('open');await ready();
   const size=width===320?{width:240,height:480}:{width:568,height:320};
   await page.setViewportSize(size);
   await page.addStyleTag({content:'html{font-size:200% !important}'});
   await ready();
   await clickStudy('bird-choice');await part(quiet?1:0);
   assert(await page.locator(controls+' button').evaluateAll(bs=>bs.every(b=>b.scrollWidth<=b.clientWidth+1)));
   await clickStudy('close');
   assert.deepEqual(await save(),w);assert.deepEqual(errors,[]);
   console.log('LARGE TEXT PASS',size.width,mode);
 }
 if(index===0){
   await t('[data-home-furniture-action="close"]');
   await clickStudy('open');await ready();
   const old=await page.locator('[data-study-action="bird-choice"]').elementHandle();
   await clickStudy('close');await clickStudy('open');await ready();
   await old.evaluate(b=>b.click());
   assert.equal(await page.locator('[data-study-line]').textContent(),'');
   await page.evaluate(()=>new Promise((ok,fail)=>{
     const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onsuccess=()=>{
       const tx=req.result.transaction('world','readwrite'),s=tx.objectStore('world'),r=s.get('current');
       r.onsuccess=()=>{const next=r.result;next.revision++;s.put(next,'current')};tx.oncomplete=ok;tx.onabort=fail;
     };
   }));
   await page.evaluate(()=>document.querySelector('[data-study-action="bird-choice"]')?.click());
   await page.locator('[data-study-line]').waitFor({state:'detached'});
   assert.deepEqual(await save(),{...w,revision:w.revision+1});assert.deepEqual(errors,[]);
 }
 seen++;console.log('TOY PASS',width,mode,id,quiet);
 }catch(err){console.log(width,mode,index,errors,await page.locator('body').innerText().then(s=>s.slice(-330)));await page.screenshot({path:'error-study.png'});throw err}
 await context.close();
}
assert.equal(seen,15*widths.length*modes.length);
}finally{await browser.close()}
})();
