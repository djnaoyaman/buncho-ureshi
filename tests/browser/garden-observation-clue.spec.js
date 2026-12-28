import {test,expect} from '@playwright/test';
import {setup} from '../fixtures/garden-terrain-browser.js';
import {encounterSystem,getGardenEncounterAvailability} from '../../src/encounters.js';
import {syncCollectionEndings} from '../../src/collection-endings.js';
import {advanceObservedWorld} from '../../src/away-session.js';
import {createBird,rememberCompanionWater,travelTo,validateWorld} from '../../src/engine.js';
import {companionWaterObservation,companionWaterReply} from '../../src/garden-companion-memory.js';
test.use({hasTouch:true});
const current=(page,key='current')=>page.evaluate(key=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);
 q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('world','readonly'),r=t.objectStore('world').get(key);t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=()=>reject(t.error)};
}),key);
const menu=page=>page.locator('[data-garden-details=observe]');
const notice=page=>menu(page).locator('[data-garden-encounter-notice]');
async function showMenu(page){await menu(page).locator(':scope>summary').tap();await expect(menu(page)).toHaveJSProperty('open',true);await expect(notice(page)).toBeVisible();}
async function actionMatches(page,before,scene){
 const next=structuredClone(before),result=encounterSystem.observeGarden(next,scene,{worldId:next.worldId,revision:next.revision});expect(result.changed).toBe(true);
 syncCollectionEndings(next);validateWorld(next);
 await expect.poll(async()=>(await current(page)).revision).toBe(next.revision);
 expect(await current(page)).toEqual(next);
 return {next,result};
}
for(const [id,width,root,scene,phrase] of [
 ['komorebi',320,16,'quiet','ひとやすみ'],
 ['mizukagami',390,16,'water','水の そば'],
 ['bird-diamond-firetail',320,32,'grass','草の あいだ']
])test(`the bookmark gives a usable clue and keeps every observation choice: ${id} at ${width}px, text ${root}px`,async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await setup(page,id,width,false,false,{nativeSource:true,quietPredators:true,height:width===320?568:844,prepareWorld:w=>{w.paused=true}});
 if(root!==16)await page.evaluate(px=>document.documentElement.style.fontSize=px+'px',root);
 const before=await current(page);expect(getGardenEncounterAvailability(before).scene).toBe(scene);
 await expect(notice(page)).toBeHidden();
 await showMenu(page);await expect(notice(page)).toHaveAttribute('data-garden-encounter-notice','ready');await expect(notice(page)).toContainText(phrase);
 expect(await current(page)).toEqual(before);
 const font=await notice(page).evaluate(n=>parseFloat(getComputedStyle(n).fontSize));expect(font).toBeGreaterThanOrEqual(root===32?30:15);
 const summary=await menu(page).locator(':scope>summary').evaluate(n=>({label:parseFloat(getComputedStyle(n).fontSize),close:parseFloat(getComputedStyle(n,'::after').fontSize),rect:n.getBoundingClientRect().toJSON()}));
 expect(summary.label).toBeGreaterThanOrEqual(root===32?30:15);expect(summary.close).toBeGreaterThanOrEqual(root===32?30:15);
 expect(summary.rect.width).toBeGreaterThanOrEqual(44);expect(summary.rect.height).toBeGreaterThanOrEqual(44);
 await expect(menu(page).locator('[data-garden-observe]')).toHaveCount(5);
 const first=menu(page).locator('[data-garden-observe]').first();
 await expect(first).toHaveAttribute('data-garden-observe',scene);
 await expect(first).toBeInViewport({ratio:.95});
 expect(await menu(page).locator('[data-garden-observe]').evaluateAll(buttons=>buttons.every(b=>!b.disabled&&b.getBoundingClientRect().height>=44&&b.getBoundingClientRect().width>=44))).toBe(true);
 await notice(page).scrollIntoViewIfNeeded();await expect(notice(page)).toBeInViewport();
 await page.screenshot({path:info.outputPath('clue.png')});
 // The other routes stay available and carry exactly the old engine result.
 const other=scene==='quiet'?'grass':'quiet';await menu(page).locator(`[data-garden-observe=${other}]`).tap();
 const wrong=await actionMatches(page,before,other);expect(wrong.result.arrived).toBe(false);
 await expect(menu(page)).toHaveJSProperty('open',true);await expect(notice(page)).toContainText(phrase);
 await menu(page).locator(`[data-garden-observe=${scene}]`).tap();
 const correct=await actionMatches(page,wrong.next,scene);expect(correct.result.arrived).toBe(true);
 await expect(menu(page)).toHaveJSProperty('open',false);
 const guest=correct.next.encounters.queue[0];await expect(page.locator(`.finch-garden-visitor[data-encounter-open="${guest}"]`)).toBeVisible();
 // Reopening the same menu now offers a working way to continue, not five unexplained disabled actions.
 await showMenu(page);await expect(notice(page)).toHaveAttribute('data-garden-encounter-notice','pending-here');
 await expect(menu(page).locator('[data-garden-observe]:disabled')).toHaveCount(5);
 expect(await current(page)).toEqual(correct.next);
 await notice(page).locator(`[data-encounter-open="${guest}"]`).tap();
 await expect(page.locator('.finch-event')).toBeVisible();
 const opened=structuredClone(correct.next);expect(encounterSystem.open(opened,guest,{worldId:opened.worldId,revision:opened.revision}).changed).toBe(true);syncCollectionEndings(opened);validateWorld(opened);
 await expect.poll(async()=>(await current(page)).revision).toBe(opened.revision);expect(await current(page)).toEqual(opened);
});

