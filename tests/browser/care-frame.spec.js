import {test,expect,devices} from '@playwright/test';
import {COLOR_PLAY_NOW} from '../fixtures/color-play.js';

for(const [width,height] of [[320,568],[375,667],[390,844],[430,932]]){
 test('first meal is visible with the portrait, then returns home at '+width,async({page})=>{
  await page.setViewportSize({width,height});
  await page.addInitScript(now=>{
   Date.now=()=>now;
   localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
   localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
  },COLOR_PLAY_NOW);
  await page.goto('game/');
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  await page.locator('[data-first-care=begin]').click();
  const bird=page.locator('button[data-game-scene-select][data-bird-id=b1]');
  await bird.click();
  const sheet=page.locator('.game-bird-sheet[open]');
  await expect(sheet.locator('[data-first-care-step=care]')).toBeVisible();
  await expect(sheet.locator('.game-bird-switch')).toHaveCount(0);
  await expect(sheet.locator('#game-care-pet-keyboard')).toBeHidden();
  const food=sheet.locator('#game-care-feed');
  await expect(food).toBeEnabled();
  for(const selector of ['#game-care-pet .game-sprite','#game-care-feed','#game-talk-call','[data-first-care-step=care] p']){
   const area=sheet.locator(selector);
   await expect(area).toBeVisible();
   const box=await area.boundingBox();
   expect(box.y).toBeGreaterThanOrEqual(-1);
   expect(box.y+box.height).toBeLessThanOrEqual(height+1);
   expect(box.x).toBeGreaterThanOrEqual(-1);
   expect(box.x+box.width).toBeLessThanOrEqual(width+1);
  }
  expect(await sheet.evaluate(dialog=>dialog.scrollTop)).toBeLessThanOrEqual(1);
  await food.click();
  await expect(sheet.locator('.game-care-feedback')).toContainText('もぐもぐ');
  await expect(sheet.locator('[data-first-care-step=done]')).toBeVisible();
  await expect(sheet.locator('#game-care-pet .game-sprite')).toBeInViewport({ratio:.8});
  await sheet.locator('[data-first-care=finish]').click();
  await expect(sheet).toHaveCount(0);
  await expect(bird).toBeVisible();
  await expect(page.locator('[data-first-care-step]')).toHaveCount(0);
 });
}

test.describe('thumb controls',()=>{
 test('a real tap at each step completes the first meal without a mouse',async({browser,browserName,baseURL},info)=>{
  const {defaultBrowserType,...phone}=devices[browserName==='webkit'?'iPhone 13':'Pixel 7'];
  const size={width:375,height:667};
  const context=await browser.newContext({...phone,baseURL,screen:size,viewport:size,isMobile:true,hasTouch:true});
  const page=await context.newPage();
  try{
  await page.addInitScript(now=>{
   Date.now=()=>now;
   localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
   localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
  },COLOR_PLAY_NOW);
  await page.goto('game/');
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  const environment=await page.evaluate(()=>({
   app:document.body.dataset.gameDevice,blocked:document.body.dataset.gameViewBlocked,
   orientation:screen.orientation?.type,width:screen.width,height:screen.height,
   notice:document.querySelector('.game-environment-notice[open]')?.textContent
  }));
  expect(environment.app,JSON.stringify(environment)).toBe('touch');
  expect(environment.notice,JSON.stringify(environment)).toBeUndefined();
  await expect(page.locator('[data-first-care=begin]')).toBeVisible();
  await page.locator('[data-first-care=begin]').tap();
  await page.locator('button[data-game-scene-select][data-bird-id=b1]').tap();
  const sheet=page.locator('.game-bird-sheet[open]');
  await expect(sheet.locator('#game-care-feed')).toBeInViewport({ratio:0.95});
  await info.attach('first-meal',{body:await page.screenshot(),contentType:'image/png'});
  await sheet.locator('#game-care-feed').tap();
  await expect(sheet.locator('.game-care-feedback')).toContainText('もぐもぐ');
  await sheet.locator('[data-first-care=finish]').tap();
  await expect(sheet).toHaveCount(0);
  }finally{await context.close();}
 });
});
