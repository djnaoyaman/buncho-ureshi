import {test,expect} from '@playwright/test';
import {validateWorld,createWorld,advanceTo,homeReunion,inviteHomeReunion,economyToken} from '../../src/engine.js';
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

test('a 45-second visitor can invite the same guest and choose to live together without waiting for a tick',async({page})=>{
 const day=86400000,t=NOW+day;
 await page.setViewportSize({width:375,height:667});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));},t+day);
 await page.goto('');
 const w=createWorld(NOW);advanceTo(w,NOW+45000);advanceTo(w,t);
 const offer=homeReunion(w,t);
 expect(inviteHomeReunion(w,offer.id,economyToken(w),t).changed).toBe(true);
 advanceTo(w,t+45000);validateWorld(w);await saveWorld(page,w);
 await page.goto('game/');await ready(page);
 await page.locator('[data-reunion="b2"]').click();
 const profile=page.locator('[data-reunion-profile]');
 await expect(profile).toBeVisible();
 await profile.click();
 const guest=await saveWorld(page);
 expect(guest.birds.find(b=>b.id==='b2').home).toBe('visitor');
 await page.locator('[data-game-action="adopt"]').click();
 await expect.poll(async()=>(await saveWorld(page)).birds.find(b=>b.id==='b2').home).toBe('resident');
 const home=await saveWorld(page);validateWorld(home);
 expect(home.birds.filter(b=>b.id==='b2')).toHaveLength(1);
 expect(home.tick).toBe(guest.tick);
});
