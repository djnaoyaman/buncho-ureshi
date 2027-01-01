import assert from 'node:assert/strict';
import test from 'node:test';
import {validateWorld,serializeWorld,parseSave} from '../src/engine.js';
import {homeSignal,homeFamilySignal} from '../src/home-care-response.js';
import {poseAtlas,poseGeometry} from '../src/bird-poses.js';
import {openHomeEncore as open,currentHomeEncore as current,answerHomeEncore as answer,refreshOwnHomeEncorePoll as poll,ENCORE_PORTRAIT as layout} from '../src/home-signal-encore.js';
import {profiles,stages,colors,choices,fixture,native,freezeTree} from './fixtures/signal-encore.mjs';
const active=c=>({...c,encoreUsed:true});
const opened=(w,b,c,choice='copy')=>{const {lead,reply}=native(w,b,choice);return open(w,b,c,lead,reply)};
const hasPose=(b,scene)=>{
 const atlas=poseAtlas(b.color,b.stage),geometry=poseGeometry(b.color,b.stage,scene.pose);
 assert.ok(atlas.poses[scene.pose],scene.pose);assert.equal(geometry.pose,scene.pose);
 const s=layout.sprite,r=geometry.window;
 const bounds={left:s.x+s.width*r.left,right:s.x+s.width*(r.left+r.width),
   top:s.y+s.height*r.top,bottom:s.y+s.height*(r.top+r.height)};
 // Native windows intentionally overflow their nominal box: verify against
 // the padded proposed frame (not the smaller sprite), with real margins.
 assert.ok(bounds.left>=.04&&bounds.right<=.96&&bounds.top>=.04&&bounds.bottom<=.96,JSON.stringify(bounds));
 assert.ok(Math.abs(layout.finger.centerX-(s.x+s.width*459/850))<1e-10);
 assert.ok(Math.abs(layout.finger.contactY-(s.y+s.height*975/1000))<1e-10);
 const fingerHeight=layout.finger.width*layout.aspect*58/280;
 assert.ok(layout.finger.centerX-layout.finger.width/2>=0&&layout.finger.centerX+layout.finger.width/2<=1);
 assert.ok(layout.finger.contactY+(1-layout.finger.anchorY)*fingerHeight<=1);
};

for(const profile of Object.keys(profiles))for(const stage of stages)for(const color of colors)for(const firstChoice of choices){
 test(`${profile}/${stage}/${color}/${firstChoice} existing response → bird cue → optional reply or rest; immutable`,()=>{
  const {w,b,c,bytes}=fixture(profile,stage,color),{lead,reply}=native(w,b,firstChoice);
  freezeTree(w);freezeTree(c);freezeTree(lead);freezeTree(reply);
  const t=open(w,b,c,lead,reply);assert.ok(t);assert.equal(t.profile,profiles[profile].class);
  assert.equal(t.phase,'cue');assert.equal(t.firstPose,reply.pose);assert.equal(t.firstChoice,reply.choice);
  assert.equal(t.perched,reply.perched);assert.equal(t.scene.perched,reply.perched);
  assert.notEqual(t.scene.pose,reply.pose);assert.deepEqual(t.options.map(o=>o.id),['join','rest']);
  assert.ok(Object.isFrozen(t)&&Object.isFrozen(t.scene)&&Object.isFrozen(t.options)&&Object.isFrozen(t.options[0]));
  hasPose(b,t.scene);assert.ok(t.scene.line);
  assert.deepEqual(current(w,b,active(c),t),t);
  assert.equal(open(w,b,active(c),lead,reply),null);
  const j=answer(w,b,active(c),t,t.token,'join'),r=answer(w,b,active(c),t,t.token,'rest'),q=answer(w,b,active(c),t,t.token,'close');
  assert.equal(j.phase,'joined');assert.equal(r.phase,'rested');assert.equal(q.phase,'closed');
  assert.deepEqual(q.scene,null);assert.notEqual(j.scene.pose,t.scene.pose);
  assert.notEqual(j.scene.pose,r.scene.pose);assert.equal(r.scene.pose,'rest');
  for(const x of [j,r]){
   hasPose(b,x.scene);assert.equal(x.scene.perched,reply.perched);assert.equal(x.scene.location,t.scene.location);
   assert.deepEqual(x.options,[]);assert.ok(x.scene.line&&!/[点賞罰]|まけ|かち/.test(x.scene.line));
   for(const a of ['join','rest','close'])assert.equal(answer(w,b,active(c),x,x.token,a),null);
   assert.deepEqual(current(w,b,active(c),x),x);
  }
  assert.equal(answer(w,b,active(c),q,q.token,'join'),null);
  assert.equal(answer(w,b,active(c),t,j.token,'join'),null);
  assert.equal(answer(w,b,active(c),t,t.token,'wrong'),null);
  assert.deepEqual(homeSignal(w,b),lead);assert.deepEqual(homeSignal(w,b,firstChoice,lead),reply);
  assert.equal(serializeWorld(w),bytes);assert.deepEqual(parseSave(bytes),w);
 });
 test(`${profile}/${stage}/${color}/${firstChoice} controlled own poll carries only valid same owner; immutable`,()=>{
  const {w,b,c,bytes}=fixture(profile,stage,color),t=opened(w,b,c,firstChoice);
  const c1=active(c),complete=answer(w,b,c1,t,t.token,'join');
  const next=parseSave(bytes);next.revision++;const nb=next.birds.find(x=>x.id===b.id);
  nb.needs.food-=2;nb.needs.energy-=3;validateWorld(next);const bytes2=serializeWorld(next);
  freezeTree(next);
  for(const original of [t,complete]){
   const p=poll(next,nb,{...c1,sameOwnerPoll:true},original,w.revision);
   assert.ok(p);assert.equal(p.phase,original.phase);assert.deepEqual(p.scene,original.scene);assert.notEqual(p.token,original.token);
   assert.equal(current(next,nb,c1,original),null);assert.deepEqual(current(next,nb,c1,p),p);
   assert.equal(answer(next,nb,c1,p,original.token,'join'),null);
   assert.equal(poll(next,nb,{...c1,sameOwnerPoll:false},original,w.revision),null);
   assert.equal(poll(next,nb,{...c1,sameOwnerPoll:true},original,w.revision+1),null);
   assert.equal(poll(next,nb,{...c1,sameOwnerPoll:true,turnKey:'new-turn'},original,w.revision),null);
  }
  assert.equal(poll(w,b,{...c1,sameOwnerPoll:true},t,w.revision),null);
  assert.equal(serializeWorld(next),bytes2);assert.equal(serializeWorld(w),bytes);
 });
}
for(const stage of stages)for(const color of colors)for(const choice of choices){
 test(`${stage}/${color}/${choice} four profiles provide visually different cue+answer, no text-only changes`,()=>{
  const signatures=new Set();
  for(const profile of ['quiet','explorer','social','water']){
   const {w,b,c}=fixture(profile,stage,color),t=opened(w,b,c,choice),j=answer(w,b,active(c),t,t.token,'join');
   signatures.add(JSON.stringify([t.scene.pose,t.scene.mark,t.scene.perched,j.scene.pose,j.scene.mark,j.scene.perched]));
  }
  assert.equal(signatures.size,4);
 });
}
for(const profile of Object.keys(profiles))for(const stage of stages)for(const color of colors){
 test(`${profile}/${stage}/${color} initial copy vs stay changes the observable encore without forcing closeness`,()=>{
  const {w,b,c}=fixture(profile,stage,color),a=opened(w,b,c,'copy'),z=opened(w,b,c,'stay');
  const show=t=>{const j=answer(w,b,active(c),t,t.token,'join');return [t.scene.pose,t.scene.mark,t.scene.perched,j.scene.pose,j.scene.mark,j.scene.perched]};
  assert.notDeepEqual(show(a),show(z));
 });
}

