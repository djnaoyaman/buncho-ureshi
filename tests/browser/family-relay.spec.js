import {test,expect} from '@playwright/test';
import {createBird,economyToken,rememberCompanionGarden,rememberCompanionFamily,validateWorld} from '../../src/engine.js';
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
 return {w,grand,parent,child,stranger,memory};
}
async function start(page,w,width){
 await page.setViewportSize({width,height:667});
 await page.addInitScript(at=>{
  Date.now=()=>at;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
  window.relayWrites=0;const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){if(this.name==='world'&&key==='current')window.relayWrites++;return put.apply(this,arguments);};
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
 await action('rest').click();await expect(bird(child.id)).toHaveAttribute('data-pose','rest');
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
 await action('rest').click();await expect(bird(child.id)).toHaveAttribute('data-pose','rest');
 expect(await record(page)).toEqual(tired);
 expect(await writes()).toBe(0);
});
