import test from 'node:test';
import assert from 'node:assert/strict';
import {validateStudioState} from '../src/studio.js';
import {preparePairWaterCard,decidePairWaterCard} from '../src/garden-pair-water-card.js';
import {nativeFixture} from '../fixtures/studio-native-fixture.js';
import {planStudioDraftWrite,createStudioDraftGate,STUDIO_DRAFT_LOCK,STUDIO_DRAFT_MAX_CHARS} from '../src/studio-draft-gate.js';

const validate=s=>validateStudioState(s,['synthetic-photo']);
const state=(title)=>({version:1,format:'square',background:0,palette:0,title,items:[{id:'old-photo',kind:'photo',photoId:'synthetic-photo',clip:'rectangle',x:.5,y:.5,w:250,r:0,tint:0,color:'#739681'}]});
const oldState=state('元の作品'),oldRaw='\n'+JSON.stringify(oldState)+'\n';
const raw=title=>JSON.stringify(state(title));
const plan=(args={})=>planStudioDraftWrite({expectedRaw:oldRaw,currentRaw:oldRaw,nextRaw:raw('次の作品'),validateState:validate,...args});
const retain=(reason)=>({kind:'retain',reason});
const deferred=()=>{let resolve;const p=new Promise(r=>resolve=r);return {p,resolve};};
function platform(initial=oldRaw){
 let current=initial,writes=0,lockTail=Promise.resolve(),failRead=false,failWrite=false,held=false;
 const calls=[];
 const requestLock=(name,cb)=>{assert.equal(name,STUDIO_DRAFT_LOCK);const run=lockTail.then(async()=>{
   assert.equal(held,false);held=true;calls.push('acquire');try{return await cb();}finally{held=false;calls.push('release');}
 });lockTail=run.catch(()=>{});return run;};
 const make=(initialRaw=current,overrides={})=>createStudioDraftGate({
   initialRaw,requestLock,readRaw(){if(failRead)throw Error('Denied');return current;},
   writeRaw(v){assert.ok(held);if(failWrite)throw Error('QuotaExceededError');current=v;writes++;},validateState:validate,...overrides
 });
 return {make,requestLock,calls,
   get current(){return current;},get writes(){return writes;},external:v=>{current=v;},failRead:v=>{failRead=v;},failWrite:v=>{failWrite=v;}};
}
const submit=(gate,nextRaw,extra={})=>gate.submit({nextRaw,stillCurrent:()=>true,...extra});

test('pure exact-format comparison and no-op',()=>{
 assert.deepEqual(plan(),{kind:'write'}); assert.deepEqual(plan({currentRaw:oldRaw.trim()}),retain('stored-draft-changed'));
 assert.deepEqual(plan({nextRaw:oldRaw}),{kind:'unchanged'});
 assert.deepEqual(plan({expectedRaw:null,currentRaw:null}),{kind:'write'});
});
for(const value of [undefined,42,{},false])test('read failure never interpreted as absence: '+String(value),()=>{
 assert.deepEqual(plan({currentRaw:value}),retain('storage-unavailable'));
 assert.deepEqual(plan({expectedRaw:value}),retain('storage-unavailable'));
});
test('native schema, unknown photo, malformed JSON, 36 max, exact 64000 limit',()=>{
 const good=raw('新しい');const tooMany={...oldState,items:Array.from({length:37},(_,i)=>({...oldState.items[0],id:'x'+i}))};
 const wrongPhoto={...oldState,items:[{...oldState.items[0],photoId:'not-allowed'}]};
 for(const r of ['{',JSON.stringify(wrongPhoto),JSON.stringify(tooMany),good.padEnd(STUDIO_DRAFT_MAX_CHARS+1,' ')])assert.deepEqual(plan({nextRaw:r}),retain('invalid-next-work'));
 assert.deepEqual(plan({nextRaw:good.padEnd(STUDIO_DRAFT_MAX_CHARS,' ')}),{kind:'write'});
});
for(const prior of ['{壊れた',oldRaw.padEnd(64001,' '),JSON.stringify({...oldState,items:[{...oldState.items[0],photoId:'unknown'}]})])
 test('damaged raw retained unless explicitly confirmed reset '+prior.length,async()=>{
  const p=platform(prior),g=p.make();assert.deepEqual(await submit(g,raw('作り直し')),retain('invalid-prior-preserve'));assert.equal(p.current,prior);
  assert.deepEqual(await submit(g,raw('作り直し'),{explicitReset:true}),{kind:'saved'});assert.equal(p.writes,1);
 });
