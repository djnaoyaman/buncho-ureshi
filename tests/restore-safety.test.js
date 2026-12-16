import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {openGameStore,STORAGE_KEY} from '../src/game-store.js';
import {createWorld,renameBird,prepareWorldReplacement,parseSave} from '../src/engine.js';

const NOW=Date.UTC(2026,11,16,4);
function garden(name){
  const w=createWorld(NOW);
  renameBird(w,'b1',name);
  return w;
}
function fallback(){
  const shelf=new Map();
  let tail=Promise.resolve();
  return {
    navigator:{locks:{request(_key,fn){const op=tail.then(fn);tail=op.catch(()=>{});return op;}}},
    localStorage:{
      getItem:k=>shelf.get(k)??null,
      setItem:(k,v)=>shelf.set(k,String(v)),
      removeItem:k=>shelf.delete(k)
    }
  };
}
const platforms={device:()=>({indexedDB:new IDBFactory()}),'locked-local':fallback,memory:()=>({})};
const expected=w=>({expectedRevision:w.revision,expectedSnapshot:JSON.stringify(w)});
for(const [mode,platform] of Object.entries(platforms)){
  test(mode+' snapshots successful imports only and supports reversing either direction',async t=>{
    const env=platform(),a=await openGameStore(env);
    t.after(()=>a.close());
    assert.equal(a.mode,mode);
    const first=await a.transact(()=>garden('しろ')),file=garden('ふゆ');
    assert.equal(await a.readImportBackup(),null);
    const rejected=await a.replaceWorld(first.worldId,file,NOW,{guard:()=>false});
    assert.deepEqual(rejected,first);
    assert.equal(await a.readImportBackup(),null);
    const after=await a.replaceWorld(first.worldId,file,NOW,expected(first));
    assert.deepEqual(after,prepareWorldReplacement(first,file,NOW,after.worldId));
    assert.deepEqual(await a.readImportBackup(),first);
    assert.equal(await a.hasResetBackup(),false);
    const b=mode==='memory'?a:await openGameStore(env);
    if(b!==a)t.after(()=>b.close());
    const prior=await b.readImportBackup();
    assert.deepEqual(prior,first);
    prior.birds[0].name='べつ';
    assert.deepEqual(await b.readImportBackup(),first);
    const saved=await b.transact(w=>{renameBird(w,'b1','さくら');return w;});
    const invalid=structuredClone(file);
    invalid.birds[0].parents=['b1','b1'];
    await assert.rejects(b.replaceWorld(saved.worldId,invalid,NOW,expected(saved)));
    assert.deepEqual(parseSave(await b.exportSnapshot()),saved);
    assert.deepEqual(await b.readImportBackup(),first);
    const restored=await b.replaceWorld(saved.worldId,await b.readImportBackup(),NOW,expected(saved));
    assert.deepEqual(restored,prepareWorldReplacement(saved,first,NOW,restored.worldId));
    assert.notEqual(restored.worldId,saved.worldId);
    assert.deepEqual(await b.readImportBackup(),saved);
    assert.deepEqual(parseSave(await b.exportSnapshot()),restored);
  });
  test(mode+' checks both revision and confirmed contents at commit time',async t=>{
    const a=await openGameStore(platform());
    t.after(()=>a.close());
    const current=await a.transact(()=>garden('はな')),file=garden('あき');
    const stale={...current,seed:1};
    await assert.rejects(a.replaceWorld(current.worldId,file,NOW,expected(stale)),/別のタブ/);
    await assert.rejects(a.replaceWorld(current.worldId,file,NOW,{expectedRevision:current.revision+1}),/別のタブ/);
    assert.deepEqual(parseSave(await a.exportSnapshot()),current);
    assert.equal(await a.readImportBackup(),null);
  });
  test(mode+' import copies remain independent of reset copies',async t=>{
    const a=await openGameStore(platform());
    t.after(()=>a.close());
    const first=await a.transact(()=>garden('はな'));
    const reset=await a.resetWorld(first.worldId);
    const after=await a.replaceWorld(reset.worldId,garden('なつ'),Date.now(),expected(reset));
    assert.equal(await a.hasResetBackup(),true);
    assert.deepEqual(await a.readImportBackup(),reset);
    const rolled=await a.restoreResetBackup(after.worldId);
    assert.equal(rolled.birds[0].name,'はな');
    assert.deepEqual(await a.readImportBackup(),reset);
    assert.equal(await a.hasResetBackup(),false);
  });
  if(mode!=='memory')test(mode+' same world renamed in a second tab rejects a stale file replacement',async t=>{
    const env=platform(),a=await openGameStore(env),b=await openGameStore(env);
    t.after(()=>{a.close();b.close();});
    const previous=await a.transact(()=>garden('はな'));
    const current=await b.transact(w=>{renameBird(w,'b1','くるみ');return w;});
    assert.equal(previous.worldId,current.worldId);
    assert.notEqual(previous.revision,current.revision);
    await assert.rejects(a.replaceWorld(previous.worldId,garden('おと'),NOW),/別のタブ/);
    assert.deepEqual(parseSave(await b.exportSnapshot()),current);
    assert.equal(await a.readImportBackup(),null);
  });
}
test('locked local quota failure leaves both the current save and the previous import copy byte-for-byte intact',async t=>{
  const env=fallback(),a=await openGameStore(env);
  t.after(()=>a.close());
  const first=await a.transact(()=>garden('まめ'));
  const now=await a.replaceWorld(first.worldId,garden('ゆき'),NOW);
  const bytes=env.localStorage.getItem(STORAGE_KEY);
  env.localStorage.setItem=()=>{throw Error('quota');};
  await assert.rejects(a.replaceWorld(now.worldId,garden('うめ'),NOW),/quota/);
  assert.equal(env.localStorage.getItem(STORAGE_KEY),bytes);
  assert.deepEqual(await a.readImportBackup(),first);
  assert.deepEqual(parseSave(await a.exportSnapshot()),now);
});
