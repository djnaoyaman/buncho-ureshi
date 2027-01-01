import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,validateWorld,serializeWorld,parseSave,economyToken} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {guestToken,commitGuestChoice} from '../src/guest-journey.js';
import {guestGardenProjection,guestStoryTransition} from '../src/guest-friend-story.js';
import {guestGardenDiaryRows,guestGardenRecallToken,guestGardenRecallPlan,guestGardenRecallOffer} from '../src/guest-garden-recall.js';
import {guestVisitDiaryProjection} from '../src/guest-visit-diary.js';
import {openGameStore,STORAGE_KEY} from '../src/game-store.js';
import {ENCOUNTER_CATALOG} from '../src/data/encounter-catalog.js';
import {arriveGardenCrow,CROW_SPECIES} from '../src/garden-crows.js';

const NOW=Date.UTC(2026,11,30);
const ctx=(panel='diary',view=40)=>({panel,selected:'b1',view,now:NOW,busy:false,pendingReturn:false,crowPending:false});
function act(w,ui,key,action,extra={}){
 const next=commitGuestChoice(w,guestToken(w,ui,{dataset:{guestKey:key,guestAction:action,...extra}}),ui);
 assert.ok(next,action);return validateWorld(next.world);
}
function seed(key){
 let w=createWorld(NOW,42);
 const cue=GUEST_HOMES[key].cues[0];
 w=act(w,ctx('friends'),key,'meet',{guestDestination:key});
 w=act(w,ctx('outdoors'),key,'meet',{guestCue:cue.id});
 w=act(w,ctx('outdoors'),key,'garden-play',{guestCue:cue.id,guestChoice:'watch'});
 assert.ok(encounterSystem.leaveGarden(w,economyToken(w)).changed);
 // Keep a real prior home memory so every trial compares both namespaces.
 w=act(w,ctx('friends'),key,'visit',{guestDestination:key});
 w=act(w,ctx('friend-visit'),key,'home-play',{guestPlay:cue.playId,guestChoice:'watch'});
 w=act(w,ctx('friend-visit'),key,'return');
 return parseSave(serializeWorld(w));
}
const token=(w,mode='other')=>guestGardenRecallToken(w,ctx(),guestGardenDiaryRows(w,'b1')[0].sourceKey,mode);
// Source-bound transaction oracle, NOT proposed production host code or DOM auth.
// Strictly use the native selectGarden clone, validate actual native destination,
// stage ephemeral offer only after it agrees, return unchanged world on any failure.
function attempt(w,t){
 const p=guestGardenRecallPlan(w,ctx(),t);if(!p)return {world:w,reason:'token'};
 const next={...w,encounters:structuredClone(w.encounters)};
 if(!encounterSystem.selectGarden(next,p.gardenId,p).changed)return {world:w,reason:'travel'};
 const a=next.encounters.gardenFriends.attendees;
 if(!a.includes(p.residentId)){
  if(a.length>=4)return {world:w,reason:'capacity'};
  a.push(p.residentId);
 }
 const ui=ctx('outdoors',41), s=next.guestFriendships;
 const intent={...p,arrivedRevision:next.revision,arrivedView:ui.view};
 const offer=guestGardenRecallOffer(next,ui,intent);
 if(!guestGardenProjection(next,s,p.householdId,ui)||!offer)return {world:w,reason:'destination'};
 return {world:validateWorld(next),offer,intent,ui};
}
function parked(key,active){
 const w=seed(key),h=GUEST_HOMES[key],e=ENCOUNTER_CATALOG.find(x=>x.gardenEvent.gardenIds.includes(h.gardenId));
 assert.ok(e);
 assert.ok(encounterSystem.selectGarden(w,h.gardenId,economyToken(w)).changed);
 assert.ok(encounterSystem.observeGarden(w,e.gardenEvent.scene,economyToken(w)).arrived);
 if(active)assert.ok(encounterSystem.open(w,e.id,economyToken(w)).changed);
 assert.ok(encounterSystem.selectGarden(w,'komorebi',economyToken(w)).changed);
 assert.ok(encounterSystem.leaveGarden(w,economyToken(w)).changed);
 validateWorld(w);
 const parked=w.encounters.gardenSessions.find(s=>s.gardenId===h.gardenId);
 assert.equal(w.encounters.queue.length,0);assert.equal(w.encounters.active,null);
 assert.ok(active?parked.active?.id===e.id:parked.queue.includes(e.id));
 return w;
}
function syntheticLocal(w){
 const backup=createWorld(NOW,987),imported=createWorld(NOW,654),map=new Map();
 // Real locked-local store; mocks only localStorage and serialized lock scheduling.
 map.set(STORAGE_KEY,JSON.stringify({format:'buncho-world-with-reset-backup-v1',current:w,backup,beforeImport:imported}));
 let writes=0,tail=Promise.resolve();
 const env={localStorage:{getItem:k=>map.get(k)??null,setItem(k,v){writes++;map.set(k,v);},removeItem:k=>map.delete(k)},navigator:{locks:{request(_key,fn){const next=tail.then(fn);tail=next.catch(()=>{});return next;}}}};
 return {env,raw:()=>map.get(STORAGE_KEY),writes:()=>writes};
}
for(const key of Object.keys(GUEST_HOMES)){
 test(key+' real valid saturated seq cannot promise a new play; preserved diary/home/bytes',()=>{
  const w=seed(key);w.guestFriendships.seq=Number.MAX_SAFE_INTEGER;validateWorld(w);
  const before=serializeWorld(w);
  const row=guestGardenDiaryRows(w)[0];assert.ok(row);assert.equal(guestVisitDiaryProjection(w).length,1);
  // If an old token exists, establish with actual native guestStoryTransition why it is unusable.
  const oldToken=token(w);
  if(oldToken){
   const result=attempt(w,oldToken);assert.ok(result.offer);
   const t=guestToken(result.world,result.ui,{dataset:{guestKey:key,guestAction:'garden-play',guestCue:result.offer.cueId,guestChoice:'watch'}});
   const denied=guestStoryTransition(result.world,result.world.guestFriendships,t,result.ui);
   assert.equal(denied.reason,'capacity');
  }
  assert.equal(serializeWorld(w),before);
  assert.equal(oldToken,null,'the CTA must not offer a route that cannot complete any new play');
 });
 test(key+' MAX-1 seq and revision rollover preserves prior records and allows one actual choice',()=>{
  const w=seed(key);w.guestFriendships.seq=Number.MAX_SAFE_INTEGER-1;w.revision=Number.MAX_SAFE_INTEGER;validateWorld(w);
  const prior=serializeWorld(w),homes=guestVisitDiaryProjection(w);
  const result=attempt(w,token(w));assert.ok(result.offer);assert.equal(result.world.revision,0);
  assert.equal(serializeWorld(w),prior);
  const next=act(result.world,result.ui,key,'garden-play',{guestCue:result.offer.cueId,guestChoice:'watch'});
  assert.equal(next.guestFriendships.seq,Number.MAX_SAFE_INTEGER);
  assert.equal(next.revision,1);
  assert.deepEqual(guestVisitDiaryProjection(next),homes);
  assert.ok(encounterSystem.leaveGarden(next,economyToken(next)).changed);
  assert.equal(token(next),null);
 });
 for(const active of [false,true])test(key+' native parked '+(active?'conversation':'queue')+' must not show an impossible CTA',()=>{
  const w=parked(key,active),prior=serializeWorld(w);
  assert.ok(guestGardenDiaryRows(w).length);assert.equal(guestVisitDiaryProjection(w).length,1);
  const oldToken=token(w);
  if(oldToken){const proposed=attempt(w,oldToken);assert.equal(proposed.reason,'destination');assert.equal(proposed.world,w);}
  assert.equal(serializeWorld(w),prior);
  assert.equal(oldToken,null,'the saved destination has an unresolved real encounter');
  const h=GUEST_HOMES[key],e=ENCOUNTER_CATALOG.find(x=>x.gardenEvent.gardenIds.includes(h.gardenId));
  assert.ok(encounterSystem.selectGarden(w,h.gardenId,economyToken(w)).changed);
  if(!active)assert.ok(encounterSystem.open(w,e.id,economyToken(w)).changed);
  for(const step of e.steps){
   assert.ok(encounterSystem.act(w,w.encounters.active.instanceId,step.action,economyToken(w)).changed);
  }
  assert.ok(encounterSystem.leaveGarden(w,economyToken(w)).changed);validateWorld(w);
  assert.ok(token(w),'ordinary completed encounter re-enables the memory route');
  assert.deepEqual(guestVisitDiaryProjection(w),guestVisitDiaryProjection(parseSave(prior)));
 });
 test(key+' actual native crow at target rolled back inside real store, raw envelope zero writes',async()=>{
  const w=seed(key),garden=GUEST_HOMES[key].gardenId;
  // Use actual crow arrival with the resident in attendance, then travel home.
  assert.ok(encounterSystem.selectGarden(w,garden,economyToken(w)).changed);
  w.encounters.gardenFriends.attendees.push('b1');
  const arrived=arriveGardenCrow(w,CROW_SPECIES[0].id,NOW,{...economyToken(w),gardenId:garden});
  assert.ok(arrived.changed);assert.ok(arrived.hostile);
  assert.ok(encounterSystem.leaveGarden(w,economyToken(w)).changed);
  // Restore only enough energy in this synthetic fixture; the actual crow stays in the save.
  w.birds.find(b=>b.id==='b1').needs.energy=80;validateWorld(w);
  const t=token(w);assert.ok(t);
  const fixture=syntheticLocal(w),before=fixture.raw(),store=await openGameStore(fixture.env);
  assert.equal(store.mode,'locked-local');
  let res;await store.transact(current=>(res=attempt(current,t)).world);
  assert.equal(res.reason,'destination');
  assert.equal(fixture.raw(),before);assert.equal(fixture.writes(),0);store.close();
 });
 test(key+' actual locked-local store: read-only choice, native arrival and play, exact all-world and backup oracle',async()=>{
  const w=seed(key),t=token(w);assert.ok(t);
  const fixture=syntheticLocal(w),before=fixture.raw(),oldEnvelope=JSON.parse(before),store=await openGameStore(fixture.env);
  let plan;
  await store.transact(current=>{assert.ok(guestGardenDiaryRows(current,'b1').length);plan=guestGardenRecallPlan(current,ctx(),t);assert.ok(plan);return current;});
  assert.equal(fixture.raw(),before);assert.equal(fixture.writes(),0);
  // Independent native-only travel oracle: no recall transition, no state/data fabricated.
  const expectArrived={...w,encounters:structuredClone(w.encounters)};
  assert.ok(encounterSystem.selectGarden(expectArrived,plan.gardenId,economyToken(expectArrived)).changed);
  if(!expectArrived.encounters.gardenFriends.attendees.includes('b1'))expectArrived.encounters.gardenFriends.attendees.push('b1');
  validateWorld(expectArrived);
  let arrival;await store.transact(current=>(arrival=attempt(current,t)).world);
  assert.ok(arrival.offer);assert.equal(fixture.writes(),1);
  assert.equal(fixture.raw(),JSON.stringify({...oldEnvelope,current:expectArrived}));
  assert.deepEqual(arrival.world.guestFriendships,w.guestFriendships);
  const cue=GUEST_HOMES[key].cues[1];
  assert.equal(arrival.offer.cueId,cue.id);
  const oracle=act(structuredClone(expectArrived),arrival.ui,key,'garden-play',{guestCue:cue.id,guestChoice:'watch'});
  const played=await store.transact(current=>act(current,arrival.ui,key,'garden-play',{guestCue:arrival.offer.cueId,guestChoice:'watch'}));
  assert.equal(fixture.writes(),2);assert.equal(fixture.raw(),JSON.stringify({...oldEnvelope,current:oracle}));
  assert.deepEqual(guestVisitDiaryProjection(played),guestVisitDiaryProjection(w));
  assert.equal(guestGardenDiaryRows(played)[0].cueId,cue.id);
  assert.equal(guestGardenRecallOffer(played,arrival.ui,arrival.intent),null);
  store.close();
 });
 test(key+' pending encounter in different parked garden does not disable this valid destination',()=>{
  const other=Object.keys(GUEST_HOMES).find(k=>k!==key),w=parked(other,false);
  const h=GUEST_HOMES[key],cue=h.cues[0];
  let current=act(w,ctx('friends'),key,'meet',{guestDestination:key});
  current=act(current,ctx('outdoors'),key,'meet',{guestCue:cue.id});
  current=act(current,ctx('outdoors'),key,'garden-play',{guestCue:cue.id,guestChoice:'watch'});
  assert.ok(encounterSystem.leaveGarden(current,economyToken(current)).changed);
  validateWorld(current);
  const row=guestGardenDiaryRows(current,'b1').find(r=>r.householdId===key);
  const target=guestGardenRecallToken(current,ctx(),row.sourceKey,'same');
  const prior=serializeWorld(current);assert.ok(target);
  const result=attempt(current,target);assert.ok(result.offer);assert.equal(result.offer.cueId,cue.id);
  assert.equal(serializeWorld(current),prior);
  const parkedSession=current.encounters.gardenSessions.find(s=>s.gardenId===GUEST_HOMES[other].gardenId);
  assert.ok(parkedSession.queue.length);
  assert.deepEqual(result.world.encounters.gardenSessions.find(s=>s.gardenId===parkedSession.gardenId),parkedSession);
 });
 test(key+' late two-handle change: stale diary receipt is rejected, newer raw envelope retained',async()=>{
  const w=seed(key),t=token(w);assert.ok(t);
  const fixture=syntheticLocal(w),a=await openGameStore(fixture.env),b=await openGameStore(fixture.env);
  assert.equal(a.mode,'locked-local');assert.equal(b.mode,'locked-local');
  // Actual native other-tab travel, not an invented edit to seq or revision.
  await b.transact(current=>{assert.ok(encounterSystem.selectGarden(current,'komorebi',economyToken(current)).changed);return current;});
  const rawAfterB=fixture.raw(),writes=fixture.writes();assert.equal(writes,1);
  let res;await a.transact(current=>(res=attempt(current,t)).world);
  assert.equal(res.reason,'token');assert.equal(fixture.raw(),rawAfterB);assert.equal(fixture.writes(),writes);
  a.close();b.close();
 });
}
