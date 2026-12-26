import assert from 'node:assert/strict';
import {test} from 'node:test';
import {gardenFamilyGuide,renderExpedition} from '../src/garden-expedition-ui.js';
import {serializeWorld,parseSave} from '../src/engine.js';
import {familyGuideWorld} from './fixtures/family-garden-guide.js';

test('a taught child and the same accompanying parent can replay only their recorded clue',()=>{
 for(const approach of ['listen','look']){
  const {world,parent,child,sibling}=familyGuideWorld(approach);
  const saved=serializeWorld(world),loaded=parseSave(saved);
  const guide=gardenFamilyGuide(loaded);
  assert.equal(guide.parent.id,parent.id);
  assert.equal(guide.child.id,child.id);
  assert.notEqual(guide.child.id,sibling.id);
  assert.equal(guide.memory.approach,approach);
  for(const choice of ['follow','stay']){
   const html=renderExpedition(loaded,{familyGuide:guide,guideChoice:choice});
   assert.match(html,new RegExp('data-family-guide-result="'+choice+'"'));
   assert.match(html,new RegExp('data-expedition-observation="'+approach+'"'));
  }
  assert.equal(serializeWorld(loaded),saved);
  const key=guide.key;
  loaded.revision++;
  assert.equal(gardenFamilyGuide(loaded).key,key);
  loaded.encounters.garden.visits.komorebi++;
  assert.notEqual(gardenFamilyGuide(loaded).key,key);
 }
});

test('the guide yields to other activities, absent family and different memories',()=>{
 const {world,parent,child,sibling}=familyGuideWorld();
 const reject=[
  w=>{w.encounters.garden.open=false;},
  w=>{w.encounters.garden.id='mizukagami';},
  w=>{w.encounters.gardenFriends.attendees=[parent.id,sibling.id];},
  w=>{w.birds.find(b=>b.id===child.id).parents=[];},
  w=>{w.lifecycle.birds.find(b=>b.birdId===child.id).condition={kind:'injury'};},
  w=>{w.encounters.raptor.active={};},
  w=>{w.encounters.active={};},
  w=>{w.expedition.entries[0].approach='look';},
  w=>{w.expedition.entries[0].completedTick=null;},
  w=>{const event=w.journal.find(e=>e.kind==='family-garden-memory');event.ids.reverse();}
 ];
 for(const update of reject){
  const next=structuredClone(world);
  update(next);
  assert.equal(gardenFamilyGuide(next),null,update.toString());
 }
 assert.equal(gardenFamilyGuide(world,{blocked:true}),null);
});
