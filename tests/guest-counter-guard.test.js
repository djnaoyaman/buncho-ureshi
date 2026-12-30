import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,serializeWorld,parseSave,economyToken} from '../src/engine.js';
import {openGameStore,STORAGE_KEY} from '../src/game-store.js';
import {encounterSystem} from '../src/encounters.js';
import {guestToken,commitGuestChoice} from '../src/guest-journey.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';

const now=Date.UTC(2026,11,31), MAX=Number.MAX_SAFE_INTEGER;
function run(key) {
 let w=createWorld(now,42);
 const ui={panel:'friends',selected:'b1',view:1,now,busy:false,crowPending:false,pendingReturn:false};
 function act(guestAction,extra={}){
  const t=guestToken(w,ui,{dataset:{guestKey:key,guestAction,...extra}});
  const r=commitGuestChoice(w,t,ui);
  assert.ok(r,guestAction);
  w=parseSave(serializeWorld(r.world));ui.view++;
 }
 const [a,b]=GUEST_HOMES[key].cues;
 act('meet',{guestDestination:key});ui.panel='outdoors';
 act('meet',{guestCue:a.id});const met=structuredClone(w);
 act('garden-play',{guestCue:b.id,guestChoice:'watch'});const invited=structuredClone(w);
 act('garden-play',{guestCue:b.id,guestChoice:'chat'});const changed=structuredClone(w);
 act('garden-play',{guestCue:a.id,guestChoice:'play'});const changedAgain=structuredClone(w);
 const leave=()=>{assert.ok(encounterSystem.leaveGarden(w,economyToken(w)).changed);ui.panel='friends'};
 leave();
 assert.ok(encounterSystem.enterGarden(w,economyToken(w),'b1').changed);
 if(w.encounters.garden.id!==GUEST_HOMES[key].gardenId)
  assert.ok(encounterSystem.selectGarden(w,GUEST_HOMES[key].gardenId,economyToken(w)).changed);
 ui.panel='outdoors';act('garden-play',{guestCue:b.id,guestChoice:'watch'});const reunion=structuredClone(w);
 w=structuredClone(invited);leave();
 act('visit',{guestDestination:key});ui.panel='friend-visit';const arrival=structuredClone(w);
 act('home-play',{guestPlay:a.playId,guestChoice:'watch'});const spent=structuredClone(w);
 act('return');const home=structuredClone(w);
 ui.panel='friends';act('visit',{guestDestination:key});ui.panel='friend-visit';act('return');
 const revisited=structuredClone(w);
 return {met,invited,changed,changedAgain,reunion,arrival,spent,home,revisited};
}
for(const key of Object.keys(GUEST_HOMES)){
 const states=run(key);
 const row=s=>s.homes[key][0];
 for(const [name,input,change] of [
   ['extra operation without invitation','met',s=>s.seq++],
   ['missing return','arrival',s=>s.active=null],
   ['visit count without preceding return','arrival',s=>{s.seq++;row(s).visitCount++;s.active.visitNo++}],
   ['spent then missing return','home',s=>s.seq--],
   ['retained same garden new choice','changed',s=>s.seq=2],
   ['different cue in same garden','changedAgain',s=>s.seq=2],
   ['reunion on later visit','reunion',s=>s.seq=2],
   ['counter above attainable visits','home',s=>{s.seq=MAX;row(s).visitCount=MAX-4}],
   ['one beyond saturated final return','arrival',s=>{s.seq=MAX;row(s).visitCount=(MAX-1)/2+1;s.active=null}]
 ])test(key+' rejects '+name+' and keeps current save and backup',async()=>{
   const original=states.revisited,storage=new Map([[STORAGE_KEY,serializeWorld(original)]]);
   const platform={navigator:{locks:{request:async(_n,fn)=>fn()}},localStorage:{
    getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
   const store=await openGameStore(platform);
   try{
    const current=await store.transact(w=>w);
    const fresh=await store.resetWorld(current.worldId);
    const before=[...storage],snapshot=await store.exportSnapshot();
    const bad=structuredClone(states[input]);change(bad.guestFriendships);
    assert.throws(()=>validateWorld(bad));assert.throws(()=>parseSave(JSON.stringify(bad)));
    await assert.rejects(store.replaceWorld(fresh.worldId,bad,now));
    assert.deepEqual([...storage],before);assert.equal(await store.exportSnapshot(),snapshot);
    const restored=await store.restoreResetBackup(fresh.worldId);
    assert.deepEqual(restored.guestFriendships,{...original.guestFriendships,worldId:restored.worldId});
   }finally{store.close()}
 });
 test(key+' allows different cues, switched choice, reordered keys and empty second visit',()=>{
   const w=structuredClone(states.invited),b=row(w.guestFriendships);
   b.lastGarden=Object.fromEntries(Object.entries(b.lastGarden).reverse());
   assert.deepEqual(parseSave(serializeWorld(w)),w);
   for(const input of Object.values(states))assert.deepEqual(parseSave(serializeWorld(input)),input);
   assert.equal(row(states.revisited.guestFriendships).lastVisit.visitNo,1);
   assert.equal(row(states.revisited.guestFriendships).visitCount,2);
 });
 test(key+' permits final return at sequence capacity',()=>{
   const w=structuredClone(states.arrival),s=w.guestFriendships;
   s.seq=MAX;row(s).visitCount=s.active.visitNo=(MAX-1)/2;
   const ui={panel:'friend-visit',selected:'b1',view:2,now,busy:false,crowPending:false,pendingReturn:false};
   const t=guestToken(w,ui,{dataset:{guestKey:key,guestAction:'return'}});
   const {world,kind}=commitGuestChoice(parseSave(serializeWorld(w)),t,ui);
   assert.equal(kind,'returned');assert.equal(world.guestFriendships.seq,MAX);
   assert.equal(parseSave(serializeWorld(world)).guestFriendships.active,null);
 });
}
