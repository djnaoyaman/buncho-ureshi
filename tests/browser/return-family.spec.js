import {test,expect} from '@playwright/test';
import {validateWorld,createWorld,renameBird,feedBird,advanceTo,homeReunion,inviteHomeReunion,economyToken} from '../../src/engine.js';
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
test('a saved meal appears once, with its own date and safely displayed bird name',async({page})=>{
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));},NOW+86400000);
 await page.goto('');
 const w=createWorld(NOW);
 renameBird(w,'b1','<b>おもち</b>');
 expect(feedBird(w,'b1',NOW).changed).toBe(true);
 await saveWorld(page,w);await page.goto('game/');await ready(page);
 const note=page.locator('.game-return-memory');
 await expect(note).toBeVisible();
 const letter=page.locator('.game-welcome');
 await expect.poll(()=>letter.locator('.game-letter-portrait img').evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
 const rect=await letter.boundingBox();
 expect(rect.y).toBeGreaterThan(568/2);
 expect(rect.y+rect.height).toBeLessThanOrEqual(568);
 expect(await letter.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1)).toBe(true);
 await expect(page.locator('#game-welcome-close')).toBeInViewport();
 const handle=page.locator('.game-scene-controls-toggle');
 if(await handle.isVisible()){
  const h=await handle.boundingBox();
  expect(h.x+h.width<=rect.x||h.y+h.height<=rect.y).toBe(true);
 }
 await expect(note.locator('time')).toHaveText('きのうのこと');
 await expect(note).toContainText('<b>おもち</b>「ごはん、ありがとう。ぴっ♪」');
 await expect(note.locator('b')).toHaveCount(0);
 await expect(page.locator('[data-reunion="first"]')).toBeVisible();
 const reports=page.locator('.game-away-fold');
 await expect(reports.locator('ul')).toBeHidden();
 await reports.locator('summary').click();
 await expect(reports.locator('li').first()).toBeVisible();
 await reports.locator('summary').click();
 await page.locator('#game-welcome-close').click();
 await expect(note).toHaveCount(0);
 await page.reload();await ready(page);await expect(note).toHaveCount(0);
});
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
