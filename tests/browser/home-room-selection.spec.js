import {test,expect} from '@playwright/test';
import {createBird,renameBird,validateWorld} from '../../src/engine.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';

async function record(page,w){
 return page.evaluate(w=>new Promise((resolve,reject)=>{
  const r=indexedDB.open('buncho-ureshi-garden-v1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{const db=r.result,t=db.transaction('world',w?'readwrite':'readonly'),s=t.objectStore('world'),q=w?s.put(w,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)};
 }),w);
}
test.use({hasTouch:true,reducedMotion:'reduce'});
for(const [width,height,font] of [[320,667,16],[375,667,16],[402,874,32]])test(`the selected name stays readable without shifting any home bird at ${width}px / ${font}px text`,async({page})=>{
 const w=colorPlayWorld();
 const birds=[w.birds[0],createBird(w,{home:'resident'}),createBird(w,{home:'resident'})];
 birds.forEach((b,i)=>{renameBird(w,b.id,['もち','はな','ゆき'][i]);b.action={kind:'rest',target:null,startedTick:0};});
 validateWorld(w);
 await page.setViewportSize({width,height});await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await page.evaluate(font=>{document.documentElement.style.fontSize=font+'px';window.dispatchEvent(new Event('resize'));},font);
 const room=page.locator('.game-room[data-field="home"]'),birdsInRoom=room.locator('button.game-room-bird');
 await expect(birdsInRoom).toHaveCount(3);
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='true')await toggle.click();
 await expect(toggle).toHaveAttribute('aria-expanded','false');
 const before=await record(page);
 const inspect=()=>birdsInRoom.evaluateAll(nodes=>nodes.map(node=>{
  const rect=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(n=>Math.round(n*10)/10);};
  const badge=node.querySelector('.game-home-role'),style=getComputedStyle(badge),r=node.getBoundingClientRect();
  return {id:node.dataset.birdId,selected:node.getAttribute('aria-pressed'),rect:rect(node),badge:rect(badge),color:style.color,bg:style.backgroundColor,font:style.fontSize,aria:node.getAttribute('aria-label'),hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button.game-room-bird')===node};
 }));
 const initial=await inspect();
 const luminance=rgb=>{const c=rgb.match(/[0-9.]+/g).slice(0,3).map(Number).map(n=>{const x=n/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});return .2126*c[0]+.7152*c[1]+.0722*c[2];};
 const assertScene=(rows,selected)=>{
  expect(rows.filter(r=>r.selected==='true').map(r=>r.id)).toEqual([selected]);
  for(const r of rows){
   expect(r.rect[2]).toBeGreaterThanOrEqual(44);expect(r.rect[0]).toBeGreaterThanOrEqual(0);expect(r.rect[0]+r.rect[2]).toBeLessThanOrEqual(width+.5);
   expect(r.rect[1]).toBeGreaterThanOrEqual(0);expect(r.rect[1]+r.rect[3]).toBeLessThanOrEqual(height+.5);
   expect(r.hit).toBe(true);
   expect(r.badge[0]).toBeGreaterThanOrEqual(0);expect(r.badge[0]+r.badge[2]).toBeLessThanOrEqual(width+.5);
   const contrast=(Math.max(luminance(r.bg),luminance(r.color))+.05)/(Math.min(luminance(r.bg),luminance(r.color))+.05);
   expect(contrast).toBeGreaterThanOrEqual(4.5);
   if(r.id===selected){expect(r.bg).toBe('rgb(40, 86, 65)');expect(r.color).toBe('rgb(255, 253, 245)');expect(contrast).toBeGreaterThanOrEqual(7);}
   else expect(r.bg).not.toBe('rgb(40, 86, 65)');
  }
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
   const a=rows[i].rect,b=rows[j].rect;
   expect(Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0])<=.5||Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1])<=.5).toBe(true);
  }
 };
 assertScene(initial,birds[0].id);
 for(const b of birds.slice(1)){
  await room.locator(`button[data-bird-id="${b.id}"]`).tap();
  await expect(page.locator('#game-sheet-title')).toHaveText(b.name);
  await page.locator('#game-sheet-close').click();
  await expect(room.locator(`button[data-bird-id="${b.id}"]`)).toHaveAttribute('aria-pressed','true');
  const rows=await inspect();assertScene(rows,b.id);
  expect(rows.map(({rect,badge,font,aria})=>({rect,badge,font,aria}))).toEqual(initial.map(({rect,badge,font,aria})=>({rect,badge,font,aria})));
  expect(await record(page)).toEqual(before);
 }
});
