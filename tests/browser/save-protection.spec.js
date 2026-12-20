import {test,expect} from '@playwright/test';
import {fixture,NOW,exact} from '../fixtures/preservation.js';
import {serializeWorld,readCompatibleWorld,prepareWorldReplacement,renameBird} from '../../src/engine.js';
import legacyWorld from '../fixtures/v10-gacha-world.json' with {type:'json'};
async function record(page,value){return page.evaluate(value=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('world',value?'readwrite':'readonly'),s=tx.objectStore('world'),q=value?s.put(value,'current'):s.get('current');tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=()=>reject(tx.error);};}),value);}
async function start(page,width,{height=width===402?874:740,font=16}={}){await page.clock.install({time:NOW});await page.setViewportSize({width,height});await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));},NOW);await page.goto('');const w=fixture();await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await page.clock.pauseAt(NOW+60000);if(font!==16)await page.evaluate(value=>{document.documentElement.style.fontSize=value+'px';window.dispatchEvent(new Event('resize'));},font);if(await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')!=='true')await page.locator('.game-scene-controls-toggle').click();await page.locator('#game-nav-open').click();await page.locator('#game-menu-settings').click();await page.locator('[data-game-details=management]>summary').click();exact(await record(page),w);return w;}
async function download(page){const pending=page.waitForEvent('download');await page.locator('[data-game-action=export]').click();const file=await pending,stream=await file.createReadStream(),parts=[];for await(const p of stream)parts.push(p);return Buffer.concat(parts).toString();}
for(const width of [320,375,402])test(`last committed save can be exported after quota rejection at ${width}`,async({page})=>{
 const w=await start(page,width);await page.evaluate(()=>{window.__put=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('test quota','QuotaExceededError');};});page.on('dialog',d=>d.accept());await page.locator('#game-import').setInputFiles({name:'incoming.json',mimeType:'application/json',buffer:Buffer.from(serializeWorld(fixture(500)))});await expect(page.locator('.game-overlay-message')).toContainText('test quota');exact(await record(page),w);
 const button=await page.locator('[data-game-action=export]').elementHandle();expect(await download(page)).toBe(serializeWorld(w));await expect(page.locator('[data-preservation-export-status]')).toContainText('最後に保存できた庭');expect(await button.evaluate(n=>n.isConnected&&n===document.activeElement)).toBe(true);exact(await record(page),w);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.evaluate(()=>{IDBObjectStore.prototype.put=window.__put;});
});
test('read failure reports no export and retry recovers without replacing the control',async({page})=>{
 const w=await start(page,375),button=await page.locator('[data-game-action=export]').elementHandle();let downloads=0;page.on('download',()=>downloads++);await page.evaluate(()=>{window.__get=IDBObjectStore.prototype.get;IDBObjectStore.prototype.get=function(){throw new DOMException('test read denied','SecurityError');};});await page.locator('[data-game-action=export]').click();await expect(page.locator('[data-preservation-export-status]')).toContainText('書き出せませんでした');expect(downloads).toBe(0);expect(await button.evaluate(n=>n.isConnected)).toBe(true);
 await page.evaluate(()=>{IDBObjectStore.prototype.get=window.__get;});expect(await download(page)).toBe(serializeWorld(w));exact(await record(page),w);expect(downloads).toBe(1);
});


