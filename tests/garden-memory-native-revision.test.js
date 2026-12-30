import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,validateWorld,serializeWorld,parseSave,economyToken,rememberCompanionGarden,rememberCompanionWater,bumpRevision,renameBird} from '../src/engine.js';
import {encounterSystem as es} from '../src/encounters.js';
import {arriveGardenRaptor} from '../src/garden-raptors.js';
import {arriveGardenCrow,CROW_RULES} from '../src/garden-crows.js';
import {lifeStatus,accidentLifeBird} from '../src/life-care.js';
import {companionGardenObservation,companionWaterObservation} from '../src/garden-companion-memory.js';
import {memoryTrailToken as token,compareGardenMemories as compare,memoryTrailOutingProposal as trip} from '../src/garden-memory-trail.js';
import {pairWaterArtDraft as art} from '../src/garden-pair-water-art.js';
import {validateStudioState} from '../src/studio.js';

const NOW=Date.UTC(2026,11,30,13);
const change=(result)=>assert.equal(result.changed,true,JSON.stringify(result));
function native(){
 const w=createWorld(NOW,1234),a=w.birds[0];
 const b=createBird(w,{name:'おもち',stage:'adult',home:'resident',color:'silver'});
 const c=createBird(w,{name:'くるみ',stage:'adult',home:'resident',color:'sakura'});
 a.preference='探検';b.preference='静かな枝';c.preference='水浴び';
 for(const x of [a,b,c]){x.needs.food=85;x.needs.energy=85;x.action={kind:'rest',target:null,startedTick:w.tick};}
 change(es.chooseCompanions(w,[a.id,b.id],economyToken(w)));
 change(es.chooseAccompaniment(w,true,economyToken(w)));
 change(es.selectGarden(w,'komorebi',economyToken(w)));
 const gl=rememberCompanionGarden(w,a.id,'listen',companionGardenObservation(w,{selectedBirdId:a.id}).key,economyToken(w));assert.ok(gl);
 change(es.selectGarden(w,'mizukagami',economyToken(w)));
 const wa=rememberCompanionWater(w,[a.id,b.id],'ripple',companionWaterObservation(w,{selectedBirdId:a.id}).key,economyToken(w));assert.ok(wa);
 change(es.leaveGarden(w,economyToken(w)));validateWorld(w);
 return {w:parseSave(serializeWorld(w)),a:a.id,b:b.id,c:c.id,gl:gl.id,wa:wa.id};
}
const propose=(n,source=n.wa,peer=n.b,t=token(n.w),now=NOW)=>trip(n.w,t,n.a,n.gl,n.wa,source,peer,now);
function verify(n){validateWorld(n.w);assert.equal(serializeWorld(parseSave(serializeWorld(n.w))),serializeWorld(n.w));}
function refused(n,label){verify(n);const before=serializeWorld(n.w);assert.equal(propose(n),null,label);assert.equal(serializeWorld(n.w),before);}

