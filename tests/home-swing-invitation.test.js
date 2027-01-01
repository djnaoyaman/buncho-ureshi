import test from 'node:test';
import assert from 'node:assert/strict';
import {SWING_INVITATION_IDS,startSwingInvitation,answerSwingInvitation} from '../src/home-swing-invitation.js';
import {createWorld,createBird,validateWorld,serializeWorld,parseSave,economyToken,bumpRevision} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {initialGuestFriendships,guestStoryTransition,validateGuestFriendships} from '../src/guest-friend-story.js';
const NOW=Date.UTC(2026,11,30);
const mood={
 curious:{preference:'探検',personality:{curiosity:86,sociability:40,caution:18}},
 social:{preference:'おしゃべり',personality:{curiosity:44,sociability:85,caution:20}},
 calm:{preference:'水浴び',personality:{curiosity:35,sociability:32,caution:25}},
 quiet:{preference:'静かな枝',personality:{curiosity:40,sociability:35,caution:90}}
};
const freeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
const context=(phase='initial')=>({phase,viewKey:'native-room/cast/001'});
const item=(world,id)=>{
 const [slot,color,tier]=id.split('-');
 if(!world.decor.inventory.some(x=>x.id===id)) world.decor.inventory.push({id,slot,color,tier});
 world.decor.equipped[slot]=id;
};
function prepare(id,profile='curious',stage='adult'){
 const w=createWorld(NOW,42);w.settings.careSound=false;w.settings.motion=false;w.paused=true;w.decor.lifetimePoints=400;
 const b=stage==='adult'?w.birds[0]:createBird(w,{name:'おもち',stage,home:'resident',color:'silver'});
 b.preference=mood[profile].preference;b.personality={...mood[profile].personality};b.needs.food=85;b.needs.energy=85;
 b.action={kind:'rest',target:null,startedTick:w.tick};item(w,id);validateWorld(w);return {w,b};
}
function tryBoth(w,b,ctx){
 const plan=startSwingInvitation(w,b,ctx);assert.ok(plan);assert.equal(plan.initial.position,'perch');
 assert.equal(plan.initial.angle,0);assert.equal(plan.canStop,true);
 assert.deepEqual(plan.options.map(o=>o.id),['invite','watch']);
 const [invite,watch]=plan.options.map(o=>answerSwingInvitation(w,b,ctx,plan.key,o.id));
 assert.ok(invite);assert.ok(watch);
 return {plan,invite,watch};
}
for(const id of SWING_INVITATION_IDS)for(const profile of Object.keys(mood))for(const stage of ['adult','juvenile']){
 test(`${id}/${profile}/${stage}: optional invitation and watching differ, with frozen native save`,()=>{
  const {w,b}=prepare(id,profile,stage),before=serializeWorld(w);freeze(w);
  for(const phase of ['initial','swap']){
   const {plan,invite,watch}=tryBoth(w,b,context(phase));
   assert.equal(plan.profile,profile);assert.equal(plan.itemId,id);assert.equal(plan.phase,phase);
   assert.equal(invite.birdId,b.id);assert.equal(watch.birdId,b.id);assert.equal(invite.phase,phase);
   assert.notEqual(invite.line,watch.line);assert.equal(watch.position,'perch');assert.equal(watch.canRock,false);assert.equal(watch.next,'finish');
   assert.equal(invite.position,profile==='quiet'?'perch':'swing-seat');
   assert.equal(invite.canRock,profile!=='quiet');assert.equal(invite.next,profile==='quiet'?'finish':'existing-swing');
   for(const reply of [invite,watch]){assert.equal(reply.angle,0);assert.equal(reply.canStop,true);}
   assert.notDeepEqual([invite.position,invite.pose,invite.signal],[watch.position,watch.pose,watch.signal]);
   if(stage==='juvenile')assert.notEqual(watch.pose,'tilt');
   assert.equal(serializeWorld(w),before);
  }
  assert.equal(serializeWorld(parseSave(before)),before);
 });
}
test('four personality profiles visibly differ without motion/sound: choose from existing turn states',()=>{
 const results=Object.keys(mood).map(profile=>{const {w,b}=prepare(SWING_INVITATION_IDS[0],profile);return tryBoth(w,b,context());});
 assert.equal(new Set(results.map(r=>r.watch.pose)).size,4);
 assert.equal(new Set(results.map(r=>r.watch.line)).size,4);
 assert.notEqual(results[0].invite.position,results[3].invite.position);
 assert.equal(new Set(results.map(r=>r.invite.pose)).size,4);
});
for(const id of SWING_INVITATION_IDS){
 for(const [label,mutate] of [
  ['foreign host',(w)=>{w.field.hostId='other';}],
  ['non-finite energy',(w,b)=>{b.needs.energy=NaN;}],
  ['non-finite food',(w,b)=>{b.needs.food=NaN;}],
  ['low energy',(w,b)=>{b.needs.energy=59;}],
  ['low food',(w,b)=>{b.needs.food=59;}],
  ['not rest',(w,b)=>{b.action.kind='nest';}],
  ['targeted action',(w,b)=>{b.action.target='other';}],
  ['duplicate installed item',(w)=>{w.decor.inventory.push({...w.decor.inventory.find(i=>i.id===id)});}],
  ['changed item',(w)=>{item(w,'swing-sky-cozy');}],
  ['garden open',(w)=>{w.encounters.garden.open=true;}],
  ['pending encounter',(w)=>{w.encounters.queue.push({id:'test-only'});}],
  ['raptor active',(w)=>{w.encounters.raptor.active={hostile:true};}],
  ['unowned perch',(w)=>{w.decor.equipped.perch='perch-test-invalid';}]
 ])test(`${id}: ${label} invalidates old answer and rejects new offer`,()=>{
  const {w,b}=prepare(id),ctx=context(),plan=startSwingInvitation(w,b,ctx);assert.ok(plan);
  mutate(w,b);const before=JSON.stringify(w);freeze(w);
  assert.equal(startSwingInvitation(w,b,ctx),null);assert.equal(answerSwingInvitation(w,b,ctx,plan.key,'invite'),null);
  assert.equal(JSON.stringify(w),before);
 });
 test(`${id}: stale view/revision/phase/individual/selection and invalid choice rejected`,()=>{
  const {w,b}=prepare(id),ctx=context(),plan=startSwingInvitation(w,b,ctx);assert.ok(plan);
  assert.equal(answerSwingInvitation(w,b,{...ctx,viewKey:'new-view'},plan.key,'invite'),null);
  assert.equal(answerSwingInvitation(w,b,context('swap'),plan.key,'invite'),null);
  assert.equal(answerSwingInvitation(w,b,ctx,plan.key,'force'),null);
  assert.equal(startSwingInvitation(w,b,{...ctx,phase:'shop'}),null);
  assert.equal(startSwingInvitation(w,b,{...ctx,viewKey:''}),null);
  assert.equal(startSwingInvitation(w,{...b},ctx),null);
  const other=createBird(w,{name:b.name,stage:'juvenile',home:'resident',color:'silver'});
  other.preference=b.preference;other.personality={...b.personality};other.needs.energy=85;other.needs.food=85;other.action={kind:'rest',target:null,startedTick:w.tick};
  assert.notEqual(other.id,b.id);assert.equal(answerSwingInvitation(w,other,ctx,plan.key,'invite'),null);
  bumpRevision(w);assert.equal(answerSwingInvitation(w,b,ctx,plan.key,'invite'),null);
  assert.ok(startSwingInvitation(w,b,ctx));
 });
}
test('existing dew-window and lovely variants are not duplicated',()=>{
 for(const id of ['swing-sky-cozy','swing-rose-lovely','swing-cream-special']){
  const {w,b}=prepare(id);assert.equal(startSwingInvitation(w,b,context()),null);
 }
});
for(const household of ['finches','cockatiel'])for(const id of SWING_INVITATION_IDS){
 test(`${household}/${id}: real F3 start, play, return; old key rejected; fresh invitation resumes`,()=>{
  const {w,b}=prepare(id,'quiet'),h=GUEST_HOMES[household],cueId=h.cues[0].id;w.paused=false;
  let state=initialGuestFriendships(w);
  const act=(panel,action,extra={})=>{
   const ui={panel,selected:b.id,view:12,busy:false,pendingReturn:false,crowPending:false,now:NOW};
   const token={worldId:w.worldId,revision:w.revision,seq:state.seq,view:ui.view,key:household,action,birdId:b.id,...extra};
   const result=guestStoryTransition(w,state,token,ui);assert.equal(result.changed,true,JSON.stringify(result));state=result.state;
   validateGuestFriendships(state,w);
  };
  assert.equal(encounterSystem.enterGarden(w,economyToken(w),b.id).changed,true);
  if(w.encounters.garden.id!==h.gardenId)assert.equal(encounterSystem.selectGarden(w,h.gardenId,economyToken(w)).changed,true);
  const gardenVisit=w.encounters.garden.visits[h.gardenId];
  act('outdoors','meet',{cueId,gardenVisit});act('outdoors','garden-play',{cueId,gardenVisit,choice:'watch'});
  assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
  w.guestFriendships=state;b.action={kind:'rest',target:null,startedTick:w.tick};b.needs.energy=85;b.needs.food=85;
  validateWorld(w);const ctx=context(),plan=startSwingInvitation(w,b,ctx);assert.ok(plan);
  act('friends','start-visit');w.guestFriendships=state;validateWorld(w);
  assert.equal(w.field.place,'home');assert.ok(w.guestFriendships.active);
  const during=serializeWorld(w);assert.equal(startSwingInvitation(w,b,ctx),null);assert.equal(answerSwingInvitation(w,b,ctx,plan.key,'invite'),null);
  assert.equal(serializeWorld(w),during);
  const visitNo=state.active.visitNo;
  act('friend-visit','home-play',{visitNo,playId:h.plays[0].id,choice:'watch'});w.guestFriendships=state;validateWorld(w);
  assert.equal(startSwingInvitation(w,b,ctx),null);
  act('friend-visit','return',{visitNo});w.guestFriendships=state;bumpRevision(w);validateWorld(w);const returned=serializeWorld(w);freeze(w);
  assert.equal(answerSwingInvitation(w,b,ctx,plan.key,'invite'),null);
  assert.ok(startSwingInvitation(w,b,ctx));assert.equal(tryBoth(w,b,ctx).invite.canRock,false);
  assert.equal(serializeWorld(w),returned);assert.equal(serializeWorld(parseSave(returned)),returned);
 });
}

