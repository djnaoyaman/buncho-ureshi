import {createLegacyEdWorld as createWorld} from './fixtures/legacy-ed-world.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBird,validateWorld,serializeWorld,parseSave,economyToken,renameBird,chooseFamilyProtagonist} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {accidentLifeBird} from '../src/life-care.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {guestToken,commitGuestChoice} from '../src/guest-journey.js';
import {guestGardenDiaryRows,guestGardenRecallToken,guestGardenRecallPlan,guestGardenRecallOffer} from '../src/guest-garden-recall.js';
const now=Date.UTC(2026,11,30),make=()=>createWorld(now,42);
const ctx=(panel='diary',selected='b1',extra={})=>({panel,selected,view:12,now,busy:false,pendingReturn:false,crowPending:false,...extra});
const same=(w,run)=>{const old=serializeWorld(w);const out=run();assert.equal(serializeWorld(w),old);return out;};
function act(w,ui,key,action,extra={}){
 const t=guestToken(w,ui,{dataset:{guestKey:key,guestAction:action,...extra}});
 const result=commitGuestChoice(w,t,ui);
 assert.ok(result,action);validateWorld(result.world);return parseSave(serializeWorld(result.world));
}
function prepare(key,index,choice='watch',w=make(),resident='b1'){
 let ui=ctx('friends',resident),cue=GUEST_HOMES[key].cues[index],prior=guestGardenDiaryRows(w);
 w=act(w,ui,key,'meet',{guestDestination:key});ui.panel='outdoors';ui.view++;
 w=act(w,ui,key,'meet',{guestCue:cue.id});ui.view++;
 assert.deepEqual(guestGardenDiaryRows(w),prior);
 w=act(w,ui,key,'garden-play',{guestCue:cue.id,guestChoice:choice});
 assert.ok(encounterSystem.leaveGarden(w,economyToken(w)).changed);
 return parseSave(serializeWorld(w));
}
function arrive(w,p){
 // Mirror existing commitGuestChoice native garden branch, but stage cloned
 // data and authenticate offer after real travel. This is NOT host integration.
 const next={...w,encounters:structuredClone(w.encounters)};
 assert.ok(encounterSystem.selectGarden(next,p.gardenId,p).changed);
 const ids=next.encounters.gardenFriends.attendees;
 if(!ids.includes(p.residentId))ids.push(p.residentId);
 validateWorld(next);
 return next;
}
test('v26 without fixed mark has no rows or link, no hidden namespace or mutation',()=>{
 const w=make();
 same(w,()=>{assert.deepEqual(guestGardenDiaryRows(w),[]);assert.equal(guestGardenRecallToken(w,ctx(),'f3g:b1','same'),null);});
 assert.equal(Object.hasOwn(w,'guestFriendships'),false);
});
for(const [key,h] of Object.entries(GUEST_HOMES))for(let index=0;index<2;index++)for(const choice of ['chat','watch','play']){
 test(key+' '+h.cues[index].id+' '+choice+' same/other native travel and committed next choice',()=>{
  const w=prepare(key,index,choice),ui=ctx(),[r]=guestGardenDiaryRows(w,'b1');
  assert.equal(r.cueId,h.cues[index].id);assert.equal(r.choice,choice);
  assert.equal(r.speakerId,h.cues[index].speakerId);assert.equal(r.residentId,'b1');assert.equal(r.gardenId,h.gardenId);
  assert.equal(r.residentName,'エド'); // existing same-name resident remains distinct
  for(const mode of ['same','other']){
   const p=same(w,()=>guestGardenRecallPlan(w,ui,guestGardenRecallToken(w,ui,r.sourceKey,mode)));
   assert.ok(p);const offerCue=h.cues[mode==='same'?index:1-index];
   assert.equal(p.offerCueId,offerCue.id);
   const arrived=arrive(w,p),out=ctx('outdoors','b1',{view:13});
   const intent={...p,arrivedRevision:arrived.revision,arrivedView:out.view};
   // Arrival does not claim an interaction, change any prior save/bookmark, or force a choice.
   for(const k of Object.keys(w))if(!['revision','encounters'].includes(k))assert.deepEqual(arrived[k],w[k]);
   assert.equal(arrived.guestFriendships,w.guestFriendships);
   const cue=same(arrived,()=>guestGardenRecallOffer(arrived,out,intent));
   assert.equal(cue.cueId,offerCue.id);assert.equal(cue.playId,offerCue.playId);assert.equal(cue.speakerId,offerCue.speakerId);
   assert(!Object.hasOwn(cue,'residentLine'));assert(!Object.hasOwn(cue,'choice'));
   // Only a genuine following native action creates the replacement lastGarden.
   const played=act(arrived,out,key,'garden-play',{guestCue:offerCue.id,guestChoice:'watch'});
   assert.deepEqual(played.guestFriendships.homes[key][0].invitation,w.guestFriendships.homes[key][0].invitation);
   assert.deepEqual(played.guestFriendships.homes[key][0].lastVisit,w.guestFriendships.homes[key][0].lastVisit);
   assert.equal(played.guestFriendships.homes[key][0].lastGarden.cueId,offerCue.id);
   assert.equal(played.guestFriendships.homes[key][0].lastGarden.choice,'watch');
   for(const k of Object.keys(arrived))if(!['revision','guestFriendships'].includes(k))assert.deepEqual(played[k],arrived[k]);
   assert.equal(guestGardenRecallOffer(played,out,{...intent,arrivedRevision:played.revision}),null);
   assert.notEqual(guestGardenDiaryRows(played)[0].sourceKey,r.sourceKey);
   assert.equal(guestGardenRecallPlan(played,ui,{...p,revision:played.revision}),null);
  }
 });
}
test('forged token, wrong house/topic/name/owner/view/revision/world/seq/visit and restricted UI fail closed',()=>{
 const w=prepare('cockatiel',0),ui=ctx(),[r]=guestGardenDiaryRows(w);
 const t=guestGardenRecallToken(w,ui,r.sourceKey,'same');
 for(const [k,v] of Object.entries({action:'visit',worldId:'wrong',revision:t.revision+1,seq:t.seq+1,view:13,sourceKey:r.sourceKey+'x',mode:'force',decisionKey:'forged',residentId:'b2',householdId:'finches',gardenId:'komugi',cueId:'windmill',gardenVisit:t.gardenVisit+1}))
  same(w,()=>assert.equal(guestGardenRecallPlan(w,ui,{...t,[k]:v}),null,k));
 same(w,()=>assert.equal(guestGardenRecallPlan(w,ui,{...t,mode:'other'}),null));
 assert.equal(guestGardenRecallToken(w,null,r.sourceKey,'same'),null);
 assert.equal(guestGardenRecallToken(w,ctx('diary',null),r.sourceKey,'same'),null);
 for(const p of [{panel:'friends'},{selected:'b2'},{diaryBird:'b2'},{busy:true},{pendingReturn:true},{crowPending:true},{view:13}])
  same(w,()=>assert.equal(guestGardenRecallPlan(w,{...ui,...p},t),null,JSON.stringify(p)));
 for(const p of [{paused:true},{field:{...w.field,place:'friend'}},{guestFriendships:{...w.guestFriendships,worldId:'fake'}}])
  assert.equal(guestGardenRecallToken({...w,...p},ui,r.sourceKey,'same'),null);
 const sick=structuredClone(w);sick.birds[0].needs.food=39;
 assert.equal(guestGardenRecallToken(sick,ui,r.sourceKey,'same'),null);
 const c=guestGardenRecallPlan(w,ui,t),a=arrive(w,c),o=ctx('outdoors','b1',{view:13}),intent={...c,arrivedRevision:a.revision,arrivedView:o.view};
 assert.equal(guestGardenRecallOffer(a,null,intent),null);
 for(const [k,v] of Object.entries({mode:'other',decisionKey:'wrong',arrivedRevision:a.revision+1,arrivedView:14,offerCueId:'windmill',offerPlayId:'windmill-observation',offerSpeakerId:'kibi',sourceKey:r.sourceKey+'x',expectedGardenVisit:c.expectedGardenVisit+1,residentId:'b2'}))
  same(a,()=>assert.equal(guestGardenRecallOffer(a,o,{...intent,[k]:v}),null,k));
});
test('all returned DTO arrays are detached, malformed historical source never recovered or mixed by name',()=>{
 const w=prepare('finches',1),[row]=guestGardenDiaryRows(w);
 same(w,()=>{row.guestIds.push('edo-cockatiel');row.residentName='wrong';assert.equal(guestGardenDiaryRows(w)[0].guestIds.length,2);});
 const corrupt=structuredClone(w);corrupt.guestFriendships.homes.finches[0].lastGarden.speakerId='kibi';
 assert.deepEqual(guestGardenDiaryRows(corrupt),[]);
 const old=structuredClone(w);delete old.guestFriendships;
 assert.deepEqual(guestGardenDiaryRows(old),[]);
});

