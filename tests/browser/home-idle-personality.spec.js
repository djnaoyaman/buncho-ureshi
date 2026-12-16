import {test,expect} from '@playwright/test';
import {createBird,validateWorld} from '../../src/engine.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';
const record=(page,world)=>page.evaluate(world=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('world',world?'readwrite':'readonly'),s=t.objectStore('world'),r=world?s.put(world,'current'):s.get('current');t.oncomplete=()=>{resolve(r.result);db.close();};t.onerror=t.onabort=()=>reject(t.error);};
}),world);
test('three named birds show their own calm native gestures with no change to the saved world',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
  window.idlePoses={};
  const collect=()=>{
   if(document.body?.dataset.gameIntro!=='done')return;
   for(const node of document.querySelectorAll('.game-room[data-field=home] button[data-bird-id]')){
    if(node.dataset.homeAutonomy||node.dataset.action!=='rest')continue;
    const p=node.querySelector('.game-sprite')?.dataset.pose;
    if(p)(window.idlePoses[node.dataset.birdId]??=[]).includes(p)||window.idlePoses[node.dataset.birdId].push(p);
   }
  };
  addEventListener('DOMContentLoaded',()=>{
   new MutationObserver(collect).observe(document.body,{attributes:true,childList:true,subtree:true,attributeFilter:['data-pose','data-home-autonomy','data-game-intro']});
  });
 },NOW);
 await page.goto('');const world=colorPlayWorld();world.paused=false;world.settings.motion=true;
 const curious=world.birds[0],cautious=createBird(world,{home:'resident',name:'すず',stage:'adult',color:'white'}),social=createBird(world,{home:'resident',name:'ことり',stage:'adult',color:'white'});
 curious.personality={curiosity:85,sociability:40,caution:20};
 cautious.personality={curiosity:30,sociability:40,caution:85};
 social.personality={curiosity:30,sociability:85,caution:20};
 for(const b of [curious,cautious,social]){Object.assign(b.needs,{energy:90,food:90});Object.assign(b.action,{kind:'rest',target:null});}
 validateWorld(world);await record(page,world);
 await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const birds=page.locator('.game-room[data-field=home] button[data-bird-id]');
 await expect(birds).toHaveCount(3);const before=await record(page);
 for(const b of [curious,cautious,social])await expect(page.locator('.game-room[data-field=home] button[data-bird-id="'+b.id+'"]')).toHaveAttribute('aria-label',new RegExp(b.name));
 await expect.poll(async()=>page.evaluate(([a,b,c])=>{
  const [x,y,z]=[a,b,c].map(id=>window.idlePoses[id]||[]);
  return {curious:x.includes('tilt')&&x.includes('rest'),cautious:y.includes('preen')&&y.includes('rest'),social:(z.includes('left')||z.includes('right'))&&z.includes('rest')};
 },[curious.id,cautious.id,social.id]),{timeout:22000}).toEqual({curious:true,cautious:true,social:true});
 const seen=await page.evaluate(()=>window.idlePoses);
 expect(seen[cautious.id]).not.toContain('tilt');expect(seen[social.id]).not.toContain('tilt');
 expect(await record(page)).toEqual(before);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(page.locator('.game-room')).toHaveAttribute('data-atmosphere-motion','false');
 await expect(page.locator('[data-home-autonomy]')).toHaveCount(0);
 const snapshot=()=>birds.evaluateAll(nodes=>nodes.map(node=>({id:node.dataset.birdId,pose:node.querySelector('.game-sprite').dataset.pose,rect:node.getBoundingClientRect().toJSON()})));
 const still=await snapshot();await page.waitForTimeout(2400);expect(await snapshot()).toEqual(still);
 expect(await record(page)).toEqual(before);
 await page.locator('.game-room[data-field=home] [data-bird-id="'+social.id+'"]').click();
 await expect(page.locator('.game-bird-sheet')).toHaveJSProperty('open',true);
 await expect(page.locator('#game-sheet-title')).toContainText(social.name);
});

test('a sociable bird alone at home grooms without inventing a partner or changing its save',async({page})=>{
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
  window.soloIdle=[];
  addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{
   if(document.body?.dataset.gameIntro!=='done')return;
   const bird=document.querySelector('.game-room[data-field=home] button[data-bird-id]');
   if(!bird||bird.dataset.homeAutonomy||bird.dataset.action!=='rest')return;
   const p=bird.querySelector('.game-sprite')?.dataset.pose;
   if(p&&!window.soloIdle.includes(p))window.soloIdle.push(p);
  }).observe(document.body,{attributes:true,childList:true,subtree:true,attributeFilter:['data-pose','data-home-autonomy','data-game-intro']}));
 },NOW);
 await page.goto('');
 const w=colorPlayWorld(),bird=w.birds[0];expect(w.birds).toHaveLength(1);
 bird.personality={curiosity:30,sociability:85,caution:20};
 Object.assign(bird.needs,{food:90,energy:90});Object.assign(bird.action,{kind:'rest',target:null});w.paused=false;w.settings.motion=true;
 await record(page,validateWorld(w));await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const before=await record(page);
 await expect.poll(()=>page.evaluate(()=>[...window.soloIdle].sort()),{timeout:22000}).toEqual(['preen','rest']);
 expect(await record(page)).toEqual(before);
});
