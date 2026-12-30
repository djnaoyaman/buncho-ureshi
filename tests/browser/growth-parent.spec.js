import {test,expect} from '@playwright/test';
import {advanceTicks,growthDuration,createBird,validateWorld,acceptIndependence,economyToken,inviteIndependentFamily,travelTo,rememberCompanionWater,independenceCandidates} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {companionWaterObservation,companionWaterReply,companionWaterScenes} from '../../src/garden-companion-memory.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';
async function record(page,w){return page.evaluate(w=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('world',w?'readwrite':'readonly'),s=t.objectStore('world'),q=w?s.put(w,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)};}),w)}
async function start(page,w,width=375,now=NOW,height=width===402?874:667){
 validateWorld(w);await page.setViewportSize({width,height});await page.addInitScript(at=>{Date.now=()=>at;Math.random=()=>.99;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},now);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');if(await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await page.locator('.game-scene-controls-toggle').click();
}
for(const width of [320,390])test('grown bird chooses its actual recorded parent without writing at '+width,async({page})=>{
 if(width===320)await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.growthParentWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current')window.growthParentWrites++;
   return put.apply(this,arguments);
  };
 });
 const w=colorPlayWorld(),parent=w.birds[0];
 // Keep the existing protagonist's name provenance intact.
 const other=createBird(w,{home:'resident',sex:'male',name:parent.name});
 const stranger=createBird(w,{home:'resident',name:parent.name});
 const child=createBird(w,{home:'resident',stage:'egg',name:'みどり',parents:[parent.id,other.id],generation:1});
 const oldChild=createBird(w,{home:'resident',stage:'egg',name:'つぼみ',parents:[parent.id,other.id],generation:1});
 child.growthPace=oldChild.growthPace='legacy';
 w.paused=false;
 for(let i=0;i<3;i++)advanceTicks(w,growthDuration(child));
 w.paused=true;
 for(const bird of w.birds){
  bird.action={kind:'rest',target:null,startedTick:w.tick};bird.needs.food=bird.needs.energy=90;
 }
 child.preference='探検';parent.preference='水浴び';other.preference='おしゃべり';
 expect(child.stage).toBe('adult');
 const hatch=w.journal.find(e=>e.kind==='hatch'&&e.ids[0]===child.id);
 expect(hatch.ids).toEqual([child.id,...child.parents]);
 const legacyHatch=w.journal.find(e=>e.kind==='hatch'&&e.ids[0]===oldChild.id).id;
 w.journal=w.journal.filter(e=>e.id!==legacyHatch);w.events=w.events.filter(e=>e.id!==legacyHatch);
 await start(page,w,width,NOW,667);
 const before=await record(page),writes=()=>page.evaluate(()=>window.growthParentWrites),initialWrites=await writes();
 const openDiary=async bird=>{
  const controls=page.locator('.game-scene-controls-toggle');
  if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
  await page.locator('[data-game-open-menu]').click();
  await page.locator('.game-secondary-menu [data-game-panel=roster]').click();
  await page.locator(`.game-roster-card[data-game-select="${bird.id}"]`).click();
  await page.locator(`.game-profile-actions [data-diary-bird="${bird.id}"]`).click();
  await expect(page.locator('.diary-paper')).toHaveAttribute('data-diary-focus',bird.id);
 };
 const card=page.locator('[data-diary-growth-key]'),sheet=page.locator('.game-bird-sheet'),home=sheet.locator('[data-growth-home]');
 const family=home.locator('[data-growth-parents]'),result=family.locator('[data-growth-parent-result]');
 const select=id=>family.locator(`[data-growth-parent-select="${id}"]`);
 const action=choice=>family.locator(`[data-growth-parent-action="${choice}"]`);
 const pose=id=>result.locator(`[data-growth-parent-bird="${id}"]`);
 const returnToDiary=sheet.getByRole('button',{name:'日記へ もどる'});
 const enter=async bird=>{
  await expect(card).toHaveCount(1);
  if(await card.getAttribute('open')===null)await card.locator('summary').click();
  await card.getByRole('button',{name:'こえを かける'}).click();
  await card.getByRole('button',{name:'おうちで やってみる'}).click();
  await expect(home).toHaveAttribute('data-growth-home',bird.id);
  await expect(family).toHaveCount(0);
  await home.locator('[data-growth-home-action=call]').click();
  await expect(home.locator('[data-growth-home-result]')).toBeFocused();
 };
 await openDiary(child);await enter(child);
 await expect(family.locator('[data-growth-parent-select]')).toHaveCount(2);
 await expect(select(stranger.id)).toHaveCount(0);
 await expect(select(parent.id)).toContainText('番号 '+parent.id.slice(1));
 await expect(select(other.id)).toContainText('番号 '+other.id.slice(1));
 expect((await select(parent.id).boundingBox()).height).toBeGreaterThanOrEqual(44);
 await select(parent.id).click();await expect(action('show')).toBeFocused();
 await action('show').click();await expect(result).toBeFocused();
 await expect(pose(child.id)).toHaveAttribute('data-pose','tilt');
 await expect(pose(parent.id)).toHaveAttribute('data-pose','preen');
 await expect(pose(other.id)).toHaveCount(0);
 await action('stay').click();
 await expect(pose(child.id)).toHaveAttribute('data-pose','rest');
 await expect(pose(parent.id)).toHaveAttribute('data-pose','rest');
 await select(other.id).click();await expect(result).toHaveCount(0);
 await action('show').evaluate(el=>{el.click();el.click();});
 await expect(pose(child.id)).toHaveAttribute('data-pose','tilt');
 await expect(pose(other.id)).toHaveAttribute('data-pose','left');
 await expect(pose(parent.id)).toHaveCount(0);
 expect(await result.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(initialWrites);
 await returnToDiary.click();await expect(card.getByRole('button',{name:'おうちで やってみる'})).toBeFocused();
 // A new opening cannot carry the previous parent choice into a different save revision.
 const tired=structuredClone(before);tired.revision++;
 tired.birds.find(b=>b.id===other.id).needs.energy=20;
 await record(page,tired);
 await page.evaluate(revision=>{const c=new BroadcastChannel('buncho-garden-updates');c.postMessage({revision});c.close();},tired.revision);
 await expect.poll(()=>writes()).toBe(initialWrites+1);
 await enter(child);await expect(result).toHaveCount(0);
 await select(other.id).click();await action('show').click();
 await expect(pose(other.id)).toHaveAttribute('data-pose','rest');
 expect(await record(page)).toEqual(tired);expect(await writes()).toBe(initialWrites+1);
 await returnToDiary.click();await page.locator('[data-game-close-panel]').click();
 await openDiary(oldChild);await enter(oldChild);
 await expect(family).toHaveCount(0);
 expect(await record(page)).toEqual(tired);expect(await writes()).toBe(initialWrites+1);
 await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(page.locator('[data-growth-parent-result]')).toHaveCount(0);
 expect(await record(page)).toEqual(tired);
});

