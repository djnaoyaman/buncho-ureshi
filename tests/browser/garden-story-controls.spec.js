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

test('a child can compare visible clues, bring one back and reread the same clue without more rewards',async({page,baseURL},info)=>{
 await page.setViewportSize({width:320,height:568});
 await page.emulateMedia({reducedMotion:'reduce'});
 const base=new URL('./',baseURL).href,fixtureURL=new URL('game/?qa-observation-standalone',base).href;
 await page.route(fixtureURL,route=>route.fulfill({contentType:'text/html',body:`<!doctype html><link rel="stylesheet" href="${base}src/style.css"><link rel="stylesheet" href="${base}src/encounter-ui.css"><link rel="stylesheet" href="${base}src/game.css"><link rel="stylesheet" href="${base}src/game-keepsake-card.css"><body data-world="buncho" data-scene-controls="open"><main class="game-world"><div id="event-test" class="game-encounter-host" style="position:fixed;inset:0"></div></main></body>`}));
 await page.goto(fixtureURL);
 await page.evaluate(async base=>{
  const {createWorld,validateWorld,parseSave,serializeWorld}=await import(base+'src/engine.js');
  const {encounterSystem}=await import(base+'src/encounters.js');
  const {expeditionToken}=await import(base+'src/garden-expedition.js');
  const {mountEncounterPanel}=await import(base+'src/encounter-controller.js');
  const {renderExpeditionDiary}=await import(base+'src/garden-expedition-ui.js');
  const w=createWorld(Date.UTC(2026,10,14,8));encounterSystem.selectGarden(w,'komorebi',expeditionToken(w));
  w.encounters.gardenFriends.regulars.slice(0,2).forEach(r=>r.lastInteractionTick=w.tick);
  window.eventWorld=w;window.eventBefore=structuredClone(w);
  window.eventPanel=mountEncounterPanel(document.querySelector('#event-test'),{base,getWorld:()=>w,initialMode:'garden',transact:async fn=>{const result=fn(w);validateWorld(w);return result;},onDiary:()=>{const restored=parseSave(serializeWorld(w));window.eventPanel.destroy();const d=document.querySelector('#event-test');d.style.position='static';d.innerHTML=renderExpeditionDiary(restored,{base});}});
 },base);
 const card=page.locator('[data-garden-details="expedition"]');
 await card.locator(':scope > summary').click();
 await card.locator('[data-expedition-actor="0"]').selectOption({index:0});
 await card.locator('[data-expedition-actor="1"]').selectOption({index:1});
 await card.locator('[data-expedition-start="brook"]').click();
 await card.locator('[data-expedition-choice="listen"]').click();
 const stamp=card.locator('[data-expedition-observation]');
 await expect(stamp).toHaveAttribute('data-expedition-observation','listen');
 await expect(stamp).toContainText('ぽちゃん・ころん・ぽちゃん');
 await stamp.scrollIntoViewIfNeeded();
 const first=await stamp.locator('svg').innerHTML();
 await page.screenshot({path:info.outputPath('rhythm-discovery.png')});
 await card.locator('[data-expedition-choice="look"]').click();
 await expect(stamp).toHaveAttribute('data-expedition-observation','look');
 expect(await stamp.locator('svg').innerHTML()).not.toBe(first);
 await stamp.scrollIntoViewIfNeeded();
 const area=await stamp.boundingBox();expect(area.width).toBeGreaterThan(80);expect(area.x).toBeGreaterThanOrEqual(0);expect(area.x+area.width).toBeLessThanOrEqual(320);
 await page.screenshot({path:info.outputPath('shape-discovery.png')});
 await card.locator('[data-expedition-choice="listen"]').click();
 await expect(stamp).toHaveAttribute('data-expedition-observation','listen');
 expect(await page.evaluate(()=>({gold:eventWorld.economy.gold,seed:eventWorld.seed,birds:JSON.stringify(eventWorld.birds),before:JSON.stringify(eventBefore.birds)}))).toEqual(await page.evaluate(()=>({gold:eventBefore.economy.gold,seed:eventBefore.seed,birds:JSON.stringify(eventBefore.birds),before:JSON.stringify(eventBefore.birds)})));
 await card.locator('[data-expedition-complete]').click();
 await expect(card.locator('[data-expedition-diary]')).toBeVisible();
 await card.locator('[data-expedition-diary]').click();
 const saved=page.locator('.expedition-diary [data-expedition-observation]');
 await expect(saved).toHaveAttribute('data-expedition-observation','listen');
 expect(await saved.locator('svg').innerHTML()).toBe(first);
 expect(await page.evaluate(()=>eventWorld.economy.gold-eventBefore.economy.gold)).toBe(2);
});

test('native game saves the chosen observation through IndexedDB and restores it into the diary after reload',async({page})=>{
 test.setTimeout(90000);
 const {setup}=await import('../fixtures/garden-terrain-browser.js');
 const save=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
  const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{const db=r.result,t=db.transaction('world','readonly'),q=t.objectStore('world').get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error);};
 }));
 await page.emulateMedia({reducedMotion:'reduce'});
 await setup(page,'komorebi',375,false,false,{nativeSource:true,quietPredators:true,height:667,prepareWorld:w=>{
  w.settings.careSound=false;
  w.encounters.gardenFriends.regulars.slice(0,2).forEach(r=>r.lastInteractionTick=w.tick);
 }});
 const before=await save();
 const card=page.locator('[data-garden-details="expedition"]');
 await card.locator(':scope > summary').click();
 await card.locator('[data-expedition-actor="0"]').selectOption({index:0});
 await card.locator('[data-expedition-actor="1"]').selectOption({index:1});
 await card.locator('[data-expedition-start="grove"]').click();
 await card.locator('[data-expedition-choice="listen"]').click();
 await expect(card.locator('[data-expedition-observation]')).toHaveAttribute('data-expedition-observation','listen');
 const chosen=await save();
 expect(chosen.expedition.entries.at(-1).approach).toBe('listen');
 await card.locator('[data-expedition-choice="look"]').click();
 await expect(card.locator('[data-expedition-observation]')).toHaveAttribute('data-expedition-observation','look');
 const compare=await save();
 const expected=structuredClone(chosen);expected.expedition.entries.at(-1).approach='look';expected.revision=compare.revision;
 expect(compare).toEqual(expected);
 await card.locator('[data-expedition-complete]').click();
 await expect(card.locator('[data-expedition-diary]')).toBeVisible();
 await card.locator('[data-expedition-diary]').click();
 const souvenir=page.locator('.expedition-diary [data-expedition-observation]');
 await expect(souvenir).toHaveAttribute('data-expedition-observation','look');
 await expect(souvenir).toContainText('ハートの かげ');
 const earned=await save();
 expect(earned.economy.gold).toBe(before.economy.gold+2);
 expect(earned.birds).toEqual(before.birds);expect(earned.seed).toBe(before.seed);
 await page.reload();await page.clock.runFor(2500);
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('[data-game-open-menu]').click();await page.locator('.game-secondary-menu [data-game-panel="diary"]').click();
 await expect(souvenir).toHaveAttribute('data-expedition-observation','look');
 const restored=await save();
 expect(restored.expedition).toEqual(earned.expedition);
 expect(restored.economy.gold).toBe(earned.economy.gold);
});
