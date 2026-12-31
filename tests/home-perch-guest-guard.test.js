import test from 'node:test';
import assert from 'node:assert/strict';
import {PERCH_DISCOVERY_IDS,startPerchDiscovery,answerPerchDiscovery} from '../src/home-perch-discovery.js';
import {freezeTree} from './fixtures/toy-observation.js';
import {createWorld,validateWorld,serializeWorld,parseSave,economyToken,bumpRevision} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {initialGuestFriendships,guestStoryTransition,validateGuestFriendships} from '../src/guest-friend-story.js';

const NOW=Date.UTC(2026,11,30);
function prepare(id){
 const w=createWorld(NOW,42),bird=w.birds[0];
 bird.preference='静かな枝';bird.personality={curiosity:40,sociability:35,caution:90};
 bird.needs.food=85;bird.needs.energy=85;
 const color=id.split('-')[1];w.decor.inventory.push({id,slot:'perch',color,tier:'cozy'});w.decor.equipped.perch=id;
 validateWorld(w);
 return {w,bird};
}
function context(w,id,source){
 return source==='resting'?{source,resting:true,viewKey:'room/sheet'}:
  {source,picks:[id,w.decor.equipped.bath],viewKey:'room/furniture'};
}
for(const key of ['finches','cockatiel'])for(const id of PERCH_DISCOVERY_IDS)for(const source of ['resting','furniture']){
 test(`${key}/${id}/${source}: true guest visit blocks new plan and stale interaction; return reopens voluntary play`,()=>{
  const {w,bird}=prepare(id),h=GUEST_HOMES[key],cueId=h.cues[0].id;
  let state=initialGuestFriendships(w);
  const act=(panel,action,extra={})=>{
   const ui={panel,selected:bird.id,view:12,busy:false,pendingReturn:false,crowPending:false,now:NOW};
   const token={worldId:w.worldId,revision:w.revision,seq:state.seq,view:ui.view,key,action,birdId:bird.id,...extra};
   const result=guestStoryTransition(w,state,token,ui);
   assert.equal(result.changed,true,JSON.stringify(result));state=result.state;
   validateGuestFriendships(state,w); 
  };
  assert.equal(encounterSystem.enterGarden(w,economyToken(w),bird.id).changed,true);
  if(w.encounters.garden.id!==h.gardenId)assert.equal(encounterSystem.selectGarden(w,h.gardenId,economyToken(w)).changed,true);
  const gardenVisit=w.encounters.garden.visits[h.gardenId];
  act('outdoors','meet',{cueId,gardenVisit});act('outdoors','garden-play',{cueId,gardenVisit,choice:'watch'});
  assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
  w.guestFriendships=state;
  bird.action={kind:'rest',target:null,startedTick:w.tick};bird.needs.energy=85;bird.needs.food=85;
  validateWorld(w);
  const ctx=context(w,id,source),before=serializeWorld(w);
  const plan=startPerchDiscovery(w,bird,ctx);assert.ok(plan);assert.equal(plan.itemId,id);
  const [first,second]=plan.options;
  assert.notEqual(answerPerchDiscovery(w,bird,ctx,plan.key,first.id).line,answerPerchDiscovery(w,bird,ctx,plan.key,second.id).line);
  assert.equal(serializeWorld(w),before);
  act('friends','start-visit');w.guestFriendships=state;validateWorld(w);
  const during=serializeWorld(w);
  // In the recorded guest model a visit remains in the resident's field.
  assert.equal(w.field.place,'home');assert.ok(w.guestFriendships.active);
  assert.equal(startPerchDiscovery(w,bird,ctx),null);
  assert.equal(answerPerchDiscovery(w,bird,ctx,plan.key,first.id),null);
  assert.equal(serializeWorld(w),during);
  const visitNo=state.active.visitNo;
  act('friend-visit','home-play',{visitNo,playId:h.plays[0].id,choice:'watch'});w.guestFriendships=state;validateWorld(w);
  assert.equal(startPerchDiscovery(w,bird,ctx),null);
  act('friend-visit','return',{visitNo});w.guestFriendships=state;bumpRevision(w);validateWorld(w);
  const returned=serializeWorld(w);assert.equal(serializeWorld(parseSave(returned)),returned);freezeTree(w);
  assert.equal(answerPerchDiscovery(w,bird,ctx,plan.key,first.id),null);
  const fresh=startPerchDiscovery(w,bird,ctx);assert.ok(fresh);
  assert.notEqual(fresh.key,plan.key);
  assert.equal(answerPerchDiscovery(w,bird,ctx,fresh.key,second.id).observation.length>0,true);
  assert.equal(serializeWorld(w),returned);
  assert.equal(w.guestFriendships.homes[key][0].lastVisit.choice,'watch');
 });
}
for(const id of PERCH_DISCOVERY_IDS)for(const source of ['resting','furniture']){
 for(const [kind,mutate] of [
  ['wrong host',(w)=>{w.field.hostId='other-host';}],
  ['non-finite energy',(w,b)=>{b.needs.energy=NaN;}],
  ['non-finite food',(w,b)=>{b.needs.food=NaN;}],
  ['duplicate object',w=>{w.decor.inventory.push({...w.decor.inventory.find(i=>i.id===id)});}]
 ])test(`${id}/${source}/${kind}: invalid synthetic projection fails closed`,()=>{
   const {w,bird}=prepare(id),ctx=context(w,id,source);
   const plan=startPerchDiscovery(w,bird,ctx);assert.ok(plan);
   mutate(w,bird);const before=JSON.stringify(w);freezeTree(w);
   assert.equal(startPerchDiscovery(w,bird,ctx),null);
   assert.equal(answerPerchDiscovery(w,bird,ctx,plan.key,plan.options[0].id),null);
   assert.equal(JSON.stringify(w),before);
 });
}
