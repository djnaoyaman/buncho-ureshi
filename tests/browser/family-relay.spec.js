import {test,expect} from '@playwright/test';
import {createBird,economyToken,rememberCompanionGarden,rememberCompanionFamily,travelTo,validateWorld} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {companionGardenObservation,companionFamilyRecall,companionGardenReply,companionHomeReply} from '../../src/garden-companion-memory.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';
async function record(page,w){return page.evaluate(w=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('world',w?'readwrite':'readonly'),s=t.objectStore('world'),q=w?s.put(w,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)};}),w)}
function fixture(){
 const w=colorPlayWorld(),grand=w.birds[0];
 grand.sex='female';grand.preference='探検';
 const mate=createBird(w,{home:'resident',stage:'adult',sex:'male'});
 const parent=createBird(w,{home:'resident',stage:'adult',sex:'female',parents:[grand.id,mate.id],generation:1});
 const other=createBird(w,{home:'resident',stage:'adult',sex:'male'});
 const child=createBird(w,{home:'resident',stage:'juvenile',name:'つぼみ',parents:[parent.id,other.id],generation:2});
 const stranger=createBird(w,{home:'resident',name:child.name});
 parent.preference='水浴び';child.preference='探検';
 for(const b of w.birds){b.needs.energy=b.needs.food=90;b.action={kind:'rest',target:null,startedTick:w.tick};}
 w.encounters.crow.lastArrivalAt=NOW-60000;
 expect(encounterSystem.selectGarden(w,'komorebi',economyToken(w)).changed).toBe(true);
 w.encounters.gardenFriends.attendees=[grand.id];
 const observation=companionGardenObservation(w,{selectedBirdId:grand.id});
 const source=rememberCompanionGarden(w,grand.id,'listen',observation.key,economyToken(w));
 expect(source?.id).toBeTruthy();
 expect(encounterSystem.leaveGarden(w,economyToken(w)).changed).toBe(true);
 const memory=rememberCompanionFamily(w,source.id,parent.id,'own',economyToken(w));
 expect(memory?.ids).toEqual([grand.id,parent.id]);
 expect(companionFamilyRecall(memory,source)).toBe('preen');
 grand.preference='静かな枝';parent.preference='おしゃべり';
 w.revision++;validateWorld(w);
 return {w,grand,parent,child,stranger,memory,source};
}
async function start(page,w,width){
 await page.setViewportSize({width,height:667});
 await page.addInitScript(at=>{
  Date.now=()=>at;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
  window.relayWrites=0;const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){if(this.name==='world'&&key==='current'){if(window.relayFailVisit&&value.encounters?.garden?.open){window.relayFailVisit=false;throw new DOMException('Synthetic failure','QuotaExceededError');}window.relayWrites++;}return put.apply(this,arguments);};
 },NOW);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
}
async function diary(page){
 const controls=page.locator('.game-scene-controls-toggle');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.click();
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel=diary]').click();
}
for(const width of [320,390])test('three generations pass on the recorded parent gesture without writing at '+width,async({page})=>{
 if(width===320)await page.emulateMedia({reducedMotion:'reduce'});
 const {w,grand,parent,child,stranger,memory}=fixture();
 await start(page,w,width);await diary(page);
 const card=page.locator(`[data-family-relay="${memory.id}"]`),result=card.locator('[data-relay-result]');
 const bird=id=>card.locator(`[data-relay-bird="${id}"]`),action=key=>card.locator(`[data-relay-action="${key}"]`);
 const choose=card.locator(`[data-relay-child="${child.id}"]`);
 await expect(card).toBeVisible();
 await expect(card.locator('[data-relay-child]')).toHaveCount(1);
 await expect(card.locator(`[data-relay-child="${stranger.id}"]`)).toHaveCount(0);
 await expect(choose).toContainText('番号 '+child.id.slice(1));
 await expect(bird(grand.id)).toHaveAttribute('data-pose','right');
 await expect(bird(parent.id)).toHaveAttribute('data-pose','preen');
 const before=await record(page),writes=()=>page.evaluate(()=>window.relayWrites),count=await writes();
 await choose.click();await expect(action('copy')).toBeFocused();
 await action('copy').evaluate(el=>{el.click();el.click();});
 await expect(result).toBeFocused();await expect(bird(child.id)).toHaveAttribute('data-pose','preen');
 await action('own').click();await expect(bird(child.id)).toHaveAttribute('data-pose','peck');
 await expect(bird(grand.id)).toHaveAttribute('data-pose','right');
 await expect(bird(parent.id)).toHaveAttribute('data-pose','preen');
 await action('rest').click();await expect(bird(child.id)).toHaveAttribute('data-pose','rest');await expect(card.locator('[data-relay-garden]')).toHaveCount(0);
 expect((await action('rest').boundingBox()).height).toBeGreaterThanOrEqual(44);
 expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 await page.locator('[data-game-close-panel]').click();await diary(page);
 await expect(result).toHaveCount(0);
 const tired=structuredClone(before);tired.revision++;tired.birds.find(b=>b.id===child.id).needs.energy=50;
 await record(page,tired);await page.evaluate(revision=>{const c=new BroadcastChannel('buncho-garden-updates');c.postMessage({revision});c.close();},tired.revision);
 // In a new opening, this synthetic revision offers rest, never a forced gesture.
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await diary(page);
 await choose.click();await expect(action('copy')).toHaveCount(0);await expect(action('own')).toHaveCount(0);
 await action('rest').click();await expect(bird(child.id)).toHaveAttribute('data-pose','rest');await expect(card.locator('[data-relay-garden]')).toHaveCount(0);
 expect(await record(page)).toEqual(tired);
 expect(await writes()).toBe(0);
});

