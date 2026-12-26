import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBird,validateWorld} from '../src/engine.js';
import {colorPlayWorld} from './fixtures/color-play.js';
import {homeSignal} from '../src/home-care-response.js';

function pair(){
 const world=colorPlayWorld(),a=world.birds[0],b=createBird(world,{home:'resident',name:'ゆき'});
 a.personality={curiosity:30,sociability:80,caution:20};
 b.personality={curiosity:30,sociability:40,caution:75};
 validateWorld(world);
 return {world,a,b};
}
test('same greeting, different distance, and a new game once on the finger',()=>{
 const {world,a,b}=pair(),before=structuredClone(world);
 assert.equal(homeSignal(world,a).pose,'tilt');
 assert.equal(homeSignal(world,b).pose,'left');
 const social=homeSignal(world,a,'copy'),quiet=homeSignal(world,b,'stay');
 assert.ok(social.perched&&quiet.perched);
 assert.equal(homeSignal(world,b,'copy').perched,false);
 assert.equal(homeSignal(world,a,'stay').perched,false);
 assert.equal(homeSignal(world,b,'copy',quiet).pose,'tilt');
 assert.equal(homeSignal(world,a,'stay',social).pose,'rest');
 assert.equal(homeSignal(world,a,'copy',social).pose,'preen');
 assert.equal(homeSignal(world,b,'copy',social).perched,false);
 assert.equal(homeSignal(world,b,'copy',{...quiet,revision:world.revision+1}).perched,false);
 assert.equal(homeSignal(world,b,'copy',{...quiet,worldId:'other'}).perched,false);
 assert.deepEqual(world,before);
});
test('a resting juvenile uses its own atlas and low energy never implies a jump',()=>{
 const {world}=pair(),young=createBird(world,{stage:'juvenile',home:'resident'});
 young.personality={curiosity:80,sociability:55,caution:30};
 const before=structuredClone(world);
 assert.equal(homeSignal(world,young,'copy').pose,'right');
 assert.deepEqual(world,before);
 young.needs.energy=59;
 assert.equal(homeSignal(world,young).pose,'rest');
 const tired=structuredClone(world);
 for(const choice of ['stay','copy'])assert.equal(homeSignal(world,young,choice).perched,false);
 assert.deepEqual(world,tired);
});
test('the signal yields to care, other actions, illness, visitors and changes of scene',()=>{
 for(const update of [
  (w,b)=>{b.needs.food=59;},(w,b)=>{b.home='visitor';},(w,b)=>{b.stage='egg';},
  (w,b)=>{b.action.kind='eat';},(w,b)=>{b.action.target=w.birds[1].id;},
  w=>{w.field.place='friend';},w=>{w.encounters.raptor.active={hostile:true};},
  w=>{w.lifecycle.birds.find(s=>s.birdId===w.birds[1].id).condition={kind:'synthetic'};}
 ]){
  const {world,a}=pair();update(world,a);
  const before=structuredClone(world);
  for(const choice of [null,'copy','stay'])assert.equal(homeSignal(world,a,choice),null);
  assert.deepEqual(world,before);
 }
 const {world,a}=pair();
 assert.equal(homeSignal(world,a,'invalid'),null);
 assert.equal(homeSignal(world,structuredClone(a),'stay'),null);
});
