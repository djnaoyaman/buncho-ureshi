import {rememberCompanionFamily,rememberCompanionGarden,rememberParentWater} from '../../src/engine.js';
import {syncCollectionEndings} from '../../src/collection-endings.js';
import {clickWhileWorldIsBeingChecked} from '../fixtures/diary-poll-browser.js';
import {test,expect} from '@playwright/test';
import {makeStudioTemplate} from '../../src/studio.js';
import {feedBird,petBird,talkToBird,economyToken,createBird,collectDropping,cleanGarden,validateWorld,inviteHomeCompanion,equipDecoration,acceptIndependence,familyReunionOffer,inviteIndependentFamily,dismissHomeFriend,inviteHomeDiscovery,travelTo,rememberCompanionWater} from '../../src/engine.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';
import {familyGuideWorld} from '../fixtures/family-garden-guide.js';
import {expeditionToken,revisitExpedition} from '../../src/garden-expedition.js';
import {encounterSystem} from '../../src/encounters.js';
import {companionFamilyRecall,companionGardenObservation,companionGardenReply,companionHomeReply,companionWaterObservation,companionWaterReply,companionWaterScenes} from '../../src/garden-companion-memory.js';
import {advanceObservedWorld} from '../../src/away-session.js';
import {inviteHomePlay,homeToyChoice,inviteHomeArt,homeSignal} from '../../src/home-care-response.js';
async function record(page,w){return page.evaluate(w=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('world',w?'readwrite':'readonly'),s=t.objectStore('world'),q=w?s.put(w,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)};}),w)}
// The protected per-mount FIFO can still own a queued write after a DOM edit.
// Its pending flag only confirms settlement, not success: check complete bytes.
async function settledStudioRaw(page,key='buncho-ureshi-studio-v1'){
 await expect(page.locator('[data-studio="status"]')).toHaveAttribute('data-draft-pending','false');
 return page.evaluate(k=>localStorage.getItem(k),key);
}
async function expectTemplateRaw(page,index){
 const template=makeStudioTemplate(index);
 // Fresh IDs belong to the actual visible layer options, not the stored bytes.
 const ids=await page.locator('[data-studio="layers"] option').evaluateAll(options=>options.map(o=>o.value));
 expect(ids).toHaveLength(template.items.length);
 expect(ids.every(Boolean)&&new Set(ids).size===ids.length).toBe(true);
 const exact=JSON.stringify({...template,items:template.items.map((item,i)=>({...item,id:ids[i]}))});
 const raw=await settledStudioRaw(page);
 expect(raw).toBe(exact);
 return raw;
}
// Unlike the other diary checks, this visit requires a purely local interval
// observation. An external BroadcastChannel notice is deliberately ineligible.
async function clickWhileLocalWorldIsBeingChecked(page,button){
 await page.evaluate(()=>new Promise((resolve,reject)=>{
  const open=indexedDB.open('buncho-ureshi-garden-v1',1);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
   const db=open.result,transaction=IDBDatabase.prototype.transaction;
   const hold=transaction.call(db,'world','readwrite'),records=hold.objectStore('world');
   let held=true;
   window.friendPollQueued=false;
   window.releaseFriendPoll=()=>{held=false;};
   const deadline=setTimeout(window.releaseFriendPoll,12000);
   IDBDatabase.prototype.transaction=function(names,mode,...options){
    const tx=transaction.call(this,names,mode,...options);
    if(this.name===db.name&&names==='world'&&mode==='readwrite')window.friendPollQueued=true;
    return tx;
   };
   hold.oncomplete=()=>{
    clearTimeout(deadline);IDBDatabase.prototype.transaction=transaction;db.close();
   };
   hold.onerror=()=>reject(hold.error);
   function keepReadTransaction(){if(held)records.get('current').onsuccess=keepReadTransaction;}
   keepReadTransaction();resolve();
  };
 }));
 try{
  await page.waitForFunction(()=>window.friendPollQueued);
  await button.click();
 }finally{await page.evaluate(()=>window.releaseFriendPoll());}
}
async function start(page,w,width=375,now=NOW,height=width===402?874:667){
 validateWorld(w);await page.setViewportSize({width,height});await page.addInitScript(at=>{Date.now=()=>at;Math.random=()=>.99;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},now);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');if(await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await page.locator('.game-scene-controls-toggle').click();
}
for(const width of [320,375,402])test(`care responds after commit and settles with exact ordinary rewards at ${width}`,async({page})=>{
 const w=colorPlayWorld();w.birds[0].needs.food=w.birds[0].needs.energy=40;w.paused=false;w.settings.motion=true;
 const second=createBird(w,{home:'resident'});second.needs.food=second.needs.energy=100;
 if(width===375)await page.emulateMedia({reducedMotion:'reduce'});
 await start(page,w,width);await page.locator('#game-open-bird').click();
 for(const kind of ['feed','pet','name','talk','full-pet']){
  const expected=structuredClone(await record(page));let r;
  if(kind==='feed'){r=feedBird(expected,'b1',NOW,economyToken(expected));await page.locator('#game-care-feed').click();}
  else if(kind==='pet'||kind==='full-pet'){r=petBird(expected,'b1',NOW,economyToken(expected));await page.locator('#game-care-pet').press('Enter');}
  else if(kind==='name'){r=talkToBird(expected,'b1',expected.birds[0].name,NOW,economyToken(expected));await page.locator('#game-talk-call').click();}
  else{r=talkToBird(expected,'b1','こんにちは',NOW,economyToken(expected));await page.locator('.game-sheet-talk>summary').click();await page.locator('#game-words').fill('こんにちは');await page.locator('#game-talk-send').click();}
  await expect.poll(()=>record(page)).toEqual(expected);
  if(kind==='full-pet'){expect(r.changed).toBe(false);expect(r.gemAward).toBe(0);}
  await expect(page.locator('#game-care-pet')).toHaveAttribute('data-home-response',/peck|preen|tilt|rest/);
  await expect(page.locator('#game-care-pet')).toHaveAttribute('data-home-response','rest');
  if(kind==='name'){
   const caption=page.locator('.game-bird-sheet .game-reply');
   await expect(caption).toContainText('ゆび、あったかいね。');
   await expect(caption).toBeVisible();
   expect(await caption.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  }
  if(kind==='talk'){
   const reply=page.locator('.game-sheet-talk .game-reply');
   await expect(reply).toBeInViewport({ratio:.95});
   await expect(reply).toHaveText(r.answer);
   await expect(page.locator('#game-words')).toHaveValue('');
  }
  const finger=page.locator('#game-care-pet .game-finger-perch');
  if(kind==='pet'){
   await expect(finger).toBeVisible();
   await expect(page.locator('.game-bird-sheet .game-care-feedback')).toContainText('ゆびに、とまった。');
   const alignment=await finger.evaluate(el=>{
    const tip=el.getBoundingClientRect(),bird=el.nextElementSibling.getBoundingClientRect();
    return {dx:Math.abs(tip.left+tip.width*.5-bird.left-bird.width*.54),
     dy:Math.abs(tip.top+tip.height*10/58-bird.top-bird.height*.975),
     pointer:getComputedStyle(el).pointerEvents,motion:getComputedStyle(el.nextElementSibling).animationName};
   });
   expect(alignment.dx).toBeLessThan(1.5);
   expect(alignment.dy).toBeLessThan(1.5);
   expect(alignment.pointer).toBe('none');
   if(width===375)expect(alignment.motion).toBe('none');
  }else await expect(finger).toHaveCount(0);
  expect(await record(page)).toEqual(expected);
 }
 await page.locator('.game-bird-sheet [data-bird-step="1"]').click();await expect(page.locator('#game-care-pet')).toHaveAttribute('data-care-bird-id',second.id);await expect(page.locator('#game-care-pet')).toHaveAttribute('data-home-response','');
 await page.locator('#game-sheet-close').click();await expect(page.locator('.game-room')).toHaveAttribute('data-home-response','');
});
test('the home portrait follows a light touch without moving its hit box or awarding care',async({page})=>{
 const w=colorPlayWorld();w.paused=false;w.settings.motion=true;
 await page.emulateMedia({reducedMotion:'no-preference'});
 await start(page,w,320);await page.locator('#game-open-bird').click();
 const pet=page.locator('#game-care-pet'),sprite=pet.locator('.game-care-illustration'),plumage=sprite.locator('.game-care-plumage');
 await expect(plumage).toBeVisible();
 await expect(plumage).toHaveCSS('pointer-events','none');
 const square=await plumage.boundingBox(),box=await sprite.boundingBox(),before=await record(page);
 expect(Math.abs(square.width-square.height)).toBeLessThan(1);
 expect(Math.abs(square.y+square.height/2-box.y-box.height/2)).toBeLessThan(1);
 expect(await plumage.evaluate(el=>[getComputedStyle(el,'::before').animationName,getComputedStyle(el.firstElementChild,'::after').animationName])).toEqual(['care-breath','care-blink']);
 for(const [fraction,side] of [[.28,'left'],[.71,'right']]){
  const x=box.x+box.width*fraction,y=box.y+box.height/2;
  await page.mouse.move(x,y);await page.mouse.down();
  await expect(sprite).toHaveAttribute('data-look',side);
  await expect(pet).toHaveAttribute('data-rubbing','active');
  await expect.poll(()=>sprite.evaluate(el=>parseFloat(getComputedStyle(el.querySelector('img')).rotate)*(el.dataset.look==='left'?-1:1))).toBeGreaterThan(.3);
  expect(await sprite.boundingBox()).toEqual(box);
  await page.mouse.up();await page.mouse.move(2,2);
  await expect.poll(()=>sprite.evaluate(el=>parseFloat(getComputedStyle(el.querySelector('img')).rotate)||0)).toBe(0);
 }
 expect(await record(page)).toEqual(before);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(plumage).toBeHidden();
 await expect(sprite.locator('img')).toHaveCSS('rotate','none');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await expect(plumage).toBeVisible();
});
test('a short tap cannot claim the first perch, a stroke can, and closing clears it',async({page})=>{
 const w=colorPlayWorld();w.birds[0].needs.energy=40;
 await start(page,w);await page.locator('#game-open-bird').click();
 const sprite=page.locator('#game-care-pet .game-sprite'),finger=page.locator('#game-care-pet .game-finger-perch');
 await expect(sprite).toBeVisible();
 const before=await record(page);
 await sprite.click();
 await expect(finger).toHaveCount(0);expect(await record(page)).toEqual(before);
 const box=await sprite.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 await page.mouse.move(x-34,y);await page.mouse.down();
 await page.mouse.move(x+34,y,{steps:8});await page.mouse.up();
 await expect(finger).toBeVisible();
 const expected=structuredClone(before);petBird(expected,'b1',NOW,economyToken(expected));
 expect(await record(page)).toEqual(expected);
 await page.locator('#game-sheet-close').click();
 await expect(finger).toHaveCount(0);
});
test('failed save and hidden cancellation never leave a successful response',async({page})=>{
 const w=colorPlayWorld();w.birds[0].needs.food=40;await start(page,w);await page.locator('#game-open-bird').click();
 const before=await record(page);await page.evaluate(()=>{window.__originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('test write rejected','QuotaExceededError');};});
 await page.locator('#game-care-feed').click();await expect(page.locator('.game-bird-sheet .game-warning')).toBeVisible();expect(await record(page)).toEqual(before);await expect(page.locator('#game-care-pet')).toHaveAttribute('data-home-response','');
 await page.evaluate(()=>{IDBObjectStore.prototype.put=window.__originalPut;});await page.locator('#game-care-feed').click();await expect(page.locator('#game-care-pet')).toHaveAttribute('data-home-response','rest');
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
 await expect(page.locator('#game-care-pet')).not.toHaveAttribute('data-home-response','rest');await expect(page.locator('#game-care-pet .game-care-illustration')).toHaveCount(1);
 const after=await record(page);await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));});expect(await record(page)).toEqual(after);
});
test('family targets and cleaning/drop responses use committed outcomes without extra rewards',async({page})=>{
 // Freeze browser timers as well as Date.now while comparing individual commits.
 // The normal health poll is exercised explicitly after the clean receipt.
 await page.clock.install({time:NOW});
 const w=colorPlayWorld();w.birds[0].needs.food=40;w.care.cleanliness=20;
 const full=createBird(w,{home:'resident'});full.needs.food=100;
 w.tick=2;w.birds[0].gemCare.lastDropTick=2;
 w.gems.droppings=[{id:'drop-1',birdId:'b1',createdTick:2,location:'home'}];w.gems.nextDropId=2;
 await start(page,w);await page.clock.pauseAt(NOW+60000);await page.locator('[data-game-open-menu]').click();
 await page.locator('[data-family-care=feed]').click();
 await expect(page.locator('.game-room [data-bird-id=b1] .game-sprite')).toHaveAttribute('data-pose','rest');
 const saved=await record(page);expect(saved.birds.find(b=>b.id==='b1').needs.food).toBe(60);expect(saved.birds.find(b=>b.id===full.id).needs.food).toBe(100);
 await page.locator('.game-menu-close').click();
 const beforeDrop=await record(page);const expectedDrop=structuredClone(beforeDrop);collectDropping(expectedDrop,'drop-1',expectedDrop.revision,NOW);
 await page.locator('[data-gem-collect="drop-1"]').click();await expect(page.locator('.game-room')).toHaveAttribute('data-home-response','drop');expect(await record(page)).toEqual(expectedDrop);
 const expectedClean=structuredClone(expectedDrop);cleanGarden(expectedClean,NOW);
 await page.locator('[data-game-care=clean]').click();await expect(page.locator('.game-room')).toHaveAttribute('data-home-response','clean');expect(await record(page)).toEqual(expectedClean);expect(await page.locator('.game-floor-soil').count()).toBe(1);
 const expectedPoll=structuredClone(expectedClean);advanceObservedWorld(expectedPoll,NOW);
 expect(expectedPoll.revision).toBe(expectedClean.revision+1);expect(expectedPoll.lifecycle.birds.every(b=>b.dirtySinceAt===null)).toBe(true);
 await page.clock.runFor(3000);await expect.poll(()=>record(page)).toEqual(expectedPoll);await expect(page.locator('.game-room')).not.toHaveAttribute('data-home-response','clean');
});

test('a muted name call remembers one meal, then answers in character without extra writes',async({page})=>{
 const w=colorPlayWorld();w.paused=false;w.settings.motion=false;w.birds[0].needs.food=40;
 await start(page,w,320);await page.locator('#game-open-bird').click();
 const expected=await record(page),bird=expected.birds[0];
 feedBird(expected,bird.id,NOW,economyToken(expected));await page.locator('#game-care-feed').click();
 await expect.poll(()=>record(page)).toEqual(expected);
 for(const meal of [true,false]){
  talkToBird(expected,bird.id,'名前を呼ぶ',NOW,economyToken(expected),{callName:true});
  await page.locator('#game-talk-call').click();
  const caption=page.locator('.game-bird-sheet .game-reply');
  await expect(caption).toContainText(bird.name+'だよ。ぴ');
  if(meal)await expect(caption).toContainText('ごちそうさま！');
  else await expect(caption).not.toContainText('ごちそうさま！');
  await expect.poll(()=>record(page)).toEqual(expected);
 }
});

test('small-screen talk keeps unsent words and discards stale success on quota failure',async({page})=>{
 const w=colorPlayWorld();w.birds[0].needs.energy=40;
 await page.emulateMedia({reducedMotion:'reduce'});
 await start(page,w,320);
 await page.locator('#game-open-bird').click();
 await page.locator('#game-talk-call').click();
 await expect(page.locator('.game-care .game-reply')).toBeVisible();
 const before=await record(page),words='いっしょに水浴びしよう';
 await page.locator('.game-sheet-talk>summary').click();
 const input=page.locator('#game-words'),send=page.locator('#game-talk-send');
 await input.fill(words);
 const a=await input.boundingBox(),b=await send.boundingBox();
 expect(Math.abs(a.y-b.y)).toBeLessThan(2);expect(a.width).toBeGreaterThan(120);
 expect(b.height).toBeGreaterThanOrEqual(44);
 expect(await input.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
 await page.evaluate(()=>{window.__realPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('test quota','QuotaExceededError');};});
 await send.click();
 await expect(page.locator('.game-bird-sheet .game-warning')).toBeInViewport({ratio:.95});
 await expect(page.locator('.game-bird-sheet .game-save-strip')).toHaveAttribute('data-save-state','failed');
 await expect(page.locator('.game-bird-sheet .game-reply,.game-gem-reward,[data-care-receipt]')).toHaveCount(0);
 await expect(input).toHaveValue(words);
 expect(await record(page)).toEqual(before);
 await page.evaluate(()=>{IDBObjectStore.prototype.put=window.__realPut;});
 const expected=structuredClone(before);
 const answer=talkToBird(expected,'b1',words,NOW,economyToken(expected));
 await send.click();
 const reply=page.locator('.game-sheet-talk .game-reply');
 await expect(reply).toHaveText(answer.answer);
 await expect(reply).toBeInViewport({ratio:.95});
 await expect(input).toHaveValue('');
 await expect(page.locator('.game-bird-sheet .game-warning')).toHaveCount(0);
 await expect(page.locator('.game-bird-sheet .game-save-strip')).toHaveAttribute('data-save-state','recovered');
 expect(await record(page)).toEqual(expected);
});

test.describe('silent individual pet replies on a small screen',()=>{
 test.use({hasTouch:true,reducedMotion:'reduce'});
 for(const font of [16,32])test(`three personalities, full contact and a rejected write at ${font}px`,async({page})=>{
  const w=colorPlayWorld(),profiles=[
   [{curiosity:25,sociability:40,caution:90},'ぴぃ… そっと、ありがとう。'],
   [{curiosity:90,sociability:45,caution:30},'ぴっ？ ゆびって おもしろいね。'],
   [{curiosity:30,sociability:90,caution:45},'ぴぴっ！ いっしょだね。']
  ];
  const birds=[w.birds[0],createBird(w,{home:'resident'}),createBird(w,{home:'resident'})];
  birds.forEach((bird,i)=>{bird.personality=profiles[i][0];bird.needs.energy=i===2?100:40;});
  await start(page,w,320);
  await page.setViewportSize({width:320,height:568});
  await page.evaluate(font=>{document.documentElement.style.fontSize=font+'px';window.dispatchEvent(new Event('resize'));},font);
  await page.locator('#game-open-bird').click();
  const pet=page.locator('#game-care-pet'),reply=page.locator('.game-bird-sheet .game-care-feedback');
  for(let i=0;i<birds.length;i++){
   const bird=birds[i];await expect(pet).toHaveAttribute('data-care-bird-id',bird.id);
   const expected=await record(page);
   const result=petBird(expected,bird.id,NOW,economyToken(expected));
   await pet.press('Enter');
   await expect(reply).toHaveText((i===0?'ゆびに、とまった。':i===2?'元気いっぱい。':'')+profiles[i][1]);
   await expect(reply).toHaveAttribute('role','status');
   await expect(reply).toHaveAttribute('id','game-care-pet-help');
   await expect(reply).toBeVisible();
   await expect(reply).toHaveCount(1);
   const hit=await reply.evaluate(el=>({fits:el.scrollWidth<=el.clientWidth+1,font:parseFloat(getComputedStyle(el).fontSize),below:el.getBoundingClientRect().top>=document.querySelector('#game-care-pet').getBoundingClientRect().bottom-1}));
   expect(hit.fits).toBe(true);expect(hit.font).toBeGreaterThanOrEqual(font*.85);expect(hit.below).toBe(true);
   await reply.scrollIntoViewIfNeeded();await expect(reply).toBeInViewport({ratio:.95});
   await expect(pet).toHaveAttribute('data-home-response','rest');
   await expect.poll(()=>record(page)).toEqual(expected);
   if(i===2){expect(result.changed).toBe(false);expect(result.gemAward).toBe(0);}
   if(i<birds.length-1){
    await page.locator('.game-bird-sheet [data-bird-step="1"]').click();
    await expect(reply).toHaveCount(0);
   }
  }
  await page.locator('.game-bird-sheet [data-bird-step="-1"]').click();
  const before=await record(page);
  await page.evaluate(()=>{window.__realPetPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('synthetic pet write rejected','QuotaExceededError');};});
  await pet.press('Enter');
  await expect(page.locator('.game-bird-sheet .game-save-strip')).toHaveAttribute('data-save-state','failed');
  await expect(reply).toHaveCount(0);
  await expect(page.locator('#game-care-pet')).toHaveAttribute('data-home-response','');
  expect(await record(page)).toEqual(before);
  await page.evaluate(()=>{IDBObjectStore.prototype.put=window.__realPetPut;});
  const expected=structuredClone(before);
  const id=birds[1].id;petBird(expected,id,NOW,economyToken(expected));
  await pet.press('Enter');
  await expect(reply).toContainText(profiles[1][1]);
  await expect.poll(()=>record(page)).toEqual(expected);
 });
});

test('individual native pet poses before settling, with exact saves and no stale reply',async({page})=>{
 const w=colorPlayWorld();w.paused=false;w.settings.motion=true;
 const profiles=[
  [{curiosity:90,sociability:45,caution:30},'tilt','おもしろい'],
  [{curiosity:30,sociability:90,caution:45},'preen','いっしょ'],
  [{curiosity:25,sociability:40,caution:90},'rest','そっと']
 ];
 const birds=[w.birds[0],createBird(w,{home:'resident'}),createBird(w,{home:'resident'})];
 birds.forEach((bird,i)=>{bird.personality=profiles[i][0];bird.needs.energy=40;});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.clock.install({time:NOW});
 await start(page,w,320);await page.clock.pauseAt(NOW+60000);
 await page.locator('#game-open-bird').click();
 const pet=page.locator('#game-care-pet'),reply=page.locator('.game-bird-sheet .game-care-feedback');
 for(let i=0;i<birds.length;i++){
  const bird=birds[i];await expect(pet).toHaveAttribute('data-care-bird-id',bird.id);
  const expected=await record(page);petBird(expected,bird.id,NOW,economyToken(expected));
  await pet.press('Enter');
  await expect(pet).toHaveAttribute('data-home-response',profiles[i][1]);
  await expect(pet.locator('.game-sprite')).toHaveAttribute('data-pose',profiles[i][1]);
  await expect(reply).toContainText(profiles[i][2]);
  await expect.poll(()=>record(page)).toEqual(expected);
  await page.clock.runFor(1200);
  await expect(pet).toHaveAttribute('data-home-response','rest');
  await expect(pet.locator('.game-sprite')).toHaveAttribute('data-pose','rest');
  expect(await record(page)).toEqual(expected);
  if(i<birds.length-1){
   await page.locator('.game-bird-sheet [data-bird-step="1"]').click();
   await expect(reply).toHaveCount(0);
   await expect(pet).toHaveAttribute('data-home-response','');
  }
 }
});

test('home invitations follow each bird and change real activity without extra rewards',async({page})=>{
 const w=colorPlayWorld(),b=w.birds[0];b.preference='探検';b.personality={curiosity:80,sociability:50,caution:20};b.needs.energy=80;
 const second=createBird(w,{home:'resident'});second.preference='静かな枝';second.needs.energy=80;
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 await page.locator('#game-open-bird').click();await page.locator('.game-sheet-talk>summary').click();
 const sheet=page.locator('.game-bird-sheet');
 for(const [choice,kind,pose] of [['favorite','explore','tilt'],['bath','bath','preen'],['rest','rest','rest']]){
  const expected=structuredClone(await record(page)),result=inviteHomePlay(expected,b.id,choice,NOW,economyToken(expected));
  await sheet.locator('[data-home-play="'+choice+'"]').click();
  await expect(sheet.locator('.game-reply')).toHaveText(result.answer);
  await expect(sheet.locator('.game-sheet-heading h2 + p')).toContainText({explore:'たんけん',bath:'水浴び',rest:'ひとやすみ'}[kind]);
  await expect(sheet.locator('#game-care-pet')).toHaveAttribute('data-home-response',pose);
  await expect.poll(()=>record(page)).toEqual(expected);
  expect(expected.birds.find(x=>x.id===b.id).action.kind).toBe(kind);
 }
 await sheet.locator('[data-bird-step="1"]').click();
 await expect(sheet.locator('#game-care-pet')).toHaveAttribute('data-care-bird-id',second.id);
 if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();
 const expected=structuredClone(await record(page)),result=inviteHomePlay(expected,second.id,'favorite',NOW,economyToken(expected));
 await sheet.locator('[data-home-play="favorite"]').click();
 await expect(sheet.locator('.game-reply')).toHaveText(result.answer);
 await expect(sheet.locator('#game-care-pet')).toHaveAttribute('data-home-response','rest');
 await expect.poll(()=>record(page)).toEqual(expected);
 expect(expected.birds.find(x=>x.id===second.id).action.kind).toBe('rest');
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 expect(await record(page)).toEqual(expected);
});

test('a returning child can choose the older play topic of this bird, not another bird or a duplicate activity',async({page})=>{
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident'}),c=createBird(w,{home:'resident'});
 a.preference='水浴び';a.personality={curiosity:80,sociability:50,caution:20};a.needs.energy=90;
 b.preference='静かな枝';b.personality={curiosity:80,sociability:50,caution:20};b.needs.energy=90;
 // Use ordinary transactions to form different memories, not fabricated fields.
 talkToBird(w,a.id,'遊ぼう',NOW,economyToken(w));
 talkToBird(w,b.id,'水浴びしよう',NOW,economyToken(w));
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await page.locator('.game-scene-controls-toggle').click();
 const sheet=page.locator('.game-bird-sheet'),recall=sheet.locator('#game-talk-recall');
 await page.locator('#game-open-bird').click();
 const openTalk=async()=>{if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();};
 await openTalk();
 await expect(recall).toHaveText('まえの たんけんの話');
 await expect(sheet.locator('[data-home-play="favorite"]')).toHaveText('なにして あそぶ？');
 const expected=structuredClone(await record(page)),result=inviteHomePlay(expected,a.id,'recall-explore',NOW,economyToken(expected));
 expect(expected.birds[0].action.kind).toBe('explore');
 await recall.click();
 await expect(sheet.locator('.game-reply')).toHaveText(result.answer);
 await expect(sheet.locator('.game-sheet-heading h2 + p')).toContainText('たんけん');
 await expect(sheet.locator('#game-care-pet')).toHaveAttribute('data-home-response','tilt');
 await expect.poll(()=>record(page)).toEqual(expected);
 await sheet.locator('[data-bird-step="1"]').click();await openTalk();
 await expect(sheet.locator('#game-care-pet')).toHaveAttribute('data-care-bird-id',b.id);
 await expect(recall).toHaveCount(0);
 await expect(sheet.locator('[data-home-play="bath"]')).toHaveText('まえの 水浴びの話');
 await expect(sheet.locator('[data-home-play="bath"]')).toHaveCount(1);
 await sheet.locator('[data-bird-step="1"]').click();await openTalk();
 await expect(sheet.locator('#game-care-pet')).toHaveAttribute('data-care-bird-id',c.id);
 await expect(recall).toHaveCount(0);
 await expect(sheet.locator('[data-home-play="bath"]')).toHaveText('水浴びしよう');
 expect(await record(page)).toEqual(expected);
});

