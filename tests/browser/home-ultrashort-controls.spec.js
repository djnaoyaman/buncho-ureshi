import {test,expect} from '@playwright/test';
import {createWorld,createBird,validateWorld,inviteHomeReunion,economyToken} from '../../src/engine.js';
const NOW=Date.UTC(2026,10,2,12,0,0);
test.use({hasTouch:true});
async function record(page,w){return page.evaluate(value=>new Promise((resolve,reject)=>{const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('world',value?'readwrite':'readonly'),s=t.objectStore('world'),r=value?s.put(value,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=t.onabort=()=>reject(t.error)};}),w);}
async function setup(page,width,height,count){
 const w=createWorld(NOW,418);
 for(let i=1;i<count;i++)createBird(w,{name:i<=2?'ながいなまえのしろいことりさん':`なかま${i}`,home:i<6?'resident':'visitor',stage:'adult'});
 w.tick=2;w.paused=true;w.settings.motion=false;w.settings.careSound=false;validateWorld(w);
 await page.setViewportSize({width,height});await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 return w;
}
async function openControls(page){
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await expect(toggle).toHaveAttribute('aria-expanded','true');
}
async function clearBird(page,id){
 const bird=page.locator(`.game-room button[data-bird-id="${id}"]`);
 await expect(bird).toBeVisible();
 // Resize and media-query handlers can replace the entire room between
 // the visibility assertion and a locator's element-handle evaluation.
 // Let the resized frame render, then resolve the live node and measure
 // every point in one JS turn. Do not retry a failing size or hit test.
 const result=await page.evaluate(async id=>{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const e=document.querySelector(`.game-room button[data-bird-id="${id}"]`);
  if(!e?.isConnected)return {width:0,height:0,clear:false,connected:false};
  const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
  return {width:r.width,height:r.height,clear:[[0,0],[20,0],[-20,0],[0,20],[0,-20]].every(([dx,dy])=>e.contains(document.elementFromPoint(x+dx,y+dy))),connected:e.isConnected};
 },id);
 expect(result.connected).toBe(true);
 expect(result.width).toBeGreaterThanOrEqual(44);expect(result.height).toBeGreaterThanOrEqual(44);expect(result.clear).toBe(true);
 return bird;
}
async function clearControls(page){
 const controls=page.locator('.game-scene-toolbar button:not(:disabled),.game-field-nav button,.game-bottom-dock button,.game-scene-controls-toggle,.game-main>.game-heading button,.game-main>.game-reunion-button[data-reunion="first"]:visible');
 for(const button of await controls.all()){
  const b=await button.evaluate(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,clear:e.contains(h),outerWidth:innerWidth,outerHeight:innerHeight}});
  expect(b.width,JSON.stringify(b)).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44);expect(b.x).toBeGreaterThanOrEqual(-1);expect(b.right).toBeLessThanOrEqual(b.outerWidth+1);expect(b.y).toBeGreaterThanOrEqual(-1);expect(b.bottom).toBeLessThanOrEqual(b.outerHeight+1);expect(b.clear).toBe(true);
 }
}
for(const [width,height] of [[320,240],[390,260],[480,280]])for(const count of [1,6,12])test(`the selected individual and every control are independently tappable at ${width}×${height} with ${count} birds`,async({page},info)=>{
 const w=await setup(page,width,height,count);await openControls(page);let selected=w.birds[0];
 await clearBird(page,selected.id);await clearControls(page);
 if(count>1){await page.locator('.game-scene-toolbar [data-bird-step="1"]').tap();selected=w.birds[1];}
 const bird=await clearBird(page,selected.id);await expect(bird).toHaveAccessibleName(new RegExp(selected.name));
 await info.attach('short-home',{body:await page.screenshot(),contentType:'image/png'});
 await bird.tap();await expect(page.locator('.game-bird-sheet[open]')).toBeVisible();await expect(page.locator('#game-sheet-title')).toHaveText(selected.name);
 await expect(page.locator('.game-care-pet-bird')).toHaveAttribute('data-care-bird-id',selected.id);
 await page.locator('#game-sheet-close').tap();await clearBird(page,selected.id);
 expect(await record(page)).toEqual(w);
});
test('rotating between short and portrait views restores the large room and keeps the selected bird separate at 32px text',async({page})=>{
 const w=await setup(page,320,240,6);
 await page.evaluate(()=>{document.documentElement.style.fontSize='32px';window.dispatchEvent(new Event('resize'));});
 await openControls(page);await page.locator('.game-scene-toolbar [data-bird-step="1"]').tap();
 const current=w.birds[1];await clearBird(page,current.id);
 await page.setViewportSize({width:320,height:568});await expect(page.locator('.game-room button[data-bird-id]')).toHaveCount(6);await clearBird(page,current.id);
 await page.setViewportSize({width:568,height:320});await expect(page.locator('.game-room button[data-bird-id]')).toHaveCount(1);await clearBird(page,current.id);
 await page.setViewportSize({width:320,height:240});await expect(page.locator('.game-room button[data-bird-id]')).toHaveCount(1);const bird=await clearBird(page,current.id);await clearControls(page);await bird.tap();await expect(page.locator('#game-sheet-title')).toHaveText(current.name);
 expect(await record(page)).toEqual(w);
});

for(const font of [16,32])test(`the first friend can be called in the unused short solo picker space at ${font}px text without an extra reward or a blocked bird`,async({page},info)=>{
 const w=await setup(page,320,240,1);
 if(font===32)await page.evaluate(()=>{document.documentElement.style.fontSize='32px';window.dispatchEvent(new Event('resize'));});
 await clearBird(page,w.birds[0].id);
 const inviteBefore=page.locator('[data-reunion="first"]');
 await expect(inviteBefore).toBeVisible();
 const quietHit=await inviteBefore.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});
 expect(quietHit).toBe(true);
 await openControls(page);await clearBird(page,w.birds[0].id);await clearControls(page);
 const invite=page.locator('[data-reunion="first"]');await expect(invite).toHaveAccessibleName('はじめての 友だちを よぶ');await expect(invite).toBeVisible();
 await info.attach('short-first-friend',{body:await page.screenshot(),contentType:'image/png'});
 const expected=structuredClone(w),result=inviteHomeReunion(expected,'first',economyToken(expected),NOW);expect(result.changed).toBe(true);
 await invite.tap();await expect.poll(()=>record(page)).toEqual(expected);await expect(invite).toHaveCount(0);
 const friend=await clearBird(page,result.birdId);await expect(friend).toBeFocused();await clearControls(page);
 await friend.tap();await expect(page.locator('#game-sheet-title')).toHaveText(expected.birds.find(b=>b.id===result.birdId).name);
 expect(await record(page)).toEqual(expected);
});
