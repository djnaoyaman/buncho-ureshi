import {test,expect} from '@playwright/test';
import {createWorld,createBird,renameBird,validateWorld} from '../../src/engine.js';
import {makeStudioTemplate,validateStudioState} from '../../src/studio.js';

test.use({hasTouch:true});
const KEY='buncho-ureshi-studio-v1', NOW=Date.UTC(2026,10,18,9);
const artwork=page=>page.locator('[data-studio="canvas"]');
const saved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
const worldRecord=(page,world)=>page.evaluate(value=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);
 q.onsuccess=()=>{const db=q.result,t=db.transaction('world',value?'readwrite':'readonly'),s=t.objectStore('world'),r=value?s.put(value,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=t.onabort=()=>reject(t.error)};
}),world);
const nav=page=>page.getByRole('navigation',{name:'作品づくり'});

async function quiet(page){
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{
  Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');
  localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  window.__studioAudioCreated=0;
  for(const key of ['AudioContext','webkitAudioContext'])if(window[key]){
   window[key]=new Proxy(window[key],{construct(Target,args){window.__studioAudioCreated++;return Reflect.construct(Target,args);}});
  }
 },NOW);
}
async function firstView(page,root){
 await expect(artwork(page)).toBeVisible();
 await expect(page.getByRole('heading',{level:1,name:'文鳥アート工房'})).toHaveCount(1);
 if(root===32)await page.addStyleTag({content:'html{font-size:32px!important}'});
 await expect(nav(page).getByRole('link')).toHaveCount(4);
 await expect(page.locator('.studio-sound')).not.toHaveAttribute('open','');
 await expect(page.locator('[data-action=play]')).toBeHidden();
 const geo=await page.evaluate(()=>{
  const c=document.querySelector('[data-studio=canvas]'),r=c.getBoundingClientRect(),links=[...document.querySelectorAll('.studio-steps a')].map(a=>({rect:a.getBoundingClientRect().toJSON(),font:parseFloat(getComputedStyle(a).fontSize),w:a.clientWidth,need:a.scrollWidth}));
  return {top:r.top,bottom:r.bottom,height:r.height,width:r.width,links,iw:innerWidth,ih:innerHeight,scroll:scrollY,scrollWidth:document.documentElement.scrollWidth};
 });
 expect(geo.scroll).toBe(0);
 expect(geo.scrollWidth).toBeLessThanOrEqual(geo.iw+1);
 expect((Math.min(geo.bottom,geo.ih)-geo.top)/geo.height).toBeGreaterThanOrEqual(root===32?.65:.99);
 expect(geo.width).toBeGreaterThanOrEqual(geo.iw-64);
 for(const a of geo.links){
  expect(a.rect.width).toBeGreaterThanOrEqual(44);expect(a.rect.height).toBeGreaterThanOrEqual(44);
  expect(a.rect.top).toBeGreaterThanOrEqual(0);expect(a.rect.bottom).toBeLessThanOrEqual(geo.ih);
  expect(a.rect.left).toBeGreaterThanOrEqual(0);expect(a.rect.right).toBeLessThanOrEqual(geo.iw);
  expect(a.font).toBeGreaterThanOrEqual(root===32?32:15);expect(a.need).toBeLessThanOrEqual(a.w+1);
 }
}
for(const [width,height,root] of [[320,568,16],[390,844,16],[320,568,32],[390,844,32]])test(`artwork and four real actions appear on first screen ${width}x${height}, text ${root}`,async({page},info)=>{
 await page.setViewportSize({width,height});await quiet(page);await page.goto('studio/');await firstView(page,root);
 await info.attach('first-artwork',{body:await page.screenshot(),contentType:'image/png'});
 const before=await saved(page),historyLength=await page.evaluate(()=>history.length);
 await nav(page).getByRole('link',{name:'素材をふやす'}).tap();
 await expect(page).toHaveURL(/\/studio\/#studio-materials$/);await expect(page.locator('#studio-materials')).toBeFocused();
 await page.locator('[data-material=flower]').tap();
 const edited=await saved(page);expect(edited.items.length).toBe(before.items.length+1);
 await page.locator('#studio-materials .studio-back-to-work').tap();
 await expect(page).toHaveURL(/\/studio\/#studio-work$/);await expect(nav(page)).toBeInViewport();
 expect(await page.evaluate(()=>history.length)).toBe(historyLength);
 await expect(page.locator('[data-action=undo]')).toBeEnabled();
 await page.locator('[data-action=undo]').tap();expect(await saved(page)).toEqual(before);
 await page.locator('[data-action=redo]').tap();expect(await saved(page)).toEqual(edited);
 expect(await page.evaluate(()=>window.__studioAudioCreated)).toBe(0);
 await page.reload();await expect(artwork(page)).toBeVisible();expect(await saved(page)).toEqual(edited);
 expect(await page.evaluate(()=>window.__studioAudioCreated)).toBe(0);
});

test('actual game family card opens artwork first, fragment jumps preserve both undo levels and complete game save',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});await quiet(page);await page.goto('');
 const w=createWorld(NOW,2645);w.paused=true;w.settings.motion=false;w.settings.careSound=false;
 const b=w.birds[0];renameBird(w,b.id,'こむぎ');createBird(w,{name:'つき',home:'resident',color:'cinnamon'});w.economy.gold=137;w.economy.lifetimeGold=211;
 const expected=validateWorld(w);await worldRecord(page,expected);const previous=makeStudioTemplate(0);previous.title='前の作品';expect(validateStudioState(previous)).toBe(true);
 await page.evaluate(({key,previous})=>localStorage.setItem(key,JSON.stringify(previous)),{key:KEY,previous});
 await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 expect(await worldRecord(page)).toEqual(expected);
 await page.locator(`.game-main .game-room[data-field=home] button[data-bird-id="${b.id}"]`).tap();
 await page.locator('.game-bird-sheet [data-game-panel=profile]').tap();
 await page.locator(`[data-game-art="${b.id}"]`).first().tap();
 await expect(page).toHaveURL(/\/studio\/$/);await firstView(page,16);
 const memorial=await saved(page);expect(memorial.title).toBe('こむぎの家族');expect(memorial.items.some(o=>o.birdName==='こむぎ')).toBe(true);
 expect(await worldRecord(page)).toEqual(expected);
 await info.attach('family-artwork-first',{body:await page.screenshot(),contentType:'image/png'});
 await nav(page).getByRole('link',{name:'素材をふやす'}).tap();await page.locator('[data-material=flower]').tap();await page.locator('#studio-materials .studio-back-to-work').tap();
 await page.locator('[data-action=undo]').tap();expect(await saved(page)).toEqual(memorial);
 await page.locator('[data-action=undo]').tap();expect(await saved(page)).toEqual(previous);
 await page.reload();await expect(artwork(page)).toBeVisible();expect(await saved(page)).toEqual(previous);
 await page.getByRole('link',{name:'文鳥ぐらしへ',exact:true}).tap();await expect(page).toHaveURL(/\/game\/$/);await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 expect(await worldRecord(page)).toEqual(expected);
});
