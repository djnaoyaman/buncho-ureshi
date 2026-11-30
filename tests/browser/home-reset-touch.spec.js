import {test,expect} from '@playwright/test';
import {createWorld,createBird,validateWorld} from '../../src/engine.js';

const now=Date.UTC(2026,10,18,9);
test.use({hasTouch:true,isMobile:true,deviceScaleFactor:1});

function record(page,world){
 return page.evaluate(input=>new Promise((resolve,reject)=>{
  const q=indexedDB.open('buncho-ureshi-garden-v1',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('world');
  q.onerror=()=>reject(q.error);
  q.onsuccess=()=>{const db=q.result,tx=db.transaction('world',input?'readwrite':'readonly'),store=tx.objectStore('world'),row=input?store.put(input,'current'):store.get('current');tx.oncomplete=()=>{db.close();resolve(row.result);};tx.onerror=()=>reject(tx.error);};
 }),world);
}

for(const [width,height] of [[375,667],[430,932]])test(`first touch returns the cage to the visible nest at ${width}, without saving`,async({page,context,browserName})=>{
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(t=>{Date.now=()=>t;localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},now);
 await page.goto('');
 const world=createWorld(now,42);world.paused=true;world.settings.motion=false;
 const chick=createBird(world,{home:'resident',stage:'chick'}),egg=createBird(world,{home:'resident',stage:'egg'});
 await record(page,validateWorld(world));await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const room=page.locator('.game-main .game-room[data-field=home]'),reset=page.locator('[data-home-camera-reset]'),sheet=page.locator('.game-bird-sheet[open]');
 await expect(room.locator('.game-habitat img')).toBeVisible();
 const start=await room.boundingBox(),before=await record(page);
 const driver=browserName==='chromium'?await context.newCDPSession(page):null;
 const point=(x,y,id=1)=>({x,y,id,radiusX:1,radiusY:1,force:.8});
 const input=(type,touchPoints=[])=>driver.send('Input.dispatchTouchEvent',{type,touchPoints});
 async function pan(a,b){
  const y=await page.evaluate(w=>[185,210,240,275,320].find(y=>[25,w-25].every(x=>document.elementFromPoint(x,y)?.closest('.game-main .game-room[data-field=home]'))),width);
  expect(y).toBeDefined();
  if(driver){
   await input('touchStart',[point(a,y)]);
   for(let i=1;i<=8;i++)await input('touchMove',[point(a+(b-a)*i/8,y)]);
   await input('touchEnd');
  }else{await page.mouse.move(a,y);await page.mouse.down();await page.mouse.move(b,y,{steps:10});await page.mouse.up();}
 }
 await pan(25,width-25);await pan(width-25,25);
 const shifted=await room.boundingBox();expect(Math.abs(shifted.x-start.x)).toBeGreaterThan(15);
 await expect(reset).toBeVisible();
 if(driver){
  const r=await reset.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
  for(const gesture of ['cancel','drag','multi']){
   await input('touchStart',[point(x,y)]);
   if(gesture==='drag')await input('touchMove',[point(x-28,y-52)]);
   if(gesture==='multi')await input('touchStart',[point(x,y),point(x-100,y+100,2)]);
   await input(gesture==='cancel'?'touchCancel':'touchEnd');
   await expect(reset).toBeVisible();
   expect((await room.boundingBox()).x).toBeCloseTo(shifted.x,0);
  }
 }
 // Reproduce a missing compatibility click deterministically. The real
 // touchscreen event still reaches the actual, visible button.
 await page.evaluate(()=>document.addEventListener('click',event=>{
  if(event.target.closest?.('[data-home-camera-reset]')){event.preventDefault();event.stopImmediatePropagation();}
 },{capture:true,once:true}));
 await reset.tap();
 await expect(reset).toBeHidden();await expect(sheet).toHaveCount(0);
 expect((await room.boundingBox()).x).toBeCloseTo(start.x,0);
 for(const b of [chick,egg]){
  const box=await room.locator(`[data-bird-id="${b.id}"] .game-sprite`).boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width+1);
 }
 expect(await record(page)).toEqual(before);
});
