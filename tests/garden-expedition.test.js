import {stripFoodGrowth} from './fixtures/growth-legacy.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld} from '../src/engine.js';
import {initialExpedition,expeditionStatus,expeditionToken,startExpedition,chooseExpedition,completeExpedition,revisitExpedition,expeditionObservations,validateExpedition,EXPEDITION_PATHS} from '../src/garden-expedition.js';
import {GARDEN_IDS} from '../src/data/gardens.js';
const NOW=Date.parse('2026-11-13T12:00:00Z');
function ready(){const w=createWorld(NOW,31);w.expedition=initialExpedition();w.encounters.garden.open=true;w.encounters.garden.id=GARDEN_IDS[0];for(const r of w.encounters.gardenFriends.regulars)r.lastInteractionTick=0;return w;}
const ids=w=>w.encounters.gardenFriends.regulars.slice(0,2).map(r=>r.id);
function start(w,path='brook',actors=ids(w)){assert.equal(startExpedition(w,path,actors,expeditionToken(w)).changed,true);return w;}
function finish(w){if(w.expedition.entries.at(-1)?.approach===null)chooseExpedition(w,'look',expeditionToken(w));assert.equal(completeExpedition(w,expeditionToken(w)).changed,true);return w;}
test('only previously interacted regular birds may be invited, with no affinity grind',()=>{const w=ready();w.encounters.gardenFriends.regulars.forEach(r=>r.lastInteractionTick=null);assert.equal(expeditionStatus(w).phase,'unavailable');const selected=w.encounters.gardenFriends.regulars.slice(0,2);selected.forEach(r=>r.lastInteractionTick=0);assert.equal(expeditionStatus(w).phase,'available');assert.equal(startExpedition(w,'brook',[selected[0].id,selected[0].id],expeditionToken(w)).changed,false);assert.equal(startExpedition(w,'brook',[selected[0].id,'b1'],expeditionToken(w)).changed,false);start(w);validateExpedition(w);});
test('all three paths have equal bounded value and unique persistent discoveries; replay cannot farm',()=>{const w=ready(),before=structuredClone(w),actors=ids(w);for(const path of EXPEDITION_PATHS){start(w,path);finish(w);validateExpedition(w);}assert.equal(expeditionStatus(w).phase,'complete');assert.equal(new Set(w.expedition.entries.map(e=>e.discovery)).size,3);assert.equal(w.economy.gold,before.economy.gold+6);assert.equal(w.economy.lifetimeGold,before.economy.lifetimeGold+6);assert.deepEqual(w.birds,before.birds);assert.deepEqual(w.decor,before.decor);assert.deepEqual(w.collectionEndings,before.collectionEndings);assert.equal(w.seed,before.seed);assert.ok(actors.every(id=>w.encounters.gardenFriends.regulars.find(r=>r.id===id).affinity===3));const after=structuredClone(w);for(let n=0;n<10000;n++){assert.equal(startExpedition(w,EXPEDITION_PATHS[n%3],actors,expeditionToken(w)).changed,false);assert.equal(completeExpedition(w,expeditionToken(w)).changed,false);}assert.deepEqual(w,after);});
test('no real-time wait, short resumable story, same garden needed to claim',()=>{const w=start(ready()),e=w.expedition.entries[0],tick=w.tick;w.encounters.garden.id=GARDEN_IDS[1];assert.equal(completeExpedition(w,expeditionToken(w)).changed,false);w.encounters.garden.id=e.gardenId;finish(w);assert.equal(e.startedTick,tick);assert.equal(e.completedTick,tick);});
test('personality combinations change discovery without consuming PRNG or changing rewards',()=>{const a=ready(),b=ready();start(a);const actors=b.encounters.gardenFriends.regulars.filter(r=>r.favorite==='play').slice(0,2).map(r=>r.id);start(b,'brook',actors);assert.notEqual(a.expedition.entries[0].discovery,b.expedition.entries[0].discovery);finish(a);finish(b);assert.equal(a.economy.gold,b.economy.gold);assert.equal(a.seed,b.seed);});
test('leaf memory only follows participants from a completed leaf story and is snapshotted',()=>{for(const choice of ['deliver','display']){const w=ready(),actors=ids(w);w.leafEvent.entry={sourceId:actors[0],recipientId:actors[1],choice,completedTick:0};start(w);assert.equal(w.expedition.entries[0].leafMemory,choice);validateExpedition(w);const other=ready();other.leafEvent.entry={sourceId:actors[0],recipientId:actors[1],choice,completedTick:null};start(other);assert.equal(other.expedition.entries[0].leafMemory,null);}});
test('stale world/revision and repeated completion cannot mutate or award',()=>{const w=ready(),old=expeditionToken(w);start(w);let before=structuredClone(w);assert.equal(completeExpedition(w,old).reason,'stale');assert.equal(completeExpedition(w,{...expeditionToken(w),worldId:'other'}).reason,'stale');assert.deepEqual(w,before);finish(w);before=structuredClone(w);assert.equal(completeExpedition(w,expeditionToken(w)).changed,false);assert.deepEqual(w,before);});
test('a completed route can reveal its other observation once, preserving original identity, rewards, clock and RNG',()=>{
 const w=finish(start(ready())),e=w.expedition.entries[0],before=structuredClone(w),token=expeditionToken(w);
 assert.equal(revisitExpedition(w,e.id,{...token,revision:token.revision-1}).reason,'stale');
 const out=revisitExpedition(w,e.id,token);
 assert.deepEqual(out,{changed:true,approach:'listen',observation:'みずの リズム',goldAward:0,affinityAward:0});
 assert.deepEqual(expeditionObservations(e),[{approach:'look',label:'そらの うつった なみ'},{approach:'listen',label:'みずの リズム'}]);
 assert.equal(e.approach,before.expedition.entries[0].approach);assert.deepEqual(e.actorIds,before.expedition.entries[0].actorIds);
 const normalized=structuredClone(w);delete normalized.expedition.entries[0].revisitApproach;normalized.revision=before.revision;
 assert.deepEqual(normalized,before);validateExpedition(w);
 const after=structuredClone(w);assert.equal(revisitExpedition(w,e.id,expeditionToken(w)).changed,false);assert.deepEqual(w,after);
});
test('pause, home, native encounter, and raptor delay rather than destroy active expedition',()=>{for(const block of [w=>w.paused=true,w=>w.encounters.garden.open=false,w=>w.encounters.active={id:'test'},w=>w.encounters.raptor.active={id:'test'}]){const w=start(ready());block(w);const before=structuredClone(w);assert.equal(completeExpedition(w,expeditionToken(w)).changed,false);assert.deepEqual(w,before);assert.equal(expeditionStatus(w).phase,'active');}});
test('save caps and missing actor never transfer rewards to other birds',()=>{const w=start(ready());w.economy.gold=w.economy.lifetimeGold=999999999;w.encounters.gardenFriends.regulars.forEach(r=>r.affinity=100);finish(w);assert.equal(w.economy.gold,1e9);assert.equal(w.expedition.entries[0].goldAward,1);assert.ok(w.encounters.gardenFriends.regulars.every(r=>r.affinity===100));const other=start(ready());chooseExpedition(other,'look',expeditionToken(other));other.encounters.gardenFriends.regulars.shift();const before=structuredClone(other);assert.equal(completeExpedition(other,expeditionToken(other)).reason,'friends');assert.deepEqual(other,before);});
test('strict schema rejects corruption instead of losing earned discoveries',()=>{const base=finish(start(ready()));for(const change of [w=>delete w.expedition,w=>w.expedition.extra=1,w=>w.expedition.version=2,w=>w.expedition.entries.push(structuredClone(w.expedition.entries[0])),w=>w.expedition.entries[0].path='bad',w=>w.expedition.entries[0].actorIds=['b1','b2'],w=>w.expedition.entries[0].discovery='forged',w=>w.expedition.entries[0].completedTick=null,w=>w.expedition.entries[0].goldAward=3,w=>w.expedition.entries[0].leafMemory='deliver',w=>w.expedition.entries[0].startedTick=w.tick+1]){const w=structuredClone(base);change(w);assert.throws(()=>validateExpedition(w));}});

