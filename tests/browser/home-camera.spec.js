import {test,expect} from '@playwright/test';
import {createWorld,createBird,validateWorld} from '../../src/engine.js';
import {HOME_VISIBLE_STAGE_HEIGHT} from '../../src/field-visuals.js';
const NOW=Date.UTC(2026,10,18,9);
test.use({hasTouch:true});
const save=(page,w)=>page.evaluate(world=>new Promise((resolve,reject)=>{
 const req=indexedDB.open('buncho-ureshi-garden-v1',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('world');req.onerror=()=>reject(req.error);
 req.onsuccess=()=>{const db=req.result,tx=db.transaction('world',world?'readwrite':'readonly'),store=tx.objectStore('world'),q=world?store.put(world,'current'):store.get('current');
  tx.oncomplete=()=>{db.close();resolve(world||q.result)};tx.onerror=()=>reject(tx.error);
 };
}),w);
const identity=w=>({tick:w.tick,seed:w.seed,worldId:w.worldId,birds:w.birds,journal:w.journal,economy:w.economy,decor:w.decor,protagonist:w.protagonist});
async function setup(page,w,width,height){
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await save(page,validateWorld(w));await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();
 await expect(page.locator('.game-main .game-room[data-field="home"]')).toBeVisible();
}
const snapshot=page=>page.evaluate(()=>{
 const room=document.querySelector('.game-main .game-room[data-field="home"]');
 const box=e=>e?.getBoundingClientRect().toJSON();
 const bg=room.querySelector('.game-habitat img'), r=box(room);
 const birds=[...room.querySelectorAll('.game-room-bird')].map(b=>{
  const art=b.querySelector('.game-sprite'),i=art?.querySelector('img'),rect=box(b), center=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
  return {id:b.dataset.birdId,stage:art?.dataset.stage,image:i?.currentSrc,loaded:!!(i?.complete&&i.naturalWidth),box:rect,
   art:box(art),hit:b.contains(center),interactive:b.tagName==='BUTTON'};
 });
 return {r,birds,ink:!!(bg.complete&&bg.naturalWidth),bg: bg.currentSrc, dock:box(document.querySelector('.game-scene-controls-toggle')),size:[innerWidth,innerHeight]};
});
async function drag(page,x,y,to){await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(to,y,{steps:12});await page.mouse.up();}
for(const [width,height] of [[320,568],[390,844]])test(`home ${width}: authentic first paint, no button hijack, fixed menu, exact left and right limits`,async({page},info)=>{
 const w=createWorld(NOW,1701);w.paused=true;w.settings.motion=false;
 const child=createBird(w,{home:'resident',stage:'chick'}),egg=createBird(w,{home:'resident',stage:'egg'});
 await setup(page,w,width,height);const before=identity(await save(page));
 await expect.poll(async()=>{const s=await snapshot(page);return s.ink&&s.birds.length===3&&s.birds.every(b=>b.loaded);}).toBe(true);
 const start=await snapshot(page),stand=start.birds.find(b=>b.interactive);
 expect(start.bg).toMatch(/field-home-tall\.webp/);expect(start.birds.find(b=>b.id===child.id).image).toContain('home-chick-dehalo-v1.webp');
 const c=start.birds.find(b=>b.id===child.id),e=start.birds.find(b=>b.id===egg.id);
 expect((e.art.height*HOME_VISIBLE_STAGE_HEIGHT.egg)/(c.art.height*HOME_VISIBLE_STAGE_HEIGHT.chick)).toBeCloseTo(.23/.62,1);
 for(const b of start.birds){expect(b.box.x).toBeGreaterThanOrEqual(-1);expect(b.box.right).toBeLessThanOrEqual(width+1);}
 expect(start.r.x).toBeCloseTo(-Math.min(start.r.width-width,Math.max((start.r.width-width)/2,start.r.width*.89-width+12)),0);
 expect(stand.hit).toBe(true);
 // Start on the native select button itself: drag must not open its dialog.
 await drag(page,stand.box.x+stand.box.width/2,stand.box.y+stand.box.height/2,width-5);
 await expect(page.locator('.game-bird-sheet[open]')).toHaveCount(0);
 const moved=await snapshot(page);expect(moved.r.x).toBeGreaterThan(start.r.x+9);
 expect(moved.dock).toEqual(start.dock);
 expect(moved.birds[0].box.x-start.birds[0].box.x).toBeCloseTo(moved.r.x-start.r.x,0);
 // A visible fixed reset button occupies the upper right. Start both
 // gestures on the actual room, not on a control layered above it.
 const roomGestureY=()=>page.evaluate(w=>{
  const room=document.querySelector('.game-main .game-room[data-field="home"]');
  return [205,230,260,290,320,365].find(y=>[25,w-25].every(x=>document.elementFromPoint(x,y)?.closest('.game-room')===room));
 },width);
 for(let i=0;i<3;i++){const y=await roomGestureY();expect(y,'left swipe must start in the scene').toBeDefined();await drag(page,25,y,width-25);}
 const left=await snapshot(page);expect(left.r.x).toBeCloseTo(0,0);
 await page.evaluate(()=>{
  window.homeGestureTrace=[];
  for(const type of ['pointerdown','pointerup','pointercancel','gotpointercapture','lostpointercapture','dragstart','pointermove'])
   document.addEventListener(type,e=>window.homeGestureTrace.push([e.type,e.clientX,e.clientY,e.target?.className?.baseVal||String(e.target?.className||'')]),true);
 });
 for(let i=0;i<4;i++){const y=await roomGestureY();expect(y,'right swipe must start in the scene').toBeDefined();await drag(page,width-25,y,25);}
 const right=await snapshot(page);
 const trace=await page.evaluate(()=>window.homeGestureTrace);
 expect(right.r.right,JSON.stringify(trace)).toBeCloseTo(width,0);
 expect(right.dock).toEqual(start.dock);
 const reset=page.locator('[data-home-camera-reset]');await expect(reset).toBeVisible();await reset.click();
 const resetView=await snapshot(page);expect(resetView.r.x).toBeCloseTo(start.r.x,0);
 await page.locator(`[data-game-scene-select][data-bird-id="${stand.id}"]`).tap();await expect(page.locator('.game-bird-sheet[open]')).toBeVisible();
 expect(identity(await save(page))).toEqual(before);
 await info.attach('original-home-after-reset',{body:await page.screenshot(),contentType:'image/png'});
});
test('six mobile home adults retain separate live targets after panning and reset',async({page})=>{
 const w=createWorld(NOW,1702);w.paused=true;w.settings.motion=false;
 for(let i=0;i<4;i++)createBird(w,{home:'resident',stage:i===0?'juvenile':'adult'});
 createBird(w,{home:'resident',stage:'chick'});
 await setup(page,w,390,844);
 await expect.poll(async()=>{const s=await snapshot(page);return s.ink&&s.birds.length===6&&s.birds.every(b=>b.loaded);}).toBe(true);
 const start=await snapshot(page),before=identity(await save(page));
 await drag(page,45,170,350);await page.locator('[data-home-camera-reset]').click();
 const after=await snapshot(page);expect(after.birds.map(b=>b.id)).toEqual(start.birds.map(b=>b.id));expect(after.r.x).toBeCloseTo(start.r.x,0);
 const adults=after.birds.filter(b=>b.interactive);expect(adults).toHaveLength(5);
 for(const b of adults){expect(b.hit,JSON.stringify(b)).toBe(true);expect(b.box.width).toBeGreaterThanOrEqual(44-.001);}
 for(const [i,a]of adults.entries())for(const b of adults.slice(i+1))expect(Math.min(a.box.right,b.box.right)>Math.max(a.box.left,b.box.left)&&Math.min(a.box.bottom,b.box.bottom)>Math.max(a.box.top,b.box.top),JSON.stringify({a,b})).toBe(false);
 expect(identity(await save(page))).toEqual(before);
});

for (const [width,height,variant,shouldPan] of [[600,1000,'tall',true],[601,1000,'wide',true],[768,1024,'wide',true],[844,390,'wide',false],[1280,900,'wide',true]]) test(`home breakpoint ${width}x${height}: ${variant} source, scale, swipe and restore`,async({page},info)=>{
 const w=createWorld(NOW,9127);w.paused=true;w.settings.motion=false;
 const chick=createBird(w,{home:'resident',stage:'chick'}),egg=createBird(w,{home:'resident',stage:'egg'});
 await setup(page,w,width,height);
 await expect.poll(async()=>{const s=await snapshot(page);return s.ink&&s.birds.length===3&&s.birds.every(b=>b.loaded);}).toBe(true);
 const fresh=await snapshot(page), before=identity(await save(page));
 expect(fresh.bg).toMatch(new RegExp('field-home-'+variant+'.webp$'));
 const c=fresh.birds.find(x=>x.id===chick.id),e=fresh.birds.find(x=>x.id===egg.id);
 expect((e.art.height*HOME_VISIBLE_STAGE_HEIGHT.egg)/(c.art.height*HOME_VISIBLE_STAGE_HEIGHT.chick)).toBeCloseTo(.23/.62,1);
 for(const bird of [c,e]) {expect(bird.art.x).toBeGreaterThanOrEqual(-1);expect(bird.art.right).toBeLessThanOrEqual(width+1);}
 const reset=page.locator('[data-home-camera-reset]');
 const points=await page.evaluate(()=>{let room=document.querySelector('.game-main .game-room[data-field="home"]');const x1=Math.max(room.getBoundingClientRect().left,0)+28,x2=Math.min(room.getBoundingClientRect().right,innerWidth)-28;return {x1,x2,y:[.22,.29,.36,.43,.52,.61,.7].map(p=>innerHeight*p).find(y=>[x1,x2].every(x=>document.elementFromPoint(x,y)?.closest('.game-main .game-room[data-field="home"]')===room))};});
 expect(points.y).toBeDefined();
 await drag(page,points.x1,points.y,points.x2);
 if(shouldPan){
  await expect(reset).toHaveText('巣へ戻る');await expect(reset).toBeVisible();const moved=await snapshot(page);
  expect(moved.r.x).toBeGreaterThan(fresh.r.x+10);
  expect(moved.dock).toEqual(fresh.dock);
  await reset.tap();await expect(reset).toBeHidden();
 }else await expect(reset).toBeHidden();
 const end=await snapshot(page);expect(end.r.x).toBeCloseTo(fresh.r.x,0);expect(end.birds.map(b=>b.art)).toEqual(fresh.birds.map(b=>b.art));
 expect(identity(await save(page))).toEqual(before);
 await info.attach(`home-${variant}-${width}x${height}`,{body:await page.screenshot(),contentType:'image/png'});
});
test('home rotation clamps old camera pan when the whole backdrop fits',async({page})=>{
 const w=createWorld(NOW,9130);w.paused=true;w.settings.motion=false;
 const chick=createBird(w,{home:'resident',stage:'chick'}),egg=createBird(w,{home:'resident',stage:'egg'});
 await setup(page,w,390,844);
 const before=identity(await save(page)),reset=page.locator('[data-home-camera-reset]');
 const initial=await snapshot(page);
 await drag(page,25,230,360);
 await expect(reset).toBeVisible();
 await page.setViewportSize({width:844,height:390});
 await expect.poll(async()=>{const s=await snapshot(page);return s.bg.endsWith('field-home-wide.webp')&&Math.abs(s.r.width-844)<1;}).toBe(true);
 await expect(reset).toBeHidden();
 await page.setViewportSize({width:390,height:844});
 // Source selection and the browser's resize event can settle on different frames.
 await expect(async()=>{
  const last=await snapshot(page);expect(last.bg).toMatch(/field-home-tall\.webp$/);
  expect(last.r.x).toBeCloseTo(initial.r.x,0);
  for(const id of [chick.id,egg.id]){
   const b=last.birds.find(b=>b.id===id);
   expect(b.art.x).toBeGreaterThanOrEqual(-1);expect(b.art.right).toBeLessThanOrEqual(391);
  }
 }).toPass();
 await expect(reset).toBeHidden();
 expect(identity(await save(page))).toEqual(before);
});
