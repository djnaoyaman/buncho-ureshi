import {test,expect} from '@playwright/test';
import {createWorld,createBird,renameBird,validateWorld} from '../../src/engine.js';
import {awayText,returnMemory} from '../../src/away-reports.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';
import {advanceObservedWorld} from '../../src/away-session.js';
test.use({hasTouch:true,reducedMotion:'reduce'});
const record=(page,w)=>page.evaluate(w=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('buncho-ureshi-garden-v1',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('world',w?'readwrite':'readonly'),s=t.objectStore('world'),q=w?s.put(w,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)};
}),w);
async function menu(page){
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('[data-game-open-menu]').tap();
}
for(const [width,height,font,mixed] of [[320,568,16,false],[320,667,32,false],[430,932,32,false],[375,667,16,true]])test(`return letter ${width}x${height} ${font}px mixed=${mixed}`,async({page},info)=>{
 const w=colorPlayWorld(),id=w.birds[0].id;
 if(mixed)createBird(w,{home:'resident'});
 w.birds.forEach(b=>{renameBird(w,b.id,'もち');b.action={kind:'rest',target:null,startedTick:0};});
 const reports=Array.from({length:7},(_,i)=>{
  const at=NOW-(6-i)*86400000;
  return {day:new Date(at).toISOString().slice(0,10),at,kind:'family',birdId:mixed&&i>=3?w.birds[1].id:id,name:'もち'};
 });
 w.away={version:1,seenAt:NOW,lastDay:reports.at(-1).day,readDay:null,reports};
 validateWorld(w);
 await page.setViewportSize({width,height});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.analytics.disabled','1');
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
 },NOW);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await page.evaluate(font=>{document.documentElement.style.fontSize=font+'px';window.dispatchEvent(new Event('resize'));},font);
 const note=page.locator('.game-main>.game-welcome'),summary=note.locator('#game-away-summary'),read=note.locator('#game-welcome-read');
 await expect(note).toHaveCount(1);
 const before=await record(page);
 if(await read.isVisible())await read.tap();
 else if(!await summary.isVisible()){await menu(page);await page.locator('.game-menu-letter').tap();}
 await expect(summary).toBeVisible();await expect(summary).toContainText('7件');
 await summary.tap();
 const list=note.locator('[data-away-reports]'),dates=list.locator('time');
 await expect(list.locator('li')).toHaveCount(mixed?2:1);
 expect(await dates.evaluateAll(nodes=>nodes.map(n=>n.dateTime))).toEqual(reports.map(r=>r.day));
 expect(await list.locator('.game-away-text').allTextContents()).toEqual(Array(mixed?2:1).fill(awayText(reports[0])));
 expect(await note.evaluate(n=>n.scrollWidth<=n.clientWidth+1)).toBe(true);
 const body=note.locator('.game-letter-body');
 expect(await body.evaluate(n=>n.scrollWidth<=n.clientWidth+1)).toBe(true);
 for(const date of await dates.all()){
  await date.scrollIntoViewIfNeeded();
  expect(await date.evaluate(n=>{const r=n.getBoundingClientRect(),h=n.closest('.game-letter-body').getBoundingClientRect();return r.left>=h.left-1&&r.right<=h.right+1&&r.top>=h.top-1&&r.bottom<=h.bottom+1&&parseFloat(getComputedStyle(n).fontSize)>=14;})).toBe(true);
 }
 const close=note.locator('#game-welcome-close');await expect(close).toBeVisible();
 const box=await close.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);expect(box.width).toBeGreaterThanOrEqual(44);
 expect(await close.evaluate(n=>{const b=n.getBoundingClientRect();return n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));})).toBe(true);
 expect(await record(page)).toEqual(before);
 await page.screenshot({path:info.outputPath('welcome-away-presentation.png')});
 await close.tap();await expect(note).toHaveCount(0);
 const after=await record(page);
 expect(after).toEqual({...before,revision:before.revision+1,offlineSummary:null,away:{...before.away,readDay:reports.at(-1).day}});
 await menu(page);await page.locator('#game-menu-diary').tap();
 const history=page.locator('.game-away-history');
 await history.locator('summary').tap();
 await expect(history.locator('li')).toHaveCount(7);
 expect(await history.locator('time').evaluateAll(nodes=>nodes.map(n=>n.dateTime))).toEqual(reports.map(r=>r.day));
 expect(await record(page)).toEqual(after);
});

