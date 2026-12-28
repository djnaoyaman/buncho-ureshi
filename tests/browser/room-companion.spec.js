import {test,expect} from '@playwright/test';
import {createWorld,bumpRevision,validateWorld} from '../../src/engine.js';
const NOW=Date.UTC(2026,11,18,0);
test.use({hasTouch:true,isMobile:true,deviceScaleFactor:1});
async function record(page,world){return page.evaluate(w=>new Promise((resolve,reject)=>{
 const open=indexedDB.open('buncho-ureshi-garden-v1',1);
 open.onupgradeneeded=()=>open.result.createObjectStore('world');open.onerror=()=>reject(open.error);
 open.onsuccess=()=>{const db=open.result,tx=db.transaction('world',w?'readwrite':'readonly'),q=w?tx.objectStore('world').put(w,'current'):tx.objectStore('world').get('current');tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=()=>reject(tx.error);};
}),world);}
async function openRoom(page,width,height,quiet=false,energy=80){
 await page.setViewportSize({width,height});
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 const w=createWorld(NOW);w.paused=true;w.settings.motion=false;
 const bird=w.birds[0];bird.needs.energy=energy;bird.preference='探検';
 bird.personality={curiosity:75,sociability:65,caution:quiet?91:20};
 validateWorld(w);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
 const before=await record(page);expect(before.economy.gold).toBe(0);
 return before;
}
function furnished(before,...ids){
 const w=structuredClone(before);
 for(const id of ids){
  const [slot,color,tier]=id.split('-');
  if(!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot,color,tier});
  w.decor.equipped[slot]=id;
 }
 bumpRevision(w);validateWorld(w);return w;
}
for(const [width,height,quiet] of [[320,568,true],[390,844,false]])test('free room choices, personality and exact save at '+width,async({page},info)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const before=await openRoom(page,width,height,quiet);
 const pick=k=>page.locator('[data-room-try='+k+']').tap(),place=page.locator('[data-room-place]');
 await pick('branch');
 await expect(page.locator('[data-room-pose]')).toHaveAttribute('data-room-pose',quiet?'preen':'right');
 await expect(place).toBeInViewport({ratio:.95});
 await pick('leaf');await pick('bell');await expect(place).toBeDisabled();
 await pick('shelf');await pick('dusk');
 await expect(page.locator('[data-room-scene] [data-room-print=dusk]')).toHaveCount(1);
 await page.locator('[data-room-undo]').tap();
 await expect(page.locator('[data-room-scene]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 await pick('leaf');await pick('both');await pick('sun');
 await expect(page.locator('[data-room-play] [role=status]')).toHaveText(quiet?'ぺたん。ここで まんまる。':'木のはの そばへ ぴょん！');
 await expect(page.locator('[data-room-pose]')).toHaveAttribute('data-room-pose',quiet?'rest':'tilt');
 expect(await record(page)).toEqual(before);
 await info.attach('try-both',{body:await page.screenshot(),contentType:'image/png'});
 const expected=furnished(before,'perch-lavender-cozy','toy-peach-cozy','paper-peach-cozy');
 await place.evaluate(el=>{el.click();el.click();});
 await expect.poll(()=>record(page)).toEqual(expected);
 await expect(place).toHaveCount(0);
 await pick('branch');await page.locator('[data-game-close-panel]').tap();
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(page.locator('.game-room [data-equipped-item="paper-peach-cozy"] [data-room-print=sun]')).toHaveCount(1);
 expect(await record(page)).toEqual(expected);expect(errors).toEqual([]);
});
test('a concurrent change to the perch cancels the whole set',async({page})=>{
 const before=await openRoom(page,390,844);
 await page.locator('[data-room-try=branch]').tap();await page.locator('[data-room-try=both]').tap();
 const other=furnished(before,'perch-rose-cozy');await record(page,other);
 await page.locator('[data-room-place]').tap();
 await expect(page.locator('.game-overlay-message')).toContainText('もう一度');
 expect(await record(page)).toEqual(other);
});
test('a sleepy bird rests and a free floor can be chosen on its own from the shop',async({page})=>{
 const before=await openRoom(page,390,844,false,45);
 await page.locator('[data-room-try=branch]').tap();
 await expect(page.locator('[data-room-play] [role=status]')).toHaveText('いまは ひとやすみ。');
 await page.locator('[data-decor-filter=all]').tap();
 await page.locator('[data-decor-slot=paper]').tap();
 await page.locator('[data-decor-preview=paper-lavender-cozy]').tap();
 await expect(page.locator('[data-gold-buy]')).toHaveCount(0);
 await page.locator('[data-room-try=dusk]').tap();
 await expect(page.locator('[data-room-scene=floor] [data-room-print=dusk]')).toHaveCount(1);
 expect(await record(page)).toEqual(before);
 await page.locator('[data-room-place]').tap();
 await expect.poll(()=>record(page)).toEqual(furnished(before,'paper-lavender-cozy'));
});
