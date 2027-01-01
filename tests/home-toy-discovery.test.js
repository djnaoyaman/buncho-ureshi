import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TOY_DISCOVERY_TARGETS as targets} from '../src/home-toy-discovery-targets.js';
import {openToyDiscovery as open,currentToyDiscovery as current,advanceToyDiscovery as advance,
 presentToyDiscovery as present,TOY_DISCOVERY_IDS as ids} from '../src/home-toy-discovery.js';
import {fixture,profiles} from '../fixtures/toy-discovery-fixture.js';
const openF=f=>open(f.world,f.bird,f.context,f.gates);
const currentF=(f,s)=>current(f.world,f.bird,f.context,f.gates,s);
const advanceF=(f,s,c,t=s.token)=>advance(f.world,f.bird,f.context,f.gates,s,t,c);
const show=(f,s,loaded)=>present(f.world,f.bird,f.context,f.gates,s,loaded);
const ready=id=>({ready:true,asset:targets[id].asset,width:targets[id].size[0],height:targets[id].size[1]});
const safeLayout=({layout:{bird,photo,marker,perchY}},stage)=>{
 assert.ok(bird.foot[0]-bird.maxWidth/2>=0&&bird.foot[0]+bird.maxWidth/2<=320);
 assert.equal(bird.foot[1],perchY);
 assert.equal(bird.maxWidth,stage==='juvenile'?42:54);
 assert.ok(bird.foot[1]-bird.maxHeight>=0);
 assert.ok(photo.x>=0&&photo.x+photo.width<=320&&photo.y+photo.height<=perchY);
 if(marker){
  assert.ok(marker.cx-marker.rx>=photo.x-1e-8&&marker.cx+marker.rx<=photo.x+photo.width+1e-8);
  assert.ok(marker.cy-marker.ry>=photo.y-1e-8&&marker.cy+marker.ry<=photo.y+photo.height+1e-8);
  assert.equal(bird.pose,marker.cx>bird.foot[0]?'right':'left');
  assert.ok(bird.side==='left'?bird.foot[0]+bird.maxWidth/2<photo.x:
   bird.foot[0]-bird.maxWidth/2>photo.x+photo.width,'native sprite envelope does not cover toy');
 }
};
test('exact 15 previously unassigned IDs, no cozy or existing lovely ladder',()=>{
 assert.equal(ids.length,15);
 assert.equal(ids.includes('toy-sky-lovely'),false);
 assert.equal(ids.some(x=>x.endsWith('-cozy')),false);
 assert.equal(new Set(ids).size,15);
 const source=JSON.parse(readFileSync(new URL('../fixtures/asset-geometry.json',import.meta.url)));
 for(const id of ids){
  assert.deepEqual(targets[id],source[id]);
  assert.match(source[id].sha256,/^[a-f0-9]{64}$/);
  assert.equal(targets[id].parts.length,2);
  assert.notEqual(targets[id].parts[0].label,targets[id].parts[1].label);
  assert.notEqual(targets[id].parts[0].fallback,targets[id].parts[1].fallback);
 }
});
for(const id of ids)for(const mood of Object.keys(profiles))for(const stage of ['adult','juvenile'])
 for(const source of ['noticed','ask','furniture'])for(const input of ['part-1','part-2','bird-choice']){
  if(mood==='quiet'&&source==='furniture')continue; // real gate may choose perch or decline
  test([id,mood,stage,source,input].join(' '),()=>{
   const f=fixture(id,mood,stage,source); f.freeze();
   const before=JSON.stringify(f.world),ctx=JSON.stringify(f.context);
   const s=openF(f);assert.ok(s);assert.equal(s.plan.profile,mood);assert.deepEqual(s.options,['part-1','part-2','bird-choice','close']);
   const init=show(f,s,ready(id));safeLayout(init,stage);
   assert.equal(init.photoReady,true);assert.equal(init.reaction,null);
   const a=advanceF(f,s,input);assert.ok(a);assert.notEqual(s.token,a.token);
   const viewed=show(f,a,ready(id));assert.equal(viewed.initiatedBy,input==='bird-choice'?'bird':'child');
   const expected=input==='bird-choice'?(['quiet','social'].includes(mood)?'part-2':'part-1'):input;
   assert.equal(a.reply.partId,expected);
   assert.equal(viewed.reaction,{quiet:'glance',curious:'inspect',social:'call',calm:'watch'}[mood]);
   assert.equal(viewed.distance,{quiet:'far',curious:'near',social:'middle',calm:'middle'}[mood]);
   assert.ok(viewed.line.includes(viewed.observation));safeLayout(viewed,stage);assert.ok(viewed.layout.marker);
   const fallback=show(f,a,{ready:false});assert.equal(fallback.photoReady,false);assert.equal(fallback.layout.marker,null);
   assert.equal(fallback.observation,targets[id].parts.find(p=>p.id===expected).fallback);
   assert.ok(fallback.line.includes(fallback.observation));safeLayout(fallback,stage);
   assert.equal(advanceF(f,a,input),null,'no repeated pressure');
   assert.equal(advanceF(f,a,a.options[0],s.token),null,'reject stale tap token');
   const b=advanceF(f,a,a.options[0]);assert.ok(b);assert.equal(b.stage,'finish');
   const second=show(f,b,ready(id));safeLayout(second,stage);
   assert.notEqual(viewed.observation,second.observation);
   assert.notDeepEqual(viewed.layout.marker,second.layout.marker);
   assert.notDeepEqual(viewed.layout.bird.foot,second.layout.bird.foot);
   assert.deepEqual(b.options,['close']);assert.equal(b.seen.length,2);
   assert.equal(advanceF(f,b,'bird-choice'),null);
   assert.equal(advanceF(f,b,b.seen[0]),null);
   for(const entry of [s,a,b]){
    const end=advanceF(f,entry,'close');assert.ok(end);assert.equal(end.stage,'closed');
    assert.equal(show(f,end,ready(id)),null);assert.equal(advanceF(f,end,'close'),null);
   }
   assert.ok(f.gateCalls.interest>=10,'fresh check on render and all inputs');
   if(source==='furniture')assert.ok(f.gateCalls.furniture>=10,'recompute actual selection gate');
   assert.equal(JSON.stringify(f.world),before);assert.equal(JSON.stringify(f.context),ctx);
   assert.ok(Object.isFrozen(b)&&Object.isFrozen(b.reply)&&Object.isFrozen(b.options));
  });
 }
