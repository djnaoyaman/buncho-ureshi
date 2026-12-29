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
async function init(page,ids){
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 const w=createWorld(NOW);w.paused=true;w.settings.motion=false;w.settings.careSound=false;w.decor.lifetimePoints=160;w.birds[0].needs.energy=80;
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