test('a known guest at home is reachable directly from the observation bookmark',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await setup(page,'komorebi',320,false,false,{nativeSource:true,quietPredators:true,height:568,prepareWorld:w=>{
  w.paused=true;
  const token=()=>({worldId:w.worldId,revision:w.revision}),entry=getGardenEncounterAvailability(w).bird,id=entry.id;
  expect(encounterSystem.observeGarden(w,entry.gardenEvent.scene,token()).arrived).toBe(true);
  expect(encounterSystem.open(w,id,token()).changed).toBe(true);
  for(const step of entry.steps)expect(encounterSystem.act(w,w.encounters.active.instanceId,step.action,token()).changed).toBe(true);
  for(let i=0;i<12;i++)expect(encounterSystem.pet(w,id,8,token()).changed).toBe(true);
  expect(encounterSystem.inviteCage(w,id,token()).changed).toBe(true);
 }});
 const before=await current(page),guest=getGardenEncounterAvailability(before).bird;
 expect(getGardenEncounterAvailability(before).reason).toBe('at-home');
 await showMenu(page);await expect(notice(page)).toHaveAttribute('data-garden-encounter-notice','at-home');
 await expect(notice(page)).toContainText(guest.name);
 expect(await current(page)).toEqual(before);
 const destination=structuredClone(before);travelTo(destination,'home');
 encounterSystem.leaveGarden(destination,{worldId:destination.worldId,revision:destination.revision});syncCollectionEndings(destination);validateWorld(destination);
 await notice(page).locator('[data-finch-go-home]').tap();
 await expect(page.locator('.game-main .game-room[data-field=home]')).toBeVisible();
 await expect(page.locator(`[data-cage-guest="${guest.id}"]`)).toBeVisible();
 await expect.poll(async()=>(await current(page)).revision).toBe(destination.revision);expect(await current(page)).toEqual(destination);
});

// Repeated non-matching observations are ordinary exploration. A real game
// host must keep the open bookmark reachable after every saved action, while
// the standalone fixture runs with no unrelated game host.
test('small real garden keeps the open bookmark through four saved observations',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await setup(page,'komorebi',320,false,false,{nativeSource:true,quietPredators:true,height:568,prepareWorld:w=>{w.paused=true}});
 let expected=await current(page),scene=getGardenEncounterAvailability(expected).scene;
 expect(scene).toBe('quiet');await showMenu(page);
 for(const other of ['grass','water','branch','song']){
  const button=menu(page).locator(`[data-garden-observe=${other}]`);
  await button.scrollIntoViewIfNeeded();await expect(button).toBeVisible();
  await button.tap();const next=await actionMatches(page,expected,other);
  expect(next.result.arrived).toBe(false);expected=next.next;
  await expect(menu(page)).toHaveJSProperty('open',true);
  await expect(button).toHaveAttribute('aria-pressed','true');await expect(button).toBeVisible();
 }
 await menu(page).locator(':scope>summary').tap();await expect(menu(page)).toHaveJSProperty('open',false);
 expect(await current(page)).toEqual(expected);
});

