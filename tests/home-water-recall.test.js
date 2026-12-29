import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBird,economyToken,rememberCompanionWater,validateWorld} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {companionWaterObservation} from '../src/garden-companion-memory.js';
import {homeMemorySignal,homeMemoryGarden,homeFamilySignal,homeWaterRecallDestination} from '../src/home-care-response.js';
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

for(const stage of ['adult','juvenile'])for(const choice of ['mirror','ripple'])test('solo recorded waterside recall: '+stage+' '+choice,()=>{
 const {w,a,b,entry}=scenario({stage,choice}),saved=structuredClone(w);
 const lead=homeMemorySignal(w,a);
 assert.equal(lead.water,true);
 assert.equal(lead.memoryId,entry.id);
 assert.equal(lead.pose,stage==='juvenile'&&entry.data.replies[0][0]==='tilt'?'right':entry.data.replies[0][0]);
 assert.match(lead.line,/まえに いっしょに 見た/);
 assert.equal(homeMemorySignal(w,b),null);
 assert.equal(homeMemorySignal(w,b,'copy',lead),null);
 assert.equal(homeMemorySignal(w,a,'copy',{...lead,memoryId:'e0'}),null);
 assert.equal(homeMemorySignal(w,a,'copy',{...lead,revision:w.revision+1}),null);
 assert.equal(homeMemorySignal(w,a,'copy',{...lead,worldId:'foreign'}),null);
 assert.equal(homeMemorySignal(w,a,'invalid',lead),null);
 assert.equal(homeMemorySignal(w,a,null,null,new Set([entry.id])),null);
 const copy=homeMemorySignal(w,a,'copy',lead),stay=homeMemorySignal(w,a,'stay',copy);
 assert.equal(copy.pose,lead.pose);
 assert.notEqual(copy.pose,stay.pose);
 assert.match(copy.line,/あのとき みたいに/);
 assert.equal(homeFamilySignal(w,a,copy),null);
 assert.equal(homeMemoryGarden(w,a,lead),null);
 assert.equal(homeWaterRecallDestination(w,a,lead),'mizukagami');
 assert.equal(homeWaterRecallDestination(w,a,stay),'mizukagami');
 assert.equal(homeWaterRecallDestination(w,b,lead),null);
 assert.equal(homeWaterRecallDestination(w,a,{...lead,memoryId:'e0'}),null);
 assert.deepEqual(w,saved);
 const restarted=structuredClone(w);
 assert.equal(homeMemorySignal(restarted,restarted.birds[0]).memoryId,entry.id);
 for(const update of [
  (z,bird)=>{bird.needs.energy=59;},(z,bird)=>{bird.needs.food=59;},
  (z,bird)=>{bird.action.kind='nest';},(z,bird)=>{bird.home='departed';},
  z=>{z.encounters.garden.open=true;},z=>{z.encounters.raptor.active={};},z=>{z.field.place='friend';}
 ]){
  const z=structuredClone(saved);update(z,z.birds[0]);
  assert.equal(homeMemorySignal(z,z.birds[0]),null);
  assert.equal(homeWaterRecallDestination(z,z.birds[0],lead),null);
 }
 for(const update of [z=>{z.encounters.active={};},z=>{z.encounters.queue=[{}];}]){
  const z=structuredClone(saved);update(z);
  assert.equal(homeWaterRecallDestination(z,z.birds[0],lead),null);
 }
});
test('pair diary cannot be reduced to a solo memory',()=>{
 const {w,a,b}=scenario({pair:true}),before=structuredClone(w);
 assert.equal(homeMemorySignal(w,a),null);assert.equal(homeMemorySignal(w,b),null);assert.deepEqual(w,before);
});
test('a revisit uses ordinary garden changes and the other choice adds exactly one new row',()=>{
 const {w,a,entry}=scenario(),before=structuredClone(w),lead=homeMemorySignal(w,a);
 assert.deepEqual(w,before);
 assert.equal(encounterSystem.selectGarden(w,homeWaterRecallDestination(w,a,lead),economyToken(w)).changed,true);
 w.encounters.gardenFriends.attendees=[a.id];
 const key=companionWaterObservation(w).key,visited=structuredClone(w);
 const same=rememberCompanionWater(w,[a.id],'mirror',key,economyToken(w));
 assert.equal(same.id,entry.id);assert.deepEqual(w,visited);
 const added=rememberCompanionWater(w,[a.id],'ripple',key,economyToken(w));
 assert.notEqual(added.id,entry.id);
 assert.deepEqual(w,{...visited,journal:[...visited.journal,added],nextEvent:visited.nextEvent+1,revision:visited.revision+1});
 validateWorld(w);
});
