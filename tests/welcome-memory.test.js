import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,feedBird,petBird,advanceTo,renameBird,parseSave,serializeWorld} from '../src/engine.js';
import {advanceObservedWorld} from '../src/away-session.js';
import {returnMemory} from '../src/away-reports.js';

const t=Date.UTC(2026,11,15,14,55),day=86400000,min=60000; // Dec 15, 23:55 JST
const comeBack=(w,at)=>advanceObservedWorld(w,at,{returning:true});
test('care follows the real recipient even if the player renames a bird; JST midnight matters',()=>{
 const w=createWorld(t);
 const second=createBird(w,{home:'resident',name:'こゆき'});
 assert.equal(feedBird(w,'b1',t).changed,true);
 assert.equal(petBird(w,second.id,t).changed,true);
 renameBird(w,second.id,'きぬ');
 comeBack(w,t+10*min);
 const before=serializeWorld(w),memory=returnMemory(w,t+10*min);
 assert.equal(memory.label,'きのう');assert.equal(memory.day,'2026-12-15');
 assert.match(memory.text,/きぬ.*なでて/);assert.equal(memory.birdId,second.id);
 assert.equal(serializeWorld(w),before);
 assert.deepEqual(returnMemory(parseSave(before),t+10*min),memory);
});
test('a gap of several days is dated, never called yesterday; no invented time after reversal',()=>{
 const w=createWorld(t);feedBird(w,'b1',t);
 comeBack(w,t+18*day);
 const m=returnMemory(w,t+18*day);
 assert.match(m.text,/おもち.*ごはん/);
 assert.equal(m.label,'2026年12月15日');
 assert.equal(returnMemory(w,t+10*day),null);
 w.clock.legacyEventMax=w.nextEvent-1;
 assert.equal(returnMemory(w,t+18*day),null);
});
test('a real hatch during absence takes precedence and is dated at the event, not opening',()=>{
 const w=createWorld(t);
 const child=createBird(w,{home:'resident',stage:'egg',name:'おこめ'});
 feedBird(w,'b1',t);
 comeBack(w,t+2*day);
 const hit=w.events.find(e=>e.kind==='hatch'&&e.ids[0]===child.id);
 assert.ok(hit);
 const m=returnMemory(w,t+2*day);
 assert.equal(m.day,'2026-12-16');assert.match(m.text,/おこめ.*うまれた/);
 assert.equal(child.stage,'juvenile');
});
test('only a recorded visit qualifies, without declaring that a departed friend is still here',()=>{
 const w=createWorld(t);
 assert.equal(returnMemory(w,t),null);
 advanceTo(w,t+min);
 const friend=w.birds.find(b=>b.id==='b2');
 comeBack(w,t+day);
 assert.equal(friend.home,'departed');
 const m=returnMemory(w,t+day);
 assert.equal(m.text,friend.name+'が あそびに きたね。');
 assert.equal(m.label,'きのう');
});
test('no record gives no letter, and a later return cannot replay an old meal as recent',()=>{
 const w=createWorld(t);comeBack(w,t+day);
 assert.equal(returnMemory(w,t+day),null);
 feedBird(w,'b1',t+day);
 comeBack(w,t+day+61*min);
 assert.equal(returnMemory(w,t+day+61*min).label,'きのう');
 comeBack(w,t+2*day+10*min);
 assert.equal(returnMemory(w,t+2*day+10*min),null);
});