test('canonical createWorld -> actual records -> parseSave has inactive:null and both valid route DTOs',()=>{
 const n=native(),before=serializeWorld(n.w);assert.equal(n.w.encounters.raptor.active,null);assert.equal(n.w.encounters.active,null);
 const cmp=compare(n.w,token(n.w),n.a,n.gl,n.wa);assert.equal(cmp.mode,'two-gardens');
 const a=propose(n,n.gl),b=propose(n,n.wa);
 assert.deepEqual([a.place,a.choice,b.place,b.choice],['komorebi','listen','mizukagami','ripple']);
 for(const p of [a,b])assert.equal(p.needsNativeApproval,true);
 assert.equal(propose(n,n.wa,n.c).peerId,n.c);
 assert.equal(serializeWorld(n.w),before);
});
test('native selected water trip with a new peer records a genuinely new observation; old glade/water history retained',()=>{
 const n=native(),before=structuredClone(n.w.journal),p=propose(n,n.wa,n.c);
 assert.ok(p);
 // Isolated model of commitHomePairGuide after native checks, not actual UI wiring.
 change(es.selectGarden(n.w,p.place,economyToken(n.w)));
 n.w.encounters.gardenFriends.attendees=[p.subjectId,p.peerId];
 const ob=companionWaterObservation(n.w,{selectedBirdId:p.subjectId});
 const newRecord=rememberCompanionWater(n.w,[p.subjectId,p.peerId],p.choice,ob.key,economyToken(n.w));
 assert.ok(newRecord);assert.notEqual(newRecord.id,n.wa);
 assert.deepEqual(newRecord.ids,[n.a,n.c]);
 assert.notDeepEqual(newRecord.data.replies,n.w.journal.find(e=>e.id===n.wa).data.replies);
 change(es.leaveGarden(n.w,economyToken(n.w)));verify(n);
 assert.deepEqual(n.w.journal.slice(0,before.length),before);
 assert.equal(n.w.journal.length,before.length+1);
});
test('native repeat of recorded choice observes normally but does not duplicate an existing journal entry',()=>{
 const n=native(),p=propose(n,n.gl),before=structuredClone(n.w.journal);
 change(es.selectGarden(n.w,p.place,economyToken(n.w)));n.w.encounters.gardenFriends.attendees=[p.subjectId,p.peerId];
 const ob=companionGardenObservation(n.w,{selectedBirdId:p.subjectId});
 const rec=rememberCompanionGarden(n.w,p.subjectId,p.choice,ob.key,economyToken(n.w));
 assert.equal(rec.id,n.gl);change(es.leaveGarden(n.w,economyToken(n.w)));verify(n);assert.deepEqual(n.w.journal,before);
});
test('native active raptor object remains after coming home and prevents proposal',()=>{
 const n=native();change(es.selectGarden(n.w,'mizukagami',economyToken(n.w)));
 change(arriveGardenRaptor(n.w,'osprey',NOW,{...economyToken(n.w),gardenId:'mizukagami'}));
 change(es.leaveGarden(n.w,economyToken(n.w)));assert.ok(n.w.encounters.raptor.active);refused(n,'raptor');
});
function pendingGuest(n,active){
 const entry=es.catalog.find(e=>e.gardenEvent?.gardenIds?.length);assert.ok(entry);
 change(es.selectGarden(n.w,entry.gardenEvent.gardenIds[0],economyToken(n.w)));
 change(es.observeGarden(n.w,entry.gardenEvent.scene||'grass',economyToken(n.w)));
 assert.ok(n.w.encounters.queue.length);
 if(active)change(es.open(n.w,n.w.encounters.queue[0],economyToken(n.w)));
 change(es.leaveGarden(n.w,economyToken(n.w)));return n;
}
test('native ongoing queued guest while at home refuses',()=>{const n=pendingGuest(native(),false);assert.ok(n.w.encounters.queue.length);refused(n,'queue');});
test('native ongoing active guest while at home refuses',()=>{const n=pendingGuest(native(),true);assert.ok(n.w.encounters.active);refused(n,'active');});
test('native crow visiting / retreat, missing explicit clock, other place and expired crow',()=>{
 const n=native();change(es.selectGarden(n.w,'mizukagami',economyToken(n.w)));
 change(arriveGardenCrow(n.w,'large-billed-crow',NOW,{...economyToken(n.w),gardenId:'mizukagami'}));
 change(es.leaveGarden(n.w,economyToken(n.w)));
 // Isolate crow itself from its energy effect; energy is healthy in this synthetic branch.
 n.w.birds.find(x=>x.id===n.a).needs.energy=85;verify(n);
 const before=serializeWorld(n.w);
 assert.equal(propose(n,n.wa,n.b,token(n.w),NOW+1),null);
 assert.equal(propose(n,n.wa,n.b,token(n.w),NOW+CROW_RULES.visitMs+1),null);
 assert.equal(trip(n.w,token(n.w),n.a,n.gl,n.wa,n.wa,n.b),null);
 assert.ok(propose(n,n.gl,n.b,token(n.w),NOW+1));
 assert.ok(propose(n,n.wa,n.b,token(n.w),NOW+CROW_RULES.retreatMs));
 assert.equal(serializeWorld(n.w),before);
});
for(const [label,apply] of [
 ['food',(n)=>n.w.birds.find(x=>x.id===n.a).needs.food=59],
 ['energy',(n)=>n.w.birds.find(x=>x.id===n.b).needs.energy=59],
 ['native illness of selected bird',(n)=>lifeStatus(n.w,n.a).condition={kind:'digestive',sinceAt:NOW,deadlineAt:NOW+86400000}],
 ['native illness of another resident',(n)=>lifeStatus(n.w,n.c).condition={kind:'digestive',sinceAt:NOW,deadlineAt:NOW+86400000}],
 ['native deceased peer',(n)=>{assert.ok(accidentLifeBird(n.w,n.b,NOW));}]
])test('validated native world rejects '+label,()=>{const n=native();apply(n);refused(n,label);});
test('native stale token, other world, same/unknown ID and other observation refuse, without changing save',()=>{
 const n=native(),old=token(n.w);bumpRevision(n.w);verify(n);const before=serializeWorld(n.w);
 assert.equal(propose(n,n.wa,n.b,old),null);assert.equal(propose(n,n.wa,n.b,{...token(n.w),worldId:'other'}),null);
 for(const peer of [n.a,'b999999999'])assert.equal(propose(n,n.wa,peer),null);
 assert.equal(propose(n,'e999999',n.b),null);assert.equal(serializeWorld(n.w),before);
});
test('native C01/C02 project real saved data with no clock/RNG and no serialize changes',()=>{
 const n=native(),before=serializeWorld(n.w),now=Date.now,random=Math.random;
 Date.now=()=>{throw Error('no clock');};Math.random=()=>{throw Error('no RNG');};
 try{
  assert.ok(propose(n));assert.ok(compare(n.w,token(n.w),n.a,n.gl,n.wa));
  for(const focus of ['water','birds'])assert.ok(validateStudioState(art(n.w,token(n.w),n.wa,focus).state,[]));
 } finally {Date.now=now;Math.random=random;}
 assert.equal(serializeWorld(n.w),before);
});
