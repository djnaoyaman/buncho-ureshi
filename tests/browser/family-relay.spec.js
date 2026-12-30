import {test,expect} from '@playwright/test';
import {createBird,economyToken,rememberCompanionGarden,rememberCompanionFamily,travelTo,validateWorld} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {companionGardenObservation,companionFamilyRecall} from '../../src/garden-companion-memory.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';
async function record(page,w){return page.evaluate(w=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('world',w?'readwrite':'readonly'),s=t.objectStore('world'),q=w?s.put(w,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)};}),w)}
function fixture(){
 const w=colorPlayWorld(),grand=w.birds[0];
 grand.sex='female';grand.preference='探検';
 const mate=createBird(w,{home:'resident',stage:'adult',sex:'male'});
 const parent=createBird(w,{home:'resident',stage:'adult',sex:'female',parents:[grand.id,mate.id],generation:1});
 const other=createBird(w,{home:'resident',stage:'adult',sex:'male'});
 const child=createBird(w,{home:'resident',stage:'juvenile',name:'つぼみ',parents:[parent.id,other.id],generation:2});
 const stranger=createBird(w,{home:'resident',name:child.name});
 parent.preference='水浴び';child.preference='探検';
 for(const b of w.birds){b.needs.energy=b.needs.food=90;b.action={kind:'rest',target:null,startedTick:w.tick};}
 w.encounters.crow.lastArrivalAt=NOW-60000;
 expect(encounterSystem.selectGarden(w,'komorebi',economyToken(w)).changed).toBe(true);
 w.encounters.gardenFriends.attendees=[grand.id];
 const observation=companionGardenObservation(w,{selectedBirdId:grand.id});
 const source=rememberCompanionGarden(w,grand.id,'listen',observation.key,economyToken(w));
 expect(source?.id).toBeTruthy();
 expect(encounterSystem.leaveGarden(w,economyToken(w)).changed).toBe(true);
 const memory=rememberCompanionFamily(w,source.id,parent.id,'own',economyToken(w));
 expect(memory?.ids).toEqual([grand.id,parent.id]);
 expect(companionFamilyRecall(memory,source)).toBe('preen');
 grand.preference='静かな枝';parent.preference='おしゃべり';
 w.revision++;validateWorld(w);
 return {w,grand,parent,child,stranger,memory,source};
}
async function start(page,w,width){
 await page.setViewportSize({width,height:667});
 await page.addInitScript(at=>{
  Date.now=()=>at;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
  window.relayWrites=0;const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){if(this.name==='world'&&key==='current'){if(window.relayFailVisit&&value.encounters?.garden?.open){window.relayFailVisit=false;throw new DOMException('Synthetic failure','QuotaExceededError');}window.relayWrites++;}return put.apply(this,arguments);};
 },NOW);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
}
async function diary(page){
 const controls=page.locator('.game-scene-controls-toggle');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
}
for(const width of [320,390])test('three generations pass on the recorded parent gesture without writing at '+width,async({page})=>{
 if(width===320)await page.emulateMedia({reducedMotion:'reduce'});
 const {w,grand,parent,child,stranger,memory}=fixture();
 await start(page,w,width);await diary(page);
 const card=page.locator(`[data-family-relay="${memory.id}"]`),result=card.locator('[data-relay-result]');
 const bird=id=>card.locator(`[data-relay-bird="${id}"]`),action=key=>card.locator(`[data-relay-action="${key}"]`);
 const choose=card.locator(`[data-relay-child="${child.id}"]`);
 await expect(card).toBeVisible();
 await expect(card.locator('[data-relay-child]')).toHaveCount(1);
 await expect(card.locator(`[data-relay-child="${stranger.id}"]`)).toHaveCount(0);
 await expect(choose).toContainText('番号 '+child.id.slice(1));
 await expect(bird(grand.id)).toHaveAttribute('data-pose','right');
 await expect(bird(parent.id)).toHaveAttribute('data-pose','preen');
 const before=await record(page),writes=()=>page.evaluate(()=>window.relayWrites),count=await writes();
 await choose.click();await expect(action('copy')).toBeFocused();
 await action('copy').evaluate(el=>{el.click();el.click();});
 await expect(result).toBeFocused();await expect(bird(child.id)).toHaveAttribute('data-pose','preen');
 await action('own').click();await expect(bird(child.id)).toHaveAttribute('data-pose','peck');
 await expect(bird(grand.id)).toHaveAttribute('data-pose','right');
 await expect(bird(parent.id)).toHaveAttribute('data-pose','preen');
 await action('rest').click();await expect(bird(child.id)).toHaveAttribute('data-pose','rest');await expect(card.locator('[data-relay-garden]')).toHaveCount(0);
 expect((await action('rest').boundingBox()).height).toBeGreaterThanOrEqual(44);
 expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 await page.locator('[data-game-close-panel]').click();await diary(page);
 await expect(result).toHaveCount(0);
 const tired=structuredClone(before);tired.revision++;tired.birds.find(b=>b.id===child.id).needs.energy=50;
 await record(page,tired);await page.evaluate(revision=>{const c=new BroadcastChannel('buncho-garden-updates');c.postMessage({revision});c.close();},tired.revision);
 // In a new opening, this synthetic revision offers rest, never a forced gesture.
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await diary(page);
 await choose.click();await expect(action('copy')).toHaveCount(0);await expect(action('own')).toHaveCount(0);
 await action('rest').click();await expect(bird(child.id)).toHaveAttribute('data-pose','rest');await expect(card.locator('[data-relay-garden]')).toHaveCount(0);
 expect(await record(page)).toEqual(tired);
 expect(await writes()).toBe(0);
});

