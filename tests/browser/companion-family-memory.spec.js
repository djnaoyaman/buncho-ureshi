import {test,expect} from '@playwright/test';
import {COLOR_PLAY_NOW as NOW} from '../fixtures/color-play.js';
import {companionFamilyWorld} from '../fixtures/companion-family-memory.js';
import {economyToken,rememberCompanionFamily} from '../../src/engine.js';

function record(page,world){
 return page.evaluate(value=>new Promise((resolve,reject)=>{
  const request=indexedDB.open('buncho-ureshi-garden-v1',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('world');
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('world',value?'readwrite':'readonly');
   const store=tx.objectStore('world'),row=value?store.put(value,'current'):store.get('current');
   tx.oncomplete=()=>{db.close();resolve(row.result);};tx.onerror=()=>reject(tx.error);
  };
 }),world);
}

async function openDiary(page){
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const controls=page.locator('.game-scene-controls-toggle');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
}

test('both parent cues support role reversal without a write and save exactly one optional family memory',async({page})=>{
 const {world,parent,child,stranger,memories}=companionFamilyWorld();
 await page.setViewportSize({width:320,height:501});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1','{"enabled":false}');
  localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  window.familyWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.familyWrites++;
   return put.apply(this,arguments);
  };
 },NOW);
 await page.goto('');
 await record(page,world);
 await page.goto('game/');
 await openDiary(page);
 const before=await record(page),writes=()=>page.evaluate(()=>window.familyWrites),initialWrites=await writes();
 expect(before).toEqual(world);
 for(const [cue,memory] of Object.entries(memories)){
  const card=page.locator('#game-companion-diary-'+memory.id);
  await expect(card.locator('[data-companion-diary-play]')).toBeVisible();
  await expect(card.locator('[data-companion-diary-child="'+stranger.id+'"]')).toHaveCount(0);
  const play=card.locator('[data-companion-diary-child="'+child.id+'"]');
  await expect(play).toContainText('番号');
  await play.click();
  await expect(page.locator('#game-sheet-title')).toHaveText(child.name);
  const scene=page.locator('[data-companion-family-home]');
  await expect(scene).toHaveAttribute('data-companion-family-home',memory.id);
  const teacher=scene.locator('[data-companion-family-teacher="'+parent.id+'"] .game-sprite');
  const parentPose=await teacher.getAttribute('data-pose');
  const copy=scene.getByRole('button',{name:'まねする',exact:true});
  await expect(copy).toBeFocused();
  await expect(scene.locator('[data-companion-family-save]')).toHaveCount(0);
  await copy.click();
  const childPose=scene.locator('[data-companion-family-child="'+child.id+'"] .game-sprite');
  await expect(childPose).toHaveAttribute('data-pose',parentPose);
  await expect(scene.locator('[data-companion-family-mirror]')).toHaveCount(0);
  await scene.getByRole('button',{name:'じぶんで やってみる'}).click();
  await expect(childPose).not.toHaveAttribute('data-pose',parentPose);
  const mirrored=await childPose.getAttribute('data-pose');
  await expect(scene.locator('[data-companion-family-mirror="'+parent.id+'"] .game-sprite')).toHaveAttribute('data-pose',mirrored);
  await expect(scene.locator('[data-companion-family-result=own]')).toBeInViewport({ratio:.8});
  expect(await record(page)).toEqual(before);expect(await writes()).toBe(initialWrites);
  if(cue==='look'){
   await scene.locator('[data-companion-family-save]').evaluate(button=>{button.click();button.click();});
   await expect(scene.locator('[data-companion-family-saved]')).toContainText('にっきに のこしたよ');
   const saved=await record(page),entry=saved.journal.at(-1);
   expect(entry).toMatchObject({kind:'companion-family-memory',ids:[parent.id,child.id],data:{gardenChoice:'look',approach:'own'},tick:before.tick,at:before.lifecycle.seenAt});
   expect(saved).toEqual({...before,journal:[...before.journal,entry],nextEvent:before.nextEvent+1,revision:before.revision+1});
   expect(await writes()).toBe(initialWrites+1);
   await copy.click();
   await expect(childPose).toHaveAttribute('data-pose',parentPose);
   await expect(scene.locator('[data-companion-family-save]')).toHaveCount(0);
   expect(await record(page)).toEqual(saved);
  }
  await page.locator('#game-sheet-close').click();
  await expect(play).toBeFocused();
 }
 const saved=await record(page);
 await page.reload();await openDiary(page);
 await expect(page.locator('[data-companion-family-record]')).toHaveCount(1);
 await expect(page.locator('[data-companion-family-record]')).toContainText(parent.name+'も その しぐさを まねした');
 expect(await record(page)).toEqual(saved);
});

test('the child initiates a recorded gesture in the room and the recorded parent echoes or watches',async({page})=>{
 const {world,parent,child,stranger,memories}=companionFamilyWorld();
 const note=rememberCompanionFamily(world,memories.listen.id,child.id,'own',economyToken(world));
 await page.setViewportSize({width:320,height:501});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1','{"enabled":false}');
  localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  window.familyWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.familyWrites++;
   return put.apply(this,arguments);
  };
 },NOW);
 await page.goto('');await record(page,world);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const controls=page.locator('.game-scene-controls-toggle');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 const initial=await record(page),writes=()=>page.evaluate(()=>window.familyWrites),initialWrites=await writes();
 const open=page.locator('#game-open-bird'),sheet=page.locator('.game-bird-sheet');
 const offer=sheet.getByRole('region',{name:'親子の しぐさ'});
 await open.click();
 await sheet.locator('[data-bird-step="1"]').click();
 await sheet.locator('[data-bird-step="1"]').click();
 await expect(sheet).toHaveAttribute('data-bird-id',child.id);
 await sheet.locator('#game-sheet-close').click();
 await expect(page.locator('.game-room-bird[data-bird-id="'+child.id+'"]')).toHaveAttribute('data-home-signal',/葉の おと/);
 await open.click();
 await expect(offer).toHaveAttribute('data-companion-signal',note.id);
 await expect(offer).toContainText(parent.name);
 await expect(offer.locator('[data-game-memory-outing]')).toHaveCount(0);
 const pose=sheet.locator('#game-care-pet .game-sprite'),firstPose=await pose.getAttribute('data-pose');
 const reply=offer.locator('[data-home-family-signal]'),parentPose=reply.locator('.game-sprite');
 const join=offer.getByRole('button',{name:'いっしょに やる'});
 const watch=offer.getByRole('button',{name:'そっと みる'});
 for(const button of [join,watch]){
  await expect(button).toBeInViewport({ratio:.9});
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await join.click();
 await expect(reply).toHaveAttribute('data-home-family-signal',parent.id);
 await expect(parentPose).toHaveAttribute('data-pose',firstPose);
 await expect(pose).toHaveAttribute('data-pose',firstPose);
 await watch.click();
 await expect(pose).not.toHaveAttribute('data-pose',firstPose);
 await expect(reply).toContainText('となりで そっと 見ていた');
 await expect(watch).toBeFocused();
 await expect(reply).toBeInViewport({ratio:.8});
 await sheet.locator('[data-bird-step="1"]').click();
 await expect(sheet).toHaveAttribute('data-bird-id',stranger.id);
 await expect(offer).toHaveCount(0);
 expect(await record(page)).toEqual(initial);
 expect(await writes()).toBe(initialWrites);
 await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 expect(await record(page)).toEqual(initial);
});
