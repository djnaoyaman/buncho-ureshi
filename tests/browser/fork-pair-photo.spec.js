import {test,expect} from '@playwright/test';
import {createWorld,createBird,validateWorld,bumpRevision} from '../../src/engine.js';
const now=Date.parse('2026-11-04T12:00:00+09:00');
async function record(page,world){return page.evaluate(world=>new Promise((resolve,reject)=>{const open=indexedDB.open('buncho-ureshi-garden-v1',1);open.onupgradeneeded=()=>open.result.createObjectStore('world');open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result,tx=db.transaction('world',world?'readwrite':'readonly'),r=world?tx.objectStore('world').put(world,'current'):tx.objectStore('world').get('current');tx.oncomplete=()=>{db.close();resolve(r.result)};tx.onerror=()=>reject(tx.error)}}),world);}
async function start(page,size,w){await page.setViewportSize(size);await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},now);await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');}
async function sceneControls(page,open){
 const state=open?'open':'closed';if(await page.locator('body').getAttribute('data-scene-controls')!==state)await page.locator('.game-scene-controls-toggle').click();
 await expect(page.locator('body')).toHaveAttribute('data-scene-controls',state);
}
async function openHomeBird(page,birdId){
 const actor=page.locator(`.game-room-bird[data-bird-id="${birdId}"]`);
 // Short screens render only the selected native bird. Reach visitors with the
 // visible carousel rather than clicking a hidden node or invoking an action.
 if(!await actor.count()){
  await sceneControls(page,true);const face=page.locator('.game-bird-carousel-face');
  const count=(await record(page)).birds.filter(b=>b.home!=='departed').length;
  for(let i=0;i<count&&await face.getAttribute('data-bird-id')!==birdId;i++)await page.locator('.game-bird-carousel [data-bird-step="1"]').click();
  await expect(face).toHaveAttribute('data-bird-id',birdId);
 }
 await sceneControls(page,false);await expect(actor).toBeVisible();await actor.click();
 await expect(page.locator('.game-bird-sheet')).toBeVisible();return page.locator('.game-bird-sheet');
}
const seat=(page,key)=>page.locator('[data-seat-action="'+key+'"]');
async function seatAlbum(page){
 await sceneControls(page,true);
 await page.locator('.game-bottom-dock [data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel=roster]').click();
 await page.locator('.game-roster-card[data-game-select=b1]').click();
 await page.locator('.game-profile-actions [data-diary-bird=b1]').click();
 await page.locator('[data-branch-photo=open]').click();
 await expect(page.locator('[data-branch-photo=close]')).toBeVisible();
}