for(const width of [320,390])test('a grown bird shares its real current gesture with a recorded sibling without writing at '+width,async({page})=>{
 test.setTimeout(90000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.growthSiblingWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){if(this.name==='world'&&key==='current')window.growthSiblingWrites++;return put.apply(this,arguments);};
 });
 const w=colorPlayWorld(),parent=w.birds[0];
 const other=createBird(w,{home:'resident',sex:'male',name:'おや'});
 const stranger=createBird(w,{home:'resident',name:'つぼみ'});
 const child=createBird(w,{home:'resident',stage:'egg',name:'みどり',parents:[parent.id,other.id],generation:1});
 const sibling=createBird(w,{home:'resident',stage:'egg',name:stranger.name,parents:[parent.id,other.id],generation:1});
 const legacy=createBird(w,{home:'resident',stage:'egg',name:'ふたば',parents:[parent.id,other.id],generation:1});
 for(const bird of [child,sibling,legacy])bird.growthPace='legacy';
 w.paused=false;
 for(let i=0;i<3;i++)advanceTicks(w,growthDuration(child));
 w.paused=true;w.settings.motion=false;
 for(const bird of w.birds){
  bird.action={kind:'rest',target:null,startedTick:w.tick};bird.needs.food=bird.needs.energy=90;
  bird.personality={curiosity:60,sociability:60,caution:20};
 }
 child.preference='探検';sibling.preference='水浴び';
 expect(child.stage).toBe('adult');expect(sibling.stage).toBe('adult');
 const hatch=w.journal.find(e=>e.kind==='hatch'&&e.ids[0]===child.id);
 const otherHatch=w.journal.find(e=>e.kind==='hatch'&&e.ids[0]===sibling.id);
 expect(hatch.ids).toEqual([child.id,...child.parents]);expect(otherHatch.ids).toEqual([sibling.id,...sibling.parents]);
 const legacyHatch=w.journal.find(e=>e.kind==='hatch'&&e.ids[0]===legacy.id).id;
 w.journal=w.journal.filter(e=>e.id!==legacyHatch);w.events=w.events.filter(e=>e.id!==legacyHatch);
 await start(page,w,width,NOW,667);
 const before=await record(page),writes=()=>page.evaluate(()=>window.growthSiblingWrites),count=await writes();
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel=roster]').click();
 await page.locator('.game-roster-card[data-game-select="'+child.id+'"]').click();
 await page.locator('.game-profile-actions [data-diary-bird="'+child.id+'"]').click();
 const card=page.locator('[data-diary-growth-key]'),sheet=page.locator('.game-bird-sheet'),home=sheet.locator('[data-growth-home]');
 const family=home.locator('[data-growth-siblings]'),result=family.locator('[data-growth-sibling-result]');
 const parentSelect=home.locator('[data-growth-parent-select="'+parent.id+'"]');
 const select=id=>family.locator('[data-growth-sibling-select="'+id+'"]');
 const action=choice=>family.locator('[data-growth-sibling-action="'+choice+'"]');
 const pose=id=>result.locator('[data-growth-sibling-bird="'+id+'"]');
 const enter=async()=>{
  if(await card.getAttribute('open')===null)await card.locator('summary').click();
  await card.getByRole('button',{name:'こえを かける'}).click();
  await card.getByRole('button',{name:'おうちで やってみる'}).click();
  await expect(home).toHaveAttribute('data-growth-home',child.id);
  await expect(family).toHaveCount(0);
  await home.locator('[data-growth-home-action=call]').click();
  await expect(home.locator('[data-growth-home-bird]')).toHaveAttribute('data-growth-home-pose','tilt');
 };
 await enter();
 await expect(family.locator('[data-growth-sibling-select]')).toHaveCount(1);
 await expect(select(stranger.id)).toHaveCount(0);await expect(select(legacy.id)).toHaveCount(0);
 await expect(select(parent.id)).toHaveCount(0);await expect(select(child.id)).toHaveCount(0);
 await expect(select(sibling.id)).toContainText('番号 '+sibling.id.slice(1));
 expect((await select(sibling.id).boundingBox()).height).toBeGreaterThanOrEqual(44);
 await select(sibling.id).evaluate((el,id)=>{const old=el.dataset.growthSiblingSelect;el.dataset.growthSiblingSelect=id;el.click();el.dataset.growthSiblingSelect=old;},stranger.id);
 await expect(action('copy')).toHaveCount(0);
 await select(sibling.id).click();await expect(action('copy')).toBeFocused();
 await family.evaluate(el=>{const old=el.dataset.siblingEntry;el.dataset.siblingEntry='forged';el.querySelector('[data-growth-sibling-action=copy]').click();el.dataset.siblingEntry=old;});
 await expect(result).toHaveCount(0);
 await action('copy').click();await expect(result).toBeFocused();
 await expect(pose(child.id)).toHaveAttribute('data-pose','tilt');await expect(pose(sibling.id)).toHaveAttribute('data-pose','tilt');
 await action('own').click();await expect(pose(child.id)).toHaveAttribute('data-pose','tilt');
 await expect(pose(sibling.id)).toHaveAttribute('data-pose','right');
 await action('stay').click();await expect(pose(child.id)).toHaveAttribute('data-pose','rest');
 await expect(pose(sibling.id)).toHaveAttribute('data-pose','rest');
 expect(await family.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await parentSelect.click();await expect(result).toHaveCount(0);
 await home.locator('[data-growth-parent-action=show]').click();
 await expect(home.locator('[data-growth-parent-result]')).toBeVisible();
 await select(sibling.id).click();await expect(home.locator('[data-growth-parent-result]')).toHaveCount(0);
 await action('own').click();
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 await sheet.getByRole('button',{name:'日記へ もどる'}).click();
 const tired=structuredClone(before);tired.revision++;tired.birds.find(b=>b.id===sibling.id).needs.energy=59;
 await record(page,tired);
 await page.evaluate(revision=>{const c=new BroadcastChannel('buncho-garden-updates');c.postMessage({revision});c.close();},tired.revision);
 await expect.poll(()=>writes()).toBe(count+1);
 await enter();await expect(result).toHaveCount(0);
 await select(sibling.id).click();
 await expect(action('copy')).toHaveCount(0);await expect(action('own')).toHaveCount(0);
 await action('stay').click();await expect(pose(sibling.id)).toHaveAttribute('data-pose','rest');
 expect(await record(page)).toEqual(tired);expect(await writes()).toBe(count+1);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(page.locator('[data-growth-sibling-result]')).toHaveCount(0);
 expect(await record(page)).toEqual(tired);
});

