// C02-HISTORY02 — deliberately delays delivery of popstate after a History URL change.
// Reuses the exact source-extraction fixture from HISTORY01; this models a race,
// not proof that any particular browser schedules these events this way.
// Native draft schema, gate, and exit planner; synthetic History/event scheduler
// and UI. This is a Node fixture, not a browser or real save.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const repo=resolve(process.env.BUNCHO_ASSEMBLED||'.');
const app=readFileSync(resolve(repo,'src/app.js'),'utf8');
const studio=readFileSync(resolve(repo,'src/studio.js'),'utf8');
const load=n=>import(pathToFileURL(resolve(repo,'src/'+n)));
const {makeStudioTemplate,validateStudioState}=await load('studio.js');
const {createStudioDraftGate}=await load('studio-draft-gate.js');
const {planStudioExit,chooseStudioExit}=await load('studio-draft-exit.js');
const between=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,'missing extraction boundary: '+a);return s.slice(i,j)};
const mountContract=studio.match(/return Object\.assign\(dispose,\{requestExit(?:,cancelExit)?\}\);/);
assert(mountContract,'actual mount contract missing');
const snippets=[
 between(app,'let routeStep=history.state?.bunchoStep??0;','function navigate('),
 between(app,'window.addEventListener("popstate", () => {','applySettings();\nrender('),
 between(studio,' function snapshot(){'," on(exitBox,'cancel'"),
 between(studio,' function persist(explicitReset=false)',' function remember()'),
 mountContract[0].replace('return ','teardown='),
].join('\n');
const host='https://synthetic.invalid';
const prior=makeStudioTemplate(0);prior.title='元の作品';
assert.equal(validateStudioState(prior,[]),true);
const original=JSON.stringify(prior),phrase='庭で見たあわときび';
const newRaw=JSON.stringify({...prior,title:phrase});
const tick=()=>new Promise(r=>setImmediate(r));
const fixture=new Function('deps',`
 const {host,prior,original,phrase,makeStudioTemplate,validateStudioState,createStudioDraftGate,planStudioExit,chooseStudioExit,options}=deps;
 let stored=original,state=structuredClone(prior),requestId=0,attempt=null,epoch=0,revision=0,pendingWrites=0;
 let authored=false,checkingWater=false,composing=new Map(),drag=null,invalidSaved=false,writeEpoch=0,listening=false,skipUnload=false;
 let titleInProgress=false,textInProgress=false,destroyed=false,undoCount=0,failed=false,held=false,writes=0,renderCount=1,disposed=0;
 const root={isConnected:true},photoMap=new Map(),warnings=[];
 const waiters=[],events=new Map(),moves=[];
 const window={addEventListener:(type,fn)=>events.set(type,fn),removeEventListener:(type,fn)=>{if(events.get(type)===fn)events.delete(type)}};
 const setTimeout=()=>0;
 const last=options.duplicate?'/studio/':'/help/';
 const entries=[{href:host+'/index/',step:0},{href:host+last,step:1},{href:host+'/studio/',step:2}];let index=2;
 const location={get href(){return entries[index].href},get pathname(){return new URL(this.href).pathname},reload(){throw Error('unexpected reload')}};
 const history={
   get state(){return {bunchoStep:entries[index].step}},
   go(n){const i=index+n;if(i>=0&&i<entries.length)moves.push(i)},
   replaceState(s,_,url){entries[index]={step:s.bunchoStep,href:new URL(url,host).href}}
 };
 function flush(){if(!moves.length)throw Error('no history event');index=moves.shift();events.get('popstate')();}
 function travel(n){history.go(n);flush();}
 const exitBox={open:false,showModal(){this.open=true},close(){this.open=false},querySelector(){return {hidden:false,textContent:''}}};
 const observeFields=()=>{},titlePending=()=>titleInProgress,textPending=()=>textInProgress;
 const readRaw=()=>stored,warnDraft=reason=>warnings.push(reason);
 const gate=createStudioDraftGate({initialRaw:original,readRaw,
   requestLock:async(n,fn)=>{if(held)await new Promise(r=>waiters.push(r));return fn()},
   writeRaw:raw=>{if(failed)throw Error('quota');stored=raw;writes++},
   validateState:s=>validateStudioState(s,[])});
 const BASE='/',url=r=>'/'+r,gameOnly=()=>false,documentGameInstallation=false,roomDocument=false;
 let teardown=()=>{};
 const dispose=()=>{destroyed=true;attempt=null;exitBox.close();disposed++;root.isConnected=false;undoCount=0};
 const render=()=>{renderCount++};
 ${snippets}
 studioLocation={href:location.href,step:routeStep};
 return {
   back:()=>travel(-1),forward:()=>travel(1),flush,
   moveOnly:n=>{const next=index+n;if(next<0||next>=entries.length)throw Error("bad jump");index=next;},
   emit:()=>events.get("popstate")(),
   jump:hash=>history.replaceState(history.state,'','/studio/'+hash),
   hold:()=>{held=true},release:()=>{held=false;for(const r of waiters.splice(0))r()},
   type:(kind='title')=>{if(kind==='title')titleInProgress=true;else textInProgress=true;epoch++;checkExit()},
   drag:()=>{drag={moved:true};epoch++;checkExit()},
   commit:()=>{state.title=phrase;titleInProgress=false;authored=true;undoCount++;epoch++;revision++;persist()},
   quota:()=>{failed=true},external:raw=>{stored=raw;gate.noteExternalStorageChange();checkExit();},
   stay:()=>finishExit(false),
   discard:()=>{const chosen=chooseStudioExit(snapshot(),{...attempt.plan,action:'leave-without-confirmed-save'});if(chosen.kind==='leave')finishExit(true,chosen.reason==='explicit-unconfirmed-save')},
   current:()=>({url:location.href,step:routeStep,historyStep:history.state.bunchoStep,open:exitBox.open,attempt:!!attempt,pendingWrites,writeEpoch,
     disposed,renderCount,undoCount,stored,writes,skipUnload,title:state.title,titleInProgress,textInProgress,drag:!!drag?.moved,unload:listening,warnings:[...warnings]})
 };
`);
function make(options={}){return fixture({host,prior,original,phrase,makeStudioTemplate,validateStudioState,createStudioDraftGate,planStudioExit,chooseStudioExit,options})}
function assertSameEditor(f,hash=''){
 const a=f.current();
 assert.equal(a.url,host+'/studio/'+hash);assert.equal(a.step,2);assert.equal(a.historyStep,2);
 assert.equal(a.open,false,'obsolete exit dialog remains');assert.equal(a.attempt,false,'obsolete exit request remains');
 assert.equal(a.disposed,0,'must not dispose');assert.equal(a.renderCount,1,'must not render again');
}
function assertGenuinePrompt(f){f.back();assert.equal(f.current().open,true);assert.equal(f.current().attempt,true)}
// A stale prompt is displayed from /help/ when the History location has
// already moved to the still-mounted /studio/ entry. The user action must not
// authorize an abandoned route, cancel queued saves or disable unload checks.
for(const kind of ['title','text','drag']){
 test('stale discard + '+kind+' returns without removing protection',()=>{
  const f=make();kind==='drag'?f.drag():f.type(kind);
  f.back();assert.equal(f.current().open,true);f.moveOnly(1);
  f.discard();
  // Before and after delivering the deferred popstate, the old request must
  // not alter any saving state or suppress unload protection.
  const before=f.current(); f.emit();assertSameEditor(f);const after=f.current();
  assert.equal(before.writeEpoch,0,'stale consent invalidated write epoch');
  assert.equal(before.skipUnload,false,'stale consent disabled unload');
  assert.equal(after.skipUnload,false);assert.equal(after.unload,true);
  assert.equal(after[kind==='drag'?'drag':kind+'InProgress'],true);
  assert.equal(after.stored,original);assert.equal(after.writes,0);
  assertGenuinePrompt(f);
 });
}
for(const mode of ['save','quota','delete','changed']){
 for(const unfinished of [false,true]){
  test('stale discard while queued '+mode+'; unfinished='+unfinished,async()=>{
   const f=make();f.hold();if(mode==='quota')f.quota();
   f.commit();await tick();assert.equal(f.current().pendingWrites,1);
   if(unfinished)f.type('text');
   f.back();assert.equal(f.current().open,true);
   const other=mode==='delete'?null:mode==='changed'?JSON.stringify({...prior,title:'別画面の絵'}):original;
   if(['delete','changed'].includes(mode))f.external(other);
   f.moveOnly(1);f.discard();const before=f.current();f.emit();
   f.release();await tick();await tick();const after=f.current();
   assertSameEditor(f);
   assert.equal(before.pendingWrites,1,'stale consent canceled the queued save');
   assert.equal(after.writeEpoch,0);assert.equal(after.skipUnload,false);
   assert.equal(after.pendingWrites,0);assert.equal(after.title,phrase);
   assert.equal(after.undoCount,1);
   assert.equal(after.textInProgress,unfinished);
   assert.equal(after.stored,mode==='save'?newRaw:other);
   assert.equal(after.writes,mode==='save'?1:0);
   assert.equal(after.unload,unfinished||mode!=='save');
   if(unfinished||mode!=='save')assertGenuinePrompt(f);
  });
 }
}
test('stale discard toward another earlier entry needs a new prompt',()=>{
 const f=make();f.type();f.back();f.moveOnly(-1);f.discard();f.emit();
 const current=f.current();assert.equal(current.url,host+'/index/');
 assert.equal(current.open,true);assert.equal(current.attempt,true);
 assert.equal(current.skipUnload,false);assert.equal(current.unload,true);
 assert.equal(current.writeEpoch,0);assert.equal(current.disposed,0);
 // Actual current consent can still explicitly leave.
 f.discard();assert.equal(f.current().disposed,1);
 assert.equal(f.current().stored,original);
});
test('real unchanged discard still cancels a queued save and preserves old bytes',async()=>{
 const f=make();f.hold();f.commit();await tick();f.back();f.discard();
 f.release();await tick();await tick();
 const a=f.current();assert.equal(a.disposed,1);assert.equal(a.writeEpoch,1);
 assert.equal(a.stored,original);assert.equal(a.writes,0);
});
test('stale Stay does not change storage or unmount',()=>{
 const f=make();f.type();f.back();f.moveOnly(1);f.stay();f.emit();
 assertSameEditor(f);assert.equal(f.current().stored,original);
 assert.equal(f.current().unload,true);assert.equal(f.current().writes,0);
});
