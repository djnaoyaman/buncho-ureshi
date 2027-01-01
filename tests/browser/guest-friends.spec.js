import {createLegacyEdWorld as createWorld} from '../fixtures/legacy-ed-world.js';
import assert from "node:assert/strict";
import {test,expect} from '@playwright/test';
import {validateWorld} from '../../src/engine.js';

const NOW=Date.UTC(2026,11,30);
test.use({actionTimeout:12000,hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce'});

// Playwright provides a private context per test. Never replace an existing save.
async function record(page,initial){
  return page.evaluate(w=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('buncho-ureshi-garden-v1',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('world');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction('world',w?'readwrite':'readonly');
      const table=tx.objectStore('world'),request=w?table.add(w,'current'):table.get('current');
      tx.oncomplete=()=>{db.close();resolve(request.result);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  }),initial);
}
async function ready(page){
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
}
async function tap(button){
  await expect(button).toBeVisible();
  await expect(button).toBeEnabled();
  // The carousel can remount after rotation. Resolve the current locator
  // through the browser's scroll, stability and hit checks without sending
  // input. Only the final tap below may activate this action.
  await button.tap({trial:true});
  await expect(button).toBeInViewport();
  const box=await button.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await button.tap();
}
async function checkGarden(page,card){
  const name=await page.locator('#finch-garden-title').innerText();
  expect(name.trim()).not.toBe('');
  await expect(card.locator('h4')).toContainText(name.trim());
  const exit=page.locator('.game-overlay-head [data-game-close-panel][data-home-icon]');
  await expect(exit).toBeVisible();
  await expect(exit).toHaveAccessibleName('おうちへ');
  const pane=page.locator('[data-guest-sheet]');
  await expect.poll(async()=>{
    const a=await pane.boundingBox(),b=await exit.boundingBox();
    return !!a&&!!b&&b.y>=0&&b.y+b.height<=a.y;
  }).toBe(true);
  await expect(page.locator('.finch-garden-dock')).toBeHidden();
  await expect(page.locator('[data-encounter-slot]')).toHaveCSS('display','none');
  await expect(card.locator('[data-guest-action=garden-return]')).toHaveText('友達のおうちを えらぶ');
}
async function openList(page){
  const list=page.locator('.game-friend-houses');
  if(!await list.isVisible()){
    const controls=page.locator('.game-scene-controls-toggle');
    if(await controls.getAttribute('aria-expanded')==='false')await controls.tap();
    await page.locator('.game-field-nav [data-game-panel=friends]').tap();
  }
  await expect(list.locator('[data-guest-house]')).toHaveCount(2);
  return list;
}
async function chooseHouse(page,key,action){
  const list=await openList(page),card=list.locator('[data-guest-house="'+key+'"]');
  await card.evaluate(el=>el.scrollIntoView({block:'center',inline:'center',behavior:'instant'}));
  const button=card.locator('[data-guest-destination="'+key+'"]');
  await expect(button).toHaveAttribute('data-guest-action',action);
  const portraits=card.locator('svg image');
  await expect(portraits).toHaveCount(key==='finches'?2:1);
  await portraits.evaluateAll(nodes=>Promise.all(nodes.map(async el=>{
    const image=new Image();image.src=el.getAttribute('href');await image.decode();
    if(!image.naturalWidth)throw new Error('Missing house portrait');
  })));
  await tap(button);
}
async function portraits(scene,actors){
  await expect(scene).toBeVisible();
  for(const actor of actors){
    const image=scene.locator('img[data-guest-actor="'+actor+'"]');
    await expect(image).toBeVisible();
    await image.evaluate(el=>el.decode());
    expect(await image.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
  }
  expect(await scene.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
}
const routes=[
  {key:'finches',garden:'komugi',actors:['kibi','awa'],cue:'little-song',choice:'play',first:'song-echo',next:'stalk-observation'},
  {key:'cockatiel',garden:'kazaguruma',actors:['edo-cockatiel'],cue:'windmill',choice:'watch',first:'windmill-observation',next:'whistle-echo'}
];
for(const [width,height] of [[320,568],[390,844]])test('guest friends: meet, be invited, visit both homes and return after reload '+width,async({page},info)=>{
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height});
  await page.addInitScript(now=>{
    Date.now=()=>now;Math.random=()=>.99;
    localStorage.setItem('buncho.music.v1','{"enabled":false}');
    localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  },NOW);
  const original=createWorld(NOW,42);
  original.settings.careSound=false;original.settings.motion=false;
  validateWorld(original);
  expect(original.birds[0].name).toBe('エド'); // same name, different bird and species
  await page.goto('');await record(page,original);await page.goto('game/');await ready(page);
  for(const {key,garden,actors,cue,choice,first,next} of routes){
    const outdoors=page.locator('[data-guest-garden="'+key+'"]');
    const visit=page.locator('[data-guest-visit="'+key+'"]');
    const bookmark=async()=>(await record(page)).guestFriendships?.homes[key][0];
    await chooseHouse(page,key,'meet');
    await portraits(outdoors,actors);
    await expect(page.locator(".game-scene-controls-toggle")).toBeHidden();
    expect((await record(page)).encounters.garden).toMatchObject({id:garden,open:true});
    await tap(outdoors.locator('[data-guest-action=meet][data-guest-cue="'+cue+'"]'));
    await expect.poll(bookmark).toMatchObject({birdId:'b1',meeting:{cueId:cue},invitation:null,visitCount:0});
    await tap(outdoors.locator('[data-guest-action=garden-play][data-guest-choice="'+choice+'"]'));
    await expect.poll(bookmark).toMatchObject({invitation:{cueId:cue,choice},visitCount:0});
    await portraits(outdoors,actors);
    await expect(page.locator(".game-scene-controls-toggle")).toBeHidden();
    const leave=outdoors.locator('[data-guest-action=garden-return]');
    await checkGarden(page,outdoors);
    await leave.scrollIntoViewIfNeeded();
    await page.screenshot({path:info.outputPath(key+'-invitation.png')});
    await tap(leave);
    await expect(outdoors).toBeHidden();
    await expect.poll(async()=>(await record(page)).encounters.garden.open).toBe(false);
    for(const [count,play,mode] of [[1,first,'together'],[2,next,'watch']]){
      await chooseHouse(page,key,'visit');
      await portraits(visit,actors);
      await expect.poll(async()=>(await record(page)).guestFriendships.active).toMatchObject({key,birdId:'b1',visitNo:count});
      await tap(visit.locator('[data-guest-action=home-play][data-guest-play="'+play+'"][data-guest-choice="'+mode+'"]'));
      await expect.poll(bookmark).toMatchObject({visitCount:count,lastVisit:{visitNo:count,playId:play,choice:mode,companionIds:['b1']}});
      if(count===1){
        const saved=await bookmark();
        await page.reload({waitUntil:'domcontentloaded'});await ready(page);
        await portraits(visit,actors);
        expect(await bookmark()).toEqual(saved);
        await expect(visit.locator('[data-guest-action=home-play]:enabled')).toHaveCount(0);
        await page.screenshot({path:info.outputPath(key+'-visit.png')});
      }
      await tap(visit.locator('[data-guest-action=return]'));
      await expect(visit).toBeHidden();
      await expect.poll(async()=>(await record(page)).guestFriendships.active).toBeNull();
    }
  }
  await page.reload({waitUntil:'domcontentloaded'});await ready(page);
  const list=await openList(page);
  await expect(list.locator('[data-guest-destination][data-guest-action=visit]')).toHaveCount(2);
  const saved=await record(page);validateWorld(saved);
  expect(saved.worldId).toBe(original.worldId);
  expect(saved.birds.map(b=>[b.id,b.name])).toEqual(original.birds.map(b=>[b.id,b.name]));
  expect(saved.economy.gold).toBe(original.economy.gold);
  expect(saved.field).toMatchObject({place:'home',hostId:null});
  for(const {key,next} of routes)expect(saved.guestFriendships.homes[key][0]).toMatchObject({visitCount:2,lastVisit:{playId:next}});
  await page.locator('[data-game-close-panel]:visible').first().tap();
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.tap();
  await page.locator('#game-nav-open').tap();
  await page.locator('#game-menu-diary').tap();
  const memories=page.locator('[data-guest-visit-diary="all"]');
  await expect(memories.locator('[data-guest-diary-memory]')).toHaveCount(2);
  await expect(memories).toContainText('オカメインコ');
  await expect(memories).toContainText('文鳥');
  await expect(memories).toContainText('十姉妹');
  for(const id of routes.flatMap(r=>r.actors)){
    const img=memories.locator('img[data-guest-diary-art="'+id+'"]');
    await img.scrollIntoViewIfNeeded();
    await expect(img).toBeVisible();
    await expect.poll(()=>img.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
    const rect=await img.boundingBox();
    expect(rect.width).toBeLessThanOrEqual(56);
    expect(rect.height).toBeLessThanOrEqual(67);
    expect(rect.width).toBeGreaterThanOrEqual(44);
  }
  await page.screenshot({path:info.outputPath('memories.png')});
  await page.locator('[data-game-close-panel]:visible').first().tap();
  if(await controls.getAttribute('aria-expanded')==='false')await controls.tap();
  await page.locator('#game-open-bird').tap();
  await page.locator('[data-game-panel="profile"]:visible').first().tap();
  await page.locator('[data-diary-bird="b1"][data-game-panel="diary"]').tap();
  const personal=page.locator('[data-guest-visit-diary="b1"]');
  await expect(personal.locator('[data-guest-diary-memory]')).toHaveCount(2);
  await expect(personal).toContainText('オカメインコ');
  await expect(personal).toContainText('文鳥');
  await personal.locator('[data-guest-diary-memory]').first().scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('personal.png')});
  const after=await record(page);
  expect(after.guestFriendships).toEqual(saved.guestFriendships);
  expect(after.journal).toEqual(saved.journal);
  await page.locator('[data-game-close-panel]:visible').first().tap();
  await chooseHouse(page,'finches','visit');
  const returning=page.locator('[data-guest-visit="finches"]');
  await expect(returning).toContainText('麦のほ');
  await tap(returning.locator('[data-guest-action=return]'));
  await expect.poll(async()=>(await record(page)).guestFriendships.active).toBeNull();
  const latest=await record(page);
  expect(latest.guestFriendships.homes.finches[0].lastVisit).toEqual(saved.guestFriendships.homes.finches[0].lastVisit);

  expect(errors).toEqual([]);
});

for(const [width,height] of [[308,568],[320,568],[390,844]])test('missing guest art, rotation and safe return '+width,async({page},info)=>{
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height});
  await page.addInitScript(now=>{
    Date.now=()=>now;Math.random=()=>.99;
    localStorage.setItem('buncho.music.v1','{"enabled":false}');
    localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  },NOW);
  const original=createWorld(NOW,42);
  original.settings.careSound=false;original.settings.motion=false;
  validateWorld(original);
  expect(original.birds[0].name).toBe('エド'); // same name, different bird and species
  await page.goto('');await record(page,original);await page.goto('game/');await ready(page);

  let failures=0;
  await page.route('**/game-art/guest-friends/**',route=>{
    failures++;return route.fulfill({status:404,body:''});
  });
  for(const {key,actors,cue,choice,first} of routes){
    async function enter(action){
      const card=(await openList(page)).locator('[data-guest-house="'+key+'"]');
      await card.evaluate(el=>el.scrollIntoView({block:'center',inline:'center',behavior:'instant'}));
      await tap(card.locator('[data-guest-destination="'+key+'"][data-guest-action="'+action+'"]'));
    }
    const garden=page.locator('[data-guest-garden="'+key+'"]');
    const home=page.locator('[data-guest-visit="'+key+'"]');
    const labels=async scene=>{
      for(const id of actors){
        const label=scene.locator('[data-guest-label="'+id+'"]');
        await expect(label).toBeVisible();
        await expect(label).toHaveText(({kibi:'きび',awa:'あわ','edo-cockatiel':'エド'})[id]);
      }
    };
    await enter('meet');
    await labels(garden);
    await tap(garden.locator('[data-guest-cue="'+cue+'"]'));
    await tap(garden.locator('[data-guest-action=garden-play][data-guest-choice="'+choice+'"]'));
    await expect(garden.locator('[data-guest-action=garden-return]')).toBeVisible();
    await checkGarden(page,garden);
    const invited=(await record(page)).guestFriendships;
    await page.setViewportSize({width:height,height:width});
    const notice=page.locator('dialog.game-environment-notice[data-reason=orientation]');
    if(info.project.name==='chrome'){
      // Supported devices suspend the interaction in landscape; never force a tap behind the dialog.
      await expect(notice).toBeVisible();
      await expect(notice).toContainText('端末を縦に戻してください');
      await page.screenshot({path:info.outputPath(key+'-orientation.png')});
      await page.setViewportSize({width,height});
      await expect(notice).toBeHidden();
    }
    await labels(garden);
    expect((await record(page)).guestFriendships).toEqual(invited);
    const leave=garden.locator('[data-guest-action=garden-return]');
    await leave.scrollIntoViewIfNeeded();
    await page.screenshot({path:info.outputPath(key+'-rotated.png')});
    await tap(leave);
    await expect(garden).toBeHidden();
    await page.setViewportSize({width,height});
    for(let i=0;i<2;i++){
      await enter('visit');
      await labels(home);
      await tap(home.locator('[data-guest-action=home-play][data-guest-play="'+first+'"][data-guest-choice=watch]'));
      await expect.poll(async()=>(await record(page)).guestFriendships.homes[key][0].lastVisit?.visitNo).toBe(i+1);
      await labels(home);
      await page.screenshot({path:info.outputPath(key+'-missing-'+i+'.png')});
      await tap(home.locator('[data-guest-action=return]'));
      await expect(home).toBeHidden();
      await expect.poll(async()=>(await record(page)).guestFriendships.active).toBeNull();
    }
  }
  expect(failures).toBeGreaterThan(0);
  const saved=await record(page);validateWorld(saved);
  expect(saved.birds.map(b=>[b.id,b.name])).toEqual(original.birds.map(b=>[b.id,b.name]));
  expect(saved.economy.gold).toBe(original.economy.gold);
  expect(errors).toEqual([]);
});