for(const width of [320,390])test('a present-day parent and grandchild choose the diary observation or a different one '+width,async({page},info)=>{
 test.setTimeout(90000);
 await page.emulateMedia({reducedMotion:'reduce'});
 const {w,parent,child,memory,source}=fixture();
 for(const b of [parent,child])b.personality={curiosity:60,sociability:60,caution:20};
 w.paused=true;w.settings.motion=false;validateWorld(w);
 await start(page,w,width);await diary(page);
 const card=page.locator('[data-family-relay="'+memory.id+'"]'),garden=page.locator('.finch-garden');
 const details=garden.locator('details[data-garden-details=observe]'),writes=()=>page.evaluate(()=>window.relayWrites);
 for(const choice of ['listen','look']){
  const before=await record(page),count=await writes();
  await card.locator('[data-relay-child="'+child.id+'"]').click();
  await card.locator('[data-relay-action=own]').click();
  await expect(card.locator('[data-relay-result]')).toBeFocused();
  await expect(card.locator('[data-relay-garden]')).toHaveCount(2);
  const guide=card.locator('[data-relay-garden='+choice+']');
  await expect(guide).toHaveAttribute('data-relay-garden-source',source.id);
  await expect(guide).toHaveAttribute('data-relay-garden-child',child.id);
  await expect(guide).toHaveAttribute('data-relay-garden-parent',parent.id);
  await expect(guide).toContainText(choice==='listen'?'日記と おなじ':'べつの 発見');
  expect((await guide.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
  for(const key of ['relayGardenChild','relayGardenParent','relayGardenSource','relayGarden']){
   await guide.evaluate((el,k)=>{const old=el.dataset[k];el.dataset[k]='stale';el.click();el.dataset[k]=old;},key);
   await expect(garden).toHaveCount(0);
  }
  expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
  if(choice==='listen'){
   await page.evaluate(()=>{window.relayFailVisit=true;});await guide.click();
   await expect(page.locator('.game-panel-overlay[open] .game-overlay-message')).toContainText('保存できませんでした');
   await expect(guide).toBeEnabled();await expect(garden).toHaveCount(0);
   expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
  }
  await guide.click();
  await expect(garden.locator('.finch-garden-stage[data-garden-id=komorebi]')).toBeVisible();
  await expect(details).toHaveAttribute('open','');
  const names=details.locator('[data-pair-guide]'),birds=names.locator('[data-guide-bird]');
  await expect(names).toBeFocused();await expect(birds.first()).toHaveAttribute('data-guide-bird',child.id);
  await expect(birds.last()).toHaveAttribute('data-guide-bird',parent.id);
  const observation=details.locator('[data-companion-observation-key]');
  await expect(observation.locator('[data-companion-observe='+choice+']')).toHaveAttribute('aria-pressed','true');
  await expect(observation.locator('[data-companion-observation-result]')).toHaveAttribute('data-companion-observation-result',choice);
  await info.attach('relay-garden-'+choice,{body:await page.screenshot(),contentType:'image/png'});
  const expected=structuredClone(before);
  expect(encounterSystem.selectGarden(expected,'komorebi',economyToken(expected)).changed).toBe(true);
  expected.encounters.gardenFriends.attendees=[child.id,parent.id];
  expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+1);
  travelTo(expected,'home');expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
  await page.locator('[data-game-close-panel][data-home-icon]').click();
  await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
  expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+2);
  await page.locator('#game-open-bird').click();
  const continuation=page.locator('.game-bird-sheet [data-pair-home]');
  await expect(continuation).toHaveAttribute('data-pair-home-choice',choice);
  const homeBirds=continuation.locator('[data-pair-home-bird]');
  await expect(homeBirds.first()).toHaveAttribute('data-pair-home-bird',child.id);
  await expect(homeBirds.last()).toHaveAttribute('data-pair-home-bird',parent.id);
  expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+2);
  await page.locator('#game-sheet-close').click();if(choice==='listen')await diary(page);
 }
});
test('a wary parent may stay home without losing the diary relay',async({page})=>{
 const {w,parent,child,memory}=fixture();
 parent.personality={curiosity:40,sociability:35,caution:90};
 if(parent.relations[child.id]){parent.relations[child.id].trust=0;parent.relations[child.id].meetings=0;}
 w.paused=true;validateWorld(w);
 await start(page,w,390);await diary(page);
 const card=page.locator('[data-family-relay="'+memory.id+'"]'),before=await record(page),count=await page.evaluate(()=>window.relayWrites);
 await card.locator('[data-relay-child="'+child.id+'"]').click();await card.locator('[data-relay-action=copy]').click();
 await expect(card.locator('[data-relay-result]')).toBeVisible();await expect(card.locator('[data-relay-garden]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.relayWrites)).toBe(count);
});
