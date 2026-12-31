import test from 'node:test';import assert from 'node:assert/strict';
import {fixture,deepFreeze} from './garden-memory-fixture.js';
import {memoryTrailToken} from '../src/garden-memory-trail.js';
import {comparisonWaterCardLinks as links} from '../src/garden-comparison-card-links.js';
const run=(w,id,a,b)=>links(w,memoryTrailToken(w),id,a,b);
test('one selected water memory offers precisely its existing diary card, not a second special screen',()=>{
 const w=deepFreeze(fixture()),before=JSON.stringify(w);
 assert.deepEqual(run(w,'b1','e1','e2').map(x=>[x.side,x.eventId,x.targetId]),[['second','e2','game-water-diary-e2']]);
 assert.deepEqual(run(w,'b1','e4','e3').map(x=>[x.side,x.eventId,x.targetId]),[['second','e3','game-water-diary-e3']]);
 assert.equal(JSON.stringify(w),before);
});
test('two different water choices preserve selection order, IDs, and labels',()=>{
 const w=fixture();const a=run(w,'b1','e2','e3'),b=run(w,'b1','e3','e2');
 assert.deepEqual(a.map(x=>x.eventId),['e2','e3']);assert.deepEqual(b.map(x=>x.eventId),['e3','e2']);
 assert.notEqual(a[0].label,a[1].label);assert.equal(a[0].label,b[1].label);
 assert.ok(a.every(x=>x.subjectId==='b1'&&x.worldId===w.worldId&&x.revision===w.revision));
});
test('solo water and glade never offer pair art path',()=>{
 const w=fixture();assert.deepEqual(run(w,'b1','e1','e4'),[]);
 assert.deepEqual(run(w,'b3','e6','e5').map(x=>x.eventId),['e5']);
});
test('same names cannot stand in for the selected bird; old event IDs never inferred',()=>{
 const w=fixture();assert.deepEqual(run(w,'b2','e1','e2'),[]);
 assert.deepEqual(run(w,'b1','e8','e2'),[]);
 assert.deepEqual(run(w,'b1','e2','e5').map(x=>x.eventId),['e2','e5']);
});
test('archived companion can be read but nothing authorizes outings or editing a save',()=>{
 const w=deepFreeze(fixture());const r=run(w,'b1','e2','e7');assert.equal(r[1].eventId,'e7');
 assert.deepEqual(Object.keys(r[1]).sort(),['eventId','label','revision','side','subjectId','targetId','worldId']);
});
test('stale revision/world, same observation/choice or malformed ID gives no link',()=>{
 const w=fixture(),token=memoryTrailToken(w);
 for(const t of [{...token,revision:token.revision-1},{...token,worldId:'different'},null])assert.deepEqual(links(w,t,'b1','e2','e3'),[]);
 for(const [a,b] of [['e2','e2'],['e3','e5'],['e2','#game-water-diary-e3']])assert.deepEqual(run(w,'b1',a,b),[]);
});
test('duplicate or removed record cannot return a stale anchor and view can always exit without mutation',()=>{
 const w=fixture();w.journal.push(structuredClone(w.journal[1]));assert.deepEqual(run(w,'b1','e2','e3'),[]);
 w.journal=w.journal.filter(x=>x.id!=='e2');assert.deepEqual(run(w,'b1','e2','e3'),[]);
});
