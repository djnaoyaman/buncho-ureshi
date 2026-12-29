import {test,expect} from '@playwright/test';
import {createWorld,bumpRevision,validateWorld} from '../../src/engine.js';
const NOW=Date.UTC(2026,11,18);
test.use({hasTouch:true,isMobile:true,deviceScaleFactor:1});
async function record(page,w){return page.evaluate(w=>new Promise((resolve,reject)=>{
 const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('world');req.onerror=()=>reject(req.error);
 req.onsuccess=()=>{const db=req.result,tx=db.transaction('world',w?'readwrite':'readonly'),store=tx.objectStore('world'),op=w?store.put(w,'current'):store.get('current');tx.oncomplete=()=>{db.close();resolve(op.result)};tx.onerror=()=>reject(tx.error)};
}),w);}
const id='toy-rose-cozy';
async function start(page,width,height,kind,owned=false){
 await page.setViewportSize({width,height});
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 const w=createWorld(NOW);w.paused=true;w.settings.motion=false;
 const b=w.birds[0];b.preference=kind==='quiet'?'静かな枝':kind==='chat'?'おしゃべり':'探検';b.personality={caution:kind==='quiet'?91:20,curiosity:75,sociability:kind==='chat'?91:65};b.needs.energy=kind==='rest'?42:80;
 if(owned){w.decor.inventory.push({id,slot:'toy',color:'rose',tier:'cozy'});w.decor.equipped.toy=id;bumpRevision(w)}
 validateWorld(w);await page.goto('');await record(page,w);await page.goto('game/',{waitUntil:'domcontentloaded'});await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 return record(page);
}
async function decor(page){
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
}
async function imageState(img,mode){
 await expect(img).toHaveAttribute('data-photo-image',mode);await expect(img).toHaveAttribute('visibility',mode==='ready'?'visible':'hidden');
 await expect(img.locator('..').locator('[data-photo-fallback]')).toHaveAttribute('display',mode==='ready'?'none':'inline');
}
for(const [width,height,kind,failed] of [[320,568,'quiet',false],[390,844,'curious',false],[390,844,'chat',true]]){
 test('ring play matches actual bird response '+kind+' '+width,async({page},info)=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  if(failed)await page.route(/\/game-art\/furniture\/rings?-.*-v5\.webp$/,route=>route.fulfill({status:404,body:'not found'}));
  const before=await start(page,width,height,kind),key='buncho.toy-seat.v1.'+before.worldId+'.'+before.birds[0].id,old='toy-mint-cozy.0';
  await page.evaluate(({key,old})=>localStorage.setItem(key,old),{key,old});
  const trace=()=>page.evaluate(key=>localStorage.getItem(key),key);
  await decor(page);const pick=()=>page.locator('[data-room-try=rings]').tap();
  await pick();
  const frame=page.locator('[data-room-scene=rings]'),trial=page.locator('[data-ring-practice]'),spot=i=>trial.locator('[data-ring-spot="'+i+'"]');
  await expect(frame.locator('[data-room-motif=rings]')).toHaveCount(1);
  await imageState(frame.locator('image[href$="rings-mobile-v5.webp"]'),failed?'failed':'ready');
  const first=kind==='quiet'?2:kind==='chat'?1:0,target=kind==='quiet'?0:kind==='chat'?2:1,seat=kind==='quiet'?first:target;
  await expect(trial).toHaveAttribute('data-tap-seat',String(first));await expect(spot(first)).toHaveAccessibleName(/コツン/);
  for(let i=0;i<3;i++){
   await expect(spot(i)).toContainText(['あかい輪','きいろの輪','みどりの輪'][i]);
   await imageState(spot(i).locator('image'),failed?'failed':'ready');
   const rect=await spot(i).boundingBox();expect(Math.min(rect.width,rect.height)).toBeGreaterThanOrEqual(44);
  }
  await info.attach('practice',{body:await page.screenshot(),contentType:'image/png'});
  await spot(target).tap();await expect(trial).toHaveAttribute('data-tap-seat',String(seat));
  const result=await trial.locator('[role=status]').innerText();
  expect(result).toContain(kind==='quiet'?'こてん':kind==='chat'?'ぴっ':'ぴょん');
  await spot('again').tap();await expect(spot(seat)).toHaveAccessibleName(/コツン/);
  await spot(seat).tap();await expect(trial.locator('[role=status]')).toContainText(kind==='chat'?'おなじ':'もういちど');
  expect(await trace()).toBe(old);expect(await record(page)).toEqual(before);
  await page.locator('[data-room-undo]').tap();await expect(trial).toHaveCount(0);
  await pick();await expect(trial).toHaveAttribute('data-tap-seat',String(first));
  await spot(target).tap();await page.locator('[data-game-close-panel]').tap();await decor(page);await pick();
  await expect(trial).toHaveAttribute('data-tap-phase','call');await expect(trial).toHaveAttribute('data-tap-seat',String(first));
  await page.locator('[data-room-place]').tap();await expect(trial).toHaveCount(0);
  const expected=structuredClone(before);expected.decor.inventory.push({id,slot:'toy',color:'rose',tier:'cozy'});expected.decor.equipped.toy=id;bumpRevision(expected);validateWorld(expected);
  expect(await trace()).toBe(old);expect(await record(page)).toEqual(expected);
  await page.locator('[data-game-close-panel]').tap();
  await imageState(page.locator('.game-room [data-equipped-item="'+id+'"] image[href$="rings-mobile-v5.webp"]'),failed?'failed':'ready');
  await page.locator('.game-room-bird').tap();
  const actual=page.locator('[data-tap-toy="'+id+'"]');await expect(actual).toHaveAttribute('data-tap-seat',String(first));
  await actual.locator('[data-tap-spot="'+target+'"]').tap();
  await expect(actual).toHaveAttribute('data-tap-seat',String(seat));await expect(actual.locator('[role=status]')).toHaveText(result);
  expect(await trace()).toBe(id+'.'+seat);expect(await record(page)).toEqual(expected);expect(errors).toEqual([]);
 });
}
test('resting bird has no free ring turn',async({page})=>{
 const before=await start(page,390,844,'rest',true);await decor(page);await page.locator('[data-room-try=rings]').tap();
 await expect(page.locator('[data-room-play] [role=status]')).toHaveText('いまは ひとやすみ。');
 await expect(page.locator('[data-ring-practice]')).toHaveCount(0);
 await page.locator('[data-room-undo]').tap();expect(await record(page)).toEqual(before);
});
test('new ring room photo is v5; old photo keeps v4 original rings',async({page})=>{
 const before=await start(page,390,844,'curious',true),b=before.birds[0],key=JSON.stringify([before.worldId,b.id,b.bornTick]);
 const old={bird:key,stage:'juvenile',color:b.color,pose:'right',action:null,tick:before.tick,gap:null,finishVersion:4,...Object.fromEntries(['perch','toy','paper','swing'].map(s=>[s,before.decor.equipped[s]]))};
 const op=async(stage,write)=>page.evaluate(({key,old,stage,write})=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('buncho-room-photos-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('branch');req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('branch',write?'readwrite':'readonly'),store=tx.objectStore('branch'),q=write?store.add(old,key+'/'+stage):store.get(key+'/'+stage);tx.oncomplete=()=>{db.close();resolve(q.result)};tx.onerror=()=>reject(tx.error)};
 }),{key,old,stage,write});
 await op('juvenile',true);await decor(page);
 const act=k=>page.locator('[data-branch-photo='+k+']'),shot=page.locator('[data-photo-frame]');
 await act('open').tap();
 await expect(shot.locator('[data-room-motif=rings]')).toHaveCount(1);await expect(shot.locator('[data-photo-furniture=v5]')).toHaveCount(0);
 await expect(shot.locator('image[data-photo-image=pending]')).toHaveCount(0);const html=await shot.innerHTML();
 await act('now').tap();await imageState(shot.locator('image[href$="rings-mobile-v5.webp"]'),'ready');
 await act('keep').tap();await expect.poll(async()=>(await op('adult',false))?.finishVersion).toBe(6);
 await act('juvenile').tap();await expect(shot.locator('image[data-photo-image=pending]')).toHaveCount(0);expect(await shot.innerHTML()).toBe(html);
 expect(await op('juvenile',false)).toEqual(old);expect(await record(page)).toEqual(before);
});
