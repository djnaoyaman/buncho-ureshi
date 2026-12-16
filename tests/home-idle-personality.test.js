import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,validateWorld} from '../src/engine.js';
import {homeIdlePose} from '../src/home-atmosphere.js';
import {poseAtlas} from '../src/bird-poses.js';

const NOW=Date.UTC(2026,10,5,9);
const traits={curious:{curiosity:85,sociability:40,caution:20},cautious:{curiosity:30,sociability:40,caution:85},social:{curiosity:30,sociability:85,caution:20},both:{curiosity:85,sociability:85,caution:20}};
const deepFreeze=value=>{if(value&&typeof value==='object'){for(const child of Object.values(value))deepFreeze(child);Object.freeze(value);}return value;};
function sample(world,bird,options={}){
 const result=new Map();
 for(let time=0;time<120000;time+=200){
  const pose=homeIdlePose(world,bird,time,true,options);
  result.set(pose,(result.get(pose)||0)+1);
 }
 return result;
}
test('saved personalities produce distinct, mostly quiet native gestures; the save remains byte-identical',()=>{
 const world=createWorld(NOW,42),bird=world.birds[0];
 const other=createBird(world,{home:'resident',stage:'adult',color:'white',name:'しらたま'});
 Object.assign(bird.needs,{energy:90,food:90});Object.assign(bird.action,{kind:'rest',target:null});
 const options={positions:new Map([[bird.id,{x:.2,y:.6}],[other.id,{x:.7,y:.6}]]),birds:[bird,other]};
 for(const [trait,personality] of Object.entries(traits)){
  bird.personality={...personality};
  validateWorld(world);
  const frozen=deepFreeze(structuredClone(world)),frozenBird=frozen.birds[0],before=JSON.stringify(frozen);
  const poses=sample(frozen,frozenBird,{...options,birds:frozen.birds});
  assert.ok(poses.get('rest')>=450,trait+' rests at least 75%');
  if(trait==='curious'){assert.ok(poses.get('tilt')>0);assert.equal(poses.size,2);}
  if(trait==='cautious'){assert.ok(poses.get('preen')>0);assert.equal(poses.size,2);}
  if(trait==='social'){assert.ok(poses.get('right')>0);assert.equal(poses.size,2);}
  if(trait==='both'){assert.ok(poses.get('right')>0);assert.ok(poses.get('tilt')>0);assert.equal(poses.size,3);}
  assert.deepEqual(sample(frozen,frozenBird,{...options,birds:frozen.birds}),poses);
  assert.equal(JSON.stringify(frozen),before);
 }
});
test('all four juvenile and adult atlases use their own native frames; social glance tracks the nearest healthy resident',()=>{
 const world=createWorld(NOW,42),bird=world.birds[0];
 const near=createBird(world,{home:'resident',name:'となり'}),far=createBird(world,{home:'resident',name:'はなれ'});
 const guest=createBird(world,{home:'visitor'});
 Object.assign(bird.needs,{energy:90,food:90});Object.assign(bird.action,{kind:'rest',target:null});bird.personality=traits.social;
 const positions=new Map([[bird.id,{x:.5,y:.6}],[near.id,{x:.3,y:.6}],[far.id,{x:.95,y:.6}],[guest.id,{x:.51,y:.6}]]);
 assert.ok(sample(world,bird,{positions,birds:world.birds}).get('left')>0);
 positions.set(near.id,{x:.8,y:.6});assert.ok(sample(world,bird,{positions,birds:world.birds}).get('right')>0);
 bird.personality=traits.curious;
 for(const stage of ['juvenile','adult'])for(const color of ['white','sakura','silver','cinnamon']){
  bird.stage=stage;bird.color=color;
  const poses=sample(world,bird,{positions,birds:world.birds});
  const atlas=poseAtlas(color,stage);
  assert.ok([...poses.keys()].every(p=>Object.hasOwn(atlas.poses,p)));
  assert.ok(stage==='adult'?poses.has('tilt'):!poses.has('tilt')&&(poses.has('left')||poses.has('right')));
 }
});
test('real food, energy, care, actions and visibility retain priority over temperament',()=>{
 const world=createWorld(NOW,42),bird=world.birds[0];bird.personality=traits.both;
 Object.assign(bird.needs,{energy:90,food:90});Object.assign(bird.action,{kind:'rest',target:null});
 assert.equal(homeIdlePose(world,bird,0,false),null);
 for(const kind of ['eat','bath','play','talk','nest','explore','visit']){bird.action.kind=kind;assert.equal(homeIdlePose(world,bird,0),null);}
 bird.action.kind='rest';bird.action.target='b2';assert.equal(homeIdlePose(world,bird,0),null);bird.action.target=null;
 bird.needs.energy=59;assert.equal(homeIdlePose(world,bird,0),'rest');
 bird.needs.energy=90;const full=sample(world,bird).get('rest');
 bird.needs.energy=79;assert.ok(sample(world,bird).get('rest')>=full);
 bird.needs.energy=90;bird.needs.food=79;assert.ok(sample(world,bird).get('rest')>=full);
 bird.needs.food=59;assert.equal(homeIdlePose(world,bird,0),null);bird.needs.food=90;
 bird.stage='chick';assert.equal(homeIdlePose(world,bird,0),null);bird.stage='adult';
 bird.home='visitor';assert.equal(homeIdlePose(world,bird,0),null);bird.home='resident';
 world.field.place='friend';assert.equal(homeIdlePose(world,bird,0),null);world.field.place='home';
 world.lifecycle.birds[0].condition={kind:'injury'};assert.equal(homeIdlePose(world,bird,0),null);
 world.lifecycle.birds[0].condition=null;world.lifecycle.birds[0].death={};assert.equal(homeIdlePose(world,bird,0),null);
});

test('an actually solitary sociable bird grooms instead of looking toward an absent or unwell housemate',()=>{
 const world=createWorld(NOW,42),bird=world.birds[0];
 const other=createBird(world,{home:'resident',stage:'adult',name:'おとなり'});
 Object.assign(bird.needs,{energy:100,food:100});Object.assign(bird.action,{kind:'rest',target:null});
 const positions=new Map([[bird.id,{x:.2,y:.6}],[other.id,{x:.7,y:.6}]]);
 bird.personality=traits.social;
 const alone=sample(world,bird,{positions,birds:[bird]});
 assert.deepEqual([...alone.keys()].sort(),['preen','rest']);
 assert.ok(sample(world,bird,{positions,birds:[bird,other]}).get('right')>0);
 world.lifecycle.birds.find(x=>x.birdId===other.id).condition={kind:'injury'};
 assert.deepEqual(sample(world,bird,{positions,birds:[bird,other]}),alone);
 bird.personality=traits.both;
 const combined=sample(world,bird,{positions,birds:[bird,other]});
 assert.deepEqual([...combined.keys()].sort(),['preen','rest','tilt']);
});
