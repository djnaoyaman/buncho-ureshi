// C02-LIFECYCLE01 deterministic source-based synthetic scheduler.
// No real user data; use after integration.patch, optionally before local patch.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=path.resolve(process.env.BUNCHO_ASSEMBLED||'.');
const read=f=>fs.readFileSync(path.join(root,'src',f),'utf8');
const imp=f=>import(pathToFileURL(path.join(root,'src',f)).href);
const source=read('studio.js');
const {makeStudioTemplate,validateStudioState}=await imp('studio.js');
const {createStudioDraftGate}=await imp('studio-draft-gate.js');
const {planStudioExit}=await imp('studio-draft-exit.js');
const raw=title=>JSON.stringify({...makeStudioTemplate(0),title});
const original=raw('元の作品'),mine=JSON.stringify({...JSON.parse(original),title:'保存済み'}),other=JSON.stringify({...JSON.parse(original),title:'旧版の別作品'}),next=JSON.stringify({...JSON.parse(original),title:'次の作品'});
// Preserve the actual template's generated IDs for all fixture comparisons.
const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return source.slice(i,j);};
const hooks=part(" on(window,'pagehide',()=>{"," // Keep provisional Japanese text");
const exitFns=part(' function snapshot(){',' function finishExit(');
const check=part(' function checkExit(){',' function requestExit(');
const mk=new Function('d',`
 const {original,mine,other,next,createStudioDraftGate,planStudioExit,validateStudioState,opts}=d;
 let raw=original,expectedRaw=original,state=JSON.parse(original),destroyed=false,skipUnload=false,writeEpoch=0,pendingWrites=0,listening=false,authored=false,requestId=0,epoch=0,attempt=null,checkingWater=false,composing=new Map(),drag=null;
 const STORE='buncho-ureshi-studio-v1',window={},document={hidden:false},photos=[],photoMap=new Map(),localStorage={};
 const handlers=new Map(),binds=new Map(),exitBox={open:false,close(){this.open=false}};
 const on=(target,t,fn)=>{handlers.set((target===window?'w':'d')+t,fn)};
 window.addEventListener=(t,fn)=>binds.set(t,fn);window.removeEventListener=t=>binds.delete(t);
 const observeFields=()=>{},titlePending=()=>false,textPending=()=>false,readRaw=()=>raw;
 const finishExit=()=>{throw Error('unexpected route')};
 let writes=0,fail=false,hold=false,queue=[],notice=0;
 const gate0=createStudioDraftGate({initialRaw:original,requestLock:async(n,fn)=>{if(hold)await new Promise(r=>queue.push(r));return fn()},readRaw,writeRaw:v=>{if(fail)throw Error('quota');raw=v;expectedRaw=v;writes++},validateState:s=>validateStudioState(s,[])});
 const gate={submit:gate0.submit,noteExternalStorageChange(){notice++;gate0.noteExternalStorageChange()}};
 ${exitFns}
 ${check}
 ${hooks}
 const pulse=(name,scope='w',event={})=>handlers.get(scope+name)?.(event);
 return {
  pulse,hide:v=>document.hidden=v,raw:()=>raw,writes:()=>writes,notice:()=>notice,listening:()=>listening,expected:()=>expectedRaw,epoch:()=>writeEpoch,
  external:v=>{raw=v},notify:v=>{raw=v;pulse('storage','w',{key:'buncho-ureshi-studio-v1',storageArea:localStorage})},
  failed:v=>fail=v,hold:()=>hold=true,release:()=>{hold=false;for(const r of queue.splice(0))r()},
  commit:async(v=next)=>{state=JSON.parse(v);authored=true;epoch++;const token=writeEpoch;pendingWrites++;syncUnload();const res=await gate.submit({nextRaw:v,stillCurrent:()=>token===writeEpoch&&!destroyed});if(token===writeEpoch){pendingWrites--;checkExit()}return res},
  unload:()=>{let prevented=false;binds.get('beforeunload')?.({preventDefault(){prevented=true}});return prevented;},
  dispose:()=>{destroyed=true;checkExit()}
 };
`);
const create=()=>mk({original,mine,other,next,createStudioDraftGate,planStudioExit,validateStudioState,opts:{}});
const saved=async()=>{const f=create();assert.equal((await f.commit(mine)).kind,'saved');assert.equal(f.raw(),mine);assert.equal(f.unload(),false);return f};
const cycle=(f,event)=>event==='visibilitychange'?f.pulse(event,'d'):f.pulse(event);
for(const event of ['focus','visibilitychange','pageshow']){
 for(const newer of [other,null]){
  const caseName=newer===null?'deletion':'changed bytes';
  test(event+' sees noncooperative '+caseName+' and rearms leave protection',async()=>{
   const f=await saved();f.external(newer);cycle(f,event);
   assert.equal(f.unload(),true);assert.equal(f.notice(),1);assert.equal(f.raw(),newer);assert.equal(f.writes(),1);
  });
  test(event+' observes '+caseName+' before silent byte-identical restoration',async()=>{
   const f=await saved();f.external(newer);cycle(f,event);f.external(mine);
   const result=await f.commit(next);
   assert.equal(result.reason,'stored-draft-changed');assert.equal(f.raw(),mine);assert.equal(f.writes(),1);assert.equal(f.unload(),true);
  });
 }
}
test('own write and all resumption paths do not mark ordinary edit/undo/redo stale',async()=>{
 const f=await saved();for(const e of ['focus','visibilitychange','pageshow'])cycle(f,e);
 assert.equal(f.notice(),0);assert.equal(f.unload(),false);
 for(const s of [next,mine,next])assert.equal((await f.commit(s)).kind,'saved');
 assert.equal(f.writes(),4);assert.equal(f.raw(),next);assert.equal(f.unload(),false);
});
test('visibility hidden is not a new observation; the visible event is',async()=>{
 const f=await saved();f.external(other);f.hide(true);cycle(f,'visibilitychange');assert.equal(f.notice(),0);
 f.hide(false);cycle(f,'visibilitychange');assert.equal(f.notice(),1);assert.equal(f.unload(),true);
});
test('unrelated change notification does not poison expected raw',async()=>{
 const f=await saved();f.pulse('storage','w',{key:'synthetic-other'});cycle(f,'focus');assert.equal(f.notice(),0);assert.equal((await f.commit(next)).kind,'saved');
});
test('resumption while lock is pending does not invalidate the same mount when raw is unchanged',async()=>{
 const f=await saved();f.hold();const promise=f.commit(next);await new Promise(r=>setImmediate(r));cycle(f,'focus');
 assert.equal(f.notice(),0);assert.equal(f.unload(),true);f.release();assert.equal((await promise).kind,'saved');assert.equal(f.raw(),next);
});
test('resumption while a lock is pending observes old tab update and preserves it',async()=>{
 const f=await saved();f.hold();const promise=f.commit(next);await new Promise(r=>setImmediate(r));f.external(other);cycle(f,'focus');f.release();
 assert.equal((await promise).reason,'stored-draft-changed');assert.equal(f.raw(),other);assert.equal(f.writes(),1);
});
test('pagehide rejects still-queued obsolete writes in the lifecycle model',async()=>{
 const f=await saved();f.hold();const promise=f.commit(next);await new Promise(r=>setImmediate(r));f.pulse('pagehide');assert.equal(f.epoch(),1);f.release();
 assert.equal((await promise).reason,'inactive-editor');assert.equal(f.raw(),mine);assert.equal(f.writes(),1);
});
test('unavailable read cannot be interpreted as deletion; no optimistic write',async()=>{
 const f=await saved();f.external(undefined);cycle(f,'focus');assert.equal(f.notice(),0);assert.equal(f.unload(),true);assert.equal((await f.commit(next)).reason,'storage-unavailable');
});
// Boundary witness: a noncooperating writer can write AFTER the gate's last
// synchronous read and BEFORE its write. This is an intentionally adversarial
// interleaving, not a claim a specific browser delivers it on the same thread.
test('LIMIT: unannounced noncooperative write after last synchronous read can be overwritten',async()=>{
 let current=original,reads=0,late=0;
 const gate=createStudioDraftGate({initialRaw:original,requestLock:async(_n,f)=>f(),
  readRaw:()=>{const captured=current;if(++reads===2){current=other;late++;}return captured},
  writeRaw:v=>{current=v},validateState:s=>validateStudioState(s,[])});
 assert.equal((await gate.submit({nextRaw:mine,stillCurrent:()=>true})).kind,'saved');
 assert.equal(late,1);assert.equal(current,mine);
});
// No JavaScript handler can guarantee execution during OS kill or battery loss.
test('LIMIT: loss of process before any accepted draft write keeps only prior committed bytes in model',async()=>{
 const f=await saved();f.hold();void f.commit(next);await new Promise(r=>setImmediate(r));
 // Stop the model here, without dispatching pagehide or resuming the queue.
 // It cannot imply real crash durability, but it proves the newer draft
 // had not reached the write boundary at the time of model termination.
 assert.equal(f.raw(),mine);assert.equal(f.writes(),1);
});