test('a child can choose a companion for real shared play; a sleepy bird can decline',async({page})=>{
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',name:'ゆき'}),c=createBird(w,{home:'resident',name:'そら'});
 for(const x of [a,b,c]){x.preference='水浴び';x.personality={curiosity:70,sociability:60,caution:20};}
 c.needs.energy=30;
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 const sheet=page.locator('.game-bird-sheet');
 await page.locator('#game-open-bird').click();await sheet.locator('.game-sheet-talk>summary').click();
 await sheet.locator('[data-game-details="home-companions-'+a.id+'"]>summary').click();
 const baseline=await record(page);
 await sheet.locator('[data-home-companion="'+c.id+'"]').click();
 await expect(sheet.locator('.game-reply')).toContainText('ゆっくりしたい');
 await expect(sheet.locator('#game-care-pet')).toHaveAttribute('data-home-response','');
 expect(await record(page)).toEqual(baseline);
 const expected=structuredClone(baseline),result=inviteHomeCompanion(expected,a.id,b.id,economyToken(expected));
 await sheet.locator('[data-home-companion="'+b.id+'"]').click();
 await expect(sheet.locator('.game-reply')).toHaveText(result.answer);
 await expect(sheet.locator('#game-care-pet')).toHaveAttribute('data-home-response','preen');
 await expect.poll(()=>record(page)).toEqual(expected);
 await page.locator('#game-sheet-close').click();
 for(const x of [a,b])await expect(page.locator('.game-room-bird[data-bird-id="'+x.id+'"]')).toHaveAttribute('data-action','bath');
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 expect(await record(page)).toEqual(expected);
});

test('the child can reuse an owned toy for a different activity; the real choice and ordinary memory survive reload',async({page})=>{
 const w=colorPlayWorld(),b=w.birds[0];b.preference='探検';b.personality={curiosity:85,sociability:75,caution:10};b.needs.energy=90;
 w.decor.inventory.push({id:'toy-sky-cozy',slot:'toy',color:'sky',tier:'cozy'});
 const second=createBird(w,{home:'resident'});second.personality={curiosity:20,sociability:30,caution:90};second.needs.energy=90;
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 const sheet=page.locator('.game-bird-sheet');
 const openTalk=async()=>{await page.locator('#game-open-bird').click();if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();};
 const invite=async(id,kind)=>{
  const expected=structuredClone(await record(page)),bird=expected.birds.find(x=>x.id===id),plan=homeToyChoice(expected,bird);
  expect(plan.action).toBe(kind);const button=sheet.locator('[data-home-play="'+plan.choice+'"]');
  await expect(button).toContainText(plan.name);await button.scrollIntoViewIfNeeded();expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  const result=inviteHomePlay(expected,id,plan.choice,NOW,economyToken(expected));
  await button.click();await expect(sheet.locator('.game-reply')).toHaveText(result.answer);
  await expect(sheet.locator('#game-care-pet')).toHaveAttribute('data-home-response',plan.pose);
  await expect.poll(()=>record(page)).toEqual(expected);
  return expected;
 };
 await openTalk();await invite(b.id,'talk');await page.locator('#game-sheet-close').click();
 const dock=page.locator('.game-bottom-dock [data-game-panel="decorate"]');await dock.click();
 await page.locator('[data-decor-slot="toy"]').click();await page.locator('[data-decor-preview="toy-sky-cozy"]').click();
 const expectedEquip=structuredClone(await record(page));equipDecoration(expectedEquip,'toy-sky-cozy');
 await page.locator('[data-decor-equip="toy-sky-cozy"]').click();await expect.poll(()=>record(page)).toEqual(expectedEquip);
 await page.locator('.game-panel-overlay[open] [data-game-close-panel]').click();
 await expect(page.locator('.game-room [data-equipped-slot="toy"]')).toHaveAttribute('data-equipped-item','toy-sky-cozy');
 await openTalk();await invite(b.id,'explore');
 await sheet.locator('[data-bird-step="1"]').click();
 if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();
 const saved=await invite(second.id,'rest');
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 expect(await record(page)).toEqual(saved);
});

test('two birds notice the equipped toy in their own way, and may play or quietly watch',async({page})=>{
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',name:'ゆき'});
 for(const bird of [a,b]){
  bird.action={kind:'rest',target:null,startedTick:w.tick};
  bird.needs.energy=bird.needs.food=90;
 }
 a.personality={curiosity:85,sociability:20,caution:10};a.preference='探検';
 b.personality={curiosity:20,sociability:30,caution:90};b.preference='静かな枝';
 w.decor.inventory.push({id:'toy-sky-cozy',slot:'toy',color:'sky',tier:'cozy'});
 const replacement=w.decor.equipped.toy;
 equipDecoration(w,'toy-sky-cozy');
 w.paused=false;w.settings.motion=true;
 // A hop takes less than one locator polling interval. Record the actual
 // DOM transition so the assertion checks the gesture even after it ends.
 await page.addInitScript(()=>{
  const observed=window.toyInterestsForTest={};
  new MutationObserver(records=>{
   for(const {target} of records){
    const {birdId,homeToyInterest}=target.dataset;
    if(birdId&&homeToyInterest)observed[birdId]=homeToyInterest;
   }
  }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-home-toy-interest']});
 });
 await page.emulateMedia({reducedMotion:'no-preference'});await start(page,w,402);
 const node=bird=>page.locator('.game-room-bird[data-bird-id="'+bird.id+'"]');
 const initial=await record(page);
 await expect.poll(()=>page.evaluate(id=>window.toyInterestsForTest[id],a.id),{timeout:15000}).toBe('approach');
 expect(await record(page)).toEqual(initial);
 await page.emulateMedia({reducedMotion:'reduce'});
 const offer=page.locator('[data-home-toy-invitation]');
 const close=page.locator('#game-sheet-close');
 await expect(node(a)).toHaveAttribute('data-home-toy-look','approach');
 await expect(node(b)).toHaveAttribute('data-home-toy-look','watch');
 await expect(page.locator('[data-home-autonomy]')).toHaveCount(0);
 const before=await record(page);
 await node(b).click();
 await expect(offer.getByRole('button',{name:'そばに いる'})).toBeVisible();
 const watch=offer.getByRole('button',{name:'そっと見守る'});
 expect((await watch.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await watch.click();await expect(offer).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 await close.click();await node(b).click();await expect(offer).toHaveCount(0);
 await close.click();await node(a).click();
 const join=offer.getByRole('button',{name:'いっしょに あそぶ'});
 await expect(join).toBeVisible();expect((await join.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await close.click();expect(await record(page)).toEqual(before);
 const saved=structuredClone(before);
 saved.revision++;saved.birds[0].action={kind:'explore',target:null,startedTick:w.tick};
 await node(a).click();await join.click();
 await expect(page.locator('.game-sheet-talk .game-reply')).toContainText('ちかくから たんけん');
 await expect.poll(()=>record(page)).toEqual(saved);await expect(offer).toHaveCount(0);
 await close.click();
 await page.locator('.game-bottom-dock [data-game-panel="decorate"]').click();
 await page.locator('[data-decor-slot="toy"]').click();
 await page.locator('[data-decor-preview="'+replacement+'"]').click();
 const replaced=structuredClone(saved);equipDecoration(replaced,replacement);
 await page.locator('[data-decor-equip="'+replacement+'"]').click();
 await expect.poll(()=>record(page)).toEqual(replaced);
 await page.locator('.game-panel-overlay[open] [data-game-close-panel]').click();
 await expect(page.locator('.game-room [data-equipped-slot="toy"]')).toHaveAttribute('data-equipped-item',replacement);
 await expect(node(b)).toHaveAttribute('data-home-toy-look','watch');
 await node(b).click();
 const newPlan=homeToyChoice(replaced,replaced.birds[1]);
 await expect(offer).toContainText(newPlan.name);
 await expect(offer).not.toContainText('木のはしご');
 expect(await record(page)).toEqual(replaced);
});

test('both visible birds settle when the reduced-motion event is delayed',async({page})=>{
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',name:'ゆき'});
 for(const bird of [a,b]){
  bird.action={kind:'rest',target:null,startedTick:w.tick};
  bird.needs.energy=bird.needs.food=90;
 }
 a.personality={curiosity:85,sociability:20,caution:10};a.preference='探検';
 b.personality={curiosity:20,sociability:30,caution:90};b.preference='静かな枝';
 w.decor.inventory.push({id:'toy-sky-cozy',slot:'toy',color:'sky',tier:'cozy'});
 equipDecoration(w,'toy-sky-cozy');
 w.paused=false;w.settings.motion=true;
 // Withhold app listeners so this test covers the period before notification.
 // The media match and CSS stay native, even when the browser delays the event.
 await page.addInitScript(()=>{
  const match=window.matchMedia.bind(window);
  window.motionListenersHeld=0;
  window.matchMedia=value=>{
   const media=match(value);
   if(value==='(prefers-reduced-motion: reduce)'){
    const add=media.addEventListener.bind(media);
    media.addEventListener=(type,listener,options)=>{
     if(type==='change')window.motionListenersHeld++;
     else add(type,listener,options);
    };
   }
   return media;
  };
 });
 await page.emulateMedia({reducedMotion:'no-preference'});
 await start(page,w,402);
 const before=await record(page);
 const node=id=>page.locator('.game-room-bird[data-bird-id="'+id+'"]');
 for(const bird of [a,b])await expect(node(bird.id)).toBeInViewport();
 await expect(node(a.id)).toHaveAttribute('data-home-toy-interest','approach');
 await expect(node(a.id)).toHaveAttribute('data-home-autonomy',/gaze|hop/);
 await expect.poll(()=>page.evaluate(()=>window.motionListenersHeld)).toBeGreaterThan(0);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect.poll(()=>page.evaluate(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
 await expect(node(a.id)).toHaveAttribute('data-home-toy-look','approach');
 await expect(node(b.id)).toHaveAttribute('data-home-toy-look','watch');
 await expect(page.locator('[data-home-autonomy]')).toHaveCount(0);
 const offer=page.locator('[data-home-toy-invitation]');
 const close=page.locator('#game-sheet-close');
 await node(b.id).click();
 await expect(offer.getByRole('button',{name:'そばに いる'})).toBeVisible();
 await clickWhileWorldIsBeingChecked(page,offer.getByRole('button',{name:'そっと見守る'}));
 await expect(offer).toHaveCount(0);
 await close.click();await node(a.id).click();
 await expect(offer.getByRole('button',{name:'いっしょに あそぶ'})).toBeVisible();
 expect(await record(page)).toEqual(before);
});

test('two family birds respond differently to a real equipped toy and the shared diary records that choice',async({page})=>{
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',name:'ゆき',sex:a.sex==='male'?'female':'male'}),c=createBird(w,{home:'resident',name:'そら',stage:'juvenile',parents:[a.id,b.id],generation:1});
 a.partner=b.id;b.partner=a.id;a.pairTick=b.pairTick=w.tick;
 for(const x of [a,b,c])x.needs.energy=90;
 a.preference='探検';a.personality={curiosity:85,sociability:80,caution:10};
 c.preference='静かな枝';c.personality={curiosity:30,sociability:35,caution:40};
 b.needs.energy=30;
 w.decor.inventory.push({id:'toy-sky-cozy',slot:'toy',color:'sky',tier:'cozy'});equipDecoration(w,'toy-sky-cozy');
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 const sheet=page.locator('.game-bird-sheet');
 await page.locator('#game-open-bird').click();await sheet.locator('.game-sheet-talk>summary').click();
 const details=sheet.locator('[data-game-details="home-toy-companions-'+a.id+'"]');
 await expect(details.locator('summary')).toContainText('木のはしご');await details.locator('summary').click();
 const before=await record(page);
 await details.locator('[data-home-toy-companion="'+b.id+'"]').click();await expect(sheet.locator('.game-reply')).toContainText('ゆっくりしたい');
 expect(await record(page)).toEqual(before);
 const expected=structuredClone(before),result=inviteHomeCompanion(expected,a.id,c.id,economyToken(expected),'toy:toy-sky-cozy');
 const choice=details.locator('[data-home-toy-companion="'+c.id+'"]');await choice.scrollIntoViewIfNeeded();expect((await choice.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await choice.click();await expect(sheet.locator('.game-reply')).toHaveText(result.answer);
 expect(result.answer).toContain('たんけん');expect(result.answer).toContain('そっと見ていた');
 await expect.poll(()=>record(page)).toEqual(expected);
 await page.locator('#game-sheet-close').click();
 for(const [x,kind] of [[a,'explore'],[c,'rest']])await expect(page.locator('.game-room-bird[data-bird-id="'+x.id+'"]')).toHaveAttribute('data-action',kind);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('[data-game-open-menu]').click();await page.locator('.game-secondary-menu [data-game-panel="diary"]').click();
 const memory=page.locator('.diary-paper-play li').filter({hasText:result.answer});
 await expect(memory).toBeVisible();await expect(memory.locator('[data-game-event-art="'+expected.events.at(-1).id+'"]')).toBeVisible();
 expect(await record(page)).toEqual(expected);
});

test('an archived independent child returns from the family roster and makes a new reunion memory with a parent',async({page})=>{
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',name:'ゆき',sex:a.sex==='male'?'female':'male'}),c=createBird(w,{home:'resident',name:'そら',stage:'adult',parents:[a.id,b.id],generation:1});
 a.partner=b.id;b.partner=a.id;a.pairTick=b.pairTick=w.tick;
 for(let i=0;i<3;i++)createBird(w,{home:'resident'});
 for(const x of [a,b,c])x.needs.energy=90;
 a.preference='探検';a.personality={curiosity:85,sociability:80,caution:10};
 c.preference='静かな枝';c.personality={curiosity:30,sociability:35,caution:40};
 w.decor.inventory.push({id:'toy-sky-cozy',slot:'toy',color:'sky',tier:'cozy'});equipDecoration(w,'toy-sky-cozy');
 expect(acceptIndependence(w,[c.id],economyToken(w),NOW).changed).toBe(true);
 w.birds=w.birds.filter(x=>x!==c);w.archive.push(c);
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 await page.locator('.game-bottom-dock [data-game-panel="family"]').click();
 const roster=page.locator('[data-game-details="family-text"]');
 await roster.locator('summary').click();await roster.locator('[data-family-focus="'+c.id+'"]').click();
 const before=await record(page),expected=structuredClone(before);
 expect(inviteIndependentFamily(expected,c.id,economyToken(expected)).ready).toBe(true);
 const invite=page.locator('[data-family-reunion="'+c.id+'"]');await expect(invite).toHaveText('おうちに招く');await invite.click();
 await expect(page.locator('.game-app')).toHaveAttribute('data-panel','garden');
 await expect(page.locator('.game-bird-carousel-face')).toHaveAttribute('data-bird-id',c.id);
 await expect.poll(()=>record(page)).toEqual(expected);
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('#game-open-bird').click();
 const sheet=page.locator('.game-bird-sheet');await sheet.locator('.game-sheet-talk>summary').click();
 const choices=sheet.locator('[data-game-details="home-toy-companions-'+c.id+'"]');
 await choices.locator('summary').click();
 const result=inviteHomeCompanion(expected,c.id,a.id,economyToken(expected),'toy:toy-sky-cozy');
 expect(result.topic).toBe('play');await choices.locator('[data-home-toy-companion="'+a.id+'"]').click();
 await expect(sheet.locator('.game-reply')).toHaveText(result.answer);
 await expect.poll(()=>record(page)).toEqual(expected);
 await page.locator('#game-sheet-close').click();
 await expect(page.locator('.game-room-bird[data-bird-id="'+a.id+'"]')).toHaveAttribute('data-action','explore');
 await expect(page.locator('.game-room-bird[data-bird-id="'+c.id+'"]')).toHaveAttribute('data-action','rest');
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('[data-game-open-menu]').click();await page.locator('.game-secondary-menu [data-game-panel="diary"]').click();
 const memory=page.locator('.diary-paper-play li').filter({hasText:result.answer});
 await expect(memory).toBeVisible();await expect(memory.locator('[data-game-event-art="'+expected.events.at(-1).id+'"]')).toBeVisible();
 expect(await record(page)).toEqual(expected);
});

test('a visiting grown child can return either remembered discovery to the parent who shared it',async({page})=>{
 const {world:w,parent,child,sibling}=familyGuideWorld('listen',{both:true,childPreference:'おしゃべり',siblingPreference:'静かな枝'});
 expect(encounterSystem.leaveGarden(w,expeditionToken(w)).changed).toBe(true);
 child.stage='adult';
 for(let i=0;i<2;i++)createBird(w,{home:'resident'});
 expect(acceptIndependence(w,[child.id],economyToken(w),NOW).changed).toBe(true);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.reunionWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.reunionWrites++;
   return put.apply(this,arguments);
  };
 });
 await start(page,w,320);
 await page.locator('#game-open-bird').click();
 await expect(page.locator('[data-reunion-memories]')).toHaveCount(0);
 await page.locator('#game-sheet-close').click();
 await page.locator('.game-bottom-dock [data-game-panel="family"]').click();
 const roster=page.locator('[data-game-details="family-text"]');
 await roster.locator('summary').click();
 await roster.locator(`[data-family-focus="${child.id}"]`).click();
 await page.locator(`[data-family-reunion="${child.id}"]`).click();
 await expect(page.locator('.game-bird-carousel-face')).toHaveAttribute('data-bird-id',child.id);
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('#game-open-bird').click();
 const sheet=page.locator('.game-bird-sheet'),memories=sheet.locator('[data-reunion-memories]');
 await expect(sheet.locator('.game-sheet-talk > summary')).toHaveCount(1);
 const before=await record(page),writes=await page.evaluate(()=>window.reunionWrites);
 await memories.locator('summary').click();
 await expect(memories.locator('button')).toHaveCount(2);
 const expected=before.journal.filter(e=>e.kind==='family-garden-memory'&&e.ids[1]===child.id);
 const scene=memories.locator('[data-reunion-scene]');
 for(const [approach,label] of [['listen','みずの リズム'],['look','そらの うつった なみ'],['listen','みずの リズム']]){
  const entry=expected.find(e=>e.condition.endsWith(':'+approach));
  const choice=memories.locator(`[data-reunion-memory="${entry.id}"]`);
  await expect(choice).toContainText(label);
  expect((await choice.boundingBox()).height).toBeGreaterThanOrEqual(44);
  // Match the CI's second-choice collision with a genuine queued local poll,
  // retaining the original three distinct operations and exact-save checks.
  if(approach==='look')await clickWhileLocalWorldIsBeingChecked(page,choice);
  else await choice.click();
  await expect(choice).toHaveAttribute('aria-pressed','true');
  await expect(scene).toHaveAttribute('data-reunion-approach',approach);
  await expect(scene).toBeInViewport({ratio:.95});
  await expect(scene).toContainText('あのとき');
  await expect(scene).toContainText('また あえた いま');
  for(const reaction of entry.result.split('／'))await expect(scene).toContainText(reaction);
  await expect(scene.locator('[data-reunion-bird]').first()).toHaveAttribute('data-reunion-bird',child.id);
  await expect(scene.locator('[data-reunion-bird]').last()).toHaveAttribute('data-reunion-bird',parent.id);
  await expect(scene.locator(`[data-reunion-bird="${sibling.id}"]`)).toHaveCount(0);
  expect(await scene.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
 }
 await sheet.locator('#game-sheet-close').click();
 await page.locator('#game-open-bird').click();
 await expect(scene).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 expect(await page.evaluate(()=>window.reunionWrites)).toBe(writes);
 await sheet.locator('[data-home-goodbye]').click();
 await expect(sheet).not.toBeVisible();
 await expect(page.locator('.game-bird-carousel-face')).toHaveAttribute('data-bird-id',parent.id);
});

test('the garden passes the exact two birds to a diary game with two kinds of imitation at home',async({page})=>{
 const {world,child,sibling}=familyGuideWorld('listen',{both:true,siblingPreference:'静かな枝'});
 world.journal=world.journal.filter(e=>!(e.kind==='family-garden-memory'&&e.ids[1]===child.id&&e.condition.endsWith(':listen')));
 expect(encounterSystem.leaveGarden(world,expeditionToken(world)).changed).toBe(true);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.homeExchangeWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.homeExchangeWrites++;
   return put.apply(this,arguments);
  };
 });
 await start(page,world,320,NOW+1000000);
 await page.locator('.game-field-nav [data-game-panel="outdoors"]').click();
 const card=page.locator('[data-garden-details=expedition]'),exchange=card.locator('[data-family-exchange-key]');
 await card.locator(':scope > summary').click();
 await exchange.locator(':scope > summary').click();
 await exchange.locator('[data-family-exchange-order="listen"]').click();
 await exchange.locator('[data-family-exchange-diary]').click();
 const select=page.locator('[data-diary-exchange="expedition-brook"] [data-diary-exchange-pair]');
 await expect(select).toHaveCount(1);
 await expect(select).toBeFocused();
 await expect(select).toContainText(`そら（番号 ${sibling.id.slice(1)}）と そら（番号 ${child.id.slice(1)}）`);
 await expect(select).toContainText('おうちへ かえる');
 const laterVisit=await record(page),oldVisit=laterVisit.encounters.garden.visits.komorebi;
 expect(encounterSystem.leaveGarden(laterVisit,expeditionToken(laterVisit)).changed).toBe(true);
 expect(encounterSystem.selectGarden(laterVisit,'komorebi',expeditionToken(laterVisit)).changed).toBe(true);
 expect(laterVisit.encounters.garden.visits.komorebi).toBe(oldVisit+1);
 await select.evaluate((button,w)=>new Promise((resolve,reject)=>{
  const request=indexedDB.open('buncho-ureshi-garden-v1',1);
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result,t=db.transaction('world','readwrite');
   t.objectStore('world').put(w,'current');
   t.onerror=()=>reject(t.error);
   t.oncomplete=()=>{
    db.close();
    const observer=new MutationObserver(()=>{if(!button.isConnected){observer.disconnect();resolve();}});
    observer.observe(document.body,{childList:true,subtree:true});
    button.click();
   };
  };
 }),laterVisit);
 expect(await record(page)).toEqual(laterVisit);
 await expect(select).toContainText('おうちへ かえる');
 await select.click();
 await expect(select).toContainText('まねっこで あそぶ');
 await expect(select).toBeFocused();
 const before=await record(page),writes=await page.evaluate(()=>window.homeExchangeWrites);
 expect(before.encounters.garden.open).toBe(false);
 const scene=page.locator('[data-home-exchange]'),result=scene.locator('[data-home-exchange-result]');
 await select.click();
 await expect(scene).toContainText('みずの リズム');
 await expect(scene).toContainText('そらの うつった なみ');
 for(const [mode,first,second,line] of [['rhythm',sibling,child,'ふたりの リズム'],['pose',child,sibling,'おなじ むき']]){
  const choice=scene.locator(`[data-home-exchange-choice="${mode}"]`);
  expect((await choice.boundingBox()).height).toBeGreaterThanOrEqual(48);
  await choice.click();
  await expect(choice).toHaveAttribute('aria-pressed','true');
  await expect(result).toHaveAttribute('data-home-exchange-result',mode);
  await expect(result).toBeInViewport({ratio:.95});
  await expect(result.locator('[data-home-exchange-bird]').first()).toHaveAttribute('data-home-exchange-bird',first.id);
  await expect(result.locator('[data-home-exchange-bird]').last()).toHaveAttribute('data-home-exchange-bird',second.id);
  await expect(result).toContainText(line);
 }
 await page.locator('#game-sheet-close').click();
 await expect(select).toBeFocused();
 await select.click();
 await expect(result).toHaveCount(0);
 await page.keyboard.press('Escape');
 await expect(select).toBeFocused();
 expect(await record(page)).toEqual(before);
 expect(await page.evaluate(()=>window.homeExchangeWrites)).toBe(writes);
});

test('a garden discovery becomes a different home activity for each bird and an editable remembered card',async({page})=>{
 const {encounterSystem}=await import('../../src/encounters.js');
 const {startExpedition,chooseExpedition,completeExpedition,expeditionToken}=await import('../../src/garden-expedition.js');
 const {inviteHomeDiscovery}=await import('../../src/engine.js');
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',name:'ゆき'});
 a.preference='水浴び';a.personality={curiosity:70,sociability:80,caution:10};
 b.preference='静かな枝';b.personality={curiosity:25,sociability:30,caution:60};
 for(const x of [a,b])x.needs.food=x.needs.energy=90;
 w.paused=false;encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 const actors=w.encounters.gardenFriends.regulars.slice(0,2);actors.forEach(r=>r.lastInteractionTick=w.tick);
 expect(startExpedition(w,'brook',actors.map(r=>r.id),expeditionToken(w)).changed).toBe(true);
 expect(chooseExpedition(w,'listen',expeditionToken(w)).changed).toBe(true);
 expect(completeExpedition(w,expeditionToken(w)).changed).toBe(true);
 encounterSystem.leaveGarden(w,expeditionToken(w));w.paused=true;
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 await page.locator('#game-open-bird').click();
 const sheet=page.locator('.game-bird-sheet'),expected=structuredClone(await record(page));
 const play=async(x,action)=>{
  if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();
  const details=sheet.locator('[data-game-details="home-discovery-'+x.id+'"]');
  if(await details.getAttribute('open')===null)await details.locator('summary').click();
  const button=details.locator('[data-home-play="discovery:expedition-brook"]');
  await expect(button).toHaveText('みずの リズム');await button.scrollIntoViewIfNeeded();
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  const result=inviteHomeDiscovery(expected,x.id,'discovery:expedition-brook',economyToken(expected));
  expect(expected.birds.find(y=>y.id===x.id).action.kind).toBe(action);
  await button.click();await expect(sheet.locator('.game-reply')).toHaveText(result.answer);
  await expect(sheet.locator('#game-care-pet')).toHaveAttribute('data-home-response',result.homePlayPose);
  await expect.poll(()=>record(page)).toEqual(expected);return result;
 };
 await play(a,'talk');await sheet.locator('[data-bird-step="1"]').click();
 const result=await play(b,'rest');
 await page.locator('#game-sheet-close').click();
 for(const [x,kind] of [[a,'talk'],[b,'rest']])await expect(page.locator('.game-room-bird[data-bird-id="'+x.id+'"]')).toHaveAttribute('data-action',kind);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('[data-game-open-menu]').click();await page.locator('.game-secondary-menu [data-game-panel="diary"]').click();
 const memory=page.locator('.diary-paper-play li').filter({hasText:result.answer});
 await expect(memory).toBeVisible();await memory.locator('[data-game-event-art="'+expected.journal.at(-1).id+'"]').click();
 await expect(page.locator('[data-studio="title"]')).toHaveValue('みずの リズムを見せた日');
 await expect(page.locator('[data-studio="canvas"]')).toBeVisible();
 await expect(page.locator('[data-studio="background"]')).toHaveValue('4');
 expect(await record(page)).toEqual(expected);
 // Editing a genuine diary card preserves its source, including after reload.
 const key='buncho-ureshi-studio-v1',frameKey='buncho-ureshi-room-art-v1';
 const initialRaw=await settledStudioRaw(page,key),initialDraft=JSON.parse(initialRaw);
 expect(initialRaw).toBe(JSON.stringify(initialDraft));
 expect(initialDraft.title).toBe('みずの リズムを見せた日');
 const title=page.locator('[data-studio="title"]');await title.fill('みずのおもいで');await title.press('Enter');
 const exact=JSON.stringify({...initialDraft,title:'みずのおもいで'});
 expect(await settledStudioRaw(page,key)).toBe(exact);
 const draft=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 expect(draft.memory).toEqual({worldId:expected.worldId,eventId:expected.journal.at(-1).id,at:expected.journal.at(-1).at,ids:[b.id]});
 await page.reload();await expect(title).toHaveValue('みずのおもいで');
 expect(await settledStudioRaw(page,key)).toBe(exact);
 expect(await record(page)).toEqual(expected);
 // A different template is no longer that memory; undo restores the exact draft.
 page.on('dialog',d=>d.accept());
 await page.locator('[data-template="0"]').click();
 await expectTemplateRaw(page,0);
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).memory,key)).toBeUndefined();
 await page.locator('[data-action="undo"]').click();
 expect(await settledStudioRaw(page,key)).toBe(exact);
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)).toEqual(draft);
 await page.locator('[data-action="export"]').click();
 await expect(page.locator('[data-studio="export-panel"]')).toBeVisible({timeout:25000});
 await page.locator('[data-action="room-art"]').click();
 const frame=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),frameKey);
 expect(frame.memory).toEqual(draft.memory);expect(frame.image).toMatch(/^data:image\/png;base64,/);
 expect(await record(page)).toEqual(expected);
 await page.locator('[data-studio="room-frame"] a').click();await expect(page.locator('[data-room-art]')).toHaveAttribute('data-room-art',frame.id);
 if(await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await page.locator('.game-scene-controls-toggle').click();
 await page.locator('#game-open-bird').click();
 if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();
 const look=sheet.locator('[data-home-play="art:'+frame.id+'"]');
 await expect(look).toHaveText('えを いっしょに見る');
 await sheet.locator('[data-bird-step="1"]').click();
 if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();
 await expect(look).toHaveText('おもいでの えを 見る');
 const recalled=inviteHomeArt(expected,b.id,frame,economyToken(expected));
 await look.click();await expect(sheet.locator('.game-reply')).toHaveText(recalled.answer);expect(recalled.answer).toContain('おぼえてるよ');
 await expect.poll(()=>record(page)).toEqual(expected);
});

