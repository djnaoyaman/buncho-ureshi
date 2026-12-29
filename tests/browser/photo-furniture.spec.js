import {test,expect} from '@playwright/test';
import {createWorld,validateWorld} from '../../src/engine.js';
const NOW=Date.UTC(2026,11,18);
test.use({hasTouch:true,isMobile:true,deviceScaleFactor:1});
async function record(page,world){return page.evaluate(w=>new Promise((resolve,reject)=>{
 const open=indexedDB.open('buncho-ureshi-garden-v1',1);
 open.onupgradeneeded=()=>open.result.createObjectStore('world');open.onerror=()=>reject(open.error);
 open.onsuccess=()=>{const db=open.result,tx=db.transaction('world',w?'readwrite':'readonly'),q=w?tx.objectStore('world').put(w,'current'):tx.objectStore('world').get('current');tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=()=>reject(tx.error);};
}),world);}
async function openRoom(page,width,height,quiet=false){
 await page.setViewportSize({width,height});
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 const w=createWorld(NOW);w.paused=true;w.settings.motion=false;
 w.birds[0].needs.energy=80;w.birds[0].preference='探検';w.birds[0].personality={curiosity:75,sociability:65,caution:quiet?91:20};
 validateWorld(w);await page.goto('');await record(page,w);await page.goto('game/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 return await record(page);
}
async function decor(page){
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
}
async function decoded(page,locator,filename){
 const img=locator.locator('image').first();
 await expect(img).toHaveAttribute('href',new RegExp(filename+'$'));
 await expect(img).toHaveAttribute('data-photo-image','ready');
 await expect(img.locator('..').locator('[data-photo-fallback]')).toHaveAttribute('display','none');
 return await img.evaluate(async el=>{
 const response=await fetch(el.getAttribute('href'));const bitmap=await createImageBitmap(await response.blob());const dims=[bitmap.width,bitmap.height];bitmap.close();return dims;
 });
}
for(const [width,height,quiet] of [[320,568,true],[390,844,false]])test('photo-real bell makes identical room and visible choices, exact world '+width,async({page},info)=>{
 const before=await openRoom(page,width,height,quiet);
 const toy=page.locator('.game-room [data-equipped-item="toy-mint-cozy"] [data-photo-furniture]');
 const swing=page.locator('.game-room [data-equipped-item="swing-mint-cozy"] [data-photo-furniture]');
 await expect(toy).toHaveCount(1);await expect(swing).toHaveCount(1);
 expect(await decoded(page,toy,'bell-toy-v2.webp')).toEqual([161,512]);
 expect(await decoded(page,swing,'arch-swing-v2.webp')).toEqual([465,512]);
 await page.screenshot({path:info.outputPath('room.png')});
 await decor(page);await page.locator('[data-decor-slot=toy]').tap();
 const item=page.locator('[data-decor-preview=toy-mint-cozy]');await expect(item.locator('[data-photo-furniture]')).toHaveCount(1);
 await item.tap();const preview=page.locator('[data-preview-item=toy-mint-cozy] .game-preview-room [data-equipped-item=toy-mint-cozy] [data-photo-furniture]');
 await expect(preview).toHaveCount(1);
 await expect(preview).toBeVisible();await decoded(page,preview,'bell-toy-v2.webp');
 await preview.evaluate(el=>el.closest('.game-home-preview-viewport').scrollIntoView({block:'center',behavior:'instant'}));await page.screenshot({path:info.outputPath('catalog.png')});
 await page.locator('[data-game-close-panel]').tap();await page.locator('.game-room-bird').tap();
 const game=page.locator('[data-tap-toy=toy-mint-cozy]'),ball=game.locator('[data-tap-spot="0"]'),bell=game.locator('[data-tap-spot="1"]');
 await expect(ball).toHaveAccessibleName(/木の玉/);await expect(bell).toHaveAccessibleName(/ベル/);
 await expect(ball).toContainText('木の玉');await expect(bell).toContainText('ベル');
 await expect(quiet?bell:ball).toContainText('コツン！');
 await expect(quiet?ball:bell).not.toContainText('コツン！');
 await decoded(page,ball,'bell-wood-ball-v2.webp');await decoded(page,bell,'bell-metal-v2.webp');
 for(const spot of [ball,bell]){await expect(spot).toBeInViewport({ratio:.95});const b=await spot.boundingBox();expect(Math.min(b.width,b.height)).toBeGreaterThanOrEqual(44);}
 await page.screenshot({path:info.outputPath('choice.png')});
 await (quiet?ball:bell).tap();await expect(game).toHaveAttribute('data-tap-seat','1');
 await expect(game).toContainText(quiet?'こてん':'ぴょん');expect(await record(page)).toEqual(before);
 await page.screenshot({path:info.outputPath('reaction.png')});
});
test('v1 photo retains old bell and swing, new v6 photo remembers both objects and realistic paper',async({page},info)=>{
 const before=await openRoom(page,390,844);
 const b=before.birds[0],key=JSON.stringify([before.worldId,b.id,b.bornTick]);
 const old={bird:key,stage:'juvenile',color:b.color,pose:'right',action:null,tick:before.tick,gap:null,finishVersion:1,...Object.fromEntries(['perch','toy','paper','swing'].map(s=>[s,before.decor.equipped[s]]))};
 const op=async(stage,write)=>page.evaluate(({key,old,stage,write})=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('buncho-room-photos-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('branch');req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('branch',write?'readwrite':'readonly'),store=tx.objectStore('branch');const q=write?store.add(old,key+'/'+stage):store.get(key+'/'+stage);
  tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=tx.onabort=()=>reject(tx.error);};
 }),{key,old,stage,write});
 await op('juvenile',true);await decor(page);
 const act=k=>page.locator('[data-branch-photo='+k+']'),shot=page.locator('[data-photo-frame]');
 await act('open').tap();await expect(shot.locator('[data-natural-wood]')).toHaveCount(1);await expect(shot.locator('[data-photo-furniture]')).toHaveCount(0);
 const original=await shot.innerHTML();await page.screenshot({path:info.outputPath('v1.png')});
 await act('now').tap();await expect(shot.locator('[data-photo-furniture]')).toHaveCount(3);
 await expect(shot.locator('[data-photo-furniture=v2]')).toHaveCount(2);
 const paper=shot.locator('[data-photo-furniture=v6] image[href$="starter-paper-v6.webp"]');
 await expect(paper).toHaveCount(1);await expect(paper).toHaveAttribute('data-photo-image','ready');
 await act('keep').tap();await expect.poll(async()=> (await op('adult',false))?.finishVersion).toBe(6);
 await page.screenshot({path:info.outputPath('v6.png')});
 await act('juvenile').tap();expect(await shot.innerHTML()).toBe(original);expect(await op('juvenile',false)).toEqual(old);expect(await record(page)).toEqual(before);
});

