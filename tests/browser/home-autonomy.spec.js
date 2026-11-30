import {test,expect} from '@playwright/test';
import {createBird} from '../../src/engine.js';
import {COLOR_PLAY_NOW as NOW,colorPlayWorld} from '../fixtures/color-play.js';
function gameSave(page,world){
 return page.evaluate(world=>new Promise((resolve,reject)=>{
  const request=indexedDB.open('buncho-ureshi-garden-v1',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('world');
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{const db=request.result,t=db.transaction('world',world?'readwrite':'readonly');
   const table=t.objectStore('world'),q=world?table.put(world,'current'):table.get('current');
   t.oncomplete=()=>{db.close();resolve(q.result);};t.onerror=()=>reject(t.error);
  };
 }),world);
}
for(const width of [320,390,430])test(`a home bird moves and remains selectable at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:width===320?667:844});
 await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));},NOW);
 await page.goto('');
 const world=colorPlayWorld();world.paused=false;world.settings.motion=true;
 world.birds[0].needs.energy=80;world.birds[0].action.kind='rest';world.birds[0].action.target=null;
 await gameSave(page,world);await page.goto('game/');
 const room=page.locator('.game-room[data-field=home]'),bird=room.locator('button[data-bird-id=b1]');
 await expect(room).toBeVisible();await expect(bird).toBeVisible();
 const before=await gameSave(page);
 await expect.poll(()=>bird.evaluate(b=>b.dataset.homeAutonomy||'still'),{timeout:12000}).not.toBe('still');
 await expect.poll(()=>bird.evaluate(b=>parseFloat(b.style.translate)||0),{timeout:12000}).not.toBe(0);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(bird).not.toHaveAttribute('data-home-autonomy',/./);
 const stopped=await bird.boundingBox();await page.waitForTimeout(1000);expect(await bird.boundingBox()).toEqual(stopped);
 expect(await gameSave(page)).toEqual(before);
 await bird.click();await expect(page.locator('.game-bird-sheet')).toHaveJSProperty('open',true);
});

test('an adult actually opens wings, lands and preserves the save',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));},NOW);
 await page.goto('');
 const world=colorPlayWorld();world.paused=false;world.settings.motion=true;
 const birdState=world.birds[0];birdState.action.kind='rest';birdState.action.target=null;
 await gameSave(page,world);
 await page.addInitScript(()=>{
  window.homeObserved={flight:false,feet:false};
  const observer=new MutationObserver(()=>{const bird=document.querySelector('button[data-home-autonomy=flight]');
   if(bird?.querySelector('[data-terrain-flight-active]'))window.homeObserved.flight=true;
   if(window.homeObserved.flight&&!bird&&document.querySelector('.game-room[data-field=home] button[data-bird-id=b1]')?.style.translate)window.homeObserved.feet=true;
  });
  addEventListener('DOMContentLoaded',()=>observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-home-autonomy','data-terrain-flight-active']}));
 });
 await page.goto('game/');
 const bird=page.locator('.game-room[data-field=home] button[data-bird-id=b1]');
 await expect(bird).toBeVisible();
 const before=await gameSave(page);
 await expect.poll(()=>page.evaluate(()=>window.homeObserved),{timeout:24000}).toEqual({flight:true,feet:true});
 expect(await gameSave(page)).toEqual(before);
 const flying=await bird.evaluate(b=>new Promise((resolve,reject)=>{
  const started=performance.now();
  const sample=()=>{if(b.dataset.homeAutonomy==='flight'&&b.querySelector('[data-terrain-flight-active]')){
    const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    if(document.elementFromPoint(x,y)?.closest('button')===b)return resolve({x,y});
   }
   if(performance.now()-started>22000)return reject(new Error('tappable airborne bird not observed'));
   requestAnimationFrame(sample);
  };sample();
 }));
 await page.mouse.move(flying.x,flying.y);await page.mouse.down();
 await page.waitForTimeout(260);
 await page.mouse.up();
 await expect(page.locator('.game-bird-sheet')).toHaveJSProperty('open',true);
});
test('multiple birds keep independent actions and native selection',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));},NOW);
 await page.goto('');
 const world=colorPlayWorld();world.paused=false;world.settings.motion=true;
 for(const [name,color] of [['こはな','sakura'],['つむぎ','silver'],['きなこ','cinnamon']])createBird(world,{home:'resident',name,color,stage:'adult'});
 for(const b of world.birds){b.action.kind='rest';b.action.target=null;}
 await gameSave(page,world);
 await page.addInitScript(()=>{
  window.homeActors={ids:[],concurrent:false};
  const observer=new MutationObserver(mutations=>{
   const active=document.querySelectorAll('.game-room[data-field=home] [data-home-autonomy]');
   if(active.length>1)window.homeActors.concurrent=true;
   for(const record of mutations){const el=record.target,id=el.dataset?.birdId;if(id&&el.dataset.homeAutonomy&&!window.homeActors.ids.includes(id))window.homeActors.ids.push(id);}
  });
  addEventListener('DOMContentLoaded',()=>observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-home-autonomy']}));
 });
 await page.goto('game/');
 const birds=page.locator('.game-room[data-field=home] button[data-game-scene-select]');
 await expect(birds).toHaveCount(4);
 const before=await gameSave(page);
 await expect.poll(()=>page.evaluate(()=>window.homeActors.ids.length),{timeout:19000}).toBeGreaterThan(1);
 expect(await page.evaluate(()=>window.homeActors.concurrent)).toBe(false);
 expect(await gameSave(page)).toEqual(before);
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const bird of await birds.all())await bird.click({trial:true});
});
