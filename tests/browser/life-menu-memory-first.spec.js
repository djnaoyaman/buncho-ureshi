import {test,expect,devices} from '@playwright/test';
import {createWorld,claimCareBase,claimHouseholdIncome,economyToken} from '../../src/engine.js';
import {diaryFixture,NOW} from '../fixtures/diary-paper.js';

const read=(page,value)=>page.evaluate(value=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('buncho-ureshi-garden-v1',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('world',value?'readwrite':'readonly'),q=value?t.objectStore('world').put(value,'current'):t.objectStore('world').get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)};
}),value);
async function setup(page,world){
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho-game-device-choice-v1','continue');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await read(page,world);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
}
async function openMenu(page){
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('#game-nav-open').tap();await expect(page.locator('.game-secondary-menu')).toHaveAttribute('open','');
}
async function initialHit(button,font){
 await expect.poll(()=>button.evaluate((b,font)=>{
  const m=b.closest('.game-secondary-menu'),r=b.getBoundingClientRect(),v=m.getBoundingClientRect(),t=b.querySelector('span')??b;
  const q=document.createRange();q.selectNodeContents(t);const text=[...q.getClientRects()].filter(x=>x.width>0);
  const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return m.scrollTop===0&&r.width>=44&&r.height>=44&&r.left>=v.left&&r.right<=v.right&&r.top>=v.top&&r.bottom<=v.bottom&&r.top>=0&&r.bottom<=innerHeight&&b.contains(hit)&&parseFloat(getComputedStyle(t).fontSize)>=font&&text.every(x=>x.left>=r.left-.5&&x.right<=r.right+.5&&x.top>=r.top-.5&&x.bottom<=r.bottom+.5);
 },font)).toBe(true);
}
for(const [width,height,font] of [[320,568,16],[390,844,16],[320,568,32],[390,844,32],[667,375,16]])test(`family and diary are immediately reachable ${width>height?"after rotation":""} at ${width}x${height}, text ${font}px`,async({browser,browserName,baseURL},info)=>{
 const context=await browser.newContext({...devices[browserName==='webkit'?'iPhone 13':'Pixel 7'],baseURL,viewport:width>height?{width:height,height:width}:{width,height},screen:width>height?{width:height,height:width}:{width,height},reducedMotion:'reduce',storageState:{cookies:[],origins:[]}});
 try{
  const page=await context.newPage();await setup(page,diaryFixture('mixed'));await page.addStyleTag({content:`html{font-size:${font}px!important}`});
  const before=await read(page);await openMenu(page);
  const menu=page.locator('.game-secondary-menu'),receipt=menu.locator('[data-game-details=household-rewards]'),family=menu.locator('#game-menu-family'),diary=menu.locator('#game-menu-diary');
  await expect(menu.locator('.game-tabs > button')).toHaveCount(10);await expect(receipt).not.toHaveAttribute('open','');await expect(receipt.locator('[data-household-income]')).not.toBeInViewport();await expect(receipt.locator('[data-care-base]')).not.toBeInViewport();
  await initialHit(family,font);await initialHit(diary,font);
  // Touch devices intentionally pause this portrait-only game in landscape.
  // Verify the real gate and return, then verify the same original menu.
  if(width>height){
   await page.setViewportSize({width,height});
   await expect(page.getByRole('heading',{name:'端末を縦に戻してください'})).toBeVisible();
   expect(await read(page)).toEqual(before);
   await page.setViewportSize({width:height,height:width});
   await expect(page.getByRole('heading',{name:'端末を縦に戻してください'})).not.toBeVisible();
   await expect(menu).toHaveAttribute('open','');
   await initialHit(family,font);await initialHit(diary,font);
  }
  await info.attach('first-view',{body:await page.screenshot({scale:'css'}),contentType:'image/png'});
  await family.tap();await expect(page.locator('.game-app')).toHaveAttribute('data-panel','family');await expect(page.locator('.game-family-tree')).toBeVisible();
  await page.locator('[data-game-close-panel]').tap();await openMenu(page);await initialHit(diary,font);await diary.tap();
  await expect(page.locator('.game-app')).toHaveAttribute('data-panel','diary');await expect(page.locator('.game-panel-overlay[open]')).toBeVisible();
  await page.locator('[data-game-close-panel]').tap();await openMenu(page);
  await initialHit(family,font);await initialHit(diary,font);
  await expect(receipt).not.toHaveAttribute('open','');
  // Native disclosure and navigation have not touched any of the synthetic
  // world's identities, ancestry, memories, currency, time or random state.
  expect(await read(page)).toEqual(before);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }finally{await context.close()}
});

test('optional reward disclosure preserves exact engine receipts and reopens without a second award',async({browser,browserName,baseURL})=>{
 const context=await browser.newContext({...devices[browserName==='webkit'?'iPhone 13':'Pixel 7'],baseURL,viewport:{width:320,height:568},screen:{width:320,height:568},reducedMotion:'reduce',storageState:{cookies:[],origins:[]}});
 try{
  const page=await context.newPage(),w=createWorld(NOW,721);w.paused=true;w.settings.motion=false;w.settings.careSound=false;w.birds[0].needs.food=w.birds[0].needs.energy=100;
  await setup(page,w);await openMenu(page);
  const expected=await read(page),menu=page.locator('.game-secondary-menu'),box=menu.locator('[data-game-details=household-rewards]'),summary=box.locator(':scope > summary'),gems=box.locator('[data-care-base]'),gold=box.locator('[data-household-income]');
  await expect(box).not.toHaveAttribute('open','');await summary.tap();await expect(box).toHaveAttribute('open','');expect(await read(page)).toEqual(expected);
  const g=claimCareBase(expected,economyToken(expected),NOW);expect(g.gemAward).toBe(30);await gems.tap();await expect.poll(()=>read(page)).toEqual(expected);await expect(gems).toBeDisabled();await expect(box).toHaveAttribute('open','');await expect(summary).toBeFocused();
  const r=claimHouseholdIncome(expected,economyToken(expected),NOW);expect(r.goldAward).toBe(30);await gold.tap();await expect.poll(()=>read(page)).toEqual(expected);await expect(gold).toBeDisabled();await expect(box).toHaveAttribute('open','');await expect(summary).toBeFocused();
  await summary.tap();await expect(box).not.toHaveAttribute('open','');await page.locator('.game-menu-close').tap();await openMenu(page);await initialHit(menu.locator('#game-menu-family'),15);await expect(box).not.toHaveAttribute('open','');
  await page.reload();await openMenu(page);await expect(box).not.toHaveAttribute('open','');await summary.tap();await expect(gems).toBeDisabled();await expect(gold).toBeDisabled();expect(await read(page)).toEqual(expected);
 }finally{await context.close()}
});
