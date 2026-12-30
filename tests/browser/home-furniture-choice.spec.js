import {test,expect} from '@playwright/test';
import {createBird,validateWorld,serializeWorld,parseSave} from '../../src/engine.js';
import {colorPlayWorld,COLOR_PLAY_NOW as NOW} from '../fixtures/color-play.js';
import {homeFurnitureOptions,homeFurnitureChoice} from '../../src/home-care-response.js';
function fixture(tired=false){
 const w=colorPlayWorld(),first=w.birds[0];
 const second=createBird(w,{home:'resident',stage:'adult',name:first.name,color:'silver'});
 for(const b of [first,second]){
  b.needs.food=85;b.needs.energy=85;b.action={kind:'rest',target:null,startedTick:w.tick};
 }
 first.preference='水浴び';first.personality={curiosity:75,sociability:60,caution:20};
 second.preference='静かな枝';second.personality={curiosity:40,sociability:35,caution:90};
 if(tired)first.needs.energy=30;
 const toy='toy-sky-cozy';
 if(!w.decor.inventory.some(i=>i.id===toy))w.decor.inventory.push({id:toy,slot:'toy',color:'sky',tier:'cozy'});
 w.decor.equipped.toy=toy;
 validateWorld(w);
 return {w,first,second,bath:w.decor.equipped.bath,perch:w.decor.equipped.perch,toy};
}
async function record(page,value){
 return page.evaluate(value=>new Promise((resolve,reject)=>{
  const r=indexedDB.open('buncho-ureshi-garden-v1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{const db=r.result,tx=db.transaction('world',value?'readwrite':'readonly'),q=value?tx.objectStore('world').put(value,'current'):tx.objectStore('world').get('current');tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=()=>reject(tx.error);};
 }),value);
}
async function openTalk(page){
 const details=page.locator('.game-bird-sheet[open] .game-sheet-talk');
 if(!await details.evaluate(el=>el.open))await details.locator(':scope > summary').click();
 const box=details.locator('[data-home-furniture-key]');await expect(box).toBeVisible();return box;
}
async function open(page,w,width){
 await page.setViewportSize({width,height:width===320?568:844});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1','{"enabled":false}');
  localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  window.furnitureChoiceWrites=0;const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){if(this.name==='world'&&key==='current')window.furnitureChoiceWrites++;return put.apply(this,arguments);};
 },NOW);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('#game-open-bird').click();return openTalk(page);
}
const openButton=box=>box.locator('[data-home-furniture-action=open]');
const pick=(box,id)=>box.locator('[data-home-furniture-item="'+id+'"]');
async function choose(box,a,b){
 await openButton(box).click();await pick(box,a).click();await pick(box,b).click();
 return box.locator('[data-home-furniture-result]');
}
test('only current own objects, real individual preferences, rest and unchanged serialized world',()=>{
 const {w,first,second,bath,perch,toy}=fixture();
 const before=serializeWorld(w);
 expect(serializeWorld(parseSave(before))).toBe(before);
 expect(homeFurnitureOptions(w,first).map(i=>i.id)).toEqual([bath,toy,perch]);
 expect(homeFurnitureChoice(w,first,[bath,perch])).toMatchObject({slot:'bath',itemId:bath,pose:'preen'});
 expect(homeFurnitureChoice(w,second,[bath,perch])).toMatchObject({slot:'perch',itemId:perch,pose:'rest'});
 expect(homeFurnitureChoice(w,first,[perch,bath])).toEqual(homeFurnitureChoice(w,first,[bath,perch]));
 expect(homeFurnitureChoice(w,{...first},[bath,perch])).toBeNull();
 for(const picks of [[bath,bath],[bath,'toy-unowned'],[bath],[bath,toy,perch]])
  expect(homeFurnitureChoice(w,first,picks)).toBeNull();
 expect(serializeWorld(w)).toBe(before);
 const changed=structuredClone(w),replacement='toy-mint-cozy';
 if(!changed.decor.inventory.some(i=>i.id===replacement))changed.decor.inventory.push({id:replacement,slot:'toy',color:'mint',tier:'cozy'});
 changed.decor.equipped.toy=replacement;validateWorld(changed);
 expect(homeFurnitureChoice(changed,changed.birds[0],[toy,perch])).toBeNull();
 expect(homeFurnitureOptions(changed,changed.birds[0]).map(i=>i.id)).toEqual([bath,replacement,perch]);
 first.preference='探検';
 expect(homeFurnitureChoice(w,first,[bath,toy])).toMatchObject({slot:'toy',itemId:toy});
 first.needs.energy=30;
 expect(homeFurnitureChoice(w,first,[bath,perch])).toMatchObject({slot:null,pose:'rest'});
 first.needs.food=30;
 expect(homeFurnitureOptions(w,first)).toEqual([]);
 first.needs.food=85;first.action={kind:'nest',target:null,startedTick:w.tick};
 expect(homeFurnitureOptions(w,first)).toEqual([]);
 first.action={kind:'rest',target:null,startedTick:w.tick};
 w.encounters.garden.open=true;
 expect(homeFurnitureOptions(w,first)).toEqual([]);
});
for(const width of [320,390])test('same furniture pair shows the actual selected bird and no save '+width,async({page},info)=>{
 const {w,first,second,bath,perch,toy}=fixture(),box=await open(page,w,width);
 const before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 expect(before).toEqual(w);
 await expect(openButton(box)).toBeEnabled();await openButton(box).click();
 await expect(box.locator('[data-home-furniture-item]')).toHaveCount(3);
 for(const id of [bath,perch,toy]){
  const btn=pick(box,id);await btn.scrollIntoViewIfNeeded();
  const bounds=await btn.boundingBox();expect(bounds.height).toBeGreaterThanOrEqual(44);expect(bounds.width).toBeGreaterThanOrEqual(44);
 }
 // Stale markup and a forged item cannot choose a real furnishing.
 await pick(box,bath).evaluate(el=>{const box=el.closest('[data-home-furniture-key]'),old=box.dataset.homeFurnitureKey;box.dataset.homeFurnitureKey='stale';el.click();box.dataset.homeFurnitureKey=old;});
 await expect(pick(box,bath)).toHaveAttribute('aria-pressed','false');
 await pick(box,bath).evaluate(el=>{const old=el.dataset.homeFurnitureItem;el.dataset.homeFurnitureItem='unknown';el.click();el.dataset.homeFurnitureItem=old;});
 await expect(pick(box,bath)).toHaveAttribute('aria-pressed','false');
 await pick(box,bath).click();await pick(box,perch).click();
 const result=box.locator('[data-home-furniture-result=bath]');await expect(result).toBeVisible();await expect(result).toBeFocused();
 await expect(result.locator('[data-home-furniture-shown="'+bath+'"] [data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-bird',first.id);
 await expect(result.locator('[data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-pose','preen');
 await expect(result.locator('[data-home-furniture-shown="'+perch+'"]')).toBeVisible();
 await result.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
 expect(await result.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await record(page)).toEqual(before);
 await box.locator('[data-home-furniture-action=again]').click();
 await pick(box,toy).click();await pick(box,perch).click();
 const alternative=box.locator('[data-home-furniture-result=toy]');
 await expect(alternative.locator('[data-home-furniture-shown="'+toy+'"] [data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-bird',first.id);
 await page.locator('.game-bird-sheet [data-bird-step="1"]').click();
 await expect(page.locator('#game-care-pet')).toHaveAttribute('data-care-bird-id',second.id);
 const other=await openTalk(page);
 await expect(other.locator('[data-home-furniture-result]')).toHaveCount(0);
 const next=await choose(other,bath,perch);
 await expect(next).toHaveAttribute('data-home-furniture-result','perch');
 await expect(next.locator('[data-home-furniture-shown="'+perch+'"] [data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-bird',second.id);
 await expect(next.locator('[data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-pose','rest');
 await info.attach('individual-furniture-choice',{body:await page.screenshot(),contentType:'image/png'});
 await other.locator('[data-home-furniture-action=close]').click();
 await expect(other.locator('[data-home-furniture-result]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
});
test('a tired resident rests between the actual objects and can leave without writing',async({page})=>{
 const {w,bath,toy,first}=fixture(true),box=await open(page,w,390);
 const before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 const result=await choose(box,bath,toy);
 await expect(result).toHaveAttribute('data-home-furniture-result','rest');
 await expect(result.locator('[data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-bird',first.id);
 await expect(result.locator('[data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-pose','rest');
 await expect(result.locator('[data-home-furniture-shown] [data-home-furniture-bird]')).toHaveCount(0);
 await page.locator('#game-sheet-close').click();
 await page.locator('#game-open-bird').click();
 const reopened=await openTalk(page);await expect(openButton(reopened)).toBeVisible();
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
});
