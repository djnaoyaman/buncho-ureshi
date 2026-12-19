import {test,expect} from '@playwright/test';
for(const size of [{width:320,height:568},{width:375,height:667}])test(`event icons and close on small screens ${size.width}`,async({page,baseURL},info)=>{
 await page.setViewportSize(size);
 const base=new URL('./',baseURL).href,fixtureURL=new URL('game/?qa-story-standalone',base).href;
 // Isolate the native controller from the asynchronous game host and its rendering.
 await page.route(fixtureURL,route=>route.fulfill({contentType:'text/html',body:`<!doctype html><link rel="stylesheet" href="${base}src/style.css"><link rel="stylesheet" href="${base}src/encounter-ui.css"><link rel="stylesheet" href="${base}src/game.css"><body data-world="buncho" data-scene-controls="open"><main class="game-world"><div id="event-test" class="game-encounter-host" style="position:fixed;inset:0"></div></main></body>`}));
 await page.goto(fixtureURL);
 await page.evaluate(async base=>{
  const {createWorld}=await import(base+'src/engine.js');
  const {encounterSystem}=await import(base+'src/encounters.js');
  const {expeditionToken}=await import(base+'src/garden-expedition.js');
  const {mountEncounterPanel}=await import(base+'src/encounter-controller.js');
  const w=createWorld(Date.UTC(2026,10,14,8));encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
  window.eventBefore=JSON.stringify(w);window.eventWorld=w;window.hostEvents=0;document.addEventListener('buncho-game-will-render',()=>window.hostEvents++);
  window.eventPanel=mountEncounterPanel(document.querySelector('#event-test'),{base,getWorld:()=>w,initialMode:'garden',transact:async fn=>fn(w)});
 },base);
 const boxes=await page.locator('.finch-garden > details[name="garden-story"] > summary').evaluateAll(ns=>ns.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom}}));expect(boxes).toHaveLength(3);for(let i=1;i<boxes.length;i++){expect(Math.abs(boxes[i-1].y-boxes[i].y)).toBeLessThan(1);expect(boxes[i-1].r).toBeLessThanOrEqual(boxes[i].x);}
 for(const name of ['leaf-gift','expedition','showcase']){
  const card=page.locator(`[data-garden-details="${name}"]`),summary=card.locator(':scope > summary');
  await expect(summary).toBeVisible();await expect(summary).toHaveText({'leaf-gift':'はっぱ',expedition:'たんけん',showcase:'発表会'}[name]);await expect(summary.locator('.garden-story-label')).toBeVisible();
  const box=await summary.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.width).toBeLessThanOrEqual(56);expect(box.height).toBeGreaterThanOrEqual(44);expect(await summary.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));})).toBe(true);
  await summary.click();const close=card.locator('.garden-story-header [data-garden-story-close]');await expect(close).toBeVisible();
  await expect(card.locator('.garden-story-title')).toBeVisible();
  const cb=await close.boundingBox();expect(cb.x).toBeGreaterThanOrEqual(0);expect(cb.y).toBeGreaterThanOrEqual(0);expect(cb.x+cb.width).toBeLessThanOrEqual(size.width);expect(cb.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({path:info.outputPath(`${name}-${size.width}.png`)});
  await close.click();await expect(card).not.toHaveAttribute('open','');await expect(summary).toBeFocused();
  await summary.press('Enter');await expect(close).toBeVisible();await close.focus();await page.keyboard.press('Escape');await expect(summary).toBeFocused();
 }
 expect(await page.evaluate(()=>hostEvents)).toBe(0);
 expect(await page.evaluate(()=>JSON.stringify(eventWorld)===eventBefore)).toBe(true);
 await page.evaluate(()=>eventPanel.destroy());
});
