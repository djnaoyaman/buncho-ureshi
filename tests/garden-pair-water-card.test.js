import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createWorld,createBird,validateWorld,serializeWorld,parseSave,economyToken,rememberCompanionWater,bumpRevision} from '../src/engine.js';
import {encounterSystem as es} from '../src/encounters.js';
import {companionWaterObservation} from '../src/garden-companion-memory.js';
import {memoryTrailToken} from '../src/garden-memory-trail.js';
import {makeStudioTemplate,validateStudioState} from '../src/studio.js';
import {preparePairWaterCard,decidePairWaterCard,pairWaterStoredDraftKind} from '../src/garden-pair-water-card.js';
const NOW=Date.UTC(2026,11,31,1),photos=['synthetic-photo','other-photo'];
const image=(id='synthetic-photo')=>({id:'old-'+id,kind:'photo',x:.5,y:.5,w:250,r:0,tint:0,color:'#739681',photoId:id,clip:'rectangle'});
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
function native(choice='ripple'){
 const w=createWorld(NOW,1234),a=w.birds[0];
 const b=createBird(w,{name:a.name,stage:'adult',home:'resident',color:'silver'});
 const c=createBird(w,{name:'くるみ',stage:'adult',home:'resident',color:'sakura'});
 a.preference='探検';b.preference='静かな枝';c.preference='水浴び';
 for(const x of [a,b,c]){x.needs.food=85;x.needs.energy=85;x.action={kind:'rest',target:null,startedTick:w.tick};}
 for(const step of [()=>es.chooseCompanions(w,[a.id,b.id],economyToken(w)),()=>es.chooseAccompaniment(w,true,economyToken(w)),()=>es.selectGarden(w,'mizukagami',economyToken(w))])assert.equal(step().changed,true);
 const r=rememberCompanionWater(w,[a.id,b.id],choice,companionWaterObservation(w,{selectedBirdId:a.id}).key,economyToken(w));assert.ok(r);
 assert.equal(es.leaveGarden(w,economyToken(w)).changed,true);validateWorld(w);
 return {world:parseSave(serializeWorld(w)),a:a.id,b:b.id,c:c.id,eventId:r.id};
}
const selection=(n,focus='water',subjectId=n.a,eventId=n.eventId)=>({...memoryTrailToken(n.world),subjectId,eventId,focus});
function scene(choice='ripple',focus='water'){
 const n=native(choice),sel=selection(n,focus),state={...makeStudioTemplate(0),title:'家族の つくりかけ',items:[image()]},raw='\n'+JSON.stringify(state)+'\n';
 const pending=preparePairWaterCard(n.world,sel,photos);assert.ok(pending);
 return {...n,pending,raw,ctx:{action:'use-card',selection:sel,photoIds:photos,dragActive:false,currentStudioState:state,previewRaw:raw,currentRaw:raw}};
}
const decide=(n,p={})=>decidePairWaterCard(n.world,n.pending,{...n.ctx,...p});
const retain=(actual,reason)=>assert.deepEqual(actual,{kind:'retain',reason});
for(const choice of ['ripple','mirror'])for(const focus of ['water','birds'])test('native '+choice+' '+focus+' editable two-bird card from actual saved diary',()=>{
 const n=scene(choice,focus),before=serializeWorld(n.world),old=JSON.stringify(n.ctx.currentStudioState);freeze(n.pending);
 const out=decide(n);assert.equal(out.kind,'apply-via-native-edit');assert.equal(out.persistence,'native-edit');
 assert.ok(validateStudioState(out.state,photos));assert.equal(out.state.items.filter(x=>x.kind==='bird').length,2);
 assert.deepEqual(out.transcript.map(t=>t.id),[n.a,n.b]);assert.notEqual(out.transcript[0].number,out.transcript[1].number);
 assert.equal(out.state.background,focus==='water'?4:7);assert.ok(out.note.includes('成長段階'));assert.ok(!Object.hasOwn(out.state,'memory'));
 assert.notEqual(out.state,n.pending.draft.state);out.state.title='編集後';
 assert.equal(JSON.stringify(n.ctx.currentStudioState),old);assert.equal(serializeWorld(n.world),before);assert.equal(n.ctx.currentRaw,n.raw);
});
test('same name does not authorize replacing anchor; third bird or NPC cannot claim old event',()=>{
 const n=scene(),other=selection(n,'water',n.b);retain(decide(n,{selection:other}),'stale-selection');assert.ok(preparePairWaterCard(n.world,other,photos));
 for(const id of [n.c,'edo-cockatiel','b999'])assert.equal(preparePairWaterCard(n.world,selection(n,'water',id),photos),null);
});
test('explicit action and cancellation preserve raw formatting and save',()=>{
 const n=scene(),before=serializeWorld(n.world),old=JSON.stringify(n.ctx.currentStudioState);
 for(const action of ['keep-work','cancel'])retain(decide(n,{action}),'cancelled');
 for(const action of [undefined,'preview','open','save',''])retain(decide(n,{action}),'explicit-choice-required');
 assert.equal(JSON.stringify(n.ctx.currentStudioState),old);assert.equal(serializeWorld(n.world),before);
});
test('stale revision and another world reject; fresh native revision may preview',()=>{
 const n=scene();bumpRevision(n.world);validateWorld(n.world);retain(decide(n),'stale-or-altered-preview');assert.ok(preparePairWaterCard(n.world,selection(n),photos));
 const another=native().world;another.worldId='another-synthetic-world';retain(decidePairWaterCard(another,n.pending,n.ctx),'stale-or-altered-preview');
});
test('stale focus/event and invalid input fail closed',()=>{
 const n=scene();retain(decide(n,{selection:selection(n,'birds')}),'stale-selection');
 for(const s of [selection(n,'wrong'),selection(n,'water',n.a,'e999'),{...selection(n),guestId:'awa'}])assert.equal(preparePairWaterCard(n.world,s,photos),null);
 const duplicate=structuredClone(n.world);duplicate.journal.push(structuredClone(duplicate.journal.find(e=>e.id===n.eventId)));assert.equal(preparePairWaterCard(duplicate,selection(n),photos),null);
});
for(const [label,tamper] of [
 ['fake person',p=>p.draft.transcript[0].id='edo-cockatiel'],
 ['altered pose',p=>p.draft.state.items[0].x=.1],
 ['untrusted photo',p=>p.draft.state.items.push(image('unknown'))],
 ['altered title',p=>p.draft.state.title='差し替え'],
 ['source order',p=>p.draft.source.ids.reverse()],
 ['false historical caption',p=>p.draft.note='当時の姿そのもの'],
 ['37 items',p=>p.draft.state.items=Array.from({length:37},(_,i)=>({...p.draft.state.items[0],id:'x'+i}))],
 ['untrusted memory',p=>p.draft.state.memory={kind:'guest-visit'}]
])test('altered preview rejected: '+label,()=>{const n=scene(),p=structuredClone(n.pending);tamper(p);retain(decidePairWaterCard(n.world,p,n.ctx),'stale-or-altered-preview');});
test('active / unknown drag and external raw changes stop commit',()=>{
 const n=scene();for(const dragActive of [true,null,undefined])retain(decide(n,{dragActive}),'settle-native-drag');
 retain(decide(n,{currentRaw:n.raw+' '}),'stored-draft-changed');retain(decide(n,{previewRaw:null}),'stored-draft-changed');retain(decide(n,{currentRaw:null}),'stored-draft-changed');
});
test('unavailable storage is not empty; first draft still needs explicit choice',()=>{
 const n=scene();retain(decide(n,{previewRaw:undefined}),'storage-unavailable');retain(decide(n,{currentRaw:undefined}),'storage-unavailable');
 const o=decide(n,{previewRaw:null,currentRaw:null});assert.equal(o.savedKind,'missing');assert.equal(o.persistence,'native-edit');
 assert.equal(pairWaterStoredDraftKind(null,photos),'missing');assert.equal(pairWaterStoredDraftKind(undefined,photos),'unavailable');
});
for(const [label,getRaw,ids] of [
 ['corrupt JSON',()=>'{not json',photos],
 ['64,001 characters',n=>JSON.stringify(n.ctx.currentStudioState).padEnd(64001,' '),photos],
 ['unknown photo',n=>JSON.stringify({...n.ctx.currentStudioState,items:[image('absent')]}),photos],
 ['37 materials',n=>JSON.stringify({...n.ctx.currentStudioState,items:Array.from({length:37},(_,i)=>({...image(),id:'i'+i}))}),photos],
 ['7 unique photos',n=>JSON.stringify({...n.ctx.currentStudioState,items:Array.from({length:7},(_,i)=>image('p'+i))}),[...photos,...Array.from({length:7},(_,i)=>'p'+i)]]
])test('invalid prior raw retained, editable PNG only: '+label,()=>{
 const n=scene(),raw=getRaw(n);assert.equal(pairWaterStoredDraftKind(raw,ids),'invalid');
 const o=decide(n,{photoIds:ids,previewRaw:raw,currentRaw:raw});assert.equal(o.kind,'apply-via-native-edit');assert.equal(o.persistence,'png-only-preserve-raw');
});
test('invalid current work or photo list cannot be discarded via use-card',()=>{
 const n=scene();retain(decide(n,{currentStudioState:{...n.ctx.currentStudioState,items:[image('absent')]}}),'invalid-current-work');
 retain(decide(n,{photoIds:['other-photo']}),'invalid-current-work');retain(decide(n,{photoIds:undefined}),'stale-or-altered-preview');
 retain(decide(n,{photoIds:['synthetic-photo','synthetic-photo']}),'stale-or-altered-preview');
});
test('native 64000 raw limit exact boundary and contract drift test',()=>{
 const n=scene(),s=JSON.stringify(n.ctx.currentStudioState);
 assert.equal(pairWaterStoredDraftKind(s.padEnd(64000,' '),photos),'valid');assert.equal(pairWaterStoredDraftKind(s.padEnd(64001,' '),photos),'invalid');
 const src=readFileSync(new URL('../src/studio.js',import.meta.url),'utf8');assert.match(src,/MAX_SAVE_CHARS=64000/);assert.match(src,/MAX_ITEMS=36,MAX_PHOTOS=6/);
});
test('frozen world, draft and pending; no storage, clock or random reads',()=>{
 const n=scene(),before=serializeWorld(n.world),w=freeze(n.world),ctx=freeze(n.ctx),p=freeze(n.pending);
 const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),random=Math.random,now=Date.now;
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('storage read')}});
  Math.random=()=>{throw Error('random read')};Date.now=()=>{throw Error('clock read')};
  assert.ok(preparePairWaterCard(w,ctx.selection,photos));assert.equal(decidePairWaterCard(w,p,ctx).kind,'apply-via-native-edit');
  retain(decidePairWaterCard(w,p,{...ctx,action:'cancel'}),'cancelled');
 }finally{if(storage)Object.defineProperty(globalThis,'localStorage',storage);else delete globalThis.localStorage;Math.random=random;Date.now=now;}
 assert.equal(serializeWorld(w),before);
});
test('contract-only synthetic quota failure and undo preserve exact bytes',()=>{
 const n=scene(),before=JSON.stringify(n.ctx.currentStudioState),saved=n.raw,undo=[structuredClone(n.ctx.currentStudioState)];
 const out=decide(n);assert.equal(out.persistence,'native-edit');
 let current=out.state,writes=0;const fakePersist=()=>{writes++;throw Error('QuotaExceededError')};
 assert.throws(fakePersist,/QuotaExceededError/);assert.equal(saved,n.raw);assert.ok(validateStudioState(current,photos));
 current=undo.pop();assert.equal(JSON.stringify(current),before);assert.equal(writes,1);
 assert.equal(decide(n,{previewRaw:'{broken',currentRaw:'{broken'}).persistence,'png-only-preserve-raw');
});
test('projection for archived participant and same-name younger replacement stays anchored by ID',()=>{
 const n=scene(),w=structuredClone(n.world),b=w.birds.find(x=>x.id===n.b);
 // Projection-only synthetic archival boundary; not a valid save migration.
 w.birds=w.birds.filter(x=>x.id!==n.b);w.archive.push(b);
 const a=preparePairWaterCard(w,selection(n,'water',n.b),photos);assert.ok(a);
 assert.deepEqual(a.draft.transcript.map(x=>x.id),[n.a,n.b]);
 assert.equal(preparePairWaterCard(w,selection(n,'water',n.c),photos),null);
});
test('solo water observation cannot generate a two-participant card',()=>{
 const w=createWorld(NOW,1234),a=w.birds[0];a.needs.food=85;a.needs.energy=85;
 for(const r of [es.chooseCompanions(w,[a.id],economyToken(w)),es.chooseAccompaniment(w,true,economyToken(w)),es.selectGarden(w,'mizukagami',economyToken(w))])assert.equal(r.changed,true);
 const rec=rememberCompanionWater(w,[a.id],'mirror',companionWaterObservation(w,{selectedBirdId:a.id}).key,economyToken(w));assert.ok(rec);
 assert.equal(es.leaveGarden(w,economyToken(w)).changed,true);validateWorld(w);
 const sel={...memoryTrailToken(w),subjectId:a.id,eventId:rec.id,focus:'water'};assert.equal(preparePairWaterCard(w,sel,photos),null);
});
test('accepted state cannot be used again after a successful native raw update',()=>{
 const n=scene(),out=decide(n);assert.equal(out.kind,'apply-via-native-edit');
 retain(decide(n,{currentRaw:JSON.stringify(out.state),currentStudioState:out.state}),'stored-draft-changed');
});
