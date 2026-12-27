import {test,expect} from '@playwright/test';
import {familyGuideWorld} from '../fixtures/family-garden-guide.js';
import {COLOR_PLAY_NOW} from '../fixtures/color-play.js';

async function openFamilyGuide(page,baseURL,fixture){
 await page.setViewportSize({width:320,height:568});
 await page.emulateMedia({reducedMotion:'reduce'});
 const base=new URL('./',baseURL).href,fixtureURL=new URL('game/?qa-family-guide',base).href;
 await page.route(fixtureURL,route=>route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="${base}src/style.css"><link rel="stylesheet" href="${base}src/encounter-ui.css"><link rel="stylesheet" href="${base}src/game.css"><body data-world="buncho" data-scene-controls="open"><main class="game-world"><div id="event-test" class="game-encounter-host" style="position:fixed;inset:0"></div></main></body>`}));
 const {world,parent,child}=fixture;
 await page.addInitScript(now=>{Date.now=()=>now;},COLOR_PLAY_NOW+1000000);
 await page.goto(fixtureURL);
 const before=JSON.stringify(world);
 await page.evaluate(async({base,world})=>{
  const {mountEncounterPanel}=await import(base+'src/encounter-controller.js');
  window.eventWorld=world;window.guideTransactions=0;
  window.eventPanel=mountEncounterPanel(document.querySelector('#event-test'),{base,getWorld:()=>world,
   initialMode:'garden',getSound:()=>false,transact:async fn=>{window.guideTransactions++;return fn(world);}});
 },{base,world});
 return {base,before,world,parent,child};
}

test('the taught child guides its actual parent through two views without a save transaction',async({page,baseURL},info)=>{
 const {base,before,parent,child}=await openFamilyGuide(page,baseURL,familyGuideWorld());
 const card=page.locator('[data-garden-details=expedition]'),summary=card.locator(':scope > summary');
 await summary.click();
 const guide=card.locator('[data-family-guide-key]'),follow=guide.getByRole('button',{name:'あとを ついていく'}),stay=guide.getByRole('button',{name:'ここで いっしょに きく'});
 await expect(guide.getByRole('heading')).toHaveText('そらが あんないするよ');
 await expect(guide.locator('[data-family-guide-cue=talk]')).toContainText('みずの リズム');
 await expect(guide.locator('[data-family-guide-cue-bird]')).toHaveAttribute('data-pose','left');
 for(const button of [follow,stay]){
  await expect(button).toBeInViewport();
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await follow.click();
 await expect(follow).toBeFocused();
 await expect(follow).toHaveAttribute('aria-pressed','true');
 const childSprite=guide.locator('[data-family-guide-role=child]'),parentSprite=guide.locator('[data-family-guide-role=parent]');
 await expect(childSprite.locator('[data-family-guide-bird]')).toHaveAttribute('data-family-guide-bird',child.id);
 await expect(parentSprite.locator('[data-family-guide-bird]')).toHaveAttribute('data-family-guide-bird',parent.id);
 await expect(childSprite.locator('img')).toHaveAttribute('src',/juvenile/);
 const nearChild=await childSprite.boundingBox(),nearParent=await parentSprite.boundingBox();
 expect(nearChild.y).toBeLessThan(nearParent.y);
 await stay.click();
 await expect(stay).toBeFocused();
 await expect(guide.locator('[data-family-guide-result]')).toHaveAttribute('data-family-guide-result','stay');
 await expect(childSprite.locator('[data-family-guide-bird]')).toHaveAttribute('data-pose','left');
 const sideChild=await childSprite.boundingBox(),sideParent=await parentSprite.boundingBox();
 expect(Math.abs(sideChild.y-sideParent.y)).toBeLessThan(1);
 expect(sideChild.x-sideParent.x).toBeLessThan(nearChild.x-nearParent.x);
 await page.screenshot({path:info.outputPath('family-guide-together.png')});
 await page.keyboard.press('Escape');
 await expect(summary).toBeFocused();
 expect(await page.evaluate(()=>[JSON.stringify(window.eventWorld),window.guideTransactions])).toEqual([before,0]);
 await summary.click();
 const retreat=await page.evaluate(async base=>{
  const {arriveGardenCrow}=await import(base+'src/garden-crows.js'),w=window.eventWorld;
  w.paused=false;
  const result=arriveGardenCrow(w,'large-billed-crow',Date.now(),{worldId:w.worldId,revision:w.revision,gardenId:w.encounters.garden.id});
  document.querySelector('[data-family-guide-choice=follow]').click();
  const staleRejected=document.querySelector('[data-family-guide-result]')?.getAttribute('data-family-guide-result')!=='follow';
  window.eventPanel.refresh();
  return result.changed&&result.hostile&&staleRejected;
 },base);
 expect(retreat).toBe(true);
 await expect(guide).toHaveCount(0);
 await expect(card).not.toHaveAttribute('open','');
 const exit=page.locator('.finch-crow-notice[data-crow-phase=visiting] [data-finch-go-home]');
 await expect(exit).toBeVisible();
 expect(await exit.evaluate(button=>{
  const r=button.getBoundingClientRect();
  return button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
 })).toBe(true);
 expect(await page.evaluate(()=>window.guideTransactions)).toBe(0);
 await page.evaluate(()=>window.eventPanel.destroy());
});

test('the family can choose two inherited clues, keeping focus and the exact save',async({page,baseURL},info)=>{
 const {base,before,child,parent}=await openFamilyGuide(page,baseURL,familyGuideWorld('listen',{both:true}));
 const expedition=page.locator('[data-garden-details=expedition]'),summary=expedition.locator(':scope > summary');
 await summary.click();
 const guide=expedition.locator('[data-family-guide-key]');
 const sound=guide.getByRole('button',{name:'みずの リズム'}),pattern=guide.getByRole('button',{name:'そらの うつった なみ'});
 await expect(pattern).toHaveAttribute('aria-pressed','true');
 await expect(guide.locator('[data-family-guide-cue-bird]')).toHaveAttribute('data-pose','right');
 expect((await sound.boundingBox()).height).toBeGreaterThanOrEqual(44);
 const scene=guide.locator('[data-family-guide-result]'),young=scene.locator('[data-family-guide-role=child] [data-family-guide-bird]'),adult=scene.locator('[data-family-guide-role=parent] [data-family-guide-bird]');
 await guide.getByRole('button',{name:'ここで いっしょに みる'}).click();
 await expect(scene.locator('[data-expedition-observation]')).toHaveAttribute('data-expedition-observation','look');
 await expect(young).toHaveAttribute('data-family-guide-bird',child.id);
 await expect(adult).toHaveAttribute('data-family-guide-bird',parent.id);
 await expect(young).toHaveAttribute('data-pose','right');
 await sound.click();
 await expect(sound).toBeFocused();
 await expect(sound).toHaveAttribute('aria-pressed','true');
 await expect(guide.locator('[data-family-guide-cue-bird]')).toHaveAttribute('data-pose','left');
 await expect(scene).toHaveCount(0);
 await page.evaluate(()=>window.eventPanel.refresh());
 await expect(sound).toBeFocused();
 await expect(sound).toHaveAttribute('aria-pressed','true');
 await guide.getByRole('button',{name:'ここで いっしょに きく'}).click();
 await expect(scene.locator('[data-expedition-observation]')).toHaveAttribute('data-expedition-observation','listen');
 await expect(young).toHaveAttribute('data-pose','left');
 await scene.scrollIntoViewIfNeeded();
 await page.screenshot({path:info.outputPath('family-guide-memory.png')});
 await page.keyboard.press('Escape');
 await expect(summary).toBeFocused();
 expect(await page.evaluate(()=>[JSON.stringify(window.eventWorld),window.guideTransactions])).toEqual([before,0]);
 await summary.click();
 await expect(sound).toHaveAttribute('aria-pressed','true');
 const retreat=await page.evaluate(async base=>{
  const {arriveGardenCrow}=await import(base+'src/garden-crows.js'),w=window.eventWorld;
  w.paused=false;
  const r=arriveGardenCrow(w,'large-billed-crow',Date.now(),{worldId:w.worldId,revision:w.revision,gardenId:w.encounters.garden.id});
  const saved=JSON.stringify(w);
  document.querySelector('[data-family-guide-memory="brook:look"]').click();
  const ignored=document.querySelector('[data-family-guide-selected]')?.getAttribute('data-family-guide-selected')==='brook:listen';
  window.eventPanel.refresh();
  return r.changed&&r.hostile&&ignored&&JSON.stringify(w)===saved;
 },base);
 expect(retreat).toBe(true);
 await expect(guide).toHaveCount(0);
 await expect(expedition).not.toHaveAttribute('open','');
 const exit=page.locator('.finch-crow-notice[data-crow-phase=visiting] [data-finch-go-home]');
 expect(await exit.evaluate(button=>{
  const box=button.getBoundingClientRect();
  return button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
 })).toBe(true);
 expect(await page.evaluate(()=>window.guideTransactions)).toBe(0);
 await page.evaluate(()=>window.eventPanel.destroy());
});

test('a quiet child invites the same water discovery with another pose and two distinct views',async({page,baseURL})=>{
 const {before,child}=await openFamilyGuide(page,baseURL,familyGuideWorld('listen',{childPreference:'静かな枝'}));
 const card=page.locator('[data-garden-details=expedition]'),summary=card.locator(':scope > summary');
 await summary.click();
 const guide=card.locator('[data-family-guide-key]'),cue=guide.locator('[data-family-guide-cue=rest]');
 const childCue=cue.locator('[data-family-guide-cue-bird]'),detail=guide.locator('[data-family-guide-detail]');
 await expect(cue).toContainText('そっと たちどまった');
 await expect(childCue).toHaveAttribute('data-family-guide-cue-bird',child.id);
 await expect(childCue).toHaveAttribute('data-pose','rest');
 await expect(cue).toBeInViewport();
 for(const [name,pose,text] of [['あとを ついていく','right','いしに ぽちゃん'],['ここで いっしょに きく','rest','おとが かさなる']]){
  const button=guide.getByRole('button',{name});
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await button.click();
  await expect(button).toBeFocused();
  await expect(detail).toContainText(text);
  await expect(guide.locator('[data-family-guide-role=child] [data-family-guide-bird]')).toHaveAttribute('data-pose',pose);
 }
 await page.keyboard.press('Escape');
 await expect(summary).toBeFocused();
 expect(await page.evaluate(()=>[JSON.stringify(window.eventWorld),window.guideTransactions])).toEqual([before,0]);
 await page.evaluate(()=>window.eventPanel.destroy());
});

test('two siblings notice different details by taking turns leading the same garden discovery',async({page,baseURL})=>{
 const fixture=familyGuideWorld('listen',{both:true,siblingPreference:'静かな枝'}),{world,child,sibling}=fixture;
 // Only the other child knows the sound. The regular guide starts from the child's sight memory.
 world.journal=world.journal.filter(e=>!(e.kind==='family-garden-memory'&&e.ids[1]===child.id&&e.condition.endsWith(':listen')));
 const {before}=await openFamilyGuide(page,baseURL,fixture);
 const card=page.locator('[data-garden-details=expedition]'),summary=card.locator(':scope > summary');
 await summary.click();
 const group=card.locator('[data-family-exchange-key]'),choice=order=>group.locator(`[data-family-exchange-order="${order}"]`);
 const result=group.locator('[data-family-exchange-result]');
 await group.locator('summary').click();
 await expect(choice('listen')).toContainText(`そら（番号 ${sibling.id.slice(1)}）と きく`);
 await expect(choice('look')).toContainText(`そら（番号 ${child.id.slice(1)}）と みる`);
 for(const [order,first,second,lastClue] of [['listen',sibling,child,'そらを うつす 小さな わ'],['look',child,sibling,'「ころん」と きこえた']]){
  expect((await choice(order).boundingBox()).height).toBeGreaterThanOrEqual(48);
  await choice(order).click();
  await expect(choice(order)).toBeFocused();
  await expect(choice(order)).toHaveAttribute('aria-pressed','true');
  await expect(result).toHaveAttribute('data-family-exchange-result',order);
  await expect(result.locator('[data-expedition-observation]')).toHaveAttribute('data-expedition-observation',order);
  await expect(result.locator('[data-family-exchange-bird]').first()).toHaveAttribute('data-family-exchange-bird',first.id);
  await expect(result.locator('[data-family-exchange-bird]').last()).toHaveAttribute('data-family-exchange-bird',second.id);
  await expect(result).toContainText(lastClue);
  await expect(result).toBeInViewport({ratio:.95});
 }
 await page.evaluate(()=>window.eventPanel.refresh());
 await expect(choice('look')).toBeFocused();
 await expect(result).toHaveAttribute('data-family-exchange-result','look');
 await card.locator('[data-garden-story-close]').click();
 await expect(card).not.toHaveAttribute('open','');
 await expect(group).not.toHaveAttribute('open','');
 await summary.click();
 await group.locator('summary').click();
 await expect(result).toHaveAttribute('data-family-exchange-result','look');
 expect(await page.evaluate(()=>[JSON.stringify(window.eventWorld),window.guideTransactions])).toEqual([before,0]);
 const previousVisit=await group.getAttribute('data-family-exchange-key');
 const oldVisitIgnored=await page.evaluate(()=>{
  const garden=window.eventWorld.encounters.garden;
  garden.visits[garden.id]++;
  document.querySelector('[data-family-exchange-order="listen"]').click();
  const ignored=document.querySelector('[data-family-exchange-result]')?.dataset.familyExchangeResult==='look';
  window.eventPanel.refresh();
  return ignored;
 });
 expect(oldVisitIgnored).toBe(true);
 await expect(group).not.toHaveAttribute('data-family-exchange-key',previousVisit);
 await expect(result).toHaveCount(0);
 await choice('look').click();
 const rejected=await page.evaluate(id=>{
  const w=window.eventWorld,friends=w.encounters.gardenFriends;
  friends.attendees=friends.attendees.filter(birdId=>birdId!==id);
  document.querySelector('[data-family-exchange-order="listen"]').click();
  const unchanged=document.querySelector('[data-family-exchange-result]')?.dataset.familyExchangeResult==='look';
  window.eventPanel.refresh();
  return unchanged&&window.guideTransactions===0;
 },sibling.id);
 expect(rejected).toBe(true);
 await expect(group).toHaveCount(0);
 await expect(card.locator('[data-family-guide-key] h4')).toBeFocused();
 await page.evaluate(()=>window.eventPanel.destroy());
});

test('same-named siblings can guide the same discovery in their own way without changing the save',async({page,baseURL})=>{
 const fixture=familyGuideWorld('listen',{both:true,siblingPreference:'静かな枝'}),{child,sibling}=fixture;
 const {before}=await openFamilyGuide(page,baseURL,fixture);
 const card=page.locator('[data-garden-details=expedition]'),summary=card.locator(':scope > summary');
 await summary.click();
 const guide=card.locator('[data-family-guide-key]'),pick=bird=>guide.locator(`[data-family-guide-child="${bird.id}"]`);
 const sound=guide.getByRole('button',{name:'みずの リズム'}),pattern=guide.getByRole('button',{name:'そらの うつった なみ'});
 const stay=guide.getByRole('button',{name:'ここで いっしょに きく'}),result=guide.locator('[data-family-guide-result]');
 await expect(guide.locator('[data-family-guide-child]')).toHaveCount(0);
 await sound.click();
 for(const [bird,hint,pose] of [[child,'おやに ピッ','left'],[sibling,'そっと たちどまる','rest']]){
  const button=pick(bird);
  await expect(button).toContainText(`そら（番号 ${bird.id.slice(1)}）`);
  await expect(button).toContainText(hint);
  await expect(button.locator('[data-family-guide-candidate-bird]')).toHaveAttribute('data-pose',pose);
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await expect(pick(child)).toHaveAttribute('aria-pressed','true');
 await stay.click();await expect(result).toContainText('ピッと こたえた');
 await pick(sibling).click();
 await expect(pick(sibling)).toBeFocused();
 await expect(pick(sibling)).toHaveAttribute('aria-pressed','true');
 await expect(sound).toHaveAttribute('aria-pressed','true');
 await expect(result).toHaveCount(0);
 await page.evaluate(()=>window.eventPanel.refresh());
 await expect(pick(sibling)).toBeFocused();
 await stay.click();
 await expect(result).toContainText('となりで おちついた');
 await expect(result.locator('[data-family-guide-role=child] [data-family-guide-bird]')).toHaveAttribute('data-family-guide-bird',sibling.id);
 await pattern.click();
 await expect(guide).toHaveAttribute('data-family-guide-selected-child',child.id);
 await expect(guide.locator('[data-family-guide-child]')).toHaveCount(0);
 await expect(result).toHaveCount(0);
 expect(await page.evaluate(()=>[JSON.stringify(window.eventWorld),window.guideTransactions])).toEqual([before,0]);

 await sound.click();await pick(sibling).click();await stay.focus();
 const staleRejected=await page.evaluate(id=>{
  const w=window.eventWorld,friends=w.encounters.gardenFriends;
  friends.attendees=friends.attendees.filter(birdId=>birdId!==id);
  document.querySelector('[data-family-guide-choice=stay]').click();
  const clean=!document.querySelector('[data-family-guide-result]')&&window.guideTransactions===0;
  window.eventPanel.refresh();
  return clean;
 },sibling.id);
 expect(staleRejected).toBe(true);
 await expect(guide.getByRole('heading')).toBeFocused();
 await expect(guide).toHaveAttribute('data-family-guide-selected-child',child.id);
 await page.keyboard.press('Escape');await expect(summary).toBeFocused();
 await page.evaluate(()=>window.eventPanel.destroy());
});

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
 const earned=await page.evaluate(()=>structuredClone(eventWorld));
 const play=card.locator('[data-expedition-play-area]');
 const sound=play.locator('[data-expedition-play="listen"]');
 const shape=play.locator('[data-expedition-play="look"]');
 const soundSummary=sound.locator(':scope > summary');
 await expect(soundSummary).toBeVisible();
 expect((await soundSummary.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await expect(shape).toHaveCount(0);
 await soundSummary.click();
 await expect(sound.locator('[data-expedition-play-bird][data-pose="tilt"]')).toHaveCount(2);
 expect(await page.evaluate(()=>structuredClone(eventWorld))).toEqual(earned);
 const revisit=card.locator('[data-expedition-revisit="expedition-brook"]');
 await expect(revisit).toContainText('こんどは よく みる');
 expect((await revisit.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await revisit.click();
 const discovery=card.locator('[data-expedition-revisit-result="expedition-brook"]');
 await expect(discovery).toBeVisible();
 await expect(discovery.getByRole('heading')).toContainText('そらの うつった なみ');
 await expect(discovery.getByRole('heading')).toBeFocused();
 await expect(discovery.locator('[data-expedition-observation]')).toHaveAttribute('data-expedition-observation','look');
 await expect(card.locator('[data-expedition-revisit="expedition-brook"]')).toHaveCount(0);
 const returned=await page.evaluate(()=>structuredClone(eventWorld));
 expect(returned.expedition.entries[0].revisitApproach).toBe('look');
 const normalized=structuredClone(returned);delete normalized.expedition.entries[0].revisitApproach;normalized.revision=earned.revision;
 expect(normalized).toEqual(earned);
 const shapeSummary=shape.locator(':scope > summary');
 await shapeSummary.click();
 await expect(shape.locator('[data-expedition-play-result]')).toBeVisible();
 await expect(sound.locator('[data-expedition-play-result]')).toBeHidden();
 await expect(shape.locator('[data-expedition-play-bird][data-pose="peck"]')).toBeVisible();
 await expect(shape.locator('[data-expedition-play-bird][data-pose="rest"]')).toBeVisible();
 const cast=async option=>option.locator('[data-expedition-play-bird]').evaluateAll(nodes=>nodes.map(n=>n.dataset.expeditionPlayBird).sort());
 expect(await cast(shape)).toEqual(returned.expedition.entries[0].actorIds.slice().sort());
 expect(await cast(sound)).toEqual(await cast(shape));
 await play.scrollIntoViewIfNeeded();
 await page.screenshot({path:info.outputPath('play-with-the-discovery.png')});
 await card.locator('[data-expedition-next]').click();
 await expect(play.getByRole('heading')).toBeVisible();
 await soundSummary.click();
 await expect(sound.locator('[data-expedition-play-result]')).toBeVisible();
 expect(await page.evaluate(()=>structuredClone(eventWorld))).toEqual(returned);
 await card.locator('[data-expedition-diary]').click();
 const saved=page.locator('.expedition-diary [data-expedition-observation]');
 await expect(saved).toHaveCount(2);
 await expect(saved.nth(0)).toHaveAttribute('data-expedition-observation','listen');
 await expect(saved.nth(1)).toHaveAttribute('data-expedition-observation','look');
 expect(await saved.nth(0).locator('svg').innerHTML()).toBe(first);
 expect(await saved.nth(1).locator('svg').innerHTML()).not.toBe(first);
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
 const {makeStudioTemplate}=await import('../../src/studio.js');
 const key='buncho-ureshi-studio-v1',draft=makeStudioTemplate(0);
 draft.title='前の作品';
 await page.evaluate(({key,draft})=>localStorage.setItem(key,JSON.stringify(draft)),{key,draft});
 const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const artButton=page.locator('.expedition-diary [data-game-expedition-art="expedition-grove"]');
 await expect(artButton).toBeVisible();await artButton.scrollIntoViewIfNeeded();
 expect((await artButton.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await artButton.click();await expect(page).toHaveURL(/\/studio\/$/);
 await expect(page.locator('[data-studio="incoming-card"]')).toBeVisible();
 expect(await read()).toEqual(draft);
 await page.locator('[data-action="use-card"]').click();
 const art=await read();
 expect(art.title).toBe('ハートの かげ');
 expect(art.items.filter(o=>o.kind==='leaf').map(o=>o.r)).toEqual([-35,35]);
 const cast=restored.expedition.entries.at(-1).actorIds.map(id=>restored.encounters.gardenFriends.regulars.find(r=>r.id===id));
 expect(art.items.filter(o=>o.kind==='bird').map(o=>[o.birdName,o.birdColor])).toEqual(cast.map(b=>[b.name,b.appearance.color]));
 await page.locator('[data-action="undo"]').click();expect(await read()).toEqual(draft);
 await page.locator('[data-action="redo"]').click();expect(await read()).toEqual(art);
 await page.locator('[data-studio="title"]').fill('ふたりの こかげ');
 await page.locator('[data-action="title"]').click();
 const edited=await read();expect(edited.title).toBe('ふたりの こかげ');
 await page.reload();await expect(page.locator('[data-studio="canvas"]')).toBeVisible();expect(await read()).toEqual(edited);
 await page.locator('[data-action="export"]').click();
 await expect(page.locator('[data-studio="export-preview"]')).toBeVisible({timeout:20000});
 await expect.poll(()=>page.locator('[data-studio="export-preview"]').evaluate(el=>el.naturalWidth)).toBe(1400);
 expect(await save()).toEqual(restored);
});