function forkSeed(hostExplorer,guestExplorer){
 const w=createWorld(now);w.paused=true;w.settings.motion=false;w.settings.careSound=false;
 const host=w.birds[0],guest=createBird(w,{home:'visitor',name:'さくら',color:'sakura'});
 for(const [b,explorer] of [[host,hostExplorer],[guest,guestExplorer]]){
   b.preference=explorer?'探検':'静かな枝';
   b.personality={caution:explorer?20:90,curiosity:65,sociability:72};
   b.needs.energy=80;b.needs.food=80;
 }
 const id='perch-rose-cozy';if(!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot:'perch',color:'rose',tier:'cozy'});
 w.decor.equipped.perch=id;
 validateWorld(w);return w;
}
const frame=page=>page.locator('[data-seat-frame]');
const bird=(page,id)=>frame(page).locator('[data-seat-bird='+id+']');
async function spots(page,host,guest){
 await expect(bird(page,'b1')).toHaveAttribute('data-seat-spot',host);
 await expect(bird(page,'b2')).toHaveAttribute('data-seat-spot',guest);
 const data=await frame(page).evaluate(el=>{
  const f=el.getBoundingClientRect(),nodes=[...el.querySelectorAll('[data-seat-bird]')],r=nodes.map(n=>n.getBoundingClientRect());
  return {points:r.map(b=>[(b.left+b.width*.5-f.left)/f.width*200,(b.top+b.height*.975-f.top)/f.height*150]),overlap:Math.max(0,Math.min(r[0].right,r[1].right)-Math.max(r[0].left,r[1].left))*Math.max(0,Math.min(r[0].bottom,r[1].bottom)-Math.max(r[0].top,r[1].top))};
 });
 for(const [idx,spot] of [host,guest].entries()){
  const intended={upperLeft:[48,84],upperRight:[104,84],lower:[137,131]}[spot];
  expect(data.points[idx][0]).toBeCloseTo(intended[0],0);
  expect(data.points[idx][1]).toBeCloseTo(intended[1],0);
 }
 expect(data.overlap).toBeLessThanOrEqual(1);
}
async function openPair(page){const sheet=await openHomeBird(page,'b2');await seat(page,'open').click();return sheet;}
async function readyFrame(page){
 await expect(frame(page).locator('image[data-photo-image]')).toHaveAttribute('data-photo-image','ready');
}
for(const [width,height,h,g,hostSpot,guestSpot] of [[320,568,false,true,'upperLeft','lower'],[390,844,true,false,'lower','upperLeft'],[390,844,true,true,'upperLeft','lower'],[320,568,false,false,'upperLeft','upperRight']]){
 test('fork pair '+width+' '+h+' '+g+' chooses independently and recalls first photo',async({page},info)=>{
  const w=forkSeed(h,g);await start(page,{width,height},w);const sheet=await openPair(page);
  await readyFrame(page);await spots(page,'upperLeft','upperRight');
  await expect(bird(page,'b1')).toHaveAttribute('data-seat-pose',h?'right':'tilt');
  await expect(bird(page,'b2')).toHaveAttribute('data-seat-pose',g?'left':'tilt');
  await seat(page,'watch').click();await readyFrame(page);await spots(page,hostSpot,guestSpot);
  await expect(bird(page,'b1')).toHaveAttribute('data-seat-pose',hostSpot==='lower'?'tilt':h?'right':'preen');
  await expect(bird(page,'b2')).toHaveAttribute('data-seat-pose',guestSpot==='lower'?'tilt':g?'left':'preen');
  expect(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  for(const key of ['call','watch','keep']){
   const rect=await seat(page,key).boundingBox();expect(rect.width).toBeGreaterThanOrEqual(44);expect(rect.height).toBeGreaterThanOrEqual(44);
  }
  await frame(page).screenshot({path:info.outputPath('watch.png')});
  const html=await frame(page).innerHTML();
  await seat(page,'keep').click();await expect(sheet.locator('[data-seat-play]')).toContainText('えだの 写真に のこしたよ');
  await seat(page,'close').click();await seat(page,'open').click();await seat(page,'keep').click();await expect(sheet.locator('[data-seat-play]')).toContainText('もう あるよ');
  expect(await record(page)).toEqual(w);
  // Change preferences and furniture in a synthetic later world. The photo
  // must stay exactly the scene originally kept.
  const later=structuredClone(w);later.birds[0].preference='おしゃべり';later.birds[1].preference='おしゃべり';
  later.decor.equipped.perch=later.decor.inventory.find(i=>i.slot==='perch'&&i.id!==later.decor.equipped.perch).id;
  bumpRevision(later);validateWorld(later);await record(page,later);await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await seatAlbum(page);
  const m=page.locator('[data-seat-memory=b2]');await m.locator('summary').click();await readyFrame(page);
  expect(await frame(page).innerHTML()).toBe(html);await spots(page,hostSpot,guestSpot);
  expect(await record(page)).toEqual(later);
 });
}
test('fork pair keeps old version-four photo of same furniture in original layout',async({page})=>{
 const w=forkSeed(false,true);await start(page,{width:390,height:844},w);
 const key=b=>JSON.stringify([w.worldId,b.id,b.bornTick]),[a,b]=w.birds;
 const old={host:key(a),guest:key(b),hostStage:a.stage,guestStage:b.stage,hostColor:a.color,guestColor:b.color,perch:w.decor.equipped.perch,toy:w.decor.equipped.toy,place:'edge',tick:w.tick,finishVersion:4,pose:'right'};
 await page.evaluate(({old,key})=>new Promise((resolve,reject)=>{
  const r=indexedDB.open('buncho-room-photos-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('branch');r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{const db=r.result,tx=db.transaction('branch','readwrite');tx.objectStore('branch').add(old,key);tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>reject(tx.error);};
 }),{old,key:old.host+'/guest/'+old.guest});
 const sheet=await openPair(page);await seat(page,'watch').click();await seat(page,'keep').click();
 await expect(sheet.locator('[data-seat-play]')).toContainText('もう あるよ');await seat(page,'close').click();await page.locator('#game-sheet-close').click();
 await seatAlbum(page);await page.locator('[data-seat-memory=b2] summary').click();await expect(frame(page)).toHaveAttribute('data-seat-frame','edge');
 await expect(frame(page)).not.toHaveAttribute('data-seat-scene','fork-v1');
 await expect(bird(page,'b2')).toHaveAttribute('data-seat-pose','right');
 expect(await frame(page).locator('[data-seat-piece=toy]').count()).toBe(1);
 const recovered=await page.evaluate(key=>new Promise((resolve,reject)=>{
  const r=indexedDB.open('buncho-room-photos-v1',1);r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{const db=r.result,tx=db.transaction('branch','readonly'),q=tx.objectStore('branch').get(key);tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onabort=()=>reject(tx.error);};
 }),old.host+'/guest/'+old.guest);
 expect(recovered).toEqual(old);expect(await record(page)).toEqual(w);
});
test('fork pair respects rest and blocked photo storage with fallback picture',async({page})=>{
 const w=forkSeed(false,true);await page.route(/\/game-art\/furniture\/fork-perch-v4\.webp$/,r=>r.fulfill({status:404,body:''}));
 await start(page,{width:320,height:568},w);const sheet=await openPair(page);await seat(page,'watch').click();
 await expect(frame(page).locator('image[data-photo-image]')).toHaveAttribute('data-photo-image','failed');
 await expect(frame(page).locator('[data-photo-fallback]')).toBeVisible();await spots(page,'upperLeft','lower');
 await page.evaluate(()=>{const proto=IDBFactory.prototype,d=Object.getOwnPropertyDescriptor(proto,'open');Object.defineProperty(proto,'open',{...d,value:function(...args){if(args[0]!=='buncho-room-photos-v1')return d.value.apply(this,args);Object.defineProperty(proto,'open',d);const req={};queueMicrotask(()=>req.onblocked());return req;}});});
 await seat(page,'keep').click();await expect(sheet.locator('[data-seat-play]')).toContainText('あそびは つづけられるよ');
 await seat(page,'call').click();await spots(page,'upperLeft','upperRight');await seat(page,'keep').click();await expect(sheet.locator('[data-seat-play]')).toContainText('えだの 写真に のこしたよ');
 expect(await record(page)).toEqual(w);
 const rest=structuredClone(w);rest.birds[1].needs.energy=42;bumpRevision(rest);validateWorld(rest);await record(page,rest);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await openHomeBird(page,'b2');await expect(seat(page,'open')).toHaveCount(0);expect(await record(page)).toEqual(rest);
});
