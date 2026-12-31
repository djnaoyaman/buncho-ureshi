import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createWorld,createBird,validateWorld,serializeWorld,parseSave,bumpRevision,economyToken} from '../src/engine.js';
import {lifeStatus} from '../src/life-care.js';
import {encounterSystem} from '../src/encounters.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {initialGuestFriendships,guestStoryTransition,validateGuestFriendships} from '../src/guest-friend-story.js';
import {poseGeometry} from '../src/bird-poses.js';
import {SWING_INVITATION_IDS,openSwingTurn,currentSwingTurn,advanceSwingTurn,startSwingInvitation,answerSwingInvitation} from '../src/home-swing-invitation.js';
import {renderSwingTurnPanel} from '../src/home-swing-invitation-ui.js';
const NOW=Date.UTC(2026,11,30);
const hash=s=>createHash('sha256').update(s).digest('hex');
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
import {fixture,profiles} from '../fixtures/swing-turn-r2-fixture.mjs';
const choose=(f,t,id,token=t.token)=>advanceSwingTurn(f.w,f.b,f.ctx,t,token,id);
const visibleReply=t=>[t.stage,t.reply?.position,t.reply?.pose,t.reply?.signal,t.reply?.line,t.options.map(x=>x.id)];
const nativePose=(b,t)=>assert.equal(poseGeometry(b.color,b.stage,t.reply.pose).pose,t.reply.pose);