test('ordinary interactions remember participating friends after completion without an event payout',async()=>{const {bondGardenFriend}=await import('../src/garden-friends.js');const {expeditionFriendRecollection}=await import('../src/garden-expedition.js');const w=finish(start(ready())),gold=w.economy.gold;w.tick++;const id=ids(w)[0];const out=bondGardenFriend(w,id,'chat');assert.equal(out.changed,true);assert.ok(out.message.includes('たのしかったね'));assert.equal(w.economy.gold,gold);assert.ok(w.encounters.gardenFriends.regulars.find(r=>r.id===id).memories.at(-1).text.length<=120);assert.equal(expeditionFriendRecollection(w,'not-in-story'),'');});

test('two IndexedDB tabs atomically choose and complete a single expedition, disk failure rolls back',async()=>{const {IDBFactory}=await import('fake-indexeddb');const {openGameStore}=await import('../src/game-store.js');const indexedDB=new IDBFactory(),a=await openGameStore({indexedDB}),b=await openGameStore({indexedDB});try{await a.transact(()=>ready());const before=await a.transact(w=>w),token=expeditionToken(before);let x,y;await Promise.all([a.transact(w=>{x=startExpedition(w,'brook',ids(w),token);return w;}),b.transact(w=>{y=startExpedition(w,'grove',ids(w),token);return w;})]);assert.equal(Number(x.changed)+Number(y.changed),1);await a.transact(w=>{chooseExpedition(w,'look',expeditionToken(w));return w;});const active=await a.transact(w=>w),claim=expeditionToken(active);await assert.rejects(a.transact(w=>{completeExpedition(w,claim);throw Error('disk full');}));assert.deepEqual(await b.transact(w=>w),active);await Promise.all([a.transact(w=>{x=completeExpedition(w,claim);return w;}),b.transact(w=>{y=completeExpedition(w,claim);return w;})]);assert.equal(Number(x.changed)+Number(y.changed),1);const after=await b.transact(w=>w);assert.equal(after.economy.gold,before.economy.gold+2);assert.equal(after.expedition.entries.length,1);}finally{a.close();b.close();}});

