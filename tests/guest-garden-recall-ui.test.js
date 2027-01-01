import {createLegacyEdWorld as createWorld} from './fixtures/legacy-ed-world.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBird,validateWorld,serializeWorld,parseSave,economyToken,renameBird,chooseFamilyProtagonist} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {accidentLifeBird} from '../src/life-care.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {guestToken,commitGuestChoice,gardenGuestSheet} from '../src/guest-journey.js';
import {guestGardenDiaryRows,guestGardenRecallToken,guestGardenRecallPlan,guestGardenRecallOffer} from '../src/guest-garden-recall.js';
import {renderGuestGardenRecallDiary} from '../src/guest-garden-recall-ui.js';
import {renderGuestVisitDiary} from '../src/guest-visit-diary.js';

const now=Date.UTC(2026,11,30),make=()=>createWorld(now,42);
const ctx=(panel='diary',selected='b1',extra={})=>({panel,selected,view:12,now,busy:false,pendingReturn:false,crowPending:false,...extra});
function act(w,ui,key,action,extra={}){
 const t=guestToken(w,ui,{dataset:{guestKey:key,guestAction:action,...extra}});
 const result=commitGuestChoice(w,t,ui);
 assert.ok(result,action);validateWorld(result.world);return parseSave(serializeWorld(result.world));
}
function prepare(key,index,w=make(),resident='b1'){
 let ui=ctx('friends',resident),cue=GUEST_HOMES[key].cues[index];
 w=act(w,ui,key,'meet',{guestDestination:key});ui.panel='outdoors';ui.view++;
 w=act(w,ui,key,'meet',{guestCue:cue.id});ui.view++;
 w=act(w,ui,key,'garden-play',{guestCue:cue.id,guestChoice:'watch'});
 assert.ok(encounterSystem.leaveGarden(w,economyToken(w)).changed);
 return parseSave(serializeWorld(w));
}
const noWrites=(w,run)=>{const before=serializeWorld(w),result=run();assert.equal(serializeWorld(w),before);return result;};
const controls=s=>[...s.matchAll(/data-guest-recall-mode="(same|other)"/g)].map(m=>m[1]);
const matches=(s,cue,choice)=>s.includes(`data-guest-cue="${cue}" data-guest-choice="${choice}"`);
const birdSvg=()=>'<svg data-test-resident="true"></svg>';

test('no actual lastGarden means no holiday diary section, save unchanged',()=>{
 const w=make();
 assert.equal(noWrites(w,()=>renderGuestGardenRecallDiary(w,null,ctx())),'');
 assert.equal(Object.hasOwn(w,'guestFriendships'),false);
});

for(const [key,home] of Object.entries(GUEST_HOMES))for(let i=0;i<2;i++){
 test(key+' '+home.cues[i].id+' exact same/other buttons and cue-directed native choices without a fake saved reaction',()=>{
  const w=prepare(key,i),[r]=guestGardenDiaryRows(w),ui=ctx(),oldHomeDiary=renderGuestVisitDiary(w);
  const diary=noWrites(w,()=>renderGuestGardenRecallDiary(w,'b1',ui));
  assert(diary.includes('data-guest-garden-diary="b1"'));assert(diary.includes(r.sourceKey));
  assert.deepEqual(controls(diary),['same','other']);assert.equal(renderGuestVisitDiary(w),oldHomeDiary);
  assert(diary.includes(home.cues[i].label));assert(diary.includes(home.cues[1-i].label));
  assert(diary.includes('min-height:44px'));assert(diary.includes('grid-template-columns:minmax(0,1fr)'));
  for(const mode of ['same','other']){
   const plan=guestGardenRecallPlan(w,ui,guestGardenRecallToken(w,ui,r.sourceKey,mode));
   assert(plan);
   const arrived={...w,encounters:structuredClone(w.encounters)};
   assert(encounterSystem.selectGarden(arrived,plan.gardenId,plan).changed);
   if(!arrived.encounters.gardenFriends.attendees.includes(plan.residentId))arrived.encounters.gardenFriends.attendees.push(plan.residentId);
   const out=ctx('outdoors','b1',{view:13});
   const offer=guestGardenRecallOffer(arrived,out,{...plan,arrivedRevision:arrived.revision,arrivedView:13});
   assert(offer);
   const offered=noWrites(arrived,()=>gardenGuestSheet(arrived,out,birdSvg,key,offer));
   assert(offered.includes(`data-guest-recall-offer="${plan.offerCueId}"`));
   assert(offered.includes(offer.prompt));
   for(const choice of ['play','chat','watch'])assert(matches(offered,plan.offerCueId,choice));
   const alternate=home.cues.find(c=>c.id!==plan.offerCueId);
   assert(matches(offered,alternate.id,'watch'));assert(!matches(offered,alternate.id,'play'));
   const normal=noWrites(arrived,()=>gardenGuestSheet(arrived,out,birdSvg,key));
   assert(!normal.includes('data-guest-recall-offer'));
   assert(matches(normal,home.cues[i].id,'play'));assert(matches(normal,home.cues[1-i].id,'watch'));
   const mismatch={...offer,speakerId:'forged'};
   assert.equal(gardenGuestSheet(arrived,out,birdSvg,key,mismatch),normal);
   const played=act(arrived,out,key,'garden-play',{guestCue:offer.cueId,guestChoice:'chat'});
   const spent=noWrites(played,()=>gardenGuestSheet(played,out,birdSvg,key,offer));
   assert(!spent.includes('data-guest-recall-offer'));assert(!spent.includes('data-guest-action="garden-play"'));
   assert(spent.includes('data-guest-action="garden-return"'));
   assert.equal(played.guestFriendships.homes[key][0].lastGarden.cueId,offer.cueId);
  }
 });
}

test('full diary selected / personal diary focused same-name birds, escaped name and read-only archives',()=>{
 let w=make(),other=createBird(w,{name:'エド',home:'resident',sex:'female'});
 w=prepare('cockatiel',0,w,'b1');w=prepare('finches',1,w,other.id);
 const rows=guestGardenDiaryRows(w),r=rows.find(m=>m.residentId==='b1'),o=rows.find(m=>m.residentId===other.id);
 renameBird(w,'b1','<img src=x>&"');
 const all=noWrites(w,()=>renderGuestGardenRecallDiary(w,null,ctx()));
 assert(all.includes(r.sourceKey)&&all.includes(o.sourceKey));assert.deepEqual(controls(all),['same','other']);
 assert(all.includes('&lt;img src=x&gt;&amp;&quot;'));assert(!all.includes('<img src=x>'));
 const personal=noWrites(w,()=>renderGuestGardenRecallDiary(w,other.id,ctx('diary','b1',{diaryBird:other.id})));
 assert(personal.includes(o.sourceKey)&&!personal.includes(r.sourceKey));assert.deepEqual(controls(personal),['same','other']);
 const hungry=structuredClone(w);hungry.birds.find(b=>b.id==='b1').needs.food=39;
 assert.deepEqual(controls(renderGuestGardenRecallDiary(hungry,null,ctx())),[]);
 assert.ok(accidentLifeBird(w,'b1',now));assert.ok(chooseFamilyProtagonist(w,other.id,{...economyToken(w),fromId:'b1'},now).changed);
 const old=w.birds.find(b=>b.id==='b1');w.archive.push(old);w.birds=w.birds.filter(b=>b.id!=='b1');validateWorld(w);
 const archived=noWrites(w,()=>renderGuestGardenRecallDiary(w,'b1',ctx('diary',other.id,{diaryBird:'b1'})));
 assert(archived.includes(r.sourceKey));assert.deepEqual(controls(archived),[]);
});

