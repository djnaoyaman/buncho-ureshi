import {test,expect} from '@playwright/test';
import {createWorld,createBird,renameBird,validateWorld} from '../../src/engine.js';
const NOW=Date.UTC(2026,11,17,1),MINUTE=60000;
test.use({hasTouch:true});
async function record(page,w){return page.evaluate(value=>new Promise((resolve,reject)=>{const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('world',value?'readwrite':'readonly'),s=t.objectStore('world'),r=value?s.put(value,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=t.onabort=()=>reject(t.error);};}),w);}
async function start(page,w,width,height){
 validateWorld(w);await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>Number(sessionStorage.getItem('nestling-watch-now')||now);localStorage.setItem('buncho-game-device-choice-v1','continue');localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await record(page,w);await page.goto('game/');await ready(page);
}
async function ready(page){await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();await expect(page.locator('.game-room[data-field=home]')).toBeVisible();}
async function openBird(page,id){const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();const face=page.locator('.game-scene-toolbar .game-bird-carousel-face');for(let i=0;i<12&&await face.getAttribute('data-bird-id')!==id;i++)await page.locator('.game-scene-toolbar [data-bird-step="1"]').tap();await expect(face).toHaveAttribute('data-bird-id',id);await page.locator('#game-open-bird').tap();await expect(page.locator('.game-bird-sheet[open]')).toHaveCount(1);}
const sheet=page=>page.locator('.game-bird-sheet[open]');
const actions=page=>sheet(page).locator('.game-nest-watch-actions button');
async function expectWatch(page,b,parents){
 const s=sheet(page);await expect(s.locator('#game-sheet-title')).toHaveText(b.name);
 await expect(s.locator('.game-nest-watch-next strong')).toHaveText(b.stage==='egg'?'ひな':'幼鳥');
 await expect(s.locator('.game-nest-watch-parents')).toHaveText('親 '+parents.join(' と '));
 await expect(s.locator('.game-nest-watch-art .game-sprite')).toHaveAttribute('data-stage',b.stage);
 const decoded=await s.locator('.game-nest-watch-art img').evaluate(async i=>{await i.decode();return i.naturalWidth>0&&i.naturalHeight>0;});expect(decoded).toBe(true);
 await expect(s.locator('button:disabled, [data-game-care], [data-game-talk], .game-sheet-talk, .game-fullness')).toHaveCount(0);
 await expect(s.locator('.game-nest-watch-art button')).toHaveCount(0);
 expect(await s.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 for(const button of await s.locator('button').all()){
  const box=await button.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
 }
}
async function openPanel(page,selector,verify,b){
 await sheet(page).locator(selector).tap();
 await expect(sheet(page)).toHaveCount(0);
 await verify(page);
 await page.locator('.game-panel-overlay[open] [data-game-close-panel]').first().tap();
 await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
 await openBird(page,b.id);
}
for(const [width,height] of [[320,501],[390,844],[430,650],[844,390]])for(const stage of ['egg','chick'])test(`${stage} watch card ${width}×${height}, existing routes and full save preservation`,async({page},info)=>{
 const w=createWorld(NOW,1);renameBird(w,'b1','おもち');const father=createBird(w,{home:'resident',sex:'male',name:'まめ'});const b=createBird(w,{home:'resident',stage,name:'こむぎ',parents:['b1',father.id],generation:1});
 w.paused=true;w.lastUpdated=NOW;w.settings.motion=false;w.settings.careSound=false;
 await start(page,w,width,height);const before=await record(page);await openBird(page,b.id);await expectWatch(page,b,['おもち','まめ']);
 for(const button of await actions(page).all())await expect(button).toBeInViewport({ratio:0.99});
 await info.attach('watch-'+width+'-'+stage,{body:await page.screenshot(),contentType:'image/png'});
 // From the watch card, the existing selection stays on this exact child.
 await openPanel(page,'[data-game-panel="profile"]',p=>expect(p.locator('.game-profile-heading h3')).toHaveText(b.name),b);
 await openPanel(page,'[data-game-panel="family"]',async p=>{await expect(p.locator('.game-family-heading h3')).toHaveText(b.name+'の家系図');await expect(p.locator('.game-family-node.is-focus')).toHaveAttribute('data-family-focus',b.id);},b);
 await openPanel(page,'#game-sheet-health',p=>expect(p.locator('.life-health-notebook')).toBeVisible(),b);
 await openPanel(page,'[data-game-panel="settings"]',p=>expect(p.locator('#game-settings-title')).toBeVisible(),b);
 // The same picker still reaches grown birds and the original care controls.
 await sheet(page).locator('[data-bird-step="-1"]').tap();await expect(sheet(page).locator('#game-sheet-title')).toHaveText(father.name);await expect(sheet(page).locator('#game-care-feed')).toBeEnabled();
 await sheet(page).locator('[data-bird-step="1"]').tap();await expectWatch(page,b,['おもち','まめ']);
 await page.evaluate(()=>{document.documentElement.style.fontSize='32px';dispatchEvent(new Event('resize'));});
 await expectWatch(page,b,['おもち','まめ']);
 for(const a of await actions(page).all()){await a.scrollIntoViewIfNeeded();await expect(a).toBeInViewport({ratio:0.99});}
 await sheet(page).locator('#game-sheet-close').tap();expect(await record(page)).toEqual(before);
 await page.reload();await ready(page);await openBird(page,b.id);await expectWatch(page,b,['おもち','まめ']);await sheet(page).locator('#game-sheet-close').tap();expect(await record(page)).toEqual(before);
});
test('watch card follows the original live hatch and fledge with identical identity and diary',async({page})=>{
 const w=createWorld(NOW,2);renameBird(w,'b1','おもち');const father=createBird(w,{home:'resident',name:'まめ',sex:'male'});const b=createBird(w,{home:'resident',stage:'egg',name:'こむぎ',parents:['b1',father.id],generation:1});
 w.settings.motion=false;w.settings.careSound=false;await start(page,w,390,844);await openBird(page,b.id);await expectWatch(page,b,['おもち','まめ']);
 await page.evaluate(now=>sessionStorage.setItem('nestling-watch-now',String(now)),NOW+336*MINUTE);
 await expect(sheet(page).locator('.game-nest-watch-art .game-sprite')).toHaveAttribute('data-stage','chick',{timeout:20000});
 await expectWatch(page,{...b,stage:'chick'},['おもち','まめ']);
 await page.evaluate(now=>sessionStorage.setItem('nestling-watch-now',String(now)),NOW+1008*MINUTE);
 await expect(sheet(page).locator('#game-care-pet .game-sprite')).toHaveAttribute('data-stage','juvenile',{timeout:20000});
 await expect(sheet(page).locator('.game-nest-watch')).toHaveCount(0);await expect(sheet(page).locator('#game-sheet-title')).toHaveText(b.name);
 const saved=validateWorld(await record(page)),child=saved.birds.find(x=>x.id===b.id);
 expect(child.name).toBe(b.name);expect(child.parents).toEqual(b.parents);expect(child.generation).toBe(b.generation);
 expect(saved.journal.filter(e=>e.ids[0]===b.id&&e.kind==='hatch')).toHaveLength(1);expect(saved.journal.filter(e=>e.ids[0]===b.id&&e.kind==='grow')).toHaveLength(1);
});
test('unknown parents and long names never invent family or clip required actions',async({page})=>{
 const w=createWorld(NOW,3),b=createBird(w,{home:'resident',stage:'chick',name:'あいうえおかきくけこさしすせそた'});
 w.paused=true;w.settings.motion=false;w.settings.careSound=false;await start(page,w,320,501);const before=await record(page);
 await openBird(page,b.id);await expect(sheet(page).locator('.game-nest-watch-parents')).toHaveCount(0);
 await expect(sheet(page).locator('.game-nest-watch-note')).toHaveText('そっと見守ろう。');await expect(sheet(page).locator('#game-sheet-title')).toHaveText(b.name);
 await page.evaluate(()=>{document.documentElement.style.fontSize='32px';dispatchEvent(new Event('resize'));});
 expect(await sheet(page).evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 for(const a of await actions(page).all()){await a.scrollIntoViewIfNeeded();await expect(a).toBeInViewport({ratio:0.99});}
 await sheet(page).locator('#game-sheet-close').tap();expect(await record(page)).toEqual(before);
});
