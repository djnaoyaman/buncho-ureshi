// Use a real, independently obtained main or candidate engine source path.
// All worlds are constructed from a fixed public test seed; no real saves.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cases,stages,colors} from './fixtures/window-choice.mjs';
import {openWindowChoice as open,currentWindowChoice as current,advanceWindowChoice as advance,refreshOwnWindowPoll as poll} from '../src/home-window-choice.js';
if(!process.argv[2])throw new Error('Usage: node tests/window-engine-check.mjs path/to/src/engine.js');
const {createWorld,validateWorld,serializeWorld,parseSave,createBird}=await import(pathToFileURL(resolve(process.argv[2])));
let count=0,actions=0,polls=0;
for(const [name,p] of Object.entries(cases))for(const stage of stages)for(const color of colors){
 const w=createWorld(Date.UTC(2026,11,31,3),621);w.paused=true;w.decor.lifetimePoints=480;
 const b=w.birds[0];Object.assign(b,{stage,color,preference:p.preference,personality:{...p.personality}});
 b.needs.food=90;b.needs.energy=90;
 if(!w.decor.inventory.some(x=>x.id==='swing-sky-cozy'))w.decor.inventory.push({id:'swing-sky-cozy',slot:'swing',color:'sky',tier:'cozy'});
 w.decor.equipped.swing='swing-sky-cozy';
 const other=createBird(w,{stage:'juvenile',color:'silver',name:b.name,home:'resident'});
 validateWorld(w);const bytes=serializeWorld(w);assert.deepEqual(parseSave(bytes),w);
 const c={nativeReady:true,alive:true,visible:true,tabCurrent:true,pending:false,moving:false,panel:'garden',
   sheetOpen:true,selectedId:b.id,viewKey:'window-view-'+b.id,turnKey:'open-1',tabKey:'local-1'};
 let t=open(w,b,c);assert.ok(t,name+'/'+stage+'/'+color);
 for(const a of ['leaf','ask-bird','watch','watch','water','watch','close']){
   const old=t;t=advance(w,b,c,t,t.token,a);assert.ok(t);
   assert.equal(advance(w,b,c,t,old.token,a),null);actions++;
 }
 assert.ok(t.closed);assert.equal(serializeWorld(w),bytes);
 assert.equal(advance(w,b,c,t,t.token,'watch'),null);
 assert.equal(current(w,other,{...c,selectedId:other.id},t),null);
 const baseTurn=advance(w,b,c,open(w,b,c),open(w,b,c).token,'ask-bird');
 assert.ok(baseTurn);
 const next=parseSave(bytes);next.revision++;
 const nb=next.birds.find(a=>a.id===b.id);nb.needs.energy-=2;nb.needs.food-=2;
 validateWorld(next);const nextBytes=serializeWorld(next);
 const carried=poll(next,nb,{...c,sameOwnerPoll:true},baseTurn,w.revision);assert.ok(carried);
 assert.deepEqual(carried.frame,baseTurn.frame);assert.notEqual(carried.token,baseTurn.token);
 assert.equal(advance(next,nb,c,carried,baseTurn.token,'watch'),null);
 assert.equal(current(next,nb,c,baseTurn),null);
 assert.equal(poll(next,nb,{...c,sameOwnerPoll:false},baseTurn,w.revision),null);
 assert.equal(serializeWorld(next),nextBytes);assert.equal(serializeWorld(w),bytes);polls++;count++;
}
console.log('engine createWorld / validateWorld / serializeWorld / parseSave: '+count+'/48, '+actions+' turn operations unchanged bytes, '+polls+' verified own-poll carries, same-name peer and stale token refused.');