import {poseGeometry} from '../src/bird-poses.js';
import {renderSwingInvitationPanel} from '../src/home-swing-invitation-ui.js';
for(const profile of Object.keys(mood))for(const stage of ['adult','juvenile'])for(const color of ['white','sakura','cinnamon','silver']){
 test(`${profile}/${stage}/${color}: all static cues have native, nonfallback pose frames`,()=>{
  const {w,b}=prepare(SWING_INVITATION_IDS[0],profile,stage);b.color=color;const {plan,invite,watch}=tryBoth(w,b,context());
  for(const pose of [plan.initial.pose,invite.pose,watch.pose])assert.equal(poseGeometry(b.color,b.stage,pose).pose,pose);
 });
}
for(const profile of Object.keys(mood))for(const phase of ['initial','swap']){
 test(`${profile}/${phase}: panel offers two choices and close; watching shows native pose, not a rock button`,()=>{
  const {w,b}=prepare(SWING_INVITATION_IDS[0],profile);const {plan,invite,watch}=tryBoth(w,b,context(phase));
  const calls=[];const watchScene=dto=>{calls.push(dto);return '<div data-native-scene></div>';};
  b.name='<b>同名</b>';
  const before=renderSwingInvitationPanel(b,plan,null,{watchScene});
  assert.ok(before.includes('data-swing-invitation-action="invite"'));assert.ok(before.includes('data-swing-invitation-action="watch"'));
  assert.ok(before.includes('data-swing-invitation-action="close"'));assert.ok(before.includes('role="status"'));assert.equal(calls[0].angle,0);
  const after=renderSwingInvitationPanel(b,plan,watch,{watchScene});
  assert.ok(after.includes('data-swing-invitation-action="close"'));assert.ok(!after.includes('data-swing-invitation-action="invite"'));
  assert.ok(!after.includes('data-swing-act='));assert.ok(after.includes('&lt;b&gt;同名&lt;/b&gt;'));assert.equal(calls[1].pose,watch.pose);
  assert.equal(calls[1].position,'perch');assert.equal(calls[1].bird,b);assert.equal(calls[1].angle,0);assert.equal(calls[1].gaze,watch.gaze);
  const invited=renderSwingInvitationPanel(b,plan,invite,{watchScene});
  assert.equal(invited==='',invite.canRock);
  const blocked=renderSwingInvitationPanel(b,plan,null,{watchScene,disabled:true});
  assert.equal((blocked.match(/ disabled>/g)||[]).length,3);
  assert.equal(renderSwingInvitationPanel(b,plan,{...watch,birdId:'other'},{watchScene}),'');
  assert.equal(renderSwingInvitationPanel(b,plan,{...watch,key:'stale'},{watchScene}),'');
  assert.equal(renderSwingInvitationPanel(b,plan,{...watch,angle:16},{watchScene}),'');
 });
}

