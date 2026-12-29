import {test,expect} from '@playwright/test';
import {createWorld,bumpRevision,validateWorld} from '../../src/engine.js';
const NOW=Date.UTC(2026,11,18);
test.use({hasTouch:true,isMobile:true,deviceScaleFactor:1});
async function record(page,world){return page.evaluate(w=>new Promise((resolve,reject)=>{
 const open=indexedDB.open('buncho-ureshi-garden-v1',1);
 open.onupgradeneeded=()=>open.result.createObjectStore('world');open.onerror=()=>reject(open.error);
 open.onsuccess=()=>{const db=open.result,tx=db.transaction('world',w?'readwrite':'readonly'),q=w?tx.objectStore('world').put(w,'current'):tx.objectStore('world').get('current');tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=()=>reject(tx.error);};
}),world);}
async function openRoom(page,width,height,quiet=false,rest=false,preference='探検'){
 await page.setViewportSize({width,height});
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 const w=createWorld(NOW);w.paused=true;w.settings.motion=false;
 w.birds[0].needs.energy=rest?42:80;w.birds[0].preference=preference;w.birds[0].personality={curiosity:75,sociability:65,caution:quiet?91:20};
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

async function forkTrial(page){
 await decor(page);
 const tap=(key,id)=>page.locator('[data-wish="'+key+'"]'+(id?'[data-item="'+id+'"]':'')).tap();
 await tap('open');await tap('slot','perch');await tap('pick','perch-rose-cozy');return tap;
}
const scene=page=>page.locator('[data-wish-scene=perch-rose-cozy]');
async function forkCoord(page,x,y){
 const actual=await scene(page).evaluate(el=>{
  const r=el.getBoundingClientRect(),bird=el.querySelector('[data-fork-bird]').getBoundingClientRect();
  return [(bird.left+bird.width*.54-r.left)/r.width*200,(bird.top+bird.height*.975-r.top)/r.height*150];
 });
 expect(actual[0]).toBeCloseTo(x,0);expect(actual[1]).toBeCloseTo(y,0);
}
for(const [mode,width,height,quiet] of [['normal',320,568,true],['normal',390,844,false],['404',320,568,false],['corrupt',390,844,true]])test('fork perch '+mode+' '+width,async({page},info)=>{
 const missed=new Set(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 if(mode!=='normal')await page.route(/\/game-art\/furniture\/fork-perch-v4\.webp$/,route=>{
  missed.add(route.request().url());return route.fulfill({status:mode==='404'?404:200,contentType:'image/webp',body:'not a picture'});
 });
 const before=await openRoom(page,width,height,quiet);expect(before.economy.gold).toBe(0);
 const tap=await forkTrial(page),frame=scene(page),photo=frame.locator('[data-photo-furniture=v4]');
 const check=async(locator)=>mode==='normal'?expect(await decoded(page,locator,'fork-perch-v4.webp')).toEqual([512,136]):assertFallback(locator,'fork-perch-v4.webp');
 await expect(frame).toHaveAttribute('data-fork-seat','upper');await check(photo);await forkCoord(page,54,84);
 await tap('call');await expect(frame).toHaveAttribute('data-pose',quiet?'tilt':'right');await forkCoord(page,quiet?54:80,84);
 await tap('watch');await expect(frame).toHaveAttribute('data-fork-seat',quiet?'upper':'lower');
 await expect(frame).toHaveAttribute('data-pose',quiet?'preen':'tilt');await forkCoord(page,quiet?96:137,quiet?84:131);
 await check(photo);await expect(page.locator('[data-wish-list]')).toContainText('ためすのは むりょう');
 await expect.poll(()=>frame.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await page.screenshot({path:info.outputPath('watch.png')});
 await tap('call');await expect(frame).toHaveAttribute('data-fork-seat','upper');await forkCoord(page,quiet?54:80,84);
 expect(await record(page)).toEqual(before);expect(errors).toEqual([]);
 if(mode!=='normal')expect(missed.size).toBe(1);
});
test('fork trial respects taste for a quiet branch even in a curious bird',async({page})=>{
 const start=await openRoom(page,390,844,false,false,'静かな枝'),tap=await forkTrial(page);
 await tap('call');await expect(scene(page)).toHaveAttribute('data-pose','right');
 await tap('watch');await expect(scene(page)).toHaveAttribute('data-fork-seat','upper');await expect(scene(page)).toHaveAttribute('data-pose','preen');
 await forkCoord(page,96,84);expect(await record(page)).toEqual(start);
});
test('fork trial respects resting bird',async({page})=>{
 const start=await openRoom(page,320,568,true,true);await forkTrial(page);
 await expect(scene(page)).toHaveAttribute('data-pose','rest');
 await expect(page.locator('[data-wish=call],[data-wish=watch]')).toHaveCount(0);
 expect(await record(page)).toEqual(start);
});
test('fork v3 photo stays unchanged and v4 is used in room and new photo',async({page},info)=>{
 const original=await openRoom(page,390,844),before=furnished(original,'perch-rose-cozy','toy-peach-cozy');
 await record(page,before);await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 expect(await decoded(page,page.locator('.game-room [data-equipped-item=perch-rose-cozy]'),'fork-perch-v4.webp')).toEqual([512,136]);
 const b=before.birds[0],key=JSON.stringify([before.worldId,b.id,b.bornTick]);
 const old={bird:key,stage:'juvenile',color:b.color,pose:'right',action:null,tick:before.tick,gap:null,finishVersion:3,...Object.fromEntries(['perch','toy','paper','swing'].map(s=>[s,before.decor.equipped[s]]))};
 const op=async(stage,write)=>page.evaluate(({key,old,stage,write})=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('buncho-room-photos-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('branch');req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('branch',write?'readwrite':'readonly'),store=tx.objectStore('branch');const q=write?store.add(old,key+'/'+stage):store.get(key+'/'+stage);tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=tx.onabort=()=>reject(tx.error);};
 }),{key,old,stage,write});
 await op('juvenile',true);await decor(page);
 const act=k=>page.locator('[data-branch-photo='+k+']'),shot=page.locator('[data-photo-frame]');
 await act('open').tap();
 await expect(shot.locator('[data-photo-furniture=v4]')).toHaveCount(0);
 await expect(shot.locator('image[data-photo-image=pending]')).toHaveCount(0);const oldHtml=await shot.innerHTML();await act('now').tap();
 expect(await decoded(page,shot.locator('[data-photo-furniture=v4]'),'fork-perch-v4.webp')).toEqual([512,136]);
 await act('keep').tap();await expect.poll(async()=> (await op('adult',false))?.finishVersion).toBe(6);
 await act('juvenile').tap();await expect(shot.locator('image[data-photo-image=pending]')).toHaveCount(0);expect(await shot.innerHTML()).toBe(oldHtml);expect(await op('juvenile',false)).toEqual(old);expect(await record(page)).toEqual(before);
});
