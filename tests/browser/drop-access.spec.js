import {test,expect} from '@playwright/test';
import {createWorld,createBird,validateWorld,collectDropping} from '../../src/engine.js';
const NOW=Date.UTC(2026,10,2,12,0,0);
test.use({hasTouch:true});
async function record(page,value){return page.evaluate(w=>new Promise((resolve,reject)=>{const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('world',w?'readwrite':'readonly'),s=t.objectStore('world'),r=w?s.put(w,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=t.onabort=()=>reject(t.error)};}),value);}
function fixture(count){const w=createWorld(NOW,418);for(let i=1;i<count;i++)createBird(w,{name:i===9?'ながいなまえのしろいことりさん':`なかま${i}`,home:i<6?'resident':'visitor',stage:'adult'});w.tick=2;w.paused=true;w.settings.motion=false;w.settings.careSound=false;w.gems.droppings=w.birds.map((b,i)=>{b.gemCare.lastDropTick=2;return {id:`drop-${i+1}`,birdId:b.id,createdTick:2,location:'home'}});w.gems.nextDropId=w.birds.length+1;return validateWorld(w);}
async function start(page,width,height,count){await page.setViewportSize({width,height});await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);await page.emulateMedia({reducedMotion:'reduce'});const w=fixture(count);await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();expect(await record(page)).toEqual(w);return w;}
async function hasHit(el){return el.evaluate(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>=44&&r.height>=44&&(h===e||e.contains(h))&&(!e.matches('[data-gem-collect]')||[[12,0],[-12,0],[0,12],[0,-12]].every(([dx,dy])=>e.contains(document.elementFromPoint(r.x+r.width/2+dx,r.y+r.height/2+dy))))});}
for(const [width,height] of [[320,568],[390,844],[320,1000]])test(`one dropping has a real hit and truthful reward with controls open ${width}x${height}`,async({page})=>{
 const w=await start(page,width,height,1),toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();const drop=page.locator('[data-gem-collect="drop-1"]');
 expect(await hasHit(drop)).toBe(true); // For an explicit, non-obscured scene pickup path.
 await expect(drop).toHaveAccessibleName(`${w.birds[0].name}の落としものを拾う`);
 const expected=structuredClone(await record(page));const outcome=collectDropping(expected,'drop-1',expected.revision,NOW);await drop.tap();await expect.poll(()=>record(page)).toEqual(expected);
 if(outcome.gemAward)await expect(page.locator('.game-gem-reward')).toContainText(`+${outcome.gemAward} Gems`);await expect(drop).toHaveCount(0);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');expect(await record(page)).toEqual(expected);
});
test('crowded 12-bird home keeps all visible bird hit targets even with the 12 surviving drop IDs',async({page})=>{
 const w=await start(page,320,568,12);const birds=page.locator('.game-room button[data-bird-id]');await expect(birds).toHaveCount(12);
 for(const b of await birds.all())expect(await hasHit(b),await b.getAttribute('data-bird-id')).toBe(true);
 expect(await record(page)).toEqual(w);
});