for(const id of ids)test('quiet real furniture refusal does not bar ask/notice '+id,()=>{
 const f=fixture(id,'quiet','adult','furniture');f.freeze();assert.equal(openF(f),null);
 for(const source of ['noticed','ask']){
  const next={...f,context:{...f.context,source}};
  const s=openF(next);assert.ok(s);assert.equal(advanceF(next,s,'bird-choice').reply.distance,'far');
 }
});
const mutations={
 'revision':f=>f.world.revision++,
 'other same-name bird selected':f=>f.context.selectedId=f.twin.id,
 'same ID new birth':f=>f.bird.bornTick++,
 'new world':f=>f.world.worldId='new-world',
 'new tab':f=>f.context.tabKey='tab-generation-2',
 'new sheet':f=>f.context.viewKey='sheet-2',
 'new turn':f=>f.context.turnKey='new-turn-2',
 'view closed':f=>f.context.open=false,
 'background tab':f=>f.context.visible=false,
 'obsolete tab':f=>f.context.tabCurrent=false,
 'storage pending':f=>f.context.pending=true,
 'movement pending':f=>f.context.moving=true,
 'controller invalid':f=>f.context.alive=false,
 'visit host':f=>f.world.field.hostId='elsewhere',
 'friend home':f=>f.world.field.place='friend',
 'fixed NPC visit':f=>f.world.guestFriendships.active={id:'edo-cockatiel'},
 'garden':f=>f.world.encounters.garden.open=true,
 'raptor':f=>f.world.encounters.raptor.active={hostile:false},
 'encounter':f=>f.world.encounters.active={id:'encounter'},
 'queue':f=>f.world.encounters.queue=[{}],
 'toy replaced':f=>f.world.decor.equipped.toy='toy-mint-cozy',
 'perch replaced':f=>{f.world.decor.inventory.push({id:'perch-rose-cozy',slot:'perch',color:'rose',tier:'cozy'});f.world.decor.equipped.perch='perch-rose-cozy'},
 'bad item slot':f=>f.world.decor.inventory[0].slot='bath',
 'duplicate item':f=>f.world.decor.inventory.push({...f.world.decor.inventory[0]}),
 'bird duplicate':f=>f.world.birds.push({...f.bird}),
 'visitor':f=>f.bird.home='visitor',
 'departed':f=>f.bird.home='departed',
 'stage changed':f=>f.bird.stage='juvenile',
 'not adult or juvenile':f=>f.bird.stage='chick',
 'not resting':f=>f.bird.action.kind='eat',
 'partner activity':f=>f.bird.action.target=f.twin.id,
 'energy':f=>f.bird.needs.energy=49,
 'food':f=>f.bird.needs.food=59,
 'health':f=>f.bird.syntheticCondition=true,
 'another resident unwell':f=>f.twin.syntheticCondition=true,
 'invalid trait':f=>f.bird.personality.curiosity=NaN,
 'new personality':f=>f.bird.personality.curiosity=77,
 'notice expired':f=>f.context.noticed=false,
 'wrong gate':f=>f.gates.homeToyInterest=()=>({choice:'toy-mint-cozy',interest:'watch'}),
 'gate missing':f=>delete f.gates.homeToyInterest,
 'missing safety evidence':f=>delete f.context.tabCurrent
};
for(const [name,mutate] of Object.entries(mutations))test('live state invalidation '+name,()=>{
 const f=fixture(ids[0]);const s=openF(f);assert.ok(s);
 mutate(f);assert.equal(currentF(f,s),null);assert.equal(advanceF(f,s,'part-1'),null);assert.equal(show(f,s,ready(ids[0])),null);
});
test('same-name distinct resident cannot accept old turn',()=>{
 const f=fixture(ids[0]);const s=openF(f);
 f.context.selectedId=f.twin.id;
 assert.equal(current(f.world,f.twin,f.context,f.gates,s),null);
 const other=open(f.world,f.twin,f.context,f.gates);assert.ok(other);assert.notEqual(other.key,s.key);
});
test('explicit ask must be actually opened and cannot fake noticed',()=>{
 const f=fixture(ids[0],'quiet','adult','ask');delete f.context.askOpen;
 assert.equal(openF(f),null);f.context.askOpen=true;f.context.noticed=false;
 assert.ok(openF(f));f.context.source='noticed';assert.equal(openF(f),null);
});
test('live furniture selection is real and contains equipped item',()=>{
 const f=fixture(ids[0],'curious','adult','furniture');const s=openF(f);assert.ok(s);
 f.gates.homeFurnitureChoice=()=>({slot:'bath',itemId:'bath-rose-cozy'});assert.equal(currentF(f,s),null);
 f.context.picks=[ids[0],ids[0]];assert.equal(openF(f),null);
});
test('canonical replay ignores forged response body and rejects invalid history',()=>{
 const f=fixture(ids[0]);const s=openF(f);const a=advanceF(f,s,'part-1');
 const forged={...a,reply:{partId:'part-2',distance:'far',reaction:'call'}};
 assert.deepEqual(currentF(f,forged),a);
 assert.equal(currentF(f,{...a,history:['part-1','part-1']}),null);
 assert.equal(currentF(f,{...a,token:'other'}),null);
 assert.equal(currentF(f,{...a,stage:'finish'}),null);
});
test('wrong decoded photo or dimensions use text-only focus fallback',()=>{
 const f=fixture(ids[0]);const s=advanceF(f,openF(f),'part-1');
 for(const loaded of [null,{...ready(ids[0]),asset:'wrong.webp'},{...ready(ids[0]),width:1},{...ready(ids[0]),ready:false}]){
  const view=show(f,s,loaded);assert.equal(view.photoReady,false);assert.equal(view.layout.marker,null);assert.ok(view.line);
 }
});
test('invalid inputs fail closed, legacy toys retain caller responsibility',()=>{
 for(const id of ['toy-mint-cozy','toy-sky-lovely','toy-rose-special-unknown']){
  const f=fixture(id);assert.equal(openF(f),null);
 }
 assert.equal(open(null,null,null,null),null);
});
