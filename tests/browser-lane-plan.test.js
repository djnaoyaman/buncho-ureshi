import test from 'node:test';
import assert from 'node:assert/strict';
import {BROWSER_WEIGHT_PROFILE,planBrowserLanes} from '../scripts/browser-lane-plan.mjs';

const counts={
 'companion-cards.spec.js':5,'friend-cages.spec.js':5,'game-sharing.spec.js':2,
 'game-startup.spec.js':11,'garden-visits.spec.js':10,'guest-friends.spec.js':12,
 'home-bath-contact.spec.js':49,'home-camera.spec.js':9,'home-care-response.spec.js':60,
 'home-furniture-choice.spec.js':52,'home-group-meal-contact.spec.js':21,'home-identity-labels.spec.js':57,
 'home-juvenile-meal-contact.spec.js':45,'home-signal-encore.spec.js':61,'home-upper-perch-controls.spec.js':18,
 'home-water-art.spec.js':2,'home-water-recall.spec.js':2,'photo-furniture.spec.js':26,
 'room-companion.spec.js':94,'room-trail-comparison.spec.js':37,'room-trail-furniture.spec.js':42,
 'room-trail-studio.spec.js':11,'save-protection.spec.js':21,'studio.spec.js':16
};
const FURNITURE='room-trail-furniture.spec.js';
function makeRecords(engine){
 return Object.entries(counts).flatMap(([file,n])=>Array.from({length:n},(_,i)=>{
  const title=file===FURNITURE?Object.keys(BROWSER_WEIGHT_PROFILE[engine].furniture)[i]:'synthetic '+i;
  const id=engine+':'+file+':'+i;
  return {id,file:'tests/browser/'+file,title,selector:id};
 }));
}
const ids=lanes=>lanes.flatMap(x=>x.records.map(r=>r.id)).sort();
const sourceIds=records=>records.map(r=>r.id).sort();
const laneIds=lanes=>lanes.map(lane=>lane.records.map(r=>r.id));
function assertNoFileSplits(lanes,except=null){
 const owners=new Map();
 lanes.forEach((lane,i)=>lane.records.forEach(record=>{
  const file=record.file.split('/').at(-1);
  if(file===except)return;
  if(owners.has(file))assert.equal(owners.get(file),i,'unexpected case split '+file);
  else owners.set(file,i);
 }));
}
for(const engine of ['chrome','webkit']){
 test(engine+' measured 668-case, 24-file profile, approved only furniture case split',()=>{
  const profile=BROWSER_WEIGHT_PROFILE[engine],records=makeRecords(engine);
  assert.equal(records.length,668);assert.equal(Object.keys(profile.files).length,24);
  assert.equal(Object.keys(profile.furniture).length,42);
  assert.deepEqual(Object.keys(profile.files).sort(),Object.keys(counts).sort());
  const lanes=planBrowserLanes(records,engine,{splitFile:FURNITURE});
  assert.equal(lanes.length,4);
  assert.deepEqual(ids(lanes),sourceIds(records));
  assert.equal(new Set(ids(lanes)).size,668);
  assertNoFileSplits(lanes,FURNITURE);
  const furnitureOwners=lanes.filter(l=>l.records.some(r=>r.file.endsWith(FURNITURE)));
  assert.equal(furnitureOwners.length,4);
  const weights=lanes.map(l=>l.weight),max=Math.max(...weights),min=Math.min(...weights);
  assert(max/min<1.06,'actual profile should distribute weight, not test count');
  const expected=records.reduce((sum,r)=>sum+(r.file.endsWith(FURNITURE)?profile.furniture[r.title]:profile.files[r.file.split('/').at(-1)]),0);
  assert(Math.abs(weights.reduce((a,b)=>a+b,0)-expected)<0.00001);
  // Input ordering (Playwright report order) does not influence the plan.
  assert.deepEqual(laneIds(lanes),laneIds(planBrowserLanes([...records].reverse(),engine,{splitFile:'tests/browser/'+FURNITURE})));
 });
 test(engine+' without matching approved split keeps every whole file',()=>{
  const records=makeRecords(engine),lanes=planBrowserLanes(records,engine);
  assert.equal(lanes.length,4);
  assertNoFileSplits(lanes);assert.deepEqual(ids(lanes),sourceIds(records));
  assert.equal(lanes.filter(l=>l.records.some(r=>r.file.endsWith(FURNITURE))).length,1);
 });
}
function rec(id,file,title=id){return {id,file,title,selector:id};}
test('unknown files receive conservative maximum measured weight and are never split',()=>{
 const unseen=rec('u','brand-new.spec.js'),peer=rec('v','tests/browser/brand-new.spec.js'),normal=rec('n','game-sharing.spec.js');
 const lanes=planBrowserLanes([unseen,peer,normal],'chrome',{splitFile:FURNITURE});
 const owner=lanes.find(l=>l.records.includes(unseen));
 assert(owner.records.includes(peer));assert.equal(lanes.length,2);
 assert.equal(owner.weight,2*Math.max(...Object.values(BROWSER_WEIGHT_PROFILE.chrome.furniture),...Object.values(BROWSER_WEIGHT_PROFILE.chrome.files)));
});
test('unmeasured furniture title receives max furniture case weight',()=>{
 const unknown=rec('u',FURNITURE,'new validated title'),lanes=planBrowserLanes([unknown],'webkit',{splitFile:FURNITURE});
 assert.equal(lanes.length,1);
 assert.equal(lanes[0].weight,Math.max(...Object.values(BROWSER_WEIGHT_PROFILE.webkit.furniture)));
});
test('rejects invalid record, duplicates, missing values, unsupported split',()=>{
 const a=rec('a','game-sharing.spec.js');
 assert.throws(()=>planBrowserLanes([], 'chrome'),/missing/);
 assert.throws(()=>planBrowserLanes([a,{...a}], 'chrome'),/duplicate/);
 for(const key of ['id','title','file','selector']){
  const record={...a};delete record[key];
  assert.throws(()=>planBrowserLanes([record], 'chrome'));
 }
 assert.throws(()=>planBrowserLanes([rec('x','../secrets.spec.js')],'chrome'),/file/);
 assert.throws(()=>planBrowserLanes([a], 'firefox'),/invalid/);
 assert.throws(()=>planBrowserLanes([a], 'chrome',{splitFile:'game-sharing.spec.js'}),/unsupported/);
 assert.throws(()=>planBrowserLanes([a], 'chrome',{laneCount:0}),/invalid/);
 assert.throws(()=>planBrowserLanes([a], 'chrome',{laneCount:5}),/invalid/);
});
test('rejects every malformed scheduling weight, not a silent skip',()=>{
 const a=rec('a','game-sharing.spec.js');
 for(const bad of [0,-1,NaN,Infinity,'7',undefined]){
  const profile=structuredClone(BROWSER_WEIGHT_PROFILE);profile.chrome.files['game-sharing.spec.js']=bad;
  assert.throws(()=>planBrowserLanes([a], 'chrome',{profile}),/invalid browser weight/);
  const profile2=structuredClone(BROWSER_WEIGHT_PROFILE);profile2.chrome.furniture['bogus']=bad;
  assert.throws(()=>planBrowserLanes([a], 'chrome',{profile:profile2}),/invalid browser weight/);
 }
});
test('single lane returns all original record references in a deterministic order',()=>{
 const first=rec('z','game-sharing.spec.js'),second=rec('a','game-sharing.spec.js');
 const result=planBrowserLanes([first,second],'chrome',{laneCount:1});
 assert.deepEqual(result[0].records,[second,first]);
 assert.equal(result[0].records[0],second);
});
