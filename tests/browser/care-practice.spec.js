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
for(const [width,height] of [[320,568],[390,844]])test(`repeatable tutorial, keyboard focus and exact save isolation at ${width}`,async({page})=>{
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
 const image=page.locator('[data-care-practice-screen] img');
 await expect.poll(()=>image.evaluate(e=>e.naturalWidth)).toBeGreaterThan(0);
 for(const [name,step] of [['bird',1],['food',2],['call',3],['restart',0]]){
  const action=page.locator('[data-care-practice='+name+']');
  await action.focus();await action.press('Enter');
  await expect(page.locator('[data-care-practice-screen]')).toHaveAttribute('data-care-practice-screen',String(step));
  await expect(title).toBeFocused();
 }
 await page.locator('[data-care-practice=exit]').click();
 await expect(start).toBeFocused();await start.click();
 await page.keyboard.press('Escape');await expect(page.locator('[data-care-practice-screen]')).toHaveCount(0);
 await openHelp(page);await expect(start).toBeVisible();
 expect(await saveWorld(page)).toEqual(before);
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(guide);
});