const gates={
 nativeReady:false,source:'first-care',otherFlow:true,alive:false,visible:false,tabCurrent:false,sheetOpen:false,
 pending:true,moving:true,panel:'outdoors',selectedId:'b999',viewKey:'',tabKey:'',turnKey:''
};
for(const [key,value] of Object.entries(gates)) test('reject controller gate '+key,()=>{
 const {w,b,c}=fixture(),{lead,reply}=native(w,b,'copy'),t=open(w,b,c,lead,reply);
 assert.equal(open(w,b,{...c,[key]:value},lead,reply),null);
 assert.equal(current(w,b,{...active(c),[key]:value},t),null);
 assert.equal(answer(w,b,{...active(c),[key]:value},t,t.token,'join'),null);
});
const worldGates={
 'wrong field':w=>{w.field.place='friend';w.field.hostId='b99';},
 'guest visit':w=>{w.guestFriendships={active:{id:'finches'}};},
 'garden open':w=>{w.encounters.garden.open=true;},
 'raptor':w=>{w.encounters.raptor.active={hostile:false};},
 'encounter':w=>{w.encounters.active={id:'x'};},
 'queued encounter':w=>{w.encounters.queue.push({id:'x'});},
 'illness':(w,b)=>{w.lifecycle.birds.find(x=>x.birdId===b.id).condition={kind:'injury'};},
 'other resident illness':(w,b,other)=>{w.lifecycle.birds.find(x=>x.birdId===other.id).condition={kind:'injury'};},
 'dead':(w,b)=>{w.lifecycle.birds.find(x=>x.birdId===b.id).death={cause:'illness'};},
 'missing status':(w,b)=>{w.lifecycle.birds=w.lifecycle.birds.filter(x=>x.birdId!==b.id);},
 'duplicate status':(w,b)=>{w.lifecycle.birds.push({...w.lifecycle.birds.find(x=>x.birdId===b.id)});},
 'duplicate bird id':(w,b)=>{w.birds.push({...b});},
 'archived same id':(w,b)=>{w.archive.push({...b});},
 'visitor':(w,b)=>{b.home='visitor';},
 'egg':(w,b)=>{b.stage='egg';},
 'chick':(w,b)=>{b.stage='chick';},
 'nest':(w,b)=>{b.action.kind='nest';},
 'non-idle':(w,b)=>{b.action.kind='talk';},
 'targeted rest':(w,b)=>{b.action.target='b2';},
 'hungry':(w,b)=>{b.needs.food=59;},
 'tired':(w,b)=>{b.needs.energy=59;},
 'unknown color':(w,b)=>{b.color='alien';},
 'missing preference':(w,b)=>{delete b.preference;},
 'invalid personality':(w,b)=>{b.personality.caution=NaN;},
 'invalid revision':w=>{w.revision=-1;},
 'invalid action time':(w,b)=>{b.action.startedTick=-1;},
 'invalid archive':w=>{w.archive={};}
};
for(const [label,change] of Object.entries(worldGates))test('reject ineligible '+label,()=>{
 const {w,b,other,c}=fixture(),{lead,reply}=native(w,b,'copy'),t=open(w,b,c,lead,reply);change(w,b,other);
 assert.equal(open(w,b,c,lead,reply),null);assert.equal(current(w,b,active(c),t),null);
 assert.equal(answer(w,b,active(c),t,t.token,'join'),null);
});
for(const change of ['viewKey','tabKey','turnKey'])test('other generation '+change,()=>{
 const {w,b,c}=fixture(),t=opened(w,b,c);
 assert.equal(current(w,b,{...active(c),[change]:'other'},t),null);
 assert.equal(answer(w,b,{...active(c),[change]:'other'},t,t.token,'join'),null);
});
test('source receipt must be exact ordinary first turn, not first-care, memory, repeat or reply from another bird',()=>{
 const {w,b,other,c}=fixture('explorer'),{lead,reply}=native(w,b,'copy');
 for(const prop of ['firstCare','water','companion','inherited','memoryId']){
  assert.equal(open(w,b,c,{...lead,[prop]:true},reply),null);
  assert.equal(open(w,b,c,lead,{...reply,[prop]:true}),null);
 }
 assert.equal(open(w,b,c,reply,homeSignal(w,b,'copy',reply)),null);
 assert.equal(open(w,b,c,{...lead,line:'forged'},reply),null);
 assert.equal(open(w,b,c,lead,{...reply,perched:!reply.perched}),null);
 assert.equal(open(w,b,c,lead,{...reply,choice:'bogus'}),null);
 assert.equal(open(w,b,c,lead,native(w,other,'copy').reply),null);
 assert.ok(open(w,b,c,lead,reply));
});
test('family echo has priority, no new parallel prompt',()=>{
 const {w,b,other,c}=fixture();other.parents=[b.id];const {lead,reply}=native(w,b,'stay');
 assert.ok(homeFamilySignal(w,b,reply));assert.equal(open(w,b,c,lead,reply),null);
});
test('same name, different bird id; replacement/import/revision invalidates owner',()=>{
 const {w,b,other,c,bytes}=fixture('water'),t=opened(w,b,c,'stay');assert.equal(b.name,other.name);
 assert.equal(current(w,other,{...active(c),selectedId:other.id},t),null);
 assert.equal(current(w,{...b},active(c),t),null);
 for(const change of [
  (x,nb)=>{nb.bornTick++;},(x,nb)=>{nb.name='別の子';},(x,nb)=>{nb.stage='juvenile';},
  (x,nb)=>{nb.color='cinnamon';},(x,nb)=>{nb.preference='探検';},(x,nb)=>{nb.personality.caution++;},
  (x,nb)=>{nb.action.startedTick++;},(x)=>{x.worldId='different-world';}
 ]){
  const next=parseSave(bytes),nb=next.birds[0];change(next,nb);
  assert.equal(current(next,nb,active(c),t),null);
  next.revision++;assert.equal(poll(next,nb,{...active(c),sameOwnerPoll:true},t,w.revision),null);
 }
});
test('own poll cannot carry after readiness or competing family reaction changes',()=>{
 const {w,b,c,bytes}=fixture('social'),t=opened(w,b,c,'stay');
 for(const change of [(x,nb)=>{nb.needs.energy=59;},(x,nb)=>{x.birds[1].parents=[nb.id];},(x,nb)=>{nb.action.kind='nest';}]){
  const next=parseSave(bytes),nb=next.birds[0];next.revision++;change(next,nb);
  assert.equal(poll(next,nb,{...active(c),sameOwnerPoll:true},t,w.revision),null);
 }
});
test('fresh snapshot proof is mandatory for both new actions; arbitrary visual fields not trusted',()=>{
 const {w,b,c}=fixture('social'),{lead,reply}=native(w,b,'copy'),t=open(w,b,c,lead,reply);
 assert.equal(open(w,b,{...c,snapshotCurrent:false},lead,reply),null);
 assert.equal(answer(w,b,{...active(c),snapshotCurrent:false},t,t.token,'join'),null);
 assert.equal(current(w,b,c,t),null);
 const forged={...t,scene:{pose:'stretch',line:'bogus',perched:false},options:[{id:'cash'}]};
 assert.deepEqual(current(w,b,active(c),forged),t);
 assert.equal(answer(w,b,active(c),forged,t.token,'cash'),null);
 assert.equal(current(w,b,active(c),{...t,token:'bogus'}),null);
});
