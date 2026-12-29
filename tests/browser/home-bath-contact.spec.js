import {test,expect} from '@playwright/test';
import {createWorld,advanceTicks,fieldBirds,validateWorld} from '../../src/engine.js';
const now=Date.UTC(2026,11,17,1);
test.use({hasTouch:true});
async function record(page,w){return page.evaluate(value=>new Promise((resolve,reject)=>{const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('world',value?'readwrite':'readonly'),s=t.objectStore('world'),r=value?s.put(value,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=()=>reject(t.error)};}),w)}
for (const [seed,tick] of [[1,0],[1,2],[1,6],[1,30],[14,57],[4401,84],[11,117]]) for(const [width,height] of [[320,501],[320,568],[390,550],[390,844],[430,650],[844,390],[1440,900]]) test(`stable room ${seed}/${tick} ${width}x${height}`,async({page},info)=>{
 const w=createWorld(now,seed);advanceTicks(w,tick);w.paused=true;w.lastUpdated=now;w.settings.motion=false;w.settings.careSound=false;validateWorld(w);
 const active=fieldBirds(w), ids=active.filter(b=>b.action.kind==='bath').map(b=>b.id);
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},now);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();
 await expect(page.locator('.furnishing-bath')).toBeVisible();
 for(const font of [16,32]){
  await page.evaluate(font=>{document.documentElement.style.fontSize=font+'px';dispatchEvent(new Event('resize'));},font);
  for(const open of [false,true]){
   const t=page.locator('.game-scene-controls-toggle');
   if((await t.getAttribute('aria-expanded')==='true')!==open)await t.click();
   await expect(t).toHaveAttribute('aria-expanded',String(open));
   const photo=page.locator('.game-room[data-field=home] .furnishing-bath image[data-photo-image]');
   if(await photo.count())await expect(photo).toHaveAttribute('data-photo-image','ready');
   await expect.poll(()=>page.evaluate(async({all,ids})=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const vis=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
    const r=document.querySelector('.game-room[data-field="home"]');
    if(!r)return ['room missing'];
    const actors=[...r.querySelectorAll('button[data-game-scene-select]')].filter(vis),compact=r.dataset.compact==='true';
    const failure=[],expected=compact?1:all.length;
    if(actors.length!==expected)failure.push('actors '+actors.length+' != '+expected);
    for(const e of actors){
     const label=e.querySelector('.game-home-role'),l=label?.getBoundingClientRect();
     if(l&&!(l.width&&l.height&&l.left>=0&&l.right<=innerWidth+1&&l.top>=0&&l.bottom<=innerHeight+1))failure.push('label clipped '+e.dataset.birdId);
     const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
     if(b.width<44||b.height<44||b.left<0||b.top<0||b.right>innerWidth+1||b.bottom>innerHeight+1||[[0,0],[18,0],[-18,0],[0,18],[0,-18]].some(([dx,dy])=>!e.contains(document.elementFromPoint(x+dx,y+dy))))failure.push('actor '+e.dataset.birdId);
    }
    const controls=[...document.querySelectorAll('.game-scene-controls-toggle,.game-world-exit,.game-scene-toolbar button,.game-field-nav button,.game-bottom-dock button,#game-nav-open')].filter(vis);
    for(const e of controls){const b=e.getBoundingClientRect();if(b.width<44||b.height<44||b.left<0||b.top<0||b.right>innerWidth+1||b.bottom>innerHeight+1||!e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))failure.push('control '+(e.id||e.dataset.gamePanel||e.textContent));}
    if(document.body.dataset.sceneControls==='open'&&r.dataset.portraitPacking?.startsWith('rail')&&parseFloat(getComputedStyle(document.documentElement).fontSize)>16){
     const sides=[...document.querySelectorAll('.game-scene-controls-toggle,.game-main>.game-heading button')].filter(vis);
     const covers=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
     if(sides.length!==2)failure.push('rail side count '+sides.length);
     for(const e of sides){
      const b=e.getBoundingClientRect();
      if(b.width<44||b.height<44||b.left<0||b.top<0||b.right>innerWidth+1||b.bottom>innerHeight+1||!e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))failure.push('rail side target '+e.textContent);
      if(actors.flatMap(a=>[a,a.querySelector('.game-home-role')]).filter(Boolean).some(a=>covers(b,a.getBoundingClientRect())))failure.push('rail side covers bird or name '+e.textContent);
     }
    }
    if(ids.length){
     const notices=[...document.querySelectorAll('.game-main > :is(.game-auto-gift,[data-adoption-open],.game-welcome,.game-scene-caption)')].filter(vis);
     const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
     for(const e of actors.filter(e=>ids.includes(e.dataset.birdId))){
      const label=e.querySelector('.game-home-role'),l=label?.getBoundingClientRect();
      const others=actors.filter(o=>o!==e).flatMap(o=>[o,o.querySelector('.game-home-role')]).filter(Boolean);
      if(l&&[...controls,...notices,...others].some(o=>overlap(l,o.getBoundingClientRect())))failure.push('bath label covered '+e.dataset.birdId);
     }
    }
    if(!compact&&ids.length){
     const bowl=[...r.querySelectorAll('.furnishing-bath .game-home-water')].find(e=>e.getBoundingClientRect().width>0&&e.closest('[data-photo-fallback]')?.getAttribute('display')!=='none'&&e.closest('[data-photo-active]')?.getAttribute('display')!=='none')||r.querySelector('.furnishing-bath'),b=bowl.getBoundingClientRect(),cx=b.x+b.width*.5,cy=b.y+b.height*.5;
     const bath=actors.filter(e=>ids.includes(e.dataset.birdId)).map(e=>{const p=e.getBoundingClientRect();return Math.hypot(p.x+p.width*.54-cx,p.y+p.height*.975-cy)/innerWidth;});
     if(bath.length!==ids.length||Math.min(...bath)>.12||actors.filter(e=>ids.includes(e.dataset.birdId)).some(e=>Number(e.dataset.tallAnchor.split('-').at(-1))<8))failure.push('bath contact '+bath);
    }
    return failure;
   },{all:active.map(b=>b.id),ids}),{timeout:4000}).toEqual([]);
   if([320,390].includes(width)&&font===16&&open)await page.screenshot({path:info.outputPath('bath-open.png'),animations:'disabled'});
  }
 }
 const visibleBath=page.locator('.game-room[data-field=home] button[data-game-scene-select][data-action=bath]').first();
 if(await visibleBath.isVisible()){
  const id=await visibleBath.getAttribute('data-bird-id');
  await visibleBath.tap();await expect(page.locator('#game-sheet-title')).toHaveText(active.find(b=>b.id===id).name);
 }
 // The pose is only a render: all identity, diary, wallet, clock, random
 // state and every other field stay identical through resize/open/close.
 expect(await record(page)).toEqual(w);
});
