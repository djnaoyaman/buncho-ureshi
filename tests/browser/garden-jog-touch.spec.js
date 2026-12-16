import {test,expect} from '@playwright/test';
import {setup} from '../fixtures/garden-terrain-browser.js';
const saved=page=>page.evaluate(()=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onerror=()=>reject(q.error);
 q.onsuccess=()=>{const db=q.result,tx=db.transaction('world'),r=tx.objectStore('world').get('current');tx.oncomplete=()=>{db.close();resolve(r.result)};tx.onerror=()=>reject(tx.error)};
}));
for(const [width,height,id] of [[320,568,'komorebi'],[390,844,'mizukagami'],[320,420,'komorebi'],[667,375,'komorebi'],[390,844,'bird-zebra-finch'],[390,844,'bird-masked-finch']])test(`garden selector is a 44px native target at ${width}x${height} ${id}`,async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await setup(page,id,width,false,false,{nativeSource:true,height,prepareWorld:w=>{w.paused=true}});
 const before=await saved(page),center=page.locator('[data-jog-center]');
 await expect(center).toHaveAttribute('data-garden-select',id);await expect(center).toHaveAttribute('aria-current','page');
 await expect(center).toHaveAccessibleName(/現在の庭/);
 const m=await center.evaluate(el=>{
  const r=el.getBoundingClientRect(),face=el.closest('[data-garden-jog]').getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
  const hit=(a,b)=>el.contains(document.elementFromPoint(a,b));
  return{w:r.width,h:r.height,x,y,face:[face.top,face.bottom],hit:[hit(x,y-21),hit(x,y),hit(x,y+21)]};
 });
 expect(m.w).toBeGreaterThanOrEqual(44);expect(m.h).toBeGreaterThanOrEqual(44);expect(m.hit).toEqual([true,true,true]);
 await page.mouse.click(m.x,m.y-20);await page.mouse.click(m.x,m.y+20);
 await expect(center).toHaveAttribute('data-garden-select',id);
 expect(await saved(page)).toEqual(before);
});
