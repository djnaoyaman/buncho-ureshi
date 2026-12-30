import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,validateWorld,serializeWorld,parseSave,economyToken,friendHomeHost,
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
import {guestMoment} from '../src/guest-moment.js';
import {existsSync} from 'node:fs';
for(const [key,h] of Object.entries(GUEST_HOMES)){
 for(const cue of h.cues)for(const method of ['watch','chat','play']){
  test([key,cue.id,method].join(' '),()=>{
   let w=make(),s=initialGuestFriendships(w);
   const check=(context,choice,other=key==='finches'?'cockatiel':'finches')=>{
    const ui=ctx(context==='garden'?'outdoors':context==='visit'?'friend-visit':'friends');
    const bytes=serializeWorld(w),state=JSON.stringify(s),moment=guestMoment(w,s,key,ui,context);
    assert.equal(moment?.speakerId,cue.speakerId);
    assert.equal(moment.playId,cue.playId);assert.equal(moment.choice,choice);
    assert.equal(guestMoment(w,s,other,ui,context),null);
    assert.equal(guestMoment(w,s,key,{...ui,selected:'edo-cockatiel'},context),null);
    const photos=m=>m.portraits||m.actors.filter(a=>a.role==='fixed-friend').map(a=>a.sprite);
    assert.deepEqual(photos(moment).map(p=>p.id).sort(),[...h.hostIds].sort());
    for(const p of photos(moment)){
     assert.ok(existsSync('public/game-art/guest-friends/'+p.file));assert.equal(p.mirrored,false);
     assert.equal(p.species,GUEST_BIRDS[p.id].speciesId);
     if(p.id==='edo-cockatiel'){
      assert.equal(p.file,context==='memory'?'edo-cockatiel-front.webp':
        cue.id==='whistle'?'edo-cockatiel-crest-up.webp':'edo-cockatiel-crest-relaxed.webp');
     }
     if(p.id==='kibi'&&context!=='memory'&&cue.id==='little-song')assert.equal(p.file,'kibi-listen.webp');
    }
    assert.ok(photos(guestMoment(w,s,key,ui,context,[])).every(p=>p.kind==='label'));
    if(context!=='memory'){
     assert.equal(moment.cue.kind,{'little-song':'song','swaying-stalks':'wheat',whistle:'call',windmill:'windmill'}[cue.id]);
     assert.equal(moment.actors.find(a=>a.role==='resident')?.id,'b1');
     if(choice==='watch')assert.ok(['observe','look-from-here'].includes(moment.actors.at(-1).gesture));
     assert.ok(!moment.actors.some(a=>a.gesture==='reply'&&choice==='watch'));
    }
    assert.equal(serializeWorld(w),bytes);assert.equal(JSON.stringify(s),state);
   };
   enter(w,key);s=gardenAct(w,s,key,'meet',{cueId:cue.id}).state;
   [w,s]=roundtrip(w,s);assert.equal(guestMoment(w,s,key,ctx('outdoors'),'garden'),null);
   s=gardenAct(w,s,key,'garden-play',{cueId:cue.id,choice:method}).state;
   check('garden',method);leave(w);[w,s]=roundtrip(w,s);
   let last;
   for(const how of ['watch','together']){
    s=start(w,s,key);[w,s]=roundtrip(w,s);
    const visit=guestVisitProjection(w,s,ctx('friend-visit'));
    assert.equal(visit.suggestedPlayId,cue.playId);
    assert.equal(visit.previous?.choice,last);
    assert.equal(guestMoment(w,s,key,ctx('friend-visit'),'visit'),null);
    s=play(w,s,key,visit.suggestedPlayId,how).state;
    check('visit',how);s=back(w,s,key);[w,s]=roundtrip(w,s);
    check('memory',how);last=how;
   }
  });
 }
}
