import {test,expect} from '@playwright/test';
import {createBird,renameBird,validateWorld} from '../../src/engine.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';

test.use({hasTouch:true,reducedMotion:'reduce'});
const record=(page,w)=>page.evaluate(w=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('buncho-ureshi-garden-v1',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('world',w?'readwrite':'readonly'),s=t.objectStore('world'),q=w?s.put(w,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)};
}),w);
const room=page=>page.locator('.game-main .game-room[data-field="home"]');
const nav=page=>page.locator('.game-main .game-field-nav');
const garden=page=>nav(page).locator('[data-game-panel="outdoors"]');
const toggle=page=>page.locator('.game-scene-controls-toggle');
const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5;
async function inspect(page){
 return page.evaluate(()=>{
  const box=n=>n.getBoundingClientRect().toJSON(),visible=n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden';
  const hit=n=>{const r=box(n);return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));};
  const a=document.querySelector('.game-field-nav [data-game-panel="outdoors"]'),label=a.querySelector('.game-nav-miniature-label');
  const others=[...document.querySelectorAll('.game-room-bird,.game-home-role,.game-scene-controls-toggle,.game-scene-caption,.game-first-care,.game-first-care-resume,.game-welcome,.game-save-strip,.life-game-notice,.game-gem-drop,[data-gem-collect],.game-world-title,.game-world-exit')].filter(visible);
  return {route:box(a),label:box(label),text:label.innerText,font:parseFloat(getComputedStyle(a).fontSize),hit:hit(a),others:others.map(n=>({box:box(n),type:n.className})),birds:[...document.querySelectorAll('.game-room-bird')].filter(visible).map(n=>({id:n.dataset.birdId,box:box(n),hit:hit(n)}))};
 });
}
for(const [width,height,font,count,guide,shortcut,action='rest'] of [
 [320,568,16,1,false,true],[375,667,16,3,false,true],
 [320,667,32,3,false,true],[402,874,16,1,false,true],
 [430,932,32,3,false,true],[440,956,16,1,false,true,'bath'],
 [480,741,16,1,false,true],[600,1000,32,3,false,true],
 [430,932,16,9,false,false],
 [430,932,16,1,true,false],[601,900,16,1,false,false],
 [430,740,16,1,false,false],
 [320,568,16,1,true,false],
])test(`quiet home garden route ${width}x${height} ${font}px ${count} bird(s) guide=${guide} action=${action}`,async({page},info)=>{
 const w=colorPlayWorld();
 for(let i=1;i<count;i++)createBird(w,{home:'resident'});
 w.birds.forEach((b,i)=>{renameBird(w,b.id,(['もち','はな','ゆき'][i]??('ことり'+i)));b.action={kind:action,target:null,startedTick:0};});
 validateWorld(w);
 await page.setViewportSize({width,height});
 await page.addInitScript(({now,guide,id})=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
  if(guide)localStorage.setItem('buncho.first-care-guide.v1',JSON.stringify({worldId:id,step:'offer',shown:true}));
 },{now:NOW,guide,id:w.worldId});
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await page.evaluate(font=>{document.documentElement.style.fontSize=font+'px';window.dispatchEvent(new Event('resize'));},font);
 await expect(room(page).locator('button.game-room-bird')).toHaveCount(count);
 if(guide)await expect(page.locator('.game-main>.game-first-care')).toHaveCount(1);
 if(await toggle(page).getAttribute('aria-expanded')==='false')await toggle(page).tap();
 await expect(toggle(page)).toHaveAttribute('aria-expanded','true');
 await expect(garden(page)).toBeVisible();
 const open=await inspect(page),before=await record(page);
 await toggle(page).tap();
 await expect(toggle(page)).toHaveAttribute('aria-expanded','false');
 if(shortcut){
  await expect(room(page)).toHaveAttribute('data-portrait-packing',width<=400?/^rail/:'normal');
  await expect(garden(page)).toBeVisible();
  await expect(garden(page)).toHaveAccessibleName('おにわへ遊びに行く');
  await expect(nav(page).locator('button:not([data-game-panel="outdoors"])').first()).toBeHidden();
  await expect(nav(page).locator('button:not([data-game-panel="outdoors"])').last()).toBeHidden();
  const quiet=await inspect(page);
  expect(quiet.hit).toBe(true);
  expect(quiet.route.width).toBeGreaterThanOrEqual(44);expect(quiet.route.height).toBeGreaterThanOrEqual(44);
  expect(quiet.route.top).toBeGreaterThanOrEqual(height-60);expect(quiet.route.bottom).toBeLessThanOrEqual(height+.5);
  expect(quiet.route.left).toBeGreaterThanOrEqual(0);expect(quiet.route.right).toBeLessThanOrEqual(width+.5);
  expect(quiet.text).toBe('おにわ');expect(quiet.font).toBeGreaterThanOrEqual(font===32?28:14);
  expect(quiet.label.left).toBeGreaterThanOrEqual(quiet.route.left);expect(quiet.label.right).toBeLessThanOrEqual(quiet.route.right);
  expect(quiet.label.top).toBeGreaterThanOrEqual(quiet.route.top);expect(quiet.label.bottom).toBeLessThanOrEqual(quiet.route.bottom);
  for(const item of quiet.others)expect(overlap(quiet.route,item.box),item.type).toBe(false);
  expect(quiet.birds.map(({id,box})=>({id,box}))).toEqual(open.birds.map(({id,box})=>({id,box})));
  for(const b of quiet.birds)expect(b.hit).toBe(true);
  await page.screenshot({path:info.outputPath('quiet-home-outbound.png')});
 }else await expect(garden(page)).toBeHidden();
 expect(await record(page)).toEqual(before);
 await toggle(page).tap();await expect(toggle(page)).toHaveAttribute('aria-expanded','true');
 await expect(garden(page)).toBeVisible();
 expect((await inspect(page)).route).toEqual(open.route);
 expect(await record(page)).toEqual(before);
 if(shortcut){
  await toggle(page).tap();await expect(toggle(page)).toHaveAttribute('aria-expanded','false');
  await garden(page).tap();
  await expect(page.locator('.game-app')).toHaveAttribute('data-panel','outdoors');
  await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-scene-state','ready');
  await expect(page.locator('.game-panel-overlay[open] .game-overlay-head [data-home-icon]')).toBeVisible();
 }
});
