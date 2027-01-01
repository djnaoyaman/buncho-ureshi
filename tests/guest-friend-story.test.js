import {createLegacyEdWorld as createWorld} from './fixtures/legacy-ed-world.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBird,validateWorld,serializeWorld,parseSave,economyToken,friendHomeHost,
 travelTo,fieldBirds,rememberFriendVisit,chooseFamilyProtagonist} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {arriveGardenRaptor} from '../src/garden-raptors.js';
import {arriveGardenCrow} from '../src/garden-crows.js';
import {accidentLifeBird,lifeStatus} from '../src/life-care.js';
import {GARDENS} from '../src/data/gardens.js';
import {guestCard,guestRoute,guestHouseCards} from '../src/guest-home-route.js'; // director v2
import {GUEST_BIRDS,GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {initialGuestFriendships,validateGuestFriendships,guestStoryTransition,
 guestInvitationProjection,guestGardenProjection,guestVisitProjection,guestMemoryCandidate} from '../src/guest-friend-story.js';

const NOW=Date.UTC(2026,11,30),make=()=>createWorld(NOW,42);
const ctx=(panel='friends',selected='b1',extra={})=>({panel,selected,view:12,busy:false,pendingReturn:false,crowPending:false,now:NOW,...extra});
const tok=(w,s,key,action,extra={},ui=ctx())=>({worldId:w.worldId,revision:w.revision,seq:s.seq,view:ui.view,key,action,birdId:ui.selected,...extra});
const clone=structuredClone;
const validated=w=>{assert.doesNotThrow(()=>validateWorld(w));return w;};
const frozen=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(frozen);Object.freeze(x);}return x;};
const enter=(w,key,id='b1')=>{
 const h=GUEST_HOMES[key];
 assert.equal(encounterSystem.enterGarden(w,economyToken(w),id).changed,true);
 if(w.encounters.garden.id!==h.gardenId)assert.equal(encounterSystem.selectGarden(w,h.gardenId,economyToken(w)).changed,true);
 assert.ok(w.encounters.gardenFriends.attendees.includes(id));validated(w);
};
const leave=w=>{assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);validated(w);};
const act=(w,s,key,action,extra={},ui=ctx(),want=true)=>{
 const wb=JSON.stringify(w),sb=JSON.stringify(s),canonical=serializeWorld(w);
 const r=guestStoryTransition(w,s,tok(w,s,key,action,extra,ui),ui);
 assert.equal(r.changed,want,JSON.stringify(r));
 assert.equal(JSON.stringify(w),wb);assert.equal(JSON.stringify(s),sb);
 assert.equal(serializeWorld(w),canonical);validated(w);
 if(want){assert.notEqual(r.state,s);assert.equal(validateGuestFriendships(r.state,w),r.state);}
 else assert.equal(r.state,s);
 return r;
};
const gardenAct=(w,s,key,action,extra={},id='b1',want=true)=>act(w,s,key,action,{
 gardenVisit:w.encounters.garden.visits[GUEST_HOMES[key].gardenId],...extra
},ctx('outdoors',id),want);
const invite=(w,s,key,id='b1',index=0,choice='watch')=>{
 const cue=GUEST_HOMES[key].cues[index].id;
 enter(w,key,id);s=gardenAct(w,s,key,'meet',{cueId:cue},id).state;
 s=gardenAct(w,s,key,'garden-play',{cueId:cue,choice},id).state;
 leave(w);return s;
};
const start=(w,s,key,id='b1')=>act(w,s,key,'start-visit',{},ctx('friends',id)).state;
const play=(w,s,key,playId,choice,id='b1')=>act(w,s,key,'home-play',{playId,choice,visitNo:s.active.visitNo},ctx('friend-visit',id));
const back=(w,s,key,id='b1',extra={})=>act(w,s,key,'return',{birdId:s.active.birdId,visitNo:s.active.visitNo},ctx('friend-visit',id,extra)).state;
const roundtrip=(w,s)=>{
 // Candidate-local fixture, NOT production migration. The strict v26 world remains separate.
 const original=serializeWorld(w);const packet=JSON.parse(JSON.stringify({legacy:JSON.parse(original),guestFriendships:s}));
 const reloaded=parseSave(JSON.stringify(packet.legacy));
 assert.deepEqual(reloaded,w);assert.equal(serializeWorld(reloaded),original);
 assert.deepEqual(validateGuestFriendships(packet.guestFriendships,reloaded),s);
 return [reloaded,packet.guestFriendships];
};
test('real v26 strict old world remains unchanged; no hidden migration or guest roster insertion',()=>{
 const w=make(),before=serializeWorld(w),old=JSON.parse(before),s=initialGuestFriendships(w);
 assert.equal(w.version,26);assert.equal(w.encounters.gardenFriends.version,2);assert.equal(w.encounters.raptor.active,null);
 assert.equal(w.birds[0].name,'エド');assert.deepEqual(old,w);assert.deepEqual(parseSave(before),w);
 assert.deepEqual(guestInvitationProjection(w,s,'b1'),{finches:false,cockatiel:false});
 assert.throws(()=>validateWorld({...w,guestFriendships:s})); // host owns version migration
 assert.equal(serializeWorld(w),before);assert.equal(GARDENS.length,35);
 assert.equal(GUEST_BIRDS.awa.sex,'female');assert.equal(GUEST_BIRDS.kibi.sex,'male');
 assert.equal(GUEST_BIRDS['edo-cockatiel'].speciesId,'cockatiel');
 for(const id of Object.keys(GUEST_BIRDS)){assert.equal(friendHomeHost(w,id),null);assert.equal(fieldBirds(w).some(b=>b.id===id),false);}
 roundtrip(w,s);
});
for(const key of Object.keys(GUEST_HOMES)){
 const h=GUEST_HOMES[key];
 for(const [index,cue] of h.cues.entries())for(const choice of ['chat','watch','play']){
  test(`${key} ${cue.id} / ${choice}: meet, stop, reload, invite, leave and visit; real route boolean`,()=>{
   let w=make(),s=initialGuestFriendships(w);
   const ui=ctx(),routeToken={key,action:'meet',view:ui.view,worldId:w.worldId,revision:w.revision,birdId:'b1'};
   const projection=guestInvitationProjection(w,s,'b1');
   assert.equal(guestCard(key,projection[key]).action,'meet');
   assert.deepEqual(guestRoute(w,routeToken,projection[key],ui),{kind:'select-garden',key,gardenId:h.gardenId,birdId:'b1'});
   act(w,s,key,'start-visit',{},ui,false);
   enter(w,key);
   assert.equal(guestGardenProjection(w,s,key,ctx('outdoors')).stage,'new');
   s=gardenAct(w,s,key,'meet',{cueId:cue.id}).state;
   assert.deepEqual(guestGardenProjection(w,s,key,ctx('outdoors')).firstMeeting.companionIds,['b1']);
   assert.equal(guestGardenProjection(w,s,key,ctx('outdoors')).firstMeeting.speakerId,cue.speakerId);
   leave(w);[w,s]=roundtrip(w,s);enter(w,key);
   assert.equal(guestGardenProjection(w,s,key,ctx('outdoors')).stage,'met');
   const r=gardenAct(w,s,key,'garden-play',{cueId:cue.id,choice});
   assert.equal(r.kind,'invited');assert.equal(r.choice,choice);s=r.state;
   const invited=guestInvitationProjection(w,s,'b1');
   assert.equal(invited[key],true);assert.equal(invited[key==='finches'?'cockatiel':'finches'],false);
   act(w,s,key,'start-visit',{},ui,false); // must return first
   leave(w);[w,s]=roundtrip(w,s);
   const card=guestCard(key,guestInvitationProjection(w,s,'b1')[key]);
   assert.equal(card.action,'visit');assert.deepEqual(card.hosts,h.hostIds);
   assert.deepEqual(guestRoute(w,{...routeToken,action:'visit',revision:w.revision},true,ui),
    {kind:'guest-home',key,birdId:'b1'});
   s=start(w,s,key);
   const visible=guestVisitProjection(w,s,ctx('friend-visit'));
   assert.equal(visible.suggestedPlayId,cue.playId);assert.deepEqual(visible.guestIds,h.hostIds);
   assert.equal(guestMemoryCandidate(w,s,key,'b1'),null);
   // A different activity and watch/together both become actual distinct records.
   const chosen=h.plays[1-index],mode=choice==='watch'?'watch':'together';
   const result=play(w,s,key,chosen.id,mode);s=result.state;
   assert.equal(result.memory.playId,chosen.id);assert.equal(result.memory.choice,mode);
   assert.equal(result.memory.speakerId,chosen.speakerId);assert.deepEqual(result.memory.guestIds,h.hostIds);
   assert.deepEqual(result.memory.residentIds,['b1']);
   assert.deepEqual(result.memory,guestMemoryCandidate(w,s,key,'b1'));
   [w,s]=roundtrip(w,s);
   assert.equal(guestVisitProjection(w,s,ctx('friend-visit')).status,'spent');
   s=back(w,s,key);[w,s]=roundtrip(w,s);
   s=start(w,s,key);const again=guestVisitProjection(w,s,ctx('friend-visit'));
   assert.equal(again.suggestedPlayId,chosen.id);assert.equal(again.previous.choice,mode);
   assert.equal(again.previous.speakerId,chosen.speakerId);
   assert.equal(again.visitNo,2);
   const second=play(w,s,key,cue.playId,mode==='watch'?'together':'watch');
   assert.notEqual(second.memory.memoryKey,result.memory.memoryKey);
   assert.notEqual(second.memory.playId,result.memory.playId);
   s=back(w,second.state,key);
   assert.equal(s.active,null);
  });
 }
}
test('both invitations project into director v2 common cards, with two independent addresses and 3 hosts',()=>{
 const w=make();let s=initialGuestFriendships(w);
 s=invite(w,s,'finches');s=invite(w,s,'cockatiel');
 assert.deepEqual(guestInvitationProjection(w,s,'b1'),{finches:true,cockatiel:true});
 const html=guestHouseCards(guestInvitationProjection(w,s,'b1'));
 assert.equal(html.match(/data-guest-action="visit"/g).length,2);
 assert.equal(html.match(/<image /g).length,3);
 assert.equal(html.includes('edo-cockatiel-front.webp'),true);
 s=start(w,s,'finches');act(w,s,'cockatiel','start-visit',{},ctx(),false);
 s=back(w,s,'finches');s=start(w,s,'cockatiel');assert.equal(s.active.key,'cockatiel');
});
test('short visit can stop immediately; only actual choice produces a memory',()=>{
 let w=make(),s=invite(w,initialGuestFriendships(w),'finches');
 s=start(w,s,'finches');[w,s]=roundtrip(w,s);
 assert.equal(guestVisitProjection(w,s,ctx('friend-visit')).status,'arrived');
 s=back(w,s,'finches');assert.equal(guestMemoryCandidate(w,s,'finches','b1'),null);
 s=start(w,s,'finches');assert.equal(guestVisitProjection(w,s,ctx('friend-visit')).visitNo,2);
});
test('no repeat reward, no replayed token, no duplicate memory on repeated choice',()=>{
 const w=make();let s=invite(w,initialGuestFriendships(w),'finches');
 s=start(w,s,'finches');
 const ui=ctx('friend-visit'),t=tok(w,s,'finches','home-play',{visitNo:1,playId:'song-echo',choice:'watch'},ui);
 const r=guestStoryTransition(frozen(w),frozen(s),t,ui);assert.equal(r.changed,true);
 assert.equal(guestStoryTransition(w,r.state,t,ui).reason,'stale');
 const fresh={...t,seq:r.state.seq};assert.equal(guestStoryTransition(w,r.state,fresh,ui).reason,'already-spent');
 assert.equal(r.state.homes.finches[0].visitCount,1);
});
test('existing garden story can reconnect with another cue without overwriting invitation',()=>{
 const w=make();let s=invite(w,initialGuestFriendships(w),'finches');
 const first=clone(s.homes.finches[0].invitation);enter(w,'finches');
 s=gardenAct(w,s,'finches','garden-play',{cueId:'swaying-stalks',choice:'play'}).state;
 assert.deepEqual(s.homes.finches[0].invitation,first);
 assert.equal(s.homes.finches[0].lastGarden.speakerId,'awa');
 gardenAct(w,s,'finches','garden-play',{cueId:'swaying-stalks',choice:'play'},'b1',false);
});
test('same name Edo resident and Edo real friend remain separate; existing visit and journal preserved',()=>{
 const w=make(),f=createBird(w,{name:'エド',stage:'adult',home:'visitor',sex:'male'});
 assert.notEqual(f.id,'edo-cockatiel');assert.equal(w.birds[0].name,f.name);
 assert.ok(travelTo(w,'friend',f.id).changed);assert.equal(friendHomeHost(w,f.id).id,f.id);
 const visit={worldId:w.worldId,hostId:f.id,guestId:'b1',enteredTick:w.field.enteredTick,visitRevision:w.revision};
 const existing=rememberFriendVisit(w,visit,'watch',economyToken(w));assert.ok(existing);
 assert.ok(travelTo(w,'home').changed);validated(w);
 const originalJournal=clone(w.journal),originalBirds=clone(w.birds),originalGarden=clone(w.encounters.gardenFriends.regulars);
 let s=invite(w,initialGuestFriendships(w),'cockatiel');s=start(w,s,'cockatiel');
 const before=serializeWorld(w);s=play(w,s,'cockatiel','whistle-echo','together').state;s=back(w,s,'cockatiel');
 assert.equal(serializeWorld(w),before);assert.deepEqual(w.journal,originalJournal);assert.deepEqual(w.birds,originalBirds);
 assert.deepEqual(w.encounters.gardenFriends.regulars,originalGarden);
 assert.equal(friendHomeHost(w,'edo-cockatiel'),null);assert.throws(()=>travelTo(w,'friend','edo-cockatiel'));
});
test('two real residents of the same name keep per-individual invitation and memory',()=>{
 const w=make(),b=createBird(w,{name:'エド',home:'resident',sex:'male'});validated(w);
 let s=invite(w,initialGuestFriendships(w),'finches');
 assert.deepEqual(guestInvitationProjection(w,s,b.id),{finches:false,cockatiel:false});
 act(w,s,'finches','start-visit',{},ctx('friends',b.id),false);
 s=invite(w,s,'finches',b.id,1);s=start(w,s,'finches',b.id);
 s=play(w,s,'finches','stalk-observation','watch',b.id).state;
 assert.equal(guestMemoryCandidate(w,s,'finches','b1'),null);
 assert.deepEqual(guestMemoryCandidate(w,s,'finches',b.id).residentIds,[b.id]);
});
test('real lifecycle succession interrupts old visit; old memory stays attributed to old bird, new bird can return and meet',()=>{
 let w=make();const b=createBird(w,{name:'エド',home:'resident',sex:'male'});
 let s=invite(w,initialGuestFriendships(w),'cockatiel');s=start(w,s,'cockatiel');
 s=play(w,s,'cockatiel','whistle-echo','watch').state;
 const old=guestMemoryCandidate(w,s,'cockatiel','b1'),before=clone(s);
 accidentLifeBird(w,'b1',NOW);assert.equal(chooseFamilyProtagonist(w,b.id,{...economyToken(w),fromId:'b1'},NOW).changed,true);
 validated(w);assert.equal(w.protagonist.birdId,b.id);assert.deepEqual(s,before);
 [w,s]=roundtrip(w,s);
 assert.deepEqual(guestInvitationProjection(w,s,b.id),{finches:false,cockatiel:false});
 assert.deepEqual(guestVisitProjection(w,s,ctx('friend-visit',b.id)),{status:'return-required',key:'cockatiel',birdId:'b1',visitNo:1});
 assert.equal(guestMemoryCandidate(w,s,'cockatiel',b.id),null);
 s=back(w,s,'cockatiel',b.id,{pendingReturn:true});
 assert.deepEqual(guestMemoryCandidate(w,s,'cockatiel','b1'),old);
 s=invite(w,s,'cockatiel',b.id,1);s=start(w,s,'cockatiel',b.id);
 assert.equal(guestVisitProjection(w,s,ctx('friend-visit',b.id)).previous,null);
 assert.equal(guestVisitProjection(w,s,ctx('friend-visit',b.id)).suggestedPlayId,'windmill-observation');
});
const freshGarden=()=>{const w=make();enter(w,'finches');return [w,initialGuestFriendships(w)];};
test('actual raptor active, null inactive route, and actual crow arrival block encounter without mutation',()=>{
 for(const hazard of ['raptor','crow']){
  const [w,s]=freshGarden();
  assert.equal(w.encounters.raptor.active,null);assert.ok(guestGardenProjection(w,s,'finches',ctx('outdoors')));
  const result=hazard==='raptor'?arriveGardenRaptor(w,'black-kite',NOW,{...economyToken(w),gardenId:'komugi'}):
   arriveGardenCrow(w,'large-billed-crow',NOW,{...economyToken(w),gardenId:'komugi'});
  assert.equal(result.changed,true);validated(w);
  assert.equal(guestGardenProjection(w,s,'finches',ctx('outdoors')),null);
  gardenAct(w,s,'finches','meet',{cueId:'little-song'},'b1',false);
 }
});
test('actual engine encounter queue and active (not mocked) take priority',()=>{
 const [w,s]=freshGarden();
 for(const scene of ['grass','water','branch','song','quiet']){
  encounterSystem.observeGarden(w,scene,economyToken(w));if(w.encounters.queue.length)break;
 }
 assert.ok(w.encounters.queue.length);validated(w);
 gardenAct(w,s,'finches','meet',{cueId:'little-song'},'b1',false);
 assert.equal(encounterSystem.open(w,w.encounters.queue[0],economyToken(w)).changed,true);validated(w);
 gardenAct(w,s,'finches','meet',{cueId:'little-song'},'b1',false);
});
test('valid health, food, nest, no attendance, wrong garden and pause are rejected',()=>{
 for(const mutate of [
  w=>lifeStatus(w,'b1').condition={kind:'respiratory',sinceAt:NOW,deadlineAt:NOW+86400000},
  w=>w.birds[0].needs.food=39,w=>w.birds[0].needs.energy=39,
  w=>w.birds[0].action.kind='nest',w=>w.encounters.gardenFriends.attendees=[],
  w=>encounterSystem.selectGarden(w,'kazaguruma',economyToken(w)),w=>w.paused=true
 ]){
  const [w,s]=freshGarden();mutate(w);validated(w);
  gardenAct(w,s,'finches','meet',{cueId:'little-song'},'b1',false);
 }
});
test('return remains available when actual health becomes unavailable mid-visit',()=>{
 const w=make();let s=invite(w,initialGuestFriendships(w),'finches');s=start(w,s,'finches');
 lifeStatus(w,'b1').condition={kind:'respiratory',sinceAt:NOW,deadlineAt:NOW+86400000};validated(w);
 assert.equal(guestVisitProjection(w,s,ctx('friend-visit')).status,'return-required');
 act(w,s,'finches','home-play',{playId:'song-echo',choice:'together',visitNo:1},ctx('friend-visit'),false);
 s=back(w,s,'finches','b1',{pendingReturn:true,crowPending:true,busy:true});
 assert.equal(s.active,null);assert.equal(guestMemoryCandidate(w,s,'finches','b1'),null);
});
test('strict token and UI: stale revision/world/view/seq/selection/garden visit and invalid host IDs',()=>{
 const [w,s]=freshGarden(),ui=ctx('outdoors'),t=tok(w,s,'finches','meet',{gardenVisit:1,cueId:'little-song'},ui);
 for(const change of [{revision:w.revision-1},{worldId:'other'},{view:13},{seq:1},{birdId:'edo-cockatiel'},
   {birdId:'awa'},{birdId:'b02'},{gardenVisit:2},{key:'__proto__'},{key:'b1'},{key:['finches']},{cueId:'whistle'}]){
  assert.equal(guestStoryTransition(w,s,{...t,...change},ui).changed,false);
 }
 for(const change of [{view:13},{selected:'kibi'},{busy:true},{pendingReturn:true},{crowPending:true},{panel:'friends'},{now:undefined}]){
  assert.equal(guestStoryTransition(w,s,t,{...ui,...change}).changed,false);
 }
 assert.equal(guestStoryTransition(w,s,t,ui).changed,true);
});
test('strict state rejects cross-world, unknown species/household, unknown bird, wrong speaker, bad history and forged invitation',()=>{
 const w=make();let s=invite(w,initialGuestFriendships(w),'finches');s=start(w,s,'finches');
 s=play(w,s,'finches','song-echo','watch').state;
 for(const mutate of [
  x=>x.worldId='other',x=>x.version=2,x=>x.extra=true,
  x=>x.homes.fake=[],x=>x.homes.finches.push(clone(x.homes.finches[0])),
  x=>x.homes.finches[0].birdId='edo-cockatiel',x=>x.homes.finches[0].meeting.speakerId='awa',
  x=>x.homes.finches[0].invitation=null,x=>x.homes.finches[0].invitation.choice='truth',
  x=>x.homes.finches[0].lastGarden.gardenVisit=1000000,x=>x.homes.finches[0].lastVisit.playId='whistle-echo',
  x=>x.homes.finches[0].lastVisit.speakerId='edo-cockatiel',x=>x.homes.finches[0].lastVisit.companionIds=['b1','awa'],
  x=>x.homes.finches[0].lastVisit.visitNo=2,x=>x.active.visitNo=2,x=>x.seq=0,
  x=>x.homes.finches[0].lastVisit.tick=w.tick+1
 ]){
  const bad=clone(s);mutate(bad);assert.throws(()=>validateGuestFriendships(bad,w));
  assert.equal(guestInvitationProjection(w,bad,'b1'),null);
  assert.equal(guestStoryTransition(w,bad,{},ctx()).reason,'invalid-state');
 }
});
test('return rejects other household, other actor or past visit without deleting active session',()=>{
 const w=make();let s=invite(w,initialGuestFriendships(w),'finches');s=start(w,s,'finches');
 act(w,s,'cockatiel','return',{visitNo:1},ctx('friend-visit'),false);
 act(w,s,'finches','return',{visitNo:0},ctx('friend-visit'),false);
 assert.equal(s.active.visitNo,1);
});

