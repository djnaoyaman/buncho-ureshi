import test from 'node:test';
import assert from 'node:assert/strict';
import {readCompatibleWorld,rememberCompanionGarden,rememberCompanionFamily,validateWorld,createWorld,renameBird} from '../src/engine.js';
import {encounterSystem} from '../src/encounters.js';
import {companionGardenObservation,companionHomeReply,companionFamilyChildren,companionFamilyReply} from '../src/garden-companion-memory.js';
import {companionFamilyWorld} from './fixtures/companion-family-memory.js';

const token=w=>({worldId:w.worldId,revision:w.revision});
const create=()=>{
 const world=createWorld(1793869200000,47);
 assert.equal(encounterSystem.enterGarden(world,token(world),'b1').changed,true);
 return world;
};

test('each explicitly saved companion observation adds only one journal entry',()=>{
 const w=create(),before=structuredClone(w);
 assert.deepEqual(readCompatibleWorld(before),before);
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
  v=>{v.journal.at(-1).kind='unknown-companion-memory';},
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

test('the real child moves differently on both cues and only the chosen scene adds one event',()=>{
 const {world,parent,child,stranger,memories}=companionFamilyWorld();
 const before=structuredClone(world);
 assert.deepEqual(readCompatibleWorld(before),before);
 assert.deepEqual(companionFamilyChildren(world,parent).map(b=>b.id),[child.id]);
 for(const source of Object.values(memories)){
  for(const preference of ['水浴び','探検','おしゃべり','静かな枝']){
   const bird={...child,preference};
   const copy=companionFamilyReply(source,bird,'copy'),own=companionFamilyReply(source,bird,'own');
   assert.equal(copy.parentPose,copy.childPose);
   assert.equal(own.parentPose,copy.parentPose);
   assert.notEqual(own.childPose,copy.childPose);
   assert.notEqual(own.line,copy.line);
  }
 }
 assert.equal(rememberCompanionFamily(world,memories.listen.id,stranger.id,'copy',token(world)),null);
 assert.equal(rememberCompanionFamily(world,memories.listen.id,child.id,'other',token(world)),null);
 assert.deepEqual(world,before);
 const saved=rememberCompanionFamily(world,memories.listen.id,child.id,'own',token(world));
 assert.deepEqual(saved.ids,[parent.id,child.id]);
 assert.deepEqual(saved.data,{gardenChoice:'listen',approach:'own'});
 assert.deepEqual(world,{...before,revision:before.revision+1,nextEvent:before.nextEvent+1,journal:[...before.journal,saved]});
 assert.deepEqual(readCompatibleWorld(world),world);
 assert.equal(rememberCompanionFamily(world,memories.listen.id,child.id,'copy',token(world)),saved);
 assert.equal(rememberCompanionFamily(world,memories.look.id,child.id,'copy',token(before)),null);
 assert.equal(world.journal.at(-1),saved);
 renameBird(world,child.id,'そらの あたらしい 名前');
 assert.equal(readCompatibleWorld(world).journal.at(-1).result,saved.result);
});

test('a companion family journal checks source, chronology, kinship, allowed answer and duplicates',()=>{
 const {world,parent,child,stranger,memories}=companionFamilyWorld();
 const saved=rememberCompanionFamily(world,memories.listen.id,child.id,'own',token(world));
 for(const change of [
  (w,e)=>{e.ids[1]=stranger.id;}, (w,e)=>{e.ids.reverse();},
  (w,e)=>{e.data.gardenChoice='mizu';}, (w,e)=>{e.data.approach='skip';},
  (w,e)=>{e.data.approach='copy';}, (w,e)=>{e.result='ちがう しぐさ';},
  (w,e)=>{e.data.extra=true;}, (w,e)=>{e.condition=memories.look.condition;},
  (w,e)=>{w.journal=w.journal.filter(row=>row.id!==memories.listen.id);},
  (w,e)=>{w.journal.unshift(w.journal.pop());},
  (w,e)=>{w.journal.push({...e,id:'e'+w.nextEvent++});}
 ]){
  const candidate=structuredClone(world);
  change(candidate,candidate.journal.at(-1));
  assert.throws(()=>readCompatibleWorld(candidate),/保存データ/);
 }
 world.birds.find(b=>b.id===parent.id).needs.energy=10;
 assert.deepEqual(companionFamilyChildren(world,parent),[]);
 assert.equal(rememberCompanionFamily(world,memories.look.id,child.id,'copy',token(world)),null);
 assert.equal(readCompatibleWorld(world).journal.at(-1).id,saved.id);
});
