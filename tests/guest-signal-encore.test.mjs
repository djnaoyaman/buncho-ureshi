// F3-specific actual save bridge. Run only after guest-friend-story exists.
// All scenes are generated from the game's existing synthetic world.
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWorld,serializeWorld,parseSave,economyToken,bumpRevision} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {GUEST_HOMES,GUEST_GARDEN_CHOICES,GUEST_HOME_CHOICES} from '../src/guest-friend-story-data.js';
import {initialGuestFriendships,guestStoryTransition,validateGuestFriendships} from '../src/guest-friend-story.js';
import {openHomeEncore as open,currentHomeEncore as current,answerHomeEncore as answer} from '../src/home-signal-encore.js';
import {fixture,native,freezeTree} from './fixtures/signal-encore.mjs';
const NOW=Date.UTC(2026,11,31,5);
for(const [key,h] of Object.entries(GUEST_HOMES))for(const cue of h.cues)for(const gardenChoice of GUEST_GARDEN_CHOICES)for(const visitChoice of GUEST_HOME_CHOICES){
 test(`${key}/${cue.id}/${gardenChoice.id}/${visitChoice}: existing visit, memory, same-name resident and return untouched`,()=>{
  const {w,b,other,c}=fixture('social');w.paused=false;let state=initialGuestFriendships(w);
  assert.equal(b.name,other.name);
  const ctx=panel=>({panel,selected:b.id,view:12,busy:false,pendingReturn:false,crowPending:false,now:NOW});
  function act(panel,action,extra={}){
   const ui=ctx(panel),token={worldId:w.worldId,revision:w.revision,seq:state.seq,view:ui.view,key,action,birdId:b.id,...extra};
   const r=guestStoryTransition(w,state,token,ui);assert.equal(r.changed,true,JSON.stringify(r));
   state=r.state;validateGuestFriendships(state,w);
  }
  assert.equal(encounterSystem.enterGarden(w,economyToken(w),b.id).changed,true);
  if(w.encounters.garden.id!==h.gardenId)assert.equal(encounterSystem.selectGarden(w,h.gardenId,economyToken(w)).changed,true);
  const gardenVisit=w.encounters.garden.visits[h.gardenId];
  act('outdoors','meet',{cueId:cue.id,gardenVisit});
  act('outdoors','garden-play',{cueId:cue.id,gardenVisit,choice:gardenChoice.id});
  assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
  w.guestFriendships=state;b.action={kind:'rest',target:null,startedTick:w.tick};b.needs.food=85;b.needs.energy=85;
  validateWorld(w);const {lead,reply}=native(w,b,'copy'),before=open(w,b,c,lead,reply);
  assert.ok(before);
  act('friends','start-visit');w.guestFriendships=state;validateWorld(w);
  const during=serializeWorld(w);
  assert.equal(open(w,b,c,lead,reply),null);assert.equal(current(w,b,{...c,encoreUsed:true},before),null);
  assert.equal(answer(w,b,{...c,encoreUsed:true},before,before.token,'join'),null);
  assert.equal(serializeWorld(w),during);
  const visitNo=state.active.visitNo;
  act('friend-visit','home-play',{visitNo,playId:cue.playId,choice:visitChoice});w.guestFriendships=state;validateWorld(w);
  const spent=serializeWorld(w);assert.equal(current(w,b,{...c,encoreUsed:true},before),null);assert.equal(serializeWorld(w),spent);
  act('friend-visit','return',{visitNo});w.guestFriendships=state;bumpRevision(w);validateWorld(w);
  const returned=serializeWorld(w);assert.deepEqual(parseSave(returned),w);
  assert.equal(current(w,b,{...c,encoreUsed:true},before),null);
  const fresh={...c,viewKey:'returned-home',turnKey:'fresh-sheet'},n=native(w,b,'stay');
  freezeTree(w);const t=open(w,b,fresh,n.lead,n.reply);assert.ok(t);
  assert.ok(answer(w,b,{...fresh,encoreUsed:true},t,t.token,'rest'));
  assert.equal(current(w,other,{...fresh,encoreUsed:true,selectedId:other.id},t),null);
  assert.equal(serializeWorld(w),returned);
  assert.equal(w.guestFriendships.homes[key][0].lastVisit.choice,visitChoice);
  assert.equal(w.guestFriendships.homes[key][0].lastVisit.playId,cue.playId);
 });
}