import {economyToken,bumpRevision} from '../../src/engine.js';
import {lifeStatus} from '../../src/life-care.js';
import {encounterSystem} from '../../src/encounters.js';
import {GUEST_HOMES} from '../../src/guest-friend-story-data.js';
import {initialGuestFriendships,guestStoryTransition} from '../../src/guest-friend-story.js';

const view=panel=>({panel,selected:'b1',view:1,now:NOW,busy:false,pendingReturn:false,crowPending:false});
function action(w,key,name,payload={}){
 const s=w.guestFriendships??initialGuestFriendships(w);
 const ui=view(({meet:'outdoors','garden-play':'outdoors','start-visit':'friends'})[name]||'friend-visit');
 const token={...economyToken(w),seq:s.seq,view:ui.view,key,birdId:ui.selected,action:name,
  visitNo:s.active?.visitNo,gardenVisit:w.encounters.garden.visits[GUEST_HOMES[key].gardenId],...payload};
 return fresh=>{
  const next=guestStoryTransition(fresh,fresh.guestFriendships??initialGuestFriendships(fresh),token,ui);
  if(next.changed){fresh.guestFriendships=next.state;bumpRevision(fresh);}
  return fresh;
 };
}
function enter(w,key){
 assert.equal(encounterSystem.enterGarden(w,economyToken(w),'b1').changed,true);
 const target=GUEST_HOMES[key].gardenId;
 if(w.encounters.garden.id!==target)assert.equal(encounterSystem.selectGarden(w,target,economyToken(w)).changed,true);
 return w;
}
function leave(w){
 assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
 return w;
}

