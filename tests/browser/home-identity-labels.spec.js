import {test,expect} from '@playwright/test';
import {createWorld,createBird,validateWorld} from '../../src/engine.js';
const NOW=Date.UTC(2026,10,18,9);
test.use({hasTouch:true});
const save=(page,world)=>page.evaluate(world=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);
 q.onsuccess=()=>{const db=q.result,t=db.transaction('world',world?'readwrite':'readonly'),s=t.objectStore('world'),r=world?s.put(world,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result);};t.onerror=t.onabort=()=>reject(t.error);};
}),world);
const room='.game-main .game-room[data-field="home"]';
async function setup(page,width,height,count){
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');
 const w=createWorld(NOW,1702);w.paused=true;w.settings.motion=false;
 const names=['しらたま','こむぎ','きなこ','ゆきだるま','とってもながいなまえ','いちご','あずき','すみれ','さくら'];
 for(let i=0;i<count-1;i++)createBird(w,{home:'resident',name:names[i],stage:i===0?'juvenile':'adult'});
 await save(page,validateWorld(w));await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();
 await expect.poll(()=>page.locator(room+' img').evaluateAll(images=>images.every(img=>img.complete&&img.naturalWidth>0))).toBe(true);
 return w;
}
const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
for(const [width,height,size,count] of [[320,568,16,6],[390,844,16,6],[430,880,16,6],[320,568,32,6],[320,568,16,10],[390,844,16,10],[320,568,32,10]])test(`the ${count} home members retain unique names and native targets at ${width}px, root ${size}px`,async({page},info)=>{
 const w=await setup(page,width,height,count);
 if(size===32)await page.evaluate(()=>document.documentElement.style.fontSize='32px');
 const before=await save(page),birds=page.locator(room+' button[data-bird-id]');
 await expect(birds).toHaveCount(count);
 for(const bird of w.birds){
  const native=page.locator(room+` button[data-bird-id="${bird.id}"]`);
  await expect(native).toHaveAttribute('aria-label',new RegExp(bird.name));
  await expect(native.locator('.game-home-role')).toHaveText(bird.id===w.birds[0].id?`自分＝${bird.name}`:bird.name);
 }
 const geometry=await birds.evaluateAll(nodes=>nodes.map(b=>{
  const r=b.getBoundingClientRect(),label=b.querySelector('.game-home-role'),text=label.querySelector('.game-home-role-label'),c=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return {id:b.dataset.birdId,name:text.textContent,font:parseFloat(getComputedStyle(text).fontSize),body:r.toJSON(),badge:label.getBoundingClientRect().toJSON(),width:text.clientWidth,need:text.scrollWidth,hit:b.contains(c),named:label.hasAttribute('data-home-name')};
 }));
 for(const [i,a] of geometry.entries()){
  expect(a.hit,a.id).toBe(true);expect(a.body.width).toBeGreaterThanOrEqual(44-.001);expect(a.body.height).toBeGreaterThanOrEqual(44-.001);
  expect(a.badge.left).toBeGreaterThanOrEqual(-1);expect(a.badge.right).toBeLessThanOrEqual(width+1);
  if(a.named){expect(a.font).toBeGreaterThanOrEqual(size===32?24:12);if(size===16&&count===6&&a.name.length<=4)expect(a.need,a.name).toBeLessThanOrEqual(a.width+1);}
  for(const b of geometry.slice(i+1)){expect(overlap(a.badge,b.badge),a.name+' '+b.name).toBe(false);expect(overlap(a.badge,b.body)||overlap(b.badge,a.body)).toBe(false);}
 }
 await expect(page.locator('html')).toHaveJSProperty('scrollWidth',width);
 await info.attach('named-family-in-room',{body:await page.screenshot(),contentType:'image/png'});
 const target=w.birds[5];await page.locator(room+` button[data-bird-id="${target.id}"]`).tap();
 await expect(page.locator('#game-sheet-title')).toContainText(target.name);
 expect(await save(page)).toEqual(before);
});
test('short desktop keeps the longer family name in the existing selector and care sheet',async({page})=>{
 const w=await setup(page,667,375,6),before=await save(page);
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('.game-scene-toolbar [data-bird-step="1"]').tap();
 const bird=w.birds[1],target=page.locator(room+` button[data-bird-id="${bird.id}"]`);
 await expect(target.locator('.game-home-role')).toHaveText(bird.name);
 await expect(page.locator('.game-bird-carousel-face')).toContainText(bird.name);
 await target.tap();await expect(page.locator('#game-sheet-title')).toContainText(bird.name);
 expect(await save(page)).toEqual(before);
});