for(const id of SWING_INVITATION_IDS)for(const profile of Object.keys(profiles))for(const stage of ['adult','juvenile'])for(const phase of ['initial','swap']){
 test(`${id}/${profile}/${stage}/${phase}: actual same-name two-bird cast, distinct choices and exact save`,()=>{
  const f=fixture(id,profile,stage,phase),{w,b,lead,peer,ctx}=f;
  assert.equal(b.stage,stage);assert.equal(lead.name,peer.name);assert.notEqual(lead.id,peer.id);
  const before=serializeWorld(w),backup=serializeWorld(parseSave(before));
  assert.equal(backup,before);freeze(w);
  const offer=openSwingTurn(w,b,ctx);
  assert.ok(offer);assert.ok(Object.isFrozen(offer));assert.ok(Object.isFrozen(offer.options));
  assert.equal(offer.angle,0);assert.equal(offer.rocking,false);
  assert.equal(offer.birdId,b.id);assert.equal(offer.itemId,id);
  assert.deepEqual(offer.options.map(x=>x.id),profile==='quiet'?['invite','watch','gentle','close']:['invite','watch','close']);
  assert.equal(choose(f,offer,'rock'),null);assert.equal(choose(f,offer,'wait'),null);
  const invite=choose(f,offer,'invite'),watch=choose(f,offer,'watch');
  for(const [t,id] of [[invite,'invite'],[watch,'watch']]){
   // The original invite and watch outputs are preserved byte-for-byte.
   const old=startSwingInvitation(w,b,ctx);
   assert.deepEqual(t.reply,answerSwingInvitation(w,b,ctx,old.key,id));
   assert.equal(t.rocking,false);assert.equal(t.angle,0);nativePose(b,t);
   assert.equal(t.nativeAction,null);
   assert.equal(choose(f,t,id),null);
   assert.equal(choose(f,t,'rock',offer.token),null);
  }
  assert.notDeepEqual(visibleReply(invite),visibleReply(watch));
  assert.equal(watch.stage,'finish');assert.equal(watch.nativeCast,null);
  assert.equal(choose(f,watch,'gentle'),null);
  assert.equal(choose(f,watch,'rock'),null);
  let boarded=invite;
  if(profile==='quiet'){
   assert.equal(invite.stage,'finish');assert.equal(invite.nativeCast,null);
   assert.equal(choose(f,invite,'gentle'),null);
   const gentle=choose(f,offer,'gentle');
   assert.equal(gentle.stage,'gentle');assert.equal(gentle.reply.position,'perch');assert.equal(gentle.nativeCast,null);
   assert.equal(gentle.rocking,false);nativePose(b,gentle);
   assert.equal(choose(f,gentle,'gentle'),null);
   assert.equal(choose(f,gentle,'invite'),null);
   assert.equal(choose(f,gentle,'wait',offer.token),null);
   const rest=choose(f,gentle,'rest');
   assert.equal(rest.stage,'finish');assert.equal(rest.reply.pose,'rest');nativePose(b,rest);
   assert.equal(choose(f,rest,'wait'),null);
   boarded=choose(f,gentle,'wait');
   assert.equal(boarded.reply.position,'swing-seat');assert.equal(boarded.reply.choiceId,'wait');
   assert.notDeepEqual(visibleReply(boarded),visibleReply(rest));
   assert.equal(choose(f,boarded,'wait'),null);
   assert.equal(choose(f,boarded,'rock',gentle.token),null);
  }else assert.equal(choose(f,offer,'gentle'),null);
  assert.equal(boarded.stage,'boarded');assert.equal(boarded.nativeAction,null);
  assert.deepEqual(boarded.nativeCast,{riderId:b.id,watcherId:phase==='swap'?lead.id:peer.id,toggleSwap:phase==='swap',angle:0,rocking:false,pose:boarded.reply.pose});
  nativePose(b,boarded);
  const handoff=choose(f,boarded,'rock');assert.equal(handoff.stage,'handoff');
  assert.equal(handoff.nativeAction,'start');assert.equal(handoff.angle,0);assert.equal(handoff.rocking,false);
  assert.equal(choose(f,handoff,'rock'),null);
  const closed=choose(f,boarded,'close');assert.equal(closed.stage,'closed');
  assert.equal(closed.nativeAction,null);assert.equal(choose(f,closed,'rock'),null);
  assert.equal(serializeWorld(w),before);assert.equal(hash(serializeWorld(parseSave(before))),hash(backup));
 });
}
for(const id of SWING_INVITATION_IDS)for(const phase of ['initial','swap'])for(const stage of ['adult','juvenile']){
 test(`${id}/${phase}/${stage}: quieter/tired bird is not made to board by repetitions`,()=>{
  for(const extreme of [false,true]){
   const f=fixture(id,'quiet',stage,phase,extreme?85:68);
   if(extreme)f.b.personality={curiosity:5,sociability:8,caution:99};
   const before=serializeWorld(f.w);freeze(f.w);
   for(let n=1;n<=3;n++){
    const ff={...f,ctx:{...f.ctx,turnKey:'open-'+n}};
    const t=openSwingTurn(ff.w,ff.b,ff.ctx),g=choose(ff,t,'gentle'),r=choose(ff,g,'wait');
    assert.equal(r.stage,'finish');assert.equal(r.reply.position,'perch');assert.equal(r.nativeCast,null);
    assert.equal(choose(ff,r,'wait'),null);assert.equal(choose(ff,r,'rock'),null);
    assert.equal(choose(ff,r,'gentle'),null);
   }
   assert.equal(serializeWorld(f.w),before);
  }
 });
}
for(const phase of ['initial','swap']){
 for(const field of ['alive','visible','tabCurrent','pending','moving','viewKey','turnKey','tabKey','castKey','selectedId','riderId','watcherId','phase']){
  test(`${phase}: ${field} invalidates previous gentle, seat & rock token`,()=>{
   const f=fixture(SWING_INVITATION_IDS[0],'quiet','adult',phase);
   const t=openSwingTurn(f.w,f.b,f.ctx),g=choose(f,t,'gentle'),s=choose(f,g,'wait');
   const val=typeof f.ctx[field]==='boolean'?!f.ctx[field]:field==='phase'?(phase==='initial'?'swap':'initial'):'new-key';
   const bad={...f.ctx,[field]:val};
   assert.equal(currentSwingTurn(f.w,f.b,bad,g),null);
   assert.equal(advanceSwingTurn(f.w,f.b,bad,g,g.token,'wait'),null);
   assert.equal(advanceSwingTurn(f.w,f.b,bad,s,s.token,'rock'),null);
   const absent={...f.ctx};delete absent[field];
   assert.equal(openSwingTurn(f.w,f.b,absent),null);
  });
 }
 for(const [label,mutate] of [
  ['both-health actor',(f)=>{lifeStatus(f.w,f.b).condition={kind:'injury',sinceAt:NOW,deadlineAt:NOW+86400000};}],
  ['other injury',(f)=>{lifeStatus(f.w,f.b===f.lead?f.peer:f.lead).condition={kind:'injury',sinceAt:NOW,deadlineAt:NOW+86400000};}],
  ['other tired',(f)=>{(f.b===f.lead?f.peer:f.lead).needs.energy=59;}],
  ['other hungry',(f)=>{(f.b===f.lead?f.peer:f.lead).needs.food=59;}],
  ['actor low energy',(f)=>{f.b.needs.energy=59;}],
  ['revision',(f)=>{bumpRevision(f.w);}],
  ['other state changed',(f)=>{(f.b===f.lead?f.peer:f.lead).action.kind='nest';}],
  ['outdoors',(f)=>{f.w.encounters.garden.open=true;}],
  ['raptor',(f)=>{f.w.encounters.raptor.active={hostile:true};}],
  ['pending encounter',(f)=>{f.w.encounters.queue.push({id:'synthetic'});}]
 ])test(`${phase}: ${label} invalidates previous gentle and boarded states without writes`,()=>{
  const f=fixture(SWING_INVITATION_IDS[0],'quiet','adult',phase);
  const t=openSwingTurn(f.w,f.b,f.ctx),g=choose(f,t,'gentle'),s=choose(f,g,'wait');
  mutate(f);const before=JSON.stringify(f.w);freeze(f.w);
  assert.equal(choose(f,g,'wait'),null);assert.equal(choose(f,s,'rock'),null);assert.equal(JSON.stringify(f.w),before);
 });
 test(`${phase}: same name is not identity; swapped cast and forged stage rejected`,()=>{
  const f=fixture(SWING_INVITATION_IDS[0],'quiet','adult',phase),t=openSwingTurn(f.w,f.b,f.ctx),g=choose(f,t,'gentle');
  const other=f.b===f.lead?f.peer:f.lead;
  assert.equal(advanceSwingTurn(f.w,other,f.ctx,g,g.token,'wait'),null);
  assert.equal(currentSwingTurn(f.w,f.b,f.ctx,{...g,stage:'boarded'}),null);
  assert.equal(choose(f,{...g,history:['gentle','gentle']},'wait'),null);
  // Rendering/transition recompute canonical reply rather than trusting it.
  const forged={...g,reply:{...g.reply,canRock:true,position:'swing-seat'},nativeAction:'start'};
  assert.equal(currentSwingTurn(f.w,f.b,f.ctx,forged).nativeAction,null);
  assert.equal(currentSwingTurn(f.w,f.b,f.ctx,forged).reply.position,'perch');
  const next={...f.ctx,riderId:f.peer.id,watcherId:f.lead.id,castKey:'changed-cast'};
  assert.equal(currentSwingTurn(f.w,f.b,next,g),null);
 });
}
for(const household of ['finches','cockatiel'])for(const phase of ['initial','swap']){
 test(`${household}/${phase}: real synthetic visit blocks current path; return opens fresh turn only`,()=>{
  const f=fixture(SWING_INVITATION_IDS[0],'quiet','adult',phase),{w,b,ctx}=f;
  const offer=openSwingTurn(w,b,ctx),g=choose(f,offer,'gentle'),seat=choose(f,g,'wait');
  w.paused=false;
  const h=GUEST_HOMES[household],cueId=h.cues[0].id;
  let state=initialGuestFriendships(w);
  const act=(panel,action,extra={})=>{
   const ui={panel,selected:b.id,view:12,busy:false,pendingReturn:false,crowPending:false,now:NOW};
   const token={worldId:w.worldId,revision:w.revision,seq:state.seq,view:ui.view,key:household,action,birdId:b.id,...extra};
   const r=guestStoryTransition(w,state,token,ui);assert.equal(r.changed,true,JSON.stringify(r));state=r.state;
   validateGuestFriendships(state,w);
  };
  assert.equal(encounterSystem.enterGarden(w,economyToken(w),b.id).changed,true);
  if(w.encounters.garden.id!==h.gardenId)assert.equal(encounterSystem.selectGarden(w,h.gardenId,economyToken(w)).changed,true);
  const gardenVisit=w.encounters.garden.visits[h.gardenId];
  act('outdoors','meet',{cueId,gardenVisit});act('outdoors','garden-play',{cueId,gardenVisit,choice:'watch'});
  assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
  w.guestFriendships=state;b.action={kind:'rest',target:null,startedTick:w.tick};b.needs.energy=85;b.needs.food=85;
  validateWorld(w);
  act('friends','start-visit');w.guestFriendships=state;validateWorld(w);
  const during=serializeWorld(w);
  assert.equal(openSwingTurn(w,b,ctx),null);
  assert.equal(choose(f,g,'wait'),null);assert.equal(choose(f,seat,'rock'),null);assert.equal(serializeWorld(w),during);
  const visitNo=state.active.visitNo;
  act('friend-visit','home-play',{visitNo,playId:h.plays[0].id,choice:'watch'});w.guestFriendships=state;
  act('friend-visit','return',{visitNo});w.guestFriendships=state;bumpRevision(w);validateWorld(w);
  // Rebuild native context only after actual return; old invitation never revives.
  for(const x of [f.lead,f.peer]){x.action={kind:'rest',target:null,startedTick:w.tick};x.needs.food=85;x.needs.energy=85;}
  const newCtx={...ctx,viewKey:'after-return',turnKey:'after-return',castKey:'after-return'};
  const returned=serializeWorld(w);freeze(w);
  assert.equal(currentSwingTurn(w,b,newCtx,g),null);
  const fresh=openSwingTurn(w,b,newCtx);assert.ok(fresh);
  assert.equal(serializeWorld(w),returned);
 });
}
for(const id of SWING_INVITATION_IDS)for(const phase of ['initial','swap']){
 test(`${id}/${phase}: static HTML uses branch/seat adapters, no early rock or nested native buttons`,()=>{
  const f=fixture(id,'quiet','juvenile',phase);f.b.name='<同名>';
  const offer=openSwingTurn(f.w,f.b,f.ctx),g=choose(f,offer,'gentle'),s=choose(f,g,'wait'),r=choose(f,g,'rest');
  const calls=[];
  const deps={
   watchScene:x=>{calls.push(['watch',x]);return '<div data-native-watch></div>';},
   boardScene:x=>{calls.push(['board',x]);return '<div data-native-board></div>';}
  };
  const actions=html=>[...html.matchAll(/data-swing-turn-action="([^"]+)"/g)].map(x=>x[1]);
  for(const t of [offer,g,r,s]){
   const html=renderSwingTurnPanel(f.w,f.b,f.ctx,t,deps);
   assert.deepEqual(actions(html),t.options.map(x=>x.id));
   assert.equal(html.includes('data-swing-act='),false);assert.ok(html.includes('role="status"'));
   assert.equal(calls.at(-1)[1].angle,0);assert.equal(calls.at(-1)[0],t===s?'board':'watch');
   if(t.reply)assert.ok(html.includes('&lt;同名&gt;'));
   if(t===s){assert.equal(calls.at(-1)[1].riderId,f.b.id);assert.equal(calls.at(-1)[1].rocking,false);}
  }
  assert.equal(renderSwingTurnPanel(f.w,f.b,f.ctx,s,{...deps,boardScene:undefined}),'');
  assert.equal(renderSwingTurnPanel(f.w,f.b,{...f.ctx,visible:false},g,deps),'');
  assert.equal(renderSwingTurnPanel(f.w,f.b,f.ctx,choose(f,s,'rock'),deps),'');
 });
}
test('solo initial invitation accepts no watcher, never invents a swap',()=>{
 const f=fixture(SWING_INVITATION_IDS[0],'quiet','adult','initial');f.ctx.watcherId=null;
 const t=openSwingTurn(f.w,f.b,f.ctx);assert.ok(t);const seat=choose(f,choose(f,t,'gentle'),'wait');
 assert.equal(seat.nativeCast.watcherId,null);
 assert.equal(openSwingTurn(f.w,f.b,{...f.ctx,phase:'swap'}),null);
});
