import {test,expect} from '@playwright/test';
import {validateWorld,createBird,renameBird} from '../../src/engine.js';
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
 const toggle=page.locator('.game-scene-controls-toggle');
 await expect(toggle).toHaveAttribute('aria-expanded','false');
 await expect(sheet.locator('[data-first-care=finish]')).toHaveAccessibleName('あそびを えらぶ');
 await sheet.locator('[data-first-care=finish]').click();
 await expect(toggle).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('.game-main .game-field-nav [data-game-panel=outdoors]')).toBeFocused();
 for(const destination of ['.game-field-nav [data-game-panel=outdoors]','.game-bottom-dock [data-game-panel=family]','#game-open-bird','#game-nav-open']){
  const button=page.locator('.game-main '+destination);
  await expect(button).toBeInViewport({ratio:.99});
  await button.click({trial:true});
 }
 expect(await saveWorld(page)).toEqual(afterCare);
 await toggle.click();await expect(toggle).toHaveAttribute('aria-expanded','false');
 await page.reload();await ready(page);
 await expect(toggle).toHaveAttribute('aria-expanded','false');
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

test('the portrait reaches the named bird, even with two birds and a resumed guide at 320px',async({page})=>{
 await setup(page,320,568);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('');
 const w=colorPlayWorld(),name='こゆきと<あずき>のなかま';
 renameBird(w,'b1',name);
 createBird(w,{home:'resident',stage:'adult',name:'ふう'});
 validateWorld(w);
 await saveWorld(page,w);
 await page.evaluate(({key,worldId})=>localStorage.setItem(key,JSON.stringify({worldId,step:'look',shown:true})),{key:GUIDE_KEY,worldId:w.worldId});
 await page.goto('game/');await ready(page);
 const guide=page.locator('.game-main > .game-first-care'),meet=guide.getByRole('button',{name:name+'と ふれあう',exact:true});
 await expect(meet).toBeInViewport({ratio:1});
 await expect.poll(()=>meet.locator('img').evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
 expect((await meet.boundingBox()).height).toBeGreaterThanOrEqual(48);
 expect(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 const birds=page.locator('button.game-room-bird');
 await expect(birds).toHaveCount(2);
 const r=await guide.boundingBox();
 for(const b of await birds.all()){
  const p=await b.boundingBox();
  expect(p.y+p.height).toBeLessThan(r.y);
 }
 const handle=await page.locator('.game-scene-controls-toggle').boundingBox();
 expect(handle.x+handle.width).toBeLessThanOrEqual(r.x);
 const before=await saveWorld(page);
 await meet.click();
 await expect(page.locator('#game-sheet-title')).toHaveText(name);
 await expect(page.locator('[data-first-care-step=care]')).toBeVisible();
 await page.locator('#game-sheet-close').click();
 await expect(meet).toBeVisible();
 await guide.locator('[data-first-care=hide]').click();
 await page.reload();await ready(page);
 await page.locator('[data-first-care=resume]').click();
 await meet.click();
 await expect(page.locator('#game-sheet-title')).toHaveText(name);
 expect((await state(page)).step).toBe('care');
 expect(await saveWorld(page)).toEqual(before);
});

test.describe('first care by touch',()=>{
 test.use({hasTouch:true,viewport:{width:375,height:667},screen:{width:375,height:667},isMobile:true});
 test('tapping the picture opens care without counting as a meal',async({page})=>{
  await setup(page,375,667);
  await page.goto('game/');await ready(page);
  await page.locator('[data-first-care=begin]').tap();
  const before=await saveWorld(page);
  const meet=page.getByRole('button',{name:'エドと ふれあう',exact:true});
  await expect(meet).toBeInViewport({ratio:1});
  const img=await meet.locator('img').boundingBox();
  await page.touchscreen.tap(img.x+img.width/2,img.y+img.height/2);
  await expect(page.locator('#game-sheet-title')).toHaveText('エド');
  await expect(page.locator('[data-first-care-step=care]')).toBeVisible();
  expect(await saveWorld(page)).toEqual(before);
  await page.locator('#game-care-feed').tap();
  await expect(page.locator('[data-first-care-step=done]')).toBeVisible();
  await page.locator('[data-first-care=finish]').tap();
  await expect(page.locator('.game-bird-sheet[open]')).toHaveCount(0);
  const garden=page.locator('.game-main .game-field-nav [data-game-panel=outdoors]');
  await expect(garden).toBeVisible();
  await garden.tap();
  await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-scene-state','ready');
 });
});

test('finishing with controls already visible keeps them open, skipping leaves a quiet room',async({page})=>{
 await setup(page,375,667);await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('game/');await ready(page);
 const toggle=page.locator('.game-scene-controls-toggle');
 await page.locator('[data-first-care=skip]').click();
 await expect(toggle).toHaveAttribute('aria-expanded','false');
 await toggle.click();
 await page.locator('[data-game-open-menu]').click();await page.locator('[data-game-panel=help]').click();
 await page.locator('[data-first-care=replay]').click();
 await page.locator('[data-first-care=meet]').click();
 await page.locator('#game-talk-call').click();
 await expect(page.locator('[data-first-care=finish]')).toBeVisible();
 const before=await saveWorld(page);
 await page.locator('#game-sheet-close').click();
 await page.locator('.game-main [data-first-care=finish]').click();
 await expect(toggle).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('.game-main .game-bottom-dock [data-game-panel=family]')).toBeVisible();
 expect(await saveWorld(page)).toEqual(before);
 expect((await state(page)).step).toBe('skip');
});

test('a slow title cannot interrupt the first care or replay after reload',async({page})=>{
 await setup(page,320,568);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.addInitScript(()=>{
  window.introOverlays=0;
  new MutationObserver(records=>{
   for(const record of records)for(const node of record.addedNodes)
    if(node.matches?.('.game-logo-intro'))window.introOverlays++;
  }).observe(document,{childList:true,subtree:true});
 });
 let release;
 const gate=new Promise(resolve=>{release=resolve;});
 const requested=page.waitForRequest('**/game-art/game-title-c943fd309d38.webp');
 await page.route('**/game-art/game-title-c943fd309d38.webp',async route=>{await gate;await route.continue();});
 const look=page.locator('[data-first-care-step=look]');
 try{
  await page.goto('game/',{waitUntil:'domcontentloaded'});
  await requested;
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  await page.locator('[data-first-care-step=offer]').getByRole('button',{name:'はじめる'}).click();
  await expect(look).toBeVisible();
 }finally{release();}
 await page.waitForLoadState('load');
 await page.locator('.game-world-title img').evaluate(img=>img.decode());
 await expect(look).toBeVisible();
 expect(await page.evaluate(()=>window.introOverlays)).toBe(0);
 const before=await saveWorld(page);
 await page.unroute('**/game-art/game-title-c943fd309d38.webp');
 await page.reload();
 await expect(page.locator('.game-app')).toBeVisible();
 await ready(page);
 expect(await page.evaluate(()=>window.introOverlays)).toBe(0);
 expect((await saveWorld(page)).worldId).toBe(before.worldId);
});
