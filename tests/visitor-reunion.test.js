import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advanceTo,advanceTicks,homeReunion,inviteHomeReunion,
  resolveAdoption,findBird,dismissHomeFriend,endHomeVisits,homeVisitsClosed,
  validateWorld,serializeWorld,parseSave,economyToken,TICK_MS} from '../src/engine.js';

const start=Date.UTC(2026,11,15,7), at=t=>start+t*TICK_MS;
const save=w=>parseSave(serializeWorld(w));

test('a first visit missed while away is callable at the next opening with no passive draws',()=>{
  for(const offset of [0,59000,60000]){
    const w=createWorld(start), now=at(1440)+offset, seed=w.seed;
    advanceTo(w,start+30000);
    assert.equal(homeReunion(w,start+30000),null);
    advanceTo(w,now);
    const offer=homeReunion(w,now),token=economyToken(w);
    assert.equal(offer.id,'first');
    assert.equal(w.seed,seed);
    assert.equal(w.nextId,2);
    assert.equal(inviteHomeReunion(w,offer.id,token,now).birdId,'b2');
    const b=findBird(w,'b2');
    assert.equal(b.home,'visitor');
    assert.equal(b.sex,'male');
    assert.equal(b.personality.sociability,70);
    assert.equal(homeReunion(w,now),null);
    const after=serializeWorld(w);
    assert.equal(inviteHomeReunion(w,offer.id,token,now).changed,false);
    assert.equal(inviteHomeReunion(w,offer.id,economyToken(w),now).changed,false);
    assert.equal(serializeWorld(w),after);
    assert.equal(save(w).birds.length,2);
  }
});

test('a short daily player may meet the same bird again without creating a copy',()=>{
  const w=createWorld(start);
  advanceTo(w,at(3));
  const visitor=findBird(w,'b2');
  assert.equal(visitor.home,'visitor');
  assert.equal(homeReunion(w,at(3)),null);
  advanceTo(w,at(1440));
  const old=save(w),offer=homeReunion(old,at(1440)),seed=old.seed;
  assert.equal(offer.id,'b2');
  assert.equal(inviteHomeReunion(old,offer.id,economyToken(old),at(1440)).changed,true);
  assert.equal(findBird(old,'b2').home,'visitor');
  assert.equal(findBird(old,'b2').name,visitor.name);
  assert.equal(old.seed,seed);
  assert.equal(old.nextId,3);
  validateWorld(old);
});

test('a postponed request survives long absence and ordinary tick expiration, then resolves once',()=>{
  const w=createWorld(start);
  for(let i=1;i<=6;i++)advanceTo(w,at(i));
  const request=structuredClone(w.adoption.pending);
  assert.equal(request.birdId,'b2');
  advanceTo(w,at(1440));
  const resumed=save(w);
  advanceTo(resumed,at(1441));
  assert.deepEqual(resumed.adoption.pending,request);
  assert.equal(findBird(resumed,request.birdId).home,'visitor');
  assert.equal(homeReunion(resumed,at(1441)),null);
  const token=economyToken(resumed);
  assert.equal(resolveAdoption(resumed,request.birdId,'accept',token,at(1441)).changed,true);
  assert.equal(resolveAdoption(resumed,request.birdId,'accept',token,at(1441)).changed,false);
  assert.equal(resumed.adoption.pending,null);
  assert.equal(findBird(save(resumed),'b2').home,'resident');
});

test('a reunion after absence is temporary, offers no bonus and respects a goodbye',()=>{
  const w=createWorld(start);
  for(let i=1;i<=6;i++)advanceTo(w,at(i));
  const id=w.adoption.pending.birdId, seed=w.seed, points=w.decor.points;
  advanceTo(w,at(1440));
  assert.equal(w.seed,seed);
  assert.equal(w.decor.points,points);
  assert.equal(w.events.filter(e=>e.kind==='revisit'&&e.ids[0]===id).length,1);
  const token=economyToken(w),live=save(w);
  assert.equal(dismissHomeFriend(w,id,token,at(1440)).changed,true);
  assert.equal(w.adoption.pending,null);
  assert.equal(resolveAdoption(w,id,'accept',token,at(1440)).changed,false);
  assert.equal(findBird(w,id).home,'departed');
  advanceTicks(live,97,at(1537));
  assert.equal(findBird(live,id).home,'departed');
  assert.notEqual(live.adoption.pending?.birdId,id);
  assert.equal(resolveAdoption(live,id,'accept',token,at(1537)).changed,false);
  validateWorld(live);
});

test('choosing friendship or explicitly ending visits takes precedence over the offer',()=>{
  for(const action of ['later','dismiss','close']){
    const w=createWorld(start);advanceTicks(w,6,at(6));
    const id=w.adoption.pending.birdId, token=economyToken(w);
    if(action==='later'){
      resolveAdoption(w,id,'later',token,at(6));
      advanceTo(w,at(99));
      assert.equal(findBird(w,id).home,'departed');
      assert.equal(homeReunion(w,at(99)).id,id);
    }else{
      if(action==='dismiss')dismissHomeFriend(w,id,token,at(6));
      else {endHomeVisits(w,token,at(6));assert.equal(homeVisitsClosed(w,at(6)),true);}
      assert.equal(homeReunion(w,at(6)),null);
      assert.equal(homeReunion(w,at(1440)).id,id);
    }
    assert.equal(w.adoption.pending,null);
    validateWorld(w);
  }
});
