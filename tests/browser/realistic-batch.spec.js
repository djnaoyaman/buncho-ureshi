import {test,expect} from '@playwright/test';
import {createWorld,validateWorld} from '../../src/engine.js';
const NOW=Date.UTC(2026,11,18);
const groups=[
 ['perch-sky-cozy','toy-sky-cozy','swing-peach-cozy','bath-lemon-cozy','water-aqua-cozy','greens-cream-cozy','paper-aqua-cozy'],
 ['swing-rose-cozy','bath-cream-cozy','paper-sky-cozy'],
 ['swing-lavender-cozy','paper-peach-cozy'],
 ['swing-lemon-cozy','paper-lavender-cozy'],
 ['swing-sky-cozy'],
 ['feed-mint-cozy','water-mint-cozy','bath-mint-cozy','greens-mint-cozy','shellgrit-mint-cozy','paper-mint-cozy','toy-sky-lovely']
];
async function record(page,w){return page.evaluate(w=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('world',w?'readwrite':'readonly'),s=t.objectStore('world'),q=w?s.put(w,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)};}),w)}
async function init(page,ids,food=80){
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 const w=createWorld(NOW);w.paused=true;w.settings.motion=false;w.settings.careSound=false;w.decor.lifetimePoints=160;w.birds[0].needs.energy=80;w.birds[0].needs.food=food;
 for(const id of ids){const [slot,color,tier]=id.split('-');if(!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot,color,tier});w.decor.equipped[slot]=id;}
 validateWorld(w);await page.goto('');await record(page,w);await page.goto('game/');
 const bypass=page.getByRole('button',{name:'このまま遊ぶ'});if(await bypass.isVisible())await bypass.click();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 return w;
}
for(const [i,ids] of groups.entries())test('realistic batch room '+(i+1)+' preserves synthetic world',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));const w=await init(page,ids);
 for(const id of ids){
   const image=page.locator('.game-room [data-equipped-item="'+id+'"] [data-photo-furniture=v6] image');
   await expect(image).toHaveAttribute('data-photo-image','ready');
   await expect(image).toBeVisible();
   await expect(image.locator('xpath=preceding-sibling::*[1]')).toHaveAttribute('display','none');
 }
 if(i===5){
   const grains=page.locator('.game-room [data-equipped-item=feed-mint-cozy] [data-photo-grains] ellipse');
   await expect(grains).toHaveCount(36);
 }
 expect(await record(page)).toEqual(w);expect(errors).toEqual([]);
});
test('failed starter feeder keeps original grain artwork and the same save',async({page})=>{
 await page.route('**/starter-feeder-empty-v6.webp',r=>r.abort());
 const w=await init(page,groups[5]);const slot=page.locator('.game-room [data-equipped-item=feed-mint-cozy]');
 await expect(slot.locator('image[data-photo-image]')).toHaveAttribute('data-photo-image','failed');
 await expect(slot.locator('[data-photo-fallback]')).toHaveAttribute('display','inline');
 await expect(slot.locator('[data-photo-active]')).toHaveAttribute('display','none');
 expect(await record(page)).toEqual(w);
});

const nextGroups=[
 ['perch-lemon-cozy','toy-lemon-cozy'],
 ['perch-peach-cozy','toy-lavender-cozy'],
 ['perch-cream-cozy','toy-cream-cozy'],
 ['perch-aqua-cozy','toy-aqua-cozy']
];
for(const [i,ids] of nextGroups.entries())test('v7 room and owned catalogue pair '+(i+1)+' preserve the synthetic world',async({page},info)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));const w=await init(page,ids);
 for(const id of ids){
  const image=page.locator('.game-room [data-equipped-item="'+id+'"] [data-photo-furniture=v7] image');
  await expect(image).toHaveAttribute('data-photo-image','ready');await expect(image).toBeVisible();
  await expect(image.locator('xpath=preceding-sibling::*[1]')).toHaveAttribute('display','none');
 }
 await info.attach('room-v7',{body:await page.screenshot(),contentType:'image/png'});
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').click();
 for(const id of ids){
  const preview=page.locator('[data-decor-preview="'+id+'"]');
  // Use the catalogue's owned filter and slot if the item is outside the first list.
  const slot=id.split('-')[0];await page.locator('[data-decor-slot='+slot+']').click();
  await expect(preview.locator('[data-photo-furniture=v7] image')).toHaveAttribute('data-photo-image','ready');
  await preview.click();
  await expect(page.locator('[data-preview-item="'+id+'"] .game-item-art [data-photo-furniture=v7] image')).toHaveAttribute('data-photo-image','ready');
  await expect(page.locator('[data-preview-item="'+id+'"] .game-preview-room [data-photo-furniture=v7] image').first()).toHaveAttribute('data-photo-image','ready');
 }
 expect(await record(page)).toEqual(w);expect(errors).toEqual([]);
});
test('v7 asset failure preserves the prior geometry and save',async({page})=>{
 await page.route('**/rope-perch-v7.webp',r=>r.abort());
 const w=await init(page,nextGroups[0]),slot=page.locator('.game-room [data-equipped-item=perch-lemon-cozy]');
 await expect(slot.locator('image[data-photo-image]')).toHaveAttribute('data-photo-image','failed');
 await expect(slot.locator('[data-photo-fallback]')).toHaveAttribute('display','inline');
 expect(await record(page)).toEqual(w);
});

