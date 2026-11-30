import {test,expect} from '@playwright/test';
import {validateWorld} from '../../src/engine.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';

function saveWorld(page,world){
 return page.evaluate(w=>new Promise((resolve,reject)=>{
  const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');
  q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world',w?'readwrite':'readonly'),s=tx.objectStore('world'),row=w?s.put(w,'current'):s.get('current');tx.oncomplete=()=>{resolve(row.result);db.close();};tx.onerror=()=>reject(tx.error);};
 }),world);
}
async function openHelp(page){
 const controls=page.locator('.game-scene-controls-toggle');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 await page.locator('[data-game-open-menu]').click();await page.locator('[data-game-panel=help]').click();
}
test.use({hasTouch:true});
for(const [width,height] of [[320,568],[390,844]])test(`repeatable tutorial, touch, keyboard focus and exact save isolation at ${width}`,async({page})=>{
 await page.setViewportSize({width,height});
 await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;},NOW);
 await page.goto('');
 const w=colorPlayWorld();w.paused=true;validateWorld(w);await saveWorld(page,w);
 await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const key='buncho.first-care-guide.v1';
 const before=await saveWorld(page),guide=await page.evaluate(k=>localStorage.getItem(k),key);
 await openHelp(page);
 const start=page.locator('[data-care-practice=start]');
 const rect=await start.boundingBox();
 expect(rect.y).toBeLessThan(height);expect(rect.height).toBeGreaterThanOrEqual(44);
 await start.click();
 const title=page.locator('#care-practice-title');
 await expect(title).toBeFocused();
 const screen=page.locator('[data-care-practice-screen]');
 await expect(screen.locator('img.care-learn-bird')).toHaveJSProperty('complete',true);
 await expect.poll(()=>screen.locator('img.care-learn-bird').evaluate(e=>e.naturalWidth)).toBeGreaterThan(0);
 const flow=[['begin',1],['bird',101],['continue',2],['food',102],['continue',3],['call',103],['continue',4],['clean',104],['continue',5],['garden',205],['choose',105],['continue',6],['safe',106],['continue',7]];
 for(const [name,step] of flow){
  const action=page.locator('[data-care-practice='+name+']');
  const r=await action.boundingBox();
  expect(r.height).toBeGreaterThanOrEqual(43.9);
  expect(r.y+r.height).toBeLessThanOrEqual(height+1);
  expect(await action.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})).toBe(true);
  if(width===390)await action.tap();else{await action.focus();await action.press('Enter');}
  await expect(screen).toHaveAttribute('data-care-practice-screen',String(step));
  await expect(title).toBeFocused();
  expect(await screen.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  if(step===102)await expect(screen.locator('meter').first()).toHaveAttribute('value','100');
 }
 await page.locator('[data-care-practice=map]').click();
 await page.locator('[data-care-practice=go-6]').click();
 await expect(screen).toHaveAttribute('data-care-practice-screen','6');
 await page.locator('[data-care-practice=exit]').click();
 await expect(start).toBeFocused();await start.click();
 await page.keyboard.press('Escape');await expect(page.locator('[data-care-practice-screen]')).toHaveCount(0);
 await openHelp(page);await expect(start).toBeVisible();
 expect(await saveWorld(page)).toEqual(before);
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(guide);
});
