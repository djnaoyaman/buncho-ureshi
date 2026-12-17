import {test,expect} from '@playwright/test';
import {createWorld,createBird,renameBird,validateWorld} from '../../src/engine.js';
import {familyLayout} from '../../src/family-layout.js';
import {gameCardSeed} from '../../src/diary-paper.js';
import {makeStudioTemplate,validateStudioState} from '../../src/studio.js';

test.use({hasTouch:true});
const NOW=Date.UTC(2026,10,18,9),LONG='あいうえおかきくけこさしすせそた',KEY='buncho-ureshi-studio-v1';
const selected=page=>page.locator('.game-family-node[aria-pressed="true"]');
const book=page=>page.locator('[data-game-details="family-text"]');
const art=page=>page.getByRole('button',{name:'家族の記念カード'});
async function record(page,w){return page.evaluate(value=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);
 q.onsuccess=()=>{const db=q.result,t=db.transaction('world',value?'readwrite':'readonly'),s=t.objectStore('world'),r=value?s.put(value,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=t.onabort=()=>reject(t.error)};
}),w);}
function fixture(ancestors=false){
 const w=createWorld(NOW,2645);w.paused=true;w.settings.motion=false;w.settings.careSound=false;
 const a=w.birds[0];renameBird(w,a.id,'おもち');
 const b=createBird(w,{name:'こむぎ',sex:a.sex==='female'?'male':'female',color:'cinnamon',home:'resident'});
 const pair=(x,y)=>{x.partner=y.id;y.partner=x.id;x.pairTick=y.pairTick=0;};pair(a,b);
 let former;
 if(ancestors){
  const p=createBird(w,{name:'おばあちゃん',sex:'female',home:'departed'}),q=createBird(w,{name:'おじいちゃん',sex:'male',home:'departed'});pair(p,q);a.parents=[p.id,q.id];a.generation=1;
  former=createBird(w,{name:'そら',sex:b.sex,home:'departed'});
 }
 for(let i=0;i<4;i++)createBird(w,{name:i<2?LONG:i===2?'ひなた':'つき',color:i===0?'white':'sakura',parents:[a.id,ancestors&&i===1?former.id:b.id],generation:a.generation+1,home:i<2?'resident':'departed'});
 w.economy.gold=137;w.economy.lifetimeGold=211;
 return validateWorld(w);
}
async function start(page,{width,height,root,w}){
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');window.__familyAudioCreated=0;
 for(const key of ['AudioContext','webkitAudioContext'])if(window[key])window[key]=new Proxy(window[key],{construct(Target,args){window.__familyAudioCreated++;return Reflect.construct(Target,args);}});
 },NOW);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(root===32)await page.addStyleTag({content:'html{font-size:32px!important}'});
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 await page.locator('.game-scene-controls-toggle').tap();await page.locator('.game-bottom-dock [data-game-panel="family"]').tap();await expect(selected(page)).toHaveAttribute('data-family-focus',w.birds[0].id);
 await expect.poll(()=>record(page)).toEqual(w);
}
async function graphMatches(page,w,id){
 const g=familyLayout(w,id);
 const actual=await page.locator('.game-family-canvas').evaluate(el=>({nodes:[...el.querySelectorAll('.game-family-node')].map(b=>({id:b.dataset.familyFocus,role:b.dataset.familyRole,x:parseFloat(b.style.left)+b.offsetWidth/2,y:parseFloat(b.style.top)})),edges:[...el.querySelectorAll('svg path.family-edge-blood,svg path.family-edge-pair')].map(e=>({kind:e.getAttribute('class').replace('family-edge-',''),path:e.getAttribute('d')}))}));
 expect(actual.nodes).toEqual(g.nodes);expect(actual.edges).toEqual(g.edges);
}
async function firstView(page,root){
 await expect(page.getByRole('heading',{name:'おもちの家系図'})).toBeInViewport();
 const summary=book(page).locator('summary');await expect(summary).toBeInViewport();await expect(art(page)).toBeInViewport();
 const geo=await page.evaluate(()=>{
  const doc=document.documentElement,pan=document.querySelector('.game-family-pan'),p=pan.getBoundingClientRect(),canvas=pan.querySelector('.game-family-canvas'),focus=canvas.querySelector('.is-focus'),portrait=focus.querySelector('.game-mini-bird'),name=focus.querySelector('strong');
  const rect=e=>e.getBoundingClientRect().toJSON();
  const controls=[document.querySelector('[data-game-details="family-text"] summary'),document.querySelector('.game-family-card-action button')].map(el=>{const r=rect(el),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2),range=document.createRange();range.selectNodeContents(el);return {r,hit:hit===el||el.contains(hit),lines:[...range.getClientRects()].filter(x=>x.width>0).length}});
  const cards=[...canvas.querySelectorAll('.game-family-node')].map(el=>{const r=rect(el);return {r,parts:[...el.querySelectorAll('.game-mini-bird,strong,small')].map(rect)}});
  return {width:innerWidth,height:innerHeight,docWidth:doc.scrollWidth,pan:p.toJSON(),overflow:pan.scrollWidth>pan.clientWidth+1,scale:Number(canvas.dataset.familyScale),name:rect(name),portrait:rect(portrait),font:parseFloat(getComputedStyle(name).fontSize),controls,cards};
 });
 expect(geo.docWidth).toBeLessThanOrEqual(geo.width+1);
 expect(geo.overflow).toBe(true);await expect(page.locator('[data-family-pan-hint]')).toBeVisible();
 expect(geo.font*geo.scale).toBeGreaterThanOrEqual(root);
 for(const r of [geo.name,geo.portrait]){
  expect(r.top).toBeGreaterThanOrEqual(0);expect(r.bottom).toBeLessThanOrEqual(geo.height-4);
  expect(r.left).toBeGreaterThanOrEqual(geo.pan.left-1);expect(r.right).toBeLessThanOrEqual(geo.pan.right+1);
 }
 for(const {r,hit,lines} of geo.controls){
  expect(hit).toBe(true);expect(r.width).toBeGreaterThanOrEqual(44);expect(r.height).toBeGreaterThanOrEqual(44);expect(r.top).toBeGreaterThanOrEqual(0);expect(r.bottom).toBeLessThanOrEqual(geo.height);expect(lines).toBe(1);
 }
 for(const {r,parts} of geo.cards)for(const p of parts){
  expect(p.left).toBeGreaterThanOrEqual(r.left-1);expect(p.right).toBeLessThanOrEqual(r.right+1);expect(p.top).toBeGreaterThanOrEqual(r.top-1);expect(p.bottom).toBeLessThanOrEqual(r.bottom+1);
 }
}
for(const [width,height,root] of [[320,568,16],[390,844,16],[320,568,32],[390,844,32]])test(`first family portrait, readable graph and reachable actions ${width}x${height} text ${root}`,async({page},info)=>{
 const w=fixture();await start(page,{width,height,root,w});await firstView(page,root);await graphMatches(page,w,w.birds[0].id);
 await expect(page.locator('.game-family-node strong').filter({hasText:LONG})).toHaveCount(2);
 await info.attach('family-first-view',{body:await page.screenshot(),contentType:'image/png'});
 await book(page).locator('summary').tap();await expect(book(page)).toHaveAttribute('open','');
 const other=w.birds[1];await book(page).locator(`[data-family-focus="${other.id}"]`).tap();await expect(selected(page)).toHaveAttribute('data-family-focus',other.id);await expect(book(page)).not.toHaveAttribute('open','');await expect(art(page)).toHaveAttribute('data-game-art',other.id);
 await graphMatches(page,w,other.id);expect(await record(page)).toEqual(w);expect(await page.evaluate(()=>window.__familyAudioCreated)).toBe(0);
});