for(const width of [320,390])test('a returning sibling greets its recorded sibling, showing separate hatch records without writing at '+width,async({page})=>{
 if(width===320)await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.siblingReunionWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){if(this.name==='world'&&key==='current')window.siblingReunionWrites++;return put.apply(this,arguments);};
 });
 const w=colorPlayWorld(),parent=w.birds[0];
 const other=createBird(w,{home:'resident',sex:'male',name:'おや'});
 const stranger=createBird(w,{home:'resident',name:'つぼみ'});
 const child=createBird(w,{home:'resident',stage:'egg',name:'みどり',parents:[parent.id,other.id],generation:1});
 const sibling=createBird(w,{home:'resident',stage:'egg',name:stranger.name,parents:[parent.id,other.id],generation:1});
 const legacy=createBird(w,{home:'resident',stage:'egg',name:'ふたば',parents:[parent.id,other.id],generation:1});
 for(const bird of [child,sibling,legacy])bird.growthPace='legacy';
 w.paused=false;
 for(let i=0;i<3;i++)advanceTicks(w,growthDuration(child));
 w.paused=true;w.settings.motion=false;
 for(const bird of w.birds){
  bird.action={kind:'rest',target:null,startedTick:w.tick};bird.needs.food=bird.needs.energy=90;
  bird.personality={curiosity:60,sociability:60,caution:20};
 }
 child.preference='探検';sibling.preference='水浴び';
 expect(child.stage).toBe('adult');expect(sibling.stage).toBe('adult');
 const hatch=w.journal.find(e=>e.kind==='hatch'&&e.ids[0]===child.id);
 const otherHatch=w.journal.find(e=>e.kind==='hatch'&&e.ids[0]===sibling.id);
 expect(hatch.ids).toEqual([child.id,...child.parents]);expect(otherHatch.ids).toEqual([sibling.id,...sibling.parents]);
 const missing=w.journal.find(e=>e.kind==='hatch'&&e.ids[0]===legacy.id).id;
 w.journal=w.journal.filter(e=>e.id!==missing);w.events=w.events.filter(e=>e.id!==missing);
 expect(acceptIndependence(w,[child.id],economyToken(w),NOW).changed).toBe(true);
 await start(page,w,width,NOW,667);
 await page.locator('#game-open-bird').click();
 await expect(page.locator('[data-sibling-reunion]')).toHaveCount(0);
 await page.locator('#game-sheet-close').click();
 await page.locator('.game-bottom-dock [data-game-panel="family"]').click();
 const roster=page.locator('[data-game-details="family-text"]');
 await roster.locator('summary').click();
 await roster.locator('[data-family-focus="'+child.id+'"]').click();
 const expected=structuredClone(await record(page));
 expect(inviteIndependentFamily(expected,child.id,economyToken(expected)).ready).toBe(true);
 await page.locator('[data-family-reunion="'+child.id+'"]').click();
 await expect(page.locator('.game-bird-carousel-face')).toHaveAttribute('data-bird-id',child.id);
 await expect.poll(()=>record(page)).toEqual(expected);
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('#game-open-bird').click();
 const sheet=page.locator('.game-bird-sheet'),card=sheet.locator('[data-sibling-reunion]'),select=card.locator('[data-sibling-reunion-select]');
 const pair=card.locator('[data-sibling-reunion-pair]'),result=card.locator('[data-sibling-reunion-result]');
 const action=choice=>card.locator('[data-sibling-reunion-action="'+choice+'"]');
 const pose=id=>result.locator('[data-sibling-reunion-bird="'+id+'"]');
 const before=await record(page),writes=()=>page.evaluate(()=>window.siblingReunionWrites),count=await writes();
 await card.locator('summary').click();
 await expect(select).toHaveCount(1);await expect(select).toContainText('番号 '+sibling.id.slice(1));
 expect((await select.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await select.evaluate(el=>{const old=el.dataset.siblingReunionSelect;el.dataset.siblingReunionSelect='forged';el.click();el.dataset.siblingReunionSelect=old;});
 await expect(pair).toHaveCount(0);
 await select.click();await expect(action('visitor')).toBeFocused();
 await expect(pair.locator('[data-sibling-reunion-hatch]').first()).toHaveAttribute('data-sibling-reunion-hatch',hatch.id);
 await expect(pair.locator('[data-sibling-reunion-hatch]').last()).toHaveAttribute('data-sibling-reunion-hatch',otherHatch.id);
 await expect(pair.locator('[data-sibling-reunion-past-bird]').first()).toHaveAttribute('data-sibling-reunion-past-bird',child.id);
 await card.evaluate(el=>{const old=el.dataset.revision;el.dataset.revision='-1';el.querySelector('[data-sibling-reunion-action=visitor]').click();el.dataset.revision=old;});
 await expect(result).toHaveCount(0);
 await action('visitor').click();await expect(result).toBeFocused();
 await expect(pose(child.id)).toHaveAttribute('data-pose','tilt');await expect(pose(sibling.id)).toHaveAttribute('data-pose','preen');
 await action('resident').click();await expect(pose(child.id)).toHaveAttribute('data-pose','peck');await expect(pose(sibling.id)).toHaveAttribute('data-pose','right');
 await action('rest').click();await expect(pose(child.id)).toHaveAttribute('data-pose','rest');await expect(pose(sibling.id)).toHaveAttribute('data-pose','rest');
 expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 await sheet.locator('#game-sheet-close').click();
 await page.locator('#game-open-bird').click();await expect(result).toHaveCount(0);
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 await sheet.locator('[data-home-goodbye]').click();await expect(sheet).not.toBeVisible();
 await expect(page.locator('[data-sibling-reunion]')).toHaveCount(0);
});