for(const width of [320,390])test('a present-day parent and grandchild choose the diary observation or a different one '+width,async({page},info)=>{
 test.setTimeout(90000);
 await page.emulateMedia({reducedMotion:'reduce'});
 const {w,parent,child,memory,source}=fixture();
 for(const b of [parent,child])b.personality={curiosity:60,sociability:60,caution:20};
 w.paused=true;w.settings.motion=false;validateWorld(w);
 await start(page,w,width);await diary(page);
 const card=page.locator('[data-family-relay="'+memory.id+'"]'),garden=page.locator('.finch-garden');
 const details=garden.locator('details[data-garden-details=observe]'),writes=()=>page.evaluate(()=>window.relayWrites);
 for(const choice of ['listen','look']){
  const before=await record(page),count=await writes();
  await card.locator('[data-relay-child="'+child.id+'"]').click();
  await card.locator('[data-relay-action=own]').click();
  await expect(card.locator('[data-relay-result]')).toBeFocused();
  await expect(card.locator('[data-relay-garden]')).toHaveCount(2);
  const guide=card.locator('[data-relay-garden='+choice+']');
  await expect(guide).toHaveAttribute('data-relay-garden-source',source.id);
  await expect(guide).toHaveAttribute('data-relay-garden-child',child.id);
  await expect(guide).toHaveAttribute('data-relay-garden-parent',parent.id);
  await expect(guide).toContainText(choice==='listen'?'日記と おなじ':'べつの 発見');
  expect((await guide.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
  for(const key of ['relayGardenChild','relayGardenParent','relayGardenSource','relayGarden']){
   await guide.evaluate((el,k)=>{const old=el.dataset[k];el.dataset[k]='stale';el.click();el.dataset[k]=old;},key);
   await expect(garden).toHaveCount(0);
  }
  expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
  if(choice==='listen'){
   await page.evaluate(()=>{window.relayFailVisit=true;});await guide.click();
   await expect(page.locator('.game-panel-overlay[open] .game-overlay-message')).toContainText('保存できませんでした');
   await expect(guide).toBeEnabled();await expect(garden).toHaveCount(0);
   expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
  }
  await guide.click();
  await expect(garden.locator('.finch-garden-stage[data-garden-id=komorebi]')).toBeVisible();
  await expect(details).toHaveAttribute('open','');
  const names=details.locator('[data-pair-guide]'),birds=names.locator('[data-guide-bird]');
  await expect(names).toBeFocused();await expect(birds.first()).toHaveAttribute('data-guide-bird',child.id);
  await expect(birds.last()).toHaveAttribute('data-guide-bird',parent.id);
  const observation=details.locator('[data-companion-observation-key]');
  await expect(observation.locator('[data-companion-observe='+choice+']')).toHaveAttribute('aria-pressed','true');
  await expect(observation.locator('[data-companion-observation-result]')).toHaveAttribute('data-companion-observation-result',choice);
  const actors=observation.locator('[data-companion-glade-bird]');
  await expect(actors).toHaveCount(2);
  await expect(actors.first()).toHaveAttribute('data-companion-glade-bird',child.id);
  await expect(actors.last()).toHaveAttribute('data-companion-glade-bird',parent.id);
  for(const [tile,pose] of [[actors.first(),choice==='listen'?'right':'left'],[actors.last(),choice==='listen'?'left':'right']]){
   await expect(tile).toHaveAttribute('data-companion-glade-pose',pose);
   await expect(tile.locator('[data-companion-observation-portrait]')).toHaveAttribute('data-pose',pose);
   expect((await tile.locator('button').boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await expect(actors.first()).toContainText('番号 '+child.id.slice(1));
  expect(await observation.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await info.attach('relay-garden-'+choice,{body:await page.screenshot(),contentType:'image/png'});
  const expected=structuredClone(before);
  expect(encounterSystem.selectGarden(expected,'komorebi',economyToken(expected)).changed).toBe(true);
  expected.encounters.gardenFriends.attendees=[child.id,parent.id];
  expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+1);
  travelTo(expected,'home');expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
  await page.locator('[data-game-close-panel][data-home-icon]').click();
  await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
  expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+2);
  await page.locator('#game-open-bird').click();
  const continuation=page.locator('.game-bird-sheet [data-pair-home]');
  await expect(continuation).toHaveAttribute('data-pair-home-choice',choice);
  const homeBirds=continuation.locator('[data-pair-home-bird]');
  await expect(homeBirds.first()).toHaveAttribute('data-pair-home-bird',child.id);
  await expect(homeBirds.last()).toHaveAttribute('data-pair-home-bird',parent.id);
  const role=id=>continuation.locator('[data-pair-home-starter-choice="'+id+'"]');
  const pose=id=>continuation.locator('[data-pair-home-bird="'+id+'"]');
  const reply=kind=>continuation.locator('[data-pair-home-answer="'+kind+'"]');
  const result=continuation.locator('[data-pair-home-result]');
  await expect(pose(child.id)).toHaveAttribute('data-pair-home-pose',companionGardenReply(child,choice)[0]);
  await expect(pose(parent.id)).toHaveAttribute('data-pair-home-pose',companionGardenReply(parent,choice)[0]);
  await expect(role(child.id)).toHaveAttribute('aria-pressed','true');
  await expect(role(parent.id)).toHaveAttribute('aria-pressed','false');
  for(const bird of [child,parent])expect((await role(bird.id).boundingBox()).height).toBeGreaterThanOrEqual(44);
  for(const [attr,value] of [['data-pair-home-starter-choice',child.id],['data-pair-home-starter-choice','unrelated']]){
   await role(parent.id).evaluate((el,[attr,value])=>{const old=el.getAttribute(attr);el.setAttribute(attr,value);el.click();el.setAttribute(attr,old);},[attr,value]);
   await expect(continuation).toHaveAttribute('data-pair-home-starter',child.id);
  }
  for(const [starter,other] of [[child,parent],[parent,child],[child,parent]]){
   if(await continuation.getAttribute('data-pair-home-starter')!==starter.id){
    await role(starter.id).click();await expect(role(starter.id)).toBeFocused();
   }
   await expect(role(starter.id)).toHaveAttribute('aria-pressed','true');
   await expect(role(other.id)).toHaveAttribute('aria-pressed','false');
   await expect(result).toHaveAttribute('data-pair-home-result','');
   await expect(reply('copy')).toHaveAttribute('aria-pressed','false');
   await expect(reply('watch')).toHaveAttribute('aria-pressed','false');
   await expect(pose(starter.id)).toHaveAttribute('data-pair-home-pose',companionGardenReply(starter,choice)[0]);
   await expect(pose(other.id)).toHaveAttribute('data-pair-home-pose',companionGardenReply(other,choice)[0]);
   await reply('copy').evaluate((el,id)=>{const old=el.dataset.pairHomeAnswerStarter;el.dataset.pairHomeAnswerStarter=id;el.click();el.dataset.pairHomeAnswerStarter=old;},other.id);
   await expect(result).toHaveAttribute('data-pair-home-result','');
   await reply('copy').click();
   await expect(result).toHaveAttribute('data-pair-home-result','copy');await expect(result).toBeFocused();
   await expect(pose(starter.id)).toHaveAttribute('data-pair-home-pose',companionGardenReply(starter,choice)[0]);
   await expect(pose(other.id)).toHaveAttribute('data-pair-home-pose',companionGardenReply(starter,choice)[0]);
   await reply('watch').click();
   await expect(result).toHaveAttribute('data-pair-home-result','watch');await expect(result).toBeFocused();
   await expect(pose(other.id)).toHaveAttribute('data-pair-home-pose',companionHomeReply(other,choice)[0]);
   expect(await continuation.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
   expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+2);
  }
  await info.attach('relay-home-'+choice,{body:await page.screenshot(),contentType:'image/png'});
  expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+2);
  await page.locator('#game-sheet-close').click();if(choice==='listen')await diary(page);
 }
});
test('a wary parent may stay home without losing the diary relay',async({page})=>{
 const {w,parent,child,memory}=fixture();
 parent.personality={curiosity:40,sociability:35,caution:90};
 if(parent.relations[child.id]){parent.relations[child.id].trust=0;parent.relations[child.id].meetings=0;}
 w.paused=true;validateWorld(w);
 await start(page,w,390);await diary(page);
 const card=page.locator('[data-family-relay="'+memory.id+'"]'),before=await record(page),count=await page.evaluate(()=>window.relayWrites);
 await card.locator('[data-relay-child="'+child.id+'"]').click();await card.locator('[data-relay-action=copy]').click();
 await expect(card.locator('[data-relay-result]')).toBeVisible();await expect(card.locator('[data-relay-garden]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.relayWrites)).toBe(count);
});

for(const equalPreference of [false,true])test('woodland pair keeps each bird’s own optional diary memory; same preference '+equalPreference,async({page})=>{
 test.setTimeout(90000);
 await page.emulateMedia({reducedMotion:'reduce'});
 const {w,parent,child,memory}=fixture();
 for(const b of [parent,child])b.personality={curiosity:60,sociability:60,caution:20};
 if(equalPreference)parent.preference=child.preference;
 w.paused=true;w.settings.motion=false;validateWorld(w);
 await start(page,w,390);await diary(page);
 const relay=page.locator('[data-family-relay="'+memory.id+'"]'),writes=()=>page.evaluate(()=>window.relayWrites);
 await relay.locator('[data-relay-child="'+child.id+'"]').click();
 await relay.locator('[data-relay-action=own]').click();
 await relay.locator('[data-relay-garden=listen]').click();
 const garden=page.locator('.finch-garden'),obs=garden.locator('[data-companion-observation-key]');
 const tile=id=>obs.locator('[data-companion-glade-bird="'+id+'"]');
 const save=id=>tile(id).locator('[data-companion-glade-save]');
 const read=id=>tile(id).locator('[data-companion-glade-diary]');
 await expect(tile(child.id)).toHaveAttribute('data-companion-glade-pose','right');
 await expect(tile(parent.id)).toHaveAttribute('data-companion-glade-pose',equalPreference?'right':'left');
 const expected=structuredClone(await record(page)),count=await writes();
 await obs.locator('[data-companion-observe=look]').click();
 await expect(tile(child.id)).toHaveAttribute('data-companion-glade-pose','left');
 await expect(tile(parent.id)).toHaveAttribute('data-companion-glade-pose',equalPreference?'left':'right');
 await obs.locator('[data-companion-observe=listen]').click();
 expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count);
 for(const [attr,value] of [['data-companion-glade-key','stale'],['data-companion-glade-choice','look'],['data-companion-glade-save',child.id]]){
  await save(parent.id).evaluate((el,[attr,v])=>{const old=el.getAttribute(attr);el.setAttribute(attr,v);el.click();el.setAttribute(attr,old);},[attr,value]);
  await expect(save(parent.id)).toBeEnabled();
  expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count);
 }
 if(equalPreference){
  travelTo(expected,'home');expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
  await page.locator('[data-game-close-panel][data-home-icon]').click();
  await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
  await page.locator('#game-open-bird').click();
  const home=page.locator('.game-bird-sheet [data-pair-home]');
  const role=id=>home.locator('[data-pair-home-starter-choice="'+id+'"]');
  const pose=id=>home.locator('[data-pair-home-bird="'+id+'"]');
  const copy=home.locator('[data-pair-home-answer=copy]'),watch=home.locator('[data-pair-home-answer=watch]');
  await expect(pose(child.id)).toHaveAttribute('data-pair-home-pose','right');
  await expect(pose(parent.id)).toHaveAttribute('data-pair-home-pose','right');
  await role(parent.id).click();
  await expect(home).toHaveAttribute('data-pair-home-starter',parent.id);
  await copy.click();
  await expect(pose(child.id)).toHaveAttribute('data-pair-home-pose','right');
  expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+1);
  // Another synthetic tab updates the child while the home continuation is open.
  const tired=structuredClone(expected);
  tired.birds.find(b=>b.id===child.id).needs.energy=30;tired.revision++;
  await record(page,tired);
  await page.evaluate(revision=>{const ch=new BroadcastChannel('buncho-garden-updates');ch.postMessage({revision});ch.close();},tired.revision);
  await expect(role(child.id)).toBeDisabled();await expect(copy).toBeDisabled();
  await expect(pose(child.id)).toHaveAttribute('data-pair-home-pose','rest');
  await expect(home.locator('[data-pair-home-result]')).toHaveAttribute('data-pair-home-result','');
  await watch.click();await expect(pose(child.id)).toHaveAttribute('data-pair-home-pose','rest');
  expect(await record(page)).toEqual(tired);expect(await writes()).toBe(count+2);
  return;
 }
 await page.evaluate(()=>{window.relayFailVisit=true;});await save(parent.id).click();
 await expect(page.locator('.finch-notice')).toContainText('記録できなかったよ');
 await expect(save(parent.id)).toBeEnabled();expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count);
 const parentEntry=rememberCompanionGarden(expected,parent.id,'listen',companionGardenObservation(expected,{selectedBirdId:parent.id}).key,economyToken(expected));
 expect(parentEntry?.id).toBeTruthy();
 await save(parent.id).click();await expect(read(parent.id)).toBeFocused();
 await expect(save(child.id)).toBeEnabled();
 expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+1);
 const childEntry=rememberCompanionGarden(expected,child.id,'listen',companionGardenObservation(expected,{selectedBirdId:child.id}).key,economyToken(expected));
 expect(childEntry?.id).toBeTruthy();expect(childEntry.id).not.toBe(parentEntry.id);
 await save(child.id).click();await expect(read(child.id)).toBeFocused();
 expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+2);
 await obs.locator('[data-companion-observe=look]').click();await obs.locator('[data-companion-observe=listen]').click();
 await expect(read(parent.id)).toBeEnabled();await expect(read(child.id)).toBeEnabled();
 await read(parent.id).click();
 await expect(page.locator('#game-companion-diary-'+parentEntry.id)).toBeFocused();
 expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+2);
});