const careGroups=[
 ['bath-rose-cozy','feed-rose-cozy','water-lemon-cozy'],
 ['bath-sky-cozy','feed-sky-cozy'],
 ['bath-lavender-cozy','feed-lemon-cozy'],
 ['bath-peach-cozy','feed-lavender-cozy'],
 ['bath-aqua-cozy','feed-peach-cozy'],
 ['feed-cream-cozy'],
 ['feed-aqua-cozy']
];
const grainColors=['#b89355','#f5e4b6','#c7aa71','#968151','#f7edce','#b8a072'];
for(const [i,ids] of careGroups.entries())test('v8 care furniture '+(i+1)+' preserves exact grain and synthetic world',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const w=await init(page,ids,[80,40,70,40,80,40,70][i]);
 for(const id of ids){
  const slot=page.locator('.game-room [data-equipped-item="'+id+'"]'),image=slot.locator('[data-photo-furniture=v8] image');
  await expect(image).toHaveAttribute('data-photo-image','ready');await expect(image).toBeVisible();
  await expect(slot.locator('[data-photo-fallback]')).toHaveAttribute('display','none');
  if(id.startsWith('feed-')){
   const fallback=await slot.locator('[data-photo-fallback] ellipse').evaluateAll((els,colors)=>els.map(e=>e.getAttribute('fill')).filter(c=>colors.includes(c)),grainColors);
   const active=await slot.locator('[data-photo-active] [data-photo-grains] ellipse').evaluateAll(els=>els.map(e=>e.getAttribute('fill')));
   expect(fallback.length).toBeGreaterThan(0);expect(active).toEqual(fallback);
   if(id==='feed-cream-cozy'){
    const cups=slot.locator('[data-photo-grain-cup]');await expect(cups).toHaveCount(2);
    const rims=slot.locator('[data-photo-active] [data-photo-care-rim]');await expect(rims).toHaveCount(2);
    for(let j=0;j<2;j++){
     await expect(cups.nth(j).locator('ellipse')).toHaveCount(fallback.length/2);
     const grain=await cups.nth(j).boundingBox(),rim=await rims.nth(j).boundingBox();
     expect(grain).not.toBeNull();expect(rim).not.toBeNull();
     expect(Math.abs(grain.x+grain.width/2-rim.x-rim.width/2)).toBeLessThan(rim.width*.15);
     expect(Math.abs(grain.y+grain.height/2-rim.y-rim.height/2)).toBeLessThan(rim.height*.3);
    }
   }
  }
 }
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').click();
 for(const id of ids){
  await page.locator('[data-decor-slot='+id.split('-')[0]+']').click();
  const preview=page.locator('[data-decor-preview="'+id+'"]');
  await expect(preview.locator('[data-photo-furniture=v8] image')).toHaveAttribute('data-photo-image','ready');await preview.click();
  const target=page.locator('[data-preview-item="'+id+'"]');
  await expect(target.locator('.game-item-art [data-photo-furniture=v8] image')).toHaveAttribute('data-photo-image','ready');
  await expect(target.locator('.game-preview-room [data-equipped-item="'+id+'"] [data-photo-furniture=v8] image')).toHaveAttribute('data-photo-image','ready');
 }
 expect(await record(page)).toEqual(w);expect(errors).toEqual([]);
});
test('v8 care image failure preserves two original cups, bath and save',async({page})=>{
 await page.route('**/feed-duo-cream-v8.webp',r=>r.abort());await page.route('**/bath-shell-lavender-v8.webp',r=>r.abort());
 const w=await init(page,['feed-cream-cozy','bath-lavender-cozy'],40);
 for(const id of ['feed-cream-cozy','bath-lavender-cozy']){
  const slot=page.locator('.game-room [data-equipped-item="'+id+'"]');
  await expect(slot.locator('image[data-photo-image]')).toHaveAttribute('data-photo-image','failed');
  await expect(slot.locator('[data-photo-fallback]')).toHaveAttribute('display','inline');
  await expect(slot.locator('[data-photo-active]')).toHaveAttribute('display','none');
 }
 expect(await record(page)).toEqual(w);
});
