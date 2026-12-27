import {test,expect,devices} from '@playwright/test';
import {validateWorld,createBird,renameBird} from '../../src/engine.js';
import {encounterSystem} from "../../src/encounters.js";
import {expeditionToken} from "../../src/garden-expedition.js";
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
for(const [width,height] of [[320,501],[360,550],[320,568],[430,880]])test(`real new save starts with Ed and resumes an optional first care at ${width}x${height}`,async({page})=>{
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
 await expect.poll(()=>bird.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&[[0,0],[18,0],[-18,0],[0,18],[0,-18]].every(([dx,dy])=>e.contains(document.elementFromPoint(r.x+r.width/2+dx,r.y+r.height/2+dy)));})).toBe(true);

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

for(const [width,height] of [[320,568],[375,667],[430,880],[568,320],[667,375]])test(`optional guide leaves every navigation button available at ${width}x${height}`,async({page})=>{
 await setup(page,width,height);await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('game/');await ready(page);
 const guide=page.locator('.game-main>.game-first-care');
 const toggle=page.locator('.game-scene-controls-toggle');
 const before=await saveWorld(page);
 await toggle.click();
 await expect(toggle).toHaveAttribute('aria-expanded','true');
 await expect(guide).toBeVisible();
 await expect.poll(async()=>guide.evaluate(el=>{
  const guide=el.getBoundingClientRect();
  const targets=[...document.querySelectorAll('.game-main .game-field-nav button,.game-main .game-scene-toolbar button,.game-main .game-bottom-dock button,.game-main .game-room-bird,.game-scene-controls-toggle')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden');
  return targets.filter(b=>{const r=b.getBoundingClientRect();return r.left<guide.right&&r.right>guide.left&&r.top<guide.bottom&&r.bottom>guide.top;}).map(b=>b.outerHTML.slice(0,200));
 })).toEqual([]);
 const garden=page.locator('.game-main .game-field-nav [data-game-panel=outdoors]');
 await expect(garden).toBeInViewport({ratio:.99});await garden.click({trial:true});
 for(const selector of ['.game-bottom-dock [data-game-panel=family]','#game-open-bird','#game-nav-open']){
  const target=page.locator('.game-main '+selector);await expect(target).toBeInViewport({ratio:.99});await target.click({trial:true});
 }
 const compact=guide.locator('.game-first-care-focus');
 if(await compact.isVisible()){
  expect((await compact.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await compact.click();await expect(toggle).toHaveAttribute('aria-expanded','false');
 }else await toggle.click();
 await expect(guide.locator('[data-first-care=begin]')).toBeVisible();
 expect(await saveWorld(page)).toEqual(before);
 await guide.locator('[data-first-care=begin]').click();
 await expect(guide.locator('[data-first-care=meet]')).toBeVisible();
 await guide.locator('[data-first-care=hide]').click();
 const resume=page.locator('.game-main>.game-first-care-resume');
 await toggle.click();
 await expect(resume).toBeVisible();await garden.click({trial:true});await resume.click();
 await expect(guide.locator('[data-first-care=meet]')).toBeVisible();
 expect(await saveWorld(page)).toEqual(before);
});

test('a resumed guide with two named birds never blocks room navigation on a narrow phone',async({page})=>{
 await setup(page,320,568);await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('');
 const w=colorPlayWorld();renameBird(w,'b1','こゆきと<あずき>のなかま');
 createBird(w,{home:'resident',stage:'adult',name:'ふう'});validateWorld(w);
 await saveWorld(page,w);
 await page.evaluate(({key,worldId})=>localStorage.setItem(key,JSON.stringify({worldId,step:'look',shown:true})),{key:GUIDE_KEY,worldId:w.worldId});
 await page.goto('game/');await ready(page);
 const before=await saveWorld(page);
 const toggle=page.locator('.game-scene-controls-toggle');
 const guide=page.locator('.game-main>.game-first-care');
 await toggle.click();
 await expect(toggle).toHaveAttribute('aria-expanded','true');
 await expect(guide).toBeVisible();
 const garden=page.locator('.game-main .game-field-nav [data-game-panel=outdoors]');
 await garden.click({trial:true});
 const compact=guide.locator('.game-first-care-focus');
 if(await compact.isVisible()){await compact.click();await expect(toggle).toHaveAttribute('aria-expanded','false');}
 else await toggle.click();
 await expect(guide.locator('[data-first-care=meet]')).toBeVisible();
 expect(await saveWorld(page)).toEqual(before);
});

test.describe('short desktop preview',()=>{
 // A landscape phone is intentionally blocked by the real device policy.
 // Exercise the compact fallback after the explicit desktop continue choice.
 // Chromium desktop supports touch emulation; desktop WebKit exposes no
 // touch points even with hasTouch. Use its native desktop pointer here.
 // Both engines independently exercise real phone taps and rotation below.
 test.use({hasTouch:true,viewport:{width:568,height:320},screen:{width:568,height:320},isMobile:false});
 test('compact guide can reveal care or leave the actual garden route open',async({page,browserName})=>{
  await setup(page,568,320);await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('game/');await ready(page);
  await expect(page.locator('body')).toHaveAttribute('data-game-device','other');
  await expect(page.locator('.game-environment-notice')).not.toBeVisible();
  const touch=browserName==='chromium';
  if(touch)expect(await page.evaluate(()=>navigator.maxTouchPoints)).toBeGreaterThan(0);
  const activate=locator=>touch?locator.tap():locator.click();
  const guide=page.locator('.game-main>.game-first-care'),toggle=page.locator('.game-scene-controls-toggle');
  const before=await saveWorld(page);
  await activate(toggle);
  const compact=guide.locator('.game-first-care-focus');
  await expect(compact).toBeVisible();await expect(compact).toBeInViewport({ratio:1});
  expect((await compact.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await activate(compact);await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(guide.locator('[data-first-care=begin]')).toBeFocused();
  await activate(guide.locator('[data-first-care=begin]'));await activate(guide.locator('[data-first-care=hide]'));
  expect(await saveWorld(page)).toEqual(before);
  const hiddenState=await state(page);
  await activate(toggle);await activate(page.locator('.game-main .game-field-nav [data-game-panel=outdoors]'));
  await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-scene-state','ready');
  await activate(page.locator('[data-game-close-panel]'));
  await expect(page.locator('.game-panel-overlay')).not.toBeVisible();
  expect(await state(page)).toEqual(hiddenState);
  await activate(page.locator('.game-main>.game-first-care-resume'));
  await expect(guide.locator('[data-first-care=meet]')).toBeVisible();
  const after=await saveWorld(page);
  expect(after.worldId).toBe(before.worldId);expect(after.birds.map(b=>[b.id,b.name])).toEqual(before.birds.map(b=>[b.id,b.name]));
 });
});

test('real portrait phone keeps touch guidance and garden available after rotation',async({browser,browserName,baseURL})=>{
 const device=devices[browserName==='webkit'?'iPhone 13':'Pixel 7'];
 const context=await browser.newContext({...device,screen:device.screen||device.viewport,baseURL,storageState:{cookies:[],origins:[]}});
 try{
  const page=await context.newPage();
  const size=device.viewport;
  await setup(page,size.width,size.height);await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('game/');await ready(page);
  const notice=page.locator('.game-environment-notice');
  await expect(page.locator('body')).toHaveAttribute('data-game-device','touch');
  await expect(notice).not.toBeVisible();
  const guide=page.locator('.game-main>.game-first-care'),toggle=page.locator('.game-scene-controls-toggle');
  const before=await saveWorld(page);
  await toggle.tap();await expect(toggle).toHaveAttribute('aria-expanded','true');
  const compact=guide.locator('.game-first-care-focus');
  if(await compact.isVisible())await compact.tap();
  else await toggle.tap();
  await expect(guide.locator('[data-first-care=begin]')).toBeInViewport({ratio:1});
  await guide.locator('[data-first-care=begin]').tap();
  await expect(guide.locator('[data-first-care=meet]')).toBeVisible();
  const progress=await state(page);
  await page.setViewportSize({width:size.height,height:size.width});
  await expect(notice).toBeVisible();await expect(notice).toHaveAttribute('data-reason','orientation');
  await expect(notice.getByRole('button',{name:'このまま遊ぶ'})).toBeHidden();
  expect(await state(page)).toEqual(progress);expect(await saveWorld(page)).toEqual(before);
  await page.setViewportSize(size);await expect(notice).not.toBeVisible();
  await expect(guide.locator('[data-first-care=meet]')).toBeVisible();
  await guide.locator('[data-first-care=hide]').tap();expect(await saveWorld(page)).toEqual(before);
  const hidden=await state(page);
  await toggle.tap();await page.locator('.game-main .game-field-nav [data-game-panel=outdoors]').tap();
  await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-scene-state','ready');
  await page.locator('[data-game-close-panel]').tap();
  await expect(page.locator('.game-panel-overlay')).not.toBeVisible();
  expect(await state(page)).toEqual(hidden);
  await page.locator('.game-main>.game-first-care-resume').tap();
  await expect(guide.locator('[data-first-care=meet]')).toBeVisible();
  const after=await saveWorld(page);
  expect(after.worldId).toBe(before.worldId);
  expect(after.birds.map(b=>[b.id,b.name])).toEqual(before.birds.map(b=>[b.id,b.name]));
 }finally{await context.close();}
});

test('resizing an open guide keeps its native navigation and guide action reachable',async({page})=>{
 await setup(page,375,667);await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('game/');await ready(page);
 const before=await saveWorld(page),toggle=page.locator('.game-scene-controls-toggle');
 const guide=page.locator('.game-main>.game-first-care');
 await toggle.click();const garden=page.locator('.game-main .game-field-nav [data-game-panel=outdoors]');
 for(const [width,height] of [[568,320],[430,880],[667,375],[320,568],[375,667]]){
  await page.setViewportSize({width,height});
  await expect(guide).toBeVisible();
  await expect.poll(async()=>guide.evaluate(el=>{
   const r=el.getBoundingClientRect();
   return [...document.querySelectorAll('.game-field-nav button,.game-scene-toolbar button,.game-bottom-dock button,.game-room-bird,.game-scene-controls-toggle')].filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden').every(n=>{const b=n.getBoundingClientRect();return b.right<=r.left||b.left>=r.right||b.bottom<=r.top||b.top>=r.bottom;});
  })).toBe(true);
  await garden.click({trial:true});
  const compact=guide.locator('.game-first-care-focus');
  if(await compact.isVisible())await compact.click({trial:true});
  else await guide.locator('[data-first-care=begin]').click({trial:true});
  expect(await saveWorld(page)).toEqual(before);
 }
 await toggle.click();await expect(guide.locator('[data-first-care=begin]')).toBeVisible();
});

test('guide respects additional landscape screen safe-area reservations',async({page})=>{
 await setup(page,667,375);await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('game/');await ready(page);
 await page.addStyleTag({content:'.game-app .game-main > :is(.game-first-care,.game-first-care-resume){--guide-safe-left:44px;--guide-safe-right:44px;--guide-safe-top:12px;--guide-safe-bottom:12px;}'});
 const guide=page.locator('.game-main>.game-first-care');
 await page.locator('.game-scene-controls-toggle').click();await expect(guide).toBeVisible();
 await expect.poll(()=>guide.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=52&&r.right<=innerWidth-52&&r.top>=20&&r.bottom<=innerHeight-20;})).toBe(true);
 const compact=guide.locator('.game-first-care-focus');
 if(await compact.isVisible())await compact.click({trial:true});
 else await guide.locator('[data-first-care=begin]').click({trial:true});
});

for(const kind of ['feed','pet','name'])test(`first ${kind} can lead straight to the same bird’s signal with no new save`,async({page},info)=>{
 await setup(page,320,kind==='feed'?501:568);
 await page.addInitScript(()=>{
  window.firstPlayWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.firstPlayWrites++;
   return put.apply(this,arguments);
  };
 });
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('game/');await ready(page);
 const sheet=page.locator('.game-bird-sheet'),offer=sheet.locator('[data-home-signal-offer]');
 await page.locator('[data-first-care=begin]').click();
 await page.locator('button[data-game-scene-select][data-bird-id=b1]').click();
 await expect(sheet.locator('[data-first-care-step=care]')).toBeVisible();
 await expect(sheet.locator('[data-first-care=signal]')).toHaveCount(0);
 const action=sheet.locator({feed:'#game-care-feed',pet:'#game-care-pet',name:'#game-talk-call'}[kind]);
 if(kind==='pet')await action.press('Enter');else await action.click();
 const tryCopy=sheet.locator('[data-first-care-choice=copy]'),tryStay=sheet.locator('[data-first-care-choice=stay]');
 await expect(sheet.locator('[data-first-care-cue]')).toBeVisible();
 await expect(tryCopy).toBeVisible();
 await expect(tryStay).toBeVisible();
 await expect(sheet.locator('#game-care-pet[data-home-response]:not([data-home-response=""])')).toHaveCount(1);
 expect((await state(page)).step).toBe('done');
 const cared=await saveWorld(page),writes=await page.evaluate(()=>window.firstPlayWrites);
 for(const button of [tryCopy,tryStay])expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await (kind==='name'?tryStay:tryCopy).click();
 await expect(sheet.locator('.game-sheet-heading p').first()).toContainText('ふれあい');
 const copy=offer.getByRole('button',{name:'まねする',exact:true}),stay=offer.getByRole('button',{name:'そばにいる',exact:true});
 const sprite=sheet.locator('#game-care-pet .game-sprite');
 await expect(kind==='name'?stay:copy).toBeFocused();
 for(const button of [copy,stay]){
  await expect(button).toBeInViewport({ratio:.95});
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 const pose=await sprite.getAttribute('data-pose');
 await (kind==='name'?copy:stay).click();await expect(sprite).not.toHaveAttribute('data-pose',pose);
 await expect(sprite).toHaveCSS('animation-name','none');
 if(kind==='feed')await page.screenshot({path:info.outputPath('first-care-signal.png')});
 expect(await saveWorld(page)).toEqual(cared);
 expect(await page.evaluate(()=>window.firstPlayWrites)).toBe(writes);
 await sheet.locator('#game-sheet-close').click();
 await page.reload();await ready(page);
 await expect(page.locator('[data-first-care-step], [data-first-care=signal]')).toHaveCount(0);
 expect((await state(page)).step).toBe('done');
 expect(await saveWorld(page)).toEqual(cared);
});

test('first care leads to two ways to notice the garden with the same bird',async({page})=>{
 await setup(page,320,501);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.gardenObservationWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.gardenObservationWrites++;
   return put.apply(this,arguments);
  };
 });
 await page.goto('game/');await ready(page);
 await page.locator('[data-first-care=begin]').click();
 await page.locator('button[data-game-scene-select][data-bird-id=b1]').click();
 await page.locator('#game-care-feed').click();
 await page.locator('[data-first-care-choice=copy]').click();
 const invitation=page.getByRole('button',{name:'エドと にわへ',exact:true});
 await expect(invitation).toBeVisible();
 const before=await saveWorld(page);
 const expected=structuredClone(before);
 expect(encounterSystem.enterGarden(expected,expeditionToken(expected)).changed).toBe(true);
 expect(expected.encounters.gardenFriends.attendees).toEqual([]);
 expected.encounters.gardenFriends.attendees=['b1'];
 await expect(page.locator('body')).toHaveAttribute('data-scene-controls','closed');
 await invitation.click();
 await expect(page.locator('body')).toHaveAttribute('data-scene-controls','open');
 await expect(page.locator('[data-garden-household=b1]')).toHaveCount(1);
 const observation=page.locator('details[data-garden-details=observe][open] [data-companion-observation-key]');
 await expect(observation).toContainText('エドと 木の そばで');
 await expect.poll(()=>saveWorld(page)).toEqual(expected);
 const writes=await page.evaluate(()=>window.gardenObservationWrites);
 const hear=observation.getByRole('button',{name:'みみを すます',exact:true});
 const look=observation.getByRole('button',{name:'じっくり みる',exact:true});
 const result=observation.locator('[data-companion-observation-result]');
 const portrait=observation.locator('[data-companion-observation-portrait=b1]');
 for(const choice of [hear,look])expect((await choice.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await hear.click();
 await expect(result).toHaveAttribute('data-companion-observation-result','listen');
 await expect(result).toHaveAttribute('data-companion-observation-bird','b1');
 await expect(result).toContainText('葉の「さら、かさ」');
 await expect(result).toBeInViewport({ratio:.9});
 const pose=await portrait.getAttribute('data-pose');
 expect(pose).toBeTruthy();
 await look.click();
 await expect(result).toHaveAttribute('data-companion-observation-result','look');
 await expect(result).toContainText('えだの すきまに 細い ひかり');
 await expect(result).toBeInViewport({ratio:.9});
 await expect(portrait).not.toHaveAttribute('data-pose',pose);
 expect(await saveWorld(page)).toEqual(expected);
 expect(await page.evaluate(()=>window.gardenObservationWrites)).toBe(writes);
 await expect(page.locator('details[data-garden-details=observe] [data-garden-observe]').first()).toBeVisible();
});

test('a chosen garden memory persists and replays with the same bird in the room',async({page})=>{
 await setup(page,320,501);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.memoryWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.memoryWrites++;
   return put.apply(this,arguments);
  };
 });
 await page.goto('game/');await ready(page);
 await page.locator('[data-first-care=begin]').click();
 await page.locator('button[data-game-scene-select][data-bird-id=b1]').click();
 await page.locator('#game-care-feed').click();
 await page.locator('[data-first-care-choice=copy]').click();
 await page.locator('[data-first-garden-bird=b1]').click();
 const observation=page.locator('details[data-garden-details=observe][open] [data-companion-observation-key]');
 await expect(observation).toBeVisible();
 const before=await saveWorld(page);
 const writes=()=>page.evaluate(()=>window.memoryWrites);
 const initialWrites=await writes();
 await observation.locator('[data-companion-observe=look]').click();
 const save=observation.locator('[data-companion-memory-save]');
 await expect(save).toBeInViewport({ratio:.9});
 expect(await saveWorld(page)).toEqual(before);
 expect(await writes()).toBe(initialWrites);
 // Dispatch a second click in the same turn before the first commit returns.
 await save.evaluate(button=>{button.click();button.click();});
 const diary=observation.locator('[data-companion-memory-diary]');
 await expect(diary).toBeInViewport({ratio:.9});
 const saved=await saveWorld(page),entry=saved.journal.at(-1);
 expect(entry).toMatchObject({kind:'companion-garden-memory',ids:['b1'],data:{choice:'look'},tick:before.tick,at:before.lifecycle.seenAt});
 expect(saved).toEqual({...before,journal:[...before.journal,entry],nextEvent:before.nextEvent+1,revision:before.revision+1});
 expect(await writes()).toBe(initialWrites+1);
 await diary.click();
 const card=page.locator('#game-companion-diary-'+entry.id);
 await expect(card).toBeFocused();
 await expect(card).toContainText('エド');
 await expect(card).toContainText(entry.result);
 await card.locator('[data-companion-diary-play]').click();
 const replay=page.getByRole('button',{name:'いっしょに むく',exact:true});
 await expect(replay).toBeFocused();
 const room=await saveWorld(page),returnWrites=await writes();
 await replay.click();
 const answer=page.locator('[data-companion-memory-answer=b1]');
 await expect(answer).toContainText('おうちで');
 await expect(answer).toBeInViewport({ratio:.9});
 await replay.click();
 expect(await saveWorld(page)).toEqual(room);
 expect(await writes()).toBe(returnWrites);
 await page.locator('#game-sheet-close').click();
 await expect(card).toBeFocused();
 await page.reload();await ready(page);
 const controls=page.locator('.game-scene-controls-toggle');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
 await expect(card).toBeVisible();
 await card.locator('[data-companion-diary-play]').click();
 await expect(page.locator('#game-sheet-title')).toHaveText('エド');
 await expect(replay).toBeVisible();
 expect(await saveWorld(page)).toEqual(room);
});

test('opening a synthetic v22 world preserves the original backup for the diary update',async({page})=>{
 await setup(page);
 await page.goto('');
 const old=colorPlayWorld();
 const younger=createBird(old,{home:'resident',stage:'adult',name:'同じなまえ'});
 renameBird(old,'b1',younger.name);
 old.paused=true;
 validateWorld(old);
 old.version=22;
 await saveWorld(page,old);
 await page.goto('game/');await ready(page);
 const backup=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
  const q=indexedDB.open('buncho-ureshi-garden-v1',1);
  q.onerror=()=>reject(q.error);
  q.onsuccess=()=>{
   const db=q.result,tx=db.transaction('world','readonly'),row=tx.objectStore('world').get('migration-backup-v22');
   tx.oncomplete=()=>{db.close();resolve(row.result);};tx.onerror=()=>reject(tx.error);
  };
 }));
 await expect.poll(backup).toEqual(old);
 const current=await saveWorld(page);
 expect(current.version).toBe(23);
 expect(current).toEqual({...old,version:23});
 await expect(page.locator('[data-companion-diary]')).toHaveCount(0);
});
