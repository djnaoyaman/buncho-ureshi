import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {DB_NAME,STORAGE_KEY,openGameStore} from '../src/game-store.js';
import {createBird,createWorld,friendWaterReunion,parseSave,readCompatibleWorld,rememberCompanionWater,rememberFriendGardenWater,rememberParentWater,travelTo,serializeWorld,validateWorld} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {companionWaterObservation,COMPANION_WATER_MEMORY} from '../src/garden-companion-memory.js';

const at=Date.UTC(2026,10,8,9);
const token=w=>({worldId:w.worldId,revision:w.revision});
function waterWorld(){
  const w=createWorld(at,42),left=w.birds[0];
  left.preference='探検';
  const right=createBird(w,{name:left.name,color:left.color,home:'resident',stage:'juvenile'});
  right.preference='静かな枝';
  Object.assign(w.encounters.garden,{open:true,id:'mizukagami'});
  Object.assign(w.encounters.gardenFriends,{accompany:true,companions:[left.id,right.id],attendees:[left.id,right.id]});
  w.field.place='park';
  return validateWorld(w);
}

test('v22 advances only the version and a water diary writes only the intended journal row',()=>{
  const old={...waterWorld(),version:22},raw=structuredClone(old);
  const w=readCompatibleWorld(old,at+90*86400000);
  assert.deepEqual(old,raw);
  assert.deepEqual(w,{...raw,version:26});
  const ids=w.birds.map(bird=>bird.id),observed=companionWaterObservation(w,{selectedBirdId:ids[1]});
  const reversed=[ids[1],ids[0]],before=structuredClone(w);
  assert.equal(rememberCompanionWater(w,ids,'ripple',observed.key,token(w)),null);
  assert.deepEqual(w,before);
  const row=rememberCompanionWater(w,reversed,'ripple',observed.key,token(w));
  assert.equal(row.kind,COMPANION_WATER_MEMORY);
  assert.deepEqual(row.ids,reversed);
  assert.deepEqual(row.data.stages,['juvenile','adult']);
  assert.deepEqual(row.data.replies.map(reply=>reply[0]),['rest','right']);
  assert.deepEqual(w,{...before,journal:[...before.journal,row],nextEvent:before.nextEvent+1,revision:before.revision+1});
  const fromOtherSide=companionWaterObservation(w,{selectedBirdId:ids[0]});
  assert.equal(rememberCompanionWater(w,ids,'ripple',fromOtherSide.key,token(w)),row);
  assert.deepEqual(parseSave(serializeWorld(w)),w);

  // Current simulation may change, while the card keeps the observed poses and life stages.
  w.birds[1].preference='おしゃべり';
  w.birds[1].stage='adult';
  assert.deepEqual(parseSave(serializeWorld(w)).journal.at(-1),row);
  assert.throws(()=>readCompatibleWorld({...w,version:22}),/日記/);
});

test('only an exact live pair can be recorded, and ambiguous or forged cards fail validation',()=>{
  const w=waterWorld(),before=structuredClone(w),ids=w.birds.map(bird=>bird.id);
  const {key}=companionWaterObservation(w);
  assert.equal(rememberCompanionWater(w,ids,'mirror',key,{...token(w),revision:w.revision+1}),null);
  assert.equal(rememberCompanionWater(w,[ids[0],ids[0]],'mirror',key,token(w)),null);
  assert.deepEqual(w,before);
  const entry=rememberCompanionWater(w,ids,'mirror',key,token(w));
  for(const corrupt of [
    row=>{row.data.replies[1][0]='preen';},
    row=>{row.data.stages[1]='chick';},
    row=>{row.data.extra='unknown';},
    row=>{row.ids[1]=row.ids[0];}
  ]){
    const copy=structuredClone(w);
    corrupt(copy.journal.at(-1));
    assert.throws(()=>validateWorld(copy),/日記|思い出/);
  }
  const duplicate=structuredClone(w);
  duplicate.journal.push({...entry,id:'e'+duplicate.nextEvent++,ids:[...entry.ids].reverse()});
  assert.throws(()=>validateWorld(duplicate),/重複/);
  w.encounters.gardenFriends.attendees.length=1;
  assert.equal(rememberCompanionWater(w,ids,'ripple',key,token(w)),null);
});


