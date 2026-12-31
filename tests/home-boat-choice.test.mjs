import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,cases,stages,colors,freezeTree} from './fixtures/boat-choice.mjs';
import {openBoatChoice as open,currentBoatChoice as current,advanceBoatChoice as advance,refreshOwnBoatPoll as poll} from '../src/home-boat-choice.js';
const papers=['mint','sky','aqua'];
function paper(w,color){
 w.decor.equipped.paper='paper-'+color+'-cozy';
 w.decor.inventory[1]={id:w.decor.equipped.paper,slot:'paper',color,tier:'cozy'};
}
function act(w,b,c,t,a){const n=advance(w,b,c,t,t.token,a);assert.ok(n,a);return n;}
for(const profile of Object.keys(cases))for(const stage of stages)for(const color of colors)for(const p of papers){
 test('midpoint and return / '+[profile,stage,color,p].join('/'),()=>{
  const {w,b,c,other}=fixture(profile,stage,color);paper(w,p);freezeTree(w);freezeTree(c);
  const bytes=JSON.stringify(w);
  let t=open(w,b,c);assert.ok(t);assert.ok(Object.isFrozen(t.scene));
  const start=t;t=act(w,b,c,t,'mid');assert.equal(t.state,'mid');
  assert.equal(t.scene.boatX,128);assert.equal(t.scene.birdX,81);assert.equal(t.scene.gaze,'left');
  assert.equal(t.scene.shore,'middle');assert.equal(t.scene.mark,null);
  assert.equal(advance(w,b,c,t,start.token,'wait'),null);
  const mid=t;t=act(w,b,c,t,'wait');assert.equal(t.state,'mid-watch');
  assert.equal(t.scene.boatX,mid.scene.boatX);
  const x=t.profile==='quiet'?81:t.profile==='water'?73:t.profile==='social'?77:69;
  assert.equal(t.scene.birdX,x);
  assert.equal(t.scene.mark,t.profile==='social'?'song':null);
  assert.equal(t.scene.target,t.profile==='quiet'?'self':t.profile==='water'?'wake':'boat');
  assert.equal(t.scene.gaze,t.profile==='quiet'?null:'left');
  assert.equal(t.scene.pose,t.profile==='quiet'?'preen':'left');
  // 300x150 existing scene. Sprite left edge is right of hull's right edge.
  assert.ok(t.scene.birdX*3-t.scene.birdWidth*1.5>t.scene.boatX+35);
  assert.ok(t.scene.birdX*3>t.scene.boatX);
  assert.ok(t.scene.birdX*3+t.scene.birdWidth*1.5<=300);
  for(let i=0;i<8;i++){const old=t;t=act(w,b,c,t,'wait');assert.deepEqual(t.scene,old.scene);}
  const watched=t;t=act(w,b,c,t,'return-child');assert.equal(t.state,'child-return');
  assert.equal(t.scene.boatX,67);assert.equal(t.scene.mark,null);assert.match(t.scene.line,/もどした/);
  assert.equal(advance(w,b,c,t,watched.token,'push'),null);
  t=act(w,b,c,t,'push');assert.equal(t.state,'send');
  t=act(w,b,c,t,'wait');assert.equal(t.state,'return');assert.notEqual(t.scene.mark,null);
  t=act(w,b,c,t,'close');assert.equal(t.closed,true);assert.deepEqual(t.options,[]);assert.equal(advance(w,b,c,t,t.token,'push'),null);
  assert.equal(current(w,other,{...c,selectedId:other.id},t),null);
  assert.equal(JSON.stringify(w),bytes);
 });
 test('legacy branches / '+[profile,stage,color,p].join('/'),()=>{
  const {w,b,c}=fixture(profile,stage,color);paper(w,p);
  const edges={start:{push:'send',wait:'peek'},send:{push:'send',wait:'return'},return:{push:'send',wait:'return'},peek:{push:'send',wait:'peek'}};
  for(let mask=0;mask<16;mask++){
   let t=open(w,b,c),state='start';
   for(let j=0;j<4;j++){
    const action=mask&(1<<j)?'push':'wait';
    state=edges[state][action];t=act(w,b,c,t,action);
    assert.equal(t.state,state);assert.equal(t.scene.nativeTurn,state);
   }
  }
 });
}
const guards=[
 ['away',(w,b,c)=>{w.field.place='garden';}],['visited',w=>{w.field.hostId='host';}],
 ['fixed guest',w=>{w.guestFriendships.active={household:'finches'};}],
 ['danger',w=>{w.encounters.raptor.active={id:'r'};}],['garden event',w=>{w.encounters.garden.open=true;}],
 ['active',w=>{w.encounters.active={id:'e'};}],['queue',w=>{w.encounters.queue=[{}];}],
 ['injured',w=>{w.lifecycle.birds[0].condition={kind:'ill'};}],['other ill',w=>{w.lifecycle.birds[1].condition={kind:'ill'};}],
 ['dead',w=>{w.lifecycle.birds[0].death={tick:1};}],['missing life',w=>{w.lifecycle.birds.shift();}],
 ['duplicate life',w=>{w.lifecycle.birds.push(w.lifecycle.birds[0]);}],['wrong item',w=>{w.decor.equipped.bath='bath-mint-cozy';}],
 ['unowned paper',w=>{w.decor.inventory.pop();}],['duplicate item',w=>{w.decor.inventory.push(w.decor.inventory[0]);}],
 ['visitor',(w,b)=>{b.home='visitor';}],['young',(w,b)=>{b.stage='chick';}],
 ['hungry',(w,b)=>{b.needs.food=59;}],['tired',(w,b)=>{b.needs.energy=59;}],
 ['nest',(w,b)=>{b.action.kind='nest';}],['trait NaN',(w,b)=>{b.personality.caution=NaN;}],
 ['duplicate individual',(w,b)=>{w.birds.push({...b});}],['dead controller',(w,b,c)=>{c.alive=false;}],
 ['hidden',(w,b,c)=>{c.visible=false;}],['other tab',(w,b,c)=>{c.tabCurrent=false;}],
 ['sheet shut',(w,b,c)=>{c.sheetOpen=false;}],['moving',(w,b,c)=>{c.moving=true;}],
 ['pending',(w,b,c)=>{c.pending=true;}],['trial',(w,b,c)=>{c.panel='decorate';}],
 ['other selected',(w,b,c)=>{c.selectedId='b2';}],['stale key',(w,b,c)=>{c.viewKey='';}],
 ['native invalid',(w,b,c)=>{c.nativeReady=false;}],['negative revision',w=>{w.revision=-1;}],
 ['unknown preference',(w,b)=>{b.preference='unknown';}]
];
for(const [name,mutate] of guards)test('cannot play: '+name,()=>{
 const {w,b,c}=fixture();const t=act(w,b,c,open(w,b,c),'mid');mutate(w,b,c);
 assert.equal(open(w,b,c),null);assert.equal(current(w,b,c,t),null);assert.equal(advance(w,b,c,t,t.token,'wait'),null);
});
for(const profile of Object.keys(cases))test('own-poll and context identities: '+profile,()=>{
 const {w,b,c,other}=fixture(profile);const t=act(w,b,c,act(w,b,c,open(w,b,c),'mid'),'wait');
 assert.equal(current(w,other,{...c,selectedId:other.id},t),null);
 for(const [prop,val] of [['viewKey','view2'],['tabKey','tab2'],['turnKey','new-open']])assert.equal(current(w,b,{...c,[prop]:val},t),null);
 const newer=structuredClone(w),nb=newer.birds[0];newer.revision++;nb.needs.food-=1;
 assert.equal(current(newer,nb,c,t),null);assert.equal(poll(newer,nb,c,t,w.revision),null);
 const carried=poll(newer,nb,{...c,sameOwnerPoll:true},t,w.revision);assert.ok(carried);
 assert.deepEqual(carried.scene,t.scene);assert.notEqual(carried.token,t.token);
 assert.equal(advance(newer,nb,c,carried,t.token,'wait'),null);
 for(const change of [
  (x,y)=>{y.bornTick++;},(x,y)=>{y.color='silver';},(x,y)=>{y.personality.caution=99;},
  (x,y)=>{y.needs.energy=59;},(x)=>{x.worldId='different';},(x)=>{paper(x,'sky');}
 ]){
  const copy=structuredClone(newer);change(copy,copy.birds[0]);
  assert.equal(poll(copy,copy.birds[0],{...c,sameOwnerPoll:true},t,w.revision),null);
 }
 const corrupt={...t,state:'send'};assert.equal(current(w,b,c,corrupt),null);
 assert.deepEqual(current(w,b,c,{...t,scene:{boatX:999}}).scene,t.scene); // derived, not trusted
});
