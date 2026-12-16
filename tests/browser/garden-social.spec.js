import {test,expect} from '@playwright/test';
import {GARDENS} from '../../src/data/gardens.js';
import {setup,snapshotGarden} from '../fixtures/garden-terrain-browser.js';
// These motion/geometry checks require the same garden roster throughout.
// Exercise winning predator draws separately in garden-crows/garden-raptors.
async function keepGardenRoster(page){
 await page.route(/\/src\/game\.js(?:\?.*)?$/,async route=>{
  const response=await route.fetch(),source=await response.text(),target='predatorRandom = Math.random';
  expect(source.split(target)).toHaveLength(2);
  await route.fulfill({response,body:source.replace(target,'predatorRandom = () => 1')});
 });
}
// Garden checks are separate from the optional first-care guide; use its real skip and open controls.
async function openSceneControls(page){const offer=page.locator('[data-first-care-step=offer]');if(await offer.isVisible())await offer.getByRole('button',{name:'いまは しない'}).click();const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();await expect(toggle).toHaveAttribute('aria-expanded','true');}
async function enter(page,width,height){await page.setViewportSize({width,height});await page.addInitScript(()=>{localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));});await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await openSceneControls(page);await page.locator('.game-field-nav [data-game-panel=outdoors]').click();await expect(page.locator('.finch-garden-friend')).toHaveCount(4);await expect(page.locator('.game-encounter-host')).toHaveAttribute('aria-busy','false');}
// Use the actual dial and wait for each committed arrival, rather than
// looking at a selector that might have been replaced before the next click.
// A missed intermediate arrival can take the old loop all the way around
// the garden list, accidentally unlocking the unrelated tour finale.
async function travelToGarden(page,id){
 const center=page.locator('[data-garden-jog] [data-jog-center]');
 const host=page.locator('.game-encounter-host');
 await expect(host).toHaveAttribute('aria-busy','false');
 const current=await center.getAttribute('data-garden-select');
 let index=GARDENS.findIndex(g=>g.id===current);
 const target=GARDENS.findIndex(g=>g.id===id),size=GARDENS.length;
 expect(index).toBeGreaterThanOrEqual(0);expect(target).toBeGreaterThanOrEqual(0);
 const forward=(target-index+size)%size,back=(index-target+size)%size;
 const step=forward<=back?1:-1;
 for(let i=0;i<Math.min(forward,back);i++){
  index=(index+step+size)%size;
  await page.getByRole('button',{name:step===1?'次の庭を表示':'前の庭を表示'}).click();
  await expect(center).toHaveAttribute('data-garden-select',GARDENS[index].id);
  await expect(host).toHaveAttribute('aria-busy','false');
 }
 await expect(center).toHaveAttribute('data-garden-select',id);
 await center.click();
 await expect(host).toHaveAttribute('aria-busy','false');
 await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-scene-state','ready');
}
for(const width of [320,390])test(`garden gathering moves with compact controls ${width}`,async({page},info)=>{await keepGardenRoster(page);await enter(page,width,width===320?568:844);const sprites=page.locator('.garden-bird-sprite');await expect(sprites).toHaveCount(4);const before=await sprites.evaluateAll(es=>es.map(e=>e.dataset.pose).join(','));await expect.poll(()=>sprites.evaluateAll(es=>es.map(e=>e.dataset.pose).join(',')),{timeout:12000}).not.toBe(before);
for(const id of ['komorebi','mizukagami']){await travelToGarden(page,id);await page.locator('.finch-garden-background').evaluate(i=>i.decode());await page.locator('.garden-bird-sprite img').evaluateAll(is=>Promise.all(is.map(i=>i.decode())));let bounds;
 // A clock render may replace all four native buttons between the locator's
 // element-handle selection and evaluation. Query the current ready stage
 // and measure it in a single browser task, after its actor layout is applied.
 // Once initialized, zero/small/overlapping/covered rects still fail below.
 await expect.poll(async()=>{bounds=await page.evaluate(garden=>{
  const stage=document.querySelector('.finch-garden-stage[data-scene-state=ready]');
  if(!stage||stage.dataset.gardenId!==garden)return null;
  const es=[...stage.querySelectorAll('.finch-garden-friend')];
  if(es.length!==4||stage.dataset.actorMotion!=='active'||es.some(e=>!e.dataset.actorState))return null;
  return es.map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),id:e.dataset.gardenFriend,style:e.getAttribute('style'),motion:stage.dataset.actorMotion,state:e.dataset.actorState};});
 },id);return bounds?.length||0;},{timeout:10000,message:'the current scene has all four initialized actors'}).toBe(4);expect(bounds).toHaveLength(4);for(const r of bounds){expect(r.w).toBeGreaterThanOrEqual(44);expect(r.h).toBeGreaterThanOrEqual(44);expect(r.x).toBeGreaterThanOrEqual(0);expect(r.x+r.w).toBeLessThanOrEqual(width);expect(r.hit).toBe(true);}for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){const a=bounds[i],b=bounds[j];expect(Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)),JSON.stringify({id,bounds})).toBe(0);}expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&scrollY===0)).toBe(true);await page.screenshot({path:info.outputPath(`gathering-${id}-${width}.png`)});}
