import {test,expect} from '@playwright/test';
import {createBird,renameBird,validateWorld} from '../../src/engine.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';
const GUIDE_KEY='buncho.first-care-guide.v1';
const names=['おもち','しろまる','わたあめ','ゆき','きなこ','もも'];
const worlds=async(page,w)=>page.evaluate(value=>new Promise((resolve,reject)=>{
 const req=indexedDB.open('buncho-ureshi-garden-v1',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('world');
 req.onerror=()=>reject(req.error);
 req.onsuccess=()=>{const db=req.result,tx=db.transaction('world',value?'readwrite':'readonly'),store=tx.objectStore('world'),r=value?store.put(value,'current'):store.get('current');
  tx.oncomplete=()=>{db.close();resolve(r.result);};tx.onerror=tx.onabort=()=>reject(tx.error);};
}),w);
const state=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),GUIDE_KEY);
const guide=page=>page.locator('.game-main>.game-first-care');
const toggle=page=>page.locator('.game-scene-controls-toggle');
async function controls(page,open){
 if((await toggle(page).getAttribute('aria-expanded'))!==String(open))await toggle(page).tap();
 await expect(toggle(page)).toHaveAttribute('aria-expanded',String(open));
}
async function start(page,w,width,height,reducedMotion='reduce'){
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion});
 await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho-game-device-choice-v1','continue');localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await worlds(page,w);
 await page.evaluate(({key,worldId})=>localStorage.setItem(key,JSON.stringify({worldId,step:'offer',shown:true})),{key:GUIDE_KEY,worldId:w.worldId});
 await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
}
async function checkBirds(page,w){
 const birds=page.locator('button.game-room-bird');
 await expect(birds).toHaveCount(w.birds.length);
 await expect.poll(()=>birds.evaluateAll(nodes=>nodes.filter(b=>{const r=b.getBoundingClientRect();return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}).map(b=>b.dataset.birdId))).toEqual([]);
 const card=page.locator('.game-main>:is(.game-first-care,.game-first-care-resume)');
 if(await card.isVisible())await expect.poll(()=>card.evaluate(el=>{
  const r=el.getBoundingClientRect();
  const targets=[...document.querySelectorAll('.game-room-bird,.game-home-role,.game-scene-toolbar button,.game-garden-care button,.game-bottom-dock button,.game-field-nav button,.game-scene-controls-toggle')].filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden');
  return targets.filter(n=>{const p=n.getBoundingClientRect();return p.left<r.right&&p.right>r.left&&p.top<r.bottom&&p.bottom>r.top;}).map(n=>n.className);
 })).toEqual([]);
}
async function checkGuide(page){
 const el=guide(page);await expect(el).toBeVisible();await expect(el).toBeInViewport({ratio:0.99});
 const buttons=el.locator('button:visible');expect(await buttons.count()).toBeGreaterThan(0);
 for(const b of await buttons.all()){
  const box=await b.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
  await expect(b).toBeInViewport({ratio:0.99});await b.tap({trial:true});
 }
}
async function readGuide(page){
 const compact=guide(page).locator('.game-first-care-focus');
 if(await compact.isVisible()){
  await expect(compact).toHaveAccessibleName('おせわの あんない');await compact.tap();
  await expect(toggle(page)).toHaveAttribute('aria-expanded','false');
 }
}
test.use({hasTouch:true,isMobile:true});
for(const [width,height] of [[320,501],[320,568],[360,568],[390,650],[390,844],[430,650]])for(const count of [2,3,6])test(`guide does not steal bird taps at ${width}x${height}, ${count} birds, 100% and 200% text`,async({page})=>{
 const w=colorPlayWorld();renameBird(w,'b1',names[0]);
 for(let i=1;i<count;i++)createBird(w,{home:'resident',stage:'adult',name:names[i]});
 validateWorld(w);await start(page,w,width,height);const before=await worlds(page);
 for(const font of [16,32]){
  await page.evaluate(px=>{document.documentElement.style.fontSize=px+'px';dispatchEvent(new Event('resize'));},font);
  for(const open of [false,true]){
   await controls(page,open);await checkBirds(page,w);await checkGuide(page);
   // Act on the farthest different bird's actual room position, not the
   // toolbar or the guide portrait. Opening a different sheet is read-only.
   const other=w.birds.at(-1),bird=page.locator(`button.game-room-bird[data-bird-id="${other.id}"]`);
   const r=await bird.boundingBox();await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
   await expect(page.locator('#game-sheet-title')).toHaveText(other.name);
   await page.locator('#game-sheet-close').tap();await expect(page.locator('.game-bird-sheet[open]')).toHaveCount(0);
   expect(await state(page)).toMatchObject({worldId:w.worldId,step:'offer',shown:true});
   expect(await worlds(page)).toEqual(before);
  }
 }
 // The compact guide is a real action, not a hidden duplicate. An explicit
 // read may expand the existing card; beginning, resuming and dismissing
 // remain possible without touching world progress or receiving a reward.
 await controls(page,false);await readGuide(page);
 await guide(page).locator('[data-first-care=begin]').tap();
 await readGuide(page);
 await expect(guide(page).locator('[data-first-care=meet]')).toHaveAccessibleName(names[0]+'と ふれあう');
 await guide(page).locator('[data-first-care=hide]').tap();
 expect(await state(page)).toMatchObject({worldId:w.worldId,step:'look',shown:false});
 await checkBirds(page,w);
 const resume=page.locator('.game-main>.game-first-care-resume');
 await expect(resume).toBeVisible();await resume.tap();await readGuide(page);
 await guide(page).locator('[data-first-care=meet]').tap();
 await expect(page.locator('#game-sheet-title')).toHaveText(names[0]);
 await page.locator('.game-bird-sheet [data-first-care=skip]').tap();
 await page.locator('#game-sheet-close').tap();
 expect(await state(page)).toMatchObject({worldId:w.worldId,step:'skip',shown:false});
 await expect(guide(page)).toHaveCount(0);await checkBirds(page,w);
 expect(await worlds(page)).toEqual(before);
});