import {lifeStatus} from '../src/life-care.js';
for(const id of SWING_INVITATION_IDS){
 test(`${id}: changing to another valid swing invalidates the old key even without revision change`,()=>{
  const {w,b}=prepare(id),ctx=context(),p=startSwingInvitation(w,b,ctx);assert.ok(p);
  const next=SWING_INVITATION_IDS.find(x=>x!==id);item(w,next);validateWorld(w);freeze(w);
  assert.equal(answerSwingInvitation(w,b,ctx,p.key,'invite'),null);assert.equal(startSwingInvitation(w,b,ctx).itemId,next);
 });
 for(const owner of ['self','other'])test(`${id}: actual ${owner} resident needs treatment; no invitation`,()=>{
  const {w,b}=prepare(id),ctx=context(),p=startSwingInvitation(w,b,ctx);assert.ok(p);
  const affected=owner==='self'?b:createBird(w,{name:'おもち',home:'resident',stage:'juvenile',color:'silver'});
  lifeStatus(w,affected).condition={kind:'injury',sinceAt:NOW,deadlineAt:NOW+86400000};
  validateWorld(w);const save=serializeWorld(w);freeze(w);
  assert.equal(startSwingInvitation(w,b,ctx),null);assert.equal(answerSwingInvitation(w,b,ctx,p.key,'watch'),null);
  assert.equal(serializeWorld(w),save);
 });
}