await page.locator('.finch-garden-friend').first().click();await expect(page.locator('.finch-notice')).not.toBeEmpty();await page.locator('.finch-observe-menu>summary').click();await expect(page.locator('.game-scene-controls-toggle')).toBeHidden();await page.locator('[data-garden-observe=quiet]').click();await page.locator('.finch-observe-menu>summary').click();await page.locator('[data-game-close-panel]').click();await expect(page.locator('.game-panel-overlay')).not.toBeVisible();});
test('reduced motion holds garden poses',async({page})=>{
 await keepGardenRoster(page);await page.emulateMedia({reducedMotion:'reduce'});await enter(page,390,844);
 const sprites=page.locator('.garden-bird-sprite');await expect(sprites).toHaveCount(4);
 // The controller picks the stationary frame on mount; require all four to
 // settle into that exact frame, then verify that reduced motion keeps it.
 await expect.poll(()=>sprites.evaluateAll(es=>es.map(e=>e.dataset.pose))).toEqual(['rest','rest','rest','rest']);
 const before=await sprites.evaluateAll(es=>es.map(e=>e.dataset.pose).join(','));await page.waitForTimeout(4500);
 await expect(sprites).toHaveCount(4);expect(await sprites.evaluateAll(es=>es.map(e=>e.dataset.pose).join(','))).toBe(before);
 await expect(page.locator('[data-crow-phase],[data-raptor-notice]')).toHaveCount(0);
});
test('arriving guest appears in scenery and can unlock its notebook entry',async({page},info)=>{await enter(page,390,844);const guest=await page.evaluate(async()=>{const urls=performance.getEntriesByType('resource').map(e=>e.name),find=n=>urls.find(u=>u.includes('/src/'+n+'.js'));const engine=await import(find('engine')),{openGameStore}=await import(find('game-store')),{encounterSystem}=await import(find('encounters'));const entry=encounterSystem.catalog.find(e=>e.gardenEvent.gardenIds.includes('komorebi'));if(!entry)throw Error('No released trial garden visitor');const store=await openGameStore();try{await store.transact(w=>{w.paused=true;w.encounters.garden.id='komorebi';w.encounters.garden.guestGardenId='komorebi';w.encounters.queue=[entry.id];w.encounters.active=null;engine.bumpRevision(w);return w;});return entry.id;}finally{store.close();}});await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await openSceneControls(page);await page.locator('.game-field-nav [data-game-panel=outdoors]').click();const visitor=page.locator('.finch-garden-visitor');await expect(visitor).toHaveAttribute('data-encounter-open',guest);await expect(visitor).toBeVisible();await visitor.locator('img').evaluate(i=>i.decode());await expect(page.locator('.finch-garden-friend')).toHaveCount(4);await page.screenshot({path:info.outputPath('arriving-guest-390.png')});await visitor.click();await expect(page.locator('.finch-event')).toBeVisible();for(let i=0;i<6&&await page.locator('[data-encounter-act]').count();i++){await page.locator('[data-encounter-act]').first().click();await expect(page.locator('.game-encounter-host')).toHaveAttribute('aria-busy','false');}await page.locator('.finch-record-description>summary').click();await expect(page.locator('.finch-entry .finch-summary')).toBeVisible();await page.locator('[data-finch-go-garden]').click();await expect(page.locator('.finch-garden-visitor')).toHaveAttribute('data-encounter-page',guest);await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await openSceneControls(page);await page.locator('.game-field-nav [data-game-panel=outdoors]').click();await expect(page.locator('.finch-garden-visitor')).toHaveAttribute('data-encounter-page',guest);await page.locator('.finch-garden-visitor').click();await page.locator('.finch-record-description>summary').click();await expect(page.locator('.finch-entry .finch-summary')).toBeVisible();});

