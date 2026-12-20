import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,renameBird,feedBird,petBird,talkToBird,collectDropping,cleanGarden,parseSave,serializeWorld,validateWorld,reconcileImportedCare,advanceTo,claimCareBase,economyToken} from '../src/engine.js';
import {advanceHomeClock,advanceObservedWorld} from '../src/away-session.js';
import {relaxedBird} from '../src/care-rules.js';
const NOW=Date.UTC(2026,11,20),DAY=86400000;
function home(){
 const w=createWorld(NOW,42);w.paused=true;createBird(w,{home:'resident',sex:'male'});
 w.birds.forEach((b,i)=>{renameBird(w,b.id,'合成'+i);b.needs.food=80-i*20;b.needs.energy=75+i*5;});
 return w;
}
const reload=w=>parseSave(serializeWorld(w));
for(const days of [1,7,30])test(`rest for ${days} days leaves both family care bars and all protected history intact`,()=>{
 const w=home(),before=reload(w),at=NOW+days*DAY;advanceObservedWorld(w,at,{returning:true});
 assert.deepEqual(w.birds,before.birds);
 for(const key of ['worldId','seed','tick','clock','journal','decor','studio','gems','archive','events'])assert.deepEqual(w[key],before[key],key);
 assert.equal(w.economy.gold,before.economy.gold);
 assert.equal(w.lifecycle.birds.every(b=>!b.death&&!b.condition),true);
 assert.deepEqual(w.lifecycle.birds.map(b=>b.lastCareAt),before.lifecycle.birds.map(b=>b.lastCareAt));
 assert.equal(w.careRules.seenAt,at);
 assert.ok(w.careRules.birds.every(s=>s.at===at));
 assert.deepEqual(reload(w),w);validateWorld(w);
 advanceHomeClock(w,at+1000,{present:true});assert.deepEqual(w.birds,before.birds);
});
test('a saved sub-point of real play survives rest and is spent only by later observed play',()=>{
 const w=home(),b=w.birds[0],start=b.needs.food;
 advanceTo(w,NOW+DAY/60,{present:true});let r=relaxedBird(w,b.id);assert.equal(r.foodRemainder,DAY/2);
 const at=NOW+7*DAY;advanceHomeClock(w,at,{present:false});assert.equal(b.needs.food,start);assert.equal(r.foodRemainder,DAY/2);
 const saved=reload(w);advanceTo(saved,at+DAY/60,{present:true});assert.equal(saved.birds[0].needs.food,start-1);assert.equal(relaxedBird(saved,b.id).foodRemainder,0);validateWorld(saved);
});
test('paid care still restores both bars, a known illness remains recorded, and days never spend Gems',()=>{
 const w=home();w.lifecycle.caretaker={fromAt:NOW,until:NOW+DAY};const at=NOW+7*DAY;
 advanceHomeClock(w,at);assert.ok(w.birds.every(b=>b.needs.food===100&&b.needs.energy===100));assert.equal(w.lifecycle.caretaker.until,NOW+DAY);validateWorld(w);
 const sick=home();sick.lifecycle.birds[0].condition={kind:'respiratory',sinceAt:NOW,deadlineAt:NOW+DAY};const before=reload(sick);
 advanceHomeClock(sick,at);assert.deepEqual(sick.lifecycle.birds[0].condition,before.lifecycle.birds[0].condition);assert.equal(sick.lifecycle.birds[0].death,null);assert.deepEqual(sick.birds,before.birds);
 const gold=sick.economy.gold,gems=sick.decor.points;assert.equal(claimCareBase(sick,economyToken(sick),at).gemAward,210);assert.equal(claimCareBase(sick,economyToken(sick),at).gemAward,0);assert.equal(sick.economy.gold,gold);assert.equal(sick.decor.points,gems+210);
 validateWorld(sick);
});
test('direct taps and restore cannot charge the missed interval before the first poll',()=>{
 const at=NOW+7*DAY;
 for(const action of [(w,id)=>feedBird(w,id,at),(w,id)=>petBird(w,id,at),(w,id)=>talkToBird(w,id,'こんにちは',at),w=>cleanGarden(w,at),w=>collectDropping(w,'missing',w.revision,at)]){
  const w=home(),other=structuredClone(w.birds[1].needs);action(w,w.birds[0].id);assert.deepEqual(w.birds[1].needs,other);validateWorld(w);
 }
 const incoming=home(),current=reload(incoming);const before=reload(current);reconcileImportedCare(incoming,current,at);
 assert.deepEqual(incoming.birds,before.birds);assert.deepEqual(current,before);validateWorld(incoming);
});
