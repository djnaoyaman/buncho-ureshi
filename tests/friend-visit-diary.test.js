import test from 'node:test';
import assert from 'node:assert/strict';
import {createBird,createWorld,economyToken,friendHomeHost,parseSave,readCompatibleWorld,rememberFriendVisit,serializeWorld,travelTo,validateWorld} from '../src/engine.js';
import {openGameStore,STORAGE_KEY} from '../src/game-store.js';

const now=1794128400000;
function fixture(){
 const w=createWorld(now,42),guest=w.birds[0];
 const host=createBird(w,{name:guest.name,home:'visitor',stage:'adult'});
 host.preference='静かな枝';
 w.paused=true;
 travelTo(w,'friend',host.id);
 return {w,host,guest,visit:{worldId:w.worldId,hostId:host.id,guestId:guest.id,enteredTick:w.field.enteredTick,visitRevision:w.revision}};
}
test('v23 visit diary migration preserves all saved fields and the backup bytes',async()=>{
 const {w}=fixture(),old={...w,version:23},raw=JSON.stringify(old);
 const values=new Map([[STORAGE_KEY,raw]]);
 const localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 const store=await openGameStore({localStorage,navigator:{locks:{request:async(_key,fn)=>fn()}}});
 try{
  assert.deepEqual(readCompatibleWorld(old,now+900000),w);
  assert.equal(JSON.stringify(old),raw);
  assert.deepEqual(await store.transact(saved=>saved),w);
  assert.equal(values.get(STORAGE_KEY+'-migration-v23'),raw);
 }finally{store.close();}
});
test('one chosen moment changes only the journal and counters, and a real revisit can add another',()=>{
 const {w,host,guest,visit}=fixture(),before=structuredClone(w),token=economyToken(w);
 const first=rememberFriendVisit(w,visit,'watch',token);
 assert.deepEqual(first.ids,[host.id,guest.id]);
 assert.deepEqual(first.data.poses,['preen','rest']);
 assert.equal(first.data.choice,'watch');
 assert.deepEqual(w,{...before,journal:[...before.journal,first],nextEvent:before.nextEvent+1,revision:before.revision+1});
 assert.equal(rememberFriendVisit(w,visit,'together',token),null);
 assert.equal(rememberFriendVisit(w,visit,'together',economyToken(w)),first);
 assert.deepEqual(parseSave(serializeWorld(w)),w);
 const wrong=structuredClone(w);wrong.journal.at(-1).data.poses[0]='unknown';assert.throws(()=>validateWorld(wrong));
 const duplicate=structuredClone(w);duplicate.journal.push({...first,id:'e'+duplicate.nextEvent++});assert.throws(()=>validateWorld(duplicate));
 travelTo(w,'home');assert.equal(rememberFriendVisit(w,visit,'watch',economyToken(w)),null);
 travelTo(w,'friend',host.id);assert.equal(w.field.enteredTick,visit.enteredTick);
 const second=rememberFriendVisit(w,{...visit,visitRevision:w.revision},'together',economyToken(w));
 assert.notEqual(second.id,first.id);assert.deepEqual(second.data.poses,['rest','rest']);
 travelTo(w,'home');host.home='resident';
 assert.equal(friendHomeHost(w,host.id),null);
 assert.deepEqual(validateWorld(w).journal.slice(-2),[first,second]);
});
