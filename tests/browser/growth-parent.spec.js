import {test,expect} from '@playwright/test';
import {advanceTicks,growthDuration,createBird,validateWorld} from '../../src/engine.js';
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
