import {test,expect} from '@playwright/test';
import {createWorld,createBird,advanceTicks,fieldBirds,validateWorld,endHomeVisits,economyToken,DECOR_COLORS,DECOR_TIERS,equipDecoration} from '../../src/engine.js';
const NOW=Date.UTC(2026,11,17,1);
async function record(page,world){return page.evaluate(w=>new Promise((resolve,reject)=>{const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('world',w?'readwrite':'readonly'),s=t.objectStore('world'),r=w?s.put(w,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=t.onabort=()=>reject(t.error)};}),world);}
test.use({hasTouch:true});
async function start(page,w,width,height,motion=false){
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:motion?'no-preference':'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
}
async function openControls(page){const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();await expect(toggle).toHaveAttribute('aria-expanded','true');}
const bird=page=>page.locator('.game-room[data-field=home] button[data-bird-id=b1]');
async function measure(page){
 const photo=page.locator('.game-room[data-field=home] .furnishing-bath image[data-photo-image]');
 if(await photo.count())await expect(photo).toHaveAttribute('data-photo-image','ready');
 return bird(page).evaluate(e=>{
  const room=e.closest('.game-room'),water=[...room.querySelectorAll('.furnishing-bath .game-home-water')].find(e=>e.getBoundingClientRect().width>0&&e.closest('[data-photo-fallback]')?.getAttribute('display')!=='none'&&e.closest('[data-photo-active]')?.getAttribute('display')!=='none'),b=water.getBoundingClientRect(),p=e.getBoundingClientRect(),l=e.querySelector('.game-home-role').getBoundingClientRect();
  const dist=Math.hypot(p.x+p.width*.54-b.x-b.width/2,p.y+p.height*.975-b.y-b.height/2)/innerWidth;
  const hit=[[0,0],[18,0],[-18,0],[0,18],[0,-18]].every(([dx,dy])=>e.contains(document.elementFromPoint(p.x+p.width/2+dx,p.y+p.height/2+dy)));
  const obstacles=[...document.querySelectorAll('.game-scene-toolbar button,.game-field-nav button,.game-bottom-dock button,.game-scene-controls-toggle,.game-main > .game-auto-gift,.game-main > [data-adoption-open]')].filter(o=>o.getClientRects().length&&getComputedStyle(o).visibility!=='hidden');
  const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
  return {hit,dist,clear:l.width>0&&l.height>0&&l.left>=0&&l.right<=innerWidth+1&&l.top>=0&&l.bottom<=innerHeight+1&&!obstacles.some(o=>overlap(l,o.getBoundingClientRect()))};
 });
}
for(const [i,color] of DECOR_COLORS.entries())test(`natural solo bath reaches ${color.id} bowl and preserves the name`,async({page})=>{
 const w=createWorld(NOW,1);advanceTicks(w,2);assertSolo(w);
 const tier=DECOR_TIERS[i%DECOR_TIERS.length].id,item={id:`bath-${color.id}-${tier}`,slot:'bath',color:color.id,tier};
 w.decor.lifetimePoints=400; // Synthetic level 6, to permit all three existing tiers.
 if(!w.decor.inventory.some(x=>x.id===item.id))w.decor.inventory.push(item);
 equipDecoration(w,item.id);w.paused=true;w.lastUpdated=NOW;w.settings.motion=false;w.settings.careSound=false;validateWorld(w);
 await start(page,w,i%2?390:320,i%2?844:501);
 await expect(bird(page)).toHaveAttribute('data-action','bath');
 await expect(page.locator('.furnishing-bath svg')).toHaveAttribute('data-form',String(i));
 for(const font of [16,32]){
  await page.evaluate(font=>{document.documentElement.style.fontSize=font+'px';dispatchEvent(new Event('resize'));},font);
  for(const open of [true,false]){
   const toggle=page.locator('.game-scene-controls-toggle');if((await toggle.getAttribute('aria-expanded')==='true')!==open)await toggle.tap();
   await expect.poll(async()=>{const m=await measure(page);return m.hit&&m.clear&&m.dist<=.12;}).toBe(true);
  }
 }
 await bird(page).tap();await expect(page.locator('#game-sheet-title')).toHaveText(w.birds[0].name);
 expect(await record(page)).toEqual(w);
});
function assertSolo(w){
 const r=endHomeVisits(w,economyToken(w),NOW);expect(r.changed).toBe(true);
 expect(fieldBirds(w).map(b=>[b.id,b.action.kind])).toEqual([['b1','bath']]);
}
async function buttons(page){
 return page.evaluate(()=>[...document.querySelectorAll('.game-scene-controls-toggle,.game-field-nav button,.game-scene-toolbar button,.game-bottom-dock button')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect();return [e.id||e.dataset.gamePanel||e.dataset.birdStep||e.dataset.gameField||e.className,Math.round(r.x*10)/10,Math.round(r.y*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];}));
}
for(const [width,height] of [[320,501],[390,550],[390,844]])test(`peer tick enters and exits the bath without moving controls ${width}x${height}`,async({page})=>{
 const w=createWorld(NOW,1);advanceTicks(w,5);w.paused=false;w.lastUpdated=NOW;w.settings.motion=true;w.settings.careSound=false;validateWorld(w);
 expect(fieldBirds(w).map(b=>b.action.kind)).toEqual(['play','play']);
 await start(page,w,width,height,true);await openControls(page);
 await page.evaluate(()=>{document.documentElement.style.fontSize='32px';dispatchEvent(new Event('resize'));});
 await expect(bird(page)).toHaveAttribute('data-action','play');
 await page.waitForTimeout(120);const controls=await buttons(page);expect(controls.length).toBeGreaterThan(5);
 const before=await record(page);expect(before).toEqual(w);
 const next=structuredClone(before);advanceTicks(next,1);validateWorld(next);expect(fieldBirds(next).map(b=>b.action.kind)).toEqual(['bath','bath']);
 await record(page,next);
 await expect(bird(page)).toHaveAttribute('data-action','bath',{timeout:12000});
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect.poll(()=>buttons(page)).toEqual(controls);
 const pair=await page.locator('.game-room[data-field=home] button[data-game-scene-select]').evaluateAll(es=>es.map(e=>({id:e.dataset.birdId,r:e.getBoundingClientRect().toJSON(),anchor:e.dataset.tallAnchor})));
 expect(pair).toHaveLength(2);expect(pair.every(b=>Number(b.anchor.split('-').at(-1))>=8)).toBe(true);
 expect(Math.abs(pair[0].r.x-pair[1].r.x)/width).toBeLessThan(.23);
 expect(await record(page)).toEqual(next);
 const last=structuredClone(next);advanceTicks(last,1);validateWorld(last);expect(fieldBirds(last).map(b=>b.action.kind)).toEqual(['play','play']);
 await record(page,last);await expect(bird(page)).toHaveAttribute('data-action','play',{timeout:12000});
 await expect.poll(()=>buttons(page)).toEqual(controls);expect(await record(page)).toEqual(last);
});

