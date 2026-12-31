import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createStudioDraftGate} from './src/studio-draft-gate.js';
import {chooseStudioExit,planStudioExit} from './src/studio-draft-exit.js';
import {makeStudioTemplate,validateStudioState} from './src/studio.js';
const src=fs.readFileSync('src/studio.js','utf8');
const slice=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>=0&&j>i);return src.slice(i,j)};
const code=slice(' function persist(explicitReset=false)',' function remember()')+slice(' function cancelQueuedWrites()',' function checkExit()')+slice(' function cancelExit(){'," on(exitBox,'cancel'")+slice(" on(window,'pagehide',()=>{"," on(window,'storage',event=>{");
const build=new (Object.getPrototypeOf(async function(){}).constructor)('mode','createStudioDraftGate','chooseStudioExit','planStudioExit','makeStudioTemplate','validateStudioState','assert',`
let state=makeStudioTemplate(),initial=JSON.stringify(state),raw=initial,expectedRaw=initial;
const readRaw=()=>raw;
state.title='合成編集の未確認作品';
let revision=1,destroyed=false,invalidSaved=false,pendingWrites=0,skipUnload=false,attempt=null,navigated=false,writeEpoch=0;
const root={isConnected:true},exitBox={open:true,close(){this.open=false}};
const callbacks={},window={},document={hidden:false},on=(_w,key,f)=>{callbacks[key]=f};
const warnDraft=()=>{},syncUnload=()=>{},checkExit=()=>{},setTimeout=()=>{};
let allowLock, entered;
const hasEntered=new Promise(r=>entered=r),wait=new Promise(r=>allowLock=r);
const gate=createStudioDraftGate({initialRaw:raw,requestLock:async(n,fn)=>{entered();await wait;return fn();},
 readRaw,writeRaw:s=>{raw=s;expectedRaw=s;return true},validateState:x=>validateStudioState(x,[])});
`+code+`
assert(persist());await hasEntered;assert.equal(pendingWrites,1);
if(mode==='queued'){state.title='二つ目の合成編集';revision++;assert(persist());assert.equal(pendingWrites,2);}
const snap={requestId:1,revision:1,authored:true,pendingWrites,applyingCard:false,inputPending:false,dragPending:false,currentRaw:JSON.stringify(state),storedRaw:raw,draftValid:true};
const plan=planStudioExit(snap);assert.equal(plan.kind,'wait');
attempt={plan,go:()=>{navigated=true},cancel:()=>{},isCurrent:()=>mode!=='stale'};
const choice=chooseStudioExit(snap,{...plan,action:'leave-without-confirmed-save'});
assert.equal(choice.reason,'explicit-unconfirmed-save');
if(mode==='pagehide'||mode==='pageshow'){callbacks.pagehide();assert.equal(attempt,null);assert.equal(writeEpoch,1);if(mode==='pageshow'){callbacks.pageshow();assert.equal(skipUnload,false);}}
else if(mode==='stay'||mode==='stale'){finishExit(mode==='stale',true);assert.equal(writeEpoch,0);assert.equal(navigated,false);assert.equal(skipUnload,false);}
else {finishExit(true,choice.reason==='explicit-unconfirmed-save');assert(navigated);assert.equal(writeEpoch,1);}
assert(root.isConnected);assert.equal(raw,initial);
allowLock(); for(let i=0;i<20;i++)await new Promise(r=>queueMicrotask(r));
assert.equal(pendingWrites,0);
if(mode==='stay'||mode==='stale'){assert.equal(JSON.parse(raw).title,state.title);}
else assert.equal(raw,initial);
if(mode==='pageshow'||mode==='leave-resume'){state.title='新たに選んだ合成編集';revision++;assert(persist());for(let i=0;i<20;i++)await new Promise(r=>queueMicrotask(r));assert.equal(pendingWrites,0);assert.equal(JSON.parse(raw).title,state.title);}
console.log('PASS',mode);
`);
for(const mode of ['leave','queued','stay','pagehide','pageshow','leave-resume','stale'])await build(mode,createStudioDraftGate,chooseStudioExit,planStudioExit,makeStudioTemplate,validateStudioState,assert);