for(const version of [22,24,25])test(`both save backends keep a raw v${version} copy while an exported card keeps both identities`,async()=>{
  const old={...waterWorld(),version};
  if(version>=24){
    const previous=companionWaterObservation(old);
    assert.ok(rememberCompanionWater(old,previous.birds.map(bird=>bird.id),'ripple',previous.key,token(old)));
  }
  const raw=JSON.stringify(old,null,2);
  const indexedDB=new IDBFactory(),data=new Map([[STORAGE_KEY,raw]]);
  await new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB_NAME,1);
    request.onupgradeneeded=()=>request.result.createObjectStore('world');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction('world','readwrite');
      tx.objectStore('world').put(old,'current');
      tx.oncomplete=()=>{db.close();resolve();};tx.onabort=()=>{db.close();reject(tx.error);};
    };
  });
  const localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  for(const platform of [{indexedDB},{localStorage,navigator:{locks:{request:(_key,fn)=>Promise.resolve().then(fn)}}}]){
    const store=await openGameStore(platform);
    try{
      assert.deepEqual(JSON.parse(await store.exportSnapshot()),old);
      assert.deepEqual(await store.transact(w=>w),{...old,version:26});
      assert.deepEqual(await store.migrationBackup(version),old);
      let entry;
      await store.transact(w=>{
        const scene=companionWaterObservation(w);
        entry=rememberCompanionWater(w,scene.birds.map(bird=>bird.id),'mirror',scene.key,token(w));
        return w;
      });
      assert.ok(entry);
      const exported=parseSave(await store.exportSnapshot());
      assert.deepEqual(exported.journal.at(-1),entry);
      assert.deepEqual(await store.migrationBackup(version),old);
    }finally{store.close();}
  }
  assert.equal(data.get(STORAGE_KEY+'-migration-v'+version),raw);
});

test('a friend waterside memory uses the existing save format and requires the exact visit',()=>{
  const w=createWorld(at,42),guest=w.birds[0];
  guest.preference='水浴び';
  const host=createBird(w,{name:guest.name,home:'visitor',stage:'adult'});
  host.preference='静かな枝';
  assert.equal(travelTo(w,'friend',host.id).changed,true);
  assert.equal(encounterSystem.selectGarden(w,'mizukagami',token(w)).changed,true);
  const {garden}=w.encounters;
  const trip={worldId:w.worldId,hostId:host.id,guestId:guest.id,enteredTick:w.field.enteredTick,place:garden.id,visits:garden.visits[garden.id]};
  const before=structuredClone(w),stale=token(w);
  for(const invalid of [{visits:trip.visits+1},{worldId:'other-world'},{enteredTick:-1},{guestId:host.id}]){
    assert.equal(rememberFriendGardenWater(w,{...trip,...invalid},'mirror',token(w)),null);
  }
  const home=structuredClone(w);home.field={place:'home',hostId:null,enteredTick:w.tick};
  const atHome=structuredClone(home);
  assert.equal(rememberFriendGardenWater(home,trip,'mirror',token(home)),null);
  assert.deepEqual(home,atHome);
  assert.deepEqual(w,before);
  const saved=rememberFriendGardenWater(w,trip,'mirror',token(w));
  assert.deepEqual(saved.ids,[host.id,guest.id]);
  assert.deepEqual(saved.data,{choice:'mirror',stages:['adult','adult'],replies:[
    ['left','じっと のぞくと、水の中にも じっとした かおが あった。'],
    ['peck','くちばしを 下げると、水の中の かおも うごいた。']
  ]});
  const expected={...before,journal:[...before.journal,saved],nextEvent:before.nextEvent+1,revision:before.revision+1};
  assert.equal(rememberFriendGardenWater(w,trip,'ripple',stale),null);
  assert.equal(rememberFriendGardenWater(w,trip,'mirror',token(w)),saved);
  assert.deepEqual(w,expected);
  assert.deepEqual(parseSave(serializeWorld(w)),expected);
  assert.deepEqual(readCompatibleWorld({...w,version:23},at),expected);
});

test('a waterside memory supports a reunion only for the same active participants',()=>{
  const w=waterWorld(),[host,guest]=w.birds;
  const observed=companionWaterObservation(w,{selectedBirdId:guest.id});
  const row=rememberCompanionWater(w,[guest.id,host.id],'mirror',observed.key,token(w));
  assert.ok(row);
  assert.equal(friendWaterReunion(w,row),null);
  host.home='visitor';
  const before=structuredClone(w);
  assert.deepEqual(friendWaterReunion(w,row).map(bird=>bird.id),[host.id,guest.id]);
  assert.deepEqual(w,before);
  host.needs.energy=39;
  assert.equal(friendWaterReunion(w,row),null);
  host.needs.energy=80;
  guest.home='departed';
  assert.equal(friendWaterReunion(w,row),null);
  assert.deepEqual(w.journal.at(-1),row);
});