test('a stale reset cannot overwrite another tab',async()=>{
 const p=platform('{broken'),a=p.make(),b=p.make();
 assert.deepEqual(await submit(a,raw('先に直した'),{explicitReset:true}),{kind:'saved'});
 assert.deepEqual(await submit(b,raw('後から直した'),{explicitReset:true}),retain('stored-draft-changed'));
 assert.equal(p.current,raw('先に直した'));
});
test('rapid sequential edits use latest successful expected raw per mount',async()=>{
 const p=platform(),g=p.make(); const r=await Promise.all(['一','二','三','四'].map(x=>submit(g,raw(x))));
 assert.deepEqual(r,Array(4).fill({kind:'saved'}));assert.equal(p.current,raw('四'));assert.equal(p.writes,4);
 assert.deepEqual(p.calls,Array.from({length:4},()=>['acquire','release']).flat());
});
for(const choice of ['ripple','mirror'])for(const focus of ['water','birds'])for(const first of ['card','regular'])
 test(choice+' '+focus+' fresh '+first+' wins; stale other editor cannot overwrite',async()=>{
  const p=platform(),a=p.make(),b=p.make(),n=nativeFixture(choice,focus),oldWorld=JSON.stringify(n.world);
  const pending=preparePairWaterCard(n.world,n.selection,['synthetic-photo']);assert.ok(pending);
  const card=()=>a.submit({requiredRaw:oldRaw,stillCurrent:()=>true,prepare:async()=>{
    const result=decidePairWaterCard(n.world,pending,{action:'use-card',selection:n.selection,photoIds:['synthetic-photo'],dragActive:false,previewRaw:oldRaw,currentRaw:p.current,currentStudioState:oldState});
    return result.kind==='apply-via-native-edit'&&result.persistence==='native-edit'?JSON.stringify(result.state):null;
  }});
  const regular=()=>submit(b,raw('普通の作品'));
  const [winner,loser]=await Promise.all(first==='card'?[card(),regular()]:[regular(),card()]);
  assert.deepEqual(winner,{kind:'saved'});assert.deepEqual(loser,retain('stored-draft-changed'));assert.equal(p.writes,1);
  assert.equal(JSON.stringify(n.world),oldWorld);
  if(first==='card'){assert.equal(JSON.parse(p.current).items.filter(x=>x.kind==='bird').length,2);assert.deepEqual(await submit(a,oldRaw),{kind:'saved'});assert.equal(p.current,oldRaw);}
  else assert.equal(p.current,raw('普通の作品'));
 });