for(const [preference,ripplePose,mirrorPose,fromOtherGarden] of [
 ['探検','right','tilt',true],
 ['静かな枝','rest','left',false]
])test(`one companion plays at the water without writing the save: ${preference}`,async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.waterSaveWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.waterSaveWrites++;
   return put.apply(this,arguments);
  };
 });
 await setup(page,fromOtherGarden?'bird-diamond-firetail':'mizukagami',320,false,false,
  {nativeSource:true,quietPredators:true,height:501,prepareWorld:w=>{w.paused=true;w.birds[0].preference=preference;}});
 const select=async(direction,id)=>{
  await page.locator(`[data-garden-scroll=${direction}]`).tap();
  await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-garden-id',id);
  await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-scene-state','ready');
  await expect.poll(async()=>(await current(page)).encounters.garden.id).toBe(id);
 };
 if(fromOtherGarden)await select('next','mizukagami');
 const before=await current(page),bird=before.birds[0],writes=()=>page.evaluate(()=>window.waterSaveWrites);
 const initialWrites=await writes();
 expect(before.birds).toHaveLength(1);
 expect(before.encounters.gardenFriends.attendees).toEqual([bird.id]);
 await showMenu(page);
 const card=menu(page).locator('[data-companion-water]'),art=card.locator('[data-companion-water-art]');
 await expect(card).toContainText(bird.name+'と 水べで');
 await expect(card.getByRole('button')).toHaveCount(2);
 await expect(menu(page).locator('[data-garden-observe]')).toHaveCount(5);
 for(const choice of ['ripple','mirror','ripple']){
  const control=card.locator(`[data-companion-observe=${choice}]`);
  expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await control.tap();
  await expect(control).toHaveAttribute('aria-pressed','true');
  await expect(control).toBeFocused();
  await expect(art).toHaveAttribute('data-companion-water-art',choice);
  const scene=art.locator('div[aria-hidden=true]');
  await expect(scene).toBeInViewport({ratio:.9});
  const actual=art.locator(`[data-companion-water-bird=${bird.id}] .garden-bird-sprite`);
  await expect(actual).toHaveAttribute('data-color',bird.color);
  await expect(actual).toHaveAttribute('data-pose',choice==='ripple'?ripplePose:mirrorPose);
  await expect(art.locator('[data-companion-water-rings]')).toHaveCount(choice==='ripple'?1:0);
  const reflected=art.locator('[data-companion-water-reflection] .garden-bird-sprite');
  if(choice==='mirror'){
   await expect(reflected).toHaveAttribute('data-color',bird.color);
   await expect(reflected).toHaveAttribute('data-pose',mirrorPose);
   await expect(reflected).toHaveAttribute('data-companion-observation-portrait',bird.id);
   await expect(art).toContainText('かおが うつった');
  }else await expect(reflected).toHaveCount(0);
 }
 expect(await current(page)).toEqual(before);
 expect(await writes()).toBe(initialWrites);
 await menu(page).locator(':scope>summary').tap();
 await expect(menu(page)).toHaveJSProperty('open',false);
 if(fromOtherGarden){
  await select('previous','bird-diamond-firetail');
  await select('next','mizukagami');
  await showMenu(page);
  await expect(card).toBeVisible();
  await expect(art).toHaveCount(0);
 }
});

