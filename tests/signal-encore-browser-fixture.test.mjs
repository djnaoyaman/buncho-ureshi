import test from 'node:test';
import assert from 'node:assert/strict';
import {serializeWorld,validateWorld} from '../src/engine.js';
import {openHomeEncore,answerHomeEncore} from '../src/home-signal-encore.js';
import {advanceObservedWorld} from '../src/away-session.js';
import {syncCollectionEndings} from '../src/collection-endings.js';
import {matrix,syntheticWorld,syntheticGuestVisit,expectedEncore,nativeReceipt,NOW} from './fixtures/signal-encore-browser.mjs';
function ctx(b,used=false){return {nativeReady:true,source:'ordinary',otherFlow:false,alive:true,visible:true,tabCurrent:true,sheetOpen:true,pending:false,moving:false,panel:'garden',selectedId:b.id,viewKey:'browser-fixture',tabKey:'synthetic-only',turnKey:'turn-1',encoreUsed:used,snapshotCurrent:true};}
test('fixture covers exactly 32 ordinary routes and all eight age/color variants',()=>{
 assert.equal(matrix.length,32);assert.equal(new Set(matrix.map(c=>[c.profile,c.first,c.answer,c.width].join('/'))).size,32);
 assert.equal(new Set(matrix.map(c=>c.stage+'/'+c.color)).size,8);
});
for(const c of matrix)test([c.profile,c.stage,c.color,c.first,c.answer,c.width].join('/'),()=>{
 const w=syntheticWorld(c),b=w.birds[0],before=serializeWorld(w),receipt=nativeReceipt(w,b.id,c.first),expected=expectedEncore(c.profile,c.stage,c.first,c.answer);
 assert.equal(receipt.family,null);
 const t=openHomeEncore(w,b,ctx(b),receipt.lead,receipt.reply);assert.ok(t);assert.equal(t.scene.pose,expected.cue);assert.equal(t.scene.mark,expected.mark);
 assert.equal(t.scene.perched,receipt.reply.perched);assert.equal(t.options[0].label,expected.label);
 const done=answerHomeEncore(w,b,ctx(b,true),t,t.token,c.answer);assert.ok(done);assert.equal(done.scene.pose,expected.pose);assert.equal(done.phase,c.answer==='join'?'joined':'rested');
 assert.equal(done.scene.mark,c.answer==='rest'?null:expected.joinedMark);assert.equal(serializeWorld(w),before);
});
test('equal named family has an authentic family echo and cannot enter B08',()=>{
 const w=syntheticWorld({family:true}),b=w.birds[0],r=nativeReceipt(w,b.id,'stay');assert.ok(r.family);assert.equal(r.family.peer.id,w.birds[2].id);
 assert.equal(openHomeEncore(w,b,ctx(b),r.lead,r.reply),null);
});
test('ordinary poll fixture advances revision but preserves its eligible action',()=>{
 const w=syntheticWorld({profile:'social',paused:false}),next=structuredClone(w);
 advanceObservedWorld(next,NOW+1000,{observedAt:NOW+1000,active:true});syncCollectionEndings(next);
 assert.ok(next.revision>w.revision);assert.deepEqual(next.birds[0].action,w.birds[0].action);validateWorld(next);
});
for(const key of ['finches','cockatiel'])test('F3 authentic active visit fixture '+key,async()=>{
 const w=await syntheticGuestVisit(key),b=w.birds[0],r=nativeReceipt(w,b.id,'copy');
 assert.equal(w.guestFriendships.active.key,key);assert.equal(w.guestFriendships.active.birdId,b.id);
 assert.equal(openHomeEncore(w,b,ctx(b),r.lead,r.reply),null);
});