async function controls(page,open){
 const toggle=page.locator('.game-scene-controls-toggle');
 if((await toggle.getAttribute('aria-expanded')==='true')!==open)await toggle.tap();
 await expect(toggle).toHaveAttribute('aria-expanded',String(open));
}
async function menu(page){
 await controls(page,true);await page.locator('#game-nav-open').tap();
 const section=page.locator('.game-menu-drops');
 await expect(section).toBeVisible();await section.locator('summary').tap();await expect(section).toHaveJSProperty('open',true);
 return section;
}
async function sceneHits(page,ids){
 // Rotation can replace the scene and move a drop into the menu between two
 // protocol calls. Measure all IDs and real hits in one live browser task,
 // after the new frame, instead of indexing an obsolete pre-resize list.
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const viewport=page.viewportSize();
 await expect.poll(()=>page.evaluate(()=>{
  const hit=(e,pickup=false)=>{
   const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   const points=pickup?[[0,0],[12,0],[-12,0],[0,12],[0,-12]]:[[0,0]];
   return r.width>=44&&r.height>=44&&points.every(([dx,dy])=>e.contains(document.elementFromPoint(x+dx,y+dy)));
  };
  const drops=[...document.querySelectorAll('.game-droppings [data-gem-collect]')],birds=[...document.querySelectorAll('.game-room button[data-bird-id]')];
  return {size:[innerWidth,innerHeight],ids:[...document.querySelectorAll('[data-gem-collect]')].map(e=>e.dataset.gemCollect).sort(),
   birdCount:birds.length,badDrops:drops.filter(e=>!hit(e,true)).map(e=>e.dataset.gemCollect),badBirds:birds.filter(e=>!hit(e)).map(e=>e.dataset.birdId)};
 }),{message:'Every mounted pickup ID and each visible bird must have its own live hit area in the resized frame'}).toEqual({
  size:[viewport.width,viewport.height],ids:[...ids].sort(),birdCount:viewport.height<=500?1:ids.length,badDrops:[],badBirds:[]
 });
}
test('crowded home has one button per saved ID; close/open, rotation and menu collection preserve all records',async({page},info)=>{
 const w=await start(page,320,568,12),ids=w.gems.droppings.map(d=>d.id);
 await controls(page,false);await sceneHits(page,ids);
 await controls(page,true);await sceneHits(page,ids);
 await expect(page.locator('#game-nav-open')).toHaveAccessibleName('メニュー・落としものを拾う');
 expect(await page.locator('.game-droppings [data-gem-collect]').count()).toBeLessThan(12);
 expect(await record(page)).toEqual(w);
 await page.setViewportSize({width:390,height:844});await sceneHits(page,ids);
 await page.setViewportSize({width:320,height:568});await sceneHits(page,ids);
 const section=await menu(page);await expect(section.locator('[data-gem-collect]')).toHaveCount(12);await expect(page.locator('.game-droppings [data-gem-collect]')).toHaveCount(0);
 expect(await section.locator('[data-gem-collect]').evaluateAll(es=>es.map(e=>e.dataset.gemCollect))).toEqual(ids);
 await info.attach('pickup-selection',{body:await page.screenshot(),contentType:'image/png'});
 const expected=structuredClone(w);
 for(const id of ids){
  const pickup=section.locator(`[data-gem-collect="${id}"]`);await pickup.scrollIntoViewIfNeeded();
  expect(await hasHit(pickup),id).toBe(true);
  const drop=expected.gems.droppings.find(d=>d.id===id);
  await expect(pickup).toHaveAccessibleName(`${expected.birds.find(b=>b.id===drop.birdId).name}の落としものを拾う`);
  const outcome=collectDropping(expected,id,expected.revision,NOW);
  await pickup.tap();await expect.poll(()=>record(page)).toEqual(expected);await expect(pickup).toHaveCount(0);
  if(outcome.gemAward){await expect(page.locator('.game-gem-reward')).toHaveCount(1);await expect(page.locator('.game-gem-reward')).toContainText(`+${outcome.gemAward} Gems`);await expect(page.locator('.game-gem-reward')).toBeVisible();}else await expect(page.locator('.game-gem-reward[data-drop-reward]')).toHaveCount(0);
 }
 await expect(section).toHaveCount(0);await expect(page.locator('.game-menu-close')).toBeFocused();
 await page.locator('.game-menu-close').tap();await expect(page.locator('#game-nav-open')).toHaveAccessibleName('メニュー');
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await expect(page.locator('[data-gem-collect]')).toHaveCount(0);expect(await record(page)).toEqual(expected);
});
for(const [width,height] of [[320,240],[844,390],[1440,900]])test(`every surviving drop is reachable at ${width}x${height}, with menu or floor`,async({page})=>{
 const w=await start(page,width,height,12),ids=w.gems.droppings.map(d=>d.id);
 await controls(page,false);await sceneHits(page,ids);
 await controls(page,true);
 // On the pre-existing 240px-height compact layout the bird is behind
 // the controls; do not attribute that unrelated overlap to this pickup.
 if(height>240)await sceneHits(page,ids);
 else for(const drop of await page.locator('.game-droppings [data-gem-collect]').all())expect(await hasHit(drop)).toBe(true);
 const section=await menu(page);await expect(section.locator('[data-gem-collect]')).toHaveCount(ids.length);
 for(const pickup of await section.locator('[data-gem-collect]').all()){await pickup.scrollIntoViewIfNeeded();expect(await hasHit(pickup),await pickup.getAttribute('data-gem-collect')).toBe(true);}
 await page.locator('.game-menu-close').scrollIntoViewIfNeeded();await page.locator('.game-menu-close').tap();
 expect(await record(page)).toEqual(w);
});
test('large text retains a readable 44px pickup path with the complete bird name and no horizontal scroll',async({page},info)=>{
 const w=await start(page,320,568,12);
 await page.evaluate(()=>{document.documentElement.style.fontSize='32px';window.dispatchEvent(new Event('resize'))});
 const section=await menu(page);await expect(section.locator('[data-gem-collect]')).toHaveCount(12);
 for(const pickup of await section.locator('[data-gem-collect]').all()){
  await pickup.scrollIntoViewIfNeeded();expect(await hasHit(pickup)).toBe(true);
  const geometry=await pickup.evaluate(e=>{const text=e.querySelector('.game-drop-name'),b=e.getBoundingClientRect(),t=text.getBoundingClientRect();return {font:parseFloat(getComputedStyle(text).fontSize),contained:t.left>=b.left-1&&t.right<=b.right+1}});
  expect(geometry.font).toBeGreaterThanOrEqual(28);expect(geometry.contained).toBe(true);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await info.attach('large-text-pickup',{body:await page.screenshot(),contentType:'image/png'});expect(await record(page)).toEqual(w);
});
async function holdWrites(page){await page.evaluate(()=>new Promise((resolve,reject)=>{const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world','readwrite'),store=tx.objectStore('world'),deadline=performance.now()+6000;let hold=true;window.__releaseDropWrite=()=>{hold=false;};tx.oncomplete=()=>db.close();const keep=()=>{const r=store.get('current');r.onsuccess=()=>{if(hold&&performance.now()<deadline)keep();};};keep();resolve();};}));}
test('menu pickup does not pay before a real save; two tabs and a double tap collect the same ID only once',async({page,context})=>{
 const w=await start(page,320,568,12),section=await menu(page),other=await context.newPage();
 await other.setViewportSize({width:320,height:568});await other.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');},NOW);await other.emulateMedia({reducedMotion:'reduce'});await other.goto('game/');await expect(other.locator('body')).toHaveAttribute('data-game-intro','done');
 const second=await menu(other),id=w.gems.droppings[0].id;
 const a=section.locator(`[data-gem-collect="${id}"]`),b=second.locator(`[data-gem-collect="${id}"]`);
 expect(await a.getAttribute('data-gem-revision')).toBe(String(w.revision));expect(await b.getAttribute('data-gem-revision')).toBe(String(w.revision));
 await holdWrites(page);
 try{
  await Promise.all([a.dblclick(),b.tap()]);
  await expect(page.locator('.game-gem-reward')).toHaveCount(0);await expect(other.locator('.game-gem-reward')).toHaveCount(0);
  await expect(a).toBeDisabled();await expect(b).toBeDisabled();
 }finally{await page.evaluate(()=>window.__releaseDropWrite());}
 const expected=structuredClone(w);collectDropping(expected,id,expected.revision,NOW);
 await expect.poll(()=>record(page)).toEqual(expected);await expect(a).toHaveCount(0);await expect(b).toHaveCount(0);
 await other.close();await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');expect(await record(page)).toEqual(expected);
});

test('panning and returning the room rechecks live pickup targets without collecting or changing the saved world',async({page})=>{
 const w=await start(page,390,844,6),ids=w.gems.droppings.map(d=>d.id);
 await controls(page,false);await sceneHits(page,ids);
 const room=page.locator('.game-room[data-field="home"]'),initial=await room.boundingBox();
 // The room's art is pannable; start from a real unobstructed room location.
 const y=await page.evaluate(()=>[160,180,205,230,260,290].find(y=>[45,345].every(x=>document.elementFromPoint(x,y)?.closest('.game-room')&&!document.elementFromPoint(x,y)?.closest('button'))));
 expect(y).toBeDefined();
 await page.mouse.move(45,y);await page.mouse.down();await page.mouse.move(345,y,{steps:12});await page.mouse.up();
 const reset=page.locator('[data-home-camera-reset]');await expect(reset).toBeVisible();
 await expect.poll(async()=>Math.abs((await room.boundingBox()).x-initial.x)).toBeGreaterThan(9);
 for(const drop of await page.locator('.game-droppings [data-gem-collect]').all())expect(await hasHit(drop)).toBe(true);
 expect(await page.locator('[data-gem-collect]').evaluateAll(es=>es.map(e=>e.dataset.gemCollect).sort())).toEqual(ids.slice().sort());
 await reset.tap();await expect(reset).toBeHidden();await sceneHits(page,ids);
 const section=await menu(page);await expect(section.locator('[data-gem-collect]')).toHaveCount(6);
 await page.locator('.game-menu-close').tap();await sceneHits(page,ids);
 expect(await record(page)).toEqual(w);
});
