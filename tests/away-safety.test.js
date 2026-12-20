import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,advanceTo,parseSave,serializeWorld,validateWorld,TICK_MS} from '../src/engine.js';
import {advanceObservedWorld,advanceHomeClock,familyTimeHeld,confirmFamilyTime,familyMinutesLeft} from '../src/away-session.js';
import {LIFE_RULES} from '../src/life-care.js';

const now=Date.UTC(2026,11,15,7),day=86400000;
const reload=w=>parseSave(serializeWorld(w));

test('a 61-day clock jump never writes the unverified date or silently loses the household',()=>{
 const w=createWorld(now);
 for(let i=0;i<5;i++)createBird(w,{home:'resident'});
 const before=reload(w);
 advanceObservedWorld(w,now+61*day,{returning:true});
 assert.equal(familyTimeHeld(w),true);
 for(const key of ['birds','tick','clock','lastUpdated','lifecycle','careRules','careSchedule','economy','journal','away','decor','seed'])assert.deepEqual(w[key],before[key],key);
 const held=reload(w);
 advanceObservedWorld(w,now+91*day,{returning:true});
 advanceHomeClock(w,now+91*day,{present:true});
 assert.deepEqual(w,held);
 assert.equal(confirmFamilyTime(w,now+61*day),true);
 assert.equal(confirmFamilyTime(w,now+61*day),false);
 assert.equal(w.paused,false);
 assert.equal(w.tick,0);
 assert.equal(w.lastUpdated,now+61*day);
 assert.equal(w.birds.filter(b=>b.home==='resident').length,6);
 assert.ok(w.lifecycle.birds.every(s=>!s.death));
 assert.ok(w.careRules.birds.every(s=>s.healthGraceUntil>=now+62*day));
 assert.equal(w.careRules.seenAt,now+61*day);
 assert.equal(w.seed,before.seed);
 assert.deepEqual(reload(w),w);
});

test('correcting the date while the clock is held recovers normal story time',()=>{
 const w=createWorld(now),expected=createWorld(now);
 advanceObservedWorld(w,now+90*day,{returning:true});
 assert.equal(familyTimeHeld(w),true);
 confirmFamilyTime(w,now+10*TICK_MS);
 advanceObservedWorld(expected,now+10*TICK_MS,{returning:true});
 assert.equal(w.tick,10);
 assert.equal(w.lastUpdated,expected.lastUpdated);
 assert.equal(w.paused,false);
 assert.deepEqual(w.away,expected.away);
 assert.deepEqual(w.lifecycle,expected.lifecycle);
 assert.deepEqual(w.birds,expected.birds);
 validateWorld(w);
});

test('a family close to its final minute remains paused until a deliberate resume',()=>{
 const w=createWorld(now);
 advanceTo(w,now+(LIFE_RULES.lifespanTicks-1)*TICK_MS);
 assert.equal(familyMinutesLeft(w),1);
 const at=w.lastUpdated+TICK_MS;
 advanceObservedWorld(w,at,{returning:true});
 assert.equal(familyTimeHeld(w),true);
 confirmFamilyTime(w,at);
 assert.equal(w.paused,true);
 assert.equal(familyTimeHeld(w),false);
 advanceObservedWorld(w,at+TICK_MS);
 assert.equal(w.lifecycle.birds[0].death,null);
 assert.equal(familyMinutesLeft(w),1);
 validateWorld(w);
});

test('an intentional pause or a pending decision still suppresses absent story time',()=>{
 const w=createWorld(now);
 w.paused=true;
 advanceObservedWorld(w,now+61*day,{returning:true});
 assert.equal(familyTimeHeld(w),false);
 assert.equal(w.paused,true);
 assert.equal(w.tick,0);
 const waiting=createWorld(now);
 advanceObservedWorld(waiting,now+61*day,{advance:false,returning:true});
 assert.equal(familyTimeHeld(waiting),false);
 assert.equal(waiting.lastUpdated,now);
 assert.equal(waiting.tick,0);
 validateWorld(w);validateWorld(waiting);
});

test('care decay starts at fledging only during observed time, with identical bars and fractions across checkpoints',()=>{
 function run(minutes,present=true){
  const w=createWorld(now);
  const dad=createBird(w,{home:'resident',sex:'male'});
  const child=createBird(w,{home:'resident',stage:'egg',generation:1,parents:['b1',dad.id]});
  for(const t of minutes)advanceTo(w,now+t*TICK_MS,{present});
  const b=reload(w).birds.find(b=>b.id===child.id);
  const {foodRemainder,energyRemainder}=w.careRules.birds.find(s=>s.birdId===b.id);
  return {stage:b.stage,food:b.needs.food,energy:b.needs.energy,foodRemainder,energyRemainder};
 }
 assert.deepEqual(run([5376]),run([1008,5376]));
 assert.equal(run([5376]).food,40);assert.equal(run([5376]).energy,40);
 assert.deepEqual(run([1600]),run([336,1009.5,1600]));
 assert.equal(run([1600]).food,68);
 assert.equal(run([1008]).food,80);
 assert.deepEqual(run([5376],false),run([1008,5376],false));
 assert.deepEqual(run([5376],false),{stage:'adult',food:80,energy:80,foodRemainder:0,energyRemainder:0});
 assert.equal(run([1600],false).food,80);
});
