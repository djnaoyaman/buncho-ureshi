import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,economyToken,validateWorld,eventText,homeCompanionCandidates,inviteHomeCompanion} from '../src/engine.js';
import {fieldPositions} from '../src/field-visuals.js';
const NOW=Date.UTC(2026,11,20);
function family(){
 const w=createWorld(NOW,42);w.paused=true;
 const a=w.birds[0],b=createBird(w,{name:'ゆき',home:'resident',sex:'male'}),c=createBird(w,{name:'そら',home:'resident',stage:'juvenile',parents:[a.id,b.id],generation:1});
 a.partner=b.id;b.partner=a.id;a.pairTick=b.pairTick=w.tick;
 for(const x of [a,b,c]){x.personality={curiosity:70,sociability:60,caution:20};x.needs.energy=80;}
 a.preference=b.preference='水浴び';c.preference='静かな枝';
 validateWorld(w);return w;
}
function choose(w,a,b,token=economyToken(w)){return inviteHomeCompanion(w,a.id,b.id,token);}
test('choosing a family member changes their actual shared action, relationship and individual memories without currency or clock changes',()=>{
 const w=family(),[a,b,c]=w.birds,before=structuredClone(w);
 assert.deepEqual(homeCompanionCandidates(w,a).map(x=>x.id),[b.id,c.id]);assert.deepEqual(w,before);
 const alternate=structuredClone(w),[aa,bb,cc]=alternate.birds;
 const bath=choose(w,a,b),play=choose(alternate,aa,cc);
 assert.equal(bath.topic,'bath');assert.equal(play.topic,'play');
 for(const [world,x,y,other,kind] of [[w,a,b,c,'bath'],[alternate,aa,cc,bb,'play']]){
  assert.deepEqual(x.action,{kind,target:y.id,startedTick:world.tick});
  assert.deepEqual(y.action,{kind,target:x.id,startedTick:world.tick});
  assert.equal(x.relations[y.id].meetings,1);assert.equal(y.relations[x.id].trust,12);
  const e=world.events.at(-1);assert.equal(e.kind,kind);assert.deepEqual(e.ids,[x.id,y.id]);
  assert.ok(eventText(world,e).includes(x.name));assert.ok(eventText(world,e).includes(y.name));
  assert.deepEqual(x.memories.at(-1),{kind,otherId:y.id,tick:world.tick});
  assert.deepEqual(y.memories.at(-1),{kind,otherId:x.id,tick:world.tick});
  assert.deepEqual(other,before.birds.find(z=>z.id===other.id));
  const restored=structuredClone(world);
  for(const z of restored.birds){const original=before.birds.find(v=>v.id===z.id);for(const key of ['action','relations','memories','mood','needs'])z[key]=original[key];}
  for(const key of ['revision','nextEvent','events'])restored[key]=before[key];
  assert.deepEqual(restored,before);
  assert.deepEqual(validateWorld(JSON.parse(JSON.stringify(world))),world);
  const positions=fieldPositions(world.birds,'wide','home');
  assert.equal(positions.get(x.id).y,positions.get(y.id).y);
  assert.ok(Math.abs(positions.get(x.id).x-positions.get(y.id).x)<.25);
 }
});
test('declines and stale or invalid requests are read-only, including unsuitable partners',()=>{
 for(const scenario of ['tired','hungry','wary','nest','stale','self','visitor','departed','egg','chick','ill','dead','away','hostile','open']){
  const w=family(),[a,b]=w.birds;let peer=b,token=economyToken(w);
  if(scenario==='tired')b.needs.energy=30;if(scenario==='hungry')a.needs.food=20;
  if(scenario==='wary')b.personality.caution=90;if(scenario==='nest')a.action.kind='nest';
  if(scenario==='stale')token.revision--;if(scenario==='self')peer=a;
  if(['visitor','departed'].includes(scenario))b.home=scenario;
  if(['egg','chick'].includes(scenario))b.stage=scenario;
  if(scenario==='ill')w.lifecycle.birds.find(s=>s.birdId===b.id).condition={kind:'injury'};
  if(scenario==='dead')w.lifecycle.birds.find(s=>s.birdId===b.id).death={cause:'illness',at:NOW,tick:0};
  if(scenario==='away')w.field.place='park';if(scenario==='hostile')w.encounters.raptor.active={hostile:true};
  if(scenario==='open')w.encounters.garden.open=true;
  const before=structuredClone(w),result=choose(w,a,peer,token);
  assert.ok(result.reason,scenario);assert.equal(result.gemAward,0);assert.deepEqual(w,before,scenario);
 }
});
test('an existing pair keeps playing, and repeating or reversing a meeting does not farm progress',()=>{
 const w=family(),[a,b,c]=w.birds;
 choose(w,a,b);let before=structuredClone(w);
 assert.equal(choose(w,b,a).reason,'together');assert.equal(choose(w,c,b).reason,'busy');assert.deepEqual(w,before);
 a.action.kind=b.action.kind='rest';a.action.target=b.action.target=null;
 before=structuredClone(w);choose(w,b,a);
 for(const x of w.birds)assert.deepEqual(x.relations,before.birds.find(y=>y.id===x.id).relations);
 assert.deepEqual(w.events,before.events);assert.deepEqual(w.economy,before.economy);assert.equal(w.seed,before.seed);
});
test('a saturated event counter never rewrites old diary IDs',()=>{
 const w=family(),[a,b]=w.birds;w.nextEvent=Number.MAX_SAFE_INTEGER;const before=structuredClone(w);
 choose(w,a,b);assert.deepEqual(w.events,before.events);assert.deepEqual(w.journal,before.journal);assert.equal(w.nextEvent,before.nextEvent);
});
