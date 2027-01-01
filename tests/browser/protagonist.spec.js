import {createLegacyEdWorld as createWorld} from '../fixtures/legacy-ed-world.js';
import {stripGrowthPace,withLegacyGrowth} from '../fixtures/growth-legacy.js';
import {test,expect} from '@playwright/test';
import {createBird,validateWorld,renameBird,SAVE_VERSION} from '../../src/engine.js';
import {advanceObservedWorld} from '../../src/away-session.js';
import {effectiveHealthDeadline} from '../../src/care-rules.js';
import {lifeStatus} from '../../src/life-care.js';
const NOW=Date.UTC(2026,10,4),DAY=86400000;
function seed({children=true,grandchild=false,old=false}={}){
 const w=createWorld(NOW,42);w.paused=true;w.encounters.gardenFriends.companions=['b1'];w.encounters.gardenFriends.accompany=true;w.settings.motion=false;w.settings.careSound=false;w.economy.gold=w.economy.lifetimeGold=100;
 const father=createBird(w,{home:'resident',sex:'male'});let eldest=null,youngest=null,next=null;
 if(children){w.tick=10;eldest=createBird(w,{home:'resident',sex:'female',parents:['b1',father.id],generation:1});renameBird(w,eldest.id,'つむぎ');w.tick=20;youngest=createBird(w,{home:'resident',sex:'male',parents:['b1',father.id],generation:1});renameBird(w,youngest.id,'こむぎ');}
 if(grandchild){const partner=createBird(w,{home:'departed',sex:'male'});w.tick=30;next=createBird(w,{home:'resident',sex:'male',parents:[eldest.id,partner.id],generation:2});renameBird(w,next.id,'ひなた');}
 lifeStatus(w,'b1').condition={kind:'injury',sinceAt:NOW,deadlineAt:NOW+DAY};validateWorld(w);
 if(old){w.version=8;stripGrowthPace(w);if(w.economy){w.economy.version=1;delete w.economy.household;}for(const k of ['clock','archive','journal'])delete w[k];for(const e of w.events)e.at=w.epoch+e.tick*15000;delete w.decor?.duplicateStreaks;delete w.protagonist;}
 return {w,eldest,youngest,next};
}
// Advance a synthetic observed session in the same <=15s increments used by the
// game. A paused story still has a live care clock. Never simulate a death by
// a one-day absent jump, which now deliberately protects every bird.
function observeThrough(w,at){
 while(w.careRules.seenAt<at)advanceObservedWorld(w,Math.min(w.careRules.seenAt+15000,at),{active:true});
 validateWorld(w);
 return w;
}
function settledFounder(w){
 const absent=structuredClone(w),original=structuredClone(lifeStatus(w,'b1'));
 advanceObservedWorld(absent,NOW+DAY,{returning:true});
 expect(absent.protagonist).toEqual(w.protagonist);
 expect(lifeStatus(absent,'b1').death).toBeNull();
 expect(lifeStatus(absent,'b1').lastCareAt).toBe(original.lastCareAt);
 expect(lifeStatus(absent,'b1').condition).toEqual(original.condition);
 expect(effectiveHealthDeadline(absent,lifeStatus(absent,'b1'),NOW+DAY)).toBe(NOW+2*DAY);
 observeThrough(w,NOW+DAY-5000);
 expect(lifeStatus(w,'b1').death).toBeNull();
 expect(effectiveHealthDeadline(w,lifeStatus(w,'b1'),NOW+DAY)).toBe(NOW+DAY);
 observeThrough(w,NOW+DAY);
 expect(lifeStatus(w,'b1').death).toMatchObject({cause:'injury',at:NOW+DAY});
 return w;
}
async function record(page,value,key='current'){return page.evaluate(({value,key})=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('world',value?'readwrite':'readonly'),q=value?tx.objectStore('world').put(value,key):tx.objectStore('world').get(key);tx.oncomplete=()=>{db.close();resolve(q.result)};tx.onerror=()=>reject(tx.error);};}),{value,key});}
async function start(page,w,{at=NOW+DAY,size={width:390,height:844}}={}){await page.setViewportSize(size);await page.addInitScript(at=>{window.__successionNow=Math.max(at,Number(sessionStorage.getItem('succession-test-clock'))||0);Date.now=()=>window.__successionNow;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},at);await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');}
// Save a lawful observed prefix in the synthetic world while keeping the
// actual game open. Advance the fixture clock on the same trusted keydown
// which the game's capture listener records as local activity.
async function observedDeadline(page,w,birdId,deadline,{sheetName}={}){
 const before=deadline-5000,cause=lifeStatus(w,birdId).condition.kind==='injury'?'injury':'illness';
 observeThrough(w,before);
 expect(lifeStatus(w,birdId).death).toBeNull();
 expect(effectiveHealthDeadline(w,lifeStatus(w,birdId),deadline)).toBe(deadline);
 await record(page,w);
 await page.evaluate(at=>{
   document.addEventListener('keydown',()=>{
     window.__successionNow=at;
     sessionStorage.setItem('succession-test-clock',String(at));
   },{capture:true,once:true});
 },before+1000);
 const close=page.locator('[data-game-close-bird]');
 if(!await close.isVisible())await controls(page);
 await (await close.isVisible()?close:page.locator('#game-open-bird')).press('Shift');
 await expect.poll(async()=>(await record(page)).careRules.seenAt).toBe(before+1000);
 const observed=await record(page);
 expect(lifeStatus(observed,birdId).death).toBeNull();
 expect(effectiveHealthDeadline(observed,lifeStatus(observed,birdId),deadline)).toBe(deadline);
 if(sheetName)await expect(page.locator('#game-sheet-title')).toHaveText(sheetName);
 await page.evaluate(at=>{window.__successionNow=at;sessionStorage.setItem('succession-test-clock',String(at));},deadline);
 await expect.poll(async()=>lifeStatus(await record(page),birdId).death).toMatchObject({cause,at:deadline});
 const saved=await record(page);
 for(const field of ['worldId','seed','clock','decor'])expect(saved[field]).toEqual(observed[field]);
 expect(saved.economy).toEqual({...observed.economy,seenAt:deadline});
 const identity=world=>world.birds.map(({id,name,naming,parents,generation})=>({id,name,naming,parents,generation}));
 expect(identity(saved)).toEqual(identity(observed));
 expect(saved.journal.slice(0,observed.journal.length)).toEqual(observed.journal);
}
async function controls(page){const b=page.locator('.game-scene-controls-toggle');if(await b.getAttribute('aria-expanded')==='false')await b.click();}
async function panel(page,id){if(await page.locator('.game-panel-overlay').isVisible())await page.locator('[data-game-close-panel]').click();await controls(page);await page.locator('[data-game-open-menu]').click();await page.locator(`#game-menu-${id}`).click();await expect(page.locator('.game-panel-overlay')).toBeVisible();}
async function noticeGeometry(page){
 const notice=page.locator('.life-game-notice button');await expect(notice).toHaveCount(1);await expect(notice).toBeVisible();const box=await notice.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth));expect(await notice.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})).toBe(true);
 for(const selector of ['.game-world-title','.game-world-exit','.game-scene-controls-toggle','.game-room-bird'])for(const other of await page.locator(selector).all()){if(!await other.isVisible())continue;const b=await other.boundingBox(),area=Math.max(0,Math.min(box.x+box.width,b.x+b.width)-Math.max(box.x,b.x))*Math.max(0,Math.min(box.y+box.height,b.y+b.height)-Math.max(box.y,b.y));expect(area,selector+' does not overlap the life notice').toBeLessThanOrEqual(1);}
}
for(const size of [{width:320,height:568},{width:1440,height:900}])test(`oldest daughter inherits in place, keeps grave and is the garden lead ${size.width}`,async({page},info)=>{
 const {w,eldest,youngest}=seed(),ids=w.birds.map(b=>b.id),decor=structuredClone(w.decor),errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page,settledFounder(w),{size});const self=page.locator(`[data-bird-id="${eldest.id}"] [data-home-role=self]`);await expect(self).toHaveText('自分＝つむぎ');await expect(page.locator('[data-bird-id=b1]')).toHaveCount(0);await expect(page.locator(`[data-bird-id="${youngest.id}"] [data-home-role=family]`)).toHaveText('こむぎ');await expect(page.locator(`[data-bird-id="${youngest.id}"]`)).toHaveAccessibleName(/こむぎ、家族/);
 const saved=await record(page);expect(saved.protagonist).toEqual({version:2,birdId:eldest.id,lineage:['b1',eldest.id],familySelections:[]});expect(saved.birds.map(b=>b.id)).toEqual(ids);expect(saved.decor).toEqual(decor);expect(saved.economy.gold).toBe(100);expect(saved.events.filter(e=>e.kind==='succession')).toHaveLength(1);await page.screenshot({path:info.outputPath('successor-home.png')});
 await noticeGeometry(page);await page.locator('.life-game-notice [data-game-panel=memorial]').click();await expect(page.locator('.life-protagonist')).toContainText('第2代の主人公 · つむぎ');await page.screenshot({path:info.outputPath('successor-generation-summary.png')});await expect(page.locator('.life-grave h4')).toHaveText('エド');await page.locator('[data-life-pray=b1]').click();await expect(page.locator('[data-life-pray=b1]')).toBeDisabled();await page.screenshot({path:info.outputPath('successor-and-memorial.png')});await page.locator('[data-game-close-panel]').click();await controls(page);await page.locator('.game-field-nav [data-game-panel=outdoors]').click();await expect(page.locator(`[data-garden-household="${eldest.id}"]`)).toBeVisible();await expect(page.locator('[data-garden-household=b1]')).toHaveCount(0);await page.locator(`[data-garden-household="${eldest.id}"]`).click();await expect(page.locator('#game-sheet-title')).toHaveText('つむぎ');await page.locator('[data-game-close-bird]').click();await expect(page.locator(`[data-garden-household="${eldest.id}"]`)).toBeVisible();await page.reload();await expect(page.locator('[data-home-role=self]')).toHaveText('自分＝つむぎ');expect((await record(page)).lifecycle.birds.find(b=>b.birdId==='b1').prayerCount).toBe(1);expect(errors).toEqual([]);
});
test('live deadline switches protagonist and closes the previous care sheet safely',async({page})=>{
 const {w,eldest}=seed();await start(page,w,{at:NOW});await controls(page);await page.locator('#game-open-bird').click();await expect(page.locator('#game-sheet-title')).toHaveText('エド');await observedDeadline(page,await record(page),'b1',NOW+DAY,{sheetName:'エド'});await expect.poll(async()=>(await record(page)).protagonist.birdId).toBe(eldest.id);await expect(page.locator('.game-bird-sheet')).not.toBeVisible();await expect(page.locator('[data-home-role=self]')).toHaveText('自分＝つむぎ');await page.locator('#game-open-bird').click();await expect(page.locator('#game-sheet-title')).toHaveText('つむぎ');expect((await record(page)).economy.gold).toBe(100);
});
test('third generation inherits once, preserving both predecessors and saved family',async({page})=>{
 const {w,eldest,next}=seed({grandchild:true});await start(page,settledFounder(w));await expect(page.locator('[data-home-role=self]')).toHaveText('自分＝つむぎ');const current=await record(page);current.lifecycle.birds.find(b=>b.birdId===eldest.id).condition={kind:'respiratory',sinceAt:NOW+DAY,deadlineAt:NOW+2*DAY};await observedDeadline(page,current,eldest.id,NOW+2*DAY);await expect.poll(async()=>(await record(page)).protagonist.birdId).toBe(next.id);await expect(page.locator('[data-home-role=self]')).toHaveText('自分＝ひなた');await panel(page,'memorial');await expect(page.locator('.life-grave')).toHaveCount(2);await expect(page.locator('.life-protagonist')).toContainText('第3代の主人公');const saved=await record(page);expect(saved.protagonist.lineage).toEqual(['b1',eldest.id,next.id]);expect(saved.events.filter(e=>e.kind==='succession')).toHaveLength(2);expect(saved.birds).toHaveLength(w.birds.length);await page.reload();expect((await record(page)).protagonist.lineage).toEqual(saved.protagonist.lineage);
});
test('no child retains the household and shows a waiting message without selecting a stranger',async({page},info)=>{
 const {w}=seed({children:false});await start(page,settledFounder(w));await expect(page.locator('[data-home-role=self]')).toHaveCount(0);await expect(page.locator('[data-home-role=family]')).toHaveCount(1);await panel(page,'memorial');await expect(page.locator('.life-protagonist')).toContainText('引き継げる生きている子がいない');await expect(page.locator('.life-protagonist')).toContainText('たしかめて決めるまで、主人公はかわりません');await expect(page.locator('.life-protagonist').getByRole('button',{name:`${w.birds.find(b=>b.id!=='b1').name}を次の主人公に選ぶ`})).toHaveCount(1);await expect(page.locator('.life-grave h4')).toHaveText('エド');await page.screenshot({path:info.outputPath('waiting-without-reset.png')});const saved=await record(page);expect(saved.protagonist).toEqual({version:2,birdId:'b1',lineage:['b1'],familySelections:[]});expect(saved.economy.gold).toBe(100);expect(saved.birds.map(b=>b.id)).toEqual(w.birds.map(b=>b.id));await page.locator('[data-game-close-panel]').click();await controls(page);await page.locator('.game-field-nav [data-game-panel=outdoors]').click();await expect(page.locator('[data-garden-household]')).toHaveCount(0);await page.reload();expect((await record(page)).protagonist).toEqual(saved.protagonist);
});
test('v8 save upgrades without resetting existing health, money, history or food deadlines',async({page})=>{
 const {w}=seed({old:true});await start(page,w,{at:NOW});const saved=await record(page);expect(saved.version).toBe(SAVE_VERSION);expect(await record(page,undefined,'migration-backup-v11')).toEqual(w);expect(saved.protagonist).toEqual({version:2,birdId:'b1',lineage:['b1'],familySelections:[]});expect(saved.lifecycle).toEqual(w.lifecycle);expect(saved.birds).toEqual(withLegacyGrowth(w.birds));expect(saved.events).toEqual(w.events);expect(saved.economy).toEqual({...w.economy,version:2,household:{startedDay:'2026-11-05',lastClaimedDay:null}});await page.reload();expect((await record(page)).protagonist).toEqual(saved.protagonist);
});

