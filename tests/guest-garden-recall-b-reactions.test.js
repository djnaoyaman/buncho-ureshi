import {createLegacyEdWorld as createWorld} from './fixtures/legacy-ed-world.js';
// B-F3-recall reaction contract, independent test only. Existing supervisor pure module unchanged.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBird,validateWorld,serializeWorld,parseSave,economyToken} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {guestToken,commitGuestChoice,gardenGuestSheet} from '../src/guest-journey.js';
import {guestMoment} from '../src/guest-moment.js';
import {guestTopicReaction} from '../src/guest-topic-reaction.js';
import {guestGardenDiaryRows,guestGardenRecallToken,guestGardenRecallPlan,guestGardenRecallOffer} from '../src/guest-garden-recall.js';

const now=Date.UTC(2026,11,30);
const profiles={
 quiet:{preference:'静かな枝',personality:{caution:80,curiosity:15,sociability:20}},
 calm:{preference:'水浴び',personality:{caution:30,curiosity:30,sociability:30}},
 curious:{preference:'探検',personality:{caution:20,curiosity:80,sociability:30}},
 social:{preference:'おしゃべり',personality:{caution:20,curiosity:30,sociability:80}}
};
const expect={
 'song-echo':{speaker:'kibi',kind:'song',fixed:'kibi-listen.webp',crest:null},
 'stalk-observation':{speaker:'awa',kind:'wheat',fixed:'awa-watch.webp',crest:null},
 'whistle-echo':{speaker:'edo-cockatiel',kind:'call',fixed:'edo-cockatiel-crest-up.webp',crest:'upright'},
 'windmill-observation':{speaker:'edo-cockatiel',kind:'windmill',fixed:'edo-cockatiel-crest-relaxed.webp',crest:'swept-back'}
};
const ctx=(panel,id,view=12)=>({panel,selected:id,view,now,busy:false,pendingReturn:false,crowPending:false});
const clone=w=>parseSave(serializeWorld(w));
const bytes=w=>serializeWorld(w);
const readonly=(w,fn)=>{const old=bytes(w);const out=fn();assert.equal(bytes(w),old);return out};
function act(w,ui,key,guestAction,fields={}){
 const token=guestToken(w,ui,{dataset:{guestKey:key,guestAction,...fields}});
 assert.ok(token,guestAction);
 const res=commitGuestChoice(w,token,ui);
 assert.ok(res,guestAction);
 validateWorld(res.world);
 return clone(res.world);
}
function assertKeys(a,b,allowed){
 for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
  if(!allowed.includes(k))assert.deepEqual(a[k],b[k],k);
 }
}
function setup(key,cue,style,stage){
 let w=createWorld(now,42);
 const target=stage==='adult'?w.birds[0]:createBird(w,{name:'エド',home:'resident',sex:'male',color:'silver',stage:'juvenile'});
 Object.assign(target,structuredClone(profiles[style]));
 w.settings.motion=false;w.settings.careSound=false;
 validateWorld(w);
 let ui=ctx('friends',target.id);
 w=act(w,ui,key,'meet',{guestDestination:key});
 ui=ctx('outdoors',target.id,13);
 w=act(w,ui,key,'meet',{guestCue:cue.id});
 w=act(w,{...ui,view:14},key,'garden-play',{guestCue:cue.id,guestChoice:style==='social'?'chat':style==='curious'?'play':'watch'});
 assert.ok(encounterSystem.leaveGarden(w,economyToken(w)).changed);
 w=act(w,ctx('friends',target.id,15),key,'visit',{guestDestination:key});
 w=act(w,ctx('friend-visit',target.id,16),key,'home-play',{guestPlay:cue.playId,guestChoice:'watch'});
 w=act(w,ctx('friend-visit',target.id,17),key,'return');
 return {w,id:target.id};
}
function arrive(w,p){
 // Same clone + native selectGarden contract as supervisor's candidate, NOT host wiring.
 const next={...w,encounters:structuredClone(w.encounters)};
 assert.ok(encounterSystem.selectGarden(next,p.gardenId,p).changed);
 const ids=next.encounters.gardenFriends.attendees;
 if(!ids.includes(p.residentId)){assert.ok(ids.length<4);ids.push(p.residentId)}
 validateWorld(next);
 assertKeys(next,w,['revision','encounters']);
 return next;
}
function assertMoment(w,key,id,style,stage,cue,choice,ui){
 const e=expect[cue.playId],state=w.guestFriendships;
 const m=readonly(w,()=>guestMoment(w,state,key,ui,'garden'));
 assert.ok(m);assert.equal(m.playId,cue.playId);assert.equal(m.choice,choice);assert.equal(m.speakerId,e.speaker);assert.equal(m.cue.kind,e.kind);
 const fixed=m.actors.filter(a=>a.role==='fixed-friend'),self=m.actors.at(-1),speaker=fixed.find(a=>a.id===e.speaker);
 assert.deepEqual(fixed.map(a=>a.id).sort(),[...GUEST_HOMES[key].hostIds].sort());
 assert.equal(speaker.sprite.file,e.fixed);assert.equal(speaker.crest,e.crest);
 assert.ok(fixed.every(a=>a.sprite.mirrored===false));
 assert.equal(self.id,id);assert.equal(self.name,'エド');assert.equal(self.stage,stage);
 if(style==='quiet'){assert.equal(self.gesture,'look-from-here');assert.equal(self.foot.x,key==='finches'?309:54);assert.equal(self.foot.y,166)}
 if(choice==='watch'){assert.ok(['observe','look-from-here'].includes(self.gesture))}
 if(choice==='watch'&&style!=='quiet')assert.equal(self.pose,/song|whistle/.test(cue.playId)?'rest':key==='finches'?'left':'right');
 if(choice==='chat'&&style!=='quiet')assert.equal(self.gesture,'reply');
 const fallback=readonly(w,()=>guestMoment(w,state,key,ui,'garden',[]));
 assert.ok(fallback.actors.filter(a=>a.role==='fixed-friend').every(a=>a.sprite.kind==='label'));
 if(key==='cockatiel'){assert.equal(fallback.actors[0].crest,null);assert.ok(!fallback.observation.includes('あたまの はね'))}
 assert.equal(guestMoment(w,state,key,{...ui,selected:'edo-cockatiel'},'garden'),null);
 assert.equal(guestMoment(w,state,key,{...ui,selected:id==='b1'?'b2':'b1'},'garden'),null);
 // Real renderer receives committed pose; no renderer/browser claims before connection.
 const calls=[];
 const html=readonly(w,()=>gardenGuestSheet(w,ui,(color,stage,pose)=>{calls.push({color,stage,pose});return ''},key));
 assert.ok(html.includes('data-guest-action="garden-return"'));
 assert.ok(html.includes(e.fixed));
 assert.ok(html.includes(m.observation));
 assert.ok(html.includes(key==='cockatiel'?'文鳥の <bdi>エド</bdi>':'<bdi>エド</bdi>'));
 assert.deepEqual(calls,[{color:self.color,stage:self.stage,pose:self.pose}]);
 assert.equal(guestTopicReaction({household:key,scene:'garden',gardenId:GUEST_HOMES[key].gardenId,guest:w.birds.find(b=>b.id===id)},cue.playId,'return'),null);
 return {kind:m.cue.kind,observation:m.observation,pose:fixed.map(a=>a.sprite.file).join(',')};
}
for(const [key,h] of Object.entries(GUEST_HOMES))for(const prior of h.cues)for(const style of Object.keys(profiles))for(const stage of ['adult','juvenile']){
 test([key,prior.id,style,stage].join(' '),()=>{
  const {w,id}=setup(key,prior,style,stage),old=bytes(w);
  const row=guestGardenDiaryRows(w,id)[0],ui=ctx('diary',id);
  assert.equal(row.cueId,prior.id);assert.equal(row.residentId,id);
  const results={};
  for(const mode of ['same','other']){
   const p=readonly(w,()=>guestGardenRecallPlan(w,ui,guestGardenRecallToken(w,ui,row.sourceKey,mode)));assert.ok(p);
   const selected=mode==='same'?prior:h.cues.find(c=>c.id!==prior.id);
   const arrived=arrive(w,p),out=ctx('outdoors',id,13);
   const receipt={...p,arrivedRevision:arrived.revision,arrivedView:out.view};
   const offer=readonly(arrived,()=>guestGardenRecallOffer(arrived,out,receipt));
   assert.ok(offer);assert.equal(offer.cueId,selected.id);assert.equal(offer.playId,selected.playId);assert.equal(offer.speakerId,selected.speakerId);
   assert.ok(!Object.hasOwn(offer,'actors')&&!Object.hasOwn(offer,'residentLine')&&!Object.hasOwn(offer,'choice'));
   assert.equal(guestMoment(arrived,arrived.guestFriendships,key,out,'garden'),null);
   assert.equal(bytes(w),old);
   const leave=clone(arrived);
   assert.ok(encounterSystem.leaveGarden(leave,economyToken(leave)).changed);
   assert.deepEqual(leave.guestFriendships,w.guestFriendships);
   assert.equal(guestGardenRecallOffer(leave,{...out,panel:'diary'},receipt),null);
   for(const choice of ['watch','chat','play']){
    const pre=clone(arrived),snapshot=clone(pre);
    const post=act(pre,out,key,'garden-play',{guestCue:selected.id,guestChoice:choice});
    assertKeys(post,snapshot,['revision','guestFriendships']);
    const a=post.guestFriendships.homes[key].find(b=>b.birdId===id);
    const b=w.guestFriendships.homes[key].find(b=>b.birdId===id);
    assert.deepEqual(a.invitation,b.invitation);assert.deepEqual(a.lastVisit,b.lastVisit);
    assert.equal(a.lastGarden.choice,choice);assert.equal(a.lastGarden.cueId,selected.id);assert.equal(a.lastGarden.speakerId,selected.speakerId);
    assert.equal(a.lastGarden.companionIds[0],id);
    assert.equal(guestGardenRecallOffer(post,out,receipt),null);
    const record=guestGardenDiaryRows(post,id)[0];assert.notEqual(record.sourceKey,row.sourceKey);assert.equal(record.choice,choice);
    results[mode+':'+choice]=assertMoment(post,key,id,style,stage,selected,choice,out);
   }
  }
  for(const choice of ['watch','chat','play'])for(const prop of ['kind','observation','pose'])
   assert.notEqual(results['same:'+choice][prop],results['other:'+choice][prop],prop);
  assert.equal(bytes(w),old);
 });
}


