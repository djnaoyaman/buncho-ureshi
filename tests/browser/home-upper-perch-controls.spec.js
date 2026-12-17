import {test,expect} from '@playwright/test';
import {createWorld,createBird,validateWorld,cleanGarden} from '../../src/engine.js';
import {advanceObservedWorld} from '../../src/away-session.js';
const NOW=Date.UTC(2026,11,17),room='.game-main .game-room[data-field=home]';
test.use({hasTouch:true});
async function record(page,world){
 return page.evaluate(world=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('world',world?'readwrite':'readonly'),s=t.objectStore('world'),q=world?s.put(world,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)};}),world);
}
async function setup(page,width,height,count,root=16,cleanliness=100){
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 const w=createWorld(NOW,72);w.paused=true;w.settings.motion=false;w.care.cleanliness=cleanliness;
 for(let i=0;i<count-1;i++)createBird(w,{home:'resident',name:['もちこ','こむぎ','おまめ','あわせ','しらたま','あずき','いちご','すみれ','さくら'][i],color:['sakura','cinnamon','silver','white'][i%4],stage:'adult'});
 await page.goto('');await record(page,validateWorld(w));await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await page.evaluate(root=>document.documentElement.style.fontSize=root+'px',root);
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();
 if(await page.locator('[data-first-care=skip]').isVisible())await page.locator('[data-first-care=skip]').click();
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='true')await toggle.tap();
 await expect(page.locator(room+' button[data-game-scene-select]')).toHaveCount(count);
 return w;
}
const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
async function birdBoxes(page){
 return page.locator(room+' button[data-game-scene-select]').evaluateAll(nodes=>nodes.map(e=>{const b=e.getBoundingClientRect();return {id:e.dataset.birdId,box:b.toJSON(),hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}}));
}
for(const [width,height,root,count] of [[320,568,16,2],[320,568,16,6],[320,568,16,10],[320,568,32,6],[320,568,32,10],[375,667,16,6],[390,844,16,6],[320,501,16,2],[320,501,32,6],[320,550,16,10],[390,501,32,10],[390,550,16,6],[430,568,16,6],[480,600,32,6],[600,650,16,6]])test(`family can still be seen and tapped with the controls open ${width}x${height}, ${root}px, ${count} birds`,async({page},info)=>{
 const w=await setup(page,width,height,count,root),toggle=page.locator('.game-scene-controls-toggle'),before=await record(page),rest=await birdBoxes(page);
 expect(rest.every(b=>b.hit)).toBe(true);
 await toggle.tap();await expect(toggle).toHaveAttribute('aria-expanded','true');
 const nav=await page.locator('.game-field-nav').boundingBox(),bar=await page.locator('.game-scene-toolbar').boundingBox();
 expect(nav.y+nav.height).toBeLessThanOrEqual(bar.y+1);
 const rail=await page.locator('.game-field-nav,.game-scene-toolbar,.game-field-bar').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
 const open=await birdBoxes(page);
 for(const [i,bird] of open.entries()){
  expect(bird.id).toBe(rest[i].id);expect(bird.box).toEqual(rest[i].box);
  expect(bird.hit,bird.id).toBe(true);expect(bird.box.width).toBeGreaterThanOrEqual(44);expect(bird.box.height).toBeGreaterThanOrEqual(44);
  for(const rect of rail)expect(overlap(bird.box,rect),bird.id).toBe(false);
 }
 for(const control of await page.locator('.game-field-nav button,.game-scene-toolbar [data-bird-step],.game-garden-care button').all()){
  const b=await control.boundingBox();expect(b.width).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44);
  expect(await control.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})).toBe(true);
 }
 await info.attach('upper-perch-with-controls',{body:await page.screenshot(),contentType:'image/png'});
 // Tap every bird on the formerly obscured upper perch, by immutable ID.
 for(const bird of w.birds.slice(0,Math.min(count,4))){
  await page.locator(room+` [data-game-scene-select][data-bird-id="${bird.id}"]`).tap();
  await expect(page.locator('#game-sheet-title')).toContainText(bird.name);
  await page.locator('[data-game-close-bird]').tap();
 }
 expect(await record(page)).toEqual(before);
 // The header stays out of the way when the child chooses to watch the room.
 await toggle.tap();await expect(toggle).toHaveAttribute('aria-expanded','false');expect(await birdBoxes(page)).toEqual(rest);
});
for(const [width,height,count] of [[320,568,6],[320,501,6],[430,501,10]])test(`dirty home stays tappable, cleaning retains exact committed receipt and rotation keeps family ${width}×${height}`,async({page})=>{
 // Compare each real commit separately: the periodic observation legitimately clears
 // dirty exposure after cleaning, even while story time is paused.
 await page.clock.install({time:NOW});
 const w=await setup(page,width,height,count,16,15),toggle=page.locator('.game-scene-controls-toggle');
 await page.clock.pauseAt(NOW+60000);
 const before=await record(page);
 await toggle.tap();
 const note=page.locator('.game-clean-guidance');
 await expect(note).toHaveText('ゆかが よごれているよ。');await expect(note).toBeVisible();
 if(width>400){const boxes=await birdBoxes(page),r=await note.evaluate(e=>e.getBoundingClientRect().toJSON());expect(boxes.every(b=>!overlap(b.box,r))).toBe(true);}

 expect((await birdBoxes(page)).every(b=>b.hit)).toBe(true);
 await page.locator(room+` [data-bird-id="${w.birds[3].id}"]`).tap();await expect(page.locator('#game-sheet-title')).toContainText(w.birds[3].name);
 await page.locator('[data-game-close-bird]').tap();expect(await record(page)).toEqual(before);
 const expected=structuredClone(before);cleanGarden(expected,NOW);
 await page.locator('[data-game-care=clean]').tap();await expect(page.locator('[data-game-cleanliness-value]')).toHaveText('100 / 100');
 await expect.poll(()=>record(page)).toEqual(expected);
 await expect(page.locator('.game-garden-care .game-care-feedback')).toBeVisible();
 if(height===501){for(const n of await page.locator('.game-garden-care :is(.game-care-feedback,[data-care-receipt])').all()){await expect(n).toBeInViewport();expect(await n.evaluate(e=>{const a=e.getBoundingClientRect();return [...document.querySelectorAll('.game-scene-toolbar button,.game-field-nav button,.game-bottom-dock button,.game-scene-controls-toggle,.game-main>.game-heading button')].every(b=>{const r=b.getBoundingClientRect();return Math.min(a.right,r.right)-Math.max(a.left,r.left)<=1||Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)<=1;})})).toBe(true);}}
 if(width>400){const boxes=await birdBoxes(page);for(const n of await page.locator('.game-garden-care :is(.game-care-feedback,[data-care-receipt])').all()){const r=await n.evaluate(e=>e.getBoundingClientRect().toJSON());expect(boxes.every(b=>!overlap(b.box,r))).toBe(true);}}
 expect((await birdBoxes(page)).every(b=>b.hit)).toBe(true);
 await page.setViewportSize({width:667,height:375});await expect(page.locator(room+' button[data-game-scene-select]')).toHaveCount(1);
 await page.setViewportSize({width,height});await expect(page.locator(room+' button[data-game-scene-select]')).toHaveCount(count);
 expect((await birdBoxes(page)).every(b=>b.hit)).toBe(true);expect(await record(page)).toEqual(expected);
 const observed=structuredClone(expected);advanceObservedWorld(observed,NOW);
 expect(observed.revision).toBe(expected.revision+1);expect(observed.lifecycle.birds.every(b=>b.dirtySinceAt===null)).toBe(true);
 await page.clock.runFor(3000);await expect.poll(()=>record(page)).toEqual(observed);
 expect((await birdBoxes(page)).every(b=>b.hit)).toBe(true);
});
