import {createLegacyEdWorld as createWorld} from '../fixtures/legacy-ed-world.js';
import assert from 'node:assert/strict';
import {test,expect} from '@playwright/test';
import {createBird,validateWorld,serializeWorld,parseSave,economyToken,travelTo} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {guestToken,commitGuestChoice} from '../../src/guest-journey.js';
import {GUEST_HOMES} from '../../src/guest-friend-story-data.js';
import {guestGardenDiaryRows} from '../../src/guest-garden-recall.js';

const NOW=Date.UTC(2026,11,30);
test.use({actionTimeout:12000,hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce'});
const clone=w=>parseSave(serializeWorld(w));
const ui=(panel,selected)=>({panel,selected,view:11,now:NOW,busy:false,pendingReturn:false,crowPending:false});
function step(w,id,key,panel,action,extra={}){
  const context=ui(panel,id);
  const token=guestToken(w,context,{dataset:{guestKey:key,guestAction:action,...extra}});
  const result=commitGuestChoice(w,token,context);
  assert.ok(result,[id,key,panel,action].join('/'));
  return clone(result.world);
}
// Exact native garden route used by ordinary guest-friend approach/selection.
function nativeArrival(w,id,key){
  const next={...w,encounters:structuredClone(w.encounters)};
  assert.equal(encounterSystem.selectGarden(next,GUEST_HOMES[key].gardenId,economyToken(w)).changed,true);
  const attendees=next.encounters.gardenFriends.attendees;
  if(!attendees.includes(id))attendees.push(id);
  validateWorld(next);return clone(next);
}
function leave(w){
  travelTo(w,'home');
  assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
  return clone(w);
}
function bookmark(w,id,key,index){
  const home=GUEST_HOMES[key],cue=home.cues[index],play=home.plays.find(p=>p.id===cue.playId);
  w=step(w,id,key,'friends','meet',{guestDestination:key});
  w=step(w,id,key,'outdoors','meet',{guestCue:cue.id});
  w=step(w,id,key,'outdoors','garden-play',{guestCue:cue.id,guestChoice:'chat'});
  w=leave(w);
  w=step(w,id,key,'friends','visit',{guestDestination:key});
  w=step(w,id,key,'friend-visit','home-play',{guestPlay:play.id,guestChoice:'watch'});
  return step(w,id,key,'friend-visit','return');
}
function fixture(){
  let w=createWorld(NOW,42);
  const other=createBird(w,{home:'resident',name:'エド',sex:'female'});
  assert.equal(other.id,'b2');
  w=bookmark(w,'b1','finches',0);
  w=bookmark(w,'b1','cockatiel',0);
  w=bookmark(w,'b2','finches',1);
  w=bookmark(w,'b2','cockatiel',1);
  w.settings.careSound=false;w.settings.motion=false;
  validateWorld(w);
  return clone(w);
}
// Only a new Playwright context is seeded. add() refuses to replace any save.
// Give the read-only guard a real pre-existing backup byte sequence to protect.
async function seed(page,current){
  await page.goto('');
  await page.evaluate(w=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('buncho-ureshi-garden-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('world');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction('world','readwrite'),s=tx.objectStore('world');
      s.add(w,'current');s.add(w,'reset-backup');s.add(w,'before-file-import');
      tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>{db.close();reject(tx.error);};
    };
  }),current);
}
async function snapshot(page){
  return page.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('buncho-ureshi-garden-v1',1);
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction('world','readonly'),s=tx.objectStore('world');
      const raws=s.getAll(),keys=s.getAllKeys();
      tx.oncomplete=()=>{db.close();resolve(Object.fromEntries(keys.result.map((k,i)=>[k,raws.result[i]])));};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  }));
}
const raw=x=>JSON.stringify(x);
function backups(next,before){
  const withoutWorld=({current,...others})=>others;
  expect(raw(withoutWorld(next))).toBe(raw(withoutWorld(before)));
}
async function init(page,width,height,w){
  await page.setViewportSize({width,height});
  await page.addInitScript(now=>{
    Date.now=()=>now;Math.random=()=>.99;
    localStorage.setItem('buncho.music.v1','{"enabled":false}');
    localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
    const io={reads:0,writes:[]};window.__recallIO=io;
    // Do not suppress or replace real IDB transactions, clocks or polling.
    for(const method of ['get','put','add','delete','clear']){
      const native=IDBObjectStore.prototype[method];
      IDBObjectStore.prototype[method]=function(...args){
        if(this.name==='world'){
          if(method==='get')io.reads++;else io.writes.push([method,method==='put'||method==='add'?args[1]:args[0]]);
        }
        return native.apply(this,args);
      };
    }
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){if(String(key).startsWith('buncho-ureshi-world-v1'))io.writes.push(['local',key]);return set.call(this,key,value);};
  },NOW);
  await seed(page,w);await page.goto('game/');
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
}
async function resetIO(page){await page.evaluate(()=>{window.__recallIO.writes.length=0;});}
async function zeroWrites(page){expect(await page.evaluate(()=>window.__recallIO.writes)).toEqual([]);}
async function tap(button){
  await expect(button).toBeVisible();
  await expect(button).toBeEnabled();
  await button.tap({trial:true});
  await expect(button).toBeInViewport();
  const rect=await button.boundingBox();
  expect(rect.width).toBeGreaterThanOrEqual(44);
  expect(rect.height).toBeGreaterThanOrEqual(44);
  await button.tap();
}
async function controls(page){
  const button=page.locator('.game-scene-controls-toggle');
  if(await button.getAttribute('aria-expanded')==='false')await button.tap();
}
async function diary(page){
  await controls(page);await page.locator('#game-nav-open').tap();
  await page.locator('#game-menu-diary').tap();
  const section=page.locator('[data-guest-garden-diary="all"]');
  await expect(section).toBeVisible();return section;
}
async function close(page){await page.locator('[data-game-close-panel]:visible').first().tap();}
async function individual(page,id){
  await controls(page);await page.locator('#game-open-bird').tap();
  await page.locator('[data-game-panel="profile"]:visible').first().tap();
  if(!await page.locator('[data-diary-bird="'+id+'"]').isVisible()){
    await page.locator('.game-profile [data-bird-step="1"]').tap();
  }
  await tap(page.locator('[data-game-panel="diary"][data-diary-bird="'+id+'"]'));
  const section=page.locator('[data-guest-garden-diary="'+id+'"]');
  await expect(section).toBeVisible();return section;
}
function buttonFor(section,source,mode){return section.locator('[data-guest-recall-key="'+source+'"][data-guest-recall-mode="'+mode+'"]');}
async function paidPoll(page){
  // Require the real three-second polling path to read the world while the
  // child leaves the screen open. A test-side IDB snapshot does not count.
  const reads=await page.evaluate(()=>window.__recallIO.reads);
  await expect.poll(()=>page.evaluate(()=>window.__recallIO.reads),{timeout:11000}).toBeGreaterThan(reads);
}
for(const [width,height] of [[320,568],[390,844]])for(const mode of ['same','other'])test('F3 garden memory real diary return '+width+' '+mode,async({page},info)=>{
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const w=fixture();
  expect(w.birds.map(b=>[b.id,b.name])).toEqual([['b1','エド'],['b2','エド']]);
  await init(page,width,height,w);
  const before=await snapshot(page);await resetIO(page);
  const all=await diary(page);
  await expect(all.locator('[data-guest-garden-memory]')).toHaveCount(4);
  await expect(all.locator('[data-guest-recall-mode]')).toHaveCount(4);
  await expect(all.locator('[data-guest-garden-memory]').filter({hasText:'文鳥・番号 2'}).locator('[data-guest-recall-mode]')).toHaveCount(0);
  await expect(page.locator('[data-guest-visit-diary="all"] [data-guest-diary-memory]')).toHaveCount(4);
  await expect(all).toContainText('オカメインコ');await expect(all).toContainText('十姉妹');
  expect(raw(await snapshot(page))).toBe(raw(before));await zeroWrites(page);
  const id=mode==='same'?'b1':'b2',key=mode==='same'?'finches':'cockatiel';
  const row=guestGardenDiaryRows(before.current,id).find(r=>r.householdId===key);
  assert.ok(row);
  let section=all;
  if(id==='b2'){
    await close(page);
    section=await individual(page,id);
    await expect(section.locator('[data-guest-garden-memory]')).toHaveCount(2);
    await expect(section).not.toContainText('文鳥・番号 1');
  }
  if(mode==='same'){
    // Holding a genuinely rendered old node does not make it genuine in a
    // later render. Reattach it after closing and reopening the diary and
    // send a trusted physical tap, not a scripted event.
    await buttonFor(section,row.sourceKey,mode).evaluate(el=>{window.__recallPastButton=el;});
    await close(page);
    section=await diary(page);
    await buttonFor(section,row.sourceKey,mode).evaluate(el=>{
      const stale=window.__recallPastButton;
      if(stale.isConnected)throw new Error('old recall button survived the navigation');
      stale.setAttribute('data-qa-stale-recall','1');el.after(stale);
    });
    const stale=section.locator('[data-qa-stale-recall]');
    await tap(stale);
    await stale.evaluate(el=>el.remove());
    await paidPoll(page);
    expect(raw(await snapshot(page))).toBe(raw(before));await zeroWrites(page);
  }
  const choose=buttonFor(section,row.sourceKey,mode);
  const offer=GUEST_HOMES[key].cues.find(c=>mode==='same'?c.id===row.cueId:c.id!==row.cueId);
  // A synthetically clicked real control and a genuine pointer press on a
  // cloned control cannot stand in for the actual current DOM receipt.
  await choose.evaluate(el=>el.click());
  await expect(section).toBeVisible();
  await choose.evaluate(el=>{
    const fake=el.cloneNode(true);fake.setAttribute('data-qa-forged-recall','1');el.after(fake);
  });
  const fake=section.locator('[data-qa-forged-recall]');
  await tap(fake);
  await fake.evaluate(el=>el.remove());
  await paidPoll(page);
  await expect(section).toBeVisible();
  expect(raw(await snapshot(page))).toBe(raw(before));await zeroWrites(page);

  // Keep the real current record through native arrival. Build the entire
  // expected save with the old route and actual engine, not the new adapter.
  const expectedArrival=nativeArrival(clone(before.current),id,key);
  const offerLoc=page.locator('[data-guest-recall-offer="'+offer.id+'"]');
  await tap(choose);
  await expect(offerLoc).toBeVisible();
  const pane=page.locator('[data-guest-garden="'+key+'"]');
  await expect(pane).toBeVisible();
  await expect(pane.locator('[data-guest-action=garden-play][data-guest-cue="'+offer.id+'"]')).toHaveCount(3);
  const guest=page.locator('img[data-guest-actor="'+offer.speakerId+'"]');
  await expect(guest).toBeVisible();
  await expect.poll(()=>guest.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(async()=>(await snapshot(page)).current).toEqual(expectedArrival);
  let arrived=await snapshot(page);backups(arrived,before);
  expect(arrived.current.guestFriendships).toEqual(before.current.guestFriendships);
  await resetIO(page);await paidPoll(page);
  await expect(offerLoc).toBeVisible();
  expect(raw(await snapshot(page))).toBe(raw(arrived));await zeroWrites(page);
  await offerLoc.scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('native-arrival.png')});
  if(mode==='same'){
    // A child may return without participating. Travel still uses the normal
    // garden save; lastGarden, lastVisit, clocks and all other bytes do not change.
    const returned=leave(clone(arrived.current));
    await tap(page.locator('.game-overlay-head [data-game-close-panel][data-home-icon]'));
    await expect.poll(async()=>(await snapshot(page)).current).toEqual(returned);
    expect((await snapshot(page)).current.guestFriendships).toEqual(before.current.guestFriendships);
    section=await diary(page);
    await expect(buttonFor(section,row.sourceKey,mode)).toBeVisible();
    const second=nativeArrival(clone(returned),id,key);
    await tap(buttonFor(section,row.sourceKey,mode));
    await expect(offerLoc).toBeVisible();
    await expect.poll(async()=>(await snapshot(page)).current).toEqual(second);
    arrived=await snapshot(page);
  }
  // Genuine selection is the sole source of a new remembered activity.
  const expectedPlayed=step(clone(arrived.current),id,key,'outdoors','garden-play',{guestCue:offer.id,guestChoice:'watch'});
  const follow=pane.locator('[data-guest-action="garden-play"][data-guest-cue="'+offer.id+'"][data-guest-choice="watch"]');
  await tap(follow);
  await expect.poll(async()=>(await snapshot(page)).current).toEqual(expectedPlayed);
  await expect(offerLoc).toHaveCount(0);
  const afterPlay=await snapshot(page);backups(afterPlay,before);
  const mark=afterPlay.current.guestFriendships.homes[key].find(b=>b.birdId===id);
  const old=before.current.guestFriendships.homes[key].find(b=>b.birdId===id);
  expect(mark.lastGarden).toMatchObject({cueId:offer.id,speakerId:offer.speakerId,choice:'watch'});
  expect(mark.invitation).toEqual(old.invitation);expect(mark.lastVisit).toEqual(old.lastVisit);
  expect(guestGardenDiaryRows(afterPlay.current,id).find(r=>r.householdId===key).sourceKey).not.toBe(row.sourceKey);
  await tap(pane.locator('[data-guest-action="garden-return"]'));
  await expect(page.locator('.game-friend-houses')).toBeVisible();
  const expectedReturn=leave(clone(expectedPlayed));
  await expect.poll(async()=>(await snapshot(page)).current).toEqual(expectedReturn);
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  const latest=await snapshot(page);expect(latest.current).toEqual(expectedReturn);backups(latest,before);
  expect(errors).toEqual([]);
});