test('compact guide retains keyboard focus during resize; explicit reading remains scrollable',async({page})=>{
 const w=colorPlayWorld();renameBird(w,'b1','おもち');
 for(let i=1;i<6;i++)createBird(w,{home:'resident',name:names[i],stage:'adult'});
 await start(page,w,320,501);const before=await worlds(page);
 await page.evaluate(()=>{document.documentElement.style.fontSize='32px';dispatchEvent(new Event('resize'));});
 const b=guide(page).locator('.game-first-care-focus');
 await expect(b).toBeVisible();await b.focus();await expect(b).toBeFocused();
 await page.setViewportSize({width:320,height:568});await expect(b).toBeFocused();await expect(b).toBeInViewport({ratio:0.99});
 await b.press('Enter');await expect(guide(page).locator('[data-first-care=begin]')).toBeFocused();
 await guide(page).locator('[data-first-care=begin]').press('Enter');
 await readGuide(page);await guide(page).locator('[data-first-care=hide]').scrollIntoViewIfNeeded();
 await guide(page).locator('[data-first-care=hide]').press('Enter');
 await expect(page.locator('.game-main>.game-first-care-resume')).toBeVisible();
 await checkBirds(page,w);expect(await worlds(page)).toEqual(before);
});

test('moving birds do not enter the passive guide and reduced motion still stops them',async({page})=>{
 const w=colorPlayWorld();w.paused=false;w.settings.motion=true;renameBird(w,'b1','おもち');
 w.birds[0].needs.energy=80;w.birds[0].action.kind='rest';w.birds[0].action.target=null;
 validateWorld(w);await start(page,w,390,844,'no-preference');const before=await worlds(page);
 await page.evaluate(()=>{document.documentElement.style.fontSize='32px';dispatchEvent(new Event('resize'));});
 await checkGuide(page);
 const seen=await page.evaluate(()=>new Promise(resolve=>{
  const started=performance.now();let frames=0,moving=0,blocked=0;
  const sample=()=>{
   const guide=document.querySelector('.game-main>.game-first-care'),birds=[...document.querySelectorAll('button.game-room-bird')];
   if(guide?.getClientRects().length&&getComputedStyle(guide).visibility!=='hidden'){
    const card=guide.getBoundingClientRect();frames++;
    for(const b of birds){const r=b.getBoundingClientRect();
     if(b.dataset.homeAutonomy&&b.style.translate.split(' ').some(v=>(parseFloat(v)||0)!==0))moving++;
     if(r.left<card.right&&r.right>card.left&&r.top<card.bottom&&r.bottom>card.top)blocked++;
    }
   }
   if(performance.now()-started>=12000)resolve({frames,moving,blocked});else requestAnimationFrame(sample);
  };sample();
 }));
 expect(seen.frames).toBeGreaterThan(20);expect(seen.moving).toBeGreaterThan(0);expect(seen.blocked).toBe(0);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(page.locator('.game-room-bird[data-home-autonomy]')).toHaveCount(0);
 await checkBirds(page,w);expect(await worlds(page)).toEqual(before);
});