const assetPattern=/\/game-art\/furniture\/(?:bell-toy|bell-wood-ball|bell-metal|arch-swing)-v2\.webp$/;
async function assertFallback(parent,filename,mode='failed'){
 const image=parent.locator('image[data-photo-image]').first();
 await expect(image).toHaveAttribute('href',new RegExp(filename+'$'));
 await expect(image).toHaveAttribute('data-photo-image',mode);
 await expect(image).toHaveAttribute('visibility','hidden');
 const fallback=image.locator('..').locator('[data-photo-fallback]');
 await expect(fallback).toBeVisible();
 expect(await fallback.evaluate(el=>el.getBBox().width)).toBeGreaterThan(20);
}
for(const [mode,quiet,width,height] of [['404',true,320,568],['corrupt',false,390,844]]){
 test('all four images '+mode+' still support same furniture and bird response',async({page})=>{
  const missed=new Set();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(assetPattern,route=>{
   missed.add(route.request().url().split('/').pop());
   return route.fulfill({status:mode==='404'?404:200,contentType:'image/webp',body:'not a picture'});
  });
  const before=await openRoom(page,width,height,quiet);
  await assertFallback(page.locator('.game-room [data-equipped-item="toy-mint-cozy"]'),'bell-toy-v2.webp');
  await assertFallback(page.locator('.game-room [data-equipped-item="swing-mint-cozy"]'),'arch-swing-v2.webp');
  await decor(page);await page.locator('[data-decor-slot=toy]').tap();
  const item=page.locator('[data-decor-preview=toy-mint-cozy]');await assertFallback(item,'bell-toy-v2.webp');
  await item.tap();await assertFallback(page.locator('[data-preview-item=toy-mint-cozy] .game-preview-room [data-equipped-item=toy-mint-cozy]'),'bell-toy-v2.webp');
  await page.locator('[data-game-close-panel]').tap();await decor(page);
  await page.locator('[data-branch-photo=open]').tap();
  const shot=page.locator('[data-photo-frame]');
  await assertFallback(shot.locator('[data-photo-piece=toy-mint-cozy]'),'bell-toy-v2.webp');
  await assertFallback(shot.locator('[data-photo-piece=swing-mint-cozy]'),'arch-swing-v2.webp');
  await page.locator('[data-game-close-panel]').tap();await page.locator('.game-room-bird').tap();
  const game=page.locator('[data-tap-toy=toy-mint-cozy]'),ball=game.locator('[data-tap-spot="0"]'),bell=game.locator('[data-tap-spot="1"]');
  await assertFallback(ball,'bell-wood-ball-v2.webp');await assertFallback(bell,'bell-metal-v2.webp');
  await expect(ball.locator('[data-photo-fallback] circle')).toHaveCount(1);
  await expect(quiet?bell:ball).toContainText('コツン！');
  await expect(quiet?ball:bell).not.toContainText('コツン！');
  for(const spot of [ball,bell]){
   await expect(spot).toBeInViewport({ratio:.95});
   const bounds=await spot.boundingBox();expect(Math.min(bounds.width,bounds.height)).toBeGreaterThanOrEqual(44);
  }
  await (quiet?ball:bell).tap();await expect(game).toHaveAttribute('data-tap-seat','1');await expect(game).toContainText(quiet?'こてん':'ぴょん');
  expect(await record(page)).toEqual(before);
  expect(missed.size).toBe(4);expect(errors).toEqual([]);
 });
}

test('while images are delayed, original shapes remain visible and no user focus is stolen',async({page})=>{
 let release;const gate=new Promise(resolve=>release=resolve);
 await page.route(assetPattern,async route=>{await gate;await route.continue();});
 try{
  const before=await openRoom(page,390,844);
  const toy=page.locator('.game-room [data-equipped-item="toy-mint-cozy"]');
  await assertFallback(toy,'bell-toy-v2.webp','pending');
  await page.locator('.game-room-bird').tap();
  const game=page.locator('[data-tap-toy=toy-mint-cozy]'),ball=game.locator('[data-tap-spot="0"]');
  await assertFallback(ball,'bell-wood-ball-v2.webp','pending');
  await ball.focus();await expect(ball).toBeFocused();
  release();
  await expect(ball.locator('image')).toHaveAttribute('data-photo-image','ready');
  await expect(ball.locator('[data-photo-fallback]')).toHaveAttribute('display','none');
  await expect(ball).toBeFocused();
  expect(await record(page)).toEqual(before);
 }finally{release();}
});