for(const days of [1,7,30])test(`return after ${days} days preserves a family’s saved food and energy`,async({page})=>{
 const w=colorPlayWorld(),other=createBird(w,{home:'resident',sex:'male'}),at=NOW+days*86400000;
 renameBird(w,w.birds[0].id,'おもちテスト');renameBird(w,other.id,'そらテスト');
 w.birds[0].needs.food=80;w.birds[0].needs.energy=60;other.needs.food=55;other.needs.energy=95;
 validateWorld(w);await page.setViewportSize({width:375,height:667});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.analytics.disabled','1');
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
 },at);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect.poll(async()=>(await record(page))?.careRules?.seenAt).toBe(at);
 const check=async()=>{
  const after=await record(page);
  expect(after.birds).toEqual(w.birds);
  for(const key of ['worldId','seed','tick','clock','journal','decor','studio','gems','archive','events'])expect(after[key],key).toEqual(w[key]);
  expect(after.economy.gold).toBe(w.economy.gold);
  expect(after.lifecycle.birds.every(b=>!b.death&&!b.condition)).toBe(true);
  validateWorld(after);
 };
 await check();await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await check();
});

for(const days of [1,7,30])test(`return after ${days} days keeps the floor and starts no illness from absence alone`,async({page})=>{
 const w=colorPlayWorld(),at=NOW+days*86400000;
 w.paused=false;w.care.cleanliness=20;w.birds[0].needs.food=w.birds[0].needs.energy=40;
 renameBird(w,w.birds[0].id,'おもちテスト');
 w.lifecycle.birds[0].dirtySinceAt=w.lifecycle.birds[0].lowSinceAt=NOW;
 validateWorld(w);await page.setViewportSize({width:375,height:667});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.analytics.disabled','1');
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
 },at);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect.poll(async()=>(await record(page))?.careRules?.seenAt).toBe(at);
 const check=async()=>{
  const after=await record(page),life=after.lifecycle.birds[0];
  expect(after.care).toEqual(w.care);expect(life.condition).toBeNull();expect(life.death).toBeNull();
  expect(life.lastCareAt).toBe(w.lifecycle.birds[0].lastCareAt);
  expect(after.birds[0].id).toBe(w.birds[0].id);expect(after.birds[0].name).toBe(w.birds[0].name);
  expect(after.tick).toBe(w.tick+days*1440);expect(after.seed).toBe(w.seed);
  expect(after.clock).toEqual(w.clock);expect(after.decor).toEqual(w.decor);expect(after.studio).toEqual(w.studio);
  expect(after.economy.gold).toBe(w.economy.gold);validateWorld(after);
 };
 await check();await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await check();
});

test('seven days away leave both allowances available without care; reload does not duplicate',async({page})=>{
 const w=colorPlayWorld(),at=Date.parse('2026-12-28T12:00:00+09:00');
 w.care.cleanliness=20;w.birds[0].needs.food=w.birds[0].needs.energy=40;
 validateWorld(w);await page.setViewportSize({width:375,height:667});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.analytics.disabled','1');
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
 },at);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect.poll(async()=>(await record(page))?.careRules?.seenAt).toBe(at);
 const before=await record(page);
 await menu(page);
 const summary=page.locator('#game-household-summary'),gems=page.locator('[data-care-base]'),gold=page.locator('[data-household-income]');
 if(!await gems.isVisible())await summary.tap();
 await expect(gems).toHaveText('240 Gemsをうけとる');await expect(gold).toHaveText('240 Goldをうけとる');
 for(const button of [gems,gold]){await expect(button).toBeEnabled();const box=await button.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);}
 await gems.tap();await expect.poll(async()=>(await record(page)).decor.points).toBe(before.decor.points+240);
 await expect(gems).toBeDisabled();await expect(gold).toBeEnabled();await gold.tap();
 await expect.poll(async()=>(await record(page)).economy.gold).toBe(before.economy.gold+240);
 await expect(gold).toBeDisabled();
 const after=await record(page);const expected=structuredClone(before);expected.revision+=2;expected.decor.points+=240;expected.decor.lifetimePoints+=240;expected.economy.gold+=240;expected.economy.lifetimeGold+=240;expected.careRules.lastBaseDay=after.careRules.day;expected.economy.household.lastClaimedDay=after.economy.day;
 expect(after).toEqual(expected);validateWorld(after);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await menu(page);if(!await gems.isVisible())await summary.tap();
 await expect(gems).toBeDisabled();await expect(gold).toBeDisabled();
 expect(await record(page)).toEqual(after);
});