for(const width of [320,390])test('an individual woodland diary leads to a new pair discovery at '+width,async({page},info)=>{
 test.setTimeout(90000);
 await page.emulateMedia({reducedMotion:'reduce'});
 const {w,grand,parent,child,stranger,source}=fixture();
 const mate=w.birds.find(b=>b.id===parent.parents.find(id=>id!==grand.id));
 for(const b of w.birds)b.personality={curiosity:60,sociability:60,caution:20};
 stranger.stage='adult';stranger.preference='おしゃべり';child.preference='水浴び';
 mate.needs.energy=59;
 parent.personality={curiosity:30,sociability:30,caution:90};
 if(parent.relations[grand.id]){parent.relations[grand.id].trust=0;parent.relations[grand.id].meetings=0;}
 w.paused=true;w.settings.motion=false;validateWorld(w);
 await start(page,w,width);await diary(page);
 const item=page.locator('#game-companion-diary-'+source.id),card=item.locator('[data-diary-glade-outing]');
 const toggle=card.locator('[data-diary-glade-toggle]'),peer=id=>card.locator('[data-diary-glade-peer="'+id+'"]');
 const go=choice=>card.locator('[data-diary-glade-go="'+choice+'"]');
 const before=await record(page),writes=()=>page.evaluate(()=>window.relayWrites),count=await writes();
 await expect(item).toContainText(source.result);
 await expect(toggle).toHaveAttribute('aria-expanded','false');
 await expect(card.locator('[data-diary-glade-peer]')).toHaveCount(0);
 await toggle.click();await expect(toggle).toHaveAttribute('aria-expanded','true');
 await expect(peer(grand.id)).toHaveCount(0);
 await expect(peer(mate.id)).toHaveCount(0);await expect(peer(parent.id)).toHaveCount(0);
 await expect(peer(child.id)).toContainText('番号 '+child.id.slice(1));
 await expect(peer(stranger.id)).toContainText('番号 '+stranger.id.slice(1));
 expect((await peer(child.id).boundingBox()).height).toBeGreaterThanOrEqual(44);
 expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await peer(child.id).click();await expect(go('listen')).toBeFocused();
 await expect(go('listen')).toContainText('日記と おなじ');await expect(go('look')).toContainText('べつの 発見');
 await expect(go('listen')).toHaveAttribute('data-diary-glade-with',child.id);
 await peer(stranger.id).click();await expect(go('listen')).toHaveAttribute('data-diary-glade-with',stranger.id);
 // Both same-named birds can be chosen, but a forged source or old selected peer cannot depart.
 for(const [attr,value] of [['data-diary-glade-source','stale'],['data-diary-glade-with',child.id],['data-diary-glade-lead',stranger.id],['data-diary-glade-go','mirror']]){
  await go('listen').evaluate((el,[attr,value])=>{const old=el.getAttribute(attr);el.setAttribute(attr,value);el.click();el.setAttribute(attr,old);},[attr,value]);
  await expect(page.locator('.finch-garden')).toHaveCount(0);
  expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 }
 await card.evaluate(el=>{const old=el.dataset.diaryGladeRevision;el.dataset.diaryGladeRevision='-1';el.querySelector('[data-diary-glade-go]').click();el.dataset.diaryGladeRevision=old;});
 await expect(page.locator('.finch-garden')).toHaveCount(0);
 const chosen=width===320?stranger:child,choice=width===320?'listen':'look';
 if(chosen===child)await peer(child.id).click();
 await expect(go(choice)).toHaveAttribute('data-diary-glade-with',chosen.id);
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 await info.attach('diary-pair-choice-'+width,{body:await page.screenshot(),contentType:'image/png'});
 if(width===320){
  await page.evaluate(()=>{window.relayFailVisit=true;});
  await go(choice).click();
  await expect(page.locator('.game-panel-overlay[open] .game-overlay-message')).toContainText('保存できませんでした');
  await expect(go(choice)).toBeEnabled();await expect(go(choice)).toHaveAttribute('data-diary-glade-with',chosen.id);
  expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 }
 await go(choice).click();
 const garden=page.locator('.finch-garden'),scope=garden.locator('[data-companion-observation-key]');
 await expect(garden.locator('.finch-garden-stage[data-garden-id=komorebi]')).toBeVisible();
 await expect(scope.locator('[data-pair-guide]')).toBeFocused();
 await expect(scope.locator('[data-companion-observation-result]')).toHaveAttribute('data-companion-observation-result',choice);
 const tile=id=>scope.locator('[data-companion-glade-bird="'+id+'"]');
 await expect(tile(grand.id)).toHaveAttribute('data-companion-glade-pose',companionGardenReply(grand,choice)[0]);
 await expect(tile(chosen.id)).toHaveAttribute('data-companion-glade-pose',companionGardenReply(chosen,choice)[0]);
 await expect(scope.locator('[data-companion-glade-bird]')).toHaveCount(2);
 const expected=structuredClone(before);
 expect(encounterSystem.selectGarden(expected,'komorebi',economyToken(expected)).changed).toBe(true);
 expected.encounters.gardenFriends.attendees=[grand.id,chosen.id];
 expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+1);
 travelTo(expected,'home');expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
 await page.locator('[data-game-close-panel][data-home-icon]').click();
 await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
 await page.locator('#game-open-bird').click();
 const home=page.locator('.game-bird-sheet [data-pair-home]');
 await expect(home).toHaveAttribute('data-pair-home-choice',choice);
 await home.locator('[data-pair-home-starter-choice="'+chosen.id+'"]').click();
 await expect(home).toHaveAttribute('data-pair-home-starter',chosen.id);
 await home.locator('[data-pair-home-answer=copy]').click();
 await expect(home.locator('[data-pair-home-bird="'+grand.id+'"]')).toHaveAttribute('data-pair-home-pose',companionGardenReply(chosen,choice)[0]);
 const after=await record(page);
 expect(after).toEqual(expected);expect(after.journal.find(e=>e.id===source.id)).toEqual(source);
 expect(await writes()).toBe(count+2);
});
