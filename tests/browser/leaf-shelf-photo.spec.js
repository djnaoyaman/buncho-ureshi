import {test,expect} from '@playwright/test';
import {createWorld,bumpRevision,validateWorld} from '../../src/engine.js';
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
function furnished(before,...ids){
 const w=structuredClone(before);
 for(const id of ids){
  const [slot,color,tier]=id.split('-');
  if(!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot,color,tier});
  w.decor.equipped[slot]=id;
 }
 bumpRevision(w);validateWorld(w);return w;
}
async function assertFallback(parent,filename,mode='failed'){
 const image=parent.locator('image[data-photo-image]').first();
 await expect(image).toHaveAttribute('href',new RegExp(filename+'$'));
 await expect(image).toHaveAttribute('data-photo-image',mode);
 await expect(image).toHaveAttribute('visibility','hidden');
 const fallback=image.locator('..').locator('[data-photo-fallback]');
 await expect(fallback).toBeVisible();
 expect(await fallback.evaluate(el=>el.getBBox().width)).toBeGreaterThan(20);
}

for(const [mode,width,height,quiet] of [['normal',320,568,true],['normal',390,844,false],['404',320,568,true],['corrupt',390,844,false]])test('leaf shelf '+mode+' '+width,async({page},info)=>{
 const missed=new Set(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 if(mode!=='normal')await page.route(/\/game-art\/furniture\/(?:leaf-mobile|rest-shelf|leaf-green|leaf-gold)-v3\.webp$/,route=>{
  missed.add(route.request().url().split('/').pop());return route.fulfill({status:mode==='404'?404:200,contentType:'image/webp',body:'not a picture'});
 });
 const before=await openRoom(page,width,height,quiet);expect(before.economy.gold).toBe(0);
 const check=async(locator,filename,dims)=>mode==='normal'?expect(await decoded(page,locator,filename)).toEqual(dims):assertFallback(locator,filename);
 await decor(page);
 const pick=k=>page.locator('[data-room-try='+k+']').tap(),status=page.locator('[data-room-play] [role=status]'),scene=page.locator('[data-room-scene]');
 await pick('leaf');await page.locator('[data-leaf-gap=near]').tap();
 await expect(status).toHaveText(quiet?'ひと足 さがって ちらっ。':'木のはの となりで こてん。');
 await check(scene.locator('[data-photo-furniture=v3]'),'leaf-mobile-v3.webp',[205,512]);
 await page.locator('[data-leaf-gap=far]').tap();
 await expect(status).toHaveText(quiet?'ここから 木のはを じーっ。':'くるっ。木のはの ほうへ！');
 expect(await record(page)).toEqual(before);
 await page.locator('[data-room-undo]').tap();await pick('leaf');await pick('both');
 await expect(status).toHaveText(quiet?'ぺたん。ここで まんまる。':'木のはの そばへ ぴょん！');
 await expect(page.locator('[data-room-pose]')).toHaveAttribute('data-room-pose',quiet?'rest':'tilt');
 const piece=name=>scene.locator('[data-photo-furniture=v3]').filter({has:page.locator('image[href$="'+name+'"]')});
 await check(piece('rest-shelf-v3.webp'),'rest-shelf-v3.webp',[512,200]);
 await check(piece('leaf-mobile-v3.webp'),'leaf-mobile-v3.webp',[205,512]);
 expect(await record(page)).toEqual(before);
 await page.screenshot({path:info.outputPath('trial.png')});
 await page.locator('[data-room-place]').tap();
 const expected=furnished(before,'perch-lavender-cozy','toy-peach-cozy');await expect.poll(()=>record(page)).toEqual(expected);
 await page.locator('[data-game-close-panel]').tap();await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await check(page.locator('.game-room [data-equipped-item=perch-lavender-cozy]'),'rest-shelf-v3.webp',[512,200]);
 await check(page.locator('.game-room [data-equipped-item=toy-peach-cozy]'),'leaf-mobile-v3.webp',[205,512]);
 await page.screenshot({path:info.outputPath('home.png')});
 await page.locator('.game-room-bird').tap();
 const game=page.locator('[data-tap-toy=toy-peach-cozy]'),green=game.locator('[data-tap-spot="0"]'),gold=game.locator('[data-tap-spot="1"]');
 await expect(green).toHaveAccessibleName(/みどりの葉/);await expect(gold).toHaveAccessibleName(/きいろの葉/);
 await expect(quiet?gold:green).toContainText('コツン！');await expect(quiet?green:gold).not.toContainText('コツン！');
 await check(green,'leaf-green-v3.webp',[127,198]);await check(gold,'leaf-gold-v3.webp',[133,198]);
 await page.screenshot({path:info.outputPath('call.png')});
 for(const spot of [green,gold]){await expect(spot).toBeInViewport({ratio:.95});const rect=await spot.boundingBox();expect(Math.min(rect.width,rect.height)).toBeGreaterThanOrEqual(44);}
 await (quiet?green:gold).tap();await expect(game).toHaveAttribute('data-tap-phase','reply');await expect(game).toContainText(quiet?'こてん':'ぴょん');
 expect(await record(page)).toEqual(expected);expect(errors).toEqual([]);
 if(mode!=='normal')expect(missed.size).toBe(4);
});
test('v2 photo retains old leaf and shelf, v4 saves the updated finish',async({page},info)=>{
 const original=await openRoom(page,390,844),before=furnished(original,'perch-lavender-cozy','toy-peach-cozy');
 await record(page,before);await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const b=before.birds[0],key=JSON.stringify([before.worldId,b.id,b.bornTick]);
 const old={bird:key,stage:'juvenile',color:b.color,pose:'right',action:null,tick:before.tick,gap:null,finishVersion:2,...Object.fromEntries(['perch','toy','paper','swing'].map(s=>[s,before.decor.equipped[s]]))};
 const op=async(stage,write)=>page.evaluate(({key,old,stage,write})=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('buncho-room-photos-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('branch');req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('branch',write?'readwrite':'readonly'),store=tx.objectStore('branch');const q=write?store.add(old,key+'/'+stage):store.get(key+'/'+stage);tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=tx.onabort=()=>reject(tx.error);};
 }),{key,old,stage,write});
 await op('juvenile',true);await decor(page);
 const act=k=>page.locator('[data-branch-photo='+k+']'),shot=page.locator('[data-photo-frame]');
 await act('open').tap();
 await expect(shot.locator('[data-room-motif=leaf]')).toHaveCount(1);await expect(shot.locator('[data-photo-furniture=v3]')).toHaveCount(0);
 await expect(shot.locator('image[data-photo-image=pending]')).toHaveCount(0);const oldHtml=await shot.innerHTML();await act('now').tap();await expect(shot.locator('[data-photo-furniture=v3]')).toHaveCount(2);
 await act('keep').tap();await expect.poll(async()=> (await op('adult',false))?.finishVersion).toBe(6);
 await act('juvenile').tap();await expect(shot.locator('image[data-photo-image=pending]')).toHaveCount(0);expect(await shot.innerHTML()).toBe(oldHtml);expect(await op('juvenile',false)).toEqual(old);expect(await record(page)).toEqual(before);
});
