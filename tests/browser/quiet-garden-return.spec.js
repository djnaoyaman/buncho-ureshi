import {test,expect} from '@playwright/test';
import {setup} from '../fixtures/garden-terrain-browser.js';
import {travelTo} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {syncCollectionEndings} from '../../src/collection-endings.js';

test.use({hasTouch:true,reducedMotion:'reduce'});
const save=page=>page.evaluate(()=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('world','readonly'),q=t.objectStore('world').get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error);};
}));
const exit=page=>page.locator('.game-panel-overlay[open] .game-overlay-head [data-home-icon]');
const stage=page=>page.locator('.finch-garden-stage');
const toggle=page=>page.locator('.game-scene-controls-toggle');
const overlap=(a,b)=>a&&b&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5;
async function inspect(page){
 return page.evaluate(()=>{
  const box=n=>n.getBoundingClientRect().toJSON();
  const hit=n=>{const r=box(n);return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));};
  const home=document.querySelector('.game-panel-overlay[open] .game-overlay-head [data-home-icon]'),label=home.querySelector('.game-route-label');
  return {home:box(home),label:box(label),text:label.innerText,font:parseFloat(getComputedStyle(home).fontSize),clip:getComputedStyle(label).clipPath,hit:hit(home),toggle:box(document.querySelector('.game-scene-controls-toggle')),
    birds:[...document.querySelectorAll('.finch-garden-image-plane>button')].map(n=>{const label=n.querySelector(':scope>.finch-friend-name,:scope>span:not(.garden-bird-sprite)');return {box:box(n),label:label?box(label):null,hit:hit(n)};})};
 });
}
for(const [width,height,font,id,roster] of [[320,568,16,'komorebi',false],[375,667,16,'mizukagami',false],[320,568,32,'komorebi',false],[320,568,32,'mizukagami','maximum']])test(`quiet return keeps native targets and saves ${width}x${height} ${font}px ${id} ${roster}`,async({page},info)=>{
 await setup(page,id,width,false,roster,{nativeSource:true,height,prepareWorld:w=>{w.paused=true;}});
 await page.evaluate(px=>document.documentElement.style.fontSize=px+'px',font);await page.clock.runFor(350);
 const compact=roster==='maximum';
 await expect(stage(page)).toHaveAttribute('data-garden-density',compact?'compact':'regular');
 await expect(toggle(page)).toHaveAttribute('aria-expanded','true');
 await expect(exit(page)).toHaveAccessibleName('おうちへ');
 const open=await inspect(page),before=await save(page);
 expect(open.home.top).toBeLessThan(50);expect(open.hit).toBe(true);
 await toggle(page).tap();await expect(toggle(page)).toHaveAttribute('aria-expanded','false');
 const quiet=await inspect(page);
 expect(quiet.hit).toBe(true);expect(quiet.home.width).toBeGreaterThanOrEqual(44);expect(quiet.home.height).toBeGreaterThanOrEqual(44);
 expect(quiet.home.left).toBeGreaterThanOrEqual(0);expect(quiet.home.right).toBeLessThanOrEqual(width+.5);
 expect(quiet.birds.length).toBe(open.birds.length);
 for(const b of quiet.birds){expect(b.hit).toBe(true);expect(overlap(quiet.home,b.box)).toBe(false);expect(overlap(quiet.home,b.label)).toBe(false);}
 expect(overlap(quiet.home,quiet.toggle)).toBe(false);
 if(compact){expect(quiet.home).toEqual(open.home);}
 else{
  expect(quiet.home.top).toBeGreaterThanOrEqual(height-68);expect(quiet.home.bottom).toBeLessThanOrEqual(height+.5);
  expect(quiet.text).toBe('おうちへ');expect(quiet.clip).toBe('none');expect(quiet.font).toBeGreaterThanOrEqual(font===32?28:14);
  expect(quiet.label.width).toBeGreaterThanOrEqual(4*quiet.font-.5);
  expect(quiet.label.left).toBeGreaterThanOrEqual(quiet.home.left);expect(quiet.label.right).toBeLessThanOrEqual(quiet.home.right);
  expect(quiet.label.top).toBeGreaterThanOrEqual(quiet.home.top);expect(quiet.label.bottom).toBeLessThanOrEqual(quiet.home.bottom);
 }
 expect(await save(page)).toEqual(before);
 await page.screenshot({path:info.outputPath('quiet-garden-return.png')});
 await toggle(page).tap();await expect(toggle(page)).toHaveAttribute('aria-expanded','true');
 expect((await inspect(page)).home).toEqual(open.home);
 expect(await save(page)).toEqual(before);
 await toggle(page).tap();await expect(toggle(page)).toHaveAttribute('aria-expanded','false');
 const expected=structuredClone(before);travelTo(expected,'home');encounterSystem.leaveGarden(expected,{worldId:expected.worldId,revision:expected.revision});syncCollectionEndings(expected);
 await exit(page).tap();
 await expect(page.locator('.game-app')).toHaveAttribute('data-panel','garden');
 await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
 await expect.poll(()=>save(page)).toEqual(expected);
 if(!compact&&font===16){
  // The room's existing garden entry must still work following the new exit.
  if(await toggle(page).getAttribute('aria-expanded')==='false')await toggle(page).tap();
  const garden=page.locator('.game-main .game-field-nav [data-game-panel=outdoors]');await expect(garden).toBeVisible();
  await garden.tap();await expect(stage(page)).toHaveAttribute('data-scene-state','ready');
 }
});