test('expanded family roster distinguishes same names, exact parents and artwork by individual ID',async({page},info)=>{
 const w=fixture(true);await start(page,{width:320,height:568,root:32,w});await graphMatches(page,w,w.birds[0].id);
 const former=w.birds.find(b=>b.name==='そら'),duplicates=w.birds.filter(b=>b.name===LONG);
 const seed=makeStudioTemplate(0);seed.title='前の作品';expect(validateStudioState(seed)).toBe(true);
 await page.evaluate(({key,seed})=>localStorage.setItem(key,JSON.stringify(seed)),{key:KEY,seed});
 await book(page).locator('summary').tap();await expect(book(page).locator('li')).toHaveCount(w.birds.length);
 for(const b of duplicates){const row=book(page).locator(`[data-family-focus="${b.id}"]`);await expect(row.locator('strong')).toHaveText(LONG);await expect(row).toContainText(b.parents.map(id=>w.birds.find(p=>p.id===id).name).join(' と '));}
 const chosen=duplicates.find(b=>b.parents.includes(former.id));
 await book(page).locator(`[data-family-focus="${chosen.id}"]`).focus();await page.keyboard.press('Enter');
 await expect(selected(page)).toHaveAttribute('data-family-focus',chosen.id);await expect(selected(page)).toBeFocused();await expect(book(page)).not.toHaveAttribute('open','');await graphMatches(page,w,chosen.id);
 await expect(art(page)).toHaveAttribute('data-game-art',chosen.id);
 const before=await record(page);expect(before).toEqual(w);
 await page.locator('[data-family-zoom="-1"]').tap();await expect(page.locator('.game-family-zoom output')).toHaveText('90%');
 await page.locator('[data-family-zoom="1"]').tap();await expect(page.locator('.game-family-zoom output')).toHaveText('100%');
 await page.setViewportSize({width:390,height:844});await expect(art(page)).toHaveAttribute('data-game-art',chosen.id);
 await graphMatches(page,w,chosen.id);expect(await record(page)).toEqual(before);
 await art(page).tap();await expect(page).toHaveURL(/\/studio\/$/);await expect(page.locator('[data-studio=canvas]')).toBeVisible();
 const memorial=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
 expect(memorial.title).toBe(LONG+'の家族');
 // The sibling has the same name but different color and father. Compare the
 // complete composition against the exact selected-ID seed, ignoring only new art item UUIDs.
 const withoutArtIds=state=>({...state,items:state.items.map(({id,...item})=>item)});
 expect(withoutArtIds(memorial)).toEqual(withoutArtIds(makeStudioTemplate(2,gameCardSeed(w,chosen))));
 expect(memorial.items.some(o=>o.birdName===former.name)).toBe(true);
 expect(await record(page)).toEqual(before);
 await info.attach('long-name-memorial',{body:await page.screenshot(),contentType:'image/png'});
 await page.locator('[data-action=undo]').tap();expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY)).toEqual(seed);expect(await record(page)).toEqual(before);
 expect(await page.evaluate(()=>window.__familyAudioCreated)).toBe(0);
});