// Include the household bird and the four familiar friends throughout actual
// actor motion, not only at one post-arrival snapshot.
for(const id of ['komorebi','mizukagami'])for(const width of [320,375,390,402,430])test(`whole touch boxes remain separate throughout ${id} ${width}`,async({page})=>{
 await setup(page,id,width,true,false,{height:width===320?568:width===375?667:width===390?844:width===402?874:932});
 const stage=page.locator('.finch-garden-stage');
 const first=await snapshotGarden(page),ids=first.birds.map(b=>b.id);
 expect(ids).toHaveLength(5);
 const locations=new Set();
 for(let t=0;t<30000;t+=500){
  await page.clock.runFor(500);
  await expect(stage).toHaveAttribute('data-scene-state','ready');
  const sample=await snapshotGarden(page);
  expect(sample.motion,JSON.stringify(sample)).toBe('active');
  expect(sample.birds.map(b=>b.id)).toEqual(ids);
  const rows=sample.birds;
  locations.add(JSON.stringify(rows.map(b=>[b.rect.x,b.rect.y])));
  for(const b of rows){
   expect(b.hit,JSON.stringify(b)).toBe(true);
   expect(b.rect.width,JSON.stringify(b)).toBeGreaterThanOrEqual(44-0.0001);
   if(b.rect.width<44)expect(b.actorStyle).toMatch(/(?:^|;)\s*width:\s*44px(?:;|$)/);
   expect(b.rect.height).toBeGreaterThanOrEqual(44);
   expect(b.rect.left).toBeGreaterThanOrEqual(0);
   expect(b.rect.right).toBeLessThanOrEqual(width);
  }
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
   const a=rows[i].rect,b=rows[j].rect;
   expect(Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)),JSON.stringify({id,width,t,a,b})).toBe(0);
  }
 }
 expect(locations.size,'keep voluntary movement as well as whole touch boxes').toBeGreaterThan(1);
});
// Keep wall-clock game time fixed while browser presentation time advances.
// This uses a fresh synthetic world, and compares the whole native save, not
// selected fields. It exercises the newly admitted real, short garden hops.
for(const id of ['komorebi','mizukagami'])test(`local gathering motion leaves the exact synthetic save unchanged ${id}`,async({page})=>{
 const {engine}=await import('../fixtures/garden-about-world.js');
 await setup(page,id,320,true,false,{height:568});
 // setup installs the mock clock on entry. Freeze its wall-clock reading
 // afterwards, leaving performance.now()/RAF free for the actual motion.
 const wall=await page.evaluate(()=>{const now=Date.now();Date.now=()=>now;return now;});
 const read=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
  const r=indexedDB.open('buncho-ureshi-garden-v1',1);
  r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{const db=r.result,tx=db.transaction('world','readonly'),q=tx.objectStore('world').get('current');
   tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=()=>reject(tx.error);};
 }));
 // Let the already elapsed pre-freeze fraction finish its normal save.
 // The comparison begins only after that exact wall time is committed.
 await page.clock.runFor(6000);
 await expect.poll(async()=>(await read()).away.seenAt).toBe(wall);
 const before=engine.serializeWorld(await read()),positions=new Set();
 for(let t=0;t<30000;t+=1000){
  await page.clock.runFor(1000);
  expect(await page.evaluate(()=>Date.now())).toBe(wall);
  await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-scene-state','ready');
  const s=await snapshotGarden(page);
  expect(s.birds).toHaveLength(5);
  expect(s.birds.every(b=>b.hit)).toBe(true);
  positions.add(JSON.stringify(s.birds.map(b=>b.point)));
 }
 expect(positions.size).toBeGreaterThan(1);
 expect(engine.serializeWorld(await read())).toBe(before);
});
// A real queued visitor is a sixth native button, not decoration. Do not
// trade away any of the five familiar birds to make the newcomer fit.
for(const id of ['komorebi','mizukagami'])test(`visitor joins five gathering birds without obscuring a touch box ${id}`,async({page})=>{
 const {encounterSystem}=await import('../../src/encounters.js');
 const entry=encounterSystem.catalog.find(e=>e.gardenEvent.gardenIds.includes(id));
 expect(entry).toBeTruthy();
 await setup(page,id,390,true,false,{height:844,prepareWorld(w){
  w.encounters.garden.guestGardenId=id;w.encounters.queue=[entry.id];
 }});
 const ids=(await snapshotGarden(page)).birds.map(b=>b.id);
 expect(ids).toHaveLength(6);expect(ids).toContain(entry.id);
 for(let t=0;t<15000;t+=500){
  await page.clock.runFor(500);
  await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-scene-state','ready');
  const s=await snapshotGarden(page);
  expect(s.birds.map(b=>b.id)).toEqual(ids);
  for(const b of s.birds){
   expect(b.hit,JSON.stringify(b)).toBe(true);
   expect(b.rect.width).toBeGreaterThanOrEqual(44-0.0001);
   if(b.rect.width<44)expect(b.actorStyle).toMatch(/(?:^|;)\s*width:\s*44px(?:;|$)/);
   expect(b.rect.height).toBeGreaterThanOrEqual(44);
  }
  for(let i=0;i<s.birds.length;i++)for(let j=i+1;j<s.birds.length;j++){
   const a=s.birds[i].rect,b=s.birds[j].rect;
   expect(Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)),JSON.stringify({id,t,a,b})).toBe(0);
  }
 }
});
