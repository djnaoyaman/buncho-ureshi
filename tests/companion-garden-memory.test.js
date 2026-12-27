import test from 'node:test';
import assert from 'node:assert/strict';
import {readCompatibleWorld,rememberCompanionGarden,validateWorld,createWorld,renameBird} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {companionGardenObservation,companionHomeReply} from '../src/garden-companion-memory.js';

const token=w=>({worldId:w.worldId,revision:w.revision});
const create=()=>{
 const world=createWorld(1793869200000,47);
 assert.equal(encounterSystem.enterGarden(world,token(world),'b1').changed,true);
 return world;
};

test('each explicitly saved companion observation adds only one journal entry',()=>{
 const w=create(),before=structuredClone(w),old={...structuredClone(w),version:22};
 assert.deepEqual(readCompatibleWorld(old),before);
 assert.equal(old.version,22);
 const {key}=companionGardenObservation(w);
 const heard=rememberCompanionGarden(w,'b1','listen',key,token(w));
 assert.equal(heard.at,before.lifecycle.seenAt);
 assert.deepEqual(w,{...before,revision:before.revision+1,nextEvent:before.nextEvent+1,journal:[...before.journal,heard]});
 const same=structuredClone(w);
 assert.equal(rememberCompanionGarden(w,'b1','listen',key,token(w)).id,heard.id);
 assert.equal(rememberCompanionGarden(w,'b1','look',key,token(before)),null);
 assert.equal(rememberCompanionGarden(w,'b2','look',key,token(w)),null);
 assert.deepEqual(w,same);
 const seen=rememberCompanionGarden(w,'b1','look',key,token(w));
 assert.notEqual(heard.condition,seen.condition);
 assert.deepEqual(validateWorld(w),w);
 const previousLine=heard.result;
 renameBird(w,'b1','テストの子');
 assert.equal(validateWorld(w).journal.find(e=>e.id===heard.id).result,previousLine);
 for(const preference of ['水浴び','探検','おしゃべり','静かな枝']){
  const bird={...w.birds[0],preference};
  assert.notDeepEqual(companionHomeReply(bird,'listen'),companionHomeReply(bird,'look'));
 }
});

test('invalid kind payloads, duplicate keys and false observations cannot enter the journal',()=>{
 const w=create();
 const {key}=companionGardenObservation(w);
 const e=rememberCompanionGarden(w,'b1','listen',key,token(w));
 for(const change of [
  v=>{v.version=22;},
  v=>{v.journal.at(-1).data.choice=['listen'];},
  v=>{v.journal.at(-1).result='別のしぐさ';},
  v=>{v.journal.push({...e,id:'e'+v.nextEvent++});}
 ]){
  const invalid=structuredClone(w);
  change(invalid);
  assert.throws(()=>readCompatibleWorld(invalid),/保存データ/);
 }
 encounterSystem.leaveGarden(w,token(w));
 const before=structuredClone(w);
 assert.equal(rememberCompanionGarden(w,'b1','look',key,token(w)),null);
 assert.deepEqual(w,before);
});
