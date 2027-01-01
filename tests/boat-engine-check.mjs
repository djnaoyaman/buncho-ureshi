// Use a verified engine path from main or the candidate PR; no real save.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cases,stages,colors} from './fixtures/boat-choice.mjs';
import {openBoatChoice as open,currentBoatChoice as current,advanceBoatChoice as advance,refreshOwnBoatPoll as poll} from '../src/home-boat-choice.js';
if(!process.argv[2])throw Error('Usage: node tests/boat-engine-check.mjs path/to/src/engine.js');
const {createWorld,validateWorld,serializeWorld,parseSave,createBird}=await import(pathToFileURL(resolve(process.argv[2])));
let count=0,actions=0,polls=0;
for(const [name,p] of Object.entries(cases))for(const stage of stages)for(const color of colors)for(const surface of ['mint','sky','aqua']){
 const w=createWorld(Date.UTC(2026,11,31,4),621);w.paused=true;w.decor.lifetimePoints=480;
 const b=w.birds[0];Object.assign(b,{stage,color,preference:p.preference,personality:{...p.personality}});
 b.needs.food=90;b.needs.energy=90;
 for(const [slot,col] of [['bath','cream'],['paper',surface]]){
  const id=slot+'-'+col+'-cozy';
  if(!w.decor.inventory.some(x=>x.id===id))w.decor.inventory.push({id,slot,color:col,tier:'cozy'});
  w.decor.equipped[slot]=id;
 }
 const other=createBird(w,{stage:'juvenile',color:'silver',name:b.name,home:'resident'});
 validateWorld(w);const bytes=serializeWorld(w);assert.deepEqual(parseSave(bytes),w);
 const c={nativeReady:true,alive:true,visible:true,tabCurrent:true,pending:false,moving:false,panel:'garden',
   sheetOpen:true,selectedId:b.id,viewKey:'boat-view-'+b.id,turnKey:'open-1',tabKey:'local-1'};
 let t=open(w,b,c);assert.ok(t,name+'/'+stage+'/'+color+'/'+surface);
 for(const a of ['mid','wait','wait','return-child','push','wait','mid','wait','close']){
  const old=t;t=advance(w,b,c,t,t.token,a);assert.ok(t,a);
  assert.equal(advance(w,b,c,t,old.token,a),null);actions++;
 }
 assert.ok(t.closed);assert.equal(serializeWorld(w),bytes);
 assert.equal(advance(w,b,c,t,t.token,'wait'),null);
 assert.equal(current(w,other,{...c,selectedId:other.id},t),null);
 const start=open(w,b,c),middle=advance(w,b,c,start,start.token,'mid'),base=advance(w,b,c,middle,middle.token,'wait');
 const next=parseSave(bytes);next.revision++;
 const nb=next.birds.find(x=>x.id===b.id);nb.needs.energy-=2;nb.needs.food-=2;
 validateWorld(next);const nextBytes=serializeWorld(next);
 const carried=poll(next,nb,{...c,sameOwnerPoll:true},base,w.revision);assert.ok(carried);
 assert.deepEqual(carried.scene,base.scene);assert.notEqual(carried.token,base.token);
 assert.equal(advance(next,nb,c,carried,base.token,'wait'),null);
 assert.equal(current(next,nb,c,base),null);
 assert.equal(poll(next,nb,{...c,sameOwnerPoll:false},base,w.revision),null);
 assert.equal(serializeWorld(next),nextBytes);assert.equal(serializeWorld(w),bytes);polls++;count++;
}
console.log(JSON.stringify({cases:count,turnActions:actions,ownPollCarries:polls,byteUnchanged:true}));
