import test from 'node:test';
import assert from 'node:assert/strict';
import {validateStudioState} from '../src/studio.js';
import {createStudioDraftGate,STUDIO_DRAFT_LOCK} from '../src/studio-draft-gate.js';
import {planStudioExit,chooseStudioExit,shouldPromptStudioUnload} from '../src/studio-draft-exit.js';

const draft=title=>({version:1,format:'square',background:0,palette:0,title,
 items:[{id:'synthetic-photo-item',kind:'photo',photoId:'synthetic-photo',clip:'rectangle',x:.5,y:.5,w:250,r:0,tint:0,color:'#739681'}]});
const validate=s=>validateStudioState(s,['synthetic-photo']);
const original='\n'+JSON.stringify(draft('元の作品'))+'\n';
const next=JSON.stringify(draft('新しい作品'));
const latest=JSON.stringify(draft('庭の思い出'));
const snapshot=(more={})=>({requestId:1,revision:2,authored:true,draftValid:true,
 inputPending:false,dragPending:false,applyingCard:false,pendingWrites:0,
 currentRaw:next,storedRaw:original,...more});
const consent=s=>{const p=planStudioExit(s);return {action:'leave-without-confirmed-save',
 requestId:p.requestId,revision:p.revision,reason:p.reason}};
function check(s,kind,reason){
 let p=planStudioExit(s);assert.equal(p.kind,kind);assert.equal(p.reason,reason);
 assert.equal(shouldPromptStudioUnload(s),kind!=='leave');
 assert.deepEqual(Object.keys(p).sort(),['kind','reason','requestId','revision'].sort());
 assert.ok(Object.isFrozen(p));return p;
}
test('existing native Studio validator accepts all synthetic real-schema fixtures',()=>{
 for(const r of [original,next,latest])assert.equal(validate(JSON.parse(r)),true);
 assert.equal(validate({...draft('新しい作品'),items:[{...draft('').items[0],photoId:'other'}]}),false);
});
test('untouched mount and unopened ordinary preview leave without prompting even with corrupt prior bytes',()=>{
 for(const storedRaw of [undefined,null,'{invalid',original])check(snapshot({authored:false,draftValid:false,storedRaw,previewVisible:true}), 'leave','untouched');
});
test('exact saved current draft is safe; no strings or raw data in projection',()=>{
 const s=Object.freeze(snapshot({storedRaw:next})),p=check(s,'leave','exact-draft-present');
 assert.ok(!JSON.stringify(p).includes('作品'));assert.equal(s.currentRaw,next);
});
for(const [storedRaw,reason] of [[original,'draft-differs'],[next+' ','draft-differs'],[null,'draft-not-present'],[undefined,'storage-unavailable'],[0,'storage-unavailable']])
 test('strict exact bytes: '+reason+' '+typeof storedRaw,()=>check(snapshot({storedRaw}),'retain',reason));
for(const extra of [{draftValid:false},{currentRaw:undefined},{currentRaw:null},{currentRaw:'',storedRaw:''},{currentRaw:next.padEnd(64001,' '),storedRaw:next.padEnd(64001,' ')}])
 test('unknown/invalid current draft retained',()=>check(snapshot(extra),'retain','draft-not-confirmed'));
test('native boundary: exactly 64000 code units with valid JSON may leave if the saved raw matches',()=>{
 const currentRaw=next.padEnd(64000,' ');assert.ok(validate(JSON.parse(currentRaw)));
 check(snapshot({storedRaw:currentRaw,currentRaw}),'leave','exact-draft-present');
});
test('pending ordinary gesture waits even if bytes temporarily agree; latest revision must settle',()=>{
 check(snapshot({storedRaw:next,pendingWrites:2}),'wait','saving');
 check(snapshot({storedRaw:next,pendingWrites:1}),'wait','saving');
 check(snapshot({storedRaw:next}),'leave','exact-draft-present');
});
test('explicit card application is pending even before the authored-edit flag changes',()=>{
 check(snapshot({authored:false,applyingCard:true}),'wait','saving');
 check(snapshot({authored:false,applyingCard:false}),'leave','untouched');
});
for(const f of ['inputPending','dragPending'])
 test('uncommitted '+f+' is not silently discarded even if storage matches',()=>{
  check(snapshot({authored:false,storedRaw:next,[f]:true}),'retain','unfinished-edit');
 });
for(const s of [null,{},snapshot({revision:-1}),snapshot({pendingWrites:Infinity}),snapshot({pendingWrites:0.5}),snapshot({requestId:'1'}),snapshot({authored:1})])
 test('malformed host state fail closed: '+(JSON.stringify(s)||'null').slice(0,30),()=>{
  const p=planStudioExit(s);assert.equal(p.kind,'retain');assert.equal(p.reason,'unknown-editor-state');
  assert.equal(shouldPromptStudioUnload(s),true);
  assert.equal(chooseStudioExit(s,{action:'leave-without-confirmed-save',requestId:null,revision:null,reason:p.reason}).kind,'retain');
 });
for(const extra of [{},{pendingWrites:1},{inputPending:true},{storedRaw:undefined}])
 test('explicit free choice to leave available without pretending data is saved',()=>{
  let s=snapshot(extra);assert.notEqual(planStudioExit(s).kind,'leave');
  assert.equal(chooseStudioExit(s,consent(s)).reason,'explicit-unconfirmed-save');
 });
