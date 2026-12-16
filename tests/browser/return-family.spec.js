import {test,expect} from '@playwright/test';
import {validateWorld,createWorld} from '../../src/engine.js';
import {COLOR_PLAY_NOW as NOW} from '../fixtures/color-play.js';
const GUIDE_KEY='buncho.first-care-guide.v1';
const state=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),GUIDE_KEY);
async function ready(page){await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');}
async function saveWorld(page,w){
 return page.evaluate(w=>new Promise((resolve,reject)=>{
  const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');
  q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world',w?'readwrite':'readonly'),s=tx.objectStore('world'),row=w?s.put(w,'current'):s.get('current');tx.oncomplete=()=>{resolve(row.result);db.close();};tx.onerror=()=>reject(tx.error);};
 }),w);
}
async function start(page, gap){
 await page.setViewportSize({width:375,height:667});
 await page.addInitScript(now=>{ Date.now=()=>now;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false})); },NOW+gap);
 await page.goto('');
 const w=createWorld(NOW);
 await saveWorld(page,w);await page.goto('game/');await ready(page);return w;
}
test('a missed first guest can be invited from the return card once',async({page})=>{
 const w=await start(page,86400000);
 const invite=page.locator('[data-reunion="first"]');
 await expect(invite).toBeVisible();
 await invite.click();
 await expect(invite).toHaveCount(0);
 const saved=await saveWorld(page);validateWorld(saved);
 expect(saved.birds.filter(b=>b.home==='visitor').map(b=>b.id)).toEqual(['b2']);
 expect(saved.worldId).toBe(w.worldId);
});
test('time confirmation is durable without a silent family loss',async({page})=>{
 const w=await start(page,61*86400000);
 const clock=page.locator('.game-family-clock');
 await expect(clock).toBeVisible();
 const held=await saveWorld(page);validateWorld(held);
 expect(held.tick).toBe(w.tick);
 await page.reload();await ready(page);
 await expect(clock).toBeVisible();
 await clock.getByRole('button',{name:'日付をたしかめたよ'}).click();
 await expect(clock).toHaveCount(0);
 const confirmed=await saveWorld(page);validateWorld(confirmed);
 expect(confirmed.tick).toBe(w.tick);
 expect(confirmed.birds[0].id).toBe(w.birds[0].id);
 expect(confirmed.birds[0].home).toBe('resident');
});