for(const [width,height] of [[320,501],[390,550],[320,568],[390,844]])for(const count of [1,9])test(`the sole adult and hand remain reachable when ${count} young occupy the nest at ${width}x${height}`,async({page})=>{
 const w=createWorld(NOW,545);w.paused=true;w.settings.motion=false;w.settings.careSound=false;validateWorld(w);
 await start(page,w,width,height);
 const occupied=structuredClone(w);
 const young=Array.from({length:count},(_,i)=>createBird(occupied,{home:'resident',stage:i%2?'egg':'chick',name:`こども${i+1}`}));
 validateWorld(occupied);
 const toggle=page.locator('.game-scene-controls-toggle');
 async function load(world){
  await record(page,world);await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 }
 async function states(){
  const results=[];
  for(const font of [16,32]){
   await page.evaluate(font=>{document.documentElement.style.fontSize=font+'px';dispatchEvent(new Event('resize'));},font);
   for(const open of [false,true]){
    if((await toggle.getAttribute('aria-expanded')==='true')!==open)await toggle.tap();
    await expect.poll(async()=>{const m=await measure(page);return m.hit&&m.clear;}).toBe(true);
    const hand=await toggle.boundingBox(),adult=await bird(page).boundingBox();
    const nests=await page.locator('.game-room[data-field=home] .game-nestling').evaluateAll(es=>es.map(e=>({id:e.dataset.birdId,r:e.getBoundingClientRect().toJSON(),label:!!e.querySelector('.game-home-role')?.getClientRects().length})));
    for(const n of nests){const r=n.r;expect(r.left).toBeGreaterThanOrEqual(-1);expect(r.right).toBeLessThanOrEqual(width+1);expect(r.top).toBeGreaterThanOrEqual(-1);expect(r.bottom).toBeLessThanOrEqual(height+1);expect(n.label).toBe(false);}
    results.push({hand,adult,nests:nests.map(n=>n.id)});
   }
  }
  return results;
 }
 const before=await states();expect(await record(page)).toEqual(w);
 await load(occupied);
 const after=await states(),ids=young.map(b=>b.id).sort();
 for(let i=0;i<before.length;i++){
  for(const key of ['hand','adult'])for(const axis of ['x','y','width','height'])expect(Math.abs(before[i][key][axis]-after[i][key][axis]),`${key} ${axis}`).toBeLessThan(1);
  expect(after[i].nests.sort()).toEqual(ids);
 }
 await bird(page).tap();await expect(page.locator('#game-sheet-title')).toHaveText(w.birds[0].name);
 expect(await record(page)).toEqual(occupied);
});
