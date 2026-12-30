import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,deepFreeze} from './garden-memory-fixture.js';
import {memoryTrailToken as token,gardenMemoryOptions as options,compareGardenMemories as compare,
 memoryTrailOutingProposal as trip,savedPairWaterObservation as pairWater} from '../src/garden-memory-trail.js';
import {pairWaterArtOptions as artOptions,pairWaterArtDraft as art} from '../src/garden-pair-water-art.js';
import {validateStudioState} from '../src/studio.js';
import {validCompanionMemory,validCompanionWaterMemory} from '../src/garden-companion-memory.js';

test('fixtures satisfy actual main record validators',()=>{
 const w=fixture();
 for(const e of w.journal)assert.equal(e.kind==='companion-garden-memory'?validCompanionMemory(e):validCompanionWaterMemory(e),true,e.id);
});
test('only actual journal events of selected exact ID; no same-name substitution or temporary events',()=>{
 const w=fixture();
 assert.deepEqual(options(w,token(w),'b1').map(x=>x.id),['e7','e5','e4','e3','e2','e1']);
 assert.deepEqual(options(w,token(w),'b2').map(x=>x.id),['e3','e2']);
 assert.deepEqual(options(w,token(w),'b3').map(x=>x.id),['e6','e5']);
 assert.deepEqual(options(w,token(w),'b4').map(x=>x.id),['e7']);
 assert.deepEqual(options(w,token(w),'b9'),[]);
});
test('glade has no fabricated historical stage or pose',()=>{
 const w=fixture(),r=options(w,token(w),'b1').find(x=>x.id==='e1');
 assert.deepEqual(r.participants[0],{id:'b1',name:'おもち',color:'white',stage:null,pose:null,reaction:w.journal[0].result});
});
test('cross-garden selection changes the actual observation and companions',()=>{
 const w=fixture(),t=token(w),a=compare(w,t,'b1','e1','e2'),b=compare(w,t,'b1','e4','e3');
 assert.equal(a.mode,'two-gardens');assert.equal(b.mode,'two-gardens');
 assert.deepEqual([a.first.choice,a.second.choice],['listen','ripple']);
 assert.deepEqual([b.first.choice,b.second.choice],['look','mirror']);
 assert.notEqual(a.first.subject.reaction,b.first.subject.reaction);
 assert.notEqual(a.second.subject.reaction,b.second.subject.reaction);
 assert.deepEqual(a.first.participants.map(x=>x.id),['b1']);
 assert.deepEqual(a.second.participants.map(x=>x.id),['b1','b2']);
});
test('same pair across reversed participant order maps historical reaction/stage by ID',()=>{
 const w=fixture(),r=compare(w,token(w),'b1','e2','e3');
 assert.equal(r.mode,'same-pair');assert.equal(r.first.subject.id,'b1');assert.equal(r.second.subject.id,'b1');
 assert.equal(r.first.subject.stage,'juvenile');assert.equal(r.second.subject.stage,'adult');
 assert.equal(r.first.subject.reaction,w.journal[1].data.replies[0][1]);
 assert.equal(r.second.subject.reaction,w.journal[2].data.replies[1][1]);
});
test('same endpoint with different actual peer stays distinct; never imply shared past',()=>{
 const w=fixture(),r=compare(w,token(w),'b1','e2','e5');
 assert.equal(r.mode,'two-observations');
 assert.deepEqual(r.first.participants.map(x=>x.id),['b1','b2']);
 assert.deepEqual(r.second.participants.map(x=>x.id),['b1','b3']);
});
test('cannot compare same source or same observation, unrelated IDs, unknown IDs',()=>{
 const w=fixture(),t=token(w);
 for(const args of [['b1','e2','e2'],['b1','e3','e5'],['b2','e1','e2'],['b1','e1','e9']])
  assert.equal(compare(w,t,...args),null);
});
test('stale revision or a replaced/imported world rejects preview, trip and art draft',()=>{
 const w=fixture(),t=token(w);
 for(const x of [{...w,revision:8},{...w,worldId:'other'}]){
  assert.deepEqual(options(x,t,'b1'),[]);
  assert.equal(compare(x,t,'b1','e2','e3'),null);
  assert.equal(trip(x,t,'b1','e2','e3','e2','b2'),null);
  assert.equal(art(x,t,'e2','water'),null);
 }
});
test('malformed and forged events excluded without throwing',()=>{
 const w=fixture(),t=token(w);
 w.journal.push(null,{id:'e10',kind:'companion-water-memory',at:12,tick:10,ids:['b1','b2'],data:{choice:'__proto__'}},
  {...w.journal[0],id:'e11',data:{choice:'look'}},
  {...w.journal[1],id:'e12',ids:['b1','b1']},
  {...w.journal[1],id:'e13',ids:['b1','b9']},
  {...w.journal[1],id:'e14',tick:100},
  {...w.journal[1],id:'e15',at:-1},
  {...w.journal[1],id:'e16',data:{...w.journal[1].data,replies:[['rest','fake'],['rest','fake']]}});
 assert.equal(options(w,t,'b1').length,6);
});
test('duplicate event and roster IDs never resolve to ambiguous history',()=>{
 const w=fixture(),t=token(w);w.journal.push(structuredClone(w.journal[1]));
 assert.equal(pairWater(w,t,'e2'),null);assert.equal(art(w,t,'e2','water'),null);
 w.archive.push(structuredClone(w.birds[0]));assert.deepEqual(options(w,t,'b1'),[]);
});
test('route proposals differ by selected saved observation; require native approval',()=>{
 const w=fixture(),t=token(w);
 const left=trip(w,t,'b1','e1','e2','e1','b2'),right=trip(w,t,'b1','e1','e2','e2','b2');
 assert.deepEqual([left.place,left.choice,right.place,right.choice],['komorebi','listen','mizukagami','ripple']);
 assert.equal(left.needsNativeApproval,true);assert.equal(right.needsNativeApproval,true);
 assert.deepEqual([left.subjectId,left.peerId],['b1','b2']);
 assert.equal(trip(w,t,'b1','e1','e2','e3','b2'),null);
});
for(const [label,change] of [
 ['resting or low food',w=>w.birds[0].needs.food=35],
 ['tired companion',w=>w.birds[1].needs.energy=30],
 ['nest',w=>w.birds[0].action.kind='nest'],
 ['active target',w=>w.birds[1].action.target='anything'],
 ['garden already open',w=>w.encounters.garden.open=true],
 ['active encounter',w=>w.encounters.active={synthetic:true}],
 ['queued encounter',w=>w.encounters.queue.push('synthetic')],
 ['raptor',w=>w.encounters.raptor.active=true],
 ['paused',w=>w.paused=true],
 ['away from home',w=>w.field.place='komorebi'],
 ['visitor',w=>w.birds[1].home='visitor'],
 ['bad stage',w=>w.birds[1].stage='chick']
])test('do not propose a trip when '+label,()=>{
 const w=fixture();change(w);assert.equal(trip(w,token(w),'b1','e1','e2','e2','b2'),null);
});
test('archived or same-ID peer cannot be offered as travel companion',()=>{
 const w=fixture();for(const id of ['b1','b4','b9'])assert.equal(trip(w,token(w),'b1','e1','e2','e2',id),null);
});
test('art options only for real pair-water memory; no solo duplication',()=>{
 const w=fixture(),t=token(w);
 assert.deepEqual(artOptions(w,t,'e2').map(x=>x.id),['water','birds']);
 for(const id of ['e1','e6','e8','e99'])assert.deepEqual(artOptions(w,t,id),[]);
 assert.equal(art(w,t,'e2','wrong'),null);
});
for(const id of ['e2','e3','e5','e7'])for(const focus of ['water','birds'])test('editable existing Studio schema '+id+' '+focus,()=>{
 const w=fixture(),t=token(w),draft=art(w,t,id,focus),row=w.journal.find(x=>x.id===id);
 assert.ok(validateStudioState(draft.state,[]));
 assert.equal(draft.state.items.filter(x=>x.kind==='bird').length,2);
 assert.deepEqual(draft.state.items.filter(x=>x.kind==='bird').map(x=>x.birdStage),row.data.stages);
 assert.deepEqual(draft.source.ids,row.ids);
 assert.deepEqual(draft.state.items.filter(x=>x.kind==='text').filter(x=>row.data.replies.some(r=>r[1]===x.text)).map(x=>x.text),row.data.replies.map(x=>x[1]));
 assert.equal(Object.hasOwn(draft.state,'memory'),false);
});
test('different focus and observed surface change editable motifs, layout and background',()=>{
 const w=fixture(),t=token(w),r=art(w,t,'e2','water').state,m=art(w,t,'e3','water').state,f=art(w,t,'e2','birds').state;
 assert.notEqual(r.background,f.background);
 assert.deepEqual(r.items.filter(x=>x.kind==='medallion').map(x=>x.w),[210,140,70]);
 assert.equal(r.items.filter(x=>x.kind==='ribbon').length,0);
 assert.equal(m.items.filter(x=>x.kind==='ribbon').length,1);
 assert.equal(f.items.filter(x=>x.kind==='medallion').length,4);
 assert.notDeepEqual(r.items.filter(x=>x.kind==='bird').map(x=>x.w),f.items.filter(x=>x.kind==='bird').map(x=>x.w));
});
test('same names use visible distinct identity labels and never alter names',()=>{
 const w=fixture(),r=art(w,token(w),'e2','birds').state;
 const names=r.items.filter(x=>x.kind==='text').map(x=>x.text);
 assert.equal(names.filter(x=>x==='おもち').length,2);assert.ok(names.includes('番号 1'));assert.ok(names.includes('番号 2'));
 assert.deepEqual(w.birds.slice(0,2).map(x=>x.name),['おもち','おもち']);
});
test('current name/color are explicitly distinguished from saved historical stage',()=>{
 const w=fixture();w.birds[0].name='新しい名前';w.birds[0].color='cinnamon';
 const r=art(w,token(w),'e2','birds');
 assert.ok(r.note.includes('名前・色はいま'));
 assert.deepEqual(r.state.items.filter(x=>x.kind==='bird').map(x=>[x.birdName,x.birdStage,x.birdColor]),[['新しい名前','juvenile','cinnamon'],['おもち','adult','silver']]);
});
test('all paths deterministic with deep frozen synthetic world, no clock or RNG calls',()=>{
 const w=deepFreeze(fixture()),t=token(w),before=JSON.stringify(w);
 const now=Date.now,rng=Math.random;Date.now=()=>{throw Error('clock');};Math.random=()=>{throw Error('rng');};
 try{
  assert.deepEqual(options(w,t,'b1'),options(w,t,'b1'));
  assert.deepEqual(compare(w,t,'b1','e1','e2'),compare(w,t,'b1','e1','e2'));
  assert.deepEqual(trip(w,t,'b1','e1','e2','e2','b2'),trip(w,t,'b1','e1','e2','e2','b2'));
  assert.deepEqual(art(w,t,'e2','water'),art(w,t,'e2','water'));
 }finally{Date.now=now;Math.random=rng;}
 assert.equal(JSON.stringify(w),before);
});
test('editing returned projections/draft cannot change source diary, records, photos or identity',()=>{
 const w=fixture(),t=token(w),before=JSON.stringify(w);
 const r=compare(w,t,'b1','e2','e3'),a=art(w,t,'e2','water');
 r.first.participants[0].name='changed';r.second.subject.reaction='changed';a.source.ids[0]='b99';
 a.state.items[0].w=100;a.state.items.pop();
 assert.equal(JSON.stringify(w),before);
});
