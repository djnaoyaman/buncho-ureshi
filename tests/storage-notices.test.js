import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {openGameStore,saveErrorKind,STORAGE_KEY} from '../src/game-store.js';
import {saveWarning,renderPreservationBox} from '../src/preservation-box.js';
import {renameBird,parseSave} from '../src/engine.js';

function local(){
  const data=new Map();
  return {
    navigator:{locks:{request:(_key,fn)=>Promise.resolve().then(fn)}},
    localStorage:{
      getItem:k=>data.get(k)??null,
      setItem(k,v){if(this.block)throw this.block;data.set(k,v);},
      removeItem:k=>data.delete(k)
    }
  };
}
const failure=name=>Object.assign(new Error(name),{name});

for(const [name,code] of [['QuotaExceededError','full'],['SecurityError','denied'],['InvalidStateError','blocked']]){
  test('storage errors preserve the last commit until an actual write succeeds — '+name,async t=>{
    const platform=local(),events=[];
    const store=await openGameStore(platform,kind=>events.push(kind));
    t.after(()=>store.close());
    const old=await store.transact(w=>w);
    const bytes=platform.localStorage.getItem(STORAGE_KEY);
    platform.localStorage.block=failure(name);
    await assert.rejects(store.transact(w=>{renameBird(w,'b1','さくら');return w;}),{name});
    assert.deepEqual(events,[code]);
    assert.equal(platform.localStorage.getItem(STORAGE_KEY),bytes);
    assert.deepEqual(parseSave(await store.exportSnapshot()),old);
    await store.transact(w=>w);
    assert.deepEqual(events,[code],'read and no-op must not claim recovery');
    delete platform.localStorage.block;
    await store.transact(w=>{renameBird(w,'b1','みずき');return w;});
    assert.deepEqual(events,[code,'recovered']);
    assert.equal(parseSave(await store.exportSnapshot()).birds[0].name,'みずき');
  });
}
test('temporary saves explain both their cause and lifetime and remain exportable',async t=>{
  const full=local();full.localStorage.block=failure('QuotaExceededError');
  const denied={get localStorage(){throw failure('SecurityError');}};
  for(const [platform,expected] of [[{},'temporary'],[full,'full'],[denied,'denied']]){
    const events=[],store=await openGameStore(platform,s=>events.push(s));
    t.after(()=>store.close());
    assert.equal(store.mode,'memory');
    await store.transact(w=>{renameBird(w,'b1','こめ');return w;});
    assert.deepEqual(events,[expected]);
    assert.equal(parseSave(await store.exportSnapshot()).birds[0].name,'こめ');
    const strip=saveWarning(expected,true);
    assert.match(strip,/閉じると消えます/);assert.match(strip,/save-download/);
  }
  assert.doesNotMatch(renderPreservationBox(true),/この端末のこのブラウザに保存します/);
  assert.match(renderPreservationBox(true),/このタブだけ/);
});
test('no misleading storage alert for a rejected gameplay action or a declined confirmation',async t=>{
  const events=[],store=await openGameStore({indexedDB:new IDBFactory()},s=>events.push(s));
  t.after(()=>store.close());
  const w=await store.transact(x=>x);
  await assert.rejects(store.transact(()=>{throw new Error('別のタブ');}),/別のタブ/);
  await store.replaceWorld(w.worldId,w,Date.now(),{guard:()=>false});
  assert.deepEqual(events,[]);
  assert.equal(saveErrorKind(Error('other')),null);
  assert.match(saveWarning('full'),/空き容量/);
  assert.match(saveWarning('denied'),/許可/);
  assert.match(saveWarning('recovered'),/もう一度/);
});
