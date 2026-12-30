import test from 'node:test';
import assert from 'node:assert/strict';
import {startToyObservation,answerToyObservation,TOY_OBSERVATION_IDS} from '../src/home-toy-observation.js';
import {serializeWorld,parseSave,createBird,validateWorld} from '../src/engine.js';
import {homeFurnitureChoice,homeToyInterest} from '../src/home-care-response.js';
import {poseAtlas} from '../src/bird-poses.js';
import {toyWorld,profiles,freezeTree} from './fixtures/toy-observation.js';

const outcome=r=>[r.kind,r.seat,r.pose,r.position];
for(const id of TOY_OBSERVATION_IDS)for(const profile of Object.keys(profiles))for(const stage of ['adult','juvenile']){
 test(id+' '+profile+' '+stage+' : two real choices, native poses and byte-identical save',()=>{
  const {world,bird,notice}=toyWorld(id,profile,stage);
  const before=serializeWorld(world),original=JSON.stringify(world);
  assert.equal(serializeWorld(parseSave(before)),before);
  freezeTree(world);freezeTree(notice);
  const start=startToyObservation(world,bird,notice);
  assert.equal(start.profile,profile);assert.equal(start.itemId,id);assert.equal(start.options.length,2);
  assert.equal(start.canStop,true);
  const replies=start.options.map(o=>answerToyObservation(world,bird,notice,start.key,o.id));
  assert.ok(replies.every(Boolean));
  assert.notDeepEqual(outcome(replies[0]),outcome(replies[1]));
  assert.notEqual(replies[0].observation,replies[1].observation);
  assert.notDeepEqual(replies[0].photoFocus,replies[1].photoFocus);
  for(let i=0;i<replies.length;i++){
   const r=replies[i],atlas=poseAtlas(bird.color,bird.stage);
   assert.ok(Object.hasOwn(atlas.poses,r.pose));assert.equal(r.birdId,bird.id);
   assert.ok(r.photoFocus.every(n=>Number.isFinite(n)&&n>=0&&n<=1));
   const [x,y,rx,ry]=r.photoFocus;assert.ok(x-rx>=0&&x+rx<=1&&y-ry>=0&&y+ry<=1);
   assert.ok(r.position.every(n=>n>=0&&n<=1));
   assert.equal(r.next.length,1);assert.equal(r.next[0].id,start.options[1-i].id);
   assert.ok(r.canStop&&r.canRepeat);
   assert.deepEqual(answerToyObservation(world,bird,notice,start.key,r.choiceId),r);
   if(profile==='quiet'){assert.equal(r.seat,'perch');assert.ok(['settle','watch'].includes(r.kind));}
  }
  assert.equal(JSON.stringify(world),original);assert.equal(serializeWorld(world),before);
 });
}
for(const id of TOY_OBSERVATION_IDS){
 test(id+' : real selection opens only after existing furniture choice chooses actual owned toy',()=>{
  const {world,bird,selected}=toyWorld(id);
  const before=serializeWorld(world),real=homeFurnitureChoice(world,bird,selected.picks);
  assert.equal(real.itemId,id);
  const start=startToyObservation(world,bird,selected);
  assert.ok(start);
  for(const o of start.options)assert.ok(answerToyObservation(world,bird,selected,start.key,o.id));
  for(const picks of [[id,id],[id,'perch-unowned-cozy'],[id],[world.decor.equipped.perch,world.decor.equipped.bath]]){
   assert.equal(startToyObservation(world,bird,{...selected,picks}),null);
  }
  assert.equal(serializeWorld(world),before);
  const quiet=toyWorld(id,'quiet');
  assert.notEqual(homeFurnitureChoice(quiet.world,quiet.bird,quiet.selected.picks)?.itemId,id);
  assert.equal(startToyObservation(quiet.world,quiet.bird,quiet.selected),null);
  assert.ok(startToyObservation(quiet.world,quiet.bird,quiet.notice));
 });
 test(id+' : same action different individual reaction from genuine traits',()=>{
  const r=['curious','social','calm','quiet'].map(profile=>{
   const {world,bird,notice}=toyWorld(id,profile);
   const plan=startToyObservation(world,bird,notice);
   return answerToyObservation(world,bird,notice,plan.key,plan.options[0].id);
  });
  assert.ok(new Set(r.map(x=>JSON.stringify(outcome(x)))).size>=3);
  assert.notEqual(r[0].seat,r[3].seat);
 });
}
test('protect original four toy IDs and the existing sky lovely ladder, never intercept base reactions',()=>{
 for(const id of ['toy-mint-cozy','toy-sky-cozy','toy-rose-cozy','toy-peach-cozy','toy-sky-lovely','toy-lemon-lovely','toy-aqua-special']){
  const {world,bird,notice,selected}=toyWorld(id);
  const before=serializeWorld(world),reaction=homeToyInterest(world,bird);
  assert.ok(reaction);assert.equal(startToyObservation(world,bird,notice),null);
  assert.equal(startToyObservation(world,bird,selected),null);
  assert.deepEqual(homeToyInterest(world,bird),reaction);assert.equal(serializeWorld(world),before);
 }
});
test('nothing to answer when notice, view generation, identity, or option is forged',()=>{
 const {world,bird,notice,selected}=toyWorld('toy-lemon-cozy');
 const p=startToyObservation(world,bird,notice);
 for(const c of [null,{...notice,noticed:false},{...notice,noticed:'true'},{...notice,viewKey:''},{...notice,viewKey:'new-view'},selected]){
  assert.equal(answerToyObservation(world,bird,c,p.key,p.options[0].id),null);
 }
 for(const option of [null,'flower ','__proto__','grain','',0]){
  assert.equal(answerToyObservation(world,bird,notice,p.key,option),null);
 }
 assert.equal(startToyObservation(world,{...bird},notice),null);
 const second=createBird(world,{name:bird.name,stage:'adult',home:'resident'});
 validateWorld(world);assert.equal(answerToyObservation(world,second,notice,p.key,p.options[0].id),null);
});
test('equipment exchange, missing owned inventory, ID/color/tier spoof and stale revision reject previous response',()=>{
 for(const change of [
  w=>{w.decor.equipped.toy='toy-mint-cozy';},
  w=>{w.decor.inventory=w.decor.inventory.filter(i=>i.id!==w.decor.equipped.toy);},
  w=>{w.decor.inventory.find(i=>i.id===w.decor.equipped.toy).tier='lovely';},
  w=>{w.decor.inventory.find(i=>i.id===w.decor.equipped.toy).color='mint';},
  w=>{w.revision++;},
  (w,b)=>{b.personality.curiosity=70;},(w,b)=>{b.needs.energy=75;}
 ]){
  const {world,bird,notice}=toyWorld('toy-lemon-cozy');
  const p=startToyObservation(world,bird,notice);
  change(world,bird);const snapshot=JSON.stringify(world);
  assert.equal(answerToyObservation(world,bird,notice,p.key,p.options[0].id),null);
  assert.equal(JSON.stringify(world),snapshot);
 }
});
test('rest, hunger, existing action and health/predator/visit/outing guards refuse entry',()=>{
 const conditions=[
  (w,b)=>{b.needs.energy=59;},(w,b)=>{b.needs.food=59;},
  (w,b)=>{b.action.kind='nest';},(w,b)=>{b.action.target='b-not-me';},
  (w,b)=>{b.home='visitor';},(w,b)=>{b.home='departed';},
  (w,b)=>{b.stage='chick';},w=>{w.field.place='komorebi';},
  w=>{w.encounters.garden.open=true;},w=>{w.encounters.raptor.active={hostile:false};},
  w=>{w.encounters.active={};},w=>{w.encounters.queue=[{}];},
  (w,b)=>{w.lifecycle.birds.find(s=>s.birdId===b.id).condition={kind:'injury'};},
  (w,b)=>{w.lifecycle.birds.find(s=>s.birdId===b.id).death={tick:0};}
 ];
 for(const change of conditions){
  const {world,bird,notice}=toyWorld('toy-aqua-cozy');
  const p=startToyObservation(world,bird,notice);assert.ok(p);
  change(world,bird);const snapshot=JSON.stringify(world);
  assert.equal(startToyObservation(world,bird,notice),null);
  assert.equal(answerToyObservation(world,bird,notice,p.key,p.options[0].id),null);
  assert.equal(JSON.stringify(world),snapshot);
 }
 const {world,bird,notice}=toyWorld('toy-cream-cozy');
 bird.needs.energy=60;bird.needs.food=60;assert.ok(startToyObservation(world,bird,notice));
});
test('no shared returned mutable data, no accidental future rewards/clock/engine writes',()=>{
 const {world,bird,notice}=toyWorld('toy-cream-cozy');
 const p=startToyObservation(world,bird,notice),id=p.options[0].id;
 const r=answerToyObservation(world,bird,notice,p.key,id),before=serializeWorld(world);
 p.options[0].label='edited';r.position[0]=99;r.photoFocus[0]=99;r.next[0].label='edited';
 const again=answerToyObservation(world,bird,notice,p.key,id);
 assert.ok(again.position[0]<=1&&again.photoFocus[0]<=1);
 assert.notEqual(again.next[0].label,'edited');
 for(const key of ['gold','points','reward','action','clock','journal','save'])assert.ok(!Object.hasOwn(again,key));
 assert.equal(serializeWorld(world),before);
});