for(const [water,answer,expectedPose,expectedReply] of [
 ['ripple','copy','left','きみの ほうを むいた'],
 ['ripple','watch','rest','そばで ひとやすみ'],
 ['mirror','copy','tilt','おなじ しぐさを かえした'],
 ['mirror','watch','preen','羽を ととのえた']
])test(`the same bird invites one water game after an ordinary return: ${water} and ${answer}`,async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.homeWaterWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.homeWaterWrites++;
   return put.apply(this,arguments);
  };
 });
 await setup(page,'mizukagami',320,false,false,{nativeSource:true,quietPredators:true,height:501,prepareWorld:w=>{
  w.paused=true;w.birds[0].preference='探検';
  if(water==='mirror'&&answer==='watch')createBird(w,{home:'resident',stage:'adult',name:w.birds[0].name});
 }});
 await showMenu(page);
 const card=menu(page).locator('[data-companion-water]');
 // Selecting the other surface first proves that only the last choice makes it home.
 await card.locator(`[data-companion-observe=${water==='ripple'?'mirror':'ripple'}]`).tap();
 await card.locator(`[data-companion-observe=${water}]`).tap();
 await expect(card.locator('[data-companion-water-art]')).toHaveAttribute('data-companion-water-art',water);
 const departure=await current(page),bird=departure.birds[0],destination=structuredClone(departure);
 travelTo(destination,'home');
 encounterSystem.leaveGarden(destination,{worldId:destination.worldId,revision:destination.revision});
 syncCollectionEndings(destination);validateWorld(destination);
 await page.locator('[data-game-close-panel][data-home-icon]').tap();
 await expect(page.locator('.game-main .game-room[data-field=home]')).toBeVisible();
 await expect.poll(async()=>(await current(page)).revision).toBe(destination.revision);
 expect(await current(page)).toEqual(destination);
 await expect(page.locator('.game-scene-caption')).toContainText(water==='ripple'?'水の わを 追った':'水に うつる かお');
 const writes=()=>page.evaluate(()=>window.homeWaterWrites),initialWrites=await writes();
 const open=page.locator('#game-open-bird'),sheet=page.locator('.game-bird-sheet');
 await open.tap();
 const game=sheet.locator('[data-water-return]');
 await expect(game).toHaveAttribute('data-water-return',bird.id);
 await expect(game).toHaveAttribute('data-water-choice',water);
 await expect(game.locator('.game-sprite')).toHaveAttribute('data-pose',companionWaterReply(bird,water)[0]);
 if(destination.birds.length===2){
  await sheet.locator('[data-bird-step="1"]').tap();
  await expect(sheet).toHaveAttribute('data-bird-id',destination.birds[1].id);
  await expect(game).toHaveCount(0);
  await sheet.locator('[data-bird-step="-1"]').tap();
  await expect(game).toHaveAttribute('data-water-return',bird.id);
 }
 for(const button of await game.getByRole('button').all()){
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(button).toBeInViewport({ratio:.9});
 }
 await game.locator(`[data-water-return-answer=${answer}]`).tap();
 const result=game.locator('[data-water-return-result]');
 await expect(result).toHaveAttribute('data-water-return-result',answer);
 await expect(result).toContainText(expectedReply);
 await expect(result.locator('.game-sprite')).toHaveAttribute('data-pose',expectedPose);
 await expect(result).toBeFocused();
 await expect(result).toBeInViewport({ratio:.9});
 expect(await current(page)).toEqual(destination);
 expect(await writes()).toBe(initialWrites);
 await sheet.locator('#game-sheet-close').tap();
 await open.tap();
 await expect(game).toHaveCount(0);
 expect(await current(page)).toEqual(destination);
 expect(await writes()).toBe(initialWrites);
});

test('visiting another garden clears the earlier water invitation before coming home',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await setup(page,'mizukagami',320,false,false,{nativeSource:true,quietPredators:true,height:501,prepareWorld:w=>{w.paused=true;}});
 await showMenu(page);
 const card=menu(page).locator('[data-companion-water]');
 await card.locator('[data-companion-observe=mirror]').tap();
 await expect(card.locator('[data-companion-water-art]')).toBeVisible();
 await menu(page).locator(':scope>summary').tap();
 await page.locator('[data-garden-scroll=next]').tap();
 await expect(page.locator('.finch-garden-stage')).toHaveAttribute('data-garden-id','bird-white-headed-munia');
 await page.locator('[data-game-close-panel][data-home-icon]').tap();
 await expect(page.locator('.game-main .game-room[data-field=home]')).toBeVisible();
 await page.locator('#game-open-bird').tap();
 await expect(page.locator('[data-water-return]')).toHaveCount(0);
});

async function setupWaterPair(page,inspectWorld){
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.pairSaveWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.pairSaveWrites++;
   return put.apply(this,arguments);
  };
 });
 await setup(page,'mizukagami',320,false,false,{nativeSource:true,quietPredators:true,height:501,prepareWorld:w=>{
  w.paused=true;
  const first=w.birds[0];
  first.preference='探検';
  const second=createBird(w,{home:'resident',stage:'adult',name:first.name,color:first.color});
  second.preference='静かな枝';
  w.encounters.gardenFriends.companions=[first.id,second.id];
  w.encounters.gardenFriends.attendees=[first.id,second.id];
  inspectWorld?.(structuredClone(w));
 }});
 const before=await current(page);
 expect(before.encounters.gardenFriends.attendees).toEqual(before.birds.map(bird=>bird.id));
 expect(before.birds[1].name).toBe(before.birds[0].name);
 expect(before.birds[1].color).toBe(before.birds[0].color);
 await showMenu(page);
 return before;
}