test('parent remembers a real discovery and shares it with a chosen child, then both can keep the card',async({page})=>{
 const {encounterSystem}=await import('../../src/encounters.js');
 const {startExpedition,chooseExpedition,completeExpedition,expeditionToken}=await import('../../src/garden-expedition.js');
 const {inviteHomeDiscovery}=await import('../../src/engine.js');
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',sex:'male',name:'ゆき'}),c=createBird(w,{home:'resident',name:'そら',stage:'juvenile',parents:[a.id,b.id],generation:1});
 a.partner=b.id;b.partner=a.id;a.pairTick=b.pairTick=w.tick;
 a.preference='おしゃべり';a.personality={curiosity:55,sociability:80,caution:10};
 c.preference='静かな枝';c.personality={curiosity:30,sociability:30,caution:60};
 for(const x of [a,b,c])x.needs.food=x.needs.energy=90;
 w.paused=false;encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 const actors=w.encounters.gardenFriends.regulars.slice(0,2);actors.forEach(r=>r.lastInteractionTick=w.tick);
 expect(startExpedition(w,'brook',actors.map(r=>r.id),expeditionToken(w)).changed).toBe(true);
 expect(chooseExpedition(w,'listen',expeditionToken(w)).changed).toBe(true);
 expect(completeExpedition(w,expeditionToken(w)).changed).toBe(true);
 encounterSystem.leaveGarden(w,expeditionToken(w));w.paused=true;
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 await page.locator('#game-open-bird').click();
 const sheet=page.locator('.game-bird-sheet'),expected=structuredClone(await record(page));
 await sheet.locator('.game-sheet-talk>summary').click();
 const family=sheet.locator('[data-game-details="home-family-discovery-'+a.id+'"]');
 await expect(family).toHaveCount(0);
 const discovery=sheet.locator('[data-game-details="home-discovery-'+a.id+'"]');
 await discovery.locator('summary').click();
 const personal=inviteHomeDiscovery(expected,a.id,'discovery:expedition-brook',economyToken(expected));
 await discovery.locator('[data-home-play="discovery:expedition-brook"]').click();
 await expect(sheet.locator('.game-reply')).toHaveText(personal.answer);
 await expect.poll(()=>record(page)).toEqual(expected);
 await family.locator('summary').click();
 await expect(family.locator('[data-home-companion]')).toHaveCount(1);
 const button=family.locator('[data-home-companion="'+c.id+'"]');
 await expect(button).toHaveText('そらと');await button.scrollIntoViewIfNeeded();
 expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 const r=inviteHomeCompanion(expected,a.id,c.id,economyToken(expected),'family-discovery:expedition-brook');
 expect(r.topic).toBe('play');await button.click();
 await expect(sheet.locator('.game-reply')).toHaveText(r.answer);
 await expect.poll(()=>record(page)).toEqual(expected);
 await page.locator('#game-sheet-close').click();
 for(const [x,kind] of [[a,'talk'],[c,'rest']])await expect(page.locator('.game-room-bird[data-bird-id="'+x.id+'"]')).toHaveAttribute('data-action',kind);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('[data-game-open-menu]').click();await page.locator('.game-secondary-menu [data-game-panel="diary"]').click();
 const memory=page.locator('.diary-paper-play li').filter({hasText:r.answer});
 await expect(memory).toBeVisible();await memory.locator('[data-game-event-art="'+expected.journal.at(-1).id+'"]').click();
 await expect(page.locator('[data-studio="title"]')).toHaveValue('みずの リズムを うけついだ日');
 await expect(page.locator('[data-studio="canvas"]')).toBeVisible();
 await expect(page.locator('[data-studio="background"]')).toHaveValue('4');
 expect(await record(page)).toEqual(expected);
});

