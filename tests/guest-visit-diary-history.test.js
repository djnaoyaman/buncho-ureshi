import {createLegacyEdWorld as createWorld} from './fixtures/legacy-ed-world.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBird,validateWorld,serializeWorld,parseSave,advanceTicks,economyToken,
  chooseFamilyProtagonist,prepareWorldReplacement} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {accidentLifeBird} from '../src/life-care.js';
import {guestToken,commitGuestChoice} from '../src/guest-journey.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';
import {guestVisitDiaryProjection,renderGuestVisitDiary} from '../src/guest-visit-diary.js';
import {renderDiaryPaper} from '../src/diary-paper.js';

const NOW=Date.UTC(2026,11,31);
const NAME='エド';
const roundtrip=w=>parseSave(serializeWorld(w));
function fullVisit(w,id,key,topic,choice){
 let ui={panel:'friends',selected:id,view:1,now:NOW,busy:false,crowPending:false,pendingReturn:false};
 w=roundtrip(w);
 function act(action,extra={}){
   const token=guestToken(w,ui,{dataset:{guestKey:key,guestAction:action,...extra}});
   const result=commitGuestChoice(w,token,ui);
   assert.ok(result,`${id}/${key}/${action}`);
   w=roundtrip(result.world);ui.view++;
 }
 const h=GUEST_HOMES[key],cue=h.cues[topic];
 act('meet',{guestDestination:key});ui.panel='outdoors';
 act('meet',{guestCue:cue.id});
 act('garden-play',{guestCue:cue.id,guestChoice:'watch'});
 assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
 w=roundtrip(w);ui.panel='friends';ui.view++;
 act('visit',{guestDestination:key});ui.panel='friend-visit';
 act('home-play',{guestPlay:h.plays[topic].id,guestChoice:choice});
 act('return');
 return w;
}
// 3 same-name adult residents, real visits to both homes. Older b1 visit
// sorts below the first four entries, although b1 also appears in the top four.
function longHistory(){
 let w=createWorld(NOW,41),b2=createBird(w,{home:'resident',name:NAME,sex:'male'}),
 b3=createBird(w,{home:'resident',name:NAME,sex:'female'});
 validateWorld(w);assert.equal(b2.id,'b2');assert.equal(b3.id,'b3');
 w=fullVisit(w,'b1','finches',0,'watch');
 advanceTicks(w,1,NOW);validateWorld(w);
 w=fullVisit(w,'b1','cockatiel',0,'together');
 w=fullVisit(w,b2.id,'finches',1,'watch');
 w=fullVisit(w,b2.id,'cockatiel',1,'watch');
 w=fullVisit(w,b3.id,'finches',0,'together');
 w=fullVisit(w,b3.id,'cockatiel',1,'together');
 return w;
}
const keys=rows=>rows.map(m=>m.memoryKey);
const htmlKeys=html=>[...html.matchAll(/data-guest-diary-memory="([^"]+)"/g)].map(m=>m[1]);
test('six actual memories: chronology, two homes, disclosure, and no duplicate keys',()=>{
 const w=longHistory(),before=serializeWorld(w);
 const rows=guestVisitDiaryProjection(w),html=renderGuestVisitDiary(w);
 assert.equal(rows.length,6);assert.equal(new Set(keys(rows)).size,6);
 assert.deepEqual(rows.map(m=>[m.residentId,m.householdId,m.tick]),[
 ['b1','cockatiel',1],['b2','finches',1],['b2','cockatiel',1],
 ['b3','finches',1],['b3','cockatiel',1],['b1','finches',0]]);
 assert.deepEqual(htmlKeys(html),keys(rows));
 assert.deepEqual(htmlKeys(html.split('<details data-game-details="guest-diary-rest">')[0]),keys(rows.slice(0,4)));
 assert.deepEqual(htmlKeys(html.split('<details data-game-details="guest-diary-rest">')[1]),keys(rows.slice(4)));
 assert.equal(serializeWorld(w),before);
});
test('folded entries may belong to a bird already visible, so disclosure wording must not claim other birds',()=>{
 const w=longHistory(),rows=guestVisitDiaryProjection(w);
 const head=new Set(rows.slice(0,4).map(m=>m.residentId));
 assert.ok(rows.slice(4).every(m=>head.has(m.residentId)));
 const html=renderGuestVisitDiary(w);
 assert.equal(html.match(/<summary>([^<]+)<\/summary>/)?.[1],'つづきの きろくも みる');
});
test('three same-name birds filter exactly by ID; native full/individual journal markup is preserved',()=>{
 const w=longHistory(),before=serializeWorld(w);
 for(const birdId of ['b1','b2','b3']){
   const rows=guestVisitDiaryProjection(w,birdId),html=renderGuestVisitDiary(w,birdId);
   assert.equal(rows.length,2);assert.ok(rows.every(m=>m.residentId===birdId&&m.residentDisplayName===NAME));
   assert.deepEqual(htmlKeys(html),keys(rows));assert.ok(html.includes('オカメインコ'));
   assert.ok(html.includes('文鳥・番号 '+birdId.slice(1)));
   assert.ok(!html.includes('<details'));
   for(const deferFull of [true,false]){
      const opts={birdId,deferFull};
      assert.equal(renderDiaryPaper(w,{...opts,individualMemories:html}).replace(html,''),renderDiaryPaper(w,opts));
   }
 }
 const html=renderGuestVisitDiary(w);
 for(const deferFull of [true,false])assert.equal(renderDiaryPaper(w,{deferFull,otherMemories:html}).replace(html,''),renderDiaryPaper(w,{deferFull}));
 assert.equal(serializeWorld(w),before);
});
test('succession and real archive retain six memories without transferring to same-name newcomer',()=>{
 let w=longHistory();const rows=guestVisitDiaryProjection(w);
 const fresh=createBird(w,{home:'resident',name:NAME,sex:'male'});
 assert.ok(fresh.id);const newId=fresh.id;assert.ok(!['b1','b2','b3'].includes(newId));
 assert.ok(accidentLifeBird(w,'b1',NOW));
 const change=chooseFamilyProtagonist(w,newId,{...economyToken(w),fromId:'b1'},NOW);
 assert.equal(change.changed,true);
 const old=w.birds.find(b=>b.id==='b1');
 w.archive.push(old);w.birds=w.birds.filter(b=>b.id!=='b1');w=roundtrip(validateWorld(w));
 assert.equal(w.protagonist.birdId,newId);
 assert.deepEqual(guestVisitDiaryProjection(w),rows);
 assert.deepEqual(guestVisitDiaryProjection(w,'b1'),rows.filter(m=>m.residentId==='b1'));
 assert.deepEqual(guestVisitDiaryProjection(w,newId),[]);
 assert.equal(renderGuestVisitDiary(w,newId),'');
 const updated=fullVisit(w,newId,'finches',1,'watch');
 assert.equal(guestVisitDiaryProjection(updated).length,7);
 assert.deepEqual(guestVisitDiaryProjection(updated,'b1'),rows.filter(m=>m.residentId==='b1'));
 assert.equal(guestVisitDiaryProjection(updated,newId)[0].householdId,'finches');
});
test('imported long history preserves all six independent memory keys and does not borrow same-numbered local records',()=>{
 const w=longHistory(),other=createWorld(NOW,999),before=serializeWorld(other);
 const incoming=prepareWorldReplacement(other,w,NOW,'synthetic-long-history-import');
 assert.deepEqual(keys(guestVisitDiaryProjection(incoming)),keys(guestVisitDiaryProjection(w)));
 assert.ok(guestVisitDiaryProjection(incoming).every(m=>m.worldId==='synthetic-long-history-import'));
 assert.deepEqual(guestVisitDiaryProjection(other),[]);assert.equal(serializeWorld(other),before);
});