async function returnWaterPair(page,before){
 const destination=structuredClone(before);
 travelTo(destination,'home');
 expect(encounterSystem.leaveGarden(destination,{worldId:destination.worldId,revision:destination.revision}).changed).toBe(true);
 syncCollectionEndings(destination);validateWorld(destination);
 await page.locator('[data-game-close-panel][data-home-icon]').tap();
 await expect(page.locator('.game-main .game-room[data-field=home]')).toBeVisible();
 await expect.poll(async()=>(await current(page)).revision).toBe(destination.revision);
 expect(await current(page)).toEqual(destination);
 await page.locator('#game-open-bird').tap();
 return destination;
}

test('two companions see one water scene and the chosen same-named bird plays at home',async({page},info)=>{
 const before=await setupWaterPair(page),[first,second]=before.birds;
 const writes=()=>page.evaluate(()=>window.pairSaveWrites),initialWrites=await writes();
 const card=menu(page).locator('[data-companion-water]'),art=card.locator('[data-companion-water-art]');
 const surface=choice=>card.locator(`[data-companion-observe=${choice}]`);
 const birds=art.locator('[data-companion-water-bird]');
 const left=art.getByRole('button',{name:`左の ${first.name}と おうちで`,exact:true});
 const right=art.getByRole('button',{name:`右の ${second.name}と おうちで`,exact:true});
 await surface('ripple').tap();
 await expect(birds).toHaveCount(2);
 await expect(birds.nth(0)).toHaveAttribute('data-companion-water-bird',first.id);
 await expect(birds.nth(1)).toHaveAttribute('data-companion-water-bird',second.id);
 await expect(birds.nth(0).locator('.garden-bird-sprite')).toHaveAttribute('data-pose','right');
 await expect(birds.nth(1).locator('.garden-bird-sprite')).toHaveAttribute('data-pose','rest');
 await expect(art.locator('[data-companion-water-rings]')).toHaveCount(1);
 await expect(art).toContainText('目で 追いかけた');
 await expect(art).toContainText('岸で とまって');
 for(const control of [left,right]){
  const box=await control.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
 }
 await left.tap();
 await expect(left).toHaveAttribute('aria-pressed','true');
 await surface('mirror').tap();
 await expect(left).toHaveAttribute('aria-pressed','false');
 await expect(art.locator('[data-companion-water-reflection]')).toHaveCount(2);
 await expect(birds.nth(0).locator('.garden-bird-sprite')).toHaveAttribute('data-pose','tilt');
 await expect(birds.nth(1).locator('.garden-bird-sprite')).toHaveAttribute('data-pose','left');
 await right.focus();
 await right.tap();
 await expect(right).toBeFocused();
 await expect(right).toHaveAttribute('aria-pressed','true');
 await expect(left).toHaveAttribute('aria-pressed','false');
 expect(await current(page)).toEqual(before);
 expect(await writes()).toBe(initialWrites);
 await page.screenshot({path:info.outputPath('water-pair.png')});
 const destination=await returnWaterPair(page,before),homeWrites=await writes();
 const sheet=page.locator('.game-bird-sheet'),play=sheet.locator('[data-water-return]');
 await expect(sheet).toHaveAttribute('data-bird-id',second.id);
 await expect(play).toHaveAttribute('data-water-return',second.id);
 await expect(play).toHaveAttribute('data-water-choice','mirror');
 await expect(play.locator('.game-sprite')).toHaveAttribute('data-pose','left');
 await play.locator('[data-water-return-answer=copy]').tap();
 await expect(play.locator('[data-water-return-result=copy] .game-sprite')).toHaveAttribute('data-pose','left');
 expect(await current(page)).toEqual(destination);
 expect(await writes()).toBe(homeWrites);
});

test('looking with two companions can end with an ordinary return and no invitation',async({page})=>{
 const before=await setupWaterPair(page),card=menu(page).locator('[data-companion-water]');
 await card.locator('[data-companion-observe=ripple]').tap();
 const button=card.locator(`[data-companion-water-follow=${before.birds[1].id}]`);
 await button.tap();
 await expect(button).toHaveAttribute('aria-pressed','true');
 await button.tap();
 await expect(button).toHaveAttribute('aria-pressed','false');
 expect(await current(page)).toEqual(before);
 const destination=await returnWaterPair(page,before);
 await expect(page.locator('.game-bird-sheet')).toHaveAttribute('data-bird-id',before.birds[0].id);
 await expect(page.locator('[data-water-return]')).toHaveCount(0);
 expect(await current(page)).toEqual(destination);
});