test.describe('the current backup is a direct, fully tappable action immediately after opening management',()=>{
 test.use({hasTouch:true,reducedMotion:'reduce'});
 for(const [width,height,font] of [[320,568,16],[320,568,32],[390,844,16],[390,844,32]])test(`${width}×${height}, ${font}px text`,async({page})=>{
  const initial=await start(page,width,{height,font});
  const box=page.locator('[data-game-action=export]'),panel=page.locator('.game-panel');
  const geometry=await box.evaluate(button=>{
   const r=button.getBoundingClientRect(),p=button.closest('.game-panel').getBoundingClientRect(),summary=button.closest('details').querySelector('summary').getBoundingClientRect();
   const points=[[.5,.5],[.18,.25],[.82,.25],[.18,.75],[.82,.75]];
   return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,top:r.top,bottom:r.bottom,panelTop:p.top,panelBottom:p.bottom,afterSummary:r.top-summary.bottom,
    hits:points.map(([x,y])=>button.contains(document.elementFromPoint(r.x+x*r.width,r.y+y*r.height))),
    scrollLeft:document.documentElement.scrollWidth,windowWidth:innerWidth};
  });
  expect(geometry.w).toBeGreaterThanOrEqual(44);expect(geometry.h).toBeGreaterThanOrEqual(44);
  expect(geometry.top).toBeGreaterThanOrEqual(geometry.panelTop);
  expect(geometry.bottom).toBeLessThanOrEqual(geometry.panelBottom);
  expect(geometry.afterSummary).toBeLessThanOrEqual(24);
  expect(geometry.hits).toEqual([true,true,true,true,true]);
  expect(geometry.scrollLeft).toBeLessThanOrEqual(geometry.windowWidth+1);
  const before=await panel.evaluate(p=>p.scrollTop);
  let dialogs=0;page.on('dialog',d=>{dialogs++;void d.dismiss();});
  const pending=page.waitForEvent('download');
  // Tap coordinates visible on first expansion, no locator auto-scroll.
  await page.touchscreen.tap(geometry.x,geometry.y);
  const file=await pending,stream=await file.createReadStream(),parts=[];for await(const chunk of stream)parts.push(chunk);
  expect(Buffer.concat(parts).toString()).toBe(serializeWorld(initial));
  await expect(page.locator('[data-preservation-export-status]')).toContainText('最後に保存できた庭');
  expect(await panel.evaluate(p=>p.scrollTop)).toBe(before);
  expect(dialogs).toBe(0);expect(await page.locator('.game-reset-dialog[open]').count()).toBe(0);
  exact(await record(page),initial);
  // File warning precedes the native control, still in the open management section.
  const warning=page.locator('#game-preservation-warning'),input=page.locator('#game-import');
  await warning.scrollIntoViewIfNeeded();await expect(warning).toContainText('今の庭と入れ替わります');
  expect(await input.evaluate(input=>Boolean(document.getElementById('game-preservation-warning').compareDocumentPosition(input)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  expect((await input.boundingBox()).height).toBeGreaterThanOrEqual(44);
  exact(await record(page),initial);
 });
});


test.describe('file replacement and undo remain explicit at the shortened preservation controls',()=>{
 test.use({hasTouch:true,reducedMotion:'reduce'});
 for(const source of ['current','legacy-v10'])test(source+' cancel, confirm and undo preserve the whole synthetic garden',async({page})=>{
  const before=await start(page,320,{height:568,font:32});
  const raw=source==='current'?fixture(500):structuredClone(legacyWorld);
  if(source==='current')renameBird(raw,'b1','読み込む庭');
  const incoming=readCompatibleWorld(raw,NOW);
  const file={name:'synthetic-'+source+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(raw))};
  const input=page.locator('#game-import'),management=page.locator('[data-game-details=management]');
  await expect(page.locator('#game-preservation-warning')).toContainText('今の庭と入れ替わります');
  let confirmation;
  page.once('dialog',async d=>{confirmation=d.message();await d.dismiss();});
  await input.setInputFiles(file);
  await expect.poll(()=>confirmation).toContain('今の庭と入れ替えます');
  expect(confirmation).toContain(before.birds[0].name);
  expect(confirmation).toContain(incoming.birds[0].name);
  await expect(input).toHaveValue('');
  exact(await record(page),before);
  expect(await download(page)).toBe(serializeWorld(before));

  confirmation=undefined;
  page.once('dialog',async d=>{confirmation=d.message();await d.accept();});
  await input.setInputFiles(file);
  await expect(page.locator('.game-overlay-message')).toContainText('保存ファイルから庭を復元しました');
  expect(confirmation).toContain('今の庭と入れ替えます');
  const restored=await record(page);
  expect(restored.worldId).not.toBe(before.worldId);expect(restored.worldId).not.toBe(incoming.worldId);
  exact(restored,prepareWorldReplacement(before,incoming,NOW,restored.worldId));
  // Independent comparisons of the actual persisted identity and history,
  // alongside the full replacement contract including rebased wall clocks.
  expect(restored.birds.map(b=>[b.id,b.name,b.parents,b.partner])).toEqual(incoming.birds.map(b=>[b.id,b.name,b.parents,b.partner]));
  expect(restored.events).toEqual(incoming.events);expect(restored.journal).toEqual(incoming.journal);
  expect(restored.tick).toBe(incoming.tick);expect(restored.seed).toBe(incoming.seed);
  expect(restored.decor).toEqual(incoming.decor);expect(restored.economy.gold).toBe(incoming.economy.gold);
  if(!await management.evaluate(d=>d.open))await management.locator(':scope > summary').click();
  expect(await download(page)).toBe(serializeWorld(restored));

  page.once('dialog',d=>d.dismiss());
  await page.locator('[data-game-action=restore-before-import]').click();
  exact(await record(page),restored);
  page.once('dialog',d=>d.accept());
  await page.locator('[data-game-action=restore-before-import]').click();
  await expect(page.locator('.game-overlay-message')).toContainText('読み込み前の庭に戻しました');
  const undone=await record(page);
  expect(undone.worldId).not.toBe(restored.worldId);expect(undone.worldId).not.toBe(before.worldId);
  exact(undone,prepareWorldReplacement(restored,before,NOW,undone.worldId));
  if(!await management.evaluate(d=>d.open))await management.locator(':scope > summary').click();
  expect(await download(page)).toBe(serializeWorld(undone));
 });
});


test.describe('recovery is within a single panel scroll and old record tools stay separate',()=>{
 test.use({hasTouch:true,reducedMotion:'reduce'});
 for(const [width,height,font] of [[320,568,16],[320,568,32],[390,844,16],[390,844,32]])test(`restore at ${width}×${height}, ${font}px text`,async({page})=>{
  const initial=await start(page,width,{height,font});
  const undo=page.locator('[data-game-action=restore-before-import]'),panel=page.locator('.game-panel'),legacy=page.locator('[data-game-details=preservation-legacy]');
  const geometry=await undo.evaluate(button=>{const r=button.getBoundingClientRect(),p=button.closest('.game-panel').getBoundingClientRect();return{remaining:Math.max(0,r.bottom-p.bottom),panelHeight:p.height,w:r.width,h:r.height};});
  expect(geometry.remaining).toBeLessThanOrEqual(geometry.panelHeight);expect(geometry.w).toBeGreaterThanOrEqual(44);expect(geometry.h).toBeGreaterThanOrEqual(44);
  await expect(legacy).not.toHaveAttribute('open','');await expect(legacy.locator('button').first()).toBeHidden();
  await undo.scrollIntoViewIfNeeded();
  const hits=await undo.evaluate(b=>{const r=b.getBoundingClientRect();return [[.5,.5],[.18,.25],[.82,.25],[.18,.75],[.82,.75]].map(([x,y])=>b.contains(document.elementFromPoint(r.x+x*r.width,r.y+y*r.height)));});
  expect(hits).toEqual([true,true,true,true,true]);
  let dialogs=0;page.on('dialog',d=>{dialogs++;void d.dismiss();});
  const bounds=await undo.boundingBox();await page.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  await expect(page.locator('.game-overlay-message')).toContainText('まだ読み込み前の庭はありません');
  expect(dialogs).toBe(0);exact(await record(page),initial);
  await expect(page.locator('#game-reset-open')).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
 test('all seven legacy originals download exact bytes from their existing keys; no current save writes',async({page})=>{
  const initial=await start(page,320,{height:568,font:32});
  const disclosure=page.locator('[data-game-details=preservation-legacy]');
  await disclosure.locator('summary').click();await expect(disclosure).toHaveAttribute('open','');
  const actions=[
   ['export-tour-migration',20,'buncho-before-garden-tour-v20.json'],
   ['export-ending-migration',19,'buncho-before-ending-records-v19.json'],
   ['export-care-migration',15,'buncho-before-care-rules.json'],
   ['export-away-migration',14,'buncho-before-away-reports.json'],
   ['export-growth-migration',13,'buncho-before-growth-update.json'],
   ['export-household-migration',12,'buncho-before-household-gold.json'],
   ['export-migration',11,'buncho-before-clock-update.json']
  ];
  const status=disclosure.locator('[data-preservation-legacy-status]');
  for(const [action,version,filename] of actions){
   const button=disclosure.locator('[data-game-action='+action+']');
   await button.click();await expect(status).toContainText('この更新前の保存はありません');
   expect(await status.evaluate((s,a)=>s.previousElementSibling?.dataset.gameAction===a,action)).toBe(true);
   const saved=fixture(800+version);
   await page.evaluate(({saved,version})=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onsuccess=()=>{const db=r.result,tx=db.transaction('world','readwrite');tx.objectStore('world').put(saved,'migration-backup-v'+version);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};r.onerror=()=>reject(r.error);}),{saved,version});
   const pending=page.waitForEvent('download');await button.click();const file=await pending;
   expect(file.suggestedFilename()).toBe(filename);const stream=await file.createReadStream(),parts=[];for await(const part of stream)parts.push(part);
   expect(Buffer.concat(parts).toString()).toBe(JSON.stringify(saved));
   await expect(status).toContainText('更新前の原本のダウンロードを始めました');
   exact(await record(page),initial);
  }
  await disclosure.locator('summary').click();await expect(disclosure.locator('button').first()).toBeHidden();exact(await record(page),initial);
 });
});

test.describe('retry opening a saved garden after a temporary startup failure',()=>{
 test.use({hasTouch:true,reducedMotion:'reduce'});
 for(const [width,height,font,kind] of [[320,568,16,'write'],[320,568,32,'write'],[568,320,32,'read']])test(`${width}×${height}, ${font}px text, ${kind} failure`,async({page})=>{
  await page.clock.install({time:NOW});
  await page.setViewportSize({width,height});
  await page.addInitScript(({now,font})=>{
   Date.now=()=>now;
   localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
   localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
   localStorage.setItem('buncho-game-device-choice-v1','continue');
   document.addEventListener('DOMContentLoaded',()=>{document.documentElement.style.fontSize=font+'px';},{once:true});
   const transaction=IDBDatabase.prototype.transaction;
   IDBDatabase.prototype.transaction=function(stores,mode,...rest){
    const fault=sessionStorage.getItem('qa-startup-fault');
    if(this.name==='buncho-ureshi-garden-v1'&&(fault==='read'||fault==='write'&&mode==='readwrite'))
     throw new DOMException('synthetic startup fault',fault==='write'?'QuotaExceededError':'SecurityError');
    return transaction.call(this,stores,mode,...rest);
   };
  },{now:NOW,font});
  await page.goto('');
  const w=fixture();
  await record(page,w);
  await page.evaluate(k=>sessionStorage.setItem('qa-startup-fault',k),kind);
  await page.goto('game/?qa=initial-retry');
  const recovery=page.locator('.game-start-recovery'),retry=recovery.getByRole('button',{name:'もういちど開く'});
  await expect(recovery.getByRole('heading',{name:'保存を開けませんでした'})).toBeVisible();
  await expect(recovery).toContainText('いまの保存は削除していません。');
  await expect(page.locator('.game-main')).toHaveCount(0);
  await expect(page.locator('.game-scene-controls-toggle')).toBeHidden();
  if(kind==='write'){
   expect(await record(page)).toEqual(w);
   const pending=page.waitForEvent('download');
   await recovery.getByRole('button',{name:'最後の保存を書き出す'}).click();
   const file=await pending,stream=await file.createReadStream(),parts=[];
   for await(const chunk of stream)parts.push(chunk);
   expect(Buffer.concat(parts).toString()).toBe(serializeWorld(w));
   expect(await record(page)).toEqual(w);
  }else await expect(recovery.locator('[data-rescue-download]')).toHaveCount(0);
  await retry.scrollIntoViewIfNeeded();
  const hit=await retry.evaluate(button=>{
   const r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   return {x,y,w:r.width,h:r.height,hits:[[.5,.5],[.18,.25],[.82,.25],[.18,.75],[.82,.75]].map(([u,v])=>button.contains(document.elementFromPoint(r.x+u*r.width,r.y+v*r.height))),wide:document.documentElement.scrollWidth<=innerWidth+1};
  });
  expect(hit.w).toBeGreaterThanOrEqual(44);expect(hit.h).toBeGreaterThanOrEqual(44);
  expect(hit.hits).toEqual([true,true,true,true,true]);expect(hit.wide).toBe(true);
  // Retry while still unavailable: no new world or destructive action.
  await Promise.all([page.waitForEvent('framenavigated',f=>f===page.mainFrame()),page.touchscreen.tap(hit.x,hit.y)]);
  await expect(recovery).toBeVisible();
  await expect(page).toHaveURL(/\/game\/\?qa=initial-retry$/);
  await page.evaluate(()=>sessionStorage.removeItem('qa-startup-fault'));
  expect(await record(page)).toEqual(w);
  await retry.click();
  await expect(page.locator('.game-main .game-room')).toBeVisible();
  await expect(recovery).toHaveCount(0);
  await expect(page).toHaveURL(/\/game\/\?qa=initial-retry$/);
  exact(await record(page),w);
 });
});

test.describe('unexpected game mount rejection has an explicit safe retry',()=>{
 test.use({hasTouch:true,reducedMotion:'reduce'});
 for(const [width,height,font,phase] of [[320,568,16,'early'],[320,568,32,'late'],[568,320,32,'late']])test(`${width}×${height}, ${font}px text, ${phase} mount fault`,async({page})=>{
  await page.clock.install({time:NOW});
  await page.setViewportSize({width,height});
  await page.addInitScript(({now,font})=>{
   Date.now=()=>now;
   localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
   localStorage.setItem('buncho.music.v1','{"enabled":false}');
   localStorage.setItem('buncho-game-device-choice-v1','continue');
   document.addEventListener('DOMContentLoaded',()=>{document.documentElement.style.fontSize=font+'px';},{once:true});
   const fault=phase=>{
    if(sessionStorage.getItem('qa-mount-fault')!==phase)return;
    sessionStorage.setItem('qa-mount-attempts',String(Number(sessionStorage.getItem('qa-mount-attempts')||0)+1));
    throw new Error('synthetic mount fault '+phase);
   };
   const innerHTML=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
   Object.defineProperty(Element.prototype,'innerHTML',{...innerHTML,set(value){
    if(this.id==='game-root'&&String(value).includes('class="game-loading"'))fault('early');
    return innerHTML.set.call(this,value);
   }});
   const dispatch=Document.prototype.dispatchEvent;
   Document.prototype.dispatchEvent=function(event){
    if(event.type==='buncho-game-ready')fault('late');
    return dispatch.call(this,event);
   };
   const transaction=IDBDatabase.prototype.transaction;
   IDBDatabase.prototype.transaction=function(stores,mode,...rest){
    if(this.name==='buncho-ureshi-garden-v1'&&mode==='readwrite')
     sessionStorage.setItem('qa-mount-writes',String(Number(sessionStorage.getItem('qa-mount-writes')||0)+1));
    return transaction.call(this,stores,mode,...rest);
   };
  },{now:NOW,font});
  await page.goto('');
  const world=fixture();
  await record(page,world);
  await page.evaluate(phase=>{sessionStorage.setItem('qa-mount-fault',phase);sessionStorage.setItem('qa-mount-attempts','0');sessionStorage.setItem('qa-mount-writes','0');},phase);
  const path='game/?qa=mount-retry';
  await page.goto(path);
  const recovery=page.locator('.game-start-recovery'),retry=recovery.getByRole('button',{name:'もういちど開く'});
  await expect(recovery.getByRole('heading',{name:'ゲームを開けませんでした'})).toBeVisible();
  await expect(recovery).not.toContainText('synthetic mount fault');
  await expect(recovery.locator('button')).toHaveCount(1);
  await expect(page.locator('.game-main')).toHaveCount(0);
  await expect(page.locator('.game-scene-controls-toggle')).toBeHidden();
  expect(await record(page)).toEqual(world);
  const counters=()=>page.evaluate(()=>({attempts:Number(sessionStorage.getItem('qa-mount-attempts')),writes:Number(sessionStorage.getItem('qa-mount-writes'))}));
  const before=await counters();expect(before.attempts).toBe(1);
  // No background save transactions, new attempts or repaint after a partial mount.
  await page.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('resize'));});
  await page.clock.fastForward(10000);
  expect(await counters()).toEqual(before);
  await expect(recovery).toBeVisible();
  await retry.scrollIntoViewIfNeeded();
  const hit=await retry.evaluate(button=>{
   const r=button.getBoundingClientRect();
   return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,hits:[[.5,.5],[.18,.25],[.82,.25],[.18,.75],[.82,.75]].map(([u,v])=>button.contains(document.elementFromPoint(r.x+u*r.width,r.y+v*r.height))),wide:document.documentElement.scrollWidth<=innerWidth+1};
  });
  expect(hit.w).toBeGreaterThanOrEqual(44);expect(hit.h).toBeGreaterThanOrEqual(44);expect(hit.hits).toEqual([true,true,true,true,true]);expect(hit.wide).toBe(true);
  await Promise.all([page.waitForEvent('framenavigated',f=>f===page.mainFrame()),page.touchscreen.tap(hit.x,hit.y)]);
  await expect(recovery).toBeVisible();
  expect((await counters()).attempts).toBe(2);
  await expect(page).toHaveURL(/\/game\/\?qa=mount-retry$/);
  expect(await record(page)).toEqual(world);
  await page.evaluate(()=>sessionStorage.removeItem('qa-mount-fault'));
  await retry.click();
  await expect(page.locator('.game-main .game-room')).toBeVisible();
  await expect(recovery).toHaveCount(0);
  await expect(page).toHaveURL(/\/game\/\?qa=mount-retry$/);
  exact(await record(page),world);
 });
});