test('F3 capacity keeps diary and house memories but cannot launch',async({page})=>{
  const w=fixture();w.guestFriendships.seq=Number.MAX_SAFE_INTEGER;validateWorld(w);
  await init(page,320,568,w);
  const before=await snapshot(page);await resetIO(page);
  const memories=await diary(page);
  await expect(memories.locator('[data-guest-garden-memory]')).toHaveCount(4);
  await expect(memories.locator('[data-guest-recall-mode]')).toHaveCount(0);
  await expect(page.locator('[data-guest-visit-diary="all"] [data-guest-diary-memory]')).toHaveCount(4);
  await close(page);await paidPoll(page);
  expect(raw(await snapshot(page))).toBe(raw(before));await zeroWrites(page);
});

test('F3 a queued non-notifying save change cannot launch old diary receipt',async({page})=>{
  const w=fixture();await init(page,320,568,w);
  const before=await snapshot(page);await resetIO(page);
  const section=await diary(page);
  const row=guestGardenDiaryRows(before.current,'b1').find(r=>r.householdId==='finches');
  const choose=buttonFor(section,row.sourceKey,'other');
  await expect(choose).toBeVisible();
  await competingWrite(page,choose);
  const external=structuredClone(before);external.current.birds[0].personality.curiosity=(external.current.birds[0].personality.curiosity+1)%101;validateWorld(external.current);
  await paidPoll(page);
  expect(raw(await snapshot(page))).toBe(raw(external));
  await expect(page.locator('[data-guest-garden-diary="all"]')).toBeVisible();
  await expect(page.locator('[data-guest-recall-offer]')).toHaveCount(0);
  expect(await page.evaluate(()=>window.__recallIO.writes)).toEqual([['put','current']]);
});