test('the shared scene survives v22 migration and a second visit to its diary card',async({page},info)=>{
 await page.addInitScript(()=>{
  if(location.pathname.endsWith('/game/'))return;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current'&&value?.version===26)return put.call(this,{...value,version:22},key);
   return put.apply(this,arguments);
  };
 });
 let seeded;
 const before=await setupWaterPair(page,w=>{seeded=w;}),[left,right]=before.birds;
 const old=await current(page,'migration-backup-v22');
 expect(old).toEqual({...seeded,version:22});
 expect(before.version).toBe(26);
 expect(before.journal).toEqual(old.journal);
 expect(before.birds).toEqual(old.birds);
 expect(before.seed).toBe(old.seed);
 const writes=()=>page.evaluate(()=>window.pairSaveWrites),startingWrites=await writes();
 const water=menu(page).locator('[data-companion-water]');
 await water.locator('[data-companion-observe=ripple]').tap();
 const compare=companionWaterObservation(before),expected=structuredClone(before);
 const entry=rememberCompanionWater(expected,[left.id,right.id],'ripple',compare.key,{worldId:expected.worldId,revision:expected.revision});
 expect(entry?.id).toBeTruthy();
 await water.locator('[data-companion-water-save]').tap();
 await expect(water.locator('[data-companion-water-diary]')).toBeVisible();
 expect(await current(page)).toEqual(expected);
 expect(await writes()).toBe(startingWrites+1);
 await water.locator('[data-companion-water-diary]').tap();
 const card=page.locator(`[data-water-diary-card=${entry.id}]`);
 const past=card.locator('[data-water-diary-past]'),now=card.locator('[data-water-diary-now]');
 await expect(card).toHaveJSProperty('open',true);
 await expect(past).toContainText('あの日の 水の わ');
 await expect(past.locator('[data-companion-water-bird]').first()).toHaveAttribute('data-companion-water-bird',left.id);
 await expect(past.locator('[data-companion-water-bird]').last()).toHaveAttribute('data-companion-water-bird',right.id);
 const appearances=part=>part.locator('[data-companion-water-bird]').evaluateAll(nodes=>nodes.map(node=>[node.dataset.companionWaterBird,node.dataset.waterPose]));
 const saved=await appearances(past);
 for(const choice of ['ripple','mirror']){
  const action=card.locator(`[data-water-diary-play=${choice}]`);
  const box=await action.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x+box.width).toBeLessThanOrEqual(320);
  await action.tap();
  await expect(now).toBeFocused();
  await expect(now).toContainText(choice==='ripple'?'いまの 水の わ':'いまの 水かがみ');
  expect(await appearances(now)).toEqual([left,right].map(bird=>[bird.id,companionWaterReply(bird,choice)[0]]));
  expect(await appearances(past)).toEqual(saved);
  expect(await current(page)).toEqual(expected);
  expect(await writes()).toBe(startingWrites+1);
 }
 await page.screenshot({path:info.outputPath('water-diary.png')});
 await page.reload();await page.clock.runFor(2500);
 await page.locator('.game-scene-controls-toggle').click();
 await page.locator('#game-nav-open').tap();
 await page.locator('#game-menu-diary').tap();
 await card.locator('summary').tap();
 await expect(past).toContainText('あの日の 水の わ');
 expect(await appearances(past)).toEqual(saved);
 await expect(now).toHaveCount(0);
 const reloaded=await current(page);
 expect(reloaded.journal).toEqual(expected.journal);
 expect(reloaded.birds).toEqual(expected.birds);
 expect(reloaded.seed).toBe(expected.seed);
 expect(await current(page,'migration-backup-v22')).toEqual(old);
 // This isolated fixture now has one bird resting. The record still names both.
 await page.evaluate(w=>new Promise((resolve,reject)=>{
  const request=indexedDB.open('buncho-ureshi-garden-v1',1);
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('world','readwrite');
   tx.objectStore('world').put(w,'current');
   tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>{db.close();reject(tx.error);};
  };
 }),{...reloaded,revision:reloaded.revision+1,birds:reloaded.birds.map(bird=>bird.id===right.id?{...bird,needs:{...bird.needs,energy:20}}:bird)});
 await page.reload();await page.clock.runFor(2500);
 await page.locator('.game-scene-controls-toggle').click();
 await page.locator('#game-nav-open').tap();
 await page.locator('#game-menu-diary').tap();
 await card.locator('summary').tap();
 expect(await appearances(past)).toEqual(saved);
 await expect(card.locator('[data-water-diary-play]')).toHaveCount(0);
});

