import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBird,economyToken,rememberCompanionWater,validateWorld} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {companionWaterObservation} from '../src/garden-companion-memory.js';
import {roomArtMemoryReference,roomArtMemory,homeArtPlan,homeArtInterest,homeArtComparison,inviteHomeArt,inviteHomeArtFromGaze} from '../src/home-care-response.js';
import {gameCardSeed} from '../src/diary-paper.js';
import {makeStudioTemplate} from '../src/studio.js';
import {readRoomArt,writeRoomArt} from '../src/room-art.js';
import {colorPlayWorld} from './fixtures/color-play.js';

function scenario({stage='adult',choice='mirror',pair=false}={}){
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',name:a.name});
 a.stage=stage;a.preference='探検';b.preference='静かな枝';
 for(const bird of [a,b]){
  bird.needs.food=bird.needs.energy=90;
  bird.action={kind:'rest',target:null,startedTick:w.tick};
 }
 w.encounters.crow.lastArrivalAt=w.lifecycle.seenAt-60000;
 assert.equal(encounterSystem.selectGarden(w,'mizukagami',economyToken(w)).changed,true);
 w.encounters.gardenFriends.attendees=pair?[a.id,b.id]:[a.id];
 const observation=companionWaterObservation(w,{selectedBirdId:a.id});
 const entry=rememberCompanionWater(w,w.encounters.gardenFriends.attendees,choice,observation.key,economyToken(w));
 assert.ok(entry);
 assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
 a.preference='おしゃべり';
 validateWorld(w);
 return {w,a,b,entry};
}


const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Xl8AAAAASUVORK5CYII=';
for(const choice of ['mirror','ripple'])test('a real water entry becomes one editable bird, with past/current separated '+choice,()=>{
 const {w,a,b,entry}=scenario({stage:'juvenile',choice});
 a.stage='adult';a.personality={curiosity:20,sociability:85,caution:10};
 const before=structuredClone(w),ref=roomArtMemoryReference(w,entry);
 assert.deepEqual(ref,{worldId:w.worldId,eventId:entry.id,at:entry.at,ids:[a.id]});
 const seed={...gameCardSeed(w,a,entry),memory:ref};
 assert.deepEqual(seed.birds.map(x=>[x.id,x.stage]),[[a.id,'juvenile']]);
 assert.deepEqual(seed.waterMemory,{choice,reaction:entry.data.replies[0][1]});
 const drawing=makeStudioTemplate(2,seed);
 assert.deepEqual(drawing.memory,ref);
 assert.equal(drawing.items.filter(x=>x.kind==='bird').length,1);
 assert.equal(drawing.items.find(x=>x.kind==='bird').birdStage,'juvenile');
 assert.equal(drawing.items.filter(x=>x.kind==='medallion').length,choice==='mirror'?1:3);
 assert.equal(drawing.items.filter(x=>x.kind==='ribbon').length,choice==='mirror'?1:0);
 const frame={version:1,id:'synthetic-water',theme:'friends',image,memory:ref};
 const map=new Map([['world',JSON.stringify(w)],['buncho-ureshi-studio-v1','synthetic draft']]);
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 assert.equal(writeRoomArt(storage,frame),true);assert.deepEqual(readRoomArt(storage),frame);
 assert.equal(map.get('world'),JSON.stringify(before));
 assert.equal(map.get('buncho-ureshi-studio-v1'),'synthetic draft');
 assert.equal(roomArtMemory(w,b,ref),null);
 for(const bad of [{...ref,worldId:'foreign'},{...ref,eventId:'e999999'},{...ref,at:ref.at+1},{...ref,ids:[b.id]}]){
  assert.equal(roomArtMemory(w,a,bad),null);
  assert.equal(homeArtPlan(w,a,{...frame,memory:bad}).memory,undefined);
 }
 assert.equal(roomArtMemory(w,a,ref).past,entry.data.replies[0][1]);
 assert.equal(homeArtInterest(w,a,'friends',ref),2700);
 assert.deepEqual(homeArtComparison(w,a,frame),[]);
 const plan=homeArtPlan(w,a,frame);
 assert.equal(plan.action,'talk');assert.ok(plan.answer.includes(entry.data.replies[0][1]));assert.match(plan.answer,/いま：えの そばで/);
 assert.deepEqual(w,before);
 const tired=structuredClone(w);tired.birds[0].needs.energy=30;
 assert.equal(homeArtPlan(tired,tired.birds[0],frame).action,'rest');
 assert.equal(homeArtInterest(tired,tired.birds[0],'friends',ref),null);
 const result=inviteHomeArtFromGaze(w,a.id,frame,economyToken(w));
 assert.equal(result.topic,'play');assert.equal(result.artGesture,undefined);assert.equal(result.goldAward,0);assert.equal(result.gemAward,0);
 const expected=structuredClone(before);expected.birds[0].action={kind:'talk',target:null,startedTick:w.tick};expected.revision++;
 assert.deepEqual(w,expected);validateWorld(w);
});
test('a two-bird or malformed water row cannot become a solo art reference',()=>{
 const {w,a,entry}=scenario({pair:true});
 assert.equal(roomArtMemoryReference(w,entry),null);
 const {w:solo,entry:row}=scenario();
 assert.equal(roomArtMemoryReference(solo,{...row}),null);
 for(const malformed of [{...row,ids:null},{...row,data:null},{...row,data:{...row.data,stages:['egg']}}]){
  const z={...solo,journal:[malformed]};
  assert.equal(roomArtMemoryReference(z,malformed),null);
 }
});