for(const {key,cue} of routes)test('a sick bird may always leave '+key,async({page},info)=>{
  const width=320,height=568;
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height});
  await page.addInitScript(now=>{
    Date.now=()=>now;Math.random=()=>.99;
    localStorage.setItem('buncho.music.v1','{"enabled":false}');
    localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  },NOW);
  const original=createWorld(NOW,42);
  original.settings.careSound=false;original.settings.motion=false;
  validateWorld(original);
  expect(original.birds[0].name).toBe('エド'); // same name, different bird and species

  enter(original,key);
  action(original,key,'meet',{cueId:cue})(original);
  action(original,key,'garden-play',{cueId:cue,choice:'watch'})(original);
  leave(original);
  action(original,key,'start-visit')(original);
  expect(original.guestFriendships.active.key).toBe(key);
  lifeStatus(original,'b1').condition={kind:'respiratory',sinceAt:NOW,deadlineAt:NOW+86400000};
  validateWorld(original);
  await page.goto('');await record(page,original);await page.goto('game/');await ready(page);
  const visit=page.locator('[data-guest-visit="'+key+'"]');
  await expect(visit).toHaveAttribute('data-guest-stage','return-required');
  await expect(visit.locator('[data-guest-action=home-play]')).toHaveCount(0);
  await page.screenshot({path:info.outputPath('return-required.png')});
  await tap(visit.locator('[data-guest-action=return]'));
  await expect.poll(async()=>(await record(page)).guestFriendships.active).toBeNull();
  const after=await record(page);validateWorld(after);
  expect(after.guestFriendships.homes).toEqual(original.guestFriendships.homes);
  expect(lifeStatus(after,'b1').condition).toEqual(lifeStatus(original,'b1').condition);
  expect(errors).toEqual([]);
});

