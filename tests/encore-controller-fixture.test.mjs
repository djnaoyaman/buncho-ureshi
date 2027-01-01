// Model of the proposed controller contract, NOT game.js or a browser test.
import assert from 'node:assert/strict';
import test from 'node:test';
import {serializeWorld,parseSave} from '../src/engine.js';
import {homeSignal} from '../src/home-care-response.js';
import {openHomeEncore as open,currentHomeEncore as current,answerHomeEncore as answer,refreshOwnHomeEncorePoll as poll} from '../src/home-signal-encore.js';
import {fixture,profiles,stages,colors,choices} from './fixtures/signal-encore.mjs';

function controller(w,b,c){
 let owner=null,used=false,ordinary=homeSignal(w,b),nativeActions=0,displayed=null,epoch=1,stored=serializeWorld(w),external=false;
 const view=()=>({...c,selectedId:b.id,encoreUsed:used});
 const draw=()=>{displayed=owner&&current(w,b,view(),owner);return displayed;};
 return {
  current:()=>draw(),native:()=>ordinary,actionCount:()=>nativeActions,view:()=>view(),
  // Existing handler runs unchanged, even when extension has been consumed;
  // optional cue is attached only after the first ordinary reply.
  choose(choice){
   const prev=ordinary,next=homeSignal(w,b,choice,prev);
   if(!next)return null;
   ordinary=next;nativeActions++;
   if(owner){owner=null;draw();return ordinary;}
   if(!used&&!external&&serializeWorld(w)===stored){
    owner=open(w,b,view(),prev,next);
    // Once per opening, never reset from an ordinary repeat or passive poll.
    if(owner)used=true;
   }
   draw();return ordinary;
  },
  button(action){return {owner,token:displayed?.token,epoch,action,birdId:b.id};},
  async click(button,interleave=()=>{}){
   const before=owner,rev=w.revision,viewEpoch=epoch;
   const valid=()=>button.owner===owner&&before===owner&&button.token===displayed?.token&&button.epoch===epoch&&
    epoch===viewEpoch&&w.revision===rev&&button.birdId===b.id&&view().visible&&view().tabCurrent&&view().sheetOpen&&!external&&!!draw();
   if(!valid())return false;
   // Simulated async read of current full save; no production storage access.
   await Promise.resolve();interleave();
   if(!valid())return false;
   if(serializeWorld(w)!==stored){external=true;owner=null;draw();return false;}
   const next=answer(w,b,view(),owner,button.token,button.action);
   if(!next)return false;
   owner=next;draw();return true;
  },
  ordinaryPoll(){
   const previous=w.revision;
   w=parseSave(stored);w.revision++;b=w.birds.find(x=>x.id===b.id);b.needs.energy--;
   stored=serializeWorld(w);if(owner)owner=poll(w,b,{...view(),sameOwnerPoll:true},owner,previous);
   draw();
  },
  externalSave(){const other=parseSave(stored);other.settings.motion=!other.settings.motion;stored=serializeWorld(other);external=true;owner=null;draw();},
  silentExternalSave(){const other=parseSave(stored);other.settings.motion=!other.settings.motion;stored=serializeWorld(other);},
  // Same name and same bornTick can still be a different id.
  swap(){b=w.birds.find(x=>x.id!==b.id);c={...c,viewKey:c.viewKey+'-swap'};ordinary=homeSignal(w,b);owner=null;used=false;epoch++;draw();},
  hide(){c={...c,visible:false};owner=null;epoch++;draw();},
  visit(){c={...c,otherFlow:true};owner=null;epoch++;draw();},
  readOnlyBytes:()=>serializeWorld(w)
 };
}

for(const profile of Object.keys(profiles))for(const stage of stages)for(const color of colors)for(const first of choices){
 test(`${profile}/${stage}/${color}/${first} first native result unchanged, one real reply; stale/repeat rejected`,async()=>{
  const {w,b,c,bytes}=fixture(profile,stage,color),q=controller(w,b,c);
  const expect=homeSignal(w,b,first,homeSignal(w,b));
  assert.deepEqual(q.choose(first),expect);assert.equal(q.actionCount(),1);assert.ok(q.current());
  const a=q.button('join'),old=q.button('rest');
  assert.equal(await q.click(a),true);assert.equal(q.current().phase,'joined');
  assert.equal(await q.click(old),false);assert.equal(await q.click(a),false);
  const previous=q.native(),other=first==='copy'?'stay':'copy';
  assert.deepEqual(q.choose(other),homeSignal(w,b,other,previous));
  assert.equal(q.current(),null);assert.equal(q.actionCount(),2);
  q.choose(first);assert.equal(q.current(),null);assert.equal(q.actionCount(),3);
  assert.equal(q.readOnlyBytes(),bytes);assert.equal(serializeWorld(w),bytes);
 });
 test(`${profile}/${stage}/${color}/${first} user can rest, local poll carries and old button cannot act`,async()=>{
  const {w,b,c,bytes}=fixture(profile,stage,color),q=controller(w,b,c);q.choose(first);
  const old=q.button('rest'),scene=q.current().scene;
  q.ordinaryPoll();assert.deepEqual(q.current().scene,scene);assert.equal(await q.click(old),false);
  const before=q.readOnlyBytes();assert.equal(await q.click(q.button('rest')),true);
  assert.equal(q.current().phase,'rested');assert.equal(q.current().scene.pose,'rest');
  assert.equal(q.readOnlyBytes(),before);assert.equal(serializeWorld(w),bytes);
 });
}
for(const disruption of ['externalSave','silentExternalSave','swap','hide','visit','ordinaryPoll'])test('stale asynchronous event across '+disruption,async()=>{
 const {w,b,c,bytes}=fixture('social'),q=controller(w,b,c);q.choose('copy');const a=q.button('join');
 assert.equal(await q.click(a,()=>q[disruption]()),false);
 assert.equal(serializeWorld(w),bytes);
 assert.ok(disruption==='ordinaryPoll'?q.current()?.phase==='cue':q.current()===null);
});
test('two event handlers waiting on a read: only one can consume cue',async()=>{
 const {w,b,c,bytes}=fixture('water'),q=controller(w,b,c);q.choose('stay');
 const first=q.button('join'),second=q.button('rest');
 const result=await Promise.all([q.click(first),q.click(second)]);
 assert.equal(result.filter(Boolean).length,1);assert.equal(q.current().phase,'joined');
 assert.equal(q.readOnlyBytes(),bytes);assert.equal(serializeWorld(w),bytes);
});
