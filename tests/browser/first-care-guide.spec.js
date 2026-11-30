import {test,expect} from '@playwright/test';
import {validateWorld} from '../../src/engine.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';
const GUIDE_KEY='buncho.first-care-guide.v1';
const state=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),GUIDE_KEY);
async function ready(page){await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');}
async function saveWorld(page,w){
 return page.evaluate(w=>new Promise((resolve,reject)=>{
  const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');
  q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world',w?'readwrite':'readonly'),s=tx.objectStore('world'),row=w?s.put(w,'current'):s.get('current');tx.oncomplete=()=>{resolve(row.result);db.close();};tx.onerror=()=>reject(tx.error);};
 }),w);
}
async function setup(page,width=390,height=844){
 await page.setViewportSize({width,height});
 await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
}
for(const [width,height] of [[320,568],[430,880]])test(`real new save starts with Ed and resumes an optional first care at ${width}`,async({page})=>{
 await setup(page,width,height);await page.goto('game/');await ready(page);
 const offer=page.locator('[data-first-care-step=offer]'),bird=page.locator('button[data-game-scene-select][data-bird-id=b1]');
 await expect(offer).toContainText('エド');
 await expect(bird).toBeVisible();
 const [a,b]=await Promise.all([offer.boundingBox(),bird.boundingBox()]);
 expect(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y).toBe(true);
 await offer.getByRole('button',{name:'はじめる'}).click();
 await expect(page.locator('[data-first-care-step=look]')).toBeVisible();
 await page.locator('[data-first-care=hide]').click();
 expect((await state(page)).step).toBe('look');
 await page.reload();await ready(page);
 await expect(page.locator('[data-first-care-step]')).toHaveCount(0);
 await page.locator('[data-first-care=resume]').click();await bird.click();
 const sheet=page.locator('.game-bird-sheet');await expect(sheet.locator('[data-first-care-step=care]')).toBeVisible();
 const before=await saveWorld(page);
 await sheet.locator('#game-talk-call').click();
 await expect(sheet.locator('[data-first-care-step=done]')).toBeVisible();
 expect((await state(page)).step).toBe('done');
 const afterCare=await saveWorld(page);
 expect(afterCare.worldId).toEqual(before.worldId);
 expect(afterCare.birds[0].name).toEqual('エド');
 await sheet.locator('[data-first-care=finish]').click();
 expect(await saveWorld(page)).toEqual(afterCare);
 await page.reload();await ready(page);
 await expect(page.locator('[data-first-care-step]')).toHaveCount(0);
});
test('a populated save is never interrupted; Help can replay without renaming or writing progress',async({page})=>{
 await setup(page);await page.goto('');
 const w=colorPlayWorld();w.paused=true;w.birds[0].name=w.birds[0].naming.assignedName='こはな';w.birds[0].needs.food=100;validateWorld(w);
 await saveWorld(page,w);await page.goto('game/');await ready(page);
 expect(await state(page)).toBeNull();await expect(page.locator('[data-first-care-step]')).toHaveCount(0);
 const controls=page.locator('.game-scene-controls-toggle');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 await page.locator('[data-game-open-menu]').click();await page.locator('[data-game-panel=help]').click();
 await page.locator('[data-first-care=replay]').click();
 await expect(page.locator('[data-first-care-step=look]')).toContainText('こはな');
 await page.locator('button[data-game-scene-select][data-bird-id=b1]').click();
 const sheet=page.locator('.game-bird-sheet');
 await expect(sheet.locator('[data-first-care-step=care]')).toContainText('ごはんを いそがなくても');
 const before=await saveWorld(page);
 await sheet.locator('[data-first-care=skip]').click();
 expect(await state(page)).toBeNull();expect(await saveWorld(page)).toEqual(before);
});
