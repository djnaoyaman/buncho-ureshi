import {clickWhileWorldIsBeingChecked} from '../fixtures/diary-poll-browser.js';
import {test,expect} from '@playwright/test';
import {COLOR_PLAY_NOW as NOW} from '../fixtures/color-play.js';
import {companionFamilyWorld} from '../fixtures/companion-family-memory.js';
import {acceptIndependence,createBird,economyToken,rememberCompanionFamily,rememberCompanionGarden,validateWorld} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {companionFamilyRecall,companionGardenObservation} from '../../src/garden-companion-memory.js';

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
  const own=scene.getByRole('button',{name:'じぶんで やってみる'});
  if(cue==='listen')await clickWhileWorldIsBeingChecked(page,own);
  else await own.click();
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

test('an independent child’s reunion offers only genuine pre-departure diary scenes and never writes while replaying',async({page})=>{
 const {world,parent,child,stranger,memories}=companionFamilyWorld();
 const notes={
  listen:rememberCompanionFamily(world,memories.listen.id,child.id,'copy',economyToken(world)),
  look:rememberCompanionFamily(world,memories.look.id,child.id,'own',economyToken(world))
 };
 const other=world.birds.find(b=>b.id!==parent.id&&child.parents.includes(b.id));
 expect(encounterSystem.enterGarden(world,economyToken(world),other.id).changed).toBe(true);
 const {key}=companionGardenObservation(world,{selectedBirdId:other.id});
 const source=rememberCompanionGarden(world,other.id,'look',key,economyToken(world));
 expect(encounterSystem.leaveGarden(world,economyToken(world)).changed).toBe(true);
 child.stage='adult';
 child.preference='静かな枝';
 createBird(world,{home:'resident'});createBird(world,{home:'resident'});
 const sample=structuredClone(world);
 const after=rememberCompanionFamily(sample,source.id,child.id,'copy',economyToken(sample));
 expect(acceptIndependence(world,[child.id],economyToken(world),NOW).changed).toBe(true);
 // A valid journal entry written after the departure should not enter this
 // scene, even if it has the same tick and proves real kinship.
 const postDeparture={...after,id:'e'+world.nextEvent++};
 world.journal.push(postDeparture);
 world.birds=world.birds.filter(b=>b.id!==child.id);world.archive.push(child);
 validateWorld(world);
 await page.setViewportSize({width:320,height:501});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1','{"enabled":false}');
  localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  window.reunionWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.reunionWrites++;
   return put.apply(this,arguments);
  };
 },NOW);
 await page.goto('');await record(page,world);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const controls=page.locator('.game-scene-controls-toggle');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 await page.locator('[data-game-open-menu]').click();
 await page.locator('#game-menu-family').click();
 const roster=page.locator('[data-game-details="family-text"]');
 await roster.locator('summary').click();
 await roster.locator('[data-family-focus="'+child.id+'"]').click();
 await page.locator('[data-family-reunion="'+child.id+'"]').click();
 await expect(page.locator('.game-bird-carousel-face')).toHaveAttribute('data-bird-id',child.id);
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 await page.locator('#game-open-bird').click();
 const picker=page.locator('.game-bird-sheet [data-reunion-memories]'),scene=picker.locator('[data-reunion-scene]');
 const before=await record(page),writes=()=>page.evaluate(()=>window.reunionWrites),initialWrites=await writes();
 await picker.locator('summary').click();
 await expect(picker.locator('[data-reunion-memory]')).toHaveCount(2);
 await expect(picker.locator('[data-reunion-memory="'+postDeparture.id+'"]')).toHaveCount(0);
 for(const cue of ['listen','look','listen']){
  const note=notes[cue],button=picker.locator('[data-reunion-memory="'+note.id+'"]');
  const expected=companionFamilyRecall(note,memories[cue]);
  await expect(button).toContainText(cue==='listen'?'葉の おと':'えだの ひかり');
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed','true');
  await expect(button).toBeFocused();
  await expect(scene).toHaveAttribute('data-reunion-approach',cue);
  await expect(scene).toContainText(note.result);
  await expect(scene).toContainText(cue==='listen'?'おなじ しぐさで こたえた':'ひかりの ほうを むいた');
  const grown=scene.locator('[data-reunion-bird="'+child.id+'"] .game-sprite');
  await expect(grown).toHaveAttribute('data-stage','adult');
  await expect(grown).toHaveAttribute('data-pose',expected);
  const echo=scene.locator('[data-reunion-bird="'+parent.id+'"] .game-sprite');
  if(cue==='listen')await expect(echo).toHaveAttribute('data-pose',expected);
  else await expect(echo).not.toHaveAttribute('data-pose',expected);
  await expect(scene.locator('[data-reunion-finish="'+child.id+'"] .game-sprite')).not.toHaveAttribute('data-pose',expected);
  await expect(scene.locator('[data-reunion-bird="'+stranger.id+'"]')).toHaveCount(0);
  await expect(scene).toBeInViewport({ratio:.85});
  expect(await scene.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
 }
 expect(await record(page)).toEqual(before);
 expect(await writes()).toBe(initialWrites);
 await page.locator('#game-sheet-close').click();await page.locator('#game-open-bird').click();
 await expect(scene).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 expect(await writes()).toBe(initialWrites);
});
