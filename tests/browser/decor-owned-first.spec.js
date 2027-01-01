import {test,expect} from '@playwright/test';
import {createWorld,equipDecoration,validateWorld} from '../../src/engine.js';
const NOW=Date.UTC(2026,11,18,0),target='water-rose-cozy';
test.use({hasTouch:true,isMobile:true,deviceScaleFactor:1});
async function record(page,world){return page.evaluate(w=>new Promise((resolve,reject)=>{
 const open=indexedDB.open('buncho-ureshi-garden-v1',1);
 open.onupgradeneeded=()=>open.result.createObjectStore('world');open.onerror=()=>reject(open.error);
 open.onsuccess=()=>{const db=open.result,tx=db.transaction('world',w?'readwrite':'readonly'),q=w?tx.objectStore('world').put(w,'current'):tx.objectStore('world').get('current');tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=()=>reject(tx.error);};
}),world);}
async function hit(locator){
 await locator.scrollIntoViewIfNeeded();
 expect(await locator.evaluate(el=>{const r=el.getBoundingClientRect(),at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.width>=44&&r.height>=44&&(at===el||el.contains(at));})).toBe(true);
}
for(const [width,height,large] of [[320,568,false],[390,844,false],[390,844,true]])test(`owned furnishings first; no accidental spending ${width}x${height} ${large?'200%':'normal'}`,async({page},info)=>{
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 const w=createWorld(NOW);w.paused=true;w.settings.motion=false;w.decor.points=0;w.decor.inventory.push({id:target,slot:'water',color:'rose',tier:'cozy'});validateWorld(w);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(large)await page.evaluate(()=>document.documentElement.style.setProperty('font-size','200%','important'));
 await page.evaluate(()=>document.fonts.ready);
 const before=await record(page),toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 const entry=page.locator('.game-bottom-dock [data-game-panel=decorate]'),owned=page.locator('[data-decor-filter=owned]'),shop=page.locator('[data-decor-filter=all]'),room=page.locator('.game-decor-preview'),item=page.locator(`[data-decor-preview="${target}"]`);
 await entry.tap();await expect(owned).toHaveAttribute('aria-pressed','true');await expect(owned).toBeFocused();
 expect(await owned.evaluate(el=>el.tabIndex)).toBe(0);
 await expect(page.locator('.game-gacha-machines,.game-gacha-feature,[data-decor-draw],[data-gold-buy]')).toHaveCount(0);
 // The collection and native fitting controls precede the optional free-play shelf in DOM and visual order.
 const arrangement=await page.locator('.game-decoration').evaluate(el=>{
   const categories=el.querySelector('.game-decor-slots'),collection=el.querySelector('.game-collection'),play=el.querySelector('[data-room-play]');
   return {collectionBeforePlay:!play||!!(collection.compareDocumentPosition(play)&Node.DOCUMENT_POSITION_FOLLOWING),categoriesBeforeCollection:categories.getBoundingClientRect().top<collection.getBoundingClientRect().top,playAfterCollection:!play||play.getBoundingClientRect().top>=collection.getBoundingClientRect().bottom-1};
 });
 expect(arrangement).toEqual({collectionBeforePlay:true,categoriesBeforeCollection:true,playAfterCollection:true});
 if(!large){
  const branch=page.locator('[data-room-try=branch]');
  await branch.scrollIntoViewIfNeeded();await branch.tap();
  await expect(page.locator('[data-room-play] [role=status]')).toBeInViewport();
  expect(await record(page)).toEqual(before);
  await page.locator('[data-room-undo]').tap();expect(await record(page)).toEqual(before);
 }


 await expect(room).toHaveAttribute('data-preview-item',before.decor.equipped.perch);
 await hit(page.locator('[data-decor-slot=water]'));await page.locator('[data-decor-slot=water]').tap();
 await expect(item).toBeVisible();await expect(page.locator('[data-decor-preview=water-aqua-cozy]')).toBeHidden();
 await expect(page.locator('[data-decor-tier=lovely]')).toBeDisabled();
 if(!large)await expect(item).toBeInViewport();
 await hit(item);await item.tap();await expect(room).toHaveAttribute('data-preview-item',target);expect(await record(page)).toEqual(before);
 await info.attach('owned-preview',{body:await page.screenshot(),contentType:'image/png'});
 const cancel=page.locator('[data-decor-cancel]');await hit(cancel);await cancel.tap();await expect(room).toHaveAttribute('data-preview-item',before.decor.equipped.water);expect(await record(page)).toEqual(before);
 await hit(shop);await shop.tap();await expect(shop).toHaveAttribute('aria-pressed','true');await expect(page.locator('[data-decor-draw=water]')).toBeDisabled();
 await expect(page.locator('[data-decor-draw=water]')).toHaveAttribute('data-draw-cost','20');
 await expect(page.locator('[data-game-details=draw-odds]')).toBeVisible();expect(await record(page)).toEqual(before);
 await page.locator('[data-game-close-panel]').tap();await entry.tap();await expect(owned).toHaveAttribute('aria-pressed','true');await expect(page.locator('[data-decor-draw]')).toHaveCount(0);expect(await record(page)).toEqual(before);
 await hit(item);await item.tap();const equip=page.locator(`[data-decor-equip="${target}"]`);await hit(equip);await equip.tap();
 const expected=structuredClone(before);equipDecoration(expected,target);
 await expect.poll(()=>record(page)).toEqual(expected);await expect(page.locator('.game-overlay-message')).toContainText('飾ったよ');
 await page.locator('[data-game-close-panel]').tap();await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');expect(await record(page)).toEqual(expected);
 await expect(page.locator('.game-room [data-equipped-slot=water]')).toHaveAttribute('data-equipped-item',target);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 expect(errors).toEqual([]);
});
