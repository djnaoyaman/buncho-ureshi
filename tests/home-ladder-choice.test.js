import test from 'node:test';
import assert from 'node:assert/strict';
import {openLadderChoice as open,currentLadderChoice as current,advanceLadderChoice as advance,
 refreshOwnLadderPoll as refresh} from '../src/home-ladder-choice.js';
import {fixture,profiles,stages,colors,freezeTree} from './fixtures/ladder-choice.mjs';
const begin=f=>open(f.w,f.b,f.c);
const go=(f,t,choice,token=t.token)=>advance(f.w,f.b,f.c,t,token,choice);
function legacy(frame,quiet,action){
 let f={...frame};
 if(action==='wait'){
  f.settled=true;f.pose=quiet||f.step>0?'preen':'tilt';
  f.reply=f.pose==='preen'?'ここで のんびり 羽づくろい。':'うえの 段を のぞいてるよ。';
 }else {
  if(f.step===2){f.pose='tilt';f.reply='この 段から ながめてるよ。';}
  else if(quiet&&!f.settled){f.pose='tilt';f.reply='いまは ここが いいみたい。';}
  else {f.step++;f.pose='right';f.reply='ぴょん！ 一段 うえへ。';}
  f.settled=false;
 }
 return f;
}
function paths(actions,depth){
 if(depth===0)return [[]];
 return paths(actions,depth-1).flatMap(p=>actions.map(a=>[...p,a]));
}
for(const profile of Object.keys(profiles))for(const stage of stages)for(const color of colors){
 test(`legacy unchanged, 64 choice paths: ${profile}/${stage}/${color}`,()=>{
   const f=fixture(profile,stage,color);const bytes=JSON.stringify(f.w);
   freezeTree(f);
   for(const path of paths(['invite','wait'],6)){
     let t=begin(f),expected={...t.frame};
     for(const action of path){
       const old=t;
       expected=legacy(expected,profile==='quiet',action);
       t=go(f,t,action);
       assert.deepEqual(t.frame,expected);
       assert.equal(go(f,t,action,old.token),null);
       assert.ok(Object.isFrozen(t.frame));
     }
   }
   assert.equal(JSON.stringify(f.w),bytes);
 });
 test(`new two choices, all reachable positions, stop: ${profile}/${stage}/${color}`,()=>{
   const f=fixture(profile,stage,color);const bytes=JSON.stringify(f.w);freezeTree(f);
   const t0=begin(f);
   assert.equal(go(f,t0,'down'),null);
   const t1=go(f,go(f,t0,'wait'),'invite');
   assert.equal(t1.frame.step,1);
   const watching=go(f,t1,'wait');
   const descending=go(f,watching,'down');
   assert.equal(descending.frame.step,0);assert.equal(descending.frame.pose,'left');
   const up=go(f,watching,'invite');assert.equal(up.frame.step,2);
   const self=go(f,watching,'bird-choice');
   assert.ok(self);
   assert.equal(self.frame.step,profile==='quiet'?0:profile==='curious'?2:1);
   assert.ok(!self.options.some(o=>o.id==='bird-choice'));
   assert.equal(go(f,self,'bird-choice'),null);
   for(const t of [t0,t1,watching,descending,up,self]){
     const ended=go(f,t,'close');
     assert.ok(ended.closed);assert.deepEqual(ended.options,[]);
     assert.equal(go(f,ended,'invite'),null);
   }
   assert.equal(JSON.stringify(f.w),bytes);
 });
}
for(const needs of [60,74,75,85,100])for(const curiosity of [0,24,25,40,80]){
 test(`quiet voluntary opportunity, not pressure ${needs}/${curiosity}`,()=>{
   let f=fixture('quiet','juvenile','white',needs);f.b.personality.curiosity=curiosity;f.b.personality.sociability=0;
   const bytes=JSON.stringify(f.w);freezeTree(f);
   let t=begin(f);for(let i=0;i<20;i++){t=go(f,t,'invite');assert.equal(t.frame.step,0);}
   const noWait=go(f,t,'bird-choice');assert.equal(noWait.frame.step,0);assert.equal(noWait.frame.pose,'preen');
   let wait=go(f,t,'wait');for(let i=0;i<20;i++)wait=go(f,wait,'wait');
   const after=go(f,wait,'bird-choice');
   assert.equal(after.frame.step,needs>=75&&curiosity>=25?1:0);
   assert.equal(go(f,after,'bird-choice'),null);assert.equal(JSON.stringify(f.w),bytes);
 });
}
const changes=[
 ['same-name different id',f=>{f.c.selectedId=f.other.id;f.b=f.other}],
 ['same id newer birth',f=>{f.b.bornTick++}],
 ['duplicate id',f=>{f.other.id=f.b.id}],
 ['foreign tab',f=>{f.c.tabCurrent=false}],['tab generation',f=>{f.c.tabKey='other-tab'}],
 ['view generation',f=>{f.c.viewKey='other-view'}],['new turn',f=>{f.c.turnKey='different'}],
 ['pending operation',f=>{f.c.pending=true}],['hidden',f=>{f.c.visible=false}],
 ['disposed',f=>{f.c.alive=false}],['native guard',f=>{f.c.nativeReady=false}],
 ['moving',f=>{f.c.moving=true}],['sheet closed',f=>{f.c.sheetOpen=false}],
 ['garden',f=>{f.w.encounters.garden.open=true}],['raptor',f=>{f.w.encounters.raptor.active={}}],
 ['guest house',f=>{f.w.guestFriendships.active={household:'finches'}}],
 ['legacy home visit',f=>{f.w.field.place='friend';f.w.field.hostId='friend-1'}],
 ['illness',f=>{f.w.lifecycle.birds[0].condition={kind:'injury'}}],
 ['other resident illness',f=>{f.w.lifecycle.birds[1].condition={kind:'injury'}}],
 ['nest',f=>{f.b.action.kind='nest'}],['low food',f=>{f.b.needs.food=59}],
 ['low energy',f=>{f.b.needs.energy=59}],['changed personality',f=>{f.b.personality.curiosity++}],
 ['changed toy',f=>{f.w.decor.equipped.toy='toy-mint-cozy'}],
 ['changed perch',f=>{f.w.decor.inventory.push({id:'perch-rose-cozy',slot:'perch',color:'rose',tier:'cozy'});f.w.decor.equipped.perch='perch-rose-cozy'}],
 ['world replacement',f=>{f.w.worldId='new-world'}],['revision change',f=>{f.w.revision++}]
];
for(const [name,mutate] of changes)test(`stale turn rejected: ${name}`,()=>{
 const f=fixture();let t=begin(f);assert.ok(t);mutate(f);freezeTree(f);
 assert.equal(current(f.w,f.b,f.c,t),null);
 assert.equal(go(f,t,'bird-choice'),null);
});
for(const [name,mutate] of changes.filter(([name])=>name!=='revision change'))test(`not carried by own poll after ${name}`,()=>{
 const f=fixture();let t=go(f,begin(f),'wait');const rev=f.w.revision;
 f.w.revision++;f.c.sameOwnerPoll=true;mutate(f);freezeTree(f);
 assert.equal(refresh(f.w,f.b,f.c,t,rev),null);
});
for(const profile of Object.keys(profiles))test(`same own-poll refresh keeps exact frame once: ${profile}`,()=>{
 const f=fixture(profile);const t=go(f,go(f,begin(f),'wait'),'bird-choice');
 const rev=f.w.revision;f.w.revision++;f.c.sameOwnerPoll=true;freezeTree(f);
 const carried=refresh(f.w,f.b,f.c,t,rev);assert.ok(carried);
 assert.deepEqual(carried.frame,t.frame);assert.equal(carried.selfUsed,true);
 assert.notEqual(carried.token,t.token);
 assert.equal(go(f,carried,'invite',t.token),null);
 assert.equal(go(f,carried,'bird-choice'),null);
});
test('poll carry requires explicit same-owner proof',()=>{
 const f=fixture();const t=begin(f);const rev=f.w.revision;f.w.revision++;
 assert.equal(refresh(f.w,f.b,f.c,t,rev),null);
});
test('opening and returning a frozen frame do not update names, economy, clock, journal, RNG',()=>{
 const f=fixture('social');const protectedBytes=JSON.stringify(f.w);
 freezeTree(f);const t=go(f,begin(f),'bird-choice');assert.equal(t.frame.pose,'left');
 assert.equal(JSON.stringify(f.w),protectedBytes);
});
test('tampered frame and misleading option lists cannot authorize a different reaction',()=>{
 const f=fixture('social');const t=begin(f);
 assert.equal(current(f.w,f.b,f.c,{...t,frame:{...t.frame,step:2}}),null);
 assert.equal(go(f,{...t,options:[{id:'down',label:'x'}]},'down'),null);
 assert.equal(go(f,t,'unknown'),null);
 assert.equal(go(f,t,'invite','other-token'),null);
});
test('each profile gives a distinct visible static response without audio or animation',()=>{
 const results=Object.keys(profiles).map(profile=>{
   const f=fixture(profile);let t=go(f,begin(f),'bird-choice');
   return [t.frame.step,t.frame.pose,t.frame.reply];
 });
 assert.equal(new Set(results.map(JSON.stringify)).size,4);
 assert.equal(new Set(results.map(x=>x[0]+':'+x[1])).size,4);
});