for(const [width,height] of [[320,568],[390,844]])test('the bottom garden control leaves the meeting intact '+width,async({page},info)=>{
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height});
  await page.addInitScript(now=>{
    Date.now=()=>now;Math.random=()=>.99;
    localStorage.setItem('buncho.music.v1','{"enabled":false}');
    localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  },NOW);
  const original=createWorld(NOW,42);
  original.settings.careSound=false;original.settings.motion=false;
  validateWorld(original);
  expect(original.birds[0].name).toBe('エド'); // same name, different bird and species
  await page.goto('');await record(page,original);await page.goto('game/');await ready(page);

  await chooseHouse(page,'finches','meet');
  const garden=page.locator('[data-guest-garden=finches]');
  await tap(garden.locator('[data-guest-cue=little-song]'));
  const folded=page.locator('[data-guest-action=fold]');
  await expect(garden.locator('[data-guest-action=garden-play]')).toHaveCount(3);
  const before=await record(page);
  await folded.scrollIntoViewIfNeeded();
  await expect(page.locator('.game-scene-controls-toggle')).toBeHidden();
  await page.screenshot({path:info.outputPath('garden-fold.png')});
  await tap(folded);
  await expect(page.locator('[data-guest-sheet]')).toHaveCount(0);
  const read=await record(page);
  expect(read.encounters.garden.open).toBe(true);
  expect(read.guestFriendships).toEqual(before.guestFriendships);
  expect(read.guestFriendships.homes.finches[0].invitation).toBeNull();
  const observe=page.locator('[data-garden-details=observe]');
  await expect(observe).toBeVisible();
  if(!await observe.evaluate(e=>e.open))await observe.locator(':scope > summary').tap();
  await tap(observe.locator('[data-guest-action=approach]'));
  await expect(garden.locator('[data-guest-action=garden-play]')).toHaveCount(3);
  expect((await record(page)).guestFriendships).toEqual(before.guestFriendships);
  await page.locator('.game-overlay-head [data-game-close-panel][data-home-icon]').tap();
  await expect.poll(async()=>(await record(page)).encounters.garden.open).toBe(false);
  expect((await record(page)).guestFriendships).toEqual(before.guestFriendships);
  expect(errors).toEqual([]);
});

