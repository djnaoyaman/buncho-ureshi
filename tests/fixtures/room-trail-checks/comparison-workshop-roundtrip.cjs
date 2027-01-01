// Private synthetic browser fixture. Full original mountGame -> original app transfer
// -> mountStudio, with a tiny local document shell and no actual user's data/assets.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin='https://synthetic.invalid',storeKey='buncho-ureshi-studio-v1',transferKey='buncho-studio-transfer:/';
const readRecord=(page,key)=>page.evaluate(key=>new Promise((ok,fail)=>{const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onerror=()=>fail(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world'),r=tx.objectStore('world').get(key);tx.oncomplete=()=>{db.close();ok(r.result)};tx.onerror=()=>fail(tx.error)}}),key);
const readWorld=page=>readRecord(page,'current');
const writeWorld=(page,w,key='current')=>page.evaluate(([w,key])=>new Promise((ok,fail)=>{const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>fail(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world','readwrite');tx.objectStore('world').put(w,key);tx.oncomplete=()=>{db.close();ok()};tx.onerror=()=>fail(tx.error)}}),[w,key]);
const raw=page=>page.evaluate(k=>localStorage.getItem(k),storeKey);
const until=async(fn,check,desc)=>{for(let i=0;i<60;i++){const v=await fn();if(check(v))return v;await new Promise(r=>setTimeout(r,100))}throw Error('timeout '+desc)};
const scenarios=[
 {name:'320-water-keep',width:320,focus:'water',action:'keep'},
 {name:'390-birds-apply-undo-return',width:390,focus:'birds',action:'apply'},
 {name:'320-archive-water',width:320,focus:'water',action:'apply',archive:true},
 {name:'390-v25-birds',width:390,focus:'birds',action:'apply',old:true},
 {name:'320-revision-change',width:320,focus:'water',action:'stale'},
 {name:'390-replaced-world',width:390,focus:'birds',action:'replace'},
 {name:'320-invalid-prior',width:320,focus:'water',action:'invalid'},
 {name:'390-two-water-mirror-selection',width:390,focus:'birds',action:'apply',twoWater:true},
 {name:'390-older-tab-draft-change',width:390,focus:'water',action:'external'},
 {name:'320-capacity-write-failure',width:320,focus:'birds',action:'quota'},
 {name:'390-rotate-confirm-undo-reload',width:390,focus:'birds',action:'apply',rotate:true,reload:true},
];
async function run(browser,s,make){
 const context=await browser.newContext({viewport:{width:s.width,height:s.width===320?568:844},screen:{width:s.width,height:s.width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'});
 const f=make(s),page=await context.newPage(),errors=[],missing=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',s.name,e.stack)});
 page.setDefaultTimeout(8000);
 await context.route('**/*',async r=>{
  const u=new URL(r.request().url()),p=u.pathname;
  if(u.origin!==origin)return r.abort();
  if(p==='/fixture-seed')return r.fulfill({contentType:'text/html',body:'<!doctype html><html><body>synthetic setup</body></html>'});
  if(['/game/','/studio/','/encyclopedia/'].includes(p))return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><head><base href="/"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="canonical" href="'+origin+p+'"><link rel="manifest" href="/site.webmanifest"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/game.css"><link rel="stylesheet" href="/src/studio.css"></head><body><a class="skip-link" href="#main">本文</a><header class="site-header"><a id="brand" href="/">文鳥図鑑</a><button id="menu-toggle" aria-expanded="false">メニュー</button><nav id="menu" hidden><a href="/studio/">工房</a><form id="site-search"><input id="global-query" name="query"></form></nav></header><main id="main" tabindex="-1"></main><div id="status" role="status"></div><footer class="site-footer"><div class="footer-bottom">合成fixture</div></footer><script type="module" src="/src/app.js"></script></body></html>'});
  if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync('.'+p))return r.fulfill({path:'.'+p,contentType:p.endsWith('.js')?'text/javascript':'text/css'});
  if(p.endsWith('.js'))missing.push(p);
  return r.fulfill({status:404,body:''});
 });
 try{
  await page.addInitScript(n=>{Date.now=()=>n;Math.random=()=>.99;localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho-game-device-choice-v1','continue');},f.world.lastUpdated);
  await page.goto(origin+'/fixture-seed');await writeWorld(page,f.disk);
  const backup=structuredClone(f.world);backup.worldId+='-synthetic-backup';
  await writeWorld(page,backup,'reset-backup');await writeWorld(page,backup,'before-file-import');
  const prior=s.action==='invalid'?'{"version":0,"synthetic":"KEEP"}':f.raw;
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[storeKey,prior]);
  await page.goto(origin+'/game/');
  await page.locator('#game-open-bird').waitFor({state:'attached'});
  const t=async q=>page.locator(q).first().tap();
  const openDiary=async()=>{
   if(await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await t('.game-scene-controls-toggle');
   await t('#game-open-bird');await t('[data-game-panel="profile"]:visible');await t('[data-diary-bird="'+f.subject+'"][data-game-panel="diary"]');await t('[data-trail] summary');
  };
  await openDiary();
  const before=await readWorld(page);
  const source=s.twoWater?f.other:f.wa, first=s.twoWater?f.wa:f.gl;
  assert.equal(before.version,26);
  if(s.old)assert.deepEqual(await readRecord(page,'migration-backup-v25'),f.disk);
  assert.deepEqual(before.journal,f.world.journal);assert.deepEqual(before.birds,f.world.birds);assert.deepEqual(before.archive,f.world.archive);
  await t('[data-trail-pick="'+first+'"]');await t('[data-trail-pick="'+source+'"]');
  const target='#game-water-diary-'+source;
  assert.equal(await page.locator('[data-trail-pick="diary/'+source+'"]').count(),1);
  assert.equal(await page.locator('[data-trail-pick="diary/'+f.gl+'"]').count(),0);
  if(s.twoWater)assert.equal(await page.locator('[data-trail-pick="diary/'+f.wa+'"]').count(),1);
  await t('[data-trail-pick="diary/'+source+'"]');
  assert.equal(await page.evaluate(()=>document.activeElement?.closest('[data-water-diary-card]')?.dataset.waterDiaryCard),source);
  await t(target+' [data-trail-return="'+source+'"]');
  assert.equal(await page.evaluate(()=>document.activeElement?.hasAttribute('data-trail-body')),true);
  await t('[data-trail-pick="diary/'+source+'"]');
  const paint=page.locator(target+' [data-water-paint]');
  assert.equal(await paint.getAttribute('data-water-paint'),f.subject);
  assert.ok(await paint.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&[...e.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=44)));
  assert.deepEqual(await readWorld(page),before);
  await t(target+' [data-water-focus="'+s.focus+'"]');
  await page.waitForURL('**/studio/');
  await page.locator('[data-studio="incoming-card"]').waitFor({state:'visible'});
  assert.equal(await raw(page),prior);assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),transferKey),null);
  assert.ok((await page.locator('[data-studio="incoming-card"]').innerText()).includes(s.focus==='water'?'水べの けしき':'ふたりの きろく'));
  assert.deepEqual(await readWorld(page),before);
  if(s.rotate){
   // Rotate the actual CSS viewport while the one-shot handoff is pending.
   // This is viewport simulation, not a physical device orientation event.
   await page.setViewportSize({width:844,height:390});
   assert.ok(await page.locator('[data-studio="incoming-card"]').isVisible());assert.equal(await raw(page),prior);
   await page.setViewportSize({width:s.width,height:844});
   assert.ok(await page.locator('[data-studio="incoming-card"]').isVisible());assert.equal(await raw(page),prior);
  }
  if(s.action==='keep'){
   await t('[data-action="keep-work"]');assert.equal(await page.locator('[data-studio="incoming-card"]').isVisible(),false);assert.equal(await raw(page),prior);
  }else{
   let expected=before;
   if(s.action==='stale'||s.action==='replace'){
    expected=structuredClone(before);if(s.action==='stale')expected.revision++;else expected.worldId+='-synthetic-replaced';
    await writeWorld(page,expected);
   }
   let otherRaw=null;
   if(s.action==='external'){
    const other=await context.newPage();await other.goto(origin+'/fixture-seed');
    otherRaw=prior.replace('わたしの 前の作品','別のタブの作品');assert.notEqual(otherRaw,prior);
    await other.evaluate(([k,v])=>localStorage.setItem(k,v),[storeKey,otherRaw]);await other.close();
   }
   if(s.action==='quota'){
    await page.evaluate(k=>{const real=Storage.prototype.setItem;Storage.prototype.setItem=function(key,val){if(key===k)throw new DOMException('fixture quota','QuotaExceededError');return real.call(this,key,val)}},storeKey);
   }
   await t('[data-action="use-card"]');
   if(s.action==='stale'||s.action==='replace'||s.action==='external'){
    await page.locator('[data-studio="status"]').filter({hasText:'今の絵は そのまま'}).waitFor({state:'visible'});
    assert.equal(await raw(page),otherRaw??prior);assert.deepEqual(await readWorld(page),expected);
   }else{
    await page.locator('[data-water-transcript]').waitFor({state:'visible'});
    const words=await page.locator('[data-water-transcript]').innerText();assert.ok(words.includes('番号 '+f.subject.slice(1))&&words.includes('番号 '+f.peer.slice(1)));
    assert.ok(words.includes('成長段階'));
    if(s.action==='invalid'||s.action==='quota')assert.equal(await raw(page),prior);
    else{
     const changed=JSON.parse(await until(()=>raw(page),r=>r!==prior,'new draft saved'));
     assert.ok(changed.items.every(o=>o.id.startsWith('c-water-'+source+'-'+s.focus+'-')));
     assert.equal(changed.background,s.focus==='water'?4:7);
     assert.equal(changed.items.filter(o=>o.kind==='bird').length,2);
     await t('[data-action="undo"]');await until(()=>raw(page),r=>r===prior,'native undo restores original bytes');
     assert.equal(await page.locator('[data-water-transcript]').isVisible(),false);
     if(s.reload){
      await page.reload();await page.locator('[data-studio="title"]').waitFor({state:'visible'});
      assert.equal(await page.locator('[data-studio="title"]').inputValue(),JSON.parse(prior).title);
      assert.equal(await raw(page),prior);assert.equal(await page.locator('[data-studio="incoming-card"]').isVisible(),false);
      assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),transferKey),null);
     }
    }
    assert.deepEqual(await readWorld(page),before);
   }
  }
  if(!['stale','replace','invalid','external','quota'].includes(s.action)){
   await page.goBack({waitUntil:'domcontentloaded'});
   await page.waitForURL('**/game/');await page.locator('#game-open-bird').waitFor({state:'attached'});
   // Native browser Back may preserve the mounted diary or restore the home.
   if(!(await page.locator('[data-trail]').isVisible()))await openDiary();
   const journal=await readWorld(page);assert.deepEqual(journal,before);assert.equal(await raw(page),prior);
  }
  assert.deepEqual(await readRecord(page,'reset-backup'),backup);assert.deepEqual(await readRecord(page,'before-file-import'),backup);
  if(s.old)assert.deepEqual(await readRecord(page,'migration-backup-v25'),f.disk);
  assert.deepEqual(missing,[]);assert.deepEqual(errors,[]);
  console.log('PASS',s.name,'World structural equality / native transition / draft raw verified');
 }catch(e){console.log('FAIL',s.name,e.message,'missing JS',missing,'url',page.url());console.log((await page.locator('body').innerText().catch(()=>'' )).slice(-500));await page.screenshot({path:'failure-'+s.name+'.png'}).catch(()=>{});throw e}
 finally{await context.close()}
}
(async()=>{
 const {makeRoundtripFixture}=await import('./roundtrip-fixture.mjs');
 const engine=process.env.BROWSER==='webkit'?webkit:chromium;
 const browser=await engine.launch(engine===chromium?{...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),args:['--no-sandbox']}:{});
 const selected=scenarios.filter(s=>!process.argv[2]||s.name===process.argv[2]);if(!selected.length)throw Error('Unknown roundtrip scenario');let pass=0,fail=0;try{for(const s of selected){try{await run(browser,s,makeRoundtripFixture);pass++}catch{fail++}}}finally{await browser.close()}console.log(JSON.stringify({pass,fail}));if(fail)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