for(const [label,stage,days,departed] of [
 ['adult','juvenile',7,false],['chick','egg',.5,false],['absent','juvenile',7,true]
])test(`a return letter visits the exact ${label} without marking the save read`,async({page},info)=>{
 const w=createWorld(NOW,42),b=createBird(w,{home:'resident',stage,name:'もち'}),now=NOW+days*86400000;
 renameBird(w,w.birds[0].id,'もち');
 b.personality={curiosity:25,sociability:20,caution:85};
 advanceObservedWorld(w,now,{returning:true});
 expect(returnMemory(w,now)?.birdId).toBe(b.id);
 expect(b.stage).toBe(label==='chick'?'chick':'adult');
 if(departed)w.birds.find(x=>x.id===b.id).home='departed';
 validateWorld(w);
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
 },now);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const note=page.locator('.game-main>.game-welcome'),read=note.locator('#game-welcome-read'),visit=note.locator('#game-welcome-visit');
 const sheet=page.locator('.game-bird-sheet');
 await expect(note).toHaveCount(1);
 if(await read.isVisible())await read.tap();
 else if(!await note.locator('.game-letter-body').isVisible()){await menu(page);await page.locator('.game-menu-letter').tap();}
 const before=await record(page);
 if(departed){
  await expect(visit).toHaveCount(0);
  await expect(sheet).not.toBeVisible();
  expect(await record(page)).toEqual(before);
  return;
 }
 await expect(note.locator('.game-return-memory')).toContainText(label==='chick'?'うまれたよ':'おとなの 文鳥');
 await expect(visit).toHaveAccessibleName('もちに あいにいく');
 expect((await visit.boundingBox()).height).toBeGreaterThanOrEqual(44);
 if(label==='adult'){
  await visit.evaluate(e=>{e.dataset.welcomeBird='b1';});
  await visit.tap();
  await expect(sheet).not.toBeVisible();
  await visit.evaluate((e,id)=>{e.dataset.welcomeBird=id;},b.id);
 }
 await visit.tap();
 await expect(sheet).toHaveAttribute('data-bird-id',b.id);
 await expect(sheet.locator('#game-sheet-title')).toHaveText('もち');
 if(label==='chick'){
  await expect(sheet.locator('.game-nest-watch')).toBeVisible();
  await expect(sheet.locator('[data-home-signal-offer]')).toHaveCount(0);
 }else{
  await expect(sheet.locator('.game-sheet-heading>div>div>p')).toContainText('成鳥');
  const sprite=sheet.locator('#game-care-pet .game-sprite');
  await sheet.locator('#game-signal-copy').tap();
  await expect(sprite).toHaveAttribute('data-pose','tilt');
  await sheet.locator('#game-signal-stay').tap();
  await expect(sprite).toHaveAttribute('data-pose','preen');
  await page.screenshot({path:info.outputPath('welcome-visit.png')});
 }
 await sheet.locator('#game-sheet-close').tap();
 await expect(visit).toBeVisible();await expect(visit).toBeFocused();
 expect(await record(page)).toEqual(before);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(note).toHaveCount(1);
 expect(await record(page)).toEqual(before);
});