for(const {key,cue,first,next} of routes)test('reunion can follow a new topic and keep the old invitation '+key,async({page},info)=>{
  const width=320,height=568;
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height});
  await page.addInitScript(now=>{
    Date.now=()=>now;Math.random=()=>.99;
    localStorage.setItem('buncho.music.v1','{"enabled":false}');
    localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  },NOW);
  const original=createWorld(NOW,42);
  original.settings.careSound=false;original.settings.motion=false;
  validateWorld(original);
  expect(original.birds[0].name).toBe('エド'); // same name, different bird and species

  enter(original,key);
  action(original,key,'meet',{cueId:cue})(original);
  action(original,key,'garden-play',{cueId:cue,choice:'play'})(original);
  leave(original);
  action(original,key,'start-visit')(original);
  action(original,key,'home-play',{playId:first,choice:'together'})(original);
  action(original,key,'return')(original);
  const before=structuredClone(original.guestFriendships.homes[key][0]);
  expect(before.lastVisit.playId).toBe(first);
  enter(original,key);validateWorld(original);
  await page.goto('');await record(page,original);await page.goto('game/');await ready(page);
  await page.locator('.game-scene-controls-toggle').click();
  await page.locator('.game-field-nav [data-game-panel=outdoors]').click();
  const observe=page.locator('[data-garden-details=observe]');
  await observe.locator(':scope > summary').tap();
  await tap(observe.locator('[data-guest-action=approach]'));
  const other=GUEST_HOMES[key].cues.find(c=>c.playId===next);
  const panel=page.locator('[data-guest-garden="'+key+'"]');
  await expect(panel.locator('[data-guest-action=garden-play]')).toHaveCount(4);
  const follow=panel.locator('[data-guest-choice=watch][data-guest-cue="'+other.id+'"]');
  await follow.scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath(key+'-reunion.png')});
  await tap(follow);
  await checkGarden(page,panel);
  const current=async()=>(await record(page)).guestFriendships.homes[key][0];
  await expect.poll(current).toMatchObject({lastGarden:{cueId:other.id,choice:'watch',speakerId:other.speakerId}});
  const after=await current();
  expect(after.invitation).toEqual(before.invitation);
  expect(after.meeting).toEqual(before.meeting);
  expect(after.lastVisit).toEqual(before.lastVisit);
  await tap(panel.locator('[data-guest-action=garden-return]'));
  await expect(page.locator('.game-friend-houses')).toBeVisible();
  await page.reload();await ready(page);
  expect(await current()).toEqual(after);
  expect(errors).toEqual([]);
});