async function competingWrite(page,button){
  // Open a distinct native IDB handle. A capture listener queues a competing
  // valid same-revision world write before the app sees the child's true tap.
  // This models an old writer without BroadcastChannel; no app IDB method,
  // route or clock is suppressed and both transactions run normally.
  await button.evaluate(el=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('buncho-ureshi-garden-v1',1);
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      window.__recallPeerDone=false;
      document.addEventListener('click',event=>{
        if(event.target.closest('button')!==el){db.close();return;}
        if(!event.isTrusted)throw new Error('expected a real competitor tap');
        const tx=db.transaction('world','readwrite'),table=tx.objectStore('world'),q=table.get('current');
        q.onsuccess=()=>{
          const current=q.result;current.birds[0].personality.curiosity=(current.birds[0].personality.curiosity+1)%101;
          table.put(current,'current');
        };
        tx.oncomplete=()=>{window.__recallPeerDone=true;db.close();};
      },{capture:true,once:true});
      resolve();
    };
  }));
  await tap(button);
  await expect.poll(()=>page.evaluate(()=>window.__recallPeerDone)).toBe(true);
}

test('F3 same-revision competing world bytes reject an already offered guest choice',async({page})=>{
  const w=fixture();await init(page,390,844,w);
  const before=await snapshot(page);
  const section=await diary(page);
  const key='cockatiel',id='b1',row=guestGardenDiaryRows(before.current,id).find(r=>r.householdId===key);
  await tap(buttonFor(section,row.sourceKey,'other'));
  const offer=page.locator('[data-guest-recall-offer="windmill"]');
  await expect(offer).toBeVisible();
  const arrived=await snapshot(page);
  expect(arrived.current).toEqual(nativeArrival(clone(before.current),id,key));
  await resetIO(page);
  const follow=page.locator('[data-guest-garden="cockatiel"] [data-guest-action="garden-play"][data-guest-cue="windmill"][data-guest-choice="watch"]');
  await competingWrite(page,follow);
  const external=structuredClone(arrived);external.current.birds[0].personality.curiosity=(external.current.birds[0].personality.curiosity+1)%101;validateWorld(external.current);
  await paidPoll(page);
  expect(raw(await snapshot(page))).toBe(raw(external));
  expect(await page.evaluate(()=>window.__recallIO.writes)).toEqual([['put','current']]);
  await expect(offer).toHaveCount(0);
  await tap(page.locator('.game-overlay-head [data-game-close-panel][data-home-icon]'));
  const returned=leave(clone(external.current));
  await expect.poll(async()=>(await snapshot(page)).current).toEqual(returned);
  backups(await snapshot(page),before);
});

