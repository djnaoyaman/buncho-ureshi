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
// Every measurement and hit test uses a single live DOM snapshot.
async function checkNames(page,w,font,shortNames=true){
 const cells=page.locator('button.game-room-bird');
 await expect(cells).toHaveCount(w.birds.length);
 const read=()=>cells.evaluateAll(nodes=>nodes.map(b=>{
  const badge=b.querySelector('.game-home-role'),label=badge.querySelector('.game-home-role-label'),r=b.getBoundingClientRect(),box=badge.getBoundingClientRect();
  const rect=p=>({left:p.left,right:p.right,top:p.top,bottom:p.bottom,width:p.width,height:p.height});
  return {id:b.dataset.birdId,role:badge.dataset.homeRole,label:label.textContent,font:parseFloat(getComputedStyle(label).fontSize),fits:label.scrollWidth<=label.clientWidth+1,body:rect(r),badge:rect(box),hit:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
 }));
 const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.2;
 const issues=async()=>{
  const actors=await read();const errors=[];
  for(const a of actors){
   if(!a.hit||a.body.width<43.99||a.body.height<43.99)errors.push(a.id+' target');
   if(a.font<font*.75)errors.push(a.id+' type size');
   if(shortNames&&font===16&&a.role==='family'&&!a.fits)errors.push(a.id+' short name');
   if(!a.label.includes(w.birds.find(b=>b.id===a.id).name))errors.push(a.id+' name');
   for(const b of actors)if(a!==b){
    if(overlaps(a.badge,b.body))errors.push(a.id+' name covers '+b.id+' bird');
    if(overlaps(a.badge,b.badge))errors.push(a.id+' name covers '+b.id+' name');
   }
  }
  return errors;
 };
 await expect.poll(issues).toEqual([]);
}
test.use({hasTouch:true,isMobile:true});
for(const [width,height] of [[320,501],[320,568],[360,568],[390,650],[390,844],[430,650]])for(const count of [2,3,6])test(`room name labels at ${width}x${height} with ${count} birds stay readable and clear`,async({page})=>{
 const w=colorPlayWorld();renameBird(w,'b1',names[0]);
 for(let i=1;i<count;i++)createBird(w,{home:'resident',stage:'adult',name:names[i]});
 validateWorld(w);await start(page,w,width,height);const before=await worlds(page);
 for(const font of [16,32]){
  await page.evaluate(px=>{document.documentElement.style.fontSize=px+'px';dispatchEvent(new Event('resize'));},font);
  for(const open of [false,true]){
   await controls(page,open);await checkNames(page,w,font);
   const other=w.birds.at(-1),bird=page.locator(`button.game-room-bird[data-bird-id="${other.id}"]`);
   await expect(bird).toHaveAccessibleName(new RegExp(other.name));
   await bird.tap();await expect(page.locator('#game-sheet-title')).toHaveText(other.name);
   await page.locator('#game-sheet-close').tap();await expect(page.locator('.game-bird-sheet[open]')).toHaveCount(0);
   expect(await worlds(page)).toEqual(before);
  }
 }
});
test('long and identical names remain individual native targets with exact saved identities',async({page})=>{
 const w=colorPlayWorld();renameBird(w,'b1','おもち');
 for(let i=0;i<2;i++)createBird(w,{home:'resident',stage:'adult',name:'ふわふわしろまる'});
 validateWorld(w);await start(page,w,320,568);const before=await worlds(page);
 for(const font of [16,32]){
  await page.evaluate(px=>{document.documentElement.style.fontSize=px+'px';dispatchEvent(new Event('resize'));},font);
  for(const open of [false,true]){
   await controls(page,open);await checkNames(page,w,font,false);
   for(const other of w.birds.slice(1)){
    const bird=page.locator(`button.game-room-bird[data-bird-id="${other.id}"]`);
    await expect(bird).toHaveAccessibleName(new RegExp(other.name));
    await bird.tap();await expect(page.locator('#game-sheet-title')).toHaveText(other.name);
    await page.locator('#game-sheet-close').tap();
    await expect(page.locator('.game-bird-sheet[open]')).toHaveCount(0);
    expect(await worlds(page)).toEqual(before);
   }
  }
 }
});

for(const [width,height,count] of [[320,501,8],[390,650,10]])test(`legacy ${count}-bird households keep their native names and touch targets`,async({page})=>{
 const w=colorPlayWorld();renameBird(w,'b1',names[0]);
 for(let i=1;i<count;i++)createBird(w,{home:'resident',stage:'adult',name:names[i%names.length]});
 validateWorld(w);await start(page,w,width,height);const before=await worlds(page);
 for(const font of [16,32]){
  await page.evaluate(px=>{document.documentElement.style.fontSize=px+'px';dispatchEvent(new Event('resize'));},font);
  for(const open of [false,true]){
   await controls(page,open);
   const birds=page.locator('button.game-room-bird');
   await expect(birds).toHaveCount(count);
   await expect.poll(()=>birds.evaluateAll(nodes=>nodes.filter(b=>{
    const r=b.getBoundingClientRect();return r.width<43.99||r.height<43.99||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }).map(b=>b.dataset.birdId))).toEqual([]);
   for(const b of w.birds)await expect(page.locator(`button.game-room-bird[data-bird-id="${b.id}"]`)).toHaveAccessibleName(new RegExp(b.name));
   const other=w.birds.at(-1),bird=page.locator(`button.game-room-bird[data-bird-id="${other.id}"]`);
   await bird.tap();await expect(page.locator('#game-sheet-title')).toHaveText(other.name);
   await page.locator('#game-sheet-close').tap();await expect(page.locator('.game-bird-sheet[open]')).toHaveCount(0);
   expect(await worlds(page)).toEqual(before);
  }
 }
});