test('a water diary lets a remembered parent and a real child make a new comparison',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.familyWaterWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.familyWaterWrites++;
   return put.apply(this,arguments);
  };
 });
 let original,first,second;
 await setup(page,'mizukagami',320,false,false,{nativeSource:true,quietPredators:true,height:501,prepareWorld:w=>{
  w.paused=true;
  const parent=w.birds[0];
  parent.sex='female';parent.preference='探検';
  const twin={home:'resident',stage:'adult',name:parent.name,color:parent.color};
  const guest=createBird(w,twin);guest.preference='水浴び';
  const father=createBird(w,twin);father.sex='male';
  const child={...twin,stage:'juvenile',parents:[parent.id,father.id],generation:1};
  first=createBird(w,child);first.preference='探検';
  second=createBird(w,child);second.preference='静かな枝';
  const others=[parent.id,guest.id];
  Object.assign(w.encounters.gardenFriends,{companions:others,attendees:others});
  const scene=companionWaterObservation(w);
  original=rememberCompanionWater(w,others,'ripple',scene.key,{worldId:w.worldId,revision:w.revision});
  validateWorld(w);
 }});
 await page.locator('[data-game-close-panel][data-home-icon]').tap();
 await expect(page.locator('.game-main .game-room[data-field=home]')).toBeVisible();
 await page.locator('#game-nav-open').tap();
 await page.locator('#game-menu-diary').tap();
 const home=await current(page),writes=()=>page.evaluate(()=>window.familyWaterWrites),start=await writes();
 const book=page.locator(`[data-water-diary-card=${original.id}]`),past=book.locator('[data-water-diary-past]');
 await book.locator(':scope > summary').tap();
 const family=book.locator('[data-water-family]');
 await family.locator(':scope > summary').tap();
 const parentId=original.ids[0],choices=family.locator('[data-water-family-pair]');
 expect(await choices.evaluateAll(nodes=>nodes.map(n=>n.dataset.waterFamilyPair))).toEqual([first,second].map(bird=>parentId+':'+bird.id));
 const shape=where=>where.locator('[data-companion-water-bird]').evaluateAll(nodes=>nodes.map(node=>[node.dataset.companionWaterBird,node.dataset.waterPose]));
 const pastPoses=await shape(past);
 const scene=family.locator('[data-water-family-now]');
 for(const [index,bird] of [first,second].entries()){
  await choices.nth(index).tap();
  const action=family.locator('[data-water-family-play=ripple]');
  const rect=await action.boundingBox();
  expect(rect.height).toBeGreaterThanOrEqual(44);
  expect(rect.x).toBeGreaterThanOrEqual(0);
  expect(rect.x+rect.width).toBeLessThanOrEqual(320);
  await action.tap();
  await expect(scene).toBeFocused();
  await expect(scene.locator('[data-water-family-match]')).toHaveAttribute('data-water-family-match',String(index===0));
  expect(await shape(scene)).toEqual([[parentId,'right'],[bird.id,index===0?'right':'rest']]);
  await expect(scene).toContainText('親の '+home.birds[0].name);
  await expect(scene).toContainText('子の '+bird.name);
 }
 await family.locator('[data-water-family-play=mirror]').tap();
 await expect(scene).toContainText('いまの 水かがみ');
 expect(await shape(scene)).toEqual([[parentId,'tilt'],[second.id,'left']]);
 await expect(scene.locator('[data-water-family-match]')).toHaveCount(0);
 expect(await shape(past)).toEqual(pastPoses);
 await expect(book.locator('[data-water-diary-play]')).toHaveCount(2);
 expect(await current(page)).toEqual(home);
 expect(await writes()).toBe(start);
 await page.screenshot({path:info.outputPath('family-water-diary.png')});

 // Bring the simulated peer's clocks to the open tab's time before the update.
 // Replaying the card must still produce no additional save writes.
 const peerTime=await page.evaluate(()=>Date.now());
 await page.clock.setFixedTime(peerTime);
 const resting=structuredClone(home);
 advanceObservedWorld(resting,peerTime);
 resting.revision++;
 resting.birds.find(bird=>bird.id===second.id).needs.energy=20;
 resting.careRules.birds.find(bird=>bird.birdId===second.id).energyRemainder=0;
 validateWorld(resting);
 await page.evaluate(w=>new Promise((resolve,reject)=>{
  const request=indexedDB.open('buncho-ureshi-garden-v1',1);
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('world','readwrite');
   tx.objectStore('world').put(w,'current');
   tx.oncomplete=()=>{
    db.close();
    const peer=new BroadcastChannel('buncho-garden-updates');
    peer.postMessage({revision:w.revision});peer.close();resolve();
   };
   tx.onabort=()=>{db.close();reject(tx.error);};
  };
 }),resting);
 await expect(choices).toHaveCount(1);
 await expect(choices.first()).toHaveAttribute('aria-pressed','false');
 await expect(family.locator('[data-water-family-play]')).toHaveCount(0);
 await expect(scene).toHaveCount(0);
 expect(await shape(past)).toEqual(pastPoses);
 expect(await current(page)).toEqual(resting);
 expect(await writes()).toBe(start+1); // the simulated other tab only
});

