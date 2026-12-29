import {test,expect} from '@playwright/test';
import {createBird,economyToken,rememberCompanionWater,validateWorld} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {companionWaterObservation} from '../../src/garden-companion-memory.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';

async function record(page,w){return page.evaluate(w=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('world',w?'readwrite':'readonly'),s=t.objectStore('world'),q=w?s.put(w,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)};}),w)}
async function start(page,w,width,reduce){
 validateWorld(w);
 await page.setViewportSize({width,height:width===320?501:720});
 await page.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'});
 await page.addInitScript(at=>{Date.now=()=>at;Math.random=()=>.99;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const nav=page.locator('.game-scene-controls-toggle');
 if(await nav.getAttribute('aria-expanded')==='false')await nav.click();
 await page.evaluate(()=>{
  window.recallWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current'){
    if(window.refuseRecallOuting&&value.encounters?.garden?.open){
     window.refuseRecallOuting=false;
     throw new DOMException('Synthetic recall outing failed','QuotaExceededError');
    }
    window.recallWrites++;
   }
   return put.apply(this,arguments);
  };
 });
}
function seed({reduce,stage}){
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',name:a.name});
 a.stage=stage;a.preference='探検';b.preference='静かな枝';
 for(const bird of [a,b]){
  bird.needs.food=bird.needs.energy=90;
  bird.action={kind:'rest',target:null,startedTick:w.tick};
 }
 w.encounters.crow.lastArrivalAt=NOW-60000;
 expect(encounterSystem.selectGarden(w,'mizukagami',economyToken(w)).changed).toBe(true);
 w.encounters.gardenFriends.attendees=[a.id];
 const entry=rememberCompanionWater(w,[a.id],'mirror',companionWaterObservation(w).key,economyToken(w));
 expect(entry).toBeTruthy();
 w.encounters.gardenFriends.attendees=[b.id];
 const other=rememberCompanionWater(w,[b.id],'ripple',companionWaterObservation(w).key,economyToken(w));
 expect(other).toBeTruthy();
 expect(encounterSystem.leaveGarden(w,economyToken(w)).changed).toBe(true);
 a.preference='おしゃべり'; // Changed since recording.
 w.settings.motion=!reduce;w.paused=reduce;
 return {w,a,b,entry,other};
}
for(const [width,reduce,stage,pose] of [[320,true,'juvenile','right'],[390,false,'adult','tilt']])test('the same named birds offer their own past water scene, safe replay and optional revisit '+width,async({page})=>{
 const {w,a,b,entry,other}=seed({reduce,stage});
 await start(page,w,width,reduce);
 const sheet=page.locator('.game-bird-sheet'),offer=sheet.locator('[data-home-signal-offer]'),go=offer.locator('[data-signal-garden]');
 const portrait=sheet.locator('#game-care-pet');
 const writes=()=>page.evaluate(()=>window.recallWrites);
 const reveal=async(memory)=>{
  const watch=sheet.locator('[data-game-toy-invitation=watch]');
  if(await watch.isVisible())await watch.click();
  await expect(offer).toHaveAttribute('data-water-signal',memory.id);
 };
 await page.locator('#game-open-bird').click();
 await reveal(entry);
 await expect(sheet).toHaveAttribute('data-bird-id',a.id);
 await expect(offer).toContainText('水かがみ');
 await expect(portrait).toHaveAttribute('data-signal-pose',pose);
 const before=await record(page),n=await writes();
 // Same name, but another individual has the distinct recorded scene.
 await sheet.locator('[data-bird-step="1"]').click();
 await reveal(other);
 await expect(sheet).toHaveAttribute('data-bird-id',b.id);
 await expect(offer).toContainText('水の わ');
 await expect(portrait).toHaveAttribute('data-signal-pose','rest');
 await sheet.locator('[data-bird-step="-1"]').click();
 await reveal(entry);
 await expect(offer).toContainText('水かがみ');
 for(const button of [offer.locator('#game-signal-copy'),offer.locator('#game-signal-stay'),go]){
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await expect(go).toHaveText('また 水べへ');
 await offer.locator('#game-signal-copy').click();
 await expect(offer.getByRole('status')).toContainText('あのとき みたいに');
 await expect(portrait).toHaveAttribute('data-signal-pose',pose);
 await offer.locator('#game-signal-stay').click();
 await expect(portrait).toHaveAttribute('data-signal-pose','rest');
 expect(await offer.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(n);
 // A failed outing leaves both the same memory and its original save intact.
 await page.evaluate(()=>{window.refuseRecallOuting=true;});
 await go.click();
 await expect(sheet.locator('.game-sheet-message')).toContainText('保存');
 await expect(go).toBeEnabled();
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(n);
 const expected=structuredClone(before);
 expect(encounterSystem.selectGarden(expected,'mizukagami',economyToken(expected)).changed).toBe(true);
 expected.encounters.gardenFriends.attendees=[a.id];validateWorld(expected);
 await go.evaluate(button=>{button.click();button.click();});
 const observation=page.locator('details[data-garden-details=observe][open] [data-companion-observation-key]');
 await expect(observation.locator('[data-solo-garden-arrival]')).toHaveAttribute('data-solo-arrival-bird',a.id);
 expect(await record(page)).toEqual(expected);expect(await writes()).toBe(n+1);
 await observation.locator('[data-companion-observe=mirror]').click();
 await expect(observation.locator('[data-companion-water-diary]')).toBeVisible();
 await expect(observation.locator('[data-companion-water-save]')).toHaveCount(0);
 expect(await record(page)).toEqual(expected);
 await observation.locator('[data-companion-observe=ripple]').click();
 const added=rememberCompanionWater(expected,[a.id],'ripple',companionWaterObservation(expected).key,economyToken(expected));
 expect(added.id).not.toBe(entry.id);
 await observation.locator('[data-companion-water-save]').evaluate(button=>{button.click();button.click();});
 await expect(observation.locator('[data-companion-water-diary]')).toBeFocused();
 expect(await record(page)).toEqual(expected);expect(await writes()).toBe(n+2);
});
