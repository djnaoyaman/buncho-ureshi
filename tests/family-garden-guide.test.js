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
  assert.equal(guide.memories.length,1);
  for(const choice of ['follow','stay']){
   const html=renderExpedition(loaded,{familyGuide:guide,guideChoice:choice});
   assert.match(html,new RegExp('data-family-guide-result="'+choice+'"'));
   assert.match(html,new RegExp('data-expedition-observation="'+approach+'"'));
   assert.doesNotMatch(html,/data-family-guide-memory=/);
  }
  assert.equal(serializeWorld(loaded),saved);
  const key=guide.key;
  loaded.revision++;
  assert.equal(gardenFamilyGuide(loaded).key,key);
  loaded.encounters.garden.visits.komorebi++;
  assert.notEqual(gardenFamilyGuide(loaded).key,key);
 }
});

test('only discoveries actually passed to this attending child appear, newest first without duplicates',()=>{
 const {world,child,sibling}=familyGuideWorld('listen',{both:true});
 const saved=serializeWorld(world);
 const loaded=parseSave(saved),guide=gardenFamilyGuide(loaded);
 assert.equal(guide.child.id,child.id);
 assert.deepEqual(guide.memories.map(item=>item.memoryKey),['brook:look','brook:listen']);
 assert.equal(guide.memoryKey,'brook:look');
 const html=renderExpedition(loaded,{familyGuide:guide,guideChoice:'stay'});
 assert.match(html,/data-family-guide-memory="brook:look" aria-pressed="true"/);
 assert.match(html,/data-family-guide-memory="brook:listen" aria-pressed="false"/);
 assert.match(html,new RegExp(`data-family-guide-bird="${child.id}"[^>]*data-pose="right"`));
 assert.equal(serializeWorld(loaded),saved);

 const family=loaded.journal.filter(event=>event.kind==='family-garden-memory');
 loaded.journal.push({...family[1],id:'duplicate-fixture'});
 assert.deepEqual(gardenFamilyGuide(loaded).memories.map(item=>item.memoryKey),['brook:look','brook:listen']);
 loaded.journal.filter(event=>event.kind==='family-garden-memory'&&event.condition.endsWith(':look'))
  .forEach(event=>{event.ids=[event.ids[0],sibling.id];});
 const otherGuide=gardenFamilyGuide(loaded);
 assert.notEqual(otherGuide.key,guide.key);
 assert.equal(otherGuide.child.id,sibling.id);
 assert.deepEqual(otherGuide.memories.map(item=>item.memoryKey),['brook:look']);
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

test('the same water rhythm uses the child’s recorded gesture and offers two different details without a save change',()=>{
 for(const [preference,action,pose] of [[null,'talk','left'],['探検','explore','right'],['静かな枝','rest','rest']]){
  const {world,child}=familyGuideWorld('listen',{childPreference:preference});
  const saved=serializeWorld(world),loaded=parseSave(saved),guide=gardenFamilyGuide(loaded);
  assert.deepEqual(guide.memory.actions,['talk',action]);
  const cue=renderExpedition(loaded,{familyGuide:guide});
  assert.match(cue,new RegExp(`data-family-guide-cue="${action}"`));
  assert.match(cue,new RegExp(`data-family-guide-cue-bird="${child.id}"[^>]*data-pose="${pose}"`));
  assert.match(cue,/みずの リズム/);
  assert.doesNotMatch(cue,/data-family-guide-result=/);
  for(const [choice,detail] of [['follow','いしに ぽちゃん'],['stay','おとが かさなる']]){
   const result=renderExpedition(loaded,{familyGuide:guide,guideChoice:choice});
   assert.ok(result.includes(detail));
   assert.match(result,/data-expedition-observation="listen"/);
  }
  assert.equal(serializeWorld(loaded),saved);
 }
});