for(const [choice,index,color,answer] of [['ripple',0,'aqua','copy'],['mirror',1,'sky','watch']]){
 test('water floor from the garden follows the chosen bird and waits for consent '+choice,async({page},info)=>{
  const before=await setupWaterPair(page),bird=before.birds[index];
  const card=menu(page).locator('[data-companion-water]');
  await card.locator('[data-companion-observe='+choice+']').tap();
  await card.locator('[data-companion-water-follow="'+bird.id+'"]').tap();
  const home=await returnWaterPair(page,before),writes=()=>page.evaluate(()=>window.pairSaveWrites),initial=await writes();
  const print=page.locator('.game-room [data-equipped-slot=paper]');
  await expect(print).toHaveAttribute('data-water-visit',choice);
  await expect(print).toHaveAttribute('data-equipped-item',home.decor.equipped.paper);
  await expect(page.locator('[data-water-paper]')).toHaveCount(0);
  await page.locator('[data-water-return-answer='+answer+']').tap();
  const offer=page.locator('[data-water-paper='+choice+']');
  await expect(offer).toHaveAttribute('data-water-owner',bird.id);
  await offer.tap();
  const pond=page.locator('[data-pond='+choice+']'),spots=pond.locator('[data-pond-spot]');
  await expect(pond).toBeVisible();
  await expect(spots).toHaveCount(3);
  for(const spot of await spots.all()){
   const box=await spot.boundingBox();
   expect(Math.min(box.width,box.height)).toBeGreaterThanOrEqual(44);
  }
  await spots.first().tap();
  const pos=async()=> (await pond.locator('[data-room-pose]').boundingBox()).x;
  const left=await pos();
  await spots.last().tap();
  if(index===0){
   expect(await pos()).toBeGreaterThan(left);
   await expect(pond.locator('[data-pond-ring]')).toHaveCount(2);
  }else{
   expect(await pos()).toBeCloseTo(left,1);
   await expect(pond.locator('[data-pond-reflection]')).toBeVisible();
  }
  await page.screenshot({path:info.outputPath('pond-'+choice+'.png')});
  await spots.last().tap();
  await expect(pond.locator('[data-room-pose]')).toHaveAttribute('data-room-pose',index===0?'right':'left');
  await page.locator('[data-room-undo]').tap();
  await expect(pond).toHaveCount(0);
  await page.locator('[data-room-try='+choice+']').tap();
  await expect(pond.locator('[data-pond-ring]')).toHaveCount(0);
  expect(await current(page)).toEqual(home);
  expect(await writes()).toBe(initial);
  const expected=structuredClone(home),id='paper-'+color+'-cozy';
  if(!expected.decor.inventory.some(item=>item.id===id))expected.decor.inventory.push({id,slot:'paper',color,tier:'cozy'});
  expected.decor.equipped.paper=id;
  const {bumpRevision}=await import('../../src/engine.js');
  bumpRevision(expected);validateWorld(expected);
  await page.locator('[data-room-place]').tap();
  await expect.poll(async()=>(await current(page)).revision).toBe(expected.revision);
  expect(await current(page)).toEqual(expected);
  expect(await writes()).toBe(initial+1);
  advanceObservedWorld(expected,await page.evaluate(()=>Date.now()),{returning:true});
  syncCollectionEndings(expected);validateWorld(expected);
  await page.reload();
  await expect(print).toHaveAttribute('data-equipped-item',id);
  await expect(print.locator('[data-room-print='+choice+']')).toHaveCount(1);
  await page.screenshot({path:info.outputPath("room-"+choice+".png")});
  expect(await current(page)).toEqual(expected);
 });
}
