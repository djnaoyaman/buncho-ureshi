import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,serializeWorld,parseSave,economyToken,bumpRevision} from '../src/engine.js';
import {openGameStore,STORAGE_KEY} from '../src/game-store.js';
import {encounterSystem} from '../src/encounters.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {initialGuestFriendships,guestStoryTransition,guestVisitProjection,guestInvitationProjection} from '../src/guest-friend-story.js';

const NOW=Date.UTC(2026,11,30);
const view=panel=>({panel,selected:'b1',view:1,now:NOW,busy:false,pendingReturn:false,crowPending:false});
function action(w,key,name,payload={}){
 const s=w.guestFriendships??initialGuestFriendships(w);
 const ui=view(({meet:'outdoors','garden-play':'outdoors','start-visit':'friends'})[name]||'friend-visit');
 const token={...economyToken(w),seq:s.seq,view:ui.view,key,birdId:ui.selected,action:name,
  visitNo:s.active?.visitNo,gardenVisit:w.encounters.garden.visits[GUEST_HOMES[key].gardenId],...payload};
 return fresh=>{
  const next=guestStoryTransition(fresh,fresh.guestFriendships??initialGuestFriendships(fresh),token,ui);
  if(next.changed){fresh.guestFriendships=next.state;bumpRevision(fresh);}
  return fresh;
 };
}
function enter(w,key){
 assert.equal(encounterSystem.enterGarden(w,economyToken(w),'b1').changed,true);
 const target=GUEST_HOMES[key].gardenId;
 if(w.encounters.garden.id!==target)assert.equal(encounterSystem.selectGarden(w,target,economyToken(w)).changed,true);
 return w;
}
function leave(w){
 assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
 return w;
}
function platformFor(w){
 const values=new Map([[STORAGE_KEY,serializeWorld(w)]]);
 return {navigator:{locks:{request:async(_name,fn)=>fn()}},localStorage:{
  getItem:key=>values.get(key)??null, removeItem:key=>values.delete(key),
  setItem(key,value){if(this.full)throw new DOMException('full','QuotaExceededError');values.set(key,value);}
 }};
}
async function invite(store,key){
 const cueId=GUEST_HOMES[key].cues[0].id;
 let w=await store.transact(w=>enter(w,key));
 w=await store.transact(action(w,key,'meet',{cueId}));
 w=parseSave(await store.exportSnapshot());
 assert.equal(guestInvitationProjection(w,w.guestFriendships,'b1')[key],false);
 await store.transact(action(w,key,'garden-play',{cueId,choice:'watch'}));
 return store.transact(leave);
}

test('legacy v26, two households, active visit, play and revisit survive real storage, import and reset recovery',async()=>{
 const original=createWorld(NOW,42),platform=platformFor(original);
 let store=await openGameStore(platform);
 const legacy=await store.transact(w=>w);
 assert.equal(Object.hasOwn(legacy,'guestFriendships'),false);
 assert.equal(await store.exportSnapshot(),JSON.stringify(original));
 await invite(store,'finches');
 let w=await invite(store,'cockatiel');
 assert.deepEqual(guestInvitationProjection(w,w.guestFriendships,'b1'),{finches:true,cockatiel:true});
 w=await store.transact(action(w,'cockatiel','start-visit'));
 store.close();
 store=await openGameStore(platform);
 w=await store.transact(w=>w);
 const inspect=w=>guestVisitProjection(w,w.guestFriendships,view('friend-visit'));
 assert.equal(inspect(w).status,'arrived');
 w=await store.transact(action(w,'cockatiel','home-play',{playId:'windmill-observation',choice:'watch'}));
 const source=await store.exportSnapshot();
 const reset=await store.resetWorld(w.worldId);
 assert.equal(Object.hasOwn(reset,'guestFriendships'),false);
 const recovered=await store.restoreResetBackup(reset.worldId);
 assert.notEqual(recovered.worldId,w.worldId);
 assert.deepEqual(recovered.guestFriendships,{...w.guestFriendships,worldId:recovered.worldId});
 assert.equal(inspect(recovered).status,'spent');
 const imported=await store.replaceWorld(recovered.worldId,parseSave(source),NOW);
 assert.notEqual(imported.worldId,w.worldId);
 assert.deepEqual(imported.guestFriendships,{...w.guestFriendships,worldId:imported.worldId});
 assert.deepEqual((await store.readImportBackup()).guestFriendships,recovered.guestFriendships);
 assert.equal(inspect(imported).status,'spent');
 w=await store.transact(action(imported,'cockatiel','return'));
 w=await store.transact(action(w,'cockatiel','start-visit'));
 assert.equal(inspect(w).visitNo,2);
 assert.equal(inspect(w).suggestedPlayId,'windmill-observation');
 assert.equal(inspect(w).previous.choice,'watch');
 assert.equal(inspect(w).previous.speakerId,'edo-cockatiel');
 store.close();
});

test('storage failure, bad import, duplicate request and stale writes do not erase friendship data',async()=>{
 const platform=platformFor(createWorld(NOW,42)),store=await openGameStore(platform),other=await openGameStore(platform);
 const ready=await invite(store,'finches');
 const old=await other.transact(w=>w);
 const begin=action(old,'finches','start-visit');
 platform.localStorage.full=true;
 await assert.rejects(store.transact(begin),{name:'QuotaExceededError'});
 assert.deepEqual(parseSave(await store.exportSnapshot()),ready);
 platform.localStorage.full=false;
 const active=await store.transact(begin);
 assert.equal(active.guestFriendships.active.visitNo,1);
 await assert.rejects(other.replaceWorld(old.worldId,old,NOW),/別のタブ/);
 assert.deepEqual(await other.transact(begin),active);
 const before=await store.exportSnapshot();
 for(const corrupt of [s=>s.version++,s=>s.worldId='other',s=>s.active.visitNo++,s=>s.homes.finches[0].birdId='b77',
     s=>s.homes.finches[0].invitation.speakerId='edo-cockatiel',s=>s.homes.finches[0].meeting.tick++,s=>s.extra=true]){
  const copy=structuredClone(active);corrupt(copy.guestFriendships);
  assert.throws(()=>validateWorld(copy));
  assert.throws(()=>parseSave(JSON.stringify(copy)));
  await assert.rejects(store.replaceWorld(active.worldId,copy,NOW));
  assert.equal(await store.exportSnapshot(),before);
 }
 store.close();other.close();
});
