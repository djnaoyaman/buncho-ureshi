import test from 'node:test';
import assert from 'node:assert/strict';
import {makeStudioTemplate,validateStudioState} from '../src/studio.js';
import {createStudioDraftGate} from '../src/studio-draft-gate.js';
const original=JSON.stringify({...makeStudioTemplate(0),title:'合成の元作品'});
const next=JSON.stringify({...JSON.parse(original),title:'書き残す作品'});
const other=JSON.stringify({...JSON.parse(original),title:'別画面の絵'});
function deferred(){let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};}
function platform({initial=original,held=false}={}){
 let raw=initial,writes=0;
 const inside=deferred(),release=deferred();
 const gate=createStudioDraftGate({
  initialRaw:initial,requestLock:async(_name,cb)=>{inside.resolve();if(held)await release.promise;return cb();},
  readRaw:()=>raw,writeRaw:r=>{raw=r;writes++;},validateState:s=>validateStudioState(s,[])
 });
 return {gate,inside,release,get raw(){return raw},get writes(){return writes},
  observed:r=>{raw=r;gate.noteExternalStorageChange();},setUnobserved:r=>{raw=r;},
  submit:(r=next,extra={})=>gate.submit({nextRaw:r,stillCurrent:()=>true,...extra})};
}
for(const intermediate of [other,null])
 test('observed old client mutation and byte-identical restore while lock held',async()=>{
  const p=platform({held:true}),pending=p.submit();
  await p.inside.promise;p.observed(intermediate);p.observed(original);p.release.resolve();
  assert.deepEqual(await pending,{kind:'retain',reason:'stored-draft-changed'});
  assert.equal(p.raw,original);assert.equal(p.writes,0);
  assert.equal((await p.submit(next,{explicitReset:true})).reason,'stored-draft-changed');
  assert.equal(p.writes,0);
 });
test('observed mutation before any job and queue bursts are all held',async()=>{
 const p=platform();p.observed(other);p.observed(original);
 for(const result of await Promise.all([p.submit(),p.submit(other),p.submit(original)])){
  assert.equal(result.reason,'stored-draft-changed');
 }
 assert.equal(p.writes,0);assert.equal(p.raw,original);
});
test('async card preparation rechecks observation after await',async()=>{
 const p=platform(),entered=deferred(),resume=deferred();
 const result=p.gate.submit({requiredRaw:original,stillCurrent:()=>true,prepare:async()=>{
  entered.resolve();await resume.promise;return next;
 }});
 await entered.promise;p.observed(other);p.observed(original);resume.resolve();
 assert.equal((await result).reason,'stored-draft-changed');
 assert.equal(p.raw,original);assert.equal(p.writes,0);
});
test('own ordinary writes and identical no-op need no external observation',async()=>{
 const p=platform();assert.equal((await p.submit()).kind,'saved');
 assert.equal((await p.submit()).kind,'unchanged');assert.equal((await p.submit(other)).kind,'saved');
 assert.equal(p.raw,other);assert.equal(p.writes,2);
});
test('new mount has fresh expectation after conflict, without touching old saved bytes',async()=>{
 const old=platform();old.observed(other);old.observed(original);assert.equal((await old.submit()).kind,'retain');
 const fresh=platform({initial:old.raw});assert.equal((await fresh.submit()).kind,'saved');
 assert.equal(old.raw,original);assert.equal(fresh.raw,next);assert.equal(fresh.writes,1);
});
test('changed bytes without delivered event still rejected by original exact comparison',async()=>{
 const p=platform();p.setUnobserved(other);assert.equal((await p.submit()).reason,'stored-draft-changed');
 assert.equal(p.raw,other);assert.equal(p.writes,0);
});
test('explicitly document unavoidable undelivered byte-identical ABA limitation',async()=>{
 const p=platform();p.setUnobserved(other);p.setUnobserved(original);
 // The synchronous read cannot distinguish this from no change. An old
 // client that ignores Web Locks is not fully atomic; do not claim otherwise.
 assert.equal((await p.submit()).kind,'saved');
 assert.equal(p.writes,1);
});