test('same-name resident and NPC, selected vs focused owner and archived predecessor are never conflated',()=>{
 let w=make(),other=createBird(w,{name:'エド',home:'resident',sex:'female'});
 w=prepare('cockatiel',0,'watch',w,'b1');
 const one=guestGardenDiaryRows(w,'b1')[0];
 assert.deepEqual(guestGardenDiaryRows(w,other.id),[]);
 assert.equal(guestGardenRecallToken(w,ctx('diary',other.id),one.sourceKey,'same'),null);
 assert.ok(guestGardenRecallToken(w,ctx('diary',other.id,{diaryBird:'b1'}),one.sourceKey,'same'));
 w=prepare('finches',1,'play',w,other.id);
 const two=guestGardenDiaryRows(w,other.id)[0];
 assert.notEqual(one.sourceKey,two.sourceKey);
 assert.deepEqual(guestGardenDiaryRows(w,'b1'),[one]);
 assert.equal(guestGardenRecallToken(w,ctx('diary','b1'),two.sourceKey,'other'),null);
 for(const id of ['edo-cockatiel','エド','awa','b999'])assert.deepEqual(guestGardenDiaryRows(w,id),[]);
 renameBird(w,'b1','<img src=x>&"');
 assert.equal(guestGardenDiaryRows(w,'b1')[0].sourceKey,one.sourceKey);
 assert.equal(guestGardenDiaryRows(w,'b1')[0].residentName,'<img src=x>&"'); // host must escape
 assert.ok(accidentLifeBird(w,'b1',now));
 assert.ok(chooseFamilyProtagonist(w,other.id,{...economyToken(w),fromId:'b1'},now).changed);
 let old=w.birds.find(x=>x.id==='b1');
 assert.equal(guestGardenRecallToken(w,ctx(),one.sourceKey,'same'),null);
 w.archive.push(old);w.birds=w.birds.filter(x=>x.id!=='b1');validateWorld(w);
 assert.equal(guestGardenDiaryRows(w,'b1')[0].sourceKey,one.sourceKey);
 assert.equal(guestGardenRecallToken(w,ctx(),one.sourceKey,'same'),null);
 assert.equal(guestGardenRecallToken(w,ctx('diary',other.id),one.sourceKey,'same'),null);
 assert.ok(guestGardenRecallToken(w,ctx('diary',other.id),two.sourceKey,'same'));
});