// Actual native PNG export, not a fabricated frame or test-only route.
test('an atelier picture becomes a real room frame and a free individual play choice',async({page})=>{
 const w=colorPlayWorld();const b=w.birds[0],second=createBird(w,{home:'resident'});
 for(const bird of [b,second]){bird.needs.food=bird.needs.energy=80;bird.preference='静かな枝';bird.action={kind:'rest',target:null,startedTick:w.tick};}
 Object.assign(b.personality,{curiosity:20,sociability:85,caution:10});Object.assign(second.personality,{curiosity:85,sociability:20,caution:10});
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 const before=await record(page),key='buncho-ureshi-room-art-v1',draft='buncho-ureshi-studio-v1';
 const local=k=>page.evaluate(k=>localStorage.getItem(k),k);
 page.on('dialog',d=>d.accept());await page.goto('studio/');
 const exportFrame=async index=>{
  await page.locator('[data-template="'+index+'"]').click();
  const draftBefore=await expectTemplateRaw(page,index);expect(draftBefore).not.toBeNull();
  await page.locator('[data-action="export"]').click();
  await expect(page.locator('[data-studio="export-panel"]')).toBeVisible({timeout:25000});
  await page.locator('[data-action="room-art"]').click();await expect(page.locator('[data-studio="room-frame"]')).toBeVisible();
  const frame=JSON.parse(await local(key));expect(frame.image).toMatch(/^data:image\/png;base64,/);
  expect(await local(draft)).toBe(draftBefore);expect(await record(page)).toEqual(before);
  await page.locator('[data-studio="room-frame"] a').click();await expect(page).toHaveURL(/game\/$/);
  const img=page.locator('[data-room-art] img');
  await expect(img).toHaveAttribute('src',frame.image);await expect.poll(()=>img.evaluate(i=>i.naturalWidth)).toBe(256);
  await expect(img).toHaveCSS('pointer-events','none');
  await expect(page.locator('[data-room-art]')).toBeInViewport({ratio:.5});
  return frame;
 };
 const first=await exportFrame(4);expect(first.theme).toBe('friends');
 if(await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await page.locator('.game-scene-controls-toggle').click();
 await page.locator('#game-open-bird').click();await page.locator('.game-sheet-talk>summary').click();
 const expected=await record(page);
 const look=page.locator('[data-home-play="art:'+first.id+'"]');
 expect((await look.boundingBox()).height).toBeGreaterThanOrEqual(44);
 const r=inviteHomeArt(expected,b.id,first,economyToken(expected));await look.click();
 await expect(page.locator('.game-sheet-talk .game-reply')).toHaveText(r.answer);await expect.poll(()=>record(page)).toEqual(expected);
 expect(expected.birds[0].action.kind).toBe('talk');
 await page.locator('.game-bird-sheet [data-bird-step="1"]').click();
 if(await page.locator('.game-sheet-talk').getAttribute('open')===null)await page.locator('.game-sheet-talk>summary').click();
 const r2=inviteHomeArt(expected,second.id,first,economyToken(expected));await look.click();
 await expect(page.locator('.game-sheet-talk .game-reply')).toHaveText(r2.answer);await expect.poll(()=>record(page)).toEqual(expected);
 expect(expected.birds[1].action.kind).toBe('explore');
 await page.reload();await expect(page.locator('[data-room-art]')).toHaveAttribute('data-room-art',first.id);
 await page.goto('studio/');
 await page.locator('[data-template="0"]').click();const expectedEdited=await expectTemplateRaw(page,0);await page.locator('[data-action="export"]').click();
 await expect(page.locator('[data-studio="export-panel"]')).toBeVisible({timeout:25000});
 const edited=await local(draft);expect(edited).toBe(expectedEdited);await page.locator('[data-action="room-art"]').click();
 const replacement=JSON.parse(await local(key));expect(replacement.theme).toBe('nature');expect(replacement.id).not.toBe(first.id);expect(replacement.image).not.toBe(first.image);
 expect(await local(draft)).toBe(edited);expect(await record(page)).toEqual(expected);
 await page.locator('[data-studio="room-frame"] a').click();await expect(page.locator('[data-room-art]')).toHaveAttribute('data-room-art',replacement.id);
 if(await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await page.locator('.game-scene-controls-toggle').click();
 await page.locator('#game-open-bird').click();await page.locator('.game-sheet-talk>summary').click();
 const r3=inviteHomeArt(expected,b.id,replacement,economyToken(expected));await page.locator('[data-home-play="art:'+replacement.id+'"]').click();
 await expect(page.locator('.game-sheet-talk .game-reply')).toHaveText(r3.answer);await expect.poll(()=>record(page)).toEqual(expected);expect(expected.birds[0].action.kind).toBe('rest');
 await page.goto('studio/');await page.locator('[data-action="remove-room-art"]').click();await expect(page.locator('[data-studio="room-frame"]')).toBeHidden();
 expect(await local(key)).toBeNull();expect(await local(draft)).toBe(edited);expect(await record(page)).toEqual(expected);
 await page.goto('game/');await expect(page.locator('.game-room')).toBeVisible();await expect(page.locator('[data-room-art]')).toHaveCount(0);
});

// Different displayed subjects attract different resting birds themselves.
// The atelier export and the explicit invitation are exercised above.
test('watching a framed picture is individual, voluntary, and still in quiet mode',async({page})=>{
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',name:'そら'});
 w.paused=false;w.settings.motion=true;
 for(const bird of [a,b]){bird.needs.food=bird.needs.energy=90;bird.preference='水浴び';bird.action={kind:'rest',target:null,startedTick:w.tick};}
 a.personality={curiosity:85,sociability:20,caution:10};b.personality={curiosity:20,sociability:85,caution:10};
 await page.emulateMedia({reducedMotion:'no-preference'});await start(page,w,402);
 const before=await record(page);
 const frame=async theme=>{
  await page.evaluate(theme=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
   const ctx=canvas.getContext('2d');ctx.fillStyle=theme==='nature'?'#598f60':'#f0bf88';ctx.fillRect(0,0,64,64);
   localStorage.setItem('buncho-ureshi-room-art-v1',JSON.stringify({version:1,id:'synthetic-'+theme,theme,image:canvas.toDataURL('image/png')}));
  },theme);
  await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  await expect(page.locator('[data-room-art]')).toHaveAttribute('data-art-theme',theme);
  await expect.poll(()=>page.locator('[data-room-art] img').evaluate(i=>i.naturalWidth)).toBe(64);
 };
 const node=x=>page.locator('.game-room-bird[data-bird-id="'+x.id+'"]');
 const direction=x=>node(x).evaluate(n=>{
  const b=n.getBoundingClientRect(),p=document.querySelector('[data-room-art]').getBoundingClientRect();
  const dx=(p.left+p.right-b.left-b.right)/2;return Math.abs(dx)<8?'back':dx<0?'left':'right';
 });
 await frame('nature');
 await expect(node(a)).toHaveAttribute('data-home-autonomy','gaze',{timeout:15000});
 const pose=await direction(a);await expect(node(a).locator('.game-sprite')).toHaveAttribute('data-pose',pose);
 const box=await node(a).boundingBox();
 await expect(node(b)).not.toHaveAttribute('data-home-autonomy','gaze');
 await expect(page.locator('.game-scene-caption')).toContainText('えを 見てるよ');
 await page.waitForTimeout(250);expect(await node(a).boundingBox()).toEqual(box);
 await expect(node(a)).not.toHaveAttribute('data-home-autonomy','gaze',{timeout:5000});
 expect(await record(page)).toEqual(before);
 await page.emulateMedia({reducedMotion:'reduce'});await frame('friends');
 await expect(node(b)).toHaveAttribute('data-home-art-look',await direction(b));
 await expect(node(b).locator('.game-sprite')).toHaveAttribute('data-pose',await direction(b));
 await expect(node(a)).not.toHaveAttribute('data-home-art-look',/left|right|back/);
 const quietBox=await node(b).boundingBox();await page.waitForTimeout(1500);
 expect(await node(b).boundingBox()).toEqual(quietBox);
 await expect(page.locator('[data-home-autonomy]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 const offer=page.locator('[data-home-art-invitation]');
 await node(a).click();
 await expect(offer).toHaveCount(0);
 await page.locator('#game-sheet-close').click();
 await node(b).click();
 const watch=offer.getByRole('button',{name:'そっと見守る',exact:true});
 await expect(watch).toBeVisible();
 expect((await watch.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await watch.click();await expect(offer).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 await page.locator('#game-sheet-close').click();await node(b).click();
 await expect(offer).toHaveCount(0);
 await page.locator('#game-sheet-close').click();
 // Removing the actual picture also removes its look; no collectible or timer.
 await page.evaluate(()=>localStorage.removeItem('buncho-ureshi-room-art-v1'));await page.reload();
 await expect(page.locator('.game-room')).toBeVisible();await expect(page.locator('[data-room-art],[data-home-art-look]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 await frame('nature');
 await expect(node(a)).toHaveAttribute('data-home-art-look',await direction(a));
 await node(a).click();
 const join=offer.getByRole('button',{name:'いっしょに見る',exact:true});
 await expect(join).toBeVisible();
 expect((await join.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await join.click();
 await expect(page.locator('.game-sheet-talk .game-reply')).toContainText('絵の みどり');
 const expected=structuredClone(before);
 expected.revision++;
 expected.birds[0].action={kind:'explore',target:null,startedTick:w.tick};
 await expect.poll(()=>record(page)).toEqual(expected);
 await expect(offer).toHaveCount(0);
});

test('a genuine hatch picture becomes a family activity for the actual parent and grown chick, with no second payout',async({page})=>{
 const {advanceTicks,growthDuration}=await import('../../src/engine.js');
 const {inviteHomeArtTogether}=await import('../../src/home-care-response.js');
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',sex:'male',name:'ゆき'}),c=createBird(w,{home:'resident',stage:'egg',name:'そら',parents:[a.id,b.id],generation:1}),other=createBird(w,{home:'resident',name:'はな'});
 c.growthPace='legacy';w.paused=false;
 for(let i=0;i<3;i++)advanceTicks(w,growthDuration(c));
 w.paused=true;
 const e=w.journal.find(e=>e.kind==='hatch'&&e.ids[0]===c.id);expect(e).toBeTruthy();expect(c.stage).toBe('adult');
 for(const bird of [a,b,c,other]){bird.action={kind:'rest',target:null,startedTick:w.tick};bird.needs.food=bird.needs.energy=90;bird.personality={curiosity:80,sociability:60,caution:20};bird.preference='探検';}
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 const expected=structuredClone(await record(page));
 await page.locator('[data-game-open-menu]').click();await page.locator('.game-secondary-menu [data-game-panel="diary"]').click();
 await page.locator('.diary-paper-pages [data-game-event-art="'+e.id+'"]').click();
 await expect(page.locator('[data-studio="canvas"]')).toBeVisible();
 const key='buncho-ureshi-studio-v1',frameKey='buncho-ureshi-room-art-v1';
 const exact=await settledStudioRaw(page,key);
 const draft=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 expect(exact).toBe(JSON.stringify(draft));
 expect(draft.memory).toEqual({worldId:w.worldId,eventId:e.id,at:e.at,ids:[c.id,a.id,b.id]});
 await page.locator('[data-action="export"]').click();
 await expect(page.locator('[data-studio="export-panel"]')).toBeVisible({timeout:25000});
 await page.locator('[data-action="room-art"]').click();
 const frame=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),frameKey);expect(frame.memory).toEqual(draft.memory);
 expect(await settledStudioRaw(page,key)).toBe(exact);
 expect(await record(page)).toEqual(expected);
 await page.locator('[data-studio="room-frame"] a').click();
 await expect(page.locator('[data-room-art]')).toHaveAttribute('data-room-art',frame.id);
 if(await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await page.locator('.game-scene-controls-toggle').click();
 await page.locator('#game-open-bird').click();const sheet=page.locator('.game-bird-sheet');
 if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();
 const companion=sheet.locator('[data-home-play="art:'+frame.id+'"][data-home-companion="'+c.id+'"]');
 await expect(companion).toHaveText('そらと えを見る');await companion.scrollIntoViewIfNeeded();expect((await companion.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await expect(sheet.locator('[data-home-play="art:'+frame.id+'"][data-home-companion="'+other.id+'"]')).toHaveCount(0);
 const result=inviteHomeArtTogether(expected,a.id,c.id,frame,economyToken(expected));expect(result.topic).toBe('play');
 await companion.click();await expect(sheet.locator('.game-reply')).toHaveText(result.answer);
 await expect.poll(()=>record(page)).toEqual(expected);
 await page.locator('#game-sheet-close').click();
 for(const id of [a.id,c.id])await expect(page.locator('.game-room-bird[data-bird-id="'+id+'"]')).toHaveAttribute('data-action','explore');
 await page.reload();await expect(page.locator('[data-room-art]')).toHaveAttribute('data-room-art',frame.id);expect(await record(page)).toEqual(expected);
});

test('two birds compare a genuine garden picture immediately in silent reduced motion',async({page})=>{
 const {startExpedition,chooseExpedition,completeExpedition,revisitExpedition,expeditionToken}=await import('../../src/garden-expedition.js');
 const {encounterSystem}=await import('../../src/encounters.js');
 const {inviteHomeDiscovery}=await import('../../src/engine.js');
 const {roomArtMemoryReference}=await import('../../src/home-care-response.js');
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',sex:'male',name:'ゆき'}),c=createBird(w,{home:'resident',stage:'juvenile',name:'そら',parents:[a.id,b.id],generation:1});
 a.personality={curiosity:55,sociability:80,caution:10};a.preference='おしゃべり';
 c.personality={curiosity:30,sociability:30,caution:60};c.preference='静かな枝';
 w.paused=false;w.settings.motion=false;
 const actors=w.encounters.gardenFriends.regulars.slice(0,2);
 encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 for(const r of actors)r.lastInteractionTick=w.tick;
 expect(startExpedition(w,'brook',actors.map(r=>r.id),expeditionToken(w)).changed).toBe(true);
 expect(chooseExpedition(w,'listen',expeditionToken(w)).changed).toBe(true);
 expect(completeExpedition(w,expeditionToken(w)).changed).toBe(true);
 expect(revisitExpedition(w,'expedition-brook',expeditionToken(w)).changed).toBe(true);
 encounterSystem.leaveGarden(w,expeditionToken(w));w.paused=true;
 for(const x of [a,b,c]){x.needs.food=x.needs.energy=90;x.needs.play=30;x.action={kind:'rest',target:null,startedTick:w.tick};}
 expect(inviteHomeDiscovery(w,a.id,'discovery:expedition-brook',economyToken(w)).topic).toBe('play');
 expect(inviteHomeCompanion(w,a.id,c.id,economyToken(w),'family-discovery:expedition-brook').topic).toBe('play');
 const memory=roomArtMemoryReference(w,w.journal.at(-1));
 for(const x of [a,b,c])x.action={kind:'rest',target:null,startedTick:w.tick};
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(memory=>localStorage.setItem('buncho-ureshi-room-art-v1',JSON.stringify({version:1,id:'synthetic-compare',theme:'quiet',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Xl8AAAAASUVORK5CYII=',memory})),memory);
 await start(page,w,320);
 const expected=structuredClone(await record(page));
 await page.locator('#game-open-bird').click();const sheet=page.locator('.game-bird-sheet');
 if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();
 await expect(sheet.locator('[data-home-art-approach]')).toHaveCount(2);
 for(const [approach,action,line] of [['listen','talk','そっと 耳をすませた'],['look','explore','じっと もようを ながめた']]){
  const option=sheet.locator('[data-home-art-approach="'+approach+'"]');
  expect((await option.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await option.click();
  await expect(sheet.locator('.game-reply')).toContainText(line);
  expected.revision++;expected.birds[0].action={kind:action,target:null,startedTick:w.tick};
  await expect.poll(()=>record(page)).toEqual(expected);
 }
});

test('the first bird and an old personal picture can try both observations quietly at 320px',async({page})=>{
 const {startExpedition,chooseExpedition,completeExpedition,revisitExpedition,expeditionToken}=await import('../../src/garden-expedition.js');
 const {encounterSystem}=await import('../../src/encounters.js');
 const {inviteHomeDiscovery}=await import('../../src/engine.js');
 const {roomArtMemoryReference}=await import('../../src/home-care-response.js');
 const w=colorPlayWorld(),a=w.birds[0];
 a.personality={curiosity:55,sociability:80,caution:10};a.preference='おしゃべり';
 w.paused=false;w.settings.motion=false;
 encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 const actors=w.encounters.gardenFriends.regulars.slice(0,2);
 for(const r of actors)r.lastInteractionTick=w.tick;
 expect(startExpedition(w,'brook',actors.map(r=>r.id),expeditionToken(w)).changed).toBe(true);
 expect(chooseExpedition(w,'listen',expeditionToken(w)).changed).toBe(true);
 expect(completeExpedition(w,expeditionToken(w)).changed).toBe(true);
 encounterSystem.leaveGarden(w,expeditionToken(w));w.paused=true;
 a.needs.food=a.needs.energy=90;
 expect(inviteHomeDiscovery(w,a.id,'discovery:expedition-brook',economyToken(w)).topic).toBe('play');
 const memory=roomArtMemoryReference(w,w.journal.at(-1));
 w.paused=false;encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 expect(revisitExpedition(w,'expedition-brook',expeditionToken(w)).changed).toBe(true);
 encounterSystem.leaveGarden(w,expeditionToken(w));w.paused=true;
 a.action={kind:'rest',target:null,startedTick:w.tick};
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(memory=>localStorage.setItem('buncho-ureshi-room-art-v1',JSON.stringify({version:1,id:'solo-old-frame',theme:'quiet',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Xl8AAAAASUVORK5CYII=',memory})),memory);
 await start(page,w,320);
 const expected=structuredClone(await record(page));
 await page.locator('#game-open-bird').click();const sheet=page.locator('.game-bird-sheet');
 if(await sheet.locator('.game-sheet-talk').getAttribute('open')===null)await sheet.locator('.game-sheet-talk>summary').click();
 await expect(sheet.locator('[data-home-art-approach]')).toHaveCount(2);
 for(const [approach,action,line] of [['listen','talk','リズムに あわせて ぴぴっ'],['look','explore','近づいて もようを 見た']]){
  const option=sheet.locator('[data-home-art-approach="'+approach+'"]');
  expect((await option.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await option.click();
  await expect(sheet.locator('.game-reply')).toContainText(line);
  expected.revision++;expected.birds[0].action={kind:action,target:null,startedTick:w.tick};
  await expect.poll(()=>record(page)).toEqual(expected);
  const save=sheet.getByRole('button',{name:'この しぐさを 日記に のこす'});
  await expect(save).toBeVisible();
  expect((await save.boundingBox()).height).toBeGreaterThanOrEqual(44);
  if(approach==='listen'){
   await save.click();
   await expect(sheet.getByText('日記に のこしたよ。')).toBeVisible();
   expected.journal.push({id:'e'+expected.nextEvent++,kind:'room-art-gesture',ids:[a.id],
    condition:'みずの リズム',result:'絵を見たしぐさ',data:{sourceId:memory.eventId,approach:'listen',actions:['talk']},
    tick:expected.tick,at:expected.lifecycle.seenAt});
   expected.revision++;
   await expect.poll(()=>record(page)).toEqual(expected);
  }
 }
 // Synthetic later state: the same bird now prefers resting near the picture.
 expected.birds[0].needs.energy=25;
 await record(page,expected);
 await page.reload();
 await expect(page.locator('[data-room-art]')).toHaveAttribute('data-room-art','solo-old-frame');
 expect(await record(page)).toEqual(expected);
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel="diary"]').click();
 const saved=page.locator('[data-diary-art-gestures]');
 await expect(saved.locator('.diary-paper-entry')).toHaveCount(1);
 await expect(saved).toContainText('リズムに あわせて 鳴いた');
 const replay=saved.getByRole('button',{name:'いまの しぐさを 見る'});
 expect((await replay.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await replay.click();
 const now=saved.locator('[data-diary-now]');
 await expect(now).toBeFocused();
 await expect(now).toContainText('そばで ひとやすみした');
 await expect(saved).toContainText('まえ');
 await expect(saved).toContainText('リズムに あわせて 鳴いた');
 expected.revision++;
 expected.birds[0].action={kind:'rest',target:null,startedTick:w.tick};
 await expect.poll(()=>record(page)).toEqual(expected);
 await saved.getByRole('button',{name:'もとの思い出を 工房でひらく'}).click();
 await expect(page.locator('[data-studio="title"]')).toHaveValue('みずの リズムを見せた日');
 expect(await record(page)).toEqual(expected);
});

test('a quiet bird comes closer when given space and can then copy on the finger without a save',async({page})=>{
 const w=colorPlayWorld(),bird=w.birds[0];
 bird.personality={curiosity:30,sociability:40,caution:75};
 const other=createBird(w,{home:'resident',name:'ゆき'});
 other.personality={curiosity:35,sociability:80,caution:20};
 w.paused=false;w.settings.motion=true;
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 const before=await record(page),sheet=page.locator('.game-bird-sheet');
 const offer=sheet.locator('[data-home-signal-offer]'),finger=sheet.locator('#game-care-pet .game-finger-perch');
 const copy=offer.getByRole('button',{name:'まねする',exact:true}),stay=offer.getByRole('button',{name:'そばにいる',exact:true});
 const watch=sheet.locator('[data-game-toy-invitation="watch"]');
 await page.locator('#game-open-bird').click();
 if(await watch.isVisible())await watch.click();
 await expect(offer).toContainText('ちらっ');
 for(const button of [copy,stay]){
  await expect(button).toBeInViewport({ratio:.95});
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await sheet.locator('#game-sheet-close').click();
 await expect(page.locator('.game-room-bird[data-bird-id="b1"]')).toHaveAttribute('data-home-signal',/ちらっ/);
 await expect(page.locator('[data-home-autonomy]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 await page.locator('#game-open-bird').click();
 const sprite=sheet.locator('#game-care-pet .game-sprite');
 await expect(sprite).toHaveAttribute('data-pose','left');
 await copy.click();await expect(finger).toHaveCount(0);
 await expect(sprite).toHaveAttribute('data-pose','tilt');
 await stay.click();await expect(finger).toBeVisible();
 await expect(sprite).toHaveAttribute('data-pose','preen');
 await expect(sprite).toHaveCSS('animation-name','none');
 await page.screenshot({path:test.info().outputPath('quiet-signal.png')});
 await copy.click();await expect(finger).toBeVisible();
 await expect(sprite).toHaveAttribute('data-pose','tilt');
 await expect(offer).toContainText('ゆびの上で');
 await stay.click();await expect(sprite).toHaveAttribute('data-pose','rest');
 await expect(offer).toContainText('もちになった');
 await sheet.locator('[data-bird-step="1"]').click();await expect(finger).toHaveCount(0);
 await sheet.locator('#game-sheet-close').click();
 await page.locator('#game-open-bird').click();
 await expect(sheet).toHaveAttribute('data-bird-id',other.id);
 if(await watch.isVisible())await watch.click();
 await stay.click();await expect(finger).toHaveCount(0);
 await expect(sprite).toHaveAttribute('data-pose','preen');
 await copy.click();await expect(finger).toBeVisible();
 await expect(sprite).toHaveAttribute('data-pose','tilt');
 expect(await record(page)).toEqual(before);
 await sheet.locator('#game-sheet-close').click();
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const controls=page.locator('.game-scene-controls-toggle');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 await page.locator('#game-open-bird').click();await expect(finger).toHaveCount(0);
 expect(await record(page)).toEqual(before);
});

test('a bird initiates an exchange between ordinary room movements and leaves the first pet intact',async({page})=>{
 const w=colorPlayWorld(),bird=w.birds[0];
 bird.personality={curiosity:35,sociability:80,caution:20};
 w.paused=false;w.settings.motion=true;
 await page.emulateMedia({reducedMotion:'no-preference'});await start(page,w,402);
 const before=await record(page),node=page.locator('.game-room-bird[data-bird-id="b1"]');
 await expect(node).toHaveAttribute('data-home-signal',/こてん/,{timeout:12000});
 await expect(node.locator('.game-sprite')).toHaveAttribute('data-pose','tilt');
 await page.screenshot({path:test.info().outputPath('bird-leads.png')});
 await node.click();
 const sheet=page.locator('.game-bird-sheet'),finger=sheet.locator('#game-care-pet .game-finger-perch');
 await sheet.locator('#game-signal-copy').click();
 await expect(finger).toBeVisible();
 expect(await record(page)).toEqual(before);
 const expected=structuredClone(before);petBird(expected,bird.id,NOW,economyToken(expected));
 await sheet.locator('#game-care-pet').press('Enter');
 await expect(sheet.locator('#game-care-pet-help')).toContainText('ゆびに、とまった。');
 await expect(sheet.locator('[data-home-signal-offer]')).toHaveCount(0);
 await expect.poll(()=>record(page)).toEqual(expected);
});

test('parent and child return each other’s signal at phone width without writing the save',async({page})=>{
 const w=colorPlayWorld(),a=w.birds[0];
 const b=createBird(w,{home:'resident',name:'ゆき',sex:a.sex==='male'?'female':'male'});
 const c=createBird(w,{home:'resident',name:'そら',stage:'juvenile',parents:[a.id,b.id],generation:1});
 a.personality={curiosity:35,sociability:80,caution:20};
 c.personality={curiosity:20,sociability:35,caution:85};
 b.needs.energy=30;
 const sheet=page.locator('.game-bird-sheet'),reply=sheet.locator('[data-home-family-signal]');
 const watch=sheet.locator('[data-game-toy-invitation="watch"]');
 const copy=sheet.getByRole('button',{name:'まねする',exact:true}),stay=sheet.getByRole('button',{name:'そばにいる',exact:true});
 await page.emulateMedia({reducedMotion:'reduce'});await start(page,w,320);
 const before=await record(page);
 const open=async()=>{
  await page.locator('#game-open-bird').click();
  if(await watch.isVisible())await watch.click();
  await expect(copy).toBeVisible();
  await expect(reply).toHaveCount(0);
 };
 await open();
 await copy.click();
 await expect(reply).toHaveAttribute('data-home-family-signal',c.id);
 await expect(reply).toContainText('そら');
 await expect(reply.locator('.game-sprite')).toHaveAttribute('data-pose','left');
 await expect(reply).toBeInViewport({ratio:.95});
 await stay.click();
 await expect(reply.locator('.game-sprite')).toHaveAttribute('data-pose','rest');
 await expect(reply).toBeInViewport({ratio:.95});
 await expect(stay).toBeFocused();
 await page.screenshot({path:test.info().outputPath('parent-child-signal.png')});
 await sheet.locator('[data-bird-step="1"]').click();
 await expect(reply).toHaveCount(0);
 await sheet.locator('[data-bird-step="1"]').click();
 await expect(sheet).toHaveAttribute('data-bird-id',c.id);
 await sheet.locator('#game-sheet-close').click();
 await open();
 await copy.click();
 await expect(reply).toHaveAttribute('data-home-family-signal',a.id);
 await expect(reply.locator('.game-sprite')).toHaveAttribute('data-pose','tilt');
 await expect(reply).toBeInViewport({ratio:.95});
 await sheet.locator('#game-sheet-close').click();
 expect(await record(page)).toEqual(before);
 await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const controls=page.locator('.game-scene-controls-toggle');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 await open();
 expect(await record(page)).toEqual(before);
});

for(const mode of ['listen','look'])test(`a bird brings back its own ${mode} discovery and offers two silent replies`,async({page})=>{
 const {encounterSystem}=await import('../../src/encounters.js');
 const {startExpedition,chooseExpedition,completeExpedition,expeditionToken}=await import('../../src/garden-expedition.js');
 const {inviteHomeDiscovery}=await import('../../src/engine.js');
 const w=colorPlayWorld(),bird=w.birds[0],other=createBird(w,{home:'resident',name:'ゆき'});
 bird.personality={curiosity:35,sociability:80,caution:20};
 w.paused=false;
 encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 const actors=w.encounters.gardenFriends.regulars.slice(0,2);
 for(const actor of actors)actor.lastInteractionTick=w.tick;
 expect(startExpedition(w,'brook',actors.map(a=>a.id),expeditionToken(w)).changed).toBe(true);
 expect(chooseExpedition(w,mode,expeditionToken(w)).changed).toBe(true);
 expect(completeExpedition(w,expeditionToken(w)).changed).toBe(true);
 encounterSystem.leaveGarden(w,expeditionToken(w));
 for(const b of [bird,other]){
  b.needs.food=b.needs.energy=90;
  b.action={kind:'rest',target:null,startedTick:w.tick};
 }
 expect(inviteHomeDiscovery(w,bird.id,'discovery:expedition-brook',economyToken(w)).topic).toBe('play');
 bird.action={kind:'rest',target:null,startedTick:w.tick};
 w.paused=mode==='listen';
 w.settings.motion=mode==='look';
 await page.emulateMedia({reducedMotion:mode==='listen'?'reduce':'no-preference'});
 await start(page,w,mode==='listen'?320:402);
 const name=mode==='listen'?'みずの リズム':'そらの うつった なみ';
 const before=JSON.stringify(await record(page));
 const sheet=page.locator('.game-bird-sheet'),memory=sheet.getByRole('region',{name:'庭の おもいで'});
 const portrait=sheet.locator('#game-care-pet .game-sprite');
 const node=page.locator('.game-room-bird[data-bird-id="'+bird.id+'"]');
 const toy=sheet.locator('[data-game-toy-invitation="watch"]');
 if(mode==='look'){
  await expect(node).toHaveAttribute('data-home-signal',new RegExp(name),{timeout:12000});
  const caption=page.locator('.game-main>.game-scene-caption');
  await expect(caption).toContainText(name);
  await expect(caption).toBeInViewport();
  await node.click();
 }else{
  await page.locator('#game-open-bird').click();
  if(await toy.isVisible())await toy.click();
 }
 await expect(memory).toContainText(name);
 await expect(portrait).toHaveAttribute('data-pose','left');
 const copy=memory.getByRole('button',{name:'まねする',exact:true});
 const stay=memory.getByRole('button',{name:'そばにいる',exact:true});
 for(const button of [copy,stay]){
  await expect(button).toBeInViewport({ratio:.95});
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 for(let i=0;i<2;i++){
  await copy.click();
  await expect(portrait).toHaveAttribute('data-pose',mode==='listen'?'preen':'tilt');
  if(mode==='listen'&&i===0)await clickWhileWorldIsBeingChecked(page,stay);
  else await stay.click();
  await expect(portrait).toHaveAttribute('data-pose','rest');
  await expect(memory).toContainText('ふたりで ひとやすみ');
 }
 if(mode==='listen')await expect(portrait).toHaveCSS('animation-name','none');
 await page.screenshot({path:test.info().outputPath('garden-memory-'+mode+'.png')});
 await sheet.locator('[data-bird-step="1"]').click();
 await expect(sheet).toHaveAttribute('data-bird-id',other.id);
 await expect(memory).toHaveCount(0);
 await sheet.locator('#game-sheet-close').click();
 expect(JSON.stringify(await record(page))).toBe(before);
 await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 expect(JSON.stringify(await record(page))).toBe(before);
});

for(const parentJoins of [true,false])test(`a taught bird leads the garden memory with its parent ${parentJoins?'ready':'resting'}`,async({page})=>{
 const {encounterSystem}=await import('../../src/encounters.js');
 const {startExpedition,chooseExpedition,completeExpedition,revisitExpedition,expeditionToken}=await import('../../src/garden-expedition.js');
 const {inviteHomeDiscovery}=await import('../../src/engine.js');
 const w=colorPlayWorld(),other=w.birds[0];
 const parent=createBird(w,{home:'resident',name:'ゆき',sex:other.sex==='male'?'female':'male'});
 const bird=createBird(w,{home:'resident',name:'そら',stage:'juvenile',parents:[other.id,parent.id],generation:1});
 parent.preference='おしゃべり';parent.personality={curiosity:35,sociability:80,caution:20};
 bird.preference='静かな枝';
 w.paused=false;
 encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 const actors=w.encounters.gardenFriends.regulars.slice(0,2);
 for(const actor of actors)actor.lastInteractionTick=w.tick;
 expect(startExpedition(w,'brook',actors.map(a=>a.id),expeditionToken(w)).changed).toBe(true);
 expect(chooseExpedition(w,'listen',expeditionToken(w)).changed).toBe(true);
 expect(completeExpedition(w,expeditionToken(w)).changed).toBe(true);
 expect(revisitExpedition(w,'expedition-brook',expeditionToken(w)).changed).toBe(true);
 encounterSystem.leaveGarden(w,expeditionToken(w));
 const settle=()=>{
  for(const b of [other,parent,bird]){
   b.needs.food=b.needs.energy=90;
   b.action={kind:'rest',target:null,startedTick:w.tick};
  }
 };
 settle();
 expect(inviteHomeDiscovery(w,bird.id,'discovery:expedition-brook:look',economyToken(w)).topic).toBe('play');
 expect(inviteHomeDiscovery(w,parent.id,'discovery:expedition-brook',economyToken(w)).topic).toBe('play');
 expect(inviteHomeCompanion(w,parent.id,bird.id,economyToken(w),'family-discovery:expedition-brook').topic).toBe('play');
 settle();
 if(!parentJoins)parent.needs.energy=50;
 w.paused=true;
 await page.emulateMedia({reducedMotion:'reduce'});
 await start(page,w,320);
 const before=JSON.stringify(await record(page));
 const sheet=page.locator('.game-bird-sheet'),memory=sheet.getByRole('region',{name:'庭の おもいで'});
 const reply=sheet.locator('[data-home-family-signal]'),sprite=sheet.locator('#game-care-pet .game-sprite');
 const copy=memory.getByRole('button',{name:'まねする',exact:true});
 const stay=memory.getByRole('button',{name:'そばにいる',exact:true});
 const toy=sheet.locator('[data-game-toy-invitation="watch"]');
 const close=sheet.locator('#game-sheet-close'),open=page.locator('#game-open-bird');
 await open.click();
 await sheet.locator('[data-bird-step="1"]').click();
 await sheet.locator('[data-bird-step="1"]').click();
 await expect(sheet).toHaveAttribute('data-bird-id',bird.id);
 await close.click();await open.click();
 if(await toy.isVisible())await toy.click();
 await expect(memory).toContainText('ゆきが おしえてくれた「みずの リズム」');
 for(const button of [copy,stay]){
  await expect(button).toBeInViewport({ratio:.95});
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await copy.click();
 await expect(sprite).toHaveAttribute('data-pose','right');
 await expect(sprite).toHaveCSS('animation-name','none');
 if(parentJoins){
  await expect(reply).toHaveAttribute('data-home-family-signal',parent.id);
  await expect(reply.locator('.game-sprite')).toHaveAttribute('data-pose','preen');
  await expect(reply).toBeInViewport({ratio:.95});
 }else await expect(reply).toHaveCount(0);
 await page.screenshot({path:test.info().outputPath(parentJoins?'family-memory-pair.png':'family-memory-solo.png')});
 await stay.click();
 await expect(sprite).toHaveAttribute('data-pose','rest');
 if(parentJoins)await expect(reply.locator('.game-sprite')).toHaveAttribute('data-pose','rest');
 await copy.click();
 await expect(sprite).toHaveAttribute('data-pose','right');
 await close.click();await open.click();
 await expect(memory).toContainText('まえに あそんだ「そらの うつった なみ」');
 await copy.click();await expect(reply).toHaveCount(0);
 expect(JSON.stringify(await record(page))).toBe(before);
 await close.click();await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 expect(JSON.stringify(await record(page))).toBe(before);
});

test('the bird who remembered the spot can look or listen there without adding a save entry',async({page})=>{
 const {encounterSystem}=await import('../../src/encounters.js');
 const {startExpedition,chooseExpedition,completeExpedition,expeditionToken}=await import('../../src/garden-expedition.js');
 const {inviteHomeDiscovery}=await import('../../src/engine.js');
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',name:'ゆき'});
 a.preference='おしゃべり';a.personality={curiosity:70,sociability:85,caution:10};
 b.preference='静かな枝';b.personality={curiosity:20,sociability:35,caution:85};
 w.paused=false;
 encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
 const actors=w.encounters.gardenFriends.regulars.slice(0,2);
 for(const actor of actors)actor.lastInteractionTick=w.tick;
 expect(startExpedition(w,'brook',actors.map(friend=>friend.id),expeditionToken(w)).changed).toBe(true);
 expect(chooseExpedition(w,'listen',expeditionToken(w)).changed).toBe(true);
 expect(completeExpedition(w,expeditionToken(w)).changed).toBe(true);
 encounterSystem.leaveGarden(w,expeditionToken(w));
 const alternate=w.encounters.gardenFriends.regulars.find(r=>!actors.includes(r)&&r.favorite==='play');
 alternate.memories.push({kind:'play',tick:w.tick,gardenId:'komorebi',text:'合成の記録'});
 alternate.lastInteractionTick=w.tick;
 for(const bird of [a,b]){
  bird.needs.food=bird.needs.energy=90;
  bird.action={kind:'rest',target:null,startedTick:w.tick};
  expect(inviteHomeDiscovery(w,bird.id,'discovery:expedition-brook',economyToken(w)).topic).toBe('play');
  bird.action={kind:'rest',target:null,startedTick:w.tick};
 }
 w.paused=true;
 await page.emulateMedia({reducedMotion:'reduce'});
 await start(page,w,320);
 const before=JSON.stringify(await record(page)),sheet=page.locator('.game-bird-sheet');
 const trip=sheet.locator('[data-home-memory-garden="komorebi"]');
 const portrait=trip.locator('.game-sprite');
 const entry=sheet.getByRole('button',{name:'この子と にわへ',exact:true});
 const look=trip.getByRole('button',{name:'じっくり みる',exact:true});
 const listen=trip.getByRole('button',{name:'耳を すます',exact:true});
 const toy=sheet.locator('[data-game-toy-invitation="watch"]');
 const open=page.locator('#game-open-bird');
 const begin=async bird=>{
  if(await toy.isVisible())await toy.click();
  await expect(entry).toBeInViewport({ratio:.95});
  await entry.click();
  await expect(sheet).toHaveAttribute('data-bird-id',bird.id);
  await expect(sheet.locator('#game-sheet-title')).toHaveText('みずべの ほとり');
  const heading=await sheet.locator('#game-sheet-title').boundingBox();
  const back=await sheet.locator('#game-memory-back').boundingBox();
  expect(heading.x+heading.width<=back.x||heading.y+heading.height<=back.y||back.y+back.height<=heading.y).toBe(true);
  await expect(trip).toHaveAttribute('data-memory-path','brook');
  await expect(portrait).toBeVisible();
  await expect(trip.locator('.keepsake-paper')).toHaveAttribute('src',/keepsakes\/brook\.webp$/);
 };
 await open.click();await begin(a);
 for(const button of [look,listen]){
  await expect(button).toBeInViewport({ratio:.95});
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await look.click();
 await expect(portrait).toHaveAttribute('data-pose','tilt');
 await expect(trip).toContainText('きしべで みずが ゆれている');
 await expect(trip.locator('[data-expedition-observation]')).toHaveCount(0);
 await expect(trip.locator('[data-game-memory-first]')).toHaveCount(0);
 await expect(look).toBeFocused();
 await listen.click();
 await expect(portrait).toHaveAttribute('data-pose','preen');
 await expect(trip.locator('[data-expedition-observation="listen"]')).toContainText('ぽちゃん');
 await expect(trip.getByRole('status')).toContainText('みずの リズム');
 await page.screenshot({path:test.info().outputPath('memory-garden.png')});
 const homeFirst=trip.locator('[data-game-memory-first="home"]');
 const friendFirst=trip.locator('[data-game-memory-first="friend"]');
 const moves=trip.locator('[data-memory-move]');
 const friendSprite=trip.locator('[data-memory-portrait="'+alternate.id+'"] .game-sprite');
 await expect(friendFirst).toContainText(alternate.name);
 for(const button of [homeFirst,friendFirst]){
  await expect(button).toBeInViewport({ratio:.95});
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await homeFirst.click();
 await expect(homeFirst).toBeFocused();
 await expect(homeFirst).toHaveAttribute('aria-pressed','true');
 await expect(moves.first()).toHaveAttribute('data-memory-move',a.id);
 await expect(moves.last()).toContainText('ととん、とん');
 await expect(friendSprite).toHaveAttribute('data-pose','preen');
 await friendFirst.click();
 await expect(moves.first()).toHaveAttribute('data-memory-move',alternate.id);
 await expect(moves.last()).toContainText('ちがう リズム');
 await expect(friendSprite).toHaveAttribute('data-pose','right');
 await expect(friendSprite).toBeInViewport();
 await page.screenshot({path:test.info().outputPath('memory-garden-exchange.png')});
 await look.click();
 await expect(moves).toHaveCount(0);
 await expect(friendSprite).toHaveCount(0);
 await sheet.getByRole('button',{name:'おへやに もどる'}).click();
 await expect(entry).toBeFocused();
 await expect(sheet.locator('#game-sheet-title')).toHaveText(a.name);
 await sheet.locator('[data-bird-step="1"]').click();
 await sheet.locator('#game-sheet-close').click();
 await open.click();await begin(b);
 await listen.click();
 await expect(portrait).toHaveAttribute('data-pose','left');
 await expect(trip.getByRole('status')).toContainText('ゆきは、くちばしを とじて');
 await look.click();await expect(portrait).toHaveAttribute('data-pose','rest');
 await page.keyboard.press('Escape');
 await expect(entry).toBeFocused();
 await expect(sheet.locator('#game-sheet-title')).toHaveText(b.name);
 expect(JSON.stringify(await record(page))).toBe(before);
 await sheet.locator('#game-sheet-close').click();await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 expect(JSON.stringify(await record(page))).toBe(before);
});

function diaryShareWorld(){
 const fixture=familyGuideWorld(),{world,child,sibling}=fixture;
 world.paused=false;
 expect(revisitExpedition(world,'expedition-brook',expeditionToken(world)).changed).toBe(true);
 expect(encounterSystem.leaveGarden(world,expeditionToken(world)).changed).toBe(true);
 world.paused=true;
 world.encounters.crow.lastArrivalAt=NOW-950000;
 child.personality={curiosity:85,sociability:40,caution:30};child.preference='探検';
 sibling.personality={curiosity:30,sociability:40,caution:85};sibling.preference='静かな枝';
 for(const b of [child,sibling]){
  b.needs.food=b.needs.energy=90;b.action={kind:'rest',target:null,startedTick:world.tick};
 }
 validateWorld(world);
 return fixture;
}

test('diary discovery chooses a same-named bird, waits for confirmation and reuses its exact home reaction',async({page},info)=>{
 const {world,child,sibling}=diaryShareWorld();
 await page.emulateMedia({reducedMotion:'reduce'});
 await start(page,world,320);
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel="diary"]').click();
 const before=await record(page),expected=structuredClone(before);
 const picker=page.locator('[data-diary-discovery="expedition-brook:look"]'),summary=picker.locator('summary');
 const open=bird=>picker.locator(`[data-diary-discovery-bird="${bird.id}"]`);
 const confirm=page.locator('#game-diary-discovery-confirm');
 await summary.click();
 expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await expect(open(child)).toHaveText(`そら（番号 ${child.id.slice(1)}）の ところへ`);
 await expect(open(sibling)).toHaveText(`そら（番号 ${sibling.id.slice(1)}）の ところへ`);
 expect(await record(page)).toEqual(before);
 await open(child).click();
 await expect(confirm).toBeFocused();
 await expect(page.locator('.game-bird-sheet .game-sheet-talk')).toHaveCount(1);
 await expect(page.locator('.game-bird-sheet details.game-sheet-talk')).toHaveCount(1);
 expect(await record(page)).toEqual(before);
 await page.keyboard.press('Escape');
 await expect(summary).toBeFocused();
 expect(await record(page)).toEqual(before);
 for(const [index,bird] of [child,sibling,sibling].entries()){
  if(index===2)await clickWhileWorldIsBeingChecked(page,open(bird));
  else await open(bird).click();
  await expect(page.locator('[data-diary-discovery-scene] strong')).toHaveText('そらの うつった なみ');
  expect((await confirm.boundingBox()).height).toBeGreaterThanOrEqual(44);
  const reaction=inviteHomeDiscovery(expected,bird.id,'discovery:expedition-brook:look',economyToken(expected));
  expect(reaction.homePlayPose).toBe(bird.id===child.id?'right':'rest');
  await confirm.click();
  await expect(page.locator('[data-diary-discovery-scene] .game-reply')).toHaveText(reaction.answer);
  await expect.poll(()=>record(page)).toEqual(expected);
  if(bird.id===child.id)await page.screenshot({path:info.outputPath('diary-discovery-reply.png')});
  await page.getByRole('button',{name:'日記へ もどる'}).click();
  await expect(summary).toBeFocused();
 }
 expect(expected.journal.length).toBe(before.journal.length+2);
});

test('diary opened from the garden requires a real return and keeps the selected observation',async({page})=>{
 const {world,child}=diaryShareWorld();
 world.paused=false;
 await page.emulateMedia({reducedMotion:'reduce'});
 await start(page,world,320);
 await page.locator('.game-field-nav [data-game-panel=outdoors]').click();
 const expedition=page.locator('[data-garden-details=expedition]');
 await expedition.locator(':scope>summary').click();
 await expedition.locator('[data-expedition-diary]').click();
 const picker=page.locator('[data-diary-discovery="expedition-brook:look"]');
 const before=await record(page),expected=structuredClone(before);
 expect(before.encounters.garden.open).toBe(true);
 await picker.locator('summary').click();
 await expect(picker.locator('[data-diary-discovery-bird]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 travelTo(expected,'home');
 expect(encounterSystem.leaveGarden(expected,expeditionToken(expected)).changed).toBe(true);
 await picker.getByRole('button',{name:'おうちへ かえる'}).click();
 await expect(picker.locator('summary')).toBeFocused();
 await expect(picker.locator(`[data-diary-discovery-bird="${child.id}"]`)).toBeVisible();
 await expect.poll(()=>record(page)).toEqual(expected);
});

test('a diary discovery goes from the parent to the chosen child and back to that garden',async({page})=>{
 const {world,parent,child,sibling}=diaryShareWorld();
 parent.needs.food=parent.needs.energy=90;
 parent.action={kind:'rest',target:null,startedTick:world.tick};
 child.needs.energy=25;
 world.encounters.gardenFriends.companions=[parent.id,sibling.id];
 world.encounters.crow.lastArrivalAt=NOW-60_000;
 await page.emulateMedia({reducedMotion:'reduce'});
 await start(page,world,320);
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel="diary"]').click();
 const picker=page.locator('[data-diary-discovery="expedition-brook:look"]'),summary=picker.locator('summary');
 const open=picker.locator(`[data-diary-discovery-bird="${parent.id}"]`),scene=page.locator('[data-diary-discovery-scene]');
 const confirm=scene.locator('#game-diary-discovery-confirm'),parentReply=scene.locator('#game-diary-discovery-answer'),familyReply=scene.locator('#game-diary-family-answer');
 const childButton=bird=>scene.locator(`[data-diary-family-child="${bird.id}"]`);
 const before=await record(page),expected=structuredClone(before);
 await summary.click();await open.click();
 await expect(childButton(sibling)).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 const show=showWorld=>inviteHomeDiscovery(showWorld,parent.id,'discovery:expedition-brook:look',economyToken(showWorld));
 const teach=(teachWorld,bird)=>inviteHomeCompanion(teachWorld,parent.id,bird.id,economyToken(teachWorld),'family-discovery:expedition-brook:look');
 const first=show(expected);
 await confirm.click();
 await expect(parentReply).toHaveText(first.answer);
 await expect(parentReply).toBeFocused();
 await expect(childButton(sibling)).toHaveText(`そら（番号 ${sibling.id.slice(1)}）に おしえる`);
 expect((await childButton(sibling).boundingBox()).height).toBeGreaterThanOrEqual(44);
 await expect.poll(()=>record(page)).toEqual(expected);
 const refused=teach(expected,child);
 expect(refused.reason).toBe('rest');
 await childButton(child).click();
 await expect(familyReply).toHaveText(refused.answer);
 await expect(childButton(sibling)).toBeVisible();
 expect(await record(page)).toEqual(expected);
 await childButton(sibling).evaluate(button=>{
  button.click();
  document.querySelector('#game-sheet-close').click();
 });
 await expect(summary).toBeFocused();
 expect(await record(page)).toEqual(expected);

 const again=show(expected);
 await open.click();await confirm.click();
 await expect(parentReply).toHaveText(again.answer);
 const taught=teach(expected,sibling);
 expect(taught.topic).toBe('play');
 await childButton(sibling).click();
 await expect(familyReply).toContainText(`そら（番号 ${sibling.id.slice(1)}）に おしえたよ。`);
 await expect(familyReply).toContainText(taught.answer);
 await expect(familyReply).toBeFocused();
 await expect(childButton(sibling)).toHaveCount(0);
 await expect.poll(()=>record(page)).toEqual(expected);
 const transferred=expected.journal.filter(e=>e.kind==='family-garden-memory'&&e.condition==='庭の思い出：brook:look');
 expect(transferred.map(e=>e.ids)).toEqual([[parent.id,sibling.id]]);
 await page.getByRole('button',{name:'日記へ もどる'}).click();
 await expect(summary).toBeFocused();
 await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await page.locator('.game-scene-controls-toggle').click();
 await page.locator('.game-field-nav [data-game-panel=outdoors]').click();
 const expedition=page.locator('[data-garden-details=expedition]'),guide=expedition.locator('[data-family-guide-key]');
 await expedition.locator(':scope>summary').click();
 await guide.getByRole('button',{name:'ここで いっしょに みる'}).click();
 await expect(guide.locator('[data-family-guide-role=child] [data-family-guide-bird]')).toHaveAttribute('data-family-guide-bird',sibling.id);
 await expect(guide.locator('[data-family-guide-result] [data-expedition-observation]')).toHaveAttribute('data-expedition-observation','look');
});

test('a returning child and its actual parent see both water scenes from a saved before-departure diary',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.waterReunionWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.waterReunionWrites++;
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),parent=w.birds[0];
 parent.sex='female';parent.preference='探検';
 const sameName={home:'resident',stage:'adult',name:parent.name,color:parent.color};
 const otherParent=createBird(w,{...sameName,sex:'male'});
 const child=createBird(w,{...sameName,stage:'juvenile',parents:[parent.id,otherParent.id],generation:1});
 child.preference='静かな枝';
 const unrelated=createBird(w,sameName);
 createBird(w,sameName);createBird(w,sameName);
 const token=()=>({worldId:w.worldId,revision:w.revision});
 travelTo(w,'park');
 expect(encounterSystem.selectGarden(w,'mizukagami',token()).changed).toBe(true);
 const save=(peer,choice)=>{
  const ids=[child.id,peer.id];
  Object.assign(w.encounters.gardenFriends,{accompany:true,companions:ids,attendees:ids});
  const view=companionWaterObservation(w,{selectedBirdId:child.id});
  return rememberCompanionWater(w,ids,choice,view.key,token());
 };
 // The child is saved first. The screen must still show the parent on the left.
 const shared=save(parent,'ripple'),withStranger=save(unrelated,'mirror');
 expect(shared?.ids).toEqual([child.id,parent.id]);
 expect(withStranger?.id).toBeTruthy();
 travelTo(w,'home');
 expect(encounterSystem.leaveGarden(w,token()).changed).toBe(true);
 child.stage='adult';
 expect(acceptIndependence(w,[child.id],economyToken(w),NOW).changed).toBe(true);
 const late={...shared,id:'e'+w.nextEvent++,condition:companionWaterScenes.mirror,
  data:{choice:'mirror',stages:['adult','adult'],replies:[child,parent].map(bird=>[...companionWaterReply(bird,'mirror')])}};
 w.journal.push(late);
 w.settings.motion=false;w.paused=true;
 await start(page,w,320,NOW,501);
 await page.locator('.game-bottom-dock [data-game-panel="family"]').click();
 const roster=page.locator('[data-game-details="family-text"]');
 await roster.locator('summary').click();
 await roster.locator(`[data-family-focus="${child.id}"]`).click();
 await page.locator(`[data-family-reunion="${child.id}"]`).click();
 await expect(page.locator('.game-bird-carousel-face')).toHaveAttribute('data-bird-id',child.id);
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('#game-open-bird').click();
 const sheet=page.locator('.game-bird-sheet'),memories=sheet.locator('[data-reunion-memories]');
 const before=await record(page),writes=await page.evaluate(()=>window.waterReunionWrites);
 await memories.locator('summary').click();
 const cards=memories.locator('[data-reunion-memory]');
 await expect(cards).toHaveCount(1);
 await expect(cards.first()).toHaveAttribute('data-reunion-memory',shared.id);
 await cards.first().click();
 const past=memories.locator('[data-reunion-water-past]'),now=memories.locator('[data-reunion-water-now]');
 await expect(past).toContainText('あのときの 水の わ');
 await expect(now).toHaveCount(0);
 const shape=where=>where.locator('[data-companion-water-bird]').evaluateAll(nodes=>nodes.map(node=>[node.dataset.companionWaterBird,node.dataset.waterPose]));
 expect(await shape(past)).toEqual([[parent.id,'right'],[child.id,'rest']]);
 const childImage=where=>where.locator(`[data-companion-water-bird="${child.id}"] img`);
 await expect(childImage(past)).toHaveAttribute('src',/juvenile-/);
 for(const [choice,poses] of [['ripple',['right','rest']],['mirror',['tilt','left']]]){
  const water=memories.locator(`[data-reunion-water=${choice}]`),box=await water.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  if(choice==='mirror')await clickWhileWorldIsBeingChecked(page,water);
  else await water.click();
  await expect(water).toHaveAttribute('aria-pressed','true');
  await expect(now).toBeFocused();
  await expect(now).toContainText(companionWaterScenes[choice]);
  expect(await shape(now)).toEqual([[parent.id,poses[0]],[child.id,poses[1]]]);
  await expect(childImage(now)).toHaveAttribute('src',/\/white-poses\.webp/);
  expect(await shape(past)).toEqual([[parent.id,'right'],[child.id,'rest']]);
 }
 expect(await record(page)).toEqual(before);
 expect(await page.evaluate(()=>window.waterReunionWrites)).toBe(writes);
 await page.screenshot({path:info.outputPath('water-reunion.png')});
 await sheet.locator('[data-home-goodbye]').click();
 await expect(sheet).not.toBeVisible();
 await expect(page.locator('.game-bird-carousel-face')).toHaveAttribute('data-bird-id',parent.id);
});

test('same-named hosts play their own welcome at home without writing the save',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.friendVisitWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.friendVisitWrites++;
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),guest=w.birds[0];
 const host=color=>createBird(w,{home:'visitor',stage:'adult',name:guest.name,color});
 const explorer=host('sakura');explorer.preference='探検';
 const quiet=host('white');quiet.preference='静かな枝';
 const tired=host('silver');tired.needs.energy=20;
 w.paused=true;w.settings.motion=false;
 await start(page,w,320,NOW,501);
 const controls=page.locator('.game-scene-controls-toggle'),scene=page.locator('[data-friend-visit-play]');
 const openControls=async()=>{if(await controls.getAttribute('aria-expanded')==='false')await controls.click();};
 const travel=async host=>{
  await openControls();
  await page.locator('.game-field-nav [data-game-panel=friends]').click();
  await page.locator(`[data-field-travel=friend][data-field-host="${host.id}"]`).click();
  await expect(page.locator('.game-room[data-field=friend]')).toBeVisible();
  await expect.poll(async()=>(await record(page)).field.hostId).toBe(host.id);
 };
 const writes=()=>page.evaluate(()=>window.friendVisitWrites);
 const poses=()=>scene.locator('[data-friend-visit-role]').evaluateAll(actors=>actors.map(actor=>[actor.dataset.birdId,actor.dataset.visitPose]));
 for(const [host,label,lead,join,watch] of [
  [explorer,'いっしょに のぞく','tilt',['right','right'],['left','rest']],
  [quiet,'となりに すわる','rest',['rest','rest'],['preen','rest']]
 ]){
  await travel(host);
  await expect(scene).toHaveAttribute('data-friend-visit-play',host.id);
  await expect(page.locator('.game-scene-caption')).toHaveCount(0);
  await expect(page.locator('.game-scene-toolbar')).toBeHidden();
  await expect(scene.locator('[data-friend-visit-result]')).toHaveCount(0);
  expect(await poses()).toEqual([[host.id,lead],[guest.id,'rest']]);
  expect(await scene.locator('p').evaluate(line=>{
   const box=line.getBoundingClientRect();
   return line.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
  })).toBe(true);
  const before=await record(page),writeCount=await writes();
  const together=scene.getByRole('button',{name:label}),observe=scene.getByRole('button',{name:'そっと みる'});
  for(const [button,expected] of [[together,join],[observe,watch]]){
   const box=await button.boundingBox();
   expect(box.height).toBeGreaterThanOrEqual(44);
   expect(box.x).toBeGreaterThanOrEqual(0);
   expect(box.x+box.width).toBeLessThanOrEqual(320);
   await button.click();
   await expect(button).toHaveAttribute('aria-pressed','true');
   await expect(scene.locator('[data-friend-visit-result]')).toBeFocused();
   expect(await poses()).toEqual([[host.id,expected[0]],[guest.id,expected[1]]]);
  }
  expect(await record(page)).toEqual(before);
  expect(await writes()).toBe(writeCount);
  if(host.id===explorer.id){
   // A synthetic peer sends the live tab to another same-named host.
   const peer=structuredClone(before);
   expect(travelTo(peer,'friend',quiet.id).changed).toBe(true);
   await record(page,peer);
   await page.evaluate(revision=>{
    const channel=new BroadcastChannel('buncho-garden-updates');
    channel.postMessage({revision});
    channel.close();
   },peer.revision);
   await expect(scene).toHaveCount(0);
   expect(await record(page)).toEqual(peer);
   expect(await writes()).toBe(writeCount+1);
   await openControls();
   await page.locator('.game-field-nav [data-field-travel=home]').click();
   await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
  }
 }
 await page.screenshot({path:info.outputPath('friend-home-welcome.png')});
 const beforeClose=await record(page),writeCount=await writes();
 await scene.getByRole('button',{name:'あそびを とじる'}).click();
 await expect(scene).toHaveCount(0);
 await expect(page.locator('.game-scene-toolbar')).toBeVisible();
 expect(await record(page)).toEqual(beforeClose);
 expect(await writes()).toBe(writeCount);
 await travel(tired);
 await expect(scene).toHaveCount(0);
 await openControls();
 await page.locator('.game-field-nav [data-field-travel=home]').click();
 await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
 await expect(scene).toHaveCount(0);
});

test('the chosen visit scene survives reload and leads to the same-named host in the diary',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 const w=colorPlayWorld(),guest=w.birds[0];
 const host=createBird(w,{name:guest.name,home:'visitor',stage:'adult'});host.preference='静かな枝';
 const other=createBird(w,{name:guest.name,home:'visitor',stage:'adult'});other.preference='探検';
 w.paused=true;w.settings.motion=false;
 await start(page,w,320,NOW,501);
 const showControls=async()=>{
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 };
 const toFriend=async id=>{
  await showControls();
  await page.locator('.game-field-nav [data-game-panel=friends]').click();
  await page.locator(`[data-field-travel=friend][data-field-host="${id}"]`).click();
  await expect(page.locator('[data-friend-visit-play]')).toHaveAttribute('data-friend-visit-play',id);
 };
 const home=async()=>{
  await showControls();
  await page.locator('.game-field-nav [data-field-travel=home]').click();
  await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
 };
 const openDiary=async()=>{
  await showControls();
  await page.locator('#game-nav-open').click();
  await page.locator('#game-menu-diary').click();
 };
 await toFriend(host.id);
 const card=page.locator('[data-friend-visit-play]');
 const before=await record(page);
 await expect(card.locator('[data-friend-visit-save]')).toHaveCount(0);
 await card.getByRole('button',{name:'となりに すわる'}).click();
 await card.getByRole('button',{name:'そっと みる'}).click();
 expect(await record(page)).toEqual(before);
 const save=card.getByRole('button',{name:'日記に のこす'});
 await save.evaluate(button=>{button.click();button.click();});
 await expect(card.locator('[data-friend-visit-saved]')).toBeFocused();
 const after=await record(page),entry=after.journal.at(-1);
 expect(entry.kind).toBe('friend-visit-memory');
 expect(entry.ids).toEqual([host.id,guest.id]);
 expect(entry.data.choice).toBe('watch');
 expect(entry.data.poses).toEqual(['preen','rest']);
 expect(after).toEqual({...before,journal:[...before.journal,entry],nextEvent:before.nextEvent+1,revision:before.revision+1});
 await home();
 await toFriend(other.id);
 await card.getByRole('button',{name:'いっしょに のぞく'}).click();
 await home();
 const returned=await record(page);
 expect(returned.journal).toEqual(after.journal);
 expect(returned.economy).toEqual(after.economy);
 await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await openDiary();
 const memory=page.locator(`[data-friend-diary-card="${entry.id}"]`);
 await expect(memory).toContainText('羽を ととのえた');
 await expect(memory).toContainText('番号 '+host.id.slice(1));
 await memory.getByRole('button',{name:'また あいにいく'}).click();
 await expect(card).toHaveAttribute('data-friend-visit-play',host.id);
 await expect(card.getByRole('button',{name:'となりに すわる'})).toBeVisible();
 expect((await record(page)).journal).toEqual(after.journal);
});

test('friend home invitations reach the real garden and reveal two individual views without extra saves',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.friendGardenWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.friendGardenWrites++;
   return put.apply(this,arguments);
  };
 });
 const writes=()=>page.evaluate(()=>window.friendGardenWrites);
 const w=colorPlayWorld(),guest=w.birds[0];
 const createHost=preference=>{
  const host=createBird(w,{name:guest.name,home:'visitor',stage:'adult'});
  host.preference=preference;
  return host;
 };
 const explorer=createHost('探検'),quiet=createHost('静かな枝');
 w.paused=true;w.settings.motion=false;
 await start(page,w,320,NOW,501);
 const stage=page.locator('.finch-garden-stage'),visit=page.locator('[data-friend-visit-play]');
 const controls=page.locator('.game-scene-controls-toggle');
 for(const [host,place,initial,pose,other] of [
  [explorer,'mizukagami','ripple','right','mirror'],
  [quiet,'mizukagami','ripple','rest','mirror'],
  [quiet,'komorebi','listen','rest','look']
 ]){
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('.game-field-nav [data-game-panel=friends]').click();
  await page.locator(`[data-field-travel=friend][data-field-host="${host.id}"]`).click();
  await expect(visit).toHaveAttribute('data-friend-visit-play',host.id);
  const prior=await record(page),priorWrites=await writes();
  const watch=visit.getByRole('button',{name:'そっと みる'});
  // Reproduce an unchanged observation in flight, not a fixed sleep or retry.
  if(place==='komorebi')await clickWhileLocalWorldIsBeingChecked(page,watch);
  else await watch.click();
  await expect(visit.locator('[data-friend-visit-result]')).toBeVisible();
  await expect(watch).toHaveAttribute('aria-pressed','true');
  expect(await record(page)).toEqual(prior);
  expect(await writes()).toBe(priorWrites);
  const expected=structuredClone(await record(page));
  const beforeMoveWrites=await writes();
  expect(encounterSystem.selectGarden(expected,place,economyToken(expected)).changed).toBe(true);
  syncCollectionEndings(expected);
  const destination=visit.locator(`[data-friend-garden-go="${place}"]`);
  if(place==='komorebi')await clickWhileLocalWorldIsBeingChecked(page,destination);
  else await destination.click();
  await expect(stage).toHaveAttribute('data-garden-id',place);
  const card=page.locator(`[data-friend-garden-host="${host.id}"]`);
  const result=card.locator('[data-friend-garden-result]');
  await expect(result).toBeVisible();
  await expect(result).toBeFocused();
  await expect(result).toHaveAttribute('data-friend-garden-result',initial);
  const actors=place==='mizukagami'?'data-companion-water-bird':'data-friend-garden-bird';
  await expect(card.locator(`[${actors}="${host.id}"]`)).toHaveAttribute(place==='mizukagami'?'data-water-pose':'data-friend-garden-pose',pose);
  await expect(card.locator(`[${actors}="${guest.id}"]`)).toBeVisible();
  const second=card.locator(`[data-friend-garden-choice="${other}"]`);
  await expect(second).toBeInViewport({ratio:1});
  const box=await second.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  const firstBox=await card.locator(`[data-friend-garden-choice="${initial}"]`).boundingBox();
  expect(box.y).toBe(firstBox.y);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(beforeMoveWrites+1);
  await second.click();
  await expect(result).toHaveAttribute('data-friend-garden-result',other);
  await expect(result).toBeFocused();
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(beforeMoveWrites+1);
  await page.locator('[data-game-close-panel][data-home-icon]').click();
  await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
  await expect(card).toHaveCount(0);
 }
});

test('a bird diary compares its recorded childhood with its own present without writing',async({page})=>{
 const {advanceTicks,growthDuration}=await import('../../src/engine.js');
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.growthWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.growthWrites++;
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),parent=w.birds[0],otherParent=createBird(w,{home:'resident',sex:'male',name:'ゆき'});
 const growing=preference=>{
  const child=createBird(w,{home:'resident',stage:'egg',name:parent.name,parents:[parent.id,otherParent.id],generation:1});
  child.growthPace='legacy';child.preference=preference;
  return child;
 };
 const explorer=growing('探検'),quiet=growing('静かな枝');
 w.paused=false;
 for(let i=0;i<3;i++)advanceTicks(w,growthDuration(explorer));
 w.paused=true;
 for(const bird of w.birds){
  bird.action={kind:'rest',target:null,startedTick:w.tick};bird.needs.food=bird.needs.energy=90;
 }
 expect(explorer.stage).toBe('adult');
 expect(quiet.stage).toBe('adult');
 expect(w.journal.some(e=>e.kind==='hatch'&&e.ids[0]===explorer.id&&e.ids.includes(parent.id))).toBe(true);
 const quietHatch=w.journal.find(e=>e.kind==='hatch'&&e.ids[0]===quiet.id).id;
 w.journal=w.journal.filter(e=>e.id!==quietHatch);
 w.events=w.events.filter(e=>e.id!==quietHatch);
 await start(page,w,320,NOW,501);
 const before=await record(page),writes=()=>page.evaluate(()=>window.growthWrites),initialWrites=await writes();
 const openDiary=async bird=>{
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('[data-game-open-menu]').click();
  await page.locator('.game-secondary-menu [data-game-panel=roster]').click();
  await page.locator(`.game-roster-card[data-game-select="${bird.id}"]`).click();
  await page.locator(`.game-profile-actions [data-diary-bird="${bird.id}"]`).click();
  await expect(page.locator('.diary-paper')).toHaveAttribute('data-diary-focus',bird.id);
 };
 const card=page.locator('[data-diary-growth-key]');
 const result=card.locator('[data-diary-growth-result]');
 const now=result.locator('[data-diary-growth-stage=adult]');
 const tryAtHome=card.getByRole('button',{name:'おうちで やってみる'});
 const sheet=page.locator('.game-bird-sheet'),home=sheet.locator('[data-growth-home]');
 const returnToDiary=sheet.getByRole('button',{name:'日記へ もどる'});
 const playAtHome=async(bird,choice,action,pose,line,energy=90)=>{
  await expect(tryAtHome).toBeVisible();
  expect((await tryAtHome.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await tryAtHome.click();
  await expect(home).toHaveAttribute('data-growth-home',bird.id);
  await expect(sheet.locator('meter[aria-label="元気"]')).toHaveAttribute('value',String(energy));
  const button=home.getByRole('button',{name:action});
  await expect(button).toBeFocused();
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await button.evaluate(el=>{el.click();el.click();});
  const answer=home.locator('[data-growth-home-result]');
  await expect(answer).toBeFocused();
  await expect(answer).toContainText(line);
  const sprite=answer.locator('[data-growth-home-bird]');
  await expect(sprite).toHaveAttribute('data-growth-home-bird',bird.id);
  await expect(sprite).toHaveAttribute('data-growth-home-pose',pose);
  await returnToDiary.click();
  await expect(page.locator('.diary-paper')).toHaveAttribute('data-diary-focus',bird.id);
  await expect(result).toHaveAttribute('data-diary-growth-result',choice);
  await expect(tryAtHome).toBeFocused();
 };
 for(const [bird,stage,waitReply,callReply,reply] of [
  [explorer,'chick','すの中で まるくなる。','くちばしを ちょこんと あける。','くびを かしげる。'],
  [quiet,'juvenile','はねを ゆっくり ととのえる。','ひょこっと かおを むける。','そっと かおを むける。']
 ]){
  const past=result.locator(`[data-diary-growth-stage="${stage}"]`);
  await openDiary(bird);
  await expect(card).toHaveCount(1);
  await card.locator('summary').click();
  const wait=card.getByRole('button',{name:'そっと まつ'}),call=card.getByRole('button',{name:'こえを かける'});
  await expect(wait).toBeInViewport({ratio:1});
  await expect(call).toBeInViewport({ratio:1});
  expect((await wait.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect((await call.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await wait.click();
  await expect(past).toContainText(waitReply);
  const resting=await now.innerText();
  await call.click();
  await expect(result).toBeFocused();
  await expect(past).toContainText(callReply);
  await expect(now).toContainText(reply);
  expect(await now.innerText()).not.toBe(resting);
  await expect(wait).toBeInViewport({ratio:1});
  await expect(call).toBeInViewport({ratio:1});
  await expect(past).toBeInViewport({ratio:1});
  await expect(now).toBeInViewport({ratio:1});
  expect(await record(page)).toEqual(before);
  expect(await writes()).toBe(initialWrites);
  await playAtHome(bird,'call','こえを かける',bird.id===explorer.id?'tilt':'left',reply);
  await clickWhileWorldIsBeingChecked(page,wait);
  await expect(result).toHaveAttribute('data-diary-growth-result','wait');
  await playAtHome(bird,'wait','そっと まつ',bird.id===explorer.id?'peck':'rest',
   bird.id===explorer.id?'えだの さきを のぞく。':'えだで ふわっと まるくなる。');
  expect(await record(page)).toEqual(before);
  expect(await writes()).toBe(initialWrites);
  await page.locator('[data-game-close-panel]').click();
 }
 await openDiary(parent);
 await expect(card).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 expect(await writes()).toBe(initialWrites);
 await page.locator('[data-game-close-panel]').click();
 await openDiary(explorer);
 if(await card.getAttribute('open')===null)await card.locator('summary').click();
 await card.getByRole('button',{name:'そっと まつ'}).click();
 const tired=structuredClone(before);
 tired.revision++;
 tired.birds.find(bird=>bird.id===explorer.id).needs.energy=20;
 await record(page,tired);
 await page.evaluate(revision=>{
  const channel=new BroadcastChannel('buncho-garden-updates');
  channel.postMessage({revision});channel.close();
 },tired.revision);
 await expect.poll(()=>writes()).toBe(initialWrites+1);
 await playAtHome(explorer,'wait','そっと まつ','rest','そばで ふわっと まるく なったよ。',20);
 expect(await record(page)).toEqual(tired);
 expect(await writes()).toBe(initialWrites+1);
 const away=structuredClone(tired);
 expect(travelTo(away,'park').changed).toBe(true);
 await record(page,away);
 await page.evaluate(revision=>{
  const channel=new BroadcastChannel('buncho-garden-updates');
  channel.postMessage({revision});channel.close();
 },away.revision);
 await expect(tryAtHome).toHaveCount(0);
 await expect(result).toHaveAttribute('data-diary-growth-result','wait');
 expect(await record(page)).toEqual(away);
 expect(await writes()).toBe(initialWrites+2);
});

test('a chosen friend waterside scene stays in the existing diary with the same two birds',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.friendWaterWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.friendWaterWrites++;
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),guest=w.birds[0],host=createBird(w,{name:guest.name,home:'visitor',stage:'adult'});
 host.preference='静かな枝';guest.preference='水浴び';
 await start(page,w,320,NOW,501);
 const controls=page.locator('.game-scene-controls-toggle'),visit=page.locator('[data-friend-visit-play]');
 const go=async()=>{
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('.game-field-nav [data-game-panel=friends]').click();
  await page.locator(`[data-field-travel=friend][data-field-host="${host.id}"]`).click();
  await visit.getByRole('button',{name:'そっと みる'}).click();
  await visit.locator('[data-friend-garden-go=mizukagami]').click();
  await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-garden-id','mizukagami');
 };
 await go();
 const result=page.locator('[data-friend-garden-result]');
 const before=await record(page),writes=()=>page.evaluate(()=>window.friendWaterWrites),beforeWrites=await writes();
 await result.locator('[data-friend-garden-choice=mirror]').click();
 expect(await record(page)).toEqual(before);
 expect(await writes()).toBe(beforeWrites);
 const replies=await result.locator('[data-companion-water-reply]').allTextContents();
 const save=result.locator('[data-friend-water-save]');
 await save.scrollIntoViewIfNeeded();
 expect((await save.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await save.evaluate(el=>{el.click();el.click();});
 const open=result.locator('[data-friend-water-diary]');
 await expect(open).toBeFocused();
 const after=await record(page),entry=after.journal.at(-1);
 expect(entry).toMatchObject({kind:'companion-water-memory',ids:[host.id,guest.id],data:{choice:'mirror'}});
 expect(after).toEqual({...before,journal:[...before.journal,entry],nextEvent:before.nextEvent+1,revision:before.revision+1});
 expect(await writes()).toBe(beforeWrites+1);
 await result.locator('[data-friend-garden-choice=ripple]').click();
 await expect(save).toBeVisible();
 await result.locator('[data-friend-garden-choice=mirror]').click();
 await open.click();
 const card=page.locator(`[data-water-diary-card="${entry.id}"]`);
 await expect(card).toHaveAttribute('open','');
 await expect(card.locator('summary')).toBeFocused();
 await expect(card.locator('summary')).toContainText(`番号 ${host.id.slice(1)}`);
 await expect(card.locator('summary')).toContainText(`番号 ${guest.id.slice(1)}`);
 const old=card.locator('[data-water-diary-past]');
 await expect(old.locator('[data-companion-water-art]')).toHaveAttribute('data-companion-water-art','mirror');
 for(const [i,bird] of [host,guest].entries()){
  const text=await old.locator(`[data-companion-water-reply="${bird.id}"]`).innerText();
  expect(text).toContain(entry.data.replies[i][1]);
  expect(replies[i]).toContain(entry.data.replies[i][1]);
  await expect(old.locator(`[data-companion-water-bird="${bird.id}"]`)).toHaveAttribute('data-water-pose',entry.data.replies[i][0]);
 }
 expect(await record(page)).toEqual(after);
 expect(await writes()).toBe(beforeWrites+1);
 await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
 await card.locator('summary').click();
 await expect(old.locator('[data-companion-water-art]')).toHaveAttribute('data-companion-water-art','mirror');
 await expect(old.locator(`[data-companion-water-reply="${host.id}"]`)).toContainText(entry.data.replies[0][1]);
 expect(await record(page)).toEqual(after);
});

test('a waterside diary reunites the exact friends for the chosen garden in one save',async({page})=>{
 const {rememberFriendGardenWater}=await import('../../src/engine.js');
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.waterReunionWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.waterReunionWrites++;
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),guest=w.birds[0];
 const friend=createBird(w,{name:guest.name,home:'visitor',stage:'adult'}),tired=createBird(w,{name:guest.name,home:'visitor',stage:'adult'});
 friend.preference='静かな枝';guest.preference='水浴び';
 const remember=host=>{
  travelTo(w,'friend',host.id);
  expect(encounterSystem.selectGarden(w,'mizukagami',economyToken(w)).changed).toBe(true);
  return rememberFriendGardenWater(w,{worldId:w.worldId,hostId:host.id,guestId:guest.id,enteredTick:w.field.enteredTick,
   place:'mizukagami',visits:w.encounters.garden.visits.mizukagami},'mirror',economyToken(w));
 };
 const unavailable=remember(tired);
 encounterSystem.leaveGarden(w,economyToken(w));
 const memory=remember(friend);
 tired.needs.energy=20;
 await start(page,w,320,NOW,501);
 const controls=page.locator('.game-scene-controls-toggle'),writes=()=>page.evaluate(()=>window.waterReunionWrites);
 const old=page.locator(`[data-water-diary-card="${memory.id}"]`);
 const tiredCard=page.locator(`[data-water-diary-card="${unavailable.id}"]`);
 for(const [place,initial,next] of [['mizukagami','mirror','ripple'],['komorebi','listen','look']]){
  const before=await record(page),count=await writes();
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('[data-game-open-menu]').click();
  await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
  await tiredCard.locator('summary').click();
  await expect(tiredCard.locator('[data-water-diary-past]')).toBeVisible();
  await expect(tiredCard.locator('[data-water-diary-outing]')).toHaveCount(0);
  if(await old.getAttribute('open')===null)await old.locator('summary').click();
  const pick=old.locator(`[data-water-diary-outing="${place}"]`);
  await expect(pick).toBeVisible();
  await pick.scrollIntoViewIfNeeded();
  const box=await pick.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  expect(await writes()).toBe(count);
  expect(await record(page)).toEqual(before);
  const expected=structuredClone(before);
  if(expected.encounters.garden.open)encounterSystem.leaveGarden(expected,economyToken(expected));
  travelTo(expected,'friend',friend.id);
  expect(encounterSystem.selectGarden(expected,place,economyToken(expected)).changed).toBe(true);
  await pick.evaluate(el=>{el.click();el.click();});
  await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-garden-id',place);
  const observation=page.locator(`[data-friend-garden-host="${friend.id}"]`);
  const result=observation.locator('[data-friend-garden-result]');
  await expect(result).toHaveAttribute('data-friend-garden-result',initial);
  await expect(result).toBeFocused();
  const portrait=place==='mizukagami'?'data-companion-water-bird':'data-friend-garden-bird';
  await expect(observation.locator(`[${portrait}="${guest.id}"]`)).toBeVisible();
  await expect(observation.locator(`[${portrait}="${tired.id}"]`)).toHaveCount(0);
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(count+1);
  await result.locator(`[data-friend-garden-choice="${next}"]`).click();
  await expect(result).toHaveAttribute('data-friend-garden-result',next);
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(count+1);
  const atWater=place==='mizukagami';
  const expectedPose=atWater?await result.locator(`[data-companion-water-bird="${guest.id}"]`).getAttribute('data-water-pose'):null;
  travelTo(expected,'home');
  expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
  syncCollectionEndings(expected);validateWorld(expected);
  await page.locator('[data-game-close-panel][data-home-icon]').evaluate(el=>{el.click();el.click();});
  await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
  await page.locator('#game-open-bird').click();
  const sheet=page.locator('.game-bird-sheet'),homePlay=sheet.locator('[data-water-return]');
  if(atWater){
   await expect(homePlay).toHaveAttribute('data-water-return',guest.id);
   await expect(homePlay).toHaveAttribute('data-water-choice','ripple');
   await expect(homePlay.locator('.game-sprite')).toHaveAttribute('data-pose',expectedPose);
   await expect(homePlay).toContainText('ともだちと 水の わ');
   await homePlay.getByRole('button',{name:'そっと見る'}).click();
   const reply=homePlay.locator('[data-water-return-result=watch]');
   await expect(reply).toContainText('そばで ひとやすみ');
   await expect(reply).toBeFocused();
  }else await expect(homePlay).toHaveCount(0);
  await sheet.locator('#game-sheet-close').click();
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(count+2);
 }
});

test('a friend waterside gesture comes home only with the resident after a successful return',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.friendReturnWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current'){
    if(window.refuseFriendReturn&&value.field.place==='home'){
     window.refuseFriendReturn=false;
     throw new DOMException('Synthetic return write failed','QuotaExceededError');
    }
    window.friendReturnWrites++;
   }
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),guest=w.birds[0];
 const sibling=createBird(w,{name:guest.name,stage:'adult',home:'resident'});
 const host=createBird(w,{name:guest.name,stage:'adult',home:'visitor'});
 guest.preference='探検';host.preference='静かな枝';w.paused=true;w.settings.motion=false;
 await start(page,w,320,NOW,501);
 await page.locator('.game-field-nav [data-game-panel=friends]').click();
 await page.locator(`[data-field-travel=friend][data-field-host="${host.id}"]`).click();
 const visit=page.locator('[data-friend-visit-play]');
 await visit.getByRole('button',{name:'そっと みる'}).click();
 await visit.locator('[data-friend-garden-go=mizukagami]').click();
 const result=page.locator(`[data-friend-garden-host="${host.id}"] [data-friend-garden-result]`);
 await result.locator('[data-friend-garden-choice=mirror]').click();
 const pose=await result.locator(`[data-companion-water-bird="${guest.id}"]`).getAttribute('data-water-pose');
 const before=await record(page),writes=()=>page.evaluate(()=>window.friendReturnWrites),count=await writes();
 const goHome=page.locator('[data-game-close-panel][data-home-icon]');
 await page.evaluate(()=>{window.refuseFriendReturn=true;});
 await goHome.click();
 await expect(page.locator('.game-overlay-message')).toContainText('保存');
 await expect(result).toHaveAttribute('data-friend-garden-result','mirror');
 expect(await record(page)).toEqual(before);
 expect(await writes()).toBe(count);
 const expected=structuredClone(before);
 travelTo(expected,'home');expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
 syncCollectionEndings(expected);validateWorld(expected);
 await goHome.click();
 await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
 await expect(page.locator('.game-scene-caption')).toContainText('ともだちと 水かがみ');
 const open=page.locator('#game-open-bird'),sheet=page.locator('.game-bird-sheet'),play=sheet.locator('[data-water-return]');
 await open.click();
 await expect(play).toHaveAttribute('data-water-return',guest.id);
 await expect(play).toHaveAttribute('data-water-choice','mirror');
 await expect(play.locator('.game-sprite')).toHaveAttribute('data-pose',pose);
 await sheet.locator('[data-bird-step="1"]').click();
 await expect(sheet).toHaveAttribute('data-bird-id',sibling.id);
 await expect(play).toHaveCount(0);
 await sheet.locator('[data-bird-step="-1"]').click();
 await expect(play).toHaveAttribute('data-water-return',guest.id);
 const copy=play.getByRole('button',{name:'まねする'});
 expect((await copy.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await copy.click();
 const reply=play.locator('[data-water-return-result=copy]');
 await expect(reply).toContainText('おなじ しぐさを かえした');
 await expect(reply.locator('.game-sprite')).toHaveAttribute('data-pose',pose);
 await expect(reply).toBeFocused();
 await sheet.locator('#game-sheet-close').click();
 await open.click();
 await expect(play).toHaveCount(0);
 expect(await record(page)).toEqual(expected);
 expect(await writes()).toBe(count+1);
});

test('a waterside diary brings the exact parent and child to the garden to answer each other',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.parentWaterWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.parentWaterWrites++;
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),parent=w.birds[0];
 parent.sex='female';parent.preference='探検';
 const sameName={home:'resident',stage:'adult',name:parent.name,color:parent.color};
 const otherParent=createBird(w,{...sameName,sex:'male'});
 const createChild=preference=>{
  const bird=createBird(w,{...sameName,stage:'juvenile',parents:[parent.id,otherParent.id],generation:1});
  bird.preference=preference;
  return bird;
 };
 const sibling=createChild('水浴び'),child=createChild('静かな枝');
 const friend=createBird(w,sameName);
 w.paused=true;w.settings.motion=false;
 Object.assign(w.encounters.gardenFriends,{accompany:true,companions:[friend.id,otherParent.id]});
 expect(encounterSystem.selectGarden(w,'mizukagami',economyToken(w)).changed).toBe(true);
 w.encounters.gardenFriends.attendees=[friend.id,parent.id];
 const view=companionWaterObservation(w,{selectedBirdId:friend.id});
 const memory=rememberCompanionWater(w,[friend.id,parent.id],'mirror',view.key,economyToken(w));
 expect(memory?.ids).toEqual([friend.id,parent.id]);
 encounterSystem.leaveGarden(w,economyToken(w));
 await start(page,w,320,NOW,501);
 const writes=()=>page.evaluate(()=>window.parentWaterWrites);
 const card=page.locator(`[data-water-diary-card="${memory.id}"]`);
 const diary=async()=>{
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('[data-game-open-menu]').click();
  await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
  if(await card.getAttribute('open')===null)await card.locator(':scope>summary').click();
 };
 const pairRole={parent,child};
 const shape={parent:'tilt',child:'left'};
 for(const first of ['parent','child']){
  const before=await record(page),count=await writes();
  await diary();
  const family=card.locator('[data-water-family]');
  if(await family.getAttribute('open')===null)await family.locator(':scope>summary').click();
  await expect(family.locator('[data-water-family-outing]')).toHaveCount(0);
  await family.locator(`[data-water-family-pair="${parent.id}:${child.id}"]`).click();
  const next=family.locator(`[data-water-family-outing="${first}"]`);
  await next.scrollIntoViewIfNeeded();
  const box=await next.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  expect(await record(page)).toEqual(before);
  expect(await writes()).toBe(count);
  await next.evaluate(el=>{el.click();el.click();});
  const stage=page.locator('.finch-garden-stage');
  await expect(stage).toHaveAttribute('data-garden-id','mizukagami');
  const ids=await stage.locator('[data-garden-household]').evaluateAll(nodes=>nodes.map(node=>node.dataset.gardenHousehold));
  expect(ids.sort()).toEqual([parent.id,child.id].sort());
  expect(ids).not.toContain(sibling.id);
  const expected=structuredClone(before);
  expect(encounterSystem.selectGarden(expected,'mizukagami',economyToken(expected)).changed).toBe(true);
  expected.encounters.gardenFriends.attendees=[parent.id,child.id];
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(count+1);
  const garden=page.locator('[data-family-water-garden]'),result=garden.locator('[data-family-water-result]');
  for(const role of [first,first==='parent'?'child':'parent']){
   if(role!==first)await garden.locator(`[data-family-water-watch="${role}"]`).click();
   await expect(result).toBeFocused();
   await expect(result).toHaveAttribute('data-family-water-result',role);
   await expect(result.locator('[data-companion-water-art]')).toHaveAttribute('data-companion-water-art','mirror');
   const pose=result.locator(`[data-companion-water-bird="${pairRole[role].id}"]`);
   await expect(pose).toHaveAttribute('data-water-pose',shape[role]);
   if(role==='child')await expect(pose.locator('img')).toHaveAttribute('src',/juvenile-/);
   await expect(result).not.toHaveAttribute('data-family-water-response');
   const partner=role==='parent'?'child':'parent';
   for(const [answer,label,leadText] of [['join','いっしょに のぞく','おなじ 水べを 見た'],['wait','そっと まつ','となりで ゆっくり']]){
    const play=garden.getByRole('button',{name:label});
    await play.scrollIntoViewIfNeeded();
    const bounds=await play.boundingBox();
    expect(bounds.height).toBeGreaterThanOrEqual(44);
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x+bounds.width).toBeLessThanOrEqual(320);
    await play.evaluate(button=>{button.click();button.click();});
    await expect(result).toBeFocused();
    await expect(result).toHaveAttribute('data-family-water-response',answer);
    await expect(result).toContainText(leadText);
    const poses=await result.locator('[data-companion-water-bird]').evaluateAll(birds=>birds.map(bird=>[bird.dataset.companionWaterBird,bird.dataset.waterPose]));
    const replyPose=answer==='join'?shape[partner]:partner==='parent'?'right':'rest';
    expect(poses).toEqual([[pairRole[role].id,shape[role]],[pairRole[partner].id,replyPose]]);
    await expect(result.locator(`[data-companion-water-reply="${pairRole[partner].id}"]`)).toContainText(answer==='join'?'水の中':partner==='parent'?'ふりむいた':'ひとやすみ');
    expect(await record(page)).toEqual(expected);
    expect(await writes()).toBe(count+1);
   }
  }
  const old=garden.locator('[data-garden-details=family-water-past]');
  await old.locator('summary').click();
  await expect(old).toContainText(memory.data.replies[1][1]);
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(count+1);
  if(first==='child'){
   const resting=structuredClone(expected);
   resting.revision++;
   resting.birds.find(bird=>bird.id===child.id).needs.energy=20;
   validateWorld(resting);
   await record(page,resting);
   await page.evaluate(revision=>{
    const channel=new BroadcastChannel('buncho-garden-updates');
    channel.postMessage({revision});channel.close();
   },resting.revision);
   await expect(garden).toHaveCount(0);
   await expect(page.locator('[data-companion-water]')).toHaveCount(0);
   expect(await record(page)).toEqual(resting);
   expect(await writes()).toBe(count+2);
  }
  await page.locator('[data-game-close-panel][data-home-icon]').click();
  await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
  await expect(garden).toHaveCount(0);
  const home=await record(page);
  expect(home.journal).toEqual(before.journal);
  expect(home.encounters.gardenFriends).toMatchObject({attendees:[],accompany:true,companions:[friend.id,otherParent.id]});
 }
});

test('a chosen parent water reply is written once and read in its original diary card',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.parentReplyWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current'){
    if(window.failParentReply&&value.journal?.at(-1)?.kind==='parent-water-memory'){
     window.failParentReply=false;
     throw new DOMException('Synthetic diary write failed','QuotaExceededError');
    }
    window.parentReplyWrites++;
   }
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),parent=w.birds[0];
 parent.sex='female';parent.preference='探検';
 const other=createBird(w,{name:parent.name,home:'resident',stage:'adult',sex:'male'});
 const child=createBird(w,{name:parent.name,home:'resident',stage:'juvenile',parents:[parent.id,other.id],generation:1});
 child.preference='静かな枝';w.paused=true;w.settings.motion=false;
 expect(encounterSystem.selectGarden(w,'mizukagami',economyToken(w)).changed).toBe(true);
 w.encounters.gardenFriends.attendees=[other.id,parent.id];
 const view=companionWaterObservation(w,{selectedBirdId:other.id});
 const origin=rememberCompanionWater(w,[other.id,parent.id],'mirror',view.key,economyToken(w));
 expect(origin?.id).toBeTruthy();encounterSystem.leaveGarden(w,economyToken(w));
 await start(page,w,320,NOW,501);
 const card=page.locator(`[data-water-diary-card="${origin.id}"]`);
 const openDiary=async()=>{
  const toggle=page.locator('.game-scene-controls-toggle');
  if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
  await page.locator('[data-game-open-menu]').click();
  await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
  if(await card.getAttribute('open')===null)await card.locator(':scope>summary').click();
 };
 await openDiary();
 const family=card.locator('[data-water-family]');
 await family.locator(':scope>summary').click();
 await family.locator(`[data-water-family-pair="${parent.id}:${child.id}"]`).click();
 await family.locator('[data-water-family-outing=child]').click();
 const garden=page.locator('[data-family-water-garden]'),save=garden.locator('[data-parent-water-save]');
 const before=await record(page),writes=()=>page.evaluate(()=>window.parentReplyWrites),count=await writes();
 await expect(save).toHaveCount(0);
 await garden.locator('[data-family-water-answer=wait]').click();
 expect(await record(page)).toEqual(before);
 expect(await writes()).toBe(count);
 await save.scrollIntoViewIfNeeded();
 expect((await save.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await page.evaluate(()=>{window.failParentReply=true;});
 await save.click();
 await expect(page.locator('.finch-notice')).toContainText('記録できなかったよ');
 expect(await record(page)).toEqual(before);
 expect(await writes()).toBe(count);
 const expected=structuredClone(before);
 const memory=rememberParentWater(expected,{worldId:before.worldId,parentId:parent.id,childId:child.id,peerId:other.id,
  choice:'mirror',visits:before.encounters.garden.visits.mizukagami,watching:'child',answer:'wait'},economyToken(expected));
 expect(memory?.id).toBeTruthy();
 await save.evaluate(button=>{button.click();button.click();});
 const read=garden.locator('[data-parent-water-diary]');
 await expect(read).toBeFocused();
 expect(await record(page)).toEqual(expected);
 expect(await writes()).toBe(count+1);
 await garden.locator('[data-family-water-answer=join]').click();
 await expect(save).toBeVisible();
 await garden.locator('[data-family-water-answer=wait]').click();
 await expect(read).toBeVisible();
 await read.click();
 const saved=card.locator(`[data-parent-water-memory="${memory.id}"]`);
 await expect(saved.locator('summary')).toBeFocused();
 await expect(saved.locator('[data-companion-water-bird]').first()).toHaveAttribute('data-companion-water-bird',child.id);
 await expect(saved.locator(`[data-companion-water-bird="${child.id}"] img`)).toHaveAttribute('src',/juvenile-/);
 await expect(saved).toContainText('ふりむいた');
 await expect(card.locator('[data-parent-water-memory]')).toHaveCount(1);
 expect(await record(page)).toEqual(expected);
 expect(await writes()).toBe(count+1);
 const grown=structuredClone(expected);
 grown.birds.find(bird=>bird.id===child.id).stage='adult';
 grown.revision++;validateWorld(grown);
 const reloadScene=async fixture=>{
  await record(page,fixture);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  await openDiary();
  if(await saved.getAttribute('open')===null)await saved.locator('summary').click();
 };
 await reloadScene(grown);
 const past=saved.locator('[data-parent-water-diary-past]'),now=saved.locator('[data-parent-water-diary-now]');
 const compare=saved.locator('[data-parent-water-diary-play]'),beforeCompare=await writes();
 await expect(now).toHaveCount(0);
 await expect(compare).toHaveText('いまの ふたりを 見る');
 expect((await compare.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await compare.click();
 await expect(now).toBeFocused();
 await expect(now).toHaveAttribute('data-parent-water-diary-now','wait');
 await expect(now).toContainText('おとなの すがた');
 await expect(now.locator('[data-companion-water-bird]').first()).toHaveAttribute('data-companion-water-bird',child.id);
 await expect(now.locator(`[data-companion-water-bird="${child.id}"] img`)).not.toHaveAttribute('src',/juvenile-/);
 await expect(now.locator(`[data-companion-water-reply="${parent.id}"]`)).toContainText('ふりむいた');
 await expect(compare).toHaveText('いっしょに のぞく');
 await compare.click();
 await expect(compare).toBeFocused();
 await expect(now).toHaveAttribute('data-parent-water-diary-now','join');
 await expect(now.locator(`[data-companion-water-reply="${parent.id}"]`)).toContainText('かしげた');
 await expect(past.locator(`[data-companion-water-bird="${child.id}"] img`)).toHaveAttribute('src',/juvenile-/);
 await expect(past).toContainText('ふりむいた');
 await compare.press('Enter');
 await expect(now).toHaveAttribute('data-parent-water-diary-now','wait');
 expect(await now.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await record(page)).toEqual(grown);
 expect(await writes()).toBe(beforeCompare);
 const tired=structuredClone(grown);
 const restingChild=tired.birds.find(bird=>bird.id===child.id);
 restingChild.needs.energy=20;restingChild.preference='おしゃべり';
 tired.revision++;validateWorld(tired);
 await reloadScene(tired);
 await expect(compare).toHaveCount(0);
 await expect(now).toHaveCount(0);
 await expect(past.locator(`[data-companion-water-bird="${child.id}"] img`)).toHaveAttribute('src',/juvenile-/);
 await expect(past).toContainText('ふりむいた');
 expect(await record(page)).toEqual(tired);
});

test('a child can compare two saved days for the exact same parent and child',async({page})=>{
 test.setTimeout(90000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.parentDaysWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current'){
    if(window.refuseParentDayOuting&&value.encounters?.garden?.open){
     window.refuseParentDayOuting=false;
     throw new DOMException('Synthetic outing write failed','QuotaExceededError');
    }
    window.parentDaysWrites++;
   }
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),parent=w.birds[0];
 parent.sex='female';parent.preference='探検';
 const peer=createBird(w,{name:parent.name,home:'resident',stage:'adult',sex:'male'});
 const otherPeer=createBird(w,{name:parent.name,home:'resident',stage:'adult'});
 const child=createBird(w,{name:parent.name,home:'resident',stage:'juvenile',parents:[parent.id,peer.id],generation:1});
 const sibling=createBird(w,{name:child.name,home:'resident',stage:'adult',parents:[parent.id,peer.id],generation:1});
 child.preference='静かな枝';
 expect(encounterSystem.selectGarden(w,'mizukagami',economyToken(w)).changed).toBe(true);
 w.encounters.gardenFriends.attendees=[peer.id,parent.id];
 const view=companionWaterObservation(w,{selectedBirdId:peer.id});
 const origin=rememberCompanionWater(w,[peer.id,parent.id],'mirror',view.key,economyToken(w));
 w.encounters.gardenFriends.attendees=[otherPeer.id,parent.id];
 const otherView=companionWaterObservation(w,{selectedBirdId:otherPeer.id});
 expect(rememberCompanionWater(w,[otherPeer.id,parent.id],'ripple',otherView.key,economyToken(w))).toBeTruthy();
 expect(rememberCompanionWater(w,[otherPeer.id,parent.id],'mirror',otherView.key,economyToken(w))).toBeTruthy();
 const save=(bird,choice,watching,answer,comparedPeer=peer)=>{
  w.encounters.gardenFriends.attendees=[parent.id,bird.id];
  const entry=rememberParentWater(w,{worldId:w.worldId,parentId:parent.id,childId:bird.id,peerId:comparedPeer.id,
   choice,visits:w.encounters.garden.visits.mizukagami,watching,answer},economyToken(w));
  expect(entry).toBeTruthy();
  return entry;
 };
 const first=save(child,'mirror','child','wait');
 const sameDay=save(child,'mirror','parent','join');
 w.tick=24;child.stage='adult';
 const second=save(child,'ripple','parent','join',otherPeer);
 w.tick=48;
 const third=save(child,'mirror','child','wait',otherPeer);
 const other=save(sibling,'mirror','child','wait');
 child.needs.energy=20;
 expect(encounterSystem.leaveGarden(w,economyToken(w)).changed).toBe(true);
 await start(page,w,320,NOW,501);
 const openDiary=async()=>{
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('[data-game-open-menu]').click();
  await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
 };
 await openDiary();
 const card=page.locator(`[data-water-diary-card="${origin.id}"]`);
 await card.locator(':scope > summary').click();
 const scene=card.locator(`[data-parent-water-memory="${first.id}"]`);
 const otherScene=card.locator(`[data-parent-water-memory="${other.id}"]`);
 await expect(otherScene.locator('[data-parent-water-days]')).toHaveCount(0);
 await scene.locator(':scope > summary').click();
 const before=await record(page),count=await page.evaluate(()=>window.parentDaysWrites);
 const open=scene.getByRole('button',{name:'この日と くらべる'});
 const days=scene.locator('[data-parent-water-days-picker]'),result=days.locator('[data-parent-water-days-result]');
 await open.click();
 const options=days.locator('[data-parent-water-day-id]');
 await expect(options).toHaveCount(2);
 await expect(options.first()).toBeFocused();
 await expect(days.locator(`[data-parent-water-day-id="${sameDay.id}"],[data-parent-water-day-id="${other.id}"]`)).toHaveCount(0);
 await expect(result).toHaveCount(0);
 const pick=entry=>days.locator(`[data-parent-water-day-id="${entry.id}"]`);
 const row=entry=>result.locator(`[data-parent-water-saved-day="${entry.id}"]`);
 await expect(pick(second)).toContainText('2日目');
 await expect(pick(second)).toContainText('親が 先');
 await clickWhileWorldIsBeingChecked(page,pick(second));
 await expect(result).toBeFocused();
 await expect(result.locator('[data-parent-water-saved-day]').first()).toHaveAttribute('data-parent-water-saved-day',first.id);
 for(const entry of [first,second]){
  await expect(row(entry).locator('[data-companion-water-bird]').first()).toHaveAttribute('data-companion-water-bird',parent.id);
  await expect(row(entry).locator(`[data-companion-water-reply="${child.id}"]`)).toContainText(entry.data.replies[1][1]);
 }
 await expect(row(first).locator(`[data-companion-water-bird="${child.id}"] img`)).toHaveAttribute('src',/juvenile-/);
 await expect(row(second).locator(`[data-companion-water-bird="${child.id}"] img`)).not.toHaveAttribute('src',/juvenile-/);
 await pick(third).click();
 await expect(row(second)).toHaveCount(0);
 await expect(row(third)).toContainText('子が 先');
 await expect(row(third).locator(`[data-companion-water-reply="${child.id}"]`)).toContainText(third.data.replies[1][1]);
 expect(await result.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await expect(days.locator('[data-parent-water-days-outing]')).toHaveCount(0);
 await days.getByRole('button',{name:'くらべるのを とじる'}).click();
 await expect(open).toBeFocused();
 await expect(result).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 expect(await page.evaluate(()=>window.parentDaysWrites)).toBe(count);

 const ready=structuredClone(before);
 ready.birds.find(bird=>bird.id===child.id).needs.energy=90;
 ready.revision++;
 validateWorld(ready);
 await record(page,ready);
 await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await openDiary();
 await card.locator(':scope > summary').click();
 await scene.locator(':scope > summary').click();
 await open.click();
 await pick(third).click();
 const outing=days.locator('[data-parent-water-days-outing]');
 await expect(outing).toHaveAttribute('data-parent-water-days-outing',third.id);
 await expect(outing.locator('legend')).toContainText('水かがみ');
 await pick(second).click();
 await expect(outing).toHaveAttribute('data-parent-water-days-outing',second.id);
 await expect(outing.locator('legend')).toContainText('水の わ');
 const watchFirst=outing.getByRole('button',{name:'子を 先に'});
 expect((await watchFirst.boundingBox()).height).toBeGreaterThanOrEqual(44);
 const writes=()=>page.evaluate(()=>window.parentDaysWrites);
 const beforeTrip=await record(page),tripWrites=await writes();
 await page.evaluate(()=>{window.refuseParentDayOuting=true;});
 await watchFirst.click();
 await expect(page.locator('.game-overlay-message')).toContainText('保存');
 await expect(watchFirst).toBeEnabled();
 expect(await record(page)).toEqual(beforeTrip);
 expect(await writes()).toBe(tripWrites);
 await watchFirst.evaluate(button=>{button.click();button.click();});
 const expected=structuredClone(beforeTrip);
 expect(encounterSystem.selectGarden(expected,'mizukagami',economyToken(expected)).changed).toBe(true);
 expected.encounters.gardenFriends.attendees=[parent.id,child.id];
 const garden=page.locator('[data-family-water-garden]'),water=garden.locator('[data-family-water-result]');
 await expect(water).toBeFocused();
 await expect(water).toHaveAttribute('data-family-water-result','child');
 await expect(water.locator('[data-companion-water-bird]')).toHaveAttribute('data-companion-water-bird',child.id);
 await expect(water.locator('[data-companion-water-art]')).toHaveAttribute('data-companion-water-art','ripple');
 await expect(garden.locator('[data-parent-water-save]')).toHaveCount(0);
 await garden.locator('[data-family-water-watch=parent]').click();
 await expect(water).toHaveAttribute('data-family-water-result','parent');
 await garden.locator('[data-family-water-answer=wait]').click();
 await expect(water.locator(`[data-companion-water-reply="${child.id}"]`)).toContainText('ひとやすみ');
 await garden.locator('[data-family-water-watch=child]').click();
 await garden.locator('[data-family-water-answer=join]').click();
 await expect(water).toHaveAttribute('data-family-water-response','join');
 expect(await record(page)).toEqual(expected);
 expect(await writes()).toBe(tripWrites+1);
 const memory=rememberParentWater(expected,{worldId:expected.worldId,parentId:parent.id,childId:child.id,peerId:otherPeer.id,
  choice:'ripple',visits:expected.encounters.garden.visits.mizukagami,watching:'child',answer:'join'},economyToken(expected));
 expect(memory?.data.peerId).toBe(otherPeer.id);
 await garden.locator('[data-parent-water-save]').evaluate(button=>{button.click();button.click();});
 await expect(garden.locator('[data-parent-water-diary]')).toBeFocused();
 expect(await record(page)).toEqual(expected);
 expect(await writes()).toBe(tripWrites+2);
});

test('the remembered child leads its own parent through leaf sounds and light',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.gladeWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current'){
    if(window.refuseGlade&&value.encounters?.garden?.open){
     window.refuseGlade=false;
     throw new DOMException('Synthetic outing write failed','QuotaExceededError');
    }
    window.gladeWrites++;
   }
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),parent=w.birds[0];
 parent.sex='female';parent.preference='探検';
 const same={name:parent.name,color:parent.color,home:'resident'};
 const other=createBird(w,{...same,stage:'adult',sex:'male'});
 const newChild=()=>createBird(w,{...same,stage:'juvenile',parents:[parent.id,other.id],generation:1});
 const sibling=newChild(),child=newChild();
 child.preference='水浴び';w.encounters.crow.lastArrivalAt=NOW-60000;w.paused=true;w.settings.motion=false;
 Object.assign(w.encounters.gardenFriends,{accompany:true,companions:[sibling.id,other.id]});
 expect(encounterSystem.selectGarden(w,'komorebi',economyToken(w)).changed).toBe(true);
 w.encounters.gardenFriends.attendees=[parent.id];
 const observation=companionGardenObservation(w,{selectedBirdId:parent.id});
 const source=rememberCompanionGarden(w,parent.id,'listen',observation.key,economyToken(w));
 expect(source?.id).toBeTruthy();
 expect(encounterSystem.leaveGarden(w,economyToken(w)).changed).toBe(true);
 const memory=rememberCompanionFamily(w,source.id,child.id,'own',economyToken(w));
 expect(memory?.ids).toEqual([parent.id,child.id]);
 const recalled=companionFamilyRecall(memory,source);
 child.preference='おしゃべり';w.revision++;validateWorld(w);
 expect(recalled).not.toBe(companionGardenReply(child,'listen')[0]);

 await start(page,w,320,NOW,501);
 const card=page.locator(`[data-companion-family-record="${memory.id}"]`);
 const diary=async()=>{
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('[data-game-open-menu]').click();
  await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
  await expect(card).toBeVisible();
 };
 await diary();
 const go=card.locator('[data-family-glade-outing]'),writes=()=>page.evaluate(()=>window.gladeWrites);
 const before=await record(page),count=await writes(),expected=structuredClone(before);
 expect(encounterSystem.selectGarden(expected,'komorebi',economyToken(expected)).changed).toBe(true);
 expected.encounters.gardenFriends.attendees=[parent.id,child.id];
 validateWorld(expected);
 await page.evaluate(()=>{window.refuseGlade=true;});
 await go.click();
 await expect(go).toBeEnabled();
 expect(await record(page)).toEqual(before);
 expect(await writes()).toBe(count);

 await go.evaluate(button=>{button.click();button.click();});
 const garden=page.locator('[data-family-glade]'),result=garden.locator('[data-family-glade-result]');
 const sound=garden.locator('[data-family-glade-choice=listen]'),light=garden.locator('[data-family-glade-choice=look]');
 await expect(sound).toBeFocused();
 for(const choice of [sound,light])expect((await choice.boundingBox()).height).toBeGreaterThanOrEqual(44);
 expect(await record(page)).toEqual(expected);
 expect(await writes()).toBe(count+1);

 await sound.click();
 await expect(result).toBeFocused();
 await expect(result).toHaveAttribute('data-family-glade-result','listen');
 expect(await result.locator('[data-family-glade-bird]').evaluateAll(nodes=>nodes.map(node=>node.dataset.familyGladeBird))).toEqual([child.id,parent.id]);
 await expect(result.locator(`[data-family-glade-bird="${child.id}"]`)).toHaveAttribute('data-family-glade-pose',recalled);
 await expect(result).toContainText('おうちで した しぐさ');
 await expect(result.locator(`[data-family-glade-bird="${parent.id}"]`)).toContainText(companionGardenReply(parent,'listen')[1]);
 await light.click();
 await expect(result).toHaveAttribute('data-family-glade-result','look');
 await expect(result).not.toContainText('おうちで した しぐさ');
 await expect(result.locator(`[data-family-glade-bird="${child.id}"]`)).toContainText(companionGardenReply(child,'look')[1]);
 await expect(result.locator(`[data-family-glade-bird="${parent.id}"]`)).toContainText(companionGardenReply(parent,'look')[1]);
 expect(await result.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await record(page)).toEqual(expected);
 expect(await writes()).toBe(count+1);

 for(const blocked of ['resting','crow']){
  const unavailable=structuredClone(before);
  if(blocked==='resting')unavailable.birds.find(bird=>bird.id===child.id).needs.energy=20;
  else unavailable.encounters.crow.lastArrivalAt=NOW;
  unavailable.revision++;validateWorld(unavailable);
  await record(page,unavailable);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  await diary();
  await expect(card).toContainText('親子で 葉の おと');
  await expect(go).toHaveCount(0);
  expect(await record(page)).toEqual(unavailable);
 }
});

test('a glade discovery comes home to the same parent and child after a committed return',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.gladeHomeWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current'){
    if(window.refuseGladeHome&&!value.encounters?.garden?.open){
     window.refuseGladeHome=false;
     throw new DOMException('Synthetic home return write failed','QuotaExceededError');
    }
    window.gladeHomeWrites++;
   }
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),parent=w.birds[0],same={name:parent.name,home:'resident'};
 parent.sex='female';parent.preference='探検';
 const other=createBird(w,{...same,stage:'adult',sex:'male'});
 const child=createBird(w,{...same,stage:'juvenile',parents:[parent.id,other.id],generation:1});
 child.preference='水浴び';w.encounters.crow.lastArrivalAt=NOW-60000;
 encounterSystem.selectGarden(w,'komorebi',economyToken(w));
 w.encounters.gardenFriends.attendees=[parent.id];
 const observation=companionGardenObservation(w,{selectedBirdId:parent.id});
 const source=rememberCompanionGarden(w,parent.id,'listen',observation.key,economyToken(w));
 encounterSystem.leaveGarden(w,economyToken(w));
 const memory=rememberCompanionFamily(w,source.id,child.id,'own',economyToken(w));
 expect(memory?.ids).toEqual([parent.id,child.id]);
 await start(page,w,320,NOW,501);
 const card=page.locator(`[data-companion-family-record="${memory.id}"]`);
 const garden=page.locator('[data-family-glade]');
 const open=page.locator('#game-open-bird'),home=page.locator('[data-glade-home]'),writes=()=>page.evaluate(()=>window.gladeHomeWrites);
 const outing=async()=>{
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('[data-game-open-menu]').click();
  await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
  await card.locator('[data-family-glade-outing]').click();
  await expect(garden.locator('[data-family-glade-choice=listen]')).toBeFocused();
 };
 for(const choice of ['listen','look']){
  await outing();
  await garden.locator(`[data-family-glade-choice="${choice}"]`).click();
  const result=garden.locator('[data-family-glade-result]');
  const lastPose=await result.locator(`[data-family-glade-bird="${child.id}"]`).getAttribute('data-family-glade-pose');
  const before=await record(page),count=await writes(),expected=structuredClone(before);
  const close=page.locator('[data-game-close-panel][data-home-icon]');
  if(choice==='listen'){
   await page.evaluate(()=>{window.refuseGladeHome=true;});
   await close.click();
   await expect(page.locator('.game-overlay-message')).toContainText('保存');
   await expect(result).toHaveAttribute('data-family-glade-result',choice);
   expect(await record(page)).toEqual(before);
   expect(await writes()).toBe(count);
   travelTo(expected,'home');
   expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
   await close.evaluate(button=>{button.click();button.click();});
  }else{
   advanceObservedWorld(expected,NOW);
   expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
   travelTo(expected,'home');
   await page.locator('.game-field-nav [data-field-travel=home]').evaluate(button=>button.click());
  }
  syncCollectionEndings(expected);validateWorld(expected);
  await expect(open).toHaveAccessibleName('おにわの つづき');
  await expect(open).toBeFocused();
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(count+1);
  await open.click();
  await expect(home).toHaveAttribute('data-glade-home',child.id);
  await expect(home).toHaveAttribute('data-glade-choice',choice);
  await expect(home.locator(`[data-glade-home-bird="${child.id}"]`)).toHaveAttribute('data-glade-home-pose',lastPose);
  const answer=home.locator('[data-glade-home-result]'),copy=home.locator('[data-glade-home-answer=copy]'),own=home.locator('[data-glade-home-answer=own]');
  for(const option of [copy,own])expect((await option.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await copy.click();
  await expect(answer).toBeFocused();
  await expect(answer.locator('[data-glade-home-bird]')).toHaveAttribute('data-glade-home-bird',parent.id);
  await expect(answer.locator('[data-glade-home-bird]')).toHaveAttribute('data-glade-home-pose',lastPose);
  await own.click();
  await expect(answer).toHaveAttribute('data-glade-home-result','own');
  await expect(answer).toContainText(companionHomeReply(parent,choice)[1]);
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(count+1);
  await page.locator('#game-sheet-close').click();
  await expect(open).toHaveAccessibleName('ふれあう');
  await open.click();
  await expect(home).toHaveCount(0);
  await page.locator('#game-sheet-close').click();
 }
 await outing();
 await page.locator('[data-game-close-panel][data-home-icon]').click();
 await expect(open).toHaveAccessibleName('ふれあう');
 await open.click();
 await expect(home).toHaveCount(0);
});

test('one finch can answer at home or lead to the garden it likes',async({page})=>{
 test.setTimeout(90000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.soloOutingWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current'){
    if(window.refuseSoloOuting&&value.encounters?.garden?.open){
     window.refuseSoloOuting=false;
     throw new DOMException('Synthetic outing write failed','QuotaExceededError');
    }
    window.soloOutingWrites++;
   }
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),bird=w.birds[0];
 bird.preference='水浴び';bird.personality={curiosity:35,sociability:80,caution:20};
 bird.needs.food=90;bird.needs.energy=90;w.encounters.crow.lastArrivalAt=NOW-60000;
 await start(page,w,320,NOW,501);
 const sheet=page.locator('.game-bird-sheet'),offer=sheet.locator('[data-home-signal-offer]'),go=offer.locator('[data-signal-garden]');
 const writes=()=>page.evaluate(()=>window.soloOutingWrites);
 const reveal=async()=>{
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('#game-open-bird').click();
  const watch=sheet.locator('[data-game-toy-invitation=watch]');
  if(await watch.isVisible())await watch.click();
  await expect(offer).toBeVisible();
 };
 for(const [place,choice,label] of [['mizukagami','ripple','水べへ いく'],['komorebi','listen','木の そばへ いく'],['komorebi','look','木の そばへ いく']]){
  if(place==='komorebi'){
   const woodland=structuredClone(w);woodland.birds[0].preference='探検';
   await record(page,woodland);await page.reload();
   await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  }
  await reveal();
  const before=await record(page),count=await writes();
  await expect(go).toHaveText(label);
  expect((await go.boundingBox()).height).toBeGreaterThanOrEqual(44);
  const stay=offer.locator('#game-signal-stay');
  await stay.click();
  await expect(offer.getByRole('status')).toContainText('羽');
  await expect(go).toBeVisible();
  expect(await record(page)).toEqual(before);
  expect(await writes()).toBe(count);
  if(place==='mizukagami'){
   await page.evaluate(()=>{window.refuseSoloOuting=true;});
   await go.click();
   await expect(sheet.locator('.game-sheet-message')).toContainText('保存');
   await expect(go).toBeEnabled();
   await expect(page.locator('[data-solo-garden-arrival]')).toHaveCount(0);
   expect(await record(page)).toEqual(before);
   expect(await writes()).toBe(count);
  }
  const expected=structuredClone(before);
  expect(encounterSystem.selectGarden(expected,place,economyToken(expected)).changed).toBe(true);
  expected.encounters.gardenFriends.attendees=[bird.id];validateWorld(expected);
  await go.evaluate(button=>{button.click();button.click();});
  const observation=page.locator('details[data-garden-details=observe][open] [data-companion-observation-key]');
  const look=observation.locator(`[data-companion-observe="${choice}"]`);
  const cue=observation.locator('[data-solo-garden-arrival]');
  await expect(cue).toBeFocused();
  await expect(cue).toBeInViewport();
  await expect(cue).toHaveAttribute('data-solo-garden-arrival',place==='komorebi'?'look':'ripple');
  await expect(cue).toHaveAttribute('data-solo-arrival-bird',bird.id);
  await expect(cue.locator('[data-companion-observation-portrait]')).toHaveAttribute('data-pose',place==='komorebi'?'left':'preen');
  await expect(observation.locator('[data-companion-observe][aria-pressed=false]')).toHaveCount(2);
  await expect(observation.locator('[data-companion-memory-save],[data-companion-water-save]')).toHaveCount(0);
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(count+1);
  await look.click();
  await expect(cue).toHaveCount(0);
  if(place==='mizukagami'){
   await expect(observation.locator('[data-companion-water-bird]')).toHaveAttribute('data-companion-water-bird',bird.id);
   await expect(observation).toContainText(companionWaterReply(expected.birds[0],choice)[1]);
  }else{
   const reply=observation.locator('[data-companion-observation-result]');
   await expect(reply).toHaveAttribute('data-companion-observation-bird',bird.id);
   await expect(reply).toContainText(companionGardenReply(expected.birds[0],choice)[1]);
  }
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(count+1);
  if(place==='komorebi'){
   const last=choice==='listen'?'look':'listen';
   await observation.locator(`[data-companion-observe="${last}"]`).click();
   await expect(observation.locator('[data-companion-observation-result]')).toHaveAttribute('data-companion-observation-result',last);
   expect(await record(page)).toEqual(expected);
   expect(await writes()).toBe(count+1);
   travelTo(expected,'home');
   expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
   await page.locator('[data-game-close-panel][data-home-icon]').click();
   const open=page.locator('#game-open-bird');
   await expect(open).toHaveText('つづき');
   await expect(open).toBeFocused();
   expect(await record(page)).toEqual(expected);
   expect(await writes()).toBe(count+2);
   await open.click();
   const home=sheet.locator('[data-solo-glade-home]');
   await expect(home).toHaveAttribute('data-glade-home',bird.id);
   await expect(home).toHaveAttribute('data-glade-choice',last);
   await expect(home.locator('[data-solo-glade-pose]')).toHaveAttribute('data-solo-glade-pose',companionGardenReply(expected.birds[0],last)[0]);
   const copy=home.getByRole('button',{name:last==='listen'?'おとを まねる':'いっしょに むく'});
   const watch=home.getByRole('button',{name:'そっと みる'});
   for(const option of [copy,watch])expect((await option.boundingBox()).height).toBeGreaterThanOrEqual(44);
   await clickWhileWorldIsBeingChecked(page,copy);
   const copied=home.locator('[data-glade-home-result=copy]');
   await expect(copied).toBeFocused();
   await expect(copied).toHaveAttribute('data-solo-glade-pose',last==='listen'?'tilt':'right');
   await expect(copied).toContainText(last==='listen'?'トン、トトン':'見あげた');
   await watch.click();
   const watched=home.locator('[data-glade-home-result=own]');
   await expect(watched).toBeFocused();
   await expect(watched).toHaveAttribute('data-solo-glade-pose','peck');
   await expect(copy).toBeEnabled();
   expect(await record(page)).toEqual(expected);
   expect(await writes()).toBe(count+2);
  }
 }
 const quiet=structuredClone(w);
 quiet.birds[0].preference='静かな枝';
 await record(page,quiet);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await reveal();
 const quietExpected=await record(page),quietCount=await writes();
 expect(encounterSystem.selectGarden(quietExpected,'komorebi',economyToken(quietExpected)).changed).toBe(true);
 quietExpected.encounters.gardenFriends.attendees=[bird.id];
 await go.click();
 const quietCue=page.locator('[data-solo-garden-arrival=listen]');
 await expect(quietCue).toBeFocused();
 await expect(quietCue).toContainText('耳を すました');
 await expect(quietCue.locator('[data-companion-observation-portrait]')).toHaveAttribute('data-pose','rest');
 await expect(page.locator('[data-companion-observation-result]')).toHaveCount(0);
 expect(await record(page)).toEqual(quietExpected);
 expect(await writes()).toBe(quietCount+1);
 travelTo(quietExpected,'home');
 expect(encounterSystem.leaveGarden(quietExpected,economyToken(quietExpected)).changed).toBe(true);
 await page.locator('[data-game-close-panel][data-home-icon]').click();
 await expect(page.locator('#game-open-bird')).not.toHaveText('つづき');
 expect(await record(page)).toEqual(quietExpected);
 expect(await writes()).toBe(quietCount+2);
 await page.locator('.game-field-nav [data-game-panel=outdoors]').click();
 await expect(page.locator('.finch-garden')).toBeVisible();
 await expect(page.locator('[data-solo-garden-arrival]')).toHaveCount(0);
 const resting=structuredClone(w);
 resting.birds[0].needs.energy=45;
 await record(page,resting);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await reveal();
 await expect(go).toHaveCount(0);
 const beforeRest=await writes();
 await offer.locator('#game-signal-stay').click();
 await expect(offer.getByRole('status')).toContainText('羽のおていれ');
 expect(await record(page)).toEqual(resting);
 expect(await writes()).toBe(beforeRest);
});

test('one finch keeps a chosen waterside scene and answers its cue at home after reload',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 const w=colorPlayWorld(),bird=w.birds[0];
 bird.preference='水浴び';bird.needs.food=90;bird.needs.energy=90;
 w.encounters.crow.lastArrivalAt=NOW-60000;
 await start(page,w,320,NOW,501);
 await page.evaluate(()=>{
  window.soloWaterWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.soloWaterWrites++;
   return put.apply(this,arguments);
  };
 });
 const writes=()=>page.evaluate(()=>window.soloWaterWrites);
 await page.locator('#game-open-bird').click();
 const sheet=page.locator('.game-bird-sheet'),watch=sheet.locator('[data-game-toy-invitation=watch]');
 if(await watch.isVisible())await watch.click();
 await sheet.locator('[data-signal-garden=mizukagami]').click();
 const scene=page.locator('details[data-garden-details=observe][open] [data-companion-water]');
 const before=await record(page),count=await writes();
 await expect(scene.locator('[data-companion-water-save]')).toHaveCount(0);
 await scene.locator('[data-companion-observe=ripple]').click();
 await expect(scene.locator('[data-companion-water-art=ripple]')).toContainText('羽を ふるっと');
 await scene.locator('[data-companion-observe=mirror]').click();
 await expect(scene.locator('[data-companion-water-art=mirror]')).toContainText('くちばしを 下げる');
 expect(await record(page)).toEqual(before);
 expect(await writes()).toBe(count);
 const expected=structuredClone(before);
 const expectedMemory=rememberCompanionWater(expected,[bird.id],'mirror',companionWaterObservation(expected).key,economyToken(expected));
 expect(expectedMemory.ids).toEqual([bird.id]);
 const save=scene.locator('[data-companion-water-save]');
 expect((await save.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await save.evaluate(button=>{button.click();button.click();});
 const diary=scene.locator('[data-companion-water-diary]');
 await expect(diary).toBeFocused();
 expect(await record(page)).toEqual(expected);
 expect(await writes()).toBe(count+1);
 await diary.click();
 const card=page.locator(`#game-water-diary-${expectedMemory.id}`);
 await expect(card.locator('summary')).toBeFocused();
 await expect(card.locator('[data-water-diary-past]')).toContainText(expectedMemory.data.replies[0][1]);
 await expect(card.locator('[data-companion-water-bird]')).toHaveAttribute('data-companion-water-bird',bird.id);
 expect(await record(page)).toEqual(expected);
 const duplicate=createBird(expected,{name:bird.name,home:'resident',stage:'adult'});
 duplicate.preference='おしゃべり';
 expected.birds[0].preference='探検';
 await record(page,expected);
 await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const nav=page.locator('.game-scene-controls-toggle');
 if(await nav.getAttribute('aria-expanded')==='false'&&await nav.isVisible())await nav.click();
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
 await card.locator('summary').click();
 await expect(card.locator('[data-water-diary-past]')).toContainText(expectedMemory.data.replies[0][1]);
 await card.locator('[data-companion-diary-play]').click();
 const action=sheet.locator('[data-companion-memory-act]');
 await expect(action).toHaveText('首を かしげてみる');
 await expect(sheet).toHaveAttribute('data-bird-id',bird.id);
 const home=await record(page);
 await action.click();
 const response=sheet.locator('[data-companion-memory-answer]');
 await expect(response).toHaveAttribute('data-companion-memory-answer',bird.id);
 await expect(response).toContainText('首を こてんと かしげた');
 expect(await record(page)).toEqual(home);
 await sheet.locator('#game-sheet-close').click();
 await expect(card.locator('[data-companion-diary-play]')).toBeFocused();
 expect(await record(page)).toEqual(home);
});

test('a solo waterside memory lets the chosen child answer like its parent or in its own way',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.soloFamilyWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.soloFamilyWrites++;
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),parent=w.birds[0];
 parent.sex='female';
 parent.preference='探検';
 const names={name:parent.name,color:parent.color,home:'resident'};
 const otherParent=createBird(w,{...names,stage:'adult',sex:'male'});
 const sibling=createBird(w,{...names,stage:'juvenile',parents:[parent.id,otherParent.id],generation:1});
 const child=createBird(w,{...names,stage:'juvenile',parents:[parent.id,otherParent.id],generation:1});
 child.preference='探検';
 w.encounters.crow.lastArrivalAt=NOW-60000;
 Object.assign(w.encounters.gardenFriends,{accompany:true,companions:[otherParent.id,sibling.id]});
 expect(encounterSystem.selectGarden(w,'mizukagami',economyToken(w)).changed).toBe(true);
 w.encounters.gardenFriends.attendees=[parent.id];
 const memory=rememberCompanionWater(w,[parent.id],'mirror',companionWaterObservation(w).key,economyToken(w));
 expect(memory.ids).toEqual([parent.id]);
 encounterSystem.leaveGarden(w,economyToken(w));
 await start(page,w,320,NOW,501);
 const writes=()=>page.evaluate(()=>window.soloFamilyWrites);
 const card=page.locator(`[data-water-diary-card="${memory.id}"]`),family=card.locator('[data-water-family]');
 const readDiary=async()=>{
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('[data-game-open-menu]').click();
  await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
  if(await card.getAttribute('open')===null)await card.locator(':scope>summary').click();
  if(await family.getAttribute('open')===null)await family.locator(':scope>summary').click();
 };
 const before=await record(page),count=await writes();
 await readDiary();
 await expect(card.locator('[data-companion-diary-play]')).toBeVisible();
 await expect(family.locator('[data-water-family-play]')).toHaveCount(0);
 const chooseChild=family.locator(`[data-water-family-pair="${parent.id}:${child.id}"]`);
 await expect(chooseChild).toContainText('番号 '+child.id.slice(1));
 await chooseChild.click();
 const travel=family.locator('[data-water-family-outing=parent]');
 await expect(travel).toBeFocused();
 const button=await travel.boundingBox();
 expect(button.height).toBeGreaterThanOrEqual(44);
 expect(button.x+button.width).toBeLessThanOrEqual(320);
 expect(await record(page)).toEqual(before);
 expect(await writes()).toBe(count);
 await travel.evaluate(el=>{el.click();el.click();});
 const result=page.locator('[data-family-water-result]'),garden=page.locator('[data-family-water-garden]');
 await expect(result).toHaveAttribute('data-family-water-result','parent');
 const expected=structuredClone(before);
 expect(encounterSystem.selectGarden(expected,'mizukagami',economyToken(expected)).changed).toBe(true);
 expected.encounters.gardenFriends.attendees=[parent.id,child.id];
 expect(await record(page)).toEqual(expected);
 expect(await writes()).toBe(count+1);
 for(const [answer,pose,same] of [['join','tilt','true'],['wait','right','false']]){
  await garden.locator(`[data-family-water-answer="${answer}"]`).click();
  await expect(result).toBeFocused();
  await expect(result.locator('[data-companion-water-art]')).toHaveAttribute('data-companion-water-art','mirror');
  await expect(result.locator(`[data-companion-water-bird="${child.id}"]`)).toHaveAttribute('data-water-pose',pose);
  await expect(result.locator(`[data-companion-water-bird="${sibling.id}"]`)).toHaveCount(0);
  await expect(result.locator('[data-family-water-similarity]')).toHaveAttribute('data-family-water-similarity',same);
  await expect(result.locator('[data-parent-water-save]')).toHaveCount(0);
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(count+1);
 }
 await garden.locator('[data-family-water-watch=child]').click();
 await expect(result).toHaveAttribute('data-family-water-result','child');
 await expect(result.locator(`[data-companion-water-bird="${child.id}"]`)).toHaveCount(1);
 const past=garden.locator('[data-garden-details=family-water-past]');
 await past.locator('summary').click();
 await expect(past).toContainText(memory.data.replies[0][1]);
 expect(await writes()).toBe(count+1);
 await page.locator('[data-game-close-panel][data-home-icon]').click();
 await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
 const home=await record(page);
 expect(home.journal).toEqual(before.journal);
 expect(home.encounters.gardenFriends).toMatchObject({attendees:[],accompany:true,companions:[otherParent.id,sibling.id]});
 await readDiary();
 const resting=structuredClone(home);
 resting.revision++;
 resting.birds.find(bird=>bird.id===child.id).needs.energy=20;
 validateWorld(resting);
 await record(page,resting);
 await page.evaluate(revision=>{
  const channel=new BroadcastChannel('buncho-garden-updates');
  channel.postMessage({revision});channel.close();
 },resting.revision);
 await expect(chooseChild).toHaveCount(0);
 await expect(card.locator('[data-water-diary-past]')).toContainText(memory.data.replies[0][1]);
 expect(await record(page)).toEqual(resting);
});

test('the waterside choice comes home with the same parent and child after a committed return',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.familyWaterHomeWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current'){
    if(window.refuseFamilyWaterHome&&!value.encounters?.garden?.open){
     window.refuseFamilyWaterHome=false;
     throw new DOMException('Synthetic family water return failed','QuotaExceededError');
    }
    window.familyWaterHomeWrites++;
   }
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),parent=w.birds[0],name={name:parent.name,home:'resident'};
 parent.sex='female';parent.preference='水浴び';
 const other=createBird(w,{...name,stage:'adult',sex:'male'});
 const children={...name,stage:'juvenile',parents:[parent.id,other.id],generation:1};
 const child=createBird(w,children),sibling=createBird(w,children);
 child.preference='探検';
 w.encounters.crow.lastArrivalAt=NOW-60000;
 encounterSystem.selectGarden(w,'mizukagami',economyToken(w));
 w.encounters.gardenFriends.attendees=[parent.id];
 const memory=rememberCompanionWater(w,[parent.id],'mirror',companionWaterObservation(w).key,economyToken(w));
 encounterSystem.leaveGarden(w,economyToken(w));
 await start(page,w,320,NOW,501);
 const card=page.locator(`[data-water-diary-card="${memory.id}"]`);
 const family=card.locator('[data-water-family]'),garden=page.locator('[data-family-water-garden]');
 const home=page.locator('.game-bird-sheet [data-family-water-home]'),open=page.locator('#game-open-bird');
 const close=page.locator('[data-game-close-panel][data-home-icon]');
 const writes=()=>page.evaluate(()=>window.familyWaterHomeWrites);
 const outing=async(first)=>{
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('[data-game-open-menu]').click();
  await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
  if(await card.getAttribute('open')===null)await card.locator(':scope>summary').click();
  if(await family.getAttribute('open')===null)await family.locator(':scope>summary').click();
  const find=family.locator(`[data-water-family-pair="${parent.id}:${child.id}"]`);
  if(await find.getAttribute('aria-pressed')!=='true')await find.click();
  await family.locator(`[data-water-family-outing="${first}"]`).click();
  await expect(garden.locator('[data-family-water-result]')).toBeFocused();
 };
 for(const [choice,first] of [['join','parent'],['wait','child']]){
  await outing(first);
  await garden.locator(`[data-family-water-answer="${choice}"]`).click();
  const childPose=await garden.locator(`[data-companion-water-bird="${child.id}"]`).getAttribute('data-water-pose');
  const before=await record(page),count=await writes(),expected=structuredClone(before);
  if(choice==='join'){
   await page.evaluate(()=>{window.refuseFamilyWaterHome=true;});
   await close.click();
   await expect(page.locator('.game-overlay-message')).toContainText('保存');
   await expect(garden.locator('[data-family-water-result]')).toHaveAttribute('data-family-water-response','join');
   await expect(home).toHaveCount(0);
   expect(await record(page)).toEqual(before);
   expect(await writes()).toBe(count);
   travelTo(expected,'home');
   expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
   await close.evaluate(button=>{button.click();button.click();});
  }else{
   advanceObservedWorld(expected,NOW);
   expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
   travelTo(expected,'home');
   await page.locator('.game-field-nav [data-field-travel=home]').evaluate(button=>button.click());
  }
  syncCollectionEndings(expected);validateWorld(expected);
  await expect(open).toHaveAccessibleName('おにわの つづき');
  await expect(open).toBeFocused();
  await expect(home).toHaveCount(0);
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(count+1);
  await open.click();
  await expect(home).toHaveAttribute('data-water-return',child.id);
  await expect(home).toHaveAttribute('data-family-water-home',choice);
  await expect(home).toHaveAttribute('data-water-choice','mirror');
  const childPortrait=home.locator(`[data-family-water-home-bird="${child.id}"]`);
  const choices=home.getByRole('group',{name:'親は どう こたえる？'});
  const options={copy:choices.getByRole('button',{name:'まねしてみる'}),watch:choices.getByRole('button',{name:'となりに すわる'})};
  for(const option of Object.values(options)){
   await expect(option).toBeVisible();
   await expect(option).toHaveAttribute('aria-pressed','false');
   const bounds=await option.boundingBox();
   expect(bounds.height).toBeGreaterThanOrEqual(44);
   expect(bounds.x).toBeGreaterThanOrEqual(0);
   expect(bounds.x+bounds.width).toBeLessThanOrEqual(320);
  }
  const result=home.locator('[data-water-return-result]');
  await expect(result).toHaveCount(0);
  const actions=choice==='join'?['watch','copy','watch']:['copy','watch','copy'];
  for(const [index,action] of actions.entries()){
   if(index===0)await clickWhileWorldIsBeingChecked(page,options[action]);
   else await options[action].evaluate(button=>{button.click();button.click();});
   const copy=action==='copy';
   await expect(result).toBeFocused();
   await expect(result).toHaveAttribute('data-water-return-result',action);
   await expect(result).toContainText(copy?'おなじ しぐさ':'羽を ととのえた');
   await expect(result.locator(`[data-family-water-home-bird="${parent.id}"]`)).toHaveAttribute('data-family-water-home-pose',copy?childPose:'preen');
   await expect(childPortrait).toHaveAttribute('data-family-water-home-pose',childPose);
   await expect(options.copy).toHaveAttribute('aria-pressed',String(copy));
   await expect(options.watch).toHaveAttribute('aria-pressed',String(!copy));
   expect(await options[action].evaluate(button=>{
    const rendered=button.closest('[data-family-water-home]').querySelector('[data-water-return-result]');
    button.click();
    return rendered.isConnected;
   })).toBe(true);
   await expect(home.locator(`[data-family-water-home-bird="${sibling.id}"]`)).toHaveCount(0);
   expect(await record(page)).toEqual(expected);
   expect(await writes()).toBe(count+1);
  }
  await page.locator('#game-sheet-close').click();
  await expect(open).toHaveAccessibleName('ふれあう');
 }
 await outing('parent');
 await close.click();
 await expect(open).toHaveAccessibleName('ふれあう');
 await open.click();await expect(home).toHaveCount(0);
 await page.locator('#game-sheet-close').click();
 await outing('parent');
 await garden.locator('[data-family-water-answer=join]').click();
 await close.click();
 await expect(open).toHaveAccessibleName('おにわの つづき');
 const tired=await record(page);
 tired.revision++;
 tired.birds.find(bird=>bird.id===child.id).needs.energy=20;
 await record(page,tired);
 await page.evaluate(revision=>{
  const channel=new BroadcastChannel('buncho-garden-updates');
  channel.postMessage({revision});channel.close();
 },tired.revision);
 await expect(open).toHaveAccessibleName('ふれあう');
 await open.click();await expect(home).toHaveCount(0);
 expect(await record(page)).toEqual(tired);
});

test('the same home cue reveals the chosen two birds without writing',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.compareWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.compareWrites++;
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),bird=w.birds[0];
 bird.preference='探検';
 const duplicate={home:'resident',stage:'adult',name:bird.name,color:bird.color};
 const quiet=createBird(w,duplicate),sleepy=createBird(w,duplicate);
 quiet.preference='静かな枝';sleepy.preference='おしゃべり';
 for(const child of [bird,quiet,sleepy]){
  child.needs.energy=90;child.needs.food=90;
  child.action={kind:'rest',target:null,startedTick:w.tick};
 }
 sleepy.needs.energy=20;w.paused=true;w.settings.motion=false;
 await start(page,w,320,NOW,540);
 const before=await record(page),writes=()=>page.evaluate(()=>window.compareWrites),initial=await writes();
 await page.locator('#game-open-bird').click();
 const section=page.locator('.game-bird-sheet [data-home-compare]');
 await expect(section).toHaveAttribute('data-home-compare',bird.id);
 await expect(section.locator('img')).toHaveCount(0);
 await section.locator('summary').click();
 const peer=id=>section.locator(`button[data-home-compare-peer="${id}"]`);
 const result=section.locator('[data-home-compare-result]');
 const call=section.getByRole('button',{name:'こえを かける'});
 const wait=section.getByRole('button',{name:'そっと まつ'});
 const assertPair=async (id,poses,lines)=>{
  const rows=result.locator('[data-home-compare-bird]');
  await expect(rows).toHaveCount(2);
  for(const [index,key] of [bird.id,id].entries()){
   const row=rows.nth(index);
   await expect(row).toHaveAttribute('data-home-compare-bird',key);
   await expect(row).toHaveAttribute('data-pose',poses[index]);
   await expect(row).toContainText('番号 '+key.slice(1));
   await expect(row).toContainText(lines[index]);
   await expect(row).toBeInViewport({ratio:1});
   const {x,width}=await row.boundingBox();
   expect(x).toBeGreaterThanOrEqual(0);
   expect(x+width).toBeLessThanOrEqual(320);
  }
  expect((await rows.first().boundingBox()).x).toBeLessThan((await rows.last().boundingBox()).x);
 };
 await expect(peer(quiet.id)).toContainText('番号 '+quiet.id.slice(1));
 await expect(peer(sleepy.id)).toContainText('番号 '+sleepy.id.slice(1));
 await peer(quiet.id).click();
 await expect(wait).toBeFocused();
 for(const button of [call,wait])expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await call.click();
 await expect(result).toBeFocused();
 await assertPair(quiet.id,['tilt','left'],['くびを かしげる。','そっと かおを むける。']);
 await clickWhileWorldIsBeingChecked(page,wait);
 await expect(wait).toHaveAttribute('aria-pressed','true');
 await assertPair(quiet.id,['peck','rest'],['えだの さきを のぞく。','えだで ふわっと まるくなる。']);
 await call.click();
 await assertPair(quiet.id,['tilt','left'],['くびを かしげる。','そっと かおを むける。']);
 await section.getByRole('button',{name:'あいてを かえる'}).click();
 await expect(result).toHaveCount(0);
 await peer(sleepy.id).click();
 await expect(result).toHaveAttribute('data-home-compare-result','');
 await wait.click();
 await assertPair(sleepy.id,['peck','rest'],['えだの さきを のぞく。','そばで ふわっと まるく なったよ。']);
 expect(await record(page)).toEqual(before);
 expect(await writes()).toBe(initial);
 const away=structuredClone(before);
 away.birds.find(item=>item.id===sleepy.id).home='departed';
 away.revision++;
 validateWorld(away);
 await record(page,away);
 await page.evaluate(revision=>{
  const channel=new BroadcastChannel('buncho-garden-updates');
  channel.postMessage({revision});channel.close();
 },away.revision);
 await expect(peer(sleepy.id)).toHaveCount(0);
 await expect(peer(quiet.id)).toBeVisible();
 await expect(result).toHaveCount(0);
 await peer(quiet.id).click();
 await call.click();
 await assertPair(quiet.id,['tilt','left'],['くびを かしげる。','そっと かおを むける。']);
 expect(await record(page)).toEqual(away);
 expect(await writes()).toBe(initial+1);
 await page.locator('#game-sheet-close').click();
 await page.locator('#game-open-bird').click();
 await expect(section.locator('summary')).toBeVisible();
 await expect(section).not.toHaveAttribute('open','');
 await section.locator('summary').click();
 await expect(result).toHaveCount(0);
 await expect(peer(quiet.id)).toBeVisible();
 expect(await record(page)).toEqual(away);
 expect(await writes()).toBe(initial+1);
});

test('two chosen birds follow either guide to its first garden discovery',async({page})=>{
 test.setTimeout(90000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.guideWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current'){
    if(window.failGuideWrite&&value.encounters?.garden?.open){window.failGuideWrite=false;throw new DOMException('Synthetic failure','QuotaExceededError');}
    if(window.failGuideReturn&&!value.encounters?.garden?.open){window.failGuideReturn=false;throw new DOMException('Synthetic return failure','QuotaExceededError');}
    window.guideWrites++;
   }
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),explorer=w.birds[0];
 const duplicate={home:'resident',stage:'adult',name:explorer.name,color:explorer.color};
 const quiet=createBird(w,duplicate),water=createBird(w,duplicate),other=createBird(w,duplicate);
 explorer.preference='探検';quiet.preference='静かな枝';water.preference='水浴び';other.preference='おしゃべり';
 for(const bird of w.birds){
  bird.needs.energy=bird.needs.food=95;
  bird.action={kind:'rest',target:null,startedTick:w.tick};
 }
 Object.assign(w.encounters.gardenFriends,{accompany:true,companions:[other.id]});
 w.encounters.crow.lastArrivalAt=NOW-60000;
 w.paused=true;w.settings.motion=false;
 await start(page,w,320,NOW,540);
 const writes=()=>page.evaluate(()=>window.guideWrites);
 const sheet=page.locator('.game-bird-sheet'),section=sheet.locator('[data-home-compare]');
 const garden=page.locator('.finch-garden'),details=garden.locator('details[data-garden-details=observe]');
 const goHome=page.locator('[data-game-close-panel][data-home-icon]');
 for(const [first,peer,lead,otherBird,place,choice,clue,single=false] of [
  [explorer,quiet,explorer,quiet,'komorebi','look','えだの ひかり'],
  [explorer,quiet,quiet,explorer,'komorebi','listen','ゆれる はっぱ'],
  [quiet,water,water,quiet,'mizukagami','ripple','水の わ'],
  [water,other,other,water,'mizukagami','mirror','水に うつる かお',true]
 ]){
  await page.locator('#game-open-bird').click();
  await expect(section).toHaveAttribute('data-home-compare',first.id);
  await section.locator('summary').click();
  await section.locator(`button[data-home-compare-peer="${peer.id}"]`).click();
  const pick=section.locator(`button[data-home-pair-guide="${lead.id}"]`);
  await expect(pick).toHaveCount(0);
  const before=await record(page),initial=await writes();
  await section.getByRole('button',{name:'そっと まつ'}).click();
  await expect(pick).toContainText('番号 '+lead.id.slice(1));
  await expect(pick).toContainText(clue);
  expect((await pick.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await record(page)).toEqual(before);
  expect(await writes()).toBe(initial);
  if(first===lead&&lead===explorer){
   await page.evaluate(()=>{window.failGuideWrite=true;});
   await pick.click();
   await expect(sheet.locator('.game-warning[role=alert]')).toContainText('保存できませんでした');
   await expect(garden).toHaveCount(0);
   await expect(pick).toBeEnabled();
   expect(await record(page)).toEqual(before);
   expect(await writes()).toBe(initial);
  }
  await pick.click();
  await expect(garden.locator(`.finch-garden-stage[data-garden-id="${place}"]`)).toBeVisible();
  await expect(details).toHaveAttribute('open','');
  const names=details.locator('[data-pair-guide]');
  await expect(names).toBeFocused();
  await expect(names.locator('[data-guide-bird]')).toHaveCount(2);
  await expect(names.locator('[data-guide-bird]').first()).toHaveAttribute('data-guide-bird',lead.id);
  await expect(names.locator('[data-guide-bird]').first()).toContainText('番号 '+lead.id.slice(1));
  await expect(names.locator('[data-guide-bird]').last()).toHaveAttribute('data-guide-bird',otherBird.id);
  await expect(names.locator('[data-guide-bird]').last()).toContainText('番号 '+otherBird.id.slice(1));
  const actors=garden.locator('.finch-garden-stage [data-garden-household]');
  expect((await actors.evaluateAll(nodes=>nodes.map(node=>node.dataset.gardenHousehold))).sort()).toEqual([lead.id,otherBird.id].sort());
  const observation=details.locator('[data-companion-observation-key]');
  if(place==='mizukagami')await expect(observation.locator('[data-companion-water-art]')).toHaveAttribute('data-companion-water-art',choice);
  else await expect(observation.locator('[data-companion-observation-result]')).toHaveAttribute('data-companion-observation-result',choice);
  await expect(observation.locator(`[data-companion-observe="${choice}"]`)).toHaveAttribute('aria-pressed','true');
  const expected=structuredClone(before);
  expect(encounterSystem.selectGarden(expected,place,economyToken(expected)).changed).toBe(true);
  expected.encounters.gardenFriends.attendees=[lead.id,otherBird.id];
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(initial+1);
  const switchTo=place==='mizukagami'?'mirror':choice==='look'?'listen':'look';
  await observation.locator(`[data-companion-observe="${switchTo}"]`).click();
  await expect(observation.locator(`[data-companion-observe="${switchTo}"]`)).toHaveAttribute('aria-pressed','true');
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(initial+1);
  if(single){
   await observation.locator(`[data-companion-water-follow="${otherBird.id}"]`).click();
   await expect(observation.locator(`[data-companion-water-follow="${otherBird.id}"]`)).toHaveAttribute('aria-pressed','true');
  }
  if(lead===explorer){
   await page.evaluate(()=>{window.failGuideReturn=true;});
   await goHome.click();
   await expect(page.locator('.game-panel-overlay[open] .game-overlay-message')).toContainText('保存できませんでした');
   await expect(names).toBeVisible();
   expect(await record(page)).toEqual(expected);
   expect(await writes()).toBe(initial+1);
  }
  travelTo(expected,'home');
  expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
  await goHome.click();
  await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
  await expect(names).toHaveCount(0);
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(initial+2);
  const open=page.locator('#game-open-bird');
  if(!single)await expect(open).toHaveText('つづき');
  await open.click();
  const continuation=sheet.locator('[data-pair-home]');
  if(single){
   await expect(continuation).toHaveCount(0);
   await expect(sheet.locator('[data-water-return]')).toHaveAttribute('data-water-return',otherBird.id);
  }else{
   await expect(continuation).toHaveAttribute('data-pair-home-choice',switchTo);
   const birds=continuation.locator('[data-pair-home-bird]');
   await expect(birds.first()).toHaveAttribute('data-pair-home-bird',lead.id);
   await expect(birds.last()).toHaveAttribute('data-pair-home-bird',otherBird.id);
   await expect(birds.first()).toContainText('番号 '+lead.id.slice(1));
   await expect(birds.last()).toContainText('番号 '+otherBird.id.slice(1));
   const leadPose=(place==='komorebi'?companionGardenReply(lead,switchTo):companionWaterReply(lead,switchTo))[0];
   const copy=continuation.getByRole('button',{name:'まねする'});
   const watch=continuation.getByRole('button',{name:'そっと みる'});
   const roles=continuation.locator('[data-pair-home-starter-choice]');
   if(place==='komorebi'){
    await expect(roles).toHaveCount(2);
    await expect(birds.last()).toHaveAttribute('data-pair-home-pose',companionGardenReply(otherBird,switchTo)[0]);
    await roles.last().click();
    await expect(continuation).toHaveAttribute('data-pair-home-starter',otherBird.id);
    await clickWhileWorldIsBeingChecked(page,copy);
    await expect(birds.first()).toHaveAttribute('data-pair-home-pose',companionGardenReply(otherBird,switchTo)[0]);
    await roles.first().click();
    await expect(continuation.locator('[data-pair-home-result]')).toHaveAttribute('data-pair-home-result','');
   }else await expect(roles).toHaveCount(0);
   await clickWhileWorldIsBeingChecked(page,copy);
   await expect(continuation.locator('[data-pair-home-result=copy]')).toBeFocused();
   await expect(birds.first()).toHaveAttribute('data-pair-home-pose',leadPose);
   await expect(birds.last()).toHaveAttribute('data-pair-home-pose',leadPose);
   await watch.click();
   await expect(continuation.locator('[data-pair-home-result=watch]')).toBeFocused();
   expect(await birds.last().getAttribute('data-pair-home-pose')).not.toBe(leadPose);
   for(const bird of await birds.all())await expect(bird).toBeInViewport({ratio:.98});
   await expect(copy).toBeEnabled();
  }
  expect(await record(page)).toEqual(expected);
  expect(await writes()).toBe(initial+2);
  await page.locator('#game-sheet-close').click();
  await expect(open).toHaveText('ふれあう');
 }
});

test('an open portrait resumes even when motion notifications are delayed',async({page})=>{
 const w=colorPlayWorld();w.paused=false;w.settings.motion=true;
 // The ordinary breathing portrait, not the voluntary gesture sprite, is under test.
 // A slow startup can reach the room's idle signal window before opening the sheet.
 // Keep the synthetic bird above care-warning levels but below the gesture threshold.
 w.birds[0].needs.food=59;
 expect(homeSignal(w,w.birds[0])).toBeNull();
 await page.addInitScript(()=>{
  const match=window.matchMedia.bind(window);
  window.matchMedia=value=>{
   const media=match(value);
   if(value==='(prefers-reduced-motion: reduce)'){
    const add=media.addEventListener.bind(media);
    media.addEventListener=(type,...args)=>{if(type!=='change')add(type,...args);};
   }
   return media;
  };
 });
 await page.emulateMedia({reducedMotion:'no-preference'});
 await start(page,w,320);await page.locator('#game-open-bird').click();
 const pet=page.locator('#game-care-pet'),plumage=pet.locator('.game-care-plumage');
 await expect(pet).toHaveAttribute('data-signal-pose','');
 await expect(pet).toHaveAttribute('data-care-life','on');
 await expect(plumage).toBeVisible();
 const before=await record(page);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(pet).toHaveAttribute('data-care-life','off');
 await expect(plumage).toBeHidden();
 await page.emulateMedia({reducedMotion:'no-preference'});
 await expect(pet).toHaveAttribute('data-care-life','on');
 await expect(plumage).toBeVisible();
 expect(await record(page)).toEqual(before);
});