test('an optional parent water reply keeps its exact source, actors and saved poses',()=>{
 const w=waterWorld(),parent=w.birds[0],other=w.birds[1];
 parent.sex='female';other.sex='male';other.stage='adult';
 const child=createBird(w,{home:'resident',stage:'juvenile',parents:[parent.id,other.id],generation:1});
 child.preference='静かな枝';parent.preference='探検';
 const observation=companionWaterObservation(w,{selectedBirdId:other.id});
 const source=rememberCompanionWater(w,[other.id,parent.id],'mirror',observation.key,token(w));
 assert.ok(source);
 travelTo(w,'home');
 w.encounters.gardenFriends.attendees=[parent.id,child.id];
 const trip={worldId:w.worldId,visits:w.encounters.garden.visits.mizukagami,parentId:parent.id,childId:child.id,
  peerId:other.id,choice:'mirror',watching:'child',answer:'wait'};
 const legacy={...structuredClone(w),version:24};
 const legacyCopy=structuredClone(legacy);
 assert.deepEqual(readCompatibleWorld(legacy),w);
 assert.deepEqual(legacy,legacyCopy);
 const before=structuredClone(w);
 const first=rememberParentWater(w,trip,token(w));
 assert.equal(first?.kind,'parent-water-memory');
 assert.deepEqual(first.ids,[parent.id,child.id]);
 assert.deepEqual(first.data.stages,['adult','juvenile']);
 assert.deepEqual(first.data.replies.map(reply=>reply[0]),['right','left']);
 assert.deepEqual(w,{...before,revision:before.revision+1,nextEvent:before.nextEvent+1,journal:[...before.journal,first]});
 for(const wrong of [{peerId:child.id},{visits:trip.visits+1},{worldId:'elsewhere'},{watching:'other'}])
  assert.equal(rememberParentWater(w,{...trip,...wrong},token(w)),null);
 assert.equal(rememberParentWater(w,trip,token(before)),null);
 assert.equal(rememberParentWater(w,trip,token(w)),first);
 const same=structuredClone(w);child.needs.energy=20;
 assert.equal(rememberParentWater(w,{...trip,answer:'join'},token(w)),null);
 child.needs.energy=same.birds.find(b=>b.id===child.id).needs.energy;
 const second=rememberParentWater(w,{...trip,watching:'parent',answer:'join'},token(w));
 assert.ok(second);
 assert.deepEqual(w.journal.find(entry=>entry.id===source.id),source);
 child.stage='adult';child.preference='おしゃべり';
 assert.deepEqual(parseSave(serializeWorld(w)).journal.slice(-2),[first,second]);
 for(const tamper of [
  e=>{e.data.peerId=child.id;},
  e=>{e.data.replies[0]=['right','知らない反応'];},
  e=>{e.ids.reverse();},
  e=>{e.data.stages[1]='egg';},
  e=>{e.data.lead=first.data.lead;e.data.answer=first.data.answer;e.data.replies=first.data.replies;e.result=first.result;}
 ]){
  const bad=structuredClone(w);tamper(bad.journal.at(-1));assert.throws(()=>validateWorld(bad));
 }
 assert.throws(()=>readCompatibleWorld({...w,version:24}));
});

test('a solo waterside record preserves the exact observed bird and coexists with its earlier pair record',()=>{
  const w=waterWorld(),[bird,other]=w.birds;
  const pair=companionWaterObservation(w,{selectedBirdId:bird.id});
  const existing=rememberCompanionWater(w,[bird.id,other.id],'ripple',pair.key,token(w));
  const original=structuredClone(w);
  assert.equal(rememberCompanionWater(w,[bird.id],'ripple',pair.key,token(w)),null);
  assert.deepEqual(w,original);
  w.encounters.gardenFriends.attendees=[bird.id];
  const observation=companionWaterObservation(w,{selectedBirdId:bird.id}),before=structuredClone(w),stale=token(w);
  assert.equal(rememberCompanionWater(w,[other.id],'ripple',observation.key,token(w)),null);
  assert.equal(rememberCompanionWater(w,[bird.id],'mirror',observation.key+'stale',token(w)),null);
  assert.deepEqual(w,before);
  const saved=rememberCompanionWater(w,[bird.id],'ripple',observation.key,token(w));
  assert.deepEqual(saved.ids,[bird.id]);
  assert.deepEqual(saved.data,{choice:'ripple',stages:['adult'],replies:[['right','いちばん 外の わまで、目で 追いかけた。']]});
  assert.deepEqual(w,{...before,journal:[...before.journal,saved],nextEvent:before.nextEvent+1,revision:before.revision+1});
  assert.equal(rememberCompanionWater(w,[bird.id],'mirror',observation.key,stale),null);
  assert.equal(rememberCompanionWater(w,[bird.id],'ripple',observation.key,token(w)),saved);
  assert.deepEqual(parseSave(serializeWorld(w)).journal.slice(-2),[existing,saved]);
  assert.equal(friendWaterReunion(w,saved),null);
  assert.throws(()=>readCompatibleWorld({...w,version:25}),/日記/);
  for(const tamper of [
    row=>{row.result='ふたりで 水べを 見た';},
    row=>{row.data.replies.push(row.data.replies[0]);},
    row=>{row.data.stages.push('adult');},
  ]){
    const invalid=structuredClone(w);
    tamper(invalid.journal.at(-1));
    assert.throws(()=>validateWorld(invalid),/思い出/);
  }
});
