import {test,expect} from '@playwright/test';
import {createWorld,advanceTicks,renameBird,validateWorld} from '../../src/engine.js';
import {allBirds} from '../../src/world-birds.js';

const NOW=Date.UTC(2026,10,2,12);
const saved=(page,w)=>page.evaluate(w=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');
 q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world',w?'readwrite':'readonly'),s=tx.objectStore('world'),r=w?s.put(w,'current'):s.get('current');tx.oncomplete=()=>{resolve(w||r.result);db.close();};tx.onabort=tx.onerror=()=>reject(tx.error);};
}),w);

async function menu(page,panel){
 const overlay=page.locator('.game-panel-overlay[open]');
 if(await overlay.isVisible())await overlay.locator('[data-game-close-panel]').click();
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('[data-game-open-menu]').click();await page.locator('.game-secondary-menu [data-game-panel="'+panel+'"]').click();
}
async function tappable(locator,font=15){
 await locator.scrollIntoViewIfNeeded();
 const box=await locator.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
 expect(await locator.evaluate((el,min)=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return el.contains(hit)&&parseFloat(getComputedStyle(el).fontSize)>=min&&el.scrollWidth<=el.clientWidth+1;},font)).toBe(true);
}

async function start(page,w){
 await page.setViewportSize({width:320,height:568});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 await page.goto('');await saved(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();
}
test('a new home is not burdened with a search field',async({page})=>{
 const w=createWorld(NOW,42);w.paused=true;w.settings.motion=false;w.settings.careSound=false;validateWorld(w);
 await start(page,w);const before=await saved(page);await menu(page,'roster');
 await expect(page.locator('#game-roster-search')).toHaveCount(0);
 await expect(page.locator('.game-roster-card')).toHaveCount(1);
 expect(await saved(page)).toEqual(before);
});
test('hundreds of retained birds can be found by name and exact identity, with the complete save unchanged',async({page})=>{
 test.setTimeout(90000);
 const w=createWorld(NOW,42);w.settings.adoptionMode='auto';advanceTicks(w,10000);
 const a=w.protagonist.birdId,b=w.archive.find(b=>[...w.journal,...w.events].some(e=>e.ids.includes(b.id)));
 expect(b).toBeTruthy();const name='おなじもち';
 renameBird(w,a,name);renameBird(w,b.id,name);
 w.paused=true;w.settings.motion=false;w.settings.careSound=false;validateWorld(w);
 await start(page,w);const before=await saved(page),birds=allBirds(before);
 expect(birds.length).toBeGreaterThan(128);
 expect(birds.filter(b=>b.name===name)).toHaveLength(2);
 await menu(page,'roster');
 const catalog=page.locator('.game-roster-catalog'),search=catalog.locator('#game-roster-search'),status=catalog.locator('[data-roster-results]'),cards=catalog.locator('.game-roster-card'),visible=catalog.locator('.game-roster-card:visible'),clear=catalog.locator('[data-roster-clear]');
 await expect(status).toHaveText('全部で'+birds.length+'羽');await expect(cards).toHaveCount(birds.length);
 await tappable(search);await tappable(clear);
 await search.evaluate(el=>el.dataset.syntheticToken='same-input');
 await search.fill('　オナジモチ ');await expect(search).toBeFocused();await expect(search).toHaveAttribute('data-synthetic-token','same-input');
 await expect(status).toHaveText('2羽 見つかったよ');await expect(visible).toHaveCount(2);
 expect((await visible.evaluateAll(els=>els.map(el=>el.dataset.gameSelect))).sort()).toEqual([a,b.id].sort());
 for(const id of [a,b.id]){
  await expect(catalog.locator('[data-game-select="'+id+'"] .game-roster-identity').first()).toHaveText('番号 '+id.slice(1));
 }
 await search.fill('該当しないなまえ');await expect(visible).toHaveCount(0);await expect(status).toContainText('見つからなかったよ');
 await clear.click();await expect(search).toHaveValue('');await expect(status).toHaveText('全部で'+birds.length+'羽');await expect(visible).toHaveCount(birds.length);
 await search.fill('おなじ');await expect(visible).toHaveCount(2);
 const zoom=await page.addStyleTag({content:'html{font-size:32px!important}'});
 await tappable(search,30);await tappable(clear,30);
 const panel=page.locator('.game-panel-overlay > .game-panel');
 expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 for(const id of [a,b.id]){
  const card=catalog.locator('[data-game-select="'+id+'"]');await card.scrollIntoViewIfNeeded();
  expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 }
 await zoom.evaluate(el=>el.remove());
 await catalog.locator('[data-game-select="'+b.id+'"]').click();
 const action=page.locator('.game-profile-actions [data-diary-bird="'+b.id+'"]');await expect(action).toBeVisible();await action.click();
 await expect(page.locator('.diary-paper[data-diary-focus="'+b.id+'"]')).toBeVisible();
 await menu(page,'roster');await expect(search).toHaveValue('');await expect(visible).toHaveCount(birds.length);
 expect(await saved(page)).toEqual(before);
});