import {createBird,advanceTicks} from '../../src/engine.js';
import {guestToken,commitGuestChoice} from '../../src/guest-journey.js';
import {serializeWorld,parseSave} from '../../src/engine.js';
const roundtrip=w=>parseSave(serializeWorld(w)),NAME='エド';
function fullVisit(w,id,key,topic,choice){
 let ui={panel:'friends',selected:id,view:1,now:NOW,busy:false,crowPending:false,pendingReturn:false};
 w=roundtrip(w);
 function act(action,extra={}){
   const token=guestToken(w,ui,{dataset:{guestKey:key,guestAction:action,...extra}});
   const result=commitGuestChoice(w,token,ui);
   assert.ok(result,`${id}/${key}/${action}`);
   w=roundtrip(result.world);ui.view++;
 }
 const h=GUEST_HOMES[key],cue=h.cues[topic];
 act('meet',{guestDestination:key});ui.panel='outdoors';
 act('meet',{guestCue:cue.id});
 act('garden-play',{guestCue:cue.id,guestChoice:'watch'});
 assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
 w=roundtrip(w);ui.panel='friends';ui.view++;
 act('visit',{guestDestination:key});ui.panel='friend-visit';
 act('home-play',{guestPlay:h.plays[topic].id,guestChoice:choice});
 act('return');
 return w;
}
// 3 same-name adult residents, real visits to both homes. Older b1 visit
// sorts below the first four entries, although b1 also appears in the top four.
function longHistory(){
 let w=createWorld(NOW,41),b2=createBird(w,{home:'resident',name:NAME,sex:'male'}),
 b3=createBird(w,{home:'resident',name:NAME,sex:'female'});
 validateWorld(w);assert.equal(b2.id,'b2');assert.equal(b3.id,'b3');
 w=fullVisit(w,'b1','finches',0,'watch');
 advanceTicks(w,1,NOW);validateWorld(w);
 w=fullVisit(w,'b1','cockatiel',0,'together');
 w=fullVisit(w,b2.id,'finches',1,'watch');
 w=fullVisit(w,b2.id,'cockatiel',1,'watch');
 w=fullVisit(w,b3.id,'finches',0,'together');
 w=fullVisit(w,b3.id,'cockatiel',1,'together');
 return w;
}

test('diary folds six memories by number even when three residents share the same name',async({page},info)=>{
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho.music.v1','{"enabled":false}');},NOW);
  const w=longHistory();
  w.settings.motion=false;w.settings.careSound=false;
  validateWorld(w);
  await page.goto('');await record(page,w);await page.goto('game/');await ready(page);
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.tap();
  await page.locator('#game-nav-open').tap();
  await page.locator('#game-menu-diary').tap();
  const section=page.locator('[data-guest-visit-diary="all"]');
  const more=section.locator('details[data-game-details=guest-diary-rest]');
  const entries=section.locator('[data-guest-diary-memory]');
  const shown=section.locator('[data-guest-diary-memory]:visible');
  await expect(entries).toHaveCount(6);
  await expect(shown).toHaveCount(4);
  await expect(more.locator('summary')).toHaveText('つづきの きろくも みる');
  for(const count of [6,4,6]){
    await more.locator('summary').tap();
    await expect(shown).toHaveCount(count);
  }
  for(const n of [1,2,3])await expect(entries.filter({hasText:'文鳥・番号 '+n})).toHaveCount(2);
  await entries.last().scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('six-memories.png')});
  expect((await record(page)).guestFriendships).toEqual(w.guestFriendships);
  expect(errors).toEqual([]);
});

