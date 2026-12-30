import {test,expect} from '@playwright/test';
import {createWorld,validateWorld} from '../../src/engine.js';

const NOW=Date.UTC(2026,11,30);
test.use({hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce'});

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
  await button.scrollIntoViewIfNeeded();
  const box=await button.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await button.tap();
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
    expect((await record(page)).encounters.garden).toMatchObject({id:garden,open:true});
    await tap(outdoors.locator('[data-guest-action=meet][data-guest-cue="'+cue+'"]'));
    await expect.poll(bookmark).toMatchObject({birdId:'b1',meeting:{cueId:cue},invitation:null,visitCount:0});
    await tap(outdoors.locator('[data-guest-action=garden-play][data-guest-choice="'+choice+'"]'));
    await expect.poll(bookmark).toMatchObject({invitation:{cueId:cue,choice},visitCount:0});
    await portraits(outdoors,actors);
    const leave=outdoors.locator('[data-guest-action=garden-return]');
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
  expect(errors).toEqual([]);
});
