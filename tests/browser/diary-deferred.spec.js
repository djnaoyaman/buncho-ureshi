import {test as base,expect} from '@playwright/test';
import {createWorld,advanceTicks,renameBird,validateWorld,eventText} from '../../src/engine.js';
import {allBirds} from '../../src/world-birds.js';
import {gameCardSeed} from '../../src/diary-paper.js';
const NOW=Date.UTC(2026,10,2,12,0,0);
const test=base.extend({
 archiveWorld:[async({},use)=>{
  const w=createWorld(NOW);w.settings.adoptionMode='auto';advanceTicks(w,10000);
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
 await summary.scrollIntoViewIfNeeded();const anchor=await summary.boundingBox();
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
