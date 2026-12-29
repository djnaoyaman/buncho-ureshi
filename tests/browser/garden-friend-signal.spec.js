import {test,expect} from '@playwright/test';
import {createBird,validateWorld,serializeWorld,parseSave} from '../../src/engine.js';
import {friendsScenario,FRIENDS_NOW as NOW} from '../fixtures/garden-friends-scenarios.js';
import {gardenFriendSignalContext,gardenFriendSignalExchange} from '../../src/encounter-ui.js';
function fixture(tired=false){
 const w=friendsScenario('standard','kazaguruma'),s=w.encounters.gardenFriends,house=w.birds[0];
 house.preference='探検';
 const same=createBird(w,{name:house.name,home:'resident',stage:'adult',color:'silver'});
 s.accompany=true;s.companions=[house.id];s.attendees=[house.id];
 const watch=s.regulars.find(r=>r.favorite==='watch'),play=s.regulars.find(r=>r.favorite==='play'),chat=s.regulars.find(r=>r.favorite==='chat');
 s.visits.find(v=>v.gardenId==='kazaguruma').friendIds=[watch.id,play.id,chat.id];
 if(tired)house.needs.energy=30;
 validateWorld(w);expect(serializeWorld(parseSave(serializeWorld(w)))).toBe(serializeWorld(w));
 return {w,house,same,watch,play,chat};
}
async function record(page,value){
 return page.evaluate(value=>new Promise((resolve,reject)=>{
  const r=indexedDB.open('buncho-ureshi-garden-v1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('world');
  r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{const db=r.result,tx=db.transaction('world',value?'readwrite':'readonly'),q=value?tx.objectStore('world').put(value,'current'):tx.objectStore('world').get('current');tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=()=>reject(tx.error);};
 }),value);
}
async function open(page,w){
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const dock=page.locator('.game-encounter-host .finch-garden-dock');
 if(!await dock.isVisible()){
  const outdoors=page.locator('.game-field-nav [data-game-panel=outdoors]');
  if(!await outdoors.isVisible()){const toggle=page.locator('.game-scene-controls-toggle');await expect(toggle).toBeVisible();if(!await dock.isVisible())await toggle.click();}
  if(!await dock.isVisible()){await expect(outdoors).toBeVisible();await outdoors.click();}
 }
 await expect(page.locator('.game-encounter-host .finch-garden-stage')).toBeVisible();
 if(!await dock.isVisible()){
  const controls=page.locator('.game-scene-controls-toggle');
  await expect(controls).toBeVisible();await expect(controls).toHaveAttribute('aria-expanded','false');
  await controls.click();await expect(controls).toHaveAttribute('aria-expanded','true');
 }
 await expect(dock).toBeVisible();
 const friends=dock.locator(':scope > [data-garden-details=friends]');
 await expect(friends).toHaveCount(1);await friends.locator(':scope > summary').click();return friends;
}
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1','{"enabled":false}');
  localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  window.signalWrites=0;const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){if(this.name==='world'&&key==='current')window.signalWrites++;return put.apply(this,arguments);};
 },NOW);
});
for(const width of [320,390])test('A real companion and visiting regular can take turns '+width,async({page},info)=>{
 const {w,house,same,watch,play}=fixture();await page.setViewportSize({width,height:width===320?568:844});
 const friends=await open(page,w),before=await record(page),writes=()=>page.evaluate(()=>window.signalWrites),count=await writes();
 expect(before).toEqual(w);
 const section=f=>friends.locator('[data-friend-card="'+f.id+'"] [data-friend-signal-key]');
 const a=section(watch),b=section(play);
 await expect(a).toBeVisible();
 await expect(a.locator('.finch-bookmark-title')).toContainText(house.id);
 await expect(a.locator('.finch-bookmark-title')).not.toContainText('（'+same.id+'）');
 const houseButton=a.locator('[data-friend-signal-choice=house]'),friendButton=a.locator('[data-friend-signal-choice=friend]');
 for(const button of [houseButton,friendButton]){
  await button.scrollIntoViewIfNeeded();const bounds=await button.boundingBox();expect(bounds.height).toBeGreaterThanOrEqual(44);expect(bounds.width).toBeGreaterThanOrEqual(44);
  expect(await button.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 }
 // A stale revision and hidden card cannot trigger even this read-only interaction.
 await houseButton.evaluate(el=>{const view=el.closest('.finch-garden'),prior=view.dataset.gardenRevision;view.dataset.gardenRevision='-1';el.click();view.dataset.gardenRevision=prior;});
 await expect(a.locator('[data-friend-signal-result]')).toHaveCount(0);
 await houseButton.click();const first=a.locator('[data-friend-signal-result=house]');
 await expect(first).toBeFocused();
 expect(await first.locator('[data-friend-signal-bird]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.friendSignalBird,n.dataset.friendSignalRole,n.dataset.friendSignalPose]))).toEqual([[house.id,'lead','right'],[watch.id,'reply','left']]);
 await friendButton.click();const second=a.locator('[data-friend-signal-result=friend]');
 await expect(second).toBeVisible();
 expect(await second.locator('[data-friend-signal-bird]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.friendSignalBird,n.dataset.friendSignalRole,n.dataset.friendSignalPose]))).toEqual([[watch.id,'lead','tilt'],[house.id,'reply','left']]);
 await b.locator('[data-friend-signal-choice=friend]').click();
 const third=b.locator('[data-friend-signal-result=friend]');
 expect(await third.locator('[data-friend-signal-bird]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.friendSignalBird,n.dataset.friendSignalRole,n.dataset.friendSignalPose]))).toEqual([[play.id,'lead','right'],[house.id,'reply','peck']]);
 await expect(a.locator('[data-friend-signal-result]')).toHaveCount(0);
 await expect(third.locator('[data-friend-signal-bird="'+same.id+'"]')).toHaveCount(0);
 await third.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
 await expect(third).toBeInViewport();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await info.attach('two-way-signal',{body:await page.screenshot(),contentType:'image/png'});
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 await friends.locator(':scope > summary').click();
 await friendButton.evaluate(el=>el.click());await expect(a.locator('[data-friend-signal-result]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
});
test('tired birds can rest instead; older visit without snapshot cannot invent a partner',async({page})=>{
 const {w,house,watch}=fixture(true);await page.setViewportSize({width:390,height:844});
 const friends=await open(page,w),before=await record(page),count=await page.evaluate(()=>window.signalWrites);
 const a=friends.locator('[data-friend-card="'+watch.id+'"] [data-friend-signal-key]');
 await expect(a.locator('[data-friend-signal-choice]')).toHaveCount(1);
 await a.locator('[data-friend-signal-choice=rest]').click();
 expect(await a.locator('[data-friend-signal-result=rest] [data-friend-signal-bird]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.friendSignalBird,n.dataset.friendSignalPose]))).toEqual([[house.id,'rest'],[watch.id,'rest']]);
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.signalWrites)).toBe(count);
 const old=structuredClone(w);old.encounters.gardenFriends.visits=[];
 expect(gardenFriendSignalContext(old,house.id)).toBeNull();
 const context=gardenFriendSignalContext(w,house.id);
 expect(gardenFriendSignalExchange(context,watch.id,'house')).toBeNull();
 expect(gardenFriendSignalExchange(context,'known-b999','rest')).toBeNull();
 const blocked=structuredClone(w);blocked.encounters.gardenFriends.attendees=[];
 expect(gardenFriendSignalContext(blocked,house.id)).toBeNull();
});
