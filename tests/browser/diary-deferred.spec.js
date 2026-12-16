import {test as base,expect} from '@playwright/test';
import {createWorld,advanceTicks,renameBird,validateWorld,eventText} from '../../src/engine.js';
import {allBirds} from '../../src/world-birds.js';
import {gameCardSeed} from '../../src/diary-paper.js';
import {encounterSystem} from '../../src/encounters.js';
import {startLeafEvent,chooseLeafEvent,completeLeafEvent,leafEventToken} from '../../src/garden-leaf-event.js';
import {gardenFriendRoster} from '../../src/data/gardens.js';
import {startExpedition,chooseExpedition,completeExpedition} from '../../src/garden-expedition.js';
import {startShowcase,completeShowcase} from '../../src/garden-showcase.js';
import {TOUR_GARDEN_IDS,syncCollectionEndings,claimCollectionEnding,recordCollectionEndingPlayback} from '../../src/collection-endings.js';
const NOW=Date.UTC(2026,10,2,12,0,0);
const test=base.extend({
 archiveWorld:[async({},use)=>{
  const w=createWorld(NOW);w.settings.adoptionMode='auto';advanceTicks(w,10000);
  // Use the actual story operations on the synthetic world, not fabricated saved entries.
  const token=()=>leafEventToken(w);
  expect(encounterSystem.enterGarden(w,token()).changed).toBe(true);
  expect(startLeafEvent(w,token()).changed).toBe(true);
  expect(chooseLeafEvent(w,'deliver',token()).changed).toBe(true);
  expect(encounterSystem.leaveGarden(w,token()).changed).toBe(true);
  expect(encounterSystem.enterGarden(w,token()).changed).toBe(true);
  expect(completeLeafEvent(w,token()).changed).toBe(true);
  expect(encounterSystem.leaveGarden(w,token()).changed).toBe(true);
  w.paused=true;w.settings.motion=false;w.settings.careSound=false;validateWorld(w);
  await use(w);
 },{timeout:30000}],
});
const record=(page,w)=>page.evaluate(w=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');
 q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world',w?'readwrite':'readonly'),s=tx.objectStore('world'),r=w?s.put(w,'current'):s.get('current');tx.oncomplete=()=>{resolve(w||r.result);db.close();};tx.onabort=tx.onerror=()=>reject(tx.error);};
}),w);
async function diary(page){
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('[data-game-open-menu]').click();await page.locator('.game-secondary-menu [data-game-panel="diary"]').click();
 await expect(page.locator('.diary-paper')).toBeVisible();
}
test('large saved family opens twelve highlights immediately, expands every dated memory, retains disclosure on refresh and hands an archived card to the studio',async({page,archiveWorld} )=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 await page.goto('');await record(page,archiveWorld);
 await page.goto('game/');await expect(page.locator('.game-app')).toBeVisible();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();
 const before=await record(page);
 expect(allBirds(before).length).toBeGreaterThan(250);
 const records=[...new Map([...before.journal,...before.events].map(e=>[e.id,e])).values()].sort((a,b)=>b.tick-a.tick||Number(b.id.slice(1))-Number(a.id.slice(1)));
 expect(records.length).toBeGreaterThan(700);
 await diary(page);
 const full=page.locator('.game-full-diary'),summary=full.locator(':scope > summary'),rows=full.locator('.diary-paper-all>li');
 await expect(summary).toHaveText('すべての日記 · '+records.length+'件');
 await expect(page.locator('.diary-paper-pages > li')).toHaveCount(12);
 await expect(rows).toHaveCount(0);await expect(full.locator('[data-diary-deferred]')).toHaveCount(1);
 // The existing full diary is reachable in the first viewport, not after twelve tall cards.
 await expect(summary).toBeInViewport({ratio:1});
 const leaf=page.locator('.leaf-gift-diary').filter({has:page.locator('[data-leaf-go-garden]')});
 await expect(leaf).toHaveCount(1);
 await expect(leaf.locator('.leaf-gift-diary-keepsake')).toBeVisible();
 expect(await full.evaluate(el=>el.compareDocumentPosition(document.querySelector('[data-leaf-go-garden]')) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
 expect(await leaf.evaluate(el=>el.compareDocumentPosition(document.querySelector('.diary-paper-milestone-heading')) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
 expect(await leaf.locator('[data-leaf-go-garden]').getAttribute('data-leaf-world')).toBe(before.worldId);
 expect(await leaf.locator('[data-leaf-go-garden]').getAttribute('data-leaf-go-garden')).toBe(before.leafEvent.entry.gardenId);
 expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
 expect(await page.locator('.game-panel-overlay > .game-panel').evaluate(el=>el.scrollTop)).toBe(0);
 await page.setViewportSize({width:320,height:568});
 await expect(summary).toBeInViewport({ratio:1});
 const bigger=await page.addStyleTag({content:'html {font-size:32px!important}'});
 await summary.scrollIntoViewIfNeeded();
 expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
 expect(await summary.evaluate(el=>({
  font:parseFloat(getComputedStyle(el).fontSize),
  fits:el.scrollWidth<=el.clientWidth+1,
  panelFits:el.closest('.game-panel').scrollWidth<=el.closest('.game-panel').clientWidth+1
 }))).toEqual({font:32,fits:true,panelFits:true});
 await bigger.evaluate(el=>el.remove());
 await page.setViewportSize({width:390,height:844});
 await page.locator('.game-panel-overlay > .game-panel').evaluate(el=>{el.scrollTop=0;});
 await expect(summary).toBeInViewport({ratio:1});
 const anchor=await summary.boundingBox();
 await summary.click();await expect(rows).toHaveCount(records.length);
 const expanded=await summary.boundingBox();expect(Math.abs(expanded.y-anchor.y)).toBeLessThanOrEqual(2);
 await expect(full.locator('[data-diary-deferred]')).toHaveCount(0);
 const values=await rows.evaluateAll(items=>items.map(item=>({id:item.querySelector('details').dataset.gameDetails.slice('diary-all-'.length),text:item.querySelector('.diary-paper-event').textContent,at:item.querySelector('time').getAttribute('datetime')})));
 expect(values).toEqual(records.map(e=>({id:e.id,text:eventText({birds:allBirds(before)},e),at:new Date(e.at).toISOString()})));
 const dates=await rows.evaluateAll((items,legacyMax)=>items.map(el=>{
  const id=el.querySelector('details').dataset.gameDetails.slice('diary-all-'.length);
  const legacy=id.startsWith('legacy-pair-')||Number(id.slice(1))<=legacyMax;
  return el.querySelector('.diary-paper-date').textContent===new Date(el.querySelector('time').dateTime).toLocaleString('ja-JP')+(legacy?'（旧時計の記録）':'');
 }),before.clock?.legacyEventMax??-1);
 expect(dates.every(Boolean)).toBe(true);
 expect(await record(page)).toEqual(before);
 const target=records.find(e=>e.ids.includes('b1'));
 const nested=full.locator('[data-game-details="diary-all-'+target.id+'"]');
 await nested.locator('summary').focus();await nested.locator('summary').press('Enter');
 await expect(nested).toHaveAttribute('open','');
 const scroll=await page.locator('.game-panel-overlay > .game-panel').evaluate(el=>el.scrollTop);
 const updated=structuredClone(before);renameBird(updated,'b1','<おもち>');validateWorld(updated);
 // A synthetic second-tab change, using the real engine rename and full save.
 await record(page,updated);
 await page.evaluate(()=>{const c=new BroadcastChannel('buncho-garden-updates');c.postMessage({});c.close();});
 await expect(nested.locator('xpath=..').locator('.diary-paper-event')).toHaveText(eventText({birds:allBirds(updated)},target));
 await expect(full).toHaveAttribute('open','');await expect(nested).toHaveAttribute('open','');
 await expect(nested.locator('summary')).toBeFocused();
 expect(Math.abs(await page.locator('.game-panel-overlay > .game-panel').evaluate(el=>el.scrollTop)-scroll)).toBeLessThanOrEqual(2);
 await expect(rows).toHaveCount(records.length);expect(await record(page)).toEqual(updated);
 await summary.click();await expect(full).not.toHaveAttribute('open','');await expect(rows).toHaveCount(records.length);
 await summary.click();await expect(nested).toHaveAttribute('open','');
 await page.locator('[data-game-close-panel]').click();await diary(page);
 await expect(rows).toHaveCount(0);await summary.click();await expect(rows).toHaveCount(records.length);
 const archived=new Set(updated.archive.map(b=>b.id));
 const event=records.find(e=>['pair','egg','hatch','grow'].includes(e.kind)&&e.ids.some(id=>archived.has(id)));
 expect(event).toBeTruthy();
 const seed=gameCardSeed(updated,allBirds(updated).find(b=>b.id===event.ids[0]),event);
 const card=full.locator('[data-game-event-art="'+event.id+'"]');
 await card.click();await expect(page).toHaveURL(/\/studio\/$/);
 await expect(page.locator('[data-studio="status"]')).toContainText('ゲームの記念カード');
 const art=await page.evaluate(()=>JSON.parse(localStorage.getItem('buncho-ureshi-studio-v1')));
 expect(art.title).toBe(seed.title.slice(0,36));
 expect(art.items.filter(x=>x.kind==='bird').map(x=>x.birdName).sort()).toEqual(seed.birds.map(x=>x.name).sort());
 expect(await record(page)).toEqual(updated);
});


test('a well-travelled diary opens every existing kind of memory without burying the full record',async({page})=>{
 const world=createWorld(NOW,77);world.settings.motion=false;world.settings.careSound=false;
 const token=()=>leafEventToken(world);
 const change=r=>expect(r.changed).toBe(true);
 change(encounterSystem.enterGarden(world,token()));
 change(startLeafEvent(world,token()));change(chooseLeafEvent(world,'deliver',token()));
 change(encounterSystem.leaveGarden(world,token()));change(encounterSystem.enterGarden(world,token()));change(completeLeafEvent(world,token()));
 const ids=gardenFriendRoster(world,world.encounters.garden.id).slice(0,2).map(r=>r.friendId);
 for(const id of ids)change(encounterSystem.meetGardenFriend(world,id,'chat',token()));
 change(startExpedition(world,'brook',ids,token()));change(chooseExpedition(world,'look',token()));change(completeExpedition(world,token()));
 change(startShowcase(world,'song',ids,null,token()));change(completeShowcase(world,token()));
 change(startExpedition(world,'grove',ids,token()));
 for(const id of TOUR_GARDEN_IDS)if(world.encounters.garden.id!==id)change(encounterSystem.selectGarden(world,id,token()));
 change(syncCollectionEndings(world));
 change(claimCollectionEnding(world,'garden-tour','fixture',NOW));change(recordCollectionEndingPlayback(world,'garden-tour','fixture','deferred'));
 change(encounterSystem.leaveGarden(world,token()));
 // Exactly the same validated synthetic friendship record shape as the
 // existing friendship movie browser fixtures; never an actual player save.
 world.encounters.nextId=2;
 world.encounters.discoveries=[{id:'eurasian-tree-sparrow',firstTick:0,lastTick:0,visits:1,instanceId:1}];
 world.encounters.friendship=[{id:'eurasian-tree-sparrow',petPoints:90}];
 validateWorld(world);
 await page.setViewportSize({width:320,height:568});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 await page.goto('');await record(page,world);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();
 const before=await record(page);
 await diary(page);
 const summary=page.locator('.game-full-diary>summary');
 await expect(summary).toBeInViewport({ratio:1});
 const ordered=['.game-full-diary','[data-ending-replay]','[data-friendship-movie-open]','[data-leaf-go-garden]','[data-expedition-go-garden]','[data-showcase-go-garden]','.diary-paper-milestone-heading'];
 const paper=page.locator('.diary-paper');
 for(const sel of ordered)await expect(paper.locator(sel)).toHaveCount(1);
 expect(await paper.evaluate((el,selectors)=>selectors.slice(1).every((s,i)=>Boolean(el.querySelector(selectors[i]).compareDocumentPosition(el.querySelector(s))&Node.DOCUMENT_POSITION_FOLLOWING)),ordered)).toBe(true);
 await expect(paper.locator('[data-ending-replay]')).toHaveAttribute('data-ending-replay','garden-tour');
 await expect(paper.locator('[data-friendship-movie-open]')).toHaveAttribute('data-friendship-movie-open','eurasian-tree-sparrow');
 for(const [kind,id] of [['leaf',before.leafEvent.entry.gardenId],['expedition',before.expedition.entries.at(-1).gardenId],['showcase',before.showcase.entries[0].gardenId]]){
  const button=paper.locator('[data-'+kind+'-go-garden]');
  await expect(button).toHaveAttribute('data-'+kind+'-go-garden',id);
  await expect(button).toHaveAttribute('data-'+kind+'-world',before.worldId);
  await button.scrollIntoViewIfNeeded();await expect(button).toBeInViewport();
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await expect(paper.locator('.leaf-gift-diary-keepsake')).toHaveCount(1);
 expect(await record(page)).toEqual(before);
 // A real existing return-to-memory button still navigates through the
 // original engine operation despite its new location inside the paper.
 const destination=before.showcase.entries[0].gardenId,expected=structuredClone(before);
 change(encounterSystem.selectGarden(expected,destination,leafEventToken(expected)));
 await paper.locator('[data-showcase-go-garden]').click();
 await expect(page.locator('.game-app')).toHaveAttribute('data-panel','outdoors');
 await expect.poll(async()=>(await record(page)).encounters.garden.id).toBe(destination);
 const after=await record(page);validateWorld(after);expect(after).toEqual(expected);
});