// A-workshop: preserve the actual topic cue, surviving bird and readable names
// under image failure. Only a fresh synthetic world; existing checks remain.
for(const scenario of [
  [320,568,'finches','same',['awa','kibi']],
  [320,568,'finches','other',['awa','kibi']],
  [390,844,'finches','same',['awa']],
  [390,844,'finches','other',['kibi']],
  [320,568,'cockatiel','same',['edo-cockatiel']],
  [390,844,'cockatiel','other',['edo-cockatiel']]
])test('F3 recall missing portraits preserve cue '+scenario[0]+' '+scenario[2]+' '+scenario[3]+' '+scenario[4].join(','),async({page},info)=>{
  const [width,height,key,mode,missing]=scenario;
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/game-art/guest-friends/**',route=>{
    const file=new URL(route.request().url()).pathname.split('/').pop();
    return missing.some(id=>file.startsWith(id+'-'))?route.fulfill({status:404,body:''}):route.continue();
  });
  await init(page,width,height,fixture());
  const before=await snapshot(page),id='b1';
  const row=guestGardenDiaryRows(before.current,id).find(r=>r.householdId===key);
  const cue=GUEST_HOMES[key].cues.find(c=>mode==='same'?c.id===row.cueId:c.id!==row.cueId);
  const section=await diary(page);
  expect(raw(await snapshot(page))).toBe(raw(before));
  await tap(buttonFor(section,row.sourceKey,mode));
  const expected=nativeArrival(clone(before.current),id,key);
  await expect.poll(async()=>(await snapshot(page)).current).toEqual(expected);
  const pane=page.locator('[data-guest-garden="'+key+'"]'),offer=pane.locator('[data-guest-recall-offer="'+cue.id+'"]');
  await expect(offer).toBeVisible();
  async function checkLayout(phase){
    for(const id of missing)await expect(pane.locator('[data-guest-label="'+id+'"]')).toBeVisible();
    for(const id of GUEST_HOMES[key].hostIds.filter(id=>!missing.includes(id))){
      const actor=pane.locator('img[data-guest-actor="'+id+'"]');
      await expect(actor).toBeVisible();
      await expect.poll(()=>actor.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
    }
    const start=await snapshot(page);
    await resetIO(page);
    const originalStyle=await page.evaluate(()=>document.documentElement.getAttribute('style'));
    try{
      for(const font of [16,32]){
        await page.evaluate(size=>document.documentElement.style.setProperty('font-size',size+'px','important'),font);
        const metrics=await pane.evaluate(p=>{
          const stage=p.querySelector(':scope > div[aria-hidden=true]'),cue=stage.querySelector(':scope > svg');
          const fallback=p.querySelector('[data-guest-fallback-row]');
          const rect=e=>e.getBoundingClientRect().toJSON();
          return {stage:rect(stage),cue:rect(cue),fallback:fallback&&rect(fallback),resident:rect(stage.querySelector(':scope > span')),
            names:[...p.querySelectorAll('[data-guest-label]')].map(el=>({id:el.dataset.guestLabel,text:el.textContent,rect:rect(el),font:parseFloat(getComputedStyle(el).fontSize)})),
            actors:[...stage.querySelectorAll('img[data-guest-actor]')].map(rect),
            controls:[...p.querySelectorAll('button')].map(rect),overflow:p.scrollWidth-p.clientWidth};
        });
        expect(metrics.fallback).not.toBeNull();
        expect(metrics.fallback.top).toBeGreaterThanOrEqual(metrics.stage.bottom+4);
        expect(metrics.overflow).toBeLessThanOrEqual(1);
        expect(metrics.names.map(n=>n.id).sort()).toEqual([...missing].sort());
        const gap=(a,b)=>Math.max(b.left-a.right,a.left-b.right,b.top-a.bottom,a.top-b.bottom);
        for(const name of metrics.names){
          expect(name.text).toBe(({awa:'あわ',kibi:'きび','edo-cockatiel':'エド'})[name.id]);
          expect(name.font).toBeGreaterThanOrEqual(font*.9-.1);
          for(const obstacle of [metrics.cue,metrics.resident,...metrics.actors,...metrics.names.filter(n=>n!==name).map(n=>n.rect)])expect(gap(name.rect,obstacle)).toBeGreaterThanOrEqual(4);
        }
        for(const control of metrics.controls){expect(control.width).toBeGreaterThanOrEqual(44);expect(control.height).toBeGreaterThanOrEqual(44);}
        await pane.locator('[data-guest-fallback-row]').scrollIntoViewIfNeeded();
        await page.screenshot({path:info.outputPath(phase+'-'+font+'.png')});
      }
    }finally{
      await page.evaluate(style=>{if(style===null)document.documentElement.removeAttribute('style');else document.documentElement.setAttribute('style',style);},originalStyle);
    }
    await paidPoll(page);expect(raw(await snapshot(page))).toBe(raw(start));await zeroWrites(page);
  }
  await checkLayout('offer');
  const expectedPlayed=step(clone(expected),id,key,'outdoors','garden-play',{guestCue:cue.id,guestChoice:'watch'});
  await tap(pane.locator('[data-guest-action="garden-play"][data-guest-cue="'+cue.id+'"][data-guest-choice="watch"]'));
  await expect.poll(async()=>(await snapshot(page)).current).toEqual(expectedPlayed);
  await checkLayout('played');
  await tap(pane.locator('[data-guest-action="garden-return"]'));
  await expect.poll(async()=>(await snapshot(page)).current).toEqual(leave(clone(expectedPlayed)));
  backups(await snapshot(page),before);
  expect(errors).toEqual([]);
});

