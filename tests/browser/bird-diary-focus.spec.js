import {test,expect} from '@playwright/test';
import {createWorld,advanceTicks,renameBird,validateWorld,eventText,createBird,inviteHomeCompanion,economyToken,equipDecoration} from '../../src/engine.js';
import {makeStudioTemplate} from '../../src/studio.js';
import {allBirds} from '../../src/world-birds.js';

const NOW=Date.UTC(2026,10,2,12);
const saved=(page,w)=>page.evaluate(w=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');
 q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world',w?'readwrite':'readonly'),s=tx.objectStore('world'),r=w?s.put(w,'current'):s.get('current');tx.oncomplete=()=>{resolve(w||r.result);db.close();};tx.onabort=tx.onerror=()=>reject(tx.error);};
}),w);
const entries=w=>[...new Map([...w.journal,...w.events].map(e=>[e.id,e])).values()].sort((a,b)=>b.tick-a.tick||Number(b.id.slice(1))-Number(a.id.slice(1)));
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
test('a living bird and a retained same-name bird get their own actual memories, without writing the save',async({page})=>{
 test.setTimeout(90000);
 const w=createWorld(NOW,42);w.settings.adoptionMode='auto';advanceTicks(w,10000);
 const records=entries(w),a=w.protagonist.birdId,b=w.archive.find(b=>records.some(e=>e.ids.includes(b.id)&&!e.ids.includes(a))&&records.some(e=>e.ids.indexOf(b.id)>0));
 expect(b).toBeTruthy();const name='おなじなまえのぶんちょう';
 renameBird(w,a,name);renameBird(w,b.id,name);w.paused=true;w.settings.motion=false;w.settings.careSound=false;validateWorld(w);
 await page.setViewportSize({width:320,height:568});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 await page.goto('');await saved(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();
 const before=await saved(page);expect(allBirds(before).filter(b=>b.name===name)).toHaveLength(2);
 const all=entries(before),panel=page.locator('.game-panel-overlay > .game-panel');
 for(const id of [a,b.id]){
  await menu(page,'roster');await page.locator('.game-roster [data-game-select="'+id+'"]').click();
  const action=page.locator('.game-profile-actions [data-diary-bird="'+id+'"]');await expect(action).toHaveText('この子の思い出');await tappable(action);await action.click();
  const diary=page.locator('.diary-paper[data-diary-focus="'+id+'"]');await expect(diary.locator('h3')).toHaveText(name+'の思い出');
  const matching=all.filter(e=>e.ids.includes(id));expect(matching.length).toBeGreaterThan(0);expect(matching.length).toBeLessThan(all.length);
  const full=diary.locator('.game-full-diary'),summary=full.locator(':scope > summary'),rows=full.locator('.diary-paper-all>li');
  await expect(summary).toHaveText('この子の日記 · '+matching.length+'件');await expect(rows).toHaveCount(0);
  await tappable(summary);await summary.click();await expect(rows).toHaveCount(matching.length);
  const values=await rows.evaluateAll((els,id)=>els.map(el=>({id:el.querySelector('details').dataset.gameDetails.slice(('diary-bird-'+id+'-all-').length),text:el.querySelector('.diary-paper-event').textContent,at:el.querySelector('time').dateTime})),id);
  expect(values).toEqual(matching.map(e=>({id:e.id,text:eventText({birds:allBirds(before)},e),at:new Date(e.at).toISOString()})));
  const zoom=await page.addStyleTag({content:'html{font-size:32px!important}'});
  const back=diary.locator('[data-game-select="'+id+'"]'),everyone=diary.locator('[data-game-panel="diary"]');
  await tappable(back,30);await tappable(everyone,30);
  expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await back.click();await expect(action).toBeVisible();await tappable(action,30);
  await action.click();await expect(rows).toHaveCount(0);await tappable(everyone,30);await everyone.click();
  const global=page.locator('.diary-paper:not([data-diary-focus])');await expect(global.locator('.game-full-diary>summary')).toHaveText('すべての日記 · '+all.length+'件');await expect(global.locator('.diary-paper-all>li')).toHaveCount(0);
  expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await zoom.evaluate(el=>el.remove());
 }
 expect(await saved(page)).toEqual(before);
});

test('a real chosen shared bath and play becomes editable art without replacing a draft or changing the game',async({page})=>{
 test.setTimeout(90000);
 const w=createWorld(NOW,42);w.paused=true;w.settings.motion=false;w.settings.careSound=false;
 const a=w.birds[0],b=createBird(w,{name:'ゆき',home:'resident',color:'silver'}),c=createBird(w,{name:'ゆき',home:'resident',color:'cinnamon',stage:'juvenile'});
 for(const x of [a,b,c]){x.personality={curiosity:70,sociability:60,caution:20};x.needs.energy=80;}
 a.preference=b.preference='水浴び';c.preference='静かな枝';
 expect(inviteHomeCompanion(w,a.id,b.id,economyToken(w)).topic).toBe('bath');
 const bath=w.events.at(-1);for(const x of [a,b]){x.action.kind='rest';x.action.target=null;}
 expect(inviteHomeCompanion(w,a.id,c.id,economyToken(w)).topic).toBe('play');
 const play=w.events.at(-1);validateWorld(w);
 const key='buncho-ureshi-studio-v1',draft=makeStudioTemplate(0);draft.title='前の作品';
 const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 await page.setViewportSize({width:320,height:568});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 await page.goto('');await saved(page,w);await page.evaluate(({key,draft})=>localStorage.setItem(key,JSON.stringify(draft)),{key,draft});
 const ready=async()=>{await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();};
 const openCard=async e=>{await menu(page,'diary');const button=page.locator('.diary-paper-play [data-game-event-art="'+e.id+'"]');await expect(button).toBeVisible();await tappable(button);await button.click();await expect(page).toHaveURL(/\/studio\/$/);await expect(page.locator('[data-studio="incoming-card"]')).toBeVisible();};
 await ready();const before=await saved(page);
 await openCard(bath);expect(await read()).toEqual(draft);await page.locator('[data-action="keep-work"]').click();expect(await read()).toEqual(draft);
 await ready();await openCard(play);expect(await read()).toEqual(draft);await page.locator('[data-action="use-card"]').click();
 const art=await read();expect(art.background).toBe(5);expect(art.items.filter(x=>x.kind==='bird').map(x=>[x.birdName,x.birdColor,x.birdStage])).toEqual([a,c].map(x=>[x.name,x.color,x.stage]));
 await page.locator('[data-action="undo"]').click();expect(await read()).toEqual(draft);
 await page.locator('[data-action="redo"]').click();expect(await read()).toEqual(art);
 await page.locator('[data-studio="title"]').fill('わたしの思い出');await page.locator('[data-action="title"]').click();const edited=await read();expect(edited.title).toBe('わたしの思い出');
 await page.reload();await expect(page.locator('[data-studio="canvas"]')).toBeVisible();expect(await read()).toEqual(edited);
 await page.locator('[data-action="export"]').click();await expect(page.locator('[data-studio="export-preview"]')).toBeVisible({timeout:20000});
 await expect.poll(()=>page.locator('[data-studio="export-preview"]').evaluate(el=>el.naturalWidth)).toBe(1400);
 expect(await saved(page)).toEqual(before);
});

test('a saved family toy scene shows the old toy and both actual responses, and stays editable without touching the game',async({page})=>{
 test.setTimeout(90000);
 const w=createWorld(NOW,42);w.paused=true;w.settings.motion=false;w.settings.careSound=false;
 const a=w.birds[0],b=createBird(w,{name:'ゆき',home:'resident',color:'cinnamon',stage:'juvenile'});
 a.personality={curiosity:85,sociability:80,caution:10};a.preference='探検';a.needs.energy=80;
 b.personality={curiosity:30,sociability:35,caution:40};b.preference='静かな枝';b.needs.energy=80;
 w.decor.inventory.push({id:'toy-sky-cozy',slot:'toy',color:'sky',tier:'cozy'});equipDecoration(w,'toy-sky-cozy');
 expect(inviteHomeCompanion(w,a.id,b.id,economyToken(w),'toy:toy-sky-cozy').topic).toBe('play');
 const e=w.events.at(-1);expect(e.result).toBe('たんけん／そっと見ていた');equipDecoration(w,'toy-mint-cozy');validateWorld(w);
 const key='buncho-ureshi-studio-v1',draft=makeStudioTemplate(0);draft.title='前の作品';
 const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 await page.setViewportSize({width:320,height:568});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 await page.goto('');await saved(page,w);await page.evaluate(({key,draft})=>localStorage.setItem(key,JSON.stringify(draft)),{key,draft});
 await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();
 const before=await saved(page);await menu(page,'diary');
 const button=page.locator('.diary-paper-play [data-game-event-art="'+e.id+'"]');await expect(button.locator('..')).toContainText('木のはしご');await tappable(button);await button.click();
 await expect(page).toHaveURL(/\/studio\/$/);await expect(page.locator('[data-studio="incoming-card"]')).toBeVisible();expect(await read()).toEqual(draft);
 await page.locator('[data-action="use-card"]').click();const art=await read();
 expect(art.title).toBe('木のはしごで遊んだ日');expect(art.items.filter(x=>x.kind==='bird').map(x=>[x.birdName,x.birdColor,x.birdStage])).toEqual([a,b].map(x=>[x.name,x.color,x.stage]));
 expect(art.items.filter(x=>x.kind==='text').map(x=>x.text)).toEqual(expect.arrayContaining(['たんけん','そっと見ていた']));
 const motif=art.items.find(x=>x.kind==='ribbon');expect(motif).toBeTruthy();
 await page.locator('[data-studio="layers"]').selectOption(motif.id);
 await page.locator('[data-action="delete"]').click();const edited=await read();expect(edited.items.some(x=>x.id===motif.id)).toBe(false);
 await page.locator('[data-action="undo"]').click();expect(await read()).toEqual(art);
 await page.locator('[data-action="redo"]').click();expect(await read()).toEqual(edited);
 await page.reload();await expect(page.locator('[data-studio="canvas"]')).toBeVisible();expect(await read()).toEqual(edited);
 await page.locator('[data-action="export"]').click();await expect(page.locator('[data-studio="export-preview"]')).toBeVisible({timeout:20000});await expect.poll(()=>page.locator('[data-studio="export-preview"]').evaluate(el=>el.naturalWidth)).toBe(1400);
 expect(await saved(page)).toEqual(before);
});
