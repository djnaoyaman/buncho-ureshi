import {test,expect} from '@playwright/test';
import {createBird,economyToken,rememberCompanionWater,validateWorld} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {companionWaterObservation} from '../../src/garden-companion-memory.js';
import {inviteHomeArt} from '../../src/home-care-response.js';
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

for(const [width,reduce,stage] of [[320,true,'juvenile'],[390,false,'adult']])test('solo water diary to editable art and the actual bird '+width,async({page})=>{
 const {w,a,b,entry}=seed({reduce,stage});
 a.personality={curiosity:20,sociability:85,caution:10};
 b.personality={curiosity:85,sociability:20,caution:10};b.preference='水浴び';
 await start(page,w,width,reduce);
 const before=await record(page);
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel="diary"]').click();
 const card=page.locator('details[data-water-diary-card="'+entry.id+'"]');
 await card.locator('summary').click();
 const paint=card.locator('[data-game-event-art="'+entry.id+'"]');
 await expect(paint).toHaveText('この日の えを かく');
 expect((await paint.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await paint.click();
 await expect(page.locator('[data-studio="canvas"]')).toBeVisible();
 const key='buncho-ureshi-studio-v1',frameKey='buncho-ureshi-room-art-v1';
 const saved=k=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
 // The first memorial save is also queued; read its confirmed exact raw.
 const draftStatus=page.locator('[data-studio="status"]');
 await expect(draftStatus).toHaveAttribute('data-draft-pending','false');
 const raw=k=>page.evaluate(k=>localStorage.getItem(k),k);
 const draftRaw=await raw(key);
 const draft=await saved(key);
 expect(draftRaw).toBe(JSON.stringify(draft));
 expect(draft.memory).toEqual({worldId:w.worldId,eventId:entry.id,at:entry.at,ids:[a.id]});
 expect(draft.items.filter(x=>x.kind==='bird')).toHaveLength(1);
 expect(draft.items.find(x=>x.kind==='bird').birdStage).toBe(stage);
 expect(await record(page)).toEqual(before);
 const title=page.locator('[data-studio="title"]');await title.fill('わたしの水べ');await title.press('Enter');
 // Enter submits the edit through the Studio FIFO/Web Lock. Reloading
 // before settlement deliberately cancels an active save; wait for the
 // real queue and independently verify every byte of the authored draft.
 const editedRaw=JSON.stringify({...draft,title:'わたしの水べ'});
 await expect(draftStatus).toHaveAttribute('data-draft-pending','false');
 expect(await raw(key)).toBe(editedRaw);
 expect(await record(page)).toEqual(before);
 await page.reload();await expect(title).toHaveValue('わたしの水べ');
 expect(await raw(key)).toBe(editedRaw);
 expect(await record(page)).toEqual(before);
 expect((await saved(key)).memory).toEqual(draft.memory);
 await page.locator('[data-action="export"]').click();
 await expect(page.locator('[data-studio="export-panel"]')).toBeVisible({timeout:25000});
 await page.locator('[data-action="room-art"]').click();
 const frame=await saved(frameKey);
 expect(frame.memory).toEqual(draft.memory);
 expect(await record(page)).toEqual(before);
 await page.locator('[data-studio="room-frame"] a').click();
 await expect(page.locator('[data-room-art]')).toHaveAttribute('data-room-art',frame.id);
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 const sheet=page.locator('.game-bird-sheet');
 const node=page.locator('.game-room-bird[data-bird-id="'+a.id+'"]');
 // The real picture takes precedence over the same entry's gesture recall.
 if(reduce)await expect(node).toHaveAttribute('data-home-art-look',/left|right|back/,{timeout:15000});
 else await expect(node).toHaveAttribute('data-home-autonomy','gaze',{timeout:15000});
 await node.click();
 const offer=sheet.locator('[data-home-art-invitation]');
 await expect(offer.locator('[data-water-art-past]')).toContainText(entry.data.replies[0][1]);
 const watch=offer.getByRole('button',{name:'そっと見守る',exact:true});
 expect((await watch.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await watch.click();await expect(offer).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();
 const look=sheet.locator('[data-home-play="art:'+frame.id+'"]');
 await expect(sheet).toHaveAttribute('data-bird-id',a.id);
 await expect(look).toHaveText('おもいでの えを 見る');
 await sheet.locator('[data-bird-step="1"]').click();
 await expect(sheet).toHaveAttribute('data-bird-id',b.id);
 if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();
 await expect(look).toHaveText('えを いっしょに見る');
 await sheet.locator('[data-bird-step="-1"]').click();
 if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();
 const expected=structuredClone(before),result=inviteHomeArt(expected,a.id,frame,economyToken(expected));
 await look.click();await expect(sheet.locator('.game-reply')).toHaveText(result.answer);
 expect(result.answer).toContain(entry.data.replies[0][1]);expect(result.answer).toContain('いま：');
 expect(result.answer).not.toContain('おぼえてるよ');
 await expect.poll(()=>record(page)).toEqual(expected);
});