test('v18 completed leaf save migrates additively and exact IndexedDB backup survives later play',async()=>{const {IDBFactory}=await import('fake-indexeddb');const {openGameStore,DB_NAME}=await import('../src/game-store.js');const {readCompatibleWorld,parseSave,serializeWorld}=await import('../src/engine.js');const {encounterSystem}=await import('../src/encounters.js');const {leafEventStatus,leafEventToken,startLeafEvent,chooseLeafEvent,completeLeafEvent}=await import('../src/garden-leaf-event.js');const w=createWorld(NOW,31);for(const id of GARDEN_IDS){encounterSystem.selectGarden(w,id,leafEventToken(w));if(leafEventStatus(w).available)break;}startLeafEvent(w,leafEventToken(w));chooseLeafEvent(w,'deliver',leafEventToken(w));encounterSystem.leaveGarden(w,leafEventToken(w));encounterSystem.enterGarden(w,leafEventToken(w));completeLeafEvent(w,leafEventToken(w));assert.notEqual(w.leafEvent.entry.completedTick,null);const old=structuredClone(w);old.version=18;stripFoodGrowth(old);old.collectionEndings.version=1;for(const e of old.collectionEndings.entries)delete e.playback;delete old.expedition;const next=readCompatibleWorld(old,NOW);const restored=structuredClone(next);restored.version=18;stripFoodGrowth(restored);restored.collectionEndings.version=1;for(const e of restored.collectionEndings.entries)delete e.playback;delete restored.expedition;assert.deepEqual(restored,old);assert.deepEqual(next.expedition,initialExpedition());assert.deepEqual(parseSave(serializeWorld(next)),next);const indexedDB=new IDBFactory();const db=await new Promise(resolve=>{const q=indexedDB.open(DB_NAME,1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onsuccess=()=>resolve(q.result);});await new Promise(resolve=>{const tx=db.transaction('world','readwrite');tx.objectStore('world').put(old,'current');tx.oncomplete=resolve;});db.close();const s=await openGameStore({indexedDB});try{await s.transact(w=>w);assert.deepEqual(await s.migrationBackup(18),old);await s.transact(w=>{w.encounters.gardenFriends.regulars.slice(0,2).forEach(r=>r.lastInteractionTick=0);startExpedition(w,'brook',ids(w),expeditionToken(w));return w;});assert.deepEqual(await s.migrationBackup(18),old);assert.deepEqual((await s.transact(w=>w)).leafEvent,old.leafEvent);}finally{s.close();}});

test('new outing requires a persisted choice with no cost; old v19 entries remain completable',async()=>{const {parseSave,serializeWorld,validateWorld}=await import('../src/engine.js');const w=start(ready()),before=structuredClone(w);assert.equal(completeExpedition(w,expeditionToken(w)).changed,false);assert.deepEqual(w,before);const oldToken=expeditionToken(w);assert.equal(chooseExpedition(w,'listen',oldToken).changed,true);assert.equal(chooseExpedition(w,'look',oldToken).changed,false);assert.equal(w.economy.gold,0);const restored=parseSave(serializeWorld(w));assert.equal(restored.expedition.entries[0].approach,'listen');finish(restored);validateWorld(restored);const legacy=start(ready());delete legacy.expedition.entries[0].approach;validateWorld(legacy);finish(legacy);validateWorld(legacy);});

test('freely compare both observations before claiming; final choice persists and no extra payout or protected state changes',async()=>{
 const {parseSave,serializeWorld}=await import('../src/engine.js');
 const {expeditionObservation,expeditionFriendRecollection}=await import('../src/garden-expedition.js');
 for(const path of EXPEDITION_PATHS){
  const w=start(ready(),path),base=structuredClone(w),old=expeditionToken(w);
  assert.equal(chooseExpedition(w,'listen',old).changed,true);
  const first=structuredClone(w);
  assert.equal(chooseExpedition(w,'look',old).reason,'stale');
  assert.equal(chooseExpedition(w,'listen',expeditionToken(w)).changed,false);
  assert.deepEqual(w,first);
  assert.equal(chooseExpedition(w,'look',expeditionToken(w)).changed,true);
  assert.notEqual(expeditionObservation(w.expedition.entries[0]),expeditionObservation(first.expedition.entries[0]));
  for(let i=0;i<8;i++)assert.equal(chooseExpedition(w,i%2?'look':'listen',expeditionToken(w)).changed,true);
  const onlyChoice=structuredClone(w);onlyChoice.revision=base.revision;onlyChoice.expedition.entries[0].approach=null;assert.deepEqual(onlyChoice,base);
  const restored=parseSave(serializeWorld(w));assert.deepEqual(restored,w);
  const heard=first;finish(heard);finish(restored);
  assert.equal(restored.economy.gold,heard.economy.gold);assert.equal(restored.seed,heard.seed);
  assert.equal(restored.expedition.entries[0].discovery,heard.expedition.entries[0].discovery);
  for(const kind of ['chat','watch','play'])assert.notEqual(expeditionFriendRecollection(restored,ids(w)[0],kind),expeditionFriendRecollection(heard,ids(w)[0],kind));
  const after=structuredClone(restored);assert.equal(chooseExpedition(restored,'listen',expeditionToken(restored)).changed,false);assert.deepEqual(restored,after);
  const legacy=structuredClone(heard);delete legacy.expedition.entries[0].approach;validateExpedition(legacy);assert.equal(expeditionObservation(legacy.expedition.entries[0]),'');
 }
});

test('optional comparison can be resumed later, but cannot overwrite a completed or legacy observation',()=>{
 const w=start(ready());chooseExpedition(w,'listen',expeditionToken(w));
 for(const block of [
  current=>{current.paused=true;},
  current=>{current.encounters.garden.open=false;},
  current=>{current.encounters.garden.id=GARDEN_IDS[1];},
  current=>{current.encounters.active={id:'test'};},
  current=>{current.encounters.raptor.active={id:'test'};}
 ]){
  const waiting=structuredClone(w);block(waiting);const before=structuredClone(waiting);
  assert.equal(chooseExpedition(waiting,'look',expeditionToken(waiting)).changed,false);
  assert.deepEqual(waiting,before);
 }
 const resumed=structuredClone(w);assert.equal(chooseExpedition(resumed,'look',expeditionToken(resumed)).changed,true);
 assert.equal(resumed.expedition.entries[0].approach,'look');
 const legacy=structuredClone(w);delete legacy.expedition.entries[0].approach;const before=structuredClone(legacy);
 assert.equal(chooseExpedition(legacy,'look',expeditionToken(legacy)).changed,false);assert.deepEqual(legacy,before);
 finish(legacy);validateExpedition(legacy);
});
