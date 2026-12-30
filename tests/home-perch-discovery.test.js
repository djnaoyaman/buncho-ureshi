import test from 'node:test';
import assert from 'node:assert/strict';
import {startPerchDiscovery,answerPerchDiscovery,perchSceneGeometry,PERCH_DISCOVERY_IDS} from '../src/home-perch-discovery.js';
import {homeFurnitureChoice} from '../src/home-care-response.js';
import {validateWorld, serializeWorld} from '../src/engine.js';
import {poseGeometry} from '../src/bird-poses.js';
import {perchWorld,profiles,freezeTree} from './fixtures/perch-discovery.js';

for(const id of PERCH_DISCOVERY_IDS){
 for(const stage of ['adult','juvenile'])for(const profile of Object.keys(profiles)){
  test(id+' '+stage+' '+profile+' two options, contact, save',()=>{
   const {world,bird,resting}=perchWorld(id,profile,stage);
   const before=serializeWorld(world);freezeTree(world);
   const plan=startPerchDiscovery(world,bird,resting);assert.ok(plan);assert.equal(plan.profile,profile);
   const replies=plan.options.map(o=>answerPerchDiscovery(world,bird,resting,plan.key,o.id));
   for(const r of replies){
    assert.ok(r);assert.equal(r.canStop,true);assert.ok(r.next.length===1);
    assert.equal(poseGeometry(bird.color,bird.stage,r.pose).pose,r.pose);
    const f=perchSceneGeometry(plan,r,true);assert.ok(f);assert.equal(f.mode,'photo');
    assert.ok(f.feet.every(x=>x>=0&&x<=1));assert.ok(f.focus.every(x=>x>=0&&x<=1));
    if(r.gaze)assert.equal(r.gaze,f.focus[0]<f.feet[0]?'left':'right');
    assert.equal(perchSceneGeometry(plan,r,false).feet,null);
   }
   assert.notDeepEqual([replies[0].feet,replies[0].pose],[replies[1].feet,replies[1].pose]);
   assert.notDeepEqual(replies[0].focus,replies[1].focus);
   if(profile==='quiet'||profile==='calm')assert.deepEqual(replies.map(r=>r.feet),[plan.initial.feet,plan.initial.feet]);
   else assert.notDeepEqual(replies[0].feet,replies[1].feet);
   assert.equal(serializeWorld(world),before);
  });
 }
 test(id+' real furniture choice and self-resting path',()=>{
  for(const profile of Object.keys(profiles)){
   const {world,bird,resting,selected}=perchWorld(id,profile);
   const choice=homeFurnitureChoice(world,bird,selected.picks);
   const plan=startPerchDiscovery(world,bird,selected);
   assert.equal(!!plan,choice?.slot==='perch'&&choice.itemId===id);
   assert.ok(startPerchDiscovery(world,bird,resting));
   assert.equal(startPerchDiscovery(world,bird,{...resting,resting:false}),null);
   assert.equal(startPerchDiscovery(world,bird,{...resting,source:'noticed',noticed:true}),null);
  }
 });
}
test('stale, target, venue, eligibility, fabricated inputs, excluded IDs',()=>{
 const fresh=()=>{const a=perchWorld('perch-cream-cozy','quiet');return {...a,plan:startPerchDiscovery(a.world,a.bird,a.resting)};};
 const checks=[
  a=>a.world.revision++, a=>a.world.decor.equipped.perch='perch-mint-cozy',
  a=>a.bird.needs.energy=59,a=>a.bird.needs.food=59,a=>a.bird.action.kind='eat',
  a=>a.bird.action.target='b999',a=>a.bird.home='visitor',a=>a.bird.stage='chick',
  a=>a.world.encounters.garden.open=true,a=>a.world.encounters.raptor.active={hostile:true},
  a=>a.world.encounters.active={},a=>a.world.encounters.queue.push({}),
  a=>a.world.field.place='komorebi',a=>a.resting.viewKey='new-view',
  a=>a.resting.resting=false,a=>a.world.decor.inventory=a.world.decor.inventory.filter(i=>i.id!=='perch-cream-cozy'),
  a=>a.world.decor.inventory.find(i=>i.id==='perch-cream-cozy').tier='special',
  a=>a.bird.personality.caution=25,a=>a.bird.preference='探検',a=>a.world.birds=[]
 ];
 for(const mutate of checks){const a=fresh();mutate(a);assert.equal(answerPerchDiscovery(a.world,a.bird,a.resting,a.plan.key,a.plan.options[0].id),null);}
 const a=fresh(),{plan,world,bird,resting}=a;
 assert.equal(startPerchDiscovery(world,{...bird},resting),null);
 assert.equal(answerPerchDiscovery(world,bird,resting,plan.key,'__proto__'),null);
 assert.equal(answerPerchDiscovery(world,bird,resting,'bad',plan.options[0].id),null);
 assert.equal(startPerchDiscovery(world,bird,{...resting,viewKey:''}),null);
 const reply=answerPerchDiscovery(world,bird,resting,plan.key,plan.options[0].id);
 assert.equal(perchSceneGeometry(plan,{...reply,feet:[.99,.99]},true),null);
 assert.equal(startPerchDiscovery(perchWorld('perch-mint-cozy').world,bird,resting),null);
 validateWorld(world);
});
test('mint default and non-cozy tiers do not enter B02',()=>{
 const a=perchWorld('perch-mint-cozy');assert.equal(startPerchDiscovery(a.world,a.bird,a.resting),null);
 const b=perchWorld('perch-rose-cozy');const item=b.world.decor.inventory.find(i=>i.id==='perch-rose-cozy');
 item.id='perch-rose-lovely';item.tier='lovely';b.world.decor.equipped.perch=item.id;
 assert.equal(startPerchDiscovery(b.world,b.bird,b.resting),null);
});