test('old confirmation cannot authorize a new revision, request or changed risk',()=>{
 const s=snapshot({pendingWrites:1}),c=consent(s);
 for(const other of [{revision:3},{requestId:2},{pendingWrites:0},{inputPending:true}])
  assert.notEqual(chooseStudioExit({...s,...other},c).kind,'leave');
 assert.equal(chooseStudioExit({...s,pendingWrites:0,storedRaw:next},c).reason,'exact-draft-present');
 assert.equal(chooseStudioExit(s,{...c,action:'stay'}).kind,'wait');
});
test('PNG preview/download and old local-storage ack are not a new local draft',()=>{
 check(snapshot({previewGenerated:true,pngDownloadClicked:true,lastGateResult:'saved'}),'retain','draft-differs');
});
function deferred(){let resolve;let promise=new Promise(r=>resolve=r);return {promise,resolve};}
function lockedPlatform(){
 const entered=deferred(),release=deferred();let stored=original,writes=0,mounted=true;
 const gate=createStudioDraftGate({initialRaw:original,
   requestLock:async(name,cb)=>{assert.equal(name,STUDIO_DRAFT_LOCK);entered.resolve();await release.promise;return cb();},
   readRaw:()=>stored,writeRaw:r=>{stored=r;writes++;},validateState:validate});
 return {gate,entered,release,get stored(){return stored},get writes(){return writes},
   setStored:r=>{stored=r;},dispose:()=>{mounted=false},
   submit:r=>gate.submit({nextRaw:r,stillCurrent:()=>mounted})};
}
test('BASELINE COUNTEREXAMPLE: ordinary edit queued then disposed by navigation is lost though prior draft is protected',async()=>{
 const p=lockedPlatform();const promise=p.submit(next);await p.entered.promise;
 // safe-draft.patch uses stillCurrent:()=>!destroyed&&root.isConnected.
 // app.js navigate tears down same-document Studio immediately.
 p.dispose();p.release.resolve();const result=await promise;
 assert.deepEqual(result,{kind:'retain',reason:'inactive-editor'});
 assert.equal(p.stored,original);assert.equal(p.writes,0);assert.notEqual(p.stored,next);
});
test('candidate integration waits before disposal; actual candidate gate saves latest edit; exit is then safe',async()=>{
 const p=lockedPlatform();const promise=p.submit(next);await p.entered.promise;
 const s=snapshot({storedRaw:p.stored,pendingWrites:1});
 check(s,'wait','saving');p.release.resolve();
 assert.deepEqual(await promise,{kind:'saved'});
 check({...s,pendingWrites:0,storedRaw:p.stored},'leave','exact-draft-present');p.dispose();
 assert.equal(p.stored,next);assert.equal(p.writes,1);
});
test('non-cooperating old tab changes stored draft while pending: never overwrite; prompt child before leaving',async()=>{
 const p=lockedPlatform();const promise=p.submit(next);await p.entered.promise;
 p.setStored(latest);p.release.resolve();assert.deepEqual(await promise,{kind:'retain',reason:'stored-draft-changed'});
 const s=snapshot({storedRaw:p.stored});check(s,'retain','draft-differs');
 assert.equal(chooseStudioExit(s,consent(s)).reason,'explicit-unconfirmed-save');
 assert.equal(p.stored,latest);assert.equal(p.writes,0);
});
test('legacy writer after new gate success is detected by a fresh exit read, not by cached ack',async()=>{
 const p=lockedPlatform();const promise=p.submit(next);await p.entered.promise;p.release.resolve();
 assert.deepEqual(await promise,{kind:'saved'});
 check(snapshot({storedRaw:p.stored}),'leave','exact-draft-present');
 p.setStored(latest);
 check(snapshot({storedRaw:p.stored}),'retain','draft-differs');
 assert.equal(p.stored,latest);assert.equal(p.writes,1);
});
test('user explicitly leaves a queued write without confirmed save; dispose prevents stale write, preserves existing bytes',async()=>{
 const p=lockedPlatform();const promise=p.submit(next);await p.entered.promise;
 const s=snapshot({storedRaw:p.stored,pendingWrites:1});assert.equal(chooseStudioExit(s,consent(s)).reason,'explicit-unconfirmed-save');
 p.dispose();p.release.resolve();assert.equal((await promise).reason,'inactive-editor');assert.equal(p.stored,original);
});
test('one rapid successive write remains pending even after previous success; cannot authorize navigation prematurely',async()=>{
 const p=lockedPlatform();const first=p.submit(next),second=p.submit(latest);await p.entered.promise;p.release.resolve();
 const a=await first;assert.equal(a.kind,'saved');
 check(snapshot({revision:3,currentRaw:latest,storedRaw:p.stored,pendingWrites:1}),'wait','saving');
 assert.equal((await second).kind,'saved');
 check(snapshot({revision:3,currentRaw:latest,storedRaw:p.stored}),'leave','exact-draft-present');
 assert.equal(p.stored,latest);assert.equal(p.writes,2);
});
test('pure decisions do not mutate even when repeatedly evaluated',()=>{
 const s=Object.freeze(snapshot({pendingWrites:1})),before=JSON.stringify(s);
 for(let i=0;i<200;i++)assert.equal(chooseStudioExit(s).kind,'wait');
 assert.equal(JSON.stringify(s),before);
});