test('camera pan and reset keep the optional guide clear of visible birds at 200% text',async({page})=>{
 const w=colorPlayWorld();renameBird(w,'b1','おもち');
 createBird(w,{home:'resident',name:'しろまる',stage:'adult'});
 createBird(w,{home:'resident',name:'ゆき',stage:'adult'});
 validateWorld(w);await start(page,w,320,568);const before=await worlds(page);
 await page.evaluate(()=>{document.documentElement.style.fontSize='32px';dispatchEvent(new Event('resize'));});
 await controls(page,false);await checkGuide(page);await checkBirds(page,w);
 const room=page.locator('.game-main .game-room[data-field=home]');
 const startBox=await room.boundingBox();
 const checkVisible=async()=>{
  await checkGuide(page);
  const view=await page.evaluate(()=>{
   const guide=document.querySelector('.game-main>.game-first-care').getBoundingClientRect();
   const visible=[...document.querySelectorAll('button.game-room-bird')].map(b=>({b,r:b.getBoundingClientRect()})).filter(({r})=>r.x+r.width/2>0&&r.x+r.width/2<innerWidth&&r.y+r.height/2>0&&r.y+r.height/2<innerHeight);
   return {hits:visible.map(({b,r})=>b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))),overlap:visible.filter(({r})=>r.left<guide.right&&r.right>guide.left&&r.top<guide.bottom&&r.bottom>guide.top).length};
  });
  expect(view.hits.length).toBeGreaterThan(0);expect(view.hits.every(Boolean)).toBe(true);expect(view.overlap).toBe(0);
 };
 const y=await page.evaluate(()=>[180,205,230,260,290,320,365].find(y=>[25,295].every(x=>document.elementFromPoint(x,y)?.closest('.game-room'))));
 expect(y).toBeDefined();await page.mouse.move(25,y);await page.mouse.down();await page.mouse.move(295,y,{steps:12});await page.mouse.up();
 await expect.poll(async()=>(await room.boundingBox()).x).toBeGreaterThan(startBox.x+9);
 await expect(page.locator('.game-bird-sheet[open]')).toHaveCount(0);await checkVisible();
 const reset=page.locator('[data-home-camera-reset]');await expect(reset).toBeVisible();await reset.tap();
 await expect.poll(async()=>(await room.boundingBox()).x).toBeCloseTo(startBox.x,0);
 await checkVisible();await checkBirds(page,w);expect(await worlds(page)).toEqual(before);
});