for(const width of [320,390])test('returning siblings compare their actual pre-departure waterside to current gestures without writing at '+width,async({page})=>{
 test.setTimeout(90000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  window.siblingWaterWrites=0;
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){if(this.name==='world'&&key==='current')window.siblingWaterWrites++;return put.apply(this,arguments);};
 });
 const w=colorPlayWorld(),parent=w.birds[0];
 const other=createBird(w,{home:'resident',sex:'male',name:'おや'});
 const stranger=createBird(w,{home:'resident',name:'つぼみ'});
 const child=createBird(w,{home:'resident',stage:'egg',name:'みどり',parents:[parent.id,other.id],generation:1});
 const sibling=createBird(w,{home:'resident',stage:'egg',name:stranger.name,parents:[parent.id,other.id],generation:1});
 const noWater=createBird(w,{home:'resident',stage:'egg',name:'ふたば',parents:[parent.id,other.id],generation:1});
 for(const bird of [child,sibling,noWater])bird.growthPace='legacy';
 w.paused=false;
 for(let i=0;i<2;i++)advanceTicks(w,growthDuration(child));
 expect(child.stage).toBe('juvenile');expect(sibling.stage).toBe('juvenile');
 function prepare(){for(const bird of w.birds){
  bird.action={kind:'rest',target:null,startedTick:w.tick};bird.needs.food=bird.needs.energy=90;
  bird.personality={curiosity:60,sociability:60,caution:20};
 }}
 prepare();child.preference='探検';sibling.preference='水浴び';
 const token=()=>economyToken(w);
 travelTo(w,'park');
 expect(encounterSystem.selectGarden(w,'mizukagami',token()).changed).toBe(true);
 const save=(ids,choice)=>{
  Object.assign(w.encounters.gardenFriends,{accompany:true,companions:ids,attendees:ids});
  const view=companionWaterObservation(w,{selectedBirdId:ids[0]});
  return rememberCompanionWater(w,ids,choice,view.key,token());
 };
 // The actual resident sibling is first in the stored row, not first on screen.
 const shared=save([sibling.id,child.id],'ripple');
 const falsePeer=save([stranger.id,child.id],'mirror');
 const solo=save([noWater.id],'ripple');
 expect(shared?.ids).toEqual([sibling.id,child.id]);expect(shared.data.stages).toEqual(['juvenile','juvenile']);
 expect(falsePeer?.id).toBeTruthy();expect(solo?.id).toBeTruthy();
 travelTo(w,'home');expect(encounterSystem.leaveGarden(w,token()).changed).toBe(true);
 // Let both grow naturally in a quiet synthetic world; the fixture must not
 // independently form a new couple with a visitor before approved departure.
 const until=growthDuration(child);
 for(let tick=0;tick<until;tick++){
  for(const bird of w.birds)bird.needs.energy=25;
  advanceTicks(w,1);
 }
 expect(child.stage).toBe('adult');expect(sibling.stage).toBe('adult');
 prepare();w.paused=true;w.settings.motion=false;
 const independence=acceptIndependence(w,[child.id],token(),NOW);
 expect(independence.changed,JSON.stringify({independence,candidates:independenceCandidates(w),field:w.field,garden:w.encounters.garden,raptor:w.encounters.raptor.active,birds:w.birds.map(b=>({id:b.id,home:b.home,stage:b.stage,partner:b.partner,parents:b.parents}))})).toBe(true);
 const departure=w.journal.find(e=>e.kind==='depart'&&e.ids.includes(child.id));
 const late=(peer)=>({...shared,id:'e'+w.nextEvent++,ids:[child.id,peer.id],condition:companionWaterScenes.mirror,
  data:{choice:'mirror',stages:['adult','adult'],replies:[child,peer].map(bird=>[...companionWaterReply(bird,'mirror')])},
  tick:departure.tick,at:departure.at});
 // Even a later event with the same dates and forged earlier array position cannot become a childhood memory.
 w.journal.splice(w.journal.indexOf(departure),0,late(sibling));
 w.journal.push(late(noWater));
 await start(page,w,width,NOW,667);
 await page.locator('.game-bottom-dock [data-game-panel="family"]').click();
 const roster=page.locator('[data-game-details="family-text"]');
 await roster.locator('summary').click();await roster.locator('[data-family-focus="'+child.id+'"]').click();
 const expected=structuredClone(await record(page));
 expect(inviteIndependentFamily(expected,child.id,economyToken(expected)).ready).toBe(true);
 await page.locator('[data-family-reunion="'+child.id+'"]').click();
 await expect.poll(()=>record(page)).toEqual(expected);
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 const open=async()=>await page.locator('#game-open-bird').click();
 await open();
 const sheet=page.locator('.game-bird-sheet'),card=sheet.locator('[data-sibling-reunion]');
 const select=card.locator('[data-sibling-reunion-select]'),past=card.locator('[data-sibling-water-past]'),now=card.locator('[data-sibling-water-now]');
 const actions=choice=>card.locator('[data-sibling-reunion-action="'+choice+'"]');
 const compare=id=>card.locator('[data-sibling-water-compare="'+id+'"]');
 const shape=where=>where.locator('[data-companion-water-bird]').evaluateAll(nodes=>nodes.map(node=>[node.dataset.companionWaterBird,node.dataset.waterPose]));
 const before=await record(page),writes=()=>page.evaluate(()=>window.siblingWaterWrites),count=await writes();
 await card.locator('summary').click();await expect(select).toHaveCount(2);
 await select.filter({hasText:'ふたば'}).click();await expect(past).toHaveCount(0);await expect(actions('water-same')).toHaveCount(0);
 await select.filter({hasText:'番号 '+sibling.id.slice(1)}).click();
 await expect(past).toHaveAttribute('data-sibling-water-past',shared.id);
 expect(await shape(past)).toEqual([[child.id,'right'],[sibling.id,'preen']]);
 await expect(past.locator('[data-companion-water-bird="'+child.id+'"] img')).toHaveAttribute('src',/juvenile-/);
 await expect(now).toHaveCount(0);
 await actions('water-same').evaluate(el=>{const old=el.dataset.siblingWaterSource;el.dataset.siblingWaterSource='forged';el.click();el.dataset.siblingWaterSource=old;});
 await expect(now).toHaveCount(0);
 await card.evaluate(el=>{const old=el.dataset.revision;el.dataset.revision='-1';el.querySelector('[data-sibling-reunion-action=water-same]').click();el.dataset.revision=old;});
 await expect(now).toHaveCount(0);
 for(const [choice,surface,poses] of [['water-same','ripple',['right','preen']],['water-other','mirror',['tilt','peck']]]){
  const button=actions(choice);await button.scrollIntoViewIfNeeded();const box=await button.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width+1);
  await button.click();await expect(now).toBeFocused();await expect(now).toHaveAttribute('data-sibling-water-now',surface);
  expect(await shape(now)).toEqual([[child.id,poses[0]],[sibling.id,poses[1]]]);
  expect(await shape(past)).toEqual([[child.id,'right'],[sibling.id,'preen']]);
  if(choice==='water-same'){
   for(const bird of [child,sibling]){
    await expect(compare(bird.id)).toHaveAttribute('data-past-stage','juvenile');
    await expect(compare(bird.id)).toHaveAttribute('data-current-stage','adult');
    await expect(compare(bird.id)).toHaveAttribute('data-same-pose','true');
   }
  }else await expect(card.locator('[data-sibling-water-compare]')).toHaveCount(0);
 }
 await actions('rest').click();await expect(now).toHaveCount(0);
 await expect(card.locator('[data-sibling-reunion-result=rest]')).toBeFocused();
 expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 await sheet.locator('#game-sheet-close').click();
 await open();await expect(now).toHaveCount(0);
 // Use an external synthetic update to confirm the real current readiness gate.
 await sheet.locator('#game-sheet-close').click();
 const tired=structuredClone(before);tired.revision++;tired.birds.find(b=>b.id===sibling.id).needs.energy=59;
 await record(page,tired);
 await page.evaluate(revision=>{const c=new BroadcastChannel('buncho-garden-updates');c.postMessage({revision});c.close();},tired.revision);
 await expect.poll(()=>writes()).toBe(count+1);
 await open();if(!await card.evaluate(el=>el.open))await card.locator('summary').click();
 await select.filter({hasText:'番号 '+sibling.id.slice(1)}).click();
 await expect(past).toHaveAttribute('data-sibling-water-past',shared.id);
 await expect(actions('water-same')).toHaveCount(0);await expect(actions('water-other')).toHaveCount(0);
 await actions('rest').click();await expect(now).toHaveCount(0);
 expect(await record(page)).toEqual(tired);expect(await writes()).toBe(count+1);
 await sheet.locator('[data-home-goodbye]').click();await expect(sheet).not.toBeVisible();
});