test('different raw appearing during fresh async preparation prevents write',async()=>{
 const p=platform(),g=p.make(),entered=deferred(),resume=deferred();
 const job=g.submit({requiredRaw:oldRaw,stillCurrent:()=>true,prepare:async()=>{entered.resolve();await resume.p;return raw('候補');}});
 await entered.p;p.external(raw('旧版からの書込'));resume.resolve();
 assert.deepEqual(await job,retain('stored-draft-changed'));assert.equal(p.current,raw('旧版からの書込'));assert.equal(p.writes,0);
});
test('required raw is the actual preview; another edit in same mount invalidates it',async()=>{
 const p=platform(),g=p.make();assert.deepEqual(await submit(g,raw('編集中')),{kind:'saved'});
 let called=false;assert.deepEqual(await g.submit({requiredRaw:oldRaw,stillCurrent:()=>true,prepare:()=>{called=true;return raw('候補');}}),retain('stored-draft-changed'));
 assert.equal(called,false);
});
test('pagehide while queued or preparing leaves original untouched',async()=>{
 const p=platform(),g=p.make(),entered=deferred(),resume=deferred();let live=true;
 const job=g.submit({requiredRaw:oldRaw,stillCurrent:()=>live,prepare:async()=>{entered.resolve();await resume.p;return raw('候補');}});
 await entered.p;live=false;resume.resolve();assert.deepEqual(await job,retain('inactive-editor'));
 assert.deepEqual(await submit(g,raw('次'),{stillCurrent:()=>false}),retain('inactive-editor'));assert.equal(p.current,oldRaw);assert.equal(p.writes,0);
});
test('quota failure keeps exact prior bytes and allows next edit after recovery',async()=>{
 const p=platform(),g=p.make();p.failWrite(true);assert.deepEqual(await submit(g,raw('容量超過')),retain('write-failed'));assert.equal(p.current,oldRaw);
 p.failWrite(false);assert.deepEqual(await submit(g,raw('PNGでなく保存')),{kind:'saved'});assert.equal(p.current,raw('PNGでなく保存'));
});
test('read / lock missing or denied: no optimistic fallback',async()=>{
 const p=platform(),g=p.make();p.failRead(true);assert.deepEqual(await submit(g,raw('次')),retain('storage-unavailable'));p.failRead(false);
 assert.deepEqual(await submit(p.make(oldRaw,{requestLock:null}),raw('次')),retain('lock-or-storage-unavailable'));
 assert.deepEqual(await submit(p.make(oldRaw,{requestLock:()=>{throw Error('Denied');}}),raw('次')),retain('lock-failed'));
 assert.equal(p.current,oldRaw);assert.equal(p.writes,0);
});
test('prepared cancellation, stale world and thrown prepare do not write',async()=>{
 const p=platform(),g=p.make();for(const [prepare,reason] of [[()=>null,'fresh-preparation-retained'],[()=>{throw Error('world invalid');},'fresh-preparation-failed']])
  assert.deepEqual(await g.submit({requiredRaw:oldRaw,stillCurrent:()=>true,prepare}),retain(reason));
 assert.equal(p.writes,0);
});
test('immutable queued request, no-op and lock name',async()=>{
 const p=platform(),g=p.make(),req={nextRaw:raw('最初'),stillCurrent:()=>true};
 const first=g.submit(req);req.nextRaw=raw('改変');assert.deepEqual(await first,{kind:'saved'});assert.equal(p.current,raw('最初'));
 assert.deepEqual(await submit(g,raw('最初')),{kind:'unchanged'});assert.equal(p.writes,1);
});
test('never allow fresh candidate to request replacement of broken prior raw',async()=>{
 const p=platform('{broken'),g=p.make();assert.deepEqual(await g.submit({prepare:()=>raw('候補'),explicitReset:true,stillCurrent:()=>true}),retain('invalid-request'));assert.equal(p.current,'{broken');
});

test('injected explicit false write does not assert success or advance expected raw',async()=>{
 const p=platform(),g=p.make(oldRaw,{writeRaw:()=>false});
 assert.deepEqual(await submit(g,raw('未保存')),retain('write-failed'));
 assert.equal(p.current,oldRaw);assert.equal(p.writes,0);
});
test('prepared return of invalid next work is rejected by actual Studio validator',async()=>{
 const p=platform(),g=p.make();
 assert.deepEqual(await g.submit({requiredRaw:oldRaw,stillCurrent:()=>true,prepare:()=>'{not json'}),retain('invalid-next-work'));
 assert.equal(p.current,oldRaw);
});
test('two pending submissions at same raw, cancellation of first does not consume save',async()=>{
 const p=platform(),g=p.make();
 const jobs=[g.submit({requiredRaw:oldRaw,stillCurrent:()=>true,prepare:()=>null}),submit(g,raw('あとで書く'))];
 assert.deepEqual(await Promise.all(jobs),[retain('fresh-preparation-retained'),{kind:'saved'}]);
 assert.equal(p.current,raw('あとで書く'));assert.equal(p.writes,1);
